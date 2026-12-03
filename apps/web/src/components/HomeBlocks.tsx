// Blocos da Home: partidas ao vivo (no alto), torneios e Líderes mais jogados da semana.

import { useEffect, useRef, useState } from 'react';
import {
  api,
  type LiveRoom,
  type OnlineSeat,
  type RoomQueue,
  STRUCTURE_LABEL,
  TOURNAMENT_STATUS_LABEL,
  modeLabel,
  type TournamentMine,
  type TournamentSummary,
  type WatchTarget,
} from '../api';
import { daysLeft, fmtLeagueDay, fmtPoints, leagueToday } from '../crewLink';
import { type Locale, type MessageKey, type Translate, useLocale, useT } from '../i18n';
import { fmtTime, fmtWeekdayTime } from '../i18n/format';
import { poll } from '../poll';
import { CrewBadge, CrewName } from './CrewBadge';
import { Icon } from './Icons';
import { LeaderArt } from './LeaderArt';
import type { PendingTour } from '../tourPending';

/**
 * Busca `load` agora e a cada `ms` enquanto a aba está visível (e de novo ao voltar
 * para ela), sem sobrepor consultas e espaçando as tentativas quando falha (ver `poll`).
 * `null` = ainda sem resposta.
 */
export function usePoll<T>(load: () => Promise<T>, ms: number): T | null {
  const [value, setValue] = useState<T | null>(null);
  const loader = useRef(load);
  loader.current = load;
  useEffect(() => {
    let stop = false;
    const cancel = poll(() => loader.current().then((v) => !stop && setValue(v)), ms);
    return () => {
      stop = true;
      cancel();
    };
  }, [ms]);
  return value;
}

/** Hora atual, atualizada a cada `ms` (contagens regressivas). */
export function useNow(ms: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}

/** Chave do dicionário de cada tipo de sala (mostrar com `t(QUEUE_KEY[queue])`). */
export const QUEUE_KEY: Record<RoomQueue, MessageKey> = {
  private: 'home.queue.private',
  casual: 'home.queue.casual',
  ranked: 'home.queue.ranked',
  bot: 'home.queue.bot',
  tournament: 'home.queue.tournament',
};

function LiveRow({ room, onWatch }: { room: LiveRoom; onWatch: (t: WatchTarget) => void }) {
  const t = useT();
  const [a, b] = room.players;
  const name = (p: LiveRoom['players'][number]) => p.leaderName ?? p.name;
  const where = room.tournament ? `${room.tournament.name} · ${room.tournament.label}` : t(QUEUE_KEY[room.queue]);
  const versus = t('home.versus', { a: name(a), b: name(b) });
  // A linha inteira é o botão de assistir (alvo grande, cabe na coluna estreita do topo).
  return (
    <button type="button" className="live-row" onClick={() => onWatch({ roomId: room.id, hands: false })} aria-label={`${t('home.watch')}: ${versus}`}>
      <span className="live-leaders" aria-hidden="true">
        {room.players.map((p, i) => (
          <LeaderArt key={i} name={name(p)} image={p.leaderImage} colors={p.colors} size="tiny" />
        ))}
      </span>
      <span className="live-info">
        <strong>{versus}</strong>
        <span>{t('home.whereTurn', { where, turn: room.turn })}</span>
      </span>
      {room.spectators > 0 && (
        <span className="eyes" title={t('home.watching', { n: room.spectators })}>
          <Icon name="eye" size={14} />
          {room.spectators}
        </span>
      )}
      <span className="live-go" aria-hidden="true">
        <Icon name="chevron" size={16} />
      </span>
    </button>
  );
}

/**
 * "Ao vivo agora" (sugestão da comunidade: quem chega já vê alguém jogando): quadro da coluna
 * da direita do topo da Home, entre os números ao vivo e o desafio do dia. Até 2 partidas públicas
 * (com 3, a coluna passava da altura do card "Escolha seu modo").
 */
