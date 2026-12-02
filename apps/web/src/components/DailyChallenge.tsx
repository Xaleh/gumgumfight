// Desafio do dia: a mesa (só a visão do jogador, vinda do servidor) e o painel com o objetivo, o resultado, a sequência
// de dias e o botão de compartilhar. Cada jogada vai ao servidor, que refaz a tentativa, joga pelo oponente e confere.

import type { Action, GameState } from '@gumgum/engine';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, api, type DailyPlay, type DailyResult, type DailyStatus, type DailyStreak, type DailyText, type DailyToday } from '../api';
import { dailyShareText, defenseLines, introFor, scriptName } from '../game/daily';
import { type MessageKey, useT } from '../i18n';
import { useSettings } from '../settings';
import { LessonTable, type TableGame } from './GameScreen';
import { Icon } from './Icons';

const noop = () => undefined;

type Goal = DailyToday['challenge']['goal'];
const LEVEL: Record<1 | 2 | 3, MessageKey> = { 1: 'daily.level1', 2: 'daily.level2', 3: 'daily.level3' };
const GOAL_TITLE: Record<Goal, MessageKey> = { lethal: 'daily.goal.lethal.title', survive: 'daily.goal.survive.title' };
const GOAL_BODY: Record<Goal, MessageKey> = { lethal: 'daily.goal.lethal.body', survive: 'daily.goal.survive.body' };
const FAILED: Record<Goal, MessageKey> = { lethal: 'daily.failed.lethal', survive: 'daily.failed.survive' };

export function DailyChallenge({ onExit }: { onExit: () => void }) {
  const t = useT();
  const [data, setData] = useState<DailyToday | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    api.daily
      .today()
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [attempt]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  if (!data?.view) {
    return (
      <div className="lesson-page lesson-loading">
        {error ? (
          <>
            <p className="error">{t('daily.loadFailed', { why: error })}</p>
            <div className="btn-row center">
              <button className="btn" onClick={onExit}>
                {t('daily.exit')}
              </button>
              <button className="btn primary" onClick={() => setAttempt((n) => n + 1)}>
                {t('daily.retry')}
              </button>
            </div>
          </>
        ) : (
          <p className="muted">{t('common.loading')}</p>
        )}
      </div>
    );
  }
  return <DailyRun key={data.day} data={data} start={data.view} onExit={onExit} onReload={() => setAttempt((n) => n + 1)} />;
}

