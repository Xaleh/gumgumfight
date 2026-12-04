// Torneio expresso (docs/plano-secao-sala-do-tempo.md, fase 2): a área da seção "Sala do Tempo" em que o jogador
// escolhe o deck e o número de rodadas, e o servidor faz o resto. A campanha em andamento aparece num cartão (as
// rodadas, o próximo adversário e o botão de jogar); as encerradas ficam no histórico.

import { spoilerRule } from '@gumgum/engine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  api,
  canPlay,
  type DeckSummary,
  type ExpressDeck,
  type ExpressInfo,
  type ExpressRun,
  modeLabel,
  type OnlineSeat,
  type TournamentDetail,
  whyNotPlayable,
} from '../api';
import { useAuth } from '../auth';
import { type MessageKey, useT } from '../i18n';
import { fmtDate } from '../i18n/format';
import { DeckPicker } from './DeckPicker';
import { useFavoriteToggle } from './DeckTile';
import { Icon } from './Icons';
import { LeaderArt } from './LeaderArt';
import { BackButton, PanelHead } from './TimeRoomGuide';
import { firstLine, LAST_DECK, readLocal, rememberedDecks, writeLocal } from './timeRoomShared';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** As rodadas pedidas da última vez. */
const LAST_ROUNDS = 'gumgum.timeroom.expressRounds';
/** O torneio em andamento visto por último nesta aba: ao voltar do último jogo, o resultado dele aparece em destaque. */
const WATCHED = 'gumgum.timeroom.express';
const DEFAULT_ROUNDS = 4;

const BASIS: Record<ExpressInfo['field']['basis'], MessageKey> = {
  global: 'timeroom.express.basisGlobal',
  meta: 'timeroom.express.basisMeta',
  tournaments: 'timeroom.express.basisTournaments',
  even: 'timeroom.express.basisEven',
};

/** A situação de cada rodada do torneio para o jogador: vencida, perdida, a de agora ou por vir. */
export type ExpressStep = 'win' | 'loss' | 'now' | 'todo';

/** As rodadas do torneio vistas pelo jogador e a campanha dele (o bye conta como vitória; a derrota dupla, como derrota). */
export function expressSteps(
  t: Pick<TournamentDetail, 'rounds' | 'round' | 'totalRounds' | 'status'>,
  userId: string,
): { steps: ExpressStep[]; wins: number; losses: number } {
  const total = Math.max(t.totalRounds, t.rounds.length);
  const steps: ExpressStep[] = [];
  for (let i = 0; i < total; i++) {
    const m = t.rounds[i]?.matches.find((x) => x.p1.userId === userId || x.p2?.userId === userId);
    if (m?.result) steps.push(m.result === 'bye' || m.winner === userId ? 'win' : 'loss');
    else steps.push(t.status === 'running' && i === t.round - 1 ? 'now' : 'todo');
  }
  return { steps, wins: steps.filter((s) => s === 'win').length, losses: steps.filter((s) => s === 'loss').length };
}

/** As frações do campo em porcentagens inteiras que somam 100 (o maior resto fica com o que o arredondamento deixou). */
export function sharePercents(shares: number[]): number[] {
  const total = shares.reduce((s, x) => s + x, 0);
  if (!(total > 0)) return shares.map(() => 0);
  const exact = shares.map((x) => (100 * x) / total);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((s, x) => s + x, 0);
  for (const { i } of exact.map((x, i) => ({ i, rest: x - out[i] })).sort((a, b) => b.rest - a.rest || a.i - b.i)) {
    if (left-- <= 0) break;
    out[i]++;
  }
  return out;
}