export function LiveNow({ onWatch, onAll }: { onWatch: (t: WatchTarget) => void; onAll: () => void }) {
  const t = useT();
  const live = usePoll(() => api.online.live(), 15_000);
  const rooms = (live?.rooms ?? []).filter((r) => !r.mine && r.players.length === 2).slice(0, 2);
  return (
    <section id="home-live-block" className="hero-live" aria-labelledby="home-live">
      <div className="hero-live-head">
        <h2 id="home-live">
          <span className="rec-dot" aria-hidden="true" />
          {t('home.liveNow')}
        </h2>
        <button type="button" className="hero-live-all" onClick={onAll}>
          {t('home.seeAllMatches')}
        </button>
      </div>
      {live === null ? (
        <p className="hero-live-empty">{t('common.loading')}</p>
      ) : rooms.length ? (
        <div className="live-list">
          {rooms.map((r) => (
            <LiveRow key={r.id} room={r} onWatch={onWatch} />
          ))}
        </div>
      ) : (
        <p className="hero-live-empty">{t('home.noLive')}</p>
      )}
    </section>
  );
}

const clockTime = (iso: string | null, locale: Locale) => (iso ? fmtTime(iso, locale) : '');

/** "restam 4min30s". */
function countdown(deadline: string, now: number, t: Translate) {
  const left = Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1000));
  return left ? t('home.timeLeft', { m: Math.floor(left / 60), s: String(left % 60).padStart(2, '0') }) : t('home.deadlinePassed');
}

/**
 * Atalho da tela inicial para o torneio em jogo: check-in aberto, a partida da rodada
 * (entrar na sala) ou a espera pela próxima rodada.
 */
export function TournamentBanner({
  entry,
  onOpen,
  onPlay,
  onCheckIn,
  onReady,
}: {
  entry: TournamentMine;
  onOpen: () => void;
  /** Entra na sala da partida (devolve o assento). */
  onPlay: () => Promise<OnlineSeat>;
  onCheckIn: () => Promise<unknown>;
  /** "Estou pronto" enquanto o organizador não inicia a rodada. */
  onReady?: (ready: boolean) => Promise<unknown>;
}) {
  const t = useT();
  const locale = useLocale();
  const now = useNow(1000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const act = (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    fn()
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false));
  };
  const m = entry.match;
  const pending = entry.status === 'running' && m && m.opponent && !m.result;
  let title: string;
  let sub: string;
  let action: { label: string; run: () => void };
  if (entry.status === 'registration') {
    title = t('home.checkInOpenFor', { name: entry.name });
    sub = entry.checkedIn
      ? t('home.checkedInStarts', { time: clockTime(entry.startsAt, locale) })
      : t('home.confirmPresence', { time: clockTime(entry.startsAt, locale) });
    action = entry.checkedIn ? { label: t('home.openTournament'), run: onOpen } : { label: t('home.doCheckIn'), run: () => act(onCheckIn) };
  } else if (pending && entry.roundStarted === false) {
    const params = { name: entry.name, label: entry.label, table: m.table, opponent: m.opponent, game: m.game };
    title = m.bestOf > 1 ? t('home.matchTitleGame', params) : t('home.matchTitle', params);
    sub = t('tour.waitingBegin');
    action = onReady
      ? { label: m.ready ? t('tour.readyOn') : t('tour.readyBtn'), run: () => act(() => onReady(!m.ready)) }
      : { label: t('home.openTournament'), run: onOpen };
  } else if (pending) {
    const params = { name: entry.name, label: entry.label, table: m.table, opponent: m.opponent, game: m.game };
    title = m.bestOf > 1 ? t('home.matchTitleGame', params) : t('home.matchTitle', params);
    sub =
      m.room === 'playing'
        ? t('home.matchRunning')
        : entry.deadline
          ? t('home.enterUntil', { time: clockTime(entry.deadline, locale), left: countdown(entry.deadline, now, t) })
          : m.room === 'waiting'
            ? t('home.oneWaiting')
            : t('home.firstWaits');
    action = { label: m.room === 'playing' ? t('home.backToGame') : t('home.enterRoom'), run: () => act(onPlay) };
  } else {
    title = t('home.tournamentRunning', { name: entry.name });
    sub = m && !m.opponent ? t(m.result === 'loss' ? 'home.lateEntry' : 'home.bye') : t('home.roundDone');
    action = { label: t('home.openTournament'), run: onOpen };
  }
  return (
    <div className="home-banner tournament" role="status">
      <span className="play-ico">
        <Icon name="crown" size={16} />
      </span>
      <div className="home-banner-text">
        <strong>{title}</strong>
        <span>{error ?? sub}</span>
      </div>
      <button type="button" className="btn primary" disabled={busy} onClick={action.run}>
        {action.label}
      </button>
      {action.run !== onOpen && (
        <button type="button" className="btn" onClick={onOpen}>
          {t('home.openTournament')}
        </button>
      )}
    </div>
  );
}