function DailyRun({ data, start, onExit, onReload }: { data: DailyToday; start: GameState; onExit: () => void; onReload: () => void }) {
  const t = useT();
  const [view, setView] = useState(start);
  const [status, setStatus] = useState<DailyStatus>('playing');
  const [result, setResult] = useState<DailyResult>(data.result);
  const [streak, setStreak] = useState<DailyStreak>(data.streak);
  const [error, setError] = useState<string | null>(null);
  const [dayOver, setDayOver] = useState(false);
  const [busy, setBusy] = useState(false);
  // A dica (de quem já pediu) e a explicação (de quem já resolveu) chegam do servidor só nessa hora.
  const [hint, setHint] = useState<DailyText | null>(data.hint ?? null);
  const [explain, setExplain] = useState<DailyText | null>(data.explain ?? null);
  const actions = useRef<Action[]>([]);
  const busyRef = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;

  /** Manda a lista inteira de jogadas; o servidor devolve a mesa depois delas (e das respostas do oponente). */
  const send = useCallback(
    async (next: Action[]) => {
      busyRef.current = true;
      setBusy(true);
      try {
        const r: DailyPlay = await api.daily.play(data.day, next);
        actions.current = r.error ? next.slice(0, r.applied) : next;
        setView(r.view);
        statusRef.current = r.status;
        setStatus(r.status);
        setResult(r.result);
        setStreak(r.streak);
        if (r.hint) setHint(r.hint);
        if (r.explain) setExplain(r.explain);
        setError(r.error ? r.error.message : null);
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) setDayOver(true);
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [data.day],
  );

  /** Jogadas esperando o pedido em andamento (a mesa manda várias de uma vez, como os DON!! arrastados juntos). */
  const queued = useRef<Action[]>([]);
  const flush = useCallback(async () => {
    while (queued.current.length && !busyRef.current && statusRef.current === 'playing') {
      const batch = queued.current.splice(0);
      await send([...actions.current, ...batch]);
    }
    queued.current = [];
  }, [send]);
  const dispatch = useCallback(
    (a: Action) => {
      if (a.type === 'concede') return onExit();
      if (statusRef.current !== 'playing') return;
      queued.current.push(a);
      if (queued.current.length === 1 && !busyRef.current) queueMicrotask(() => void flush());
    },
    [flush, onExit],
  );
  const undo = useCallback(() => {
    if (busyRef.current || !actions.current.length) return;
    void send(actions.current.slice(0, -1));
  }, [send]);
  const askHint = useCallback(async () => {
    try {
      const r = await api.daily.hint(data.day);
      setHint(r.hint);
      setResult(r.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [data.day]);
  const retry = () => {
    actions.current = [];
    queued.current = [];
    statusRef.current = 'playing';
    setView(start);
    setStatus('playing');
    setError(null);
  };

  const game: TableGame = {
    state: view,
    dispatch,
    error,
    setError,
    human: 0,
    paused: false,
    setPaused: noop,
    speed: 1,
    setSpeed: noop,
    auto: false,
    setAuto: noop,
    undo,
    canUndo: status === 'playing' && actions.current.length > 0 && !busy,
    actions: () => actions.current,
    downloadReplay: noop,
    // A mão do oponente que o enunciado abre aparece de frente (as cartas que ele compra depois continuam de verso).
    openOpponentHand: data.challenge.revealHand,
  };
  const panel = (
    <DailyPanel
      data={data}
      view={view}
      status={status}
      result={result}
      streak={streak}
      busy={busy}
      dayOver={dayOver}
      hint={hint}
      explain={explain}
      onHint={askHint}
      onRetry={retry}
      onReload={onReload}
      onExit={onExit}
    />
  );
  return <LessonTable game={game} onExit={onExit} tutorial={{ coach: panel, hidePrompt: status !== 'playing', floatAt: 'top', reserve: true, exitLabel: t('daily.exit') }} />;
}

function DailyPanel({
  data,
  view,
  status,
  result,
  streak,
  busy,
  dayOver,
  hint,
  explain,
  onHint,
  onRetry,
  onReload,
  onExit,
}: {
  data: DailyToday;
  view: GameState;
  status: DailyStatus;
  result: DailyResult;
  streak: DailyStreak;
  busy: boolean;
  dayOver: boolean;
  hint: DailyText | null;
  explain: DailyText | null;
  onHint: () => void;
  onRetry: () => void;
  onReload: () => void;
  onExit: () => void;
}) {
  const t = useT();
  // No celular o painel flutua sobre a mesa: começa recolhido, numa barra só (o objetivo e de quem é a vez), e a mesa
  // se ajusta para caber abaixo dela (`reserve`): nada do lado do oponente fica coberto.
  const [collapsed, setCollapsed] = useState(() => !window.matchMedia('(min-width: 1000px)').matches);
  const [shared, setShared] = useState(false);
  const { goal } = data.challenge;
  const { locale } = useSettings();
  const intro = introFor(data.challenge.intro, locale);
  const hintText = introFor(hint, locale);
  const explainText = introFor(explain, locale);
  const level = ([1, 2, 3] as const).includes(data.challenge.level) ? data.challenge.level : 1;
  // A dica só se oferece depois de uma tentativa terminada sem resolver: primeiro se tenta sozinho.
  const canAskHint = data.challenge.hasHint && !hintText && !result.solved && result.attempts > 0;
  // Quem já resolveu e joga de novo abre a explicação quando quiser (ela não cobre a mesa à toa).
  const [showExplain, setShowExplain] = useState(false);
  const yourTurn = view.phase !== 'gameover' && (view.pending ? view.pending.player === 0 : view.activePlayer === 0);
  useEffect(() => {
    if (status !== 'playing') setCollapsed(false);
  }, [status]);
  // Tentativa nova no celular: o painel volta a ser a barra, com a mesa inteira à vista.
  const retry = () => {
    onRetry();
    if (!window.matchMedia('(min-width: 1000px)').matches) setCollapsed(true);
  };

  const share = async () => {
    const text = dailyShareText(t, data, result, streak, location.origin);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setShared(true);
      }
    } catch {
      /* compartilhamento cancelado */
    }
  };

  const head = (
    <div className="coach-head">
      <span className="coach-avatar" aria-hidden="true">
        <Icon name="star" size={22} />
      </span>
      <div className="coach-head-text">
        <span className="daily-kicker-row">
          <span className="coach-kicker">{t('daily.kicker', { n: data.number })}</span>
          <span className={`daily-level l${level}`} title={t('daily.levelLabel', { level: t(LEVEL[level]) })}>
            <span className="daily-level-pips" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= level ? 'on' : ''} />
              ))}
            </span>
            {t(LEVEL[level])}
          </span>
        </span>
        {streak.current > 0 && <span className="daily-streak">🔥 {t('daily.streak', { n: streak.current })}</span>}
      </div>
      <button type="button" className="coach-collapse" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed} aria-label={t('tutorial.collapse')}>
        <Icon name="chevron" size={16} />
      </button>
    </div>
  );

  return (
    <div className={['coach', 'daily-panel', collapsed ? 'collapsed' : ''].join(' ')} role="region" aria-live="polite" aria-label={t('daily.title')}>
      {head}
      <h3 className="coach-title">{t(GOAL_TITLE[goal])}</h3>
      {status === 'playing' && (
        <>
          {intro && <p className="coach-body daily-intro">{intro}</p>}
          <p className="coach-body">{t(GOAL_BODY[goal])}</p>
          {goal === 'lethal' && (
            <div className="daily-defense">
              <span className="daily-defense-title">{t('daily.defense.title')}</span>
              <ul>
                {defenseLines(data.challenge.defense).map((k) => (
                  <li key={k}>{t(k)}</li>
                ))}
              </ul>
            </div>
          )}
          {goal === 'survive' && (
            <ol className="daily-attacks">
              {data.challenge.attacks.map((a, i) => (
                <li key={i}>{t('daily.attack', { attacker: scriptName(t, view, a.attacker, 'attacker'), target: scriptName(t, view, a.target, 'target') })}</li>
              ))}
            </ol>
          )}
          {data.challenge.revealHand && (
            <p className="coach-body muted small">{view.players[1].hand.length ? t('daily.revealHand') : t('daily.emptyHand')}</p>
          )}
          {data.challenge.revealLife && <p className="coach-body muted small">{t(goal === 'lethal' ? 'daily.revealLife.lethal' : 'daily.revealLife.survive')}</p>}
          <div className={['coach-do', yourTurn && !busy ? '' : 'wait'].join(' ')}>
            <Icon name={yourTurn && !busy ? 'play' : 'history'} size={18} />
            <span>{yourTurn && !busy ? t('daily.yourMove') : t('daily.wait')}</span>
          </div>
          {hintText && (
            <p className="coach-body daily-hint">
              <strong>{t('daily.hint.title')}:</strong> {hintText}
            </p>
          )}
          {canAskHint && (
            <button type="button" className="btn small daily-hint-ask" onClick={onHint} title={t('daily.hint.note')}>
              {t('daily.hint.show')}
            </button>
          )}
          {result.solved && <p className="coach-body muted small">{t('daily.alreadySolved')}</p>}
          {result.solved && explainText && !showExplain && (
            <button type="button" className="btn small daily-hint-ask" onClick={() => setShowExplain(true)}>
              {t('daily.explain.show')}
            </button>
          )}
          {result.solved && explainText && showExplain && <DailyExplain text={explainText} />}
        </>
      )}
      {status === 'solved' && (
        <div className="daily-outcome ok" role="status">
          <Icon name="check" size={26} stroke={3} />
          <div>
            <strong>{t('daily.solvedTitle')}</strong>
            <span>{t('daily.attempts', { n: result.attempts })}</span>
          </div>
        </div>
      )}
      {status === 'solved' && explainText && <DailyExplain text={explainText} />}
      {status === 'failed' && (
        <div className="coach-fail" role="alert">
          <p>{t(FAILED[goal])}</p>
          {hintText && (
            <p className="daily-hint">
              <strong>{t('daily.hint.title')}:</strong> {hintText}
            </p>
          )}
          <div className="btn-row">
            <button type="button" className="btn primary" onClick={retry}>
              {t('daily.retry')}
            </button>
            {canAskHint && (
              <button type="button" className="btn" onClick={onHint} title={t('daily.hint.note')}>
                {t('daily.hint.show')}
              </button>
            )}
          </div>
          {canAskHint && <p className="muted small">{t('daily.hint.note')}</p>}
        </div>
      )}
      {dayOver && (
        <div className="coach-fail" role="alert">
          <p>{t('daily.dayOver')}</p>
          <button type="button" className="btn primary" onClick={onReload}>
            {t('daily.openToday')}
          </button>
        </div>
      )}
      {status !== 'playing' && (
        <>
          <DailyHistory data={data} result={result} />
          <p className="coach-body small">
            {t('daily.best', { n: streak.best })} · {t('daily.solvedTotal', { n: streak.solved })}
          </p>
          <p className="coach-body muted small">{t('daily.tomorrow')}</p>
        </>
      )}
      <div className="coach-actions">
        <button type="button" className="btn" onClick={onExit}>
          {t('daily.exit')}
        </button>
        {status === 'solved' && (
          <button type="button" className="btn" onClick={retry}>
            {t('daily.playAgain')}
          </button>
        )}
        {(status !== 'playing' || result.attempts > 0) && (
          <button type="button" className="btn primary" onClick={() => void share()}>
            <Icon name="share" size={16} />
            {shared ? t('daily.copied') : t('daily.share')}
          </button>
        )}
      </div>
    </div>
  );
}