export function Express({
  decks,
  setDecks,
  reload,
  onBack,
  onPlay,
  onTournament,
  onBuildDecks,
}: {
  decks: DeckSummary[];
  setDecks: React.Dispatch<React.SetStateAction<DeckSummary[]>>;
  reload: () => Promise<unknown>;
  onBack: () => void;
  onPlay: (seat: OnlineSeat, tournamentId: string) => void;
  onTournament: (id: string) => void;
  onBuildDecks: (id?: string) => void;
}) {
  const t = useT();
  const { user } = useAuth();
  const [info, setInfo] = useState<ExpressInfo | null>(null);
  /** O torneio em andamento (a página dele); null = nenhum. */
  const [run, setRun] = useState<TournamentDetail | null>(null);
  /** O torneio que acabou de terminar (o resultado em destaque). */
  const [ended, setEnded] = useState<ExpressRun | null>(null);
  const [mine, setMine] = useState('');
  const [rounds, setRoundsNow] = useState(DEFAULT_ROUNDS);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggleFavorite = useFavoriteToggle(setDecks, setError);

  const load = useCallback(async () => {
    const i = await api.tournaments.express();
    const open = i.runs.find((r) => r.status !== 'finished');
    const detail = open ? await api.tournaments.get(open.id) : null;
    setInfo(i);
    setRun(detail);
    let watched: string | null = null;
    try {
      watched = sessionStorage.getItem(WATCHED);
      if (open) sessionStorage.setItem(WATCHED, open.id);
      else sessionStorage.removeItem(WATCHED);
    } catch {
      /* sem armazenamento */
    }
    if (!open && watched && i.runs[0]?.id === watched) setEnded(i.runs[0]);
  }, []);
  useEffect(() => {
    load().catch((e) => setError(errorText(e)));
  }, [load]);
  useEffect(() => {
    if (!info) return;
    const saved = Number(readLocal(LAST_ROUNDS));
    setRoundsNow(Number.isInteger(saved) && saved >= info.minRounds && saved <= info.maxRounds ? saved : Math.min(info.maxRounds, Math.max(info.minRounds, DEFAULT_ROUNDS)));
  }, [info]);

  const mode = useMemo(
    () => ({ format: info?.field.format ?? ('standard' as const), spoilers: info?.field.spoilers ?? false, ...(info?.field.spoilerSet ? { spoilerSet: info.field.spoilerSet } : {}) }),
    [info],
  );
  const plays = useCallback((d: DeckSummary | undefined): d is DeckSummary => Boolean(d && canPlay(d, mode.format, spoilerRule(mode))), [mode]);
  // A sugestão do seu deck: o último usado na seção, senão o equipado na tela inicial, senão o primeiro que vale.
  useEffect(() => {
    if (mine || !decks.length || !info) return;
    const pick = rememberedDecks().find((id) => plays(decks.find((d) => d.id === id)));
    setMine(pick ?? decks.find((d) => plays(d) && !d.meta)?.id ?? decks.find(plays)?.id ?? '');
  }, [decks, mine, plays, info]);

  const setRounds = (n: number) => {
    setRoundsNow(n);
    writeLocal(LAST_ROUNDS, String(n));
  };
  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const myDeck = decks.find((d) => d.id === mine);
  const field = info?.field;
  const percents = useMemo(() => sharePercents(field?.decks.map((d) => d.share) ?? []), [field]);
  const roundChoices = info ? Array.from({ length: info.maxRounds - info.minRounds + 1 }, (_, i) => info.minRounds + i) : [];
  const history = info?.runs.filter((r) => r.status === 'finished') ?? [];
  const ready = Boolean(info?.botRooms && field?.decks.length && plays(myDeck));

  const start = () =>
    act(async () => {
      if (!myDeck) return;
      writeLocal(LAST_DECK, myDeck.id);
      setEnded(null);
      const created = await api.tournaments.createExpress({ deckId: myDeck.id, rounds, name: t('timeroom.express.eventName') });
      setRun(created);
      try {
        sessionStorage.setItem(WATCHED, created.id);
      } catch {
        /* sem armazenamento */
      }
      window.scrollTo?.(0, 0);
    });

  return (
    <section className="tr-panel tr-express">
      <BackButton onBack={onBack} />
      <PanelHead icon="bolt" title={t('timeroom.door.express')} help={t('timeroom.express.help')} />
      {error && <div className="error">{error}</div>}
      {info === null && !error && <p className="muted">{t('common.loading')}</p>}
      {info && !info.botRooms && <div className="error">{t('chamber.botRoomsOff')}</div>}

      {run && user && (
        <RunCard
          run={run}
          userId={user.id}
          busy={busy}
          onPlay={(matchId) => act(async () => onPlay(await api.tournaments.play(run.id, matchId), run.id))}
          onOpen={() => onTournament(run.id)}
          onLeave={() => {
            if (!window.confirm(t('timeroom.express.confirmLeave'))) return;
            void act(async () => {
              await api.tournaments.leave(run.id);
              await load();
            });
          }}
        />
      )}

      {ended && !run && (
        <div className={['tr-run', 'ended', ended.dropped ? 'dropped' : ''].join(' ')} data-testid="express-result">
          <span className="tr-run-kicker">{t(ended.dropped ? 'timeroom.express.endedDropped' : 'timeroom.express.ended')}</span>
          <strong className="tr-run-score">
            {ended.wins}–{ended.losses}
          </strong>
          {!ended.dropped && ended.rank !== null && ended.players !== null && <span>{t('timeroom.express.place', { rank: t('tour.ordinal', { n: ended.rank }), total: ended.players })}</span>}
          <button className="btn small" onClick={() => onTournament(ended.id)}>
            {t('timeroom.express.standings')}
          </button>
        </div>
      )}

      {info && !run && (
        <div className="tr-express-setup">
          <div className="tr-train-grid">
            <div className="tr-field">
              <span className="tr-field-label">{t('timeroom.train.myDeck')}</span>
              <button className="tr-deck-pick" onClick={() => setPicking(true)}>
                <LeaderArt name={myDeck?.leaderName ?? myDeck?.name} image={myDeck?.leaderImage} colors={myDeck?.colors} size="small" />
                <span className="tr-deck-pick-name">
                  <b>{myDeck?.name ?? t('timeroom.train.choose')}</b>
                  {myDeck && !plays(myDeck) && (
                    <span className="tr-deck-why">{firstLine(whyNotPlayable(myDeck, mode.format, spoilerRule(mode))) ?? t('timeroom.train.deckInvalid')}</span>
                  )}
                </span>
                <span className="tr-chip">{t('timeroom.train.change')}</span>
              </button>
            </div>
            <div className="tr-field">
              <span className="tr-field-label" id="tr-express-rounds">
                {t('timeroom.express.rounds')}
              </span>
              <div className="seg small" role="group" aria-labelledby="tr-express-rounds">
                {roundChoices.map((n) => (
                  <button key={n} type="button" className={rounds === n ? 'on' : ''} aria-pressed={rounds === n} onClick={() => setRounds(n)}>
                    {n}
                  </button>
                ))}
              </div>
              <span className="muted small">{t('timeroom.express.size', { players: 2 ** rounds, rules: modeLabel(mode) })}</span>
            </div>
          </div>
          <div className="tr-field">
            <span className="tr-field-label">{t('timeroom.express.field')}</span>
            {field && field.decks.length === 0 ? (
              <p className="muted small">{t('timeroom.express.noDecks')}</p>
            ) : (
              <ul className="tr-shares">
                {field?.decks.map((d, i) => (
                  <ShareRow key={d.deckId} deck={d} percent={percents[i]} summary={decks.find((x) => x.id === d.deckId)} />
                ))}
              </ul>
            )}
            {field && field.decks.length > 0 && (
              <span className="muted small">{field.pack ? t(BASIS[field.basis], { date: fmtDate(`${field.pack}T12:00:00`) }) : t('timeroom.express.basisNoPack')}</span>
            )}
          </div>
          <div className="tr-train-go">
            <button className="btn primary" disabled={!ready || busy} onClick={start}>
              <Icon name="bolt" size={18} />
              {busy ? t('common.loading') : t('timeroom.express.start')}
            </button>
            <span className="muted small">{t('timeroom.express.startHint')}</span>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="tr-field">
          <span className="tr-field-label">{t('timeroom.express.history')}</span>
          <ul className="tr-runs">
            {history.map((r) => (
              <li key={r.id}>
                <button className="tr-run-row" onClick={() => onTournament(r.id)}>
                  <b className="tr-run-row-score">
                    {r.wins}–{r.losses}
                  </b>
                  <span className="tr-run-row-text">
                    <b>{r.deckName ?? '?'}</b>
                    <span className="muted small">
                      {[
                        fmtDate(r.finishedAt ?? r.createdAt),
                        !r.dropped && r.rank !== null && r.players !== null ? t('timeroom.express.place', { rank: t('tour.ordinal', { n: r.rank }), total: r.players }) : null,
                        r.dropped ? t('timeroom.express.dropped') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className="tr-door-go" aria-hidden="true">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {picking && (
        <DeckPicker
          title={t('timeroom.train.myDeck')}
          context={t('decks.context.bot', { rules: modeLabel(mode) })}
          decks={decks}
          value={mine}
          canUse={(d) => canPlay(d, mode.format, spoilerRule(mode))}
          whyNot={(d) => whyNotPlayable(d, mode.format, spoilerRule(mode))}
          onPick={(id) => {
            setMine(id);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
          onFavorite={toggleFavorite}
          onEdit={(id) => onBuildDecks(id)}
          onRefresh={reload}
        />
      )}
    </section>
  );
}

/** Um deck do meta no campo: a arte do Líder, o nome e a barra com a fração dos virtuais que o jogam. */
function ShareRow({ deck, percent, summary }: { deck: ExpressDeck; percent: number; summary?: DeckSummary }) {
  return (
    <li className="tr-share">
      <LeaderArt name={summary?.leaderName ?? deck.deckName} image={summary?.leaderImage} colors={summary?.colors} size="tiny" />
      <span className="tr-share-name">{deck.deckName}</span>
      <span className="tr-share-bar" aria-hidden="true">
        <span style={{ width: `${Math.max(2, percent)}%` }} />
      </span>
      <b className="tr-share-pct">{percent}%</b>
    </li>
  );
}

/** A campanha em andamento: as rodadas, o placar, o adversário da vez e o botão de jogar. */
function RunCard({
  run,
  userId,
  busy,
  onPlay,
  onOpen,
  onLeave,
}: {
  run: TournamentDetail;
  userId: string;
  busy: boolean;
  onPlay: (matchId: number) => void;
  onOpen: () => void;
  onLeave: () => void;
}) {
  const t = useT();
  const { steps, wins, losses } = expressSteps(run, userId);
  const m = run.rounds[run.round - 1]?.matches.find((x) => x.id === run.me?.matchId);
  const opp = m && (m.p1.userId === userId ? m.p2 : m.p1);
  const oppRecord = opp ? run.standings.find((s) => s.userId === opp.userId) : undefined;
  const pilot = opp?.virtual && Number.isInteger(Number(opp.userId.slice(2))) ? t('chamber.pilot', { n: Number(opp.userId.slice(2)) }) : opp?.name;
  const stepLabel: Record<ExpressStep, MessageKey> = { win: 'timeroom.express.stepWin', loss: 'timeroom.express.stepLoss', now: 'timeroom.express.stepNow', todo: 'timeroom.express.stepTodo' };
  return (
    <div className="tr-run" data-testid="express-run">
      <div className="tr-run-head">
        <span className="tr-run-kicker">{t('tour.roundOfTotalShort', { n: run.round, total: steps.length })}</span>
        <strong className="tr-run-score">
          {wins}–{losses}
        </strong>
      </div>
      <ol className="tr-steps" aria-label={t('timeroom.express.rounds')}>
        {steps.map((s, i) => (
          <li key={i} className={`tr-step ${s}`} aria-label={`${t('tour.roundN', { n: i + 1 })}: ${t(stepLabel[s])}`} title={`${t('tour.roundN', { n: i + 1 })}: ${t(stepLabel[s])}`}>
            <span aria-hidden="true">{s === 'win' ? '✓' : s === 'loss' ? '✕' : i + 1}</span>
          </li>
        ))}
      </ol>
      {m && opp && !m.result ? (
        <>
          <div className="tr-run-opp">
            <LeaderArt name={opp.leaderName ?? opp.leader ?? opp.name} image={opp.leaderImage} colors={opp.colors} size="small" />
            <span>
              <span className="tr-field-label">{t('timeroom.express.next')}</span>
              <b>{opp.leaderName ?? opp.leader ?? '?'}</b>
              <span className="muted small">{[pilot, oppRecord ? t('chamber.opponentRecord', { wins: oppRecord.wins, losses: oppRecord.losses }) : null].filter(Boolean).join(' · ')}</span>
            </span>
          </div>
          <div className="tr-train-go">
            <button className="btn primary" disabled={busy || !run.roundStartedAt} onClick={() => onPlay(m.id)}>
              <Icon name="swords" size={18} />
              {m.room === 'playing' ? t('tour.backToGame') : t('timeroom.express.play', { n: run.round })}
            </button>
            <span className="muted small">{t('chamber.botHint')}</span>
          </div>
        </>
      ) : (
        <p className="muted small">{t('timeroom.express.between')}</p>
      )}
      <div className="btn-row">
        <button className="btn small" onClick={onOpen}>
          {t('timeroom.express.standings')}
        </button>
        <button className="btn small" disabled={busy} onClick={onLeave}>
          {t('timeroom.express.leave')}
        </button>
      </div>
    </div>
  );
}