/**
 * Inscrição deixada pela metade (tourPending.ts): o jogador foi montar o deck para um torneio e ainda
 * não confirmou. Some quando ele se inscreve, quando o torneio fecha as inscrições ou ao dispensar.
 */
export function PendingTourBanner({ pending, onOpen, onDismiss }: { pending: PendingTour; onOpen: () => void; onDismiss: () => void }) {
  const t = useT();
  return (
    <div className="home-banner tournament pending" role="status">
      <span className="play-ico">
        <Icon name="deck" size={16} />
      </span>
      <div className="home-banner-text">
        <strong>{t('home.pendingTour', { name: pending.name })}</strong>
        <span>{t(pending.deckId ? 'home.pendingTourConfirm' : 'home.pendingTourBuild')}</span>
      </div>
      <button type="button" className="btn primary" onClick={onOpen}>
        {t('home.pendingTourContinue')}
      </button>
      <button type="button" className="btn" onClick={onDismiss}>
        {t('home.pendingTourDismiss')}
      </button>
    </div>
  );
}

function when(iso: string | null, locale: Locale) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return fmtWeekdayTime(d, locale);
}

function TournamentRow({ t: tour, onOpen }: { t: TournamentSummary; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  const side =
    tour.status === 'running'
      ? tour.totalRounds
        ? t('home.roundOf', { n: tour.round, total: tour.totalRounds })
        : t('home.round', { n: tour.round })
      : when(tour.startsAt, locale);
  const checkInOpen = tour.status === 'registration' && tour.checkInOpensAt && new Date(tour.checkInOpensAt).getTime() <= Date.now();
  const count = `${tour.players}${tour.maxPlayers ? `/${tour.maxPlayers}` : ''}`;
  return (
    <button type="button" className={['tour-item', tour.status, tour.official ? 'official' : ''].join(' ')} onClick={onOpen}>
      <span className="tour-item-top">
        <span>{checkInOpen ? t('home.checkInOpen') : t(TOURNAMENT_STATUS_LABEL[tour.status])}</span>
        {side && <span className="muted">{side}</span>}
      </span>
      <strong>
        {tour.official && <span title={t('tour.officialBadge')}>⚓ </span>}
        {tour.name}
      </strong>
      {tour.prize && <span className="sub tour-item-prize">🏆 {tour.prize}</span>}
      <span className="sub">
        {t(STRUCTURE_LABEL[tour.structure])} · {modeLabel(tour)} ·{' '}
        {tour.status === 'registration' ? t('home.registered', { count }) : t('home.playersCount', { count })}
      </span>
    </button>
  );
}

export function TournamentsBlock({
  list,
  onOpen,
}: {
  list: { tournaments: TournamentSummary[]; canCreate: boolean } | null;
  onOpen: (id?: string) => void;
}) {
  const t = useT();
  const open = (list?.tournaments ?? [])
    .filter((t) => t.status !== 'finished')
    // Torneios do time primeiro; depois os em andamento.
    .sort((a, b) => Number(b.official) - Number(a.official) || (a.status === b.status ? 0 : a.status === 'running' ? -1 : 1))
    .slice(0, 3);
  return (
    <section className="home-block" aria-labelledby="home-tournaments">
      <div className="block-head">
        <h2 id="home-tournaments">{t('home.tournaments')}</h2>
        <button type="button" className="text-link" onClick={() => onOpen()}>
          {t('home.seeAllTournaments')}
        </button>
      </div>
      {list === null ? (
        <p className="block-empty">{t('common.loading')}</p>
      ) : open.length ? (
        open.map((tour) => <TournamentRow key={tour.id} t={tour} onOpen={() => onOpen(tour.id)} />)
      ) : (
        <p className="block-empty">{list.canCreate ? t('home.noTournamentsCreate') : t('home.noTournaments')}</p>
      )}
    </section>
  );
}

/** As seis cores de carta (com nome traduzido em `deck.color.*`). */
const CARD_COLORS = new Set(['red', 'green', 'blue', 'purple', 'black', 'yellow']);

export function MetaBlock({ onStats }: { onStats: () => void }) {
  const t = useT();
  const stats = usePoll(() => api.stats({ days: '7' }), 5 * 60_000);
  const total = stats?.leaders.reduce((n, l) => n + l.games, 0) ?? 0;
  const top = [...(stats?.leaders ?? [])].sort((a, b) => b.games - a.games).slice(0, 5);
  const max = top[0]?.games ?? 0;
  return (
    <section className="home-block" aria-labelledby="home-meta">
      <div className="block-head">
        <h2 id="home-meta">{t('home.meta')}</h2>
        <button type="button" className="text-link" onClick={onStats}>
          {t('home.stats')}
        </button>
      </div>
      <p className="block-sub">{t('home.metaSub')}</p>
      {stats === null ? (
        <p className="block-empty">{t('common.loading')}</p>
      ) : top.length ? (
        top.map((l, i) => {
          const info = stats.cards[l.leader];
          const color = info?.colors[0] === 'blue' ? 'blue-card' : (info?.colors[0] ?? 'red');
          const colorNames = (info?.colors ?? []).filter((c) => CARD_COLORS.has(c)).map((c) => t(`deck.color.${c}` as MessageKey));
          return (
            <div key={l.leader} className="meta-row" style={{ ['--card-color' as string]: `var(--${color})` }}>
              <span className="meta-rank">{i + 1}</span>
              <div className="meta-name">
                <span className="meta-name-line">
                  <span className="meta-leader">{info?.name ?? l.leader}</span>
                  {/* Com a cor ao lado: o mesmo Líder aparece em cores diferentes (Luffy Roxo, Luffy Verde). */}
                  {colorNames.length > 0 && (
                    <span className="meta-color">
                      <i aria-hidden="true" />
                      {colorNames.join('/')}
                    </span>
                  )}
                </span>
                <div className="meta-bar">
                  <i style={{ width: `${Math.max(4, Math.round((l.games / max) * 100))}%` }} />
                </div>
              </div>
              <span className="meta-pct">{Math.round((l.games / total) * 100)}%</span>
            </div>
          );
        })
      ) : (
        <p className="block-empty">{t('home.noMeta')}</p>
      )}
    </section>
  );
}

/**
 * A liga em andamento (ou a próxima) na tela inicial: a posição de quem está logado, o líder e o melhor bando.
 * Sem liga publicada, o bloco não aparece.
 */
export function LeagueBlock({ onOpen, onCrews }: { onOpen: (id?: string) => void; onCrews: () => void }) {
  const t = useT();
  const locale = useLocale();
  const list = usePoll(() => api.leagues.list(), 5 * 60_000);
  const league = list?.leagues.find((l) => l.status === 'running') ?? list?.leagues.find((l) => l.status === 'upcoming');
  if (!league) return null;
  return (
    <section className="home-block league-block" aria-labelledby="home-league">
      <div className="block-head">
        <h2 id="home-league">{t('league.home.title')}</h2>
        <button type="button" className="text-link" onClick={() => onOpen(league.id)}>
          {t('league.home.open')}
        </button>
      </div>
      <p className="block-sub">
        <b>{league.name}</b> ·{' '}
        {league.status === 'running' ? t('league.daysLeft', { n: daysLeft(league.endsOn, leagueToday()) }) : t('league.startsOn', { date: fmtLeagueDay(league.startsOn, locale) })}
        {league.tournamentsPlanned ? ` · ${t('league.tournamentsOf', { done: league.tournamentsDone, planned: league.tournamentsPlanned })}` : ''}
      </p>
      {league.status === 'running' && (
        <>
          {league.me ? (
            <p className="league-block-me">{t('league.home.me', { rank: league.me.rank, points: fmtPoints(league.me.points, locale) })}</p>
          ) : (
            <p className="block-empty">{league.leader ? t('league.home.meNone') : t('league.home.noPoints')}</p>
          )}
          {league.leader && (
            <p className="league-block-line">
              <CrewBadge crew={league.leader.crew} /> {t('league.home.leader', { name: league.leader.name, points: fmtPoints(league.leader.points, locale) })}
            </p>
          )}
          {league.leaderCrew && (
            <p className="league-block-line">
              <CrewName crew={league.leaderCrew.crew}>{t('league.home.leaderCrew', { name: league.leaderCrew.crew.name, points: fmtPoints(league.leaderCrew.points, locale) })}</CrewName>
            </p>
          )}
        </>
      )}
      <button type="button" className="text-link league-block-crews" onClick={onCrews}>
        {t('league.seeCrews')}
      </button>
    </section>
  );
}