/** Por que a linha certa funciona (e as mais comuns não): só aparece para quem resolveu. */
function DailyExplain({ text }: { text: string }) {
  const t = useT();
  return (
    <div className="daily-explain">
      <strong>{t('daily.explain.title')}</strong>
      {text.split(/\n+/).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/** Os últimos dias publicados: ✅ resolvido, ⬛ não (o de hoje com o resultado de agora). */
function DailyHistory({ data, result }: { data: DailyToday; result: DailyResult }) {
  const t = useT();
  const days = data.history
    .filter((h) => h.day < data.day)
    .slice(0, 6)
    .reverse();
  return (
    <div className="daily-history" aria-label={t('daily.history')}>
      {days.map((h) => (
        <span key={h.day} className={h.solved ? 'ok' : ''} title={`#${h.number}`}>
          {h.solved ? '✅' : '⬛'}
        </span>
      ))}
      <span className={result.solved ? 'ok today' : 'today'} title={`#${data.number}`}>
        {result.solved ? '✅' : '⬛'}
      </span>
    </div>
  );
}

/** Desafio do dia na coluna da direita da home: título, como foi hoje, a sequência de dias e o link para jogar (ou ver de novo). */
export function DailyCard({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const [data, setData] = useState<DailyToday | null>(null);
  useEffect(() => {
    let alive = true;
    api.daily
      .today(true)
      .then((d) => alive && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  if (!data) return null;
  const cardLevel = ([1, 2, 3] as const).includes(data.challenge.level) ? data.challenge.level : 1;
  return (
    <section className="daily-card" aria-labelledby="daily-card-title">
      <div className="daily-card-top">
        <span className="daily-card-ico" aria-hidden="true">
          <Icon name="star" size={18} />
        </span>
        <span className="daily-card-kicker">{t('daily.kicker', { n: data.number })}</span>
        <span className={`daily-level l${cardLevel}`}>
          <span className="daily-level-pips" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <i key={n} className={n <= cardLevel ? 'on' : ''} />
            ))}
          </span>
          {t(LEVEL[cardLevel])}
        </span>
        {data.streak.current > 0 && <span className="daily-card-streak">🔥 {t('daily.streak', { n: data.streak.current })}</span>}
      </div>
      <h2 id="daily-card-title" className="daily-card-title">
        {t(GOAL_TITLE[data.challenge.goal])}
      </h2>
      <p className="daily-card-sub">{data.result.solved ? t('daily.homeSolved', { n: data.result.attempts }) : t('daily.homeSub', { n: data.stats.solvers })}</p>
      <button type="button" className="daily-card-link" onClick={onOpen}>
        {data.result.solved ? t('daily.homeAgain') : t('daily.homeCta')}
        <Icon name="chevron" size={16} />
      </button>
    </section>
  );
}
