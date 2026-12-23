// Lobby do torneio: as mesas da rodada em cartões. Jogadores veem quem joga, quem venceu (W) e
// quem perdeu (L, escurecido). O Judge e o organizador veem também o relógio de cada jogador,
// quem está conectado, a aura vermelha piscando nas salas que chamaram o Judge (com o banner no
// topo) e a aura verde nas mesas com os dois jogadores prontos. Antes do início, os inscritos
// aparecem em cinza e ganham cor ao fazer check-in. Com a rodada começada, a mesa de quem ainda
// não entrou na sala pisca em laranja para ele. Qualquer um assiste às mesas em andamento; o Judge
// e o organizador também podem entrar como Judge. Ao lado das mesas (embaixo, na tela estreita) fica o
// chat do torneio (LobbyChat.tsx); a Sala do Tempo, treino de uma pessoa só, não tem.
//
// Para o Judge e o organizador o lobby é também a mesa de operação da rodada: um filtro acha as mesas
// pelo jogador (apelido, na hora; nome da conta e e-mail, pelo servidor, que não os manda para cá) ou
// pela situação (falta jogador, não iniciada…), cada mesa pendente tem "Definir vencedor" (com
// confirmação: DecideMatch.tsx) e o cabeçalho dá o W.O. a todos os ausentes de uma vez. Quem jogou uma
// partida já decidida (e o Judge) volta à sala para ver como a mesa terminou, enquanto ela existe.
//
// O topo é o banner do torneio (nome, situação, formato, rodadas e os Líderes do pódio) e, para quem joga,
// "Você no torneio": a posição, a campanha e a mesa da rodada. Ao lado das mesas ficam a classificação, com
// a linha de quem vê em destaque, e a premiação (LobbyBoard.tsx, com a página do torneio que o Tournaments.tsx
// já consulta). As animações seguem a opção "Animações" do jogador (`anim-*` na raiz).

import { useEffect, useState } from 'react';
import { DecideMatch } from './DecideMatch';
import { api, type LobbyPlayer, type LobbySide, type LobbyTable, type OnlineSeat, type TournamentDetail, type TournamentLobby as Lobby, type WatchTarget } from '../api';
import { useAuth } from '../auth';
import { type Locale, useLocale, useT } from '../i18n';
import { fmtTime } from '../i18n/format';
import { useNow } from './HomeBlocks';
import { LeaderArt } from './LeaderArt';
import { LobbyHero, LobbyPrizes, LobbyStandings, LobbyYou, leadersOf } from './LobbyBoard';
import { LobbyChat } from './LobbyChat';
import { WarningDots } from './Tournaments';
import { PageMenu } from './AppShell';
import { useSettings } from '../settings';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const clockTime = (iso: string | null, locale: Locale) => (iso ? fmtTime(iso, locale) : '');

/** Texto para a busca: sem acentos, sem diferenciar maiúsculas (igual ao do servidor). */
const searchText = (v: string) =>
  v
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();

type TableState = 'done' | 'calling' | 'paused' | 'playing' | 'ready' | 'waiting' | 'idle';

/** Situação de uma mesa (`started`: a rodada já foi iniciada). */
function tableState(m: LobbyTable, started: boolean): TableState {
  if (m.result) return 'done';
  if (m.call) return 'calling';
  if (m.room === 'playing') return m.paused ? 'paused' : 'playing';
  if (!started && m.p2 && m.p1.ready && m.p2.ready) return 'ready';
  return m.room === 'waiting' ? 'waiting' : 'idle';
}

/** Filtro de situação das mesas (Judge e organizador). */
const STATUS_FILTERS = ['all', 'missing', 'notStarted', 'playing', 'calling', 'done'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

function inStatus(m: LobbyTable, started: boolean, filter: StatusFilter): boolean {
  const st = tableState(m, started);
  if (filter === 'missing') return Boolean(m.p1.missing || m.p2?.missing);
  if (filter === 'notStarted') return Boolean(m.p2) && (st === 'idle' || st === 'waiting' || st === 'ready');
  if (filter === 'playing') return st === 'playing' || st === 'paused' || st === 'calling';
  if (filter === 'calling') return st === 'calling' || st === 'paused';
  if (filter === 'done') return st === 'done';
  return true;
}

/** mm:ss de um tempo em ms. */
function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function TournamentLobby({
  id,
  detail = null,
  onClose,
  onPlay,
  onWatch,
  run,
  busy,
  actionError,
}: {
  id: string;
  /** A página do torneio (classificação, rodadas, premiação), que o Tournaments.tsx mantém atualizada. */
  detail?: TournamentDetail | null;
  onClose: () => void;
  onPlay: (seat: OnlineSeat) => void;
  onWatch: (t: WatchTarget) => void;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
  busy: boolean;
  /** Erro da última ação feita por `run` (entrar na sala, iniciar a rodada…). */
  actionError?: string | null;
}) {
  const tr = useT();
  const locale = useLocale();
  const { user } = useAuth();
  const { animations } = useSettings();
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** performance.now() de quando os relógios chegaram (correm localmente até a próxima consulta). */
  const [at, setAt] = useState(0);
  const now = useNow(1000);
  void now;
  /** Filtro do Judge e do organizador: o texto da busca e a situação da mesa. */
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  /** A busca que vai ao servidor (e-mail e nome da conta): o texto, um instante depois de parar de digitar. */
  const [serverQ, setServerQ] = useState('');
  /** Consulta o lobby de novo já (depois de uma ação). */
  const [bump, setBump] = useState(0);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const q = searchText(query).slice(0, 80);
  const isJudge = lobby?.viewer.judge ?? false;
  useEffect(() => {
    const timer = setTimeout(() => setServerQ(isJudge && q.length >= 2 ? q : ''), 300);
    return () => clearTimeout(timer);
  }, [q, isJudge]);

  // O Judge e o organizador consultam a cada 2 s (relógios e chamados); os jogadores, a cada 5 s.
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () =>
      api.tournaments
        .lobby(id, serverQ || undefined)
        .then((d) => {
          if (stop) return;
          setLobby(d);
          setAt(performance.now());
          setError(null);
          timer = setTimeout(load, d.viewer.judge ? 2000 : 5000);
        })
        .catch((e) => {
          if (stop) return;
          setError(errorText(e));
          timer = setTimeout(load, 5000);
        });
    void load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id, user?.id, serverQ, bump]);

  const judge = isJudge;
  const manage = lobby?.viewer.manage ?? false;
  const me = lobby?.viewer.userId ?? null;
  const elapsed = performance.now() - at;
  const remaining = (side: LobbySide) => (side.remaining === null ? null : side.running ? Math.max(0, side.remaining - elapsed) : side.remaining);
  const started = Boolean(lobby?.roundStartedAt);
  const noShowLimit = lobby?.noShowLimit ?? 2;

  // Busca: o apelido confere aqui; o nome da conta e o e-mail, pelos ids que o servidor achou para este texto.
  const found = lobby?.search && lobby.search.q === q ? new Set(lobby.search.userIds) : null;
  const matches = (p: { userId: string; name: string } | null) => Boolean(p) && (searchText(p!.name).includes(q) || Boolean(found?.has(p!.userId)));
  const filtering = judge && (q !== '' || status !== 'all');
  const tables = (lobby?.tables ?? []).filter((m) => !judge || ((q === '' || matches(m.p1) || matches(m.p2)) && inStatus(m, started, status)));
  const players = (lobby?.players ?? []).filter((p) => !judge || q === '' || matches(p));

  /** Depois de uma ação do Judge: o lobby e a página do torneio (por trás dele) se atualizam. */
  const refresh = (next?: TournamentDetail) => {
    setBump((n) => n + 1);
    void run(() => (next ? Promise.resolve(next) : api.tournaments.get(id)));
  };

  /** W.O. de uma vez a todos os que ainda não entraram na sala nesta rodada. */
  const noShowAll = async () => {
    const miss = lobby?.missing;
    if (!miss?.players || !window.confirm(tr('ops.noShowAllConfirm', { players: miss.players, tables: miss.tables, limit: noShowLimit }))) return;
    setWorking(true);
    setLocalError(null);
    setNotice(null);
    try {
      const r = await api.tournaments.noShowAll(id);
      setNotice([tr('ops.noShowAllDone', { players: r.players, tables: r.tables }), r.removed ? tr('ops.noShowAllRemoved', { n: r.removed, limit: noShowLimit }) : ''].filter(Boolean).join(' '));
      refresh();
    } catch (e) {
      setLocalError(errorText(e));
    } finally {
      setWorking(false);
    }
  };

  /** Volta à sala de uma partida decidida: quem jogou recebe o assento; o Judge entra como Judge. */
  const openFinal = async (m: LobbyTable) => {
    setLocalError(null);
    try {
      const r = await api.tournaments.finalRoom(id, m.id);
      if (r.token) onPlay({ roomId: r.roomId, token: r.token });
      else onWatch({ roomId: r.roomId, hands: false, judge: true });
    } catch (e) {
      setLocalError(errorText(e));
      setBump((n) => n + 1);
    }
  };

  // Esta página só existe com o torneio aberto: a página dele (por trás) é desta mesma id.
  const page = detail && detail.id === id ? detail : null;
  const leaders = lobby ? leadersOf(lobby, page) : new Map();
  const registered = Boolean(lobby && me && lobby.players.some((p) => p.userId === me));
  // A mesa de quem joga vai para "Você no torneio" (fora da grade), menos para o Judge, que filtra as mesas.
  const myTable = lobby && registered && !judge ? lobby.tables.find((m) => m.p1.userId === me || m.p2?.userId === me) : undefined;
  const others = tables.filter((m) => m !== myTable);

  const phase = !lobby
    ? ''
    : lobby.status === 'registration'
      ? lobby.checkIn
        ? tr('lobby.checkInPhase', { n: lobby.checkedIn, total: lobby.players.length })
        : tr('lobby.registrationPhase', { n: lobby.players.length })
      : lobby.status === 'finished'
        ? tr('lobby.finished')
        : lobby.roundStartedAt
          ? tr('lobby.roundRunning', { label: lobby.label })
          : tr('lobby.roundWaiting', { label: lobby.label });
  const phaseNote =
    lobby?.status === 'running'
      ? lobby.roundStartedAt
        ? lobby.deadline
          ? tr('lobby.deadline', { time: clockTime(lobby.deadline, locale) })
          : tr('lobby.startedAt', { time: clockTime(lobby.roundStartedAt, locale) })
        : tr('lobby.readyTables', { ready: lobby.readyTables, total: lobby.pendingTables })
      : lobby?.status === 'registration' && lobby.startsAt
        ? lobby.autoStart
          ? tr('lobby.autoStartAt', { time: clockTime(lobby.startsAt, locale) })
          : tr('lobby.manualStartAt', { time: clockTime(lobby.startsAt, locale) })
        : null;

  const tableCard = (m: LobbyTable) => (
    <TableCard
      key={m.id}
      m={m}
      lobby={lobby!}
      me={me}
      judge={judge}
      remaining={remaining}
      busy={busy}
      noShowLimit={noShowLimit}
      onDecided={refresh}
      onFinal={() => void openFinal(m)}
      onReady={(ready) => run(() => api.tournaments.ready(id, m.id, ready))}
      onPlay={() =>
        run(async () => {
          onPlay(await api.tournaments.play(id, m.id));
        })
      }
      onWatch={(asJudge) => m.roomId && onWatch({ roomId: m.roomId, hands: false, ...(asJudge ? { judge: true } : {}) })}
    />
  );

  // O que o organizador e o Judge operam: começar, abrir a rodada, W.O. de uma vez, quem são os Judges.
  const ops =
    lobby &&
    ((manage && lobby.status === 'running' && !lobby.roundStartedAt) ||
      (manage && lobby.status === 'registration') ||
      (judge && lobby.status === 'running' && (lobby.missing?.players ?? 0) > 0) ||
      judge);

  return (
    <div className={['coverage', 'tournaments', 'tour-lobby', `anim-${animations}`, lobby?.chat ? 'has-chat' : ''].join(' ')}>
      <header className="builder-header">
        <button className="btn small" onClick={onClose}>
          {tr('lobby.back')}
        </button>
        <h2>{lobby ? tr('lobby.title', { name: lobby.name }) : tr('lobby.titlePlain')}</h2>
        <PageMenu />
      </header>
      <div className="coverage-body">
        <div className="lobby-main">
          {error && <div className="error">{error}</div>}
          {(localError ?? actionError) && <div className="error">{localError ?? actionError}</div>}
          {notice && (
            <div className="lobby-notice small" role="status">
              {notice}
            </div>
          )}
          {!lobby && !error && <p className="muted">{tr('common.loading')}</p>}
          {lobby && judge && lobby.calls.length > 0 && (
            <div className="lobby-calls" role="alert">
              {lobby.calls.map((c) => (
                <div key={c.matchId} className="lobby-call">
                  <span className="lobby-call-ico">⚖</span>
                  <div className="lobby-call-text">
                    <strong>{tr('lobby.callBanner', { table: c.table, a: c.names[0], b: c.names[1] })}</strong>
                    {c.reason && <span className="small">{tr(`judge.reason.${c.reason}`)}</span>}
                    <span className="small">{tr('lobby.callSince', { time: clockTime(c.openedAt, locale) })}</span>
                  </div>
                  {c.roomId && (
                    <button className="btn primary small" onClick={() => onWatch({ roomId: c.roomId!, hands: false, judge: true })}>
                      {tr('lobby.enterRoom')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {lobby && judge && (lobby.idles?.length ?? 0) > 0 && (
            <div className="lobby-calls" role="alert">
              {lobby.idles!.map((c) => (
                <div key={c.matchId} className="lobby-call idle">
                  <span className="lobby-call-ico">⏳</span>
                  <div className="lobby-call-text">
                    <strong>{tr('ops.idleBanner', { table: c.table, a: c.names[0], b: c.names[1], name: c.name })}</strong>
                    <span className="small">{tr('ops.idleSince', { time: clockTime(c.since, locale) })}</span>
                  </div>
                  {c.roomId && (
                    <button className="btn primary small" onClick={() => onWatch({ roomId: c.roomId!, hands: false, judge: true })}>
                      {tr('lobby.enterRoom')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {lobby && judge && lobby.warningsPending.length > 0 && (
            <div className="error small">{tr('lobby.warningsPending', { names: lobby.warningsPending.map((p) => p.name).join(', ') })}</div>
          )}

          {lobby && <LobbyHero lobby={lobby} detail={page} leaders={leaders} phase={phase} phaseNote={phaseNote} />}

          {lobby && registered && me && (
            <LobbyYou lobby={lobby} detail={page} me={me} leaders={leaders}>
              {myTable && tableCard(myTable)}
            </LobbyYou>
          )}

          {lobby && ops && (
            <section className="menu-card lobby-head">
              {manage && lobby.status === 'running' && !lobby.roundStartedAt && (
                <div className="btn-row">
                  <button
                    className="btn primary"
                    disabled={busy}
                    onClick={() => run(() => api.tournaments.beginRound(id), tr('tour.confirmBeginRound', { ready: lobby.readyTables, tables: lobby.pendingTables }))}
                  >
                    {tr('tour.beginRound', { ready: lobby.readyTables, tables: lobby.pendingTables })}
                  </button>
                </div>
              )}
              {manage && lobby.status === 'registration' && (
                <div className="btn-row">
                  <button
                    className="btn primary"
                    disabled={busy || lobby.players.length < 2}
                    onClick={() => run(() => api.tournaments.start(id), tr('tour.confirmStart', { n: lobby.players.length }))}
                  >
                    {tr('tour.start')}
                  </button>
                </div>
              )}
              {judge && lobby.status === 'running' && (lobby.missing?.players ?? 0) > 0 && (
                <div className="btn-row">
                  <button className="btn" disabled={busy || working} onClick={() => void noShowAll()}>
                    {tr('ops.noShowAll', { n: lobby.missing!.players })}
                  </button>
                </div>
              )}
              {judge && lobby.judges.length > 0 && (
                <p className="muted small">
                  {tr('tour.judgesLabel')} {lobby.judges.map((j) => j.name).join(', ')}
                </p>
              )}
              {judge && <p className="muted small">{tr('lobby.legendJudge')}</p>}
            </section>
          )}

          {lobby && judge && (
            <div className="lobby-filter" role="search">
              <input
                className="admin-search"
                type="search"
                value={query}
                maxLength={80}
                placeholder={tr('ops.filterPlaceholder')}
                aria-label={tr('ops.filterPlaceholder')}
                onChange={(e) => setQuery(e.target.value)}
              />
              {lobby.status !== 'registration' && (
                <select className="admin-search" value={status} aria-label={tr('ops.filterStatus')} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
                  {STATUS_FILTERS.map((f) => (
                    <option key={f} value={f}>
                      {tr(`ops.filter.${f}`)}
                    </option>
                  ))}
                </select>
              )}
              {filtering && (
                <>
                  <span className="muted small lobby-filter-count">
                    {lobby.status === 'registration'
                      ? tr('ops.filterCountPlayers', { n: players.length, total: lobby.players.length })
                      : tr('ops.filterCount', { n: tables.length, total: lobby.tables.length })}
                  </span>
                  <button
                    className="btn small"
                    onClick={() => {
                      setQuery('');
                      setStatus('all');
                    }}
                  >
                    {tr('ops.filterClear')}
                  </button>
                </>
              )}
            </div>
          )}

          {lobby && (
            <div className={['lobby-board', page && (page.standings.length > 0 || (page.prizes?.length ?? 0) > 0) ? 'has-aside' : '', judge ? 'judge' : ''].join(' ')}>
              <section className="lobby-tables" aria-label={lobby.status === 'registration' ? tr('lobby.playersTitle') : tr('lobby.tablesTitle')}>
                <div className="lobby-section-head">
                  <h3>
                    {lobby.status === 'registration'
                      ? tr('lobby.playersTitle')
                      : myTable
                        ? tr('lobby.otherTables')
                        : lobby.label
                          ? tr('lobby.tablesOf', { label: lobby.label })
                          : tr('lobby.tablesTitle')}
                  </h3>
                  {!judge && lobby.status !== 'registration' && <p className="muted small">{tr('lobby.legend')}</p>}
                </div>
                {lobby.status === 'registration' && (
                  <div className="lobby-grid players">
                    {players.map((p) => (
                      <PlayerCard key={p.userId} p={p} apt={!lobby.checkIn || p.checkedIn} me={p.userId === me} judge={judge} />
                    ))}
                    {lobby.players.length === 0 && <p className="muted">{tr('tour.noPlayers')}</p>}
                  </div>
                )}
                {lobby.status !== 'registration' && filtering && tables.length === 0 && <p className="muted">{tr('ops.filterNone')}</p>}
                {lobby.status !== 'registration' && <div className="lobby-grid">{others.map(tableCard)}</div>}
              </section>
              {page && (
                <aside className="lobby-aside">
                  <LobbyStandings detail={page} me={me} leaders={leaders} />
                  <LobbyPrizes detail={page} />
                </aside>
              )}
            </div>
          )}
        </div>
        {lobby?.chat && <LobbyChat id={id} me={me} />}
      </div>
    </div>
  );
}

/** Inscrito antes do início: cinza até fazer o check-in. */
function PlayerCard({ p, apt, me, judge }: { p: LobbyPlayer; apt: boolean; me: boolean; judge: boolean }) {
  const tr = useT();
  return (
    <div className={['lobby-card', 'player', apt ? 'apt' : 'waiting', me ? 'me' : '', p.dropped ? 'dropped' : ''].join(' ')}>
      <LeaderArt name={p.leaderName ?? undefined} image={p.leaderImage} colors={p.colors} size="small" />
      <span className="watch-name">
        <b>{p.name}</b>
        <span className="muted small">{apt ? tr('lobby.checkedIn') : tr('lobby.notCheckedIn')}</span>
      </span>
      {judge && p.warnings && p.warnings.count > 0 && <WarningDots w={{ ...p.warnings, limitReached: p.warnings.max !== null && p.warnings.count >= p.warnings.max }} />}
    </div>
  );
}

function TableCard({
  m,
  lobby,
  me,
  judge,
  remaining,
  busy,
  noShowLimit,
  onDecided,
  onFinal,
  onReady,
  onPlay,
  onWatch,
}: {
  m: LobbyTable;
  lobby: Lobby;
  me: string | null;
  judge: boolean;
  remaining: (side: LobbySide) => number | null;
  busy: boolean;
  noShowLimit: number;
  /** O Judge (ou o organizador) definiu o vencedor desta mesa: o torneio atualizado. */
  onDecided: (t: TournamentDetail) => void;
  /** Volta à sala da partida decidida, para ver como a mesa terminou. */
  onFinal: () => void;
  onReady: (ready: boolean) => void;
  onPlay: () => void;
  /** `asJudge`: entra com o papel de Judge (painel, mãos ao vivo); senão assiste como qualquer espectador. */
  onWatch: (asJudge: boolean) => void;
}) {
  const tr = useT();
  const started = Boolean(lobby.roundStartedAt);
  const mine = m.p1.userId === me ? 0 : m.p2?.userId === me ? 1 : null;
  const mySide = mine === 0 ? m.p1 : mine === 1 ? m.p2 : null;
  // A rodada começou e o jogador ainda não entrou na sala: a mesa dele pisca até ele entrar.
  const mustEnter = Boolean(mySide && m.p2 && started && !m.result && m.room !== 'playing' && !mySide.present);
  const calling = Boolean(m.call);
  const state = tableState(m, started);
  // O Judge e o organizador definem o vencedor de uma mesa pendente sem jogo em andamento (não na Sala do Tempo, que é contra o bot).
  const canDecide = judge && lobby.status === 'running' && Boolean(m.p2) && !m.result && m.room !== 'playing' && !m.p1.virtual && !m.p2?.virtual;
  const side = (p: (LobbyPlayer & LobbySide) | null, i: 0 | 1) => {
    if (!p) return <div className="lobby-side bye muted">{tr(m.result === 'loss' ? 'tour.lateLoss' : 'tour.bye')}</div>;
    const won = m.result && m.winner === p.userId;
    const lost = m.result && m.result !== 'none' && m.winner !== p.userId;
    const left = judge ? remaining(p) : null;
    return (
      <div className={['lobby-side', won ? 'won' : '', lost || m.result === 'none' ? 'lost' : '', p.userId === me ? 'me' : ''].join(' ')}>
        {m.result && m.result !== 'none' && <span className={['wl', won ? 'w' : 'l'].join(' ')}>{won ? 'W' : 'L'}</span>}
        <LeaderArt name={p.leaderName ?? undefined} image={p.leaderImage} colors={p.colors} size="small" />
        <span className="watch-name">
          <b>
            {p.name}
            {judge && p.connected !== null && (
              <span className={['presence', p.connected ? 'on' : 'off'].join(' ')} title={p.connected ? tr('online.connected') : tr('online.disconnected')} />
            )}
          </b>
          <span className="muted small">
            {!m.result && !started && (p.ready ? tr('lobby.ready') : tr('lobby.notReady'))}
            {!m.result && started && m.room !== 'playing' && (p.present && !p.missing ? tr('lobby.present') : tr('lobby.absent'))}
            {m.bestOf > 1 && (m.wins[0] + m.wins[1] > 0 || m.result) && ` · ${m.wins[i]}`}
          </span>
          {judge && !m.result && m.idle?.userId === p.userId && <span className="tour-call-tag">{tr('ops.idleTag')}</span>}
          {judge && p.warnings && (p.warnings.count > 0 || p.warnings.pending) && (
            <WarningDots w={{ ...p.warnings, limitReached: p.warnings.max !== null && p.warnings.count >= p.warnings.max }} />
          )}
        </span>
        {left !== null && !m.result && (
          <span className={['clock', p.running && !m.paused ? 'running' : '', left < 60_000 ? 'low' : ''].join(' ')}>⏱ {clock(left)}</span>
        )}
      </div>
    );
  };
  return (
    <div className={['lobby-card', 'table', state, mine !== null ? 'mine' : '', mustEnter ? 'must-enter' : ''].join(' ')}>
      <div className="lobby-card-head">
        <span className="muted small">
          {tr('tour.tableN', { n: m.table })}
          {m.third && <b> · {tr('tour.thirdPlace')}</b>}
        </span>
        <span className="small lobby-state">
          {state === 'done'
            ? m.result === 'none'
              ? tr(m.reportedBy === 'noshow' ? 'tour.doubleNoShow' : 'tour.doubleLoss')
              : tr('lobby.stateDone')
            : state === 'calling'
              ? judge && m.call?.byName
                ? tr('lobby.stateCallingBy', { name: m.call.byName })
                : tr('lobby.stateCalling')
              : state === 'paused'
                ? tr('lobby.statePaused')
                : state === 'playing'
                  ? m.bestOf > 1
                    ? tr('lobby.statePlayingGame', { n: m.game })
                    : tr('lobby.statePlaying')
                  : state === 'ready'
                    ? tr('lobby.stateReady')
                    : state === 'waiting'
                      ? tr('lobby.stateWaiting')
                      : started
                        ? tr('lobby.stateNotStarted')
                        : tr('lobby.stateIdle')}
        </span>
      </div>
      {mustEnter && (
        <div className="lobby-enter-alert small" role="alert">
          {tr('lobby.mustEnter')}
        </div>
      )}
      {side(m.p1, 0)}
      {m.p2 && <span className="lobby-vs muted small">{tr('tour.vs')}</span>}
      {side(m.p2, 1)}
      <div className="btn-row lobby-actions">
        {mine !== null && !m.result && !started && (
          <button className={['btn', 'small', (mine === 0 ? m.p1 : m.p2!).ready ? '' : 'primary'].join(' ')} disabled={busy} onClick={() => onReady(!(mine === 0 ? m.p1 : m.p2!).ready)}>
            {(mine === 0 ? m.p1 : m.p2!).ready ? tr('tour.readyOn') : tr('tour.readyBtn')}
          </button>
        )}
        {mine !== null && !m.result && started && (
          <button className={['btn', 'small', 'primary', mustEnter ? 'pulse' : ''].join(' ')} disabled={busy} onClick={onPlay}>
            {m.room === 'playing' ? tr('tour.backToGame') : tr('tour.playMatch')}
          </button>
        )}
        {mine === null && !m.result && m.room === 'playing' && (
          <button className={['btn', 'small', calling && !judge ? 'danger' : ''].join(' ')} onClick={() => onWatch(false)}>
            {tr('tour.watch')}
          </button>
        )}
        {mine === null && judge && !m.result && (m.room === 'playing' || m.room === 'waiting') && (
          <button className={['btn', 'small', calling ? 'danger' : ''].join(' ')} onClick={() => onWatch(true)}>
            {tr('tour.watchAsJudge')}
          </button>
        )}
        {m.finalRoom && (
          <button className="btn small" onClick={onFinal}>
            {tr('ops.finalRoom')}
          </button>
        )}
      </div>
      {canDecide && <DecideMatch id={lobby.id} m={m} noShowLimit={noShowLimit} onDone={onDecided} />}
    </div>
  );
}
