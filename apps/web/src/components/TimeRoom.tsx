// A seção "Sala do Tempo" (docs/plano-secao-sala-do-tempo.md): a casa do treino do Time. Um saguão com as portas
// (treino contra o Bot do Time, torneio simulado, guias dos decks do meta, relatórios e, para o Dev, a oficina), cada
// uma abrindo uma área. Só entra quem tem a marca Time (ou o Dev); só o Dev atualiza o que está aqui.

import { type PlayerId, playMode, type PlayMode, spoilerRule } from '@gumgum/engine';
import { lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  api,
  ApiError,
  canPlay,
  currentSpoilerSet,
  type DeckSummary,
  type MetaDeckInfo,
  modeLabel,
  type OnlineSeat,
  TOURNAMENT_STATUS_LABEL,
  type TournamentSummary,
  whyNotPlayable,
} from '../api';
import { useAuth } from '../auth';
import { buildSetup } from '../game/setup';
import type { GameSetup } from '../game/useGame';
import { type MessageKey, useT } from '../i18n';
import { useSettings } from '../settings';
import { PageMenu } from './AppShell';
import { DeckPicker, RANDOM_DECK } from './DeckPicker';
import { cardColorVar, useFavoriteToggle } from './DeckTile';
import { Icon, type IconName } from './Icons';
import { LeaderArt } from './LeaderArt';
import { MetaRoutine } from './MetaRoutine';
import { BotReports, MetaDecksPanel } from './TeamBot';
import { BackButton, TimeRoomGuide } from './TimeRoomGuide';

const ChamberForm = lazy(() => import('./Chamber').then((m) => ({ default: m.ChamberForm })));

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export type TimeRoomArea =
  | { name: 'hall' }
  | { name: 'train'; opp?: string }
  | { name: 'events' }
  | { name: 'new-event' }
  | { name: 'guides' }
  | { name: 'guide'; id: string }
  | { name: 'reports' }
  | { name: 'workshop' };

const LAST_DECK = 'gumgum.timeroom.deck';
const LAST_RULES = 'gumgum.timeroom.rules';
/** O deck equipado na tela inicial: a sugestão de quem ainda não treinou por aqui. */
const HOME_DECKS = 'gumgum.lastDecks';

type Rules = 'released' | 'spoilers' | 'free';
const RULES: ReadonlyArray<[Rules, MessageKey]> = [
  ['released', 'menu.rulesReleased'],
  ['spoilers', 'menu.rulesSpoilers'],
  ['free', 'menu.rulesFree'],
];
const FIRST: ReadonlyArray<['random' | '0' | '1', MessageKey]> = [
  ['random', 'menu.firstRandom'],
  ['0', 'menu.you'],
  ['1', 'menu.botName'],
];

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sem armazenamento local */
  }
};

/** A primeira linha de um aviso longo (um deck fora das regras lista carta por carta), com a conta das demais. */
export function firstLine(text: string | null): string | null {
  if (!text) return null;
  const lines = text.split('\n').filter((l) => l.trim());
  return lines.length > 1 ? `${lines[0]} (+${lines.length - 1})` : (lines[0] ?? null);
}

/** As regras do treino: Standard só com as cartas lançadas, com a próxima coleção, ou Livre. */
export function trainMode(rules: Rules, spoilerSet = currentSpoilerSet()): PlayMode {
  if (rules === 'free') return playMode('free', true);
  return { ...playMode('standard', rules === 'spoilers'), ...(rules === 'spoilers' && spoilerSet ? { spoilerSet } : {}) };
}

export function TimeRoom({
  dev,
  initialArea,
  onExit,
  onStart,
  onOnline,
  onTournament,
  onReplay,
  onBuildDecks,
}: {
  /** O Dev vê a Oficina e os botões que atualizam a seção. */
  dev: boolean;
  /** A área em que a seção abre (a volta de um jogo ou de uma sala); sem ela, o saguão. */
  initialArea?: 'train' | 'events' | 'reports';
  onExit: () => void;
  /** Treino no navegador (sem o bot do servidor). */
  onStart: (setup: GameSetup) => void;
  /** Treino na sala do servidor. */
  onOnline: (seat: OnlineSeat) => void;
  /** Abre a página de uma sala do torneio simulado. */
  onTournament: (id: string) => void;
  onReplay: (setup: GameSetup) => void;
  onBuildDecks: (id?: string) => void;
}) {
  const t = useT();
  const settings = useSettings();
  const [area, setArea] = useState<TimeRoomArea>(initialArea ? ({ name: initialArea } as TimeRoomArea) : { name: 'hall' });
  const [metaDecks, setMetaDecks] = useState<MetaDeckInfo[] | null>(null);
  const [decks, setDecks] = useState<DeckSummary[]>([]);
  const [rooms, setRooms] = useState<{ tournaments: TournamentSummary[]; canChamber: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDecks = useCallback(() => api.decks().then(setDecks), []);
  useEffect(() => {
    let stop = false;
    api.bot
      .profiles()
      .then((p) => !stop && setMetaDecks(p.decks))
      .catch((e) => !stop && setError(errorText(e)));
    loadDecks().catch(() => undefined);
    api.tournaments
      .chambers()
      .then((r) => !stop && setRooms({ tournaments: r.tournaments, canChamber: Boolean(r.canChamber) }))
      .catch(() => undefined);
    return () => {
      stop = true;
    };
  }, [loadDecks]);
  // Cada área começa do alto da página.
  useEffect(() => {
    window.scrollTo?.(0, 0);
  }, [area]);

  const hall = () => setArea({ name: 'hall' });
  const summaryOf = (id: string) => decks.find((d) => d.id === id);
  const openRooms = rooms?.tournaments.filter((r) => r.status !== 'finished') ?? [];
  const guides = metaDecks?.filter((d) => d.hasGuide).length ?? 0;

  if (area.name === 'new-event') {
    return (
      <div className={`timeroom anim-${settings.animations}`}>
        <Suspense fallback={<p className="muted">{t('common.loading')}</p>}>
          <ChamberForm onCancel={() => setArea({ name: 'events' })} onSaved={(saved) => onTournament(saved.id)} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className={`coverage timeroom anim-${settings.animations}`} data-area={area.name}>
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('admin.menu')}
        </button>
        <h2>
          <Icon name="hourglass" size={18} /> {t('timeroom.title')}
        </h2>
        <PageMenu />
      </header>
      {area.name === 'hall' && (
        <>
          <section className="tr-hero">
            <div className="tr-hero-floor" aria-hidden="true" />
            <Hourglass />
            <div className="tr-hero-text">
              <span className="tr-kicker">{t('timeroom.kicker')}</span>
              <h1>{t('timeroom.title')}</h1>
              <p>{t('timeroom.tagline')}</p>
            </div>
          </section>
          <div className="tr-body">
            {error && <div className="error">{error}</div>}
            <nav className="tr-doors" aria-label={t('timeroom.title')}>
              <Door
                id="train"
                icon="swords"
                title={t('timeroom.door.train')}
                desc={t('timeroom.door.trainDesc')}
                meta={metaDecks ? t('timeroom.door.decksCount', { n: metaDecks.length }) : undefined}
                onOpen={() => setArea({ name: 'train' })}
              />
              <Door
                id="events"
                icon="crown"
                title={t('timeroom.door.events')}
                desc={t('timeroom.door.eventsDesc')}
                meta={rooms ? (openRooms.length ? t('timeroom.door.eventsCount', { n: openRooms.length }) : t('timeroom.door.eventsNone')) : undefined}
                onOpen={() => setArea({ name: 'events' })}
              />
              <Door
                id="guides"
                icon="book"
                title={t('timeroom.door.guides')}
                desc={t('timeroom.door.guidesDesc')}
                meta={metaDecks ? t('timeroom.door.guidesCount', { n: guides }) : undefined}
                onOpen={() => setArea({ name: 'guides' })}
              />
              <Door id="reports" icon="flag" title={t('timeroom.door.reports')} desc={t('timeroom.door.reportsDesc')} onOpen={() => setArea({ name: 'reports' })} />
              {dev && (
                <Door
                  id="workshop"
                  icon="sliders"
                  title={t('timeroom.door.workshop')}
                  desc={t('timeroom.door.workshopDesc')}
                  meta={t('timeroom.devOnly')}
                  dev
                  onOpen={() => setArea({ name: 'workshop' })}
                />
              )}
            </nav>
          </div>
        </>
      )}
      {area.name !== 'hall' && (
        <div className="tr-body">
          {area.name === 'train' && (
            <Train
              decks={decks}
              setDecks={setDecks}
              reload={loadDecks}
              initialOpp={area.opp}
              onBack={hall}
              onStart={onStart}
              onOnline={onOnline}
              onBuildDecks={onBuildDecks}
            />
          )}
          {area.name === 'events' && (
            <section className="tr-panel">
              <BackButton onBack={hall} />
              <PanelHead icon="crown" title={t('timeroom.door.events')} help={t('timeroom.events.help')}>
                {rooms?.canChamber && (
                  <button className="btn primary small" onClick={() => setArea({ name: 'new-event' })}>
                    {t('timeroom.events.new')}
                  </button>
                )}
              </PanelHead>
              {rooms === null && <p className="muted">{t('common.loading')}</p>}
              {rooms && !rooms.canChamber && <div className="error">{t('chamber.botRoomsOff')}</div>}
              {rooms && rooms.tournaments.length === 0 && <p className="muted">{t('timeroom.events.empty')}</p>}
              <div className="tr-rooms">
                {rooms?.tournaments.map((r) => (
                  <button key={r.id} className="tour-card chamber" onClick={() => onTournament(r.id)}>
                    <div className="tour-card-head">
                      <strong>{r.name}</strong>
                      <span className={['tour-status', r.status].join(' ')}>{t(TOURNAMENT_STATUS_LABEL[r.status])}</span>
                    </div>
                    <span className="muted small">
                      {[
                        modeLabel(r),
                        r.chamberSize ? t('chamber.virtualsLine', { humans: r.players, virtuals: Math.max(0, r.chamberSize - r.players), total: r.chamberSize }) : null,
                        r.status === 'running' ? (r.totalRounds ? t('tour.roundOfTotalShort', { n: r.round, total: r.totalRounds }) : t('tour.roundN', { n: r.round })) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    {r.registered && <span className="tour-registered">{t('tour.youRegistered')}</span>}
                  </button>
                ))}
              </div>
            </section>
          )}
          {area.name === 'guides' && (
            <section className="tr-panel">
              <BackButton onBack={hall} />
              <PanelHead icon="book" title={t('timeroom.guides.title')} help={t('timeroom.guides.help')} />
              {metaDecks === null && !error && <p className="muted">{t('common.loading')}</p>}
              {error && <div className="error">{error}</div>}
              {metaDecks?.length === 0 && <p className="muted">{t('teambot.noDecks')}</p>}
              <div className="tr-guide-cards-grid">
                {metaDecks?.map((d) => {
                  const s = summaryOf(d.id);
                  return (
                    <button key={d.id} className={['tr-guide-tile', d.hasGuide ? '' : 'pending'].join(' ')} onClick={() => setArea({ name: 'guide', id: d.id })}>
                      <span className="tr-guide-tile-art" style={{ ['--card-color' as string]: cardColorVar(s?.colors[0]) }}>
                        {settings.showImages && s?.leaderImage ? <img src={s.leaderImage} alt="" referrerPolicy="no-referrer" loading="lazy" /> : <span>{d.name.slice(0, 1)}</span>}
                      </span>
                      <span className="tr-guide-tile-body">
                        <b>{d.name}</b>
                        <span className="tr-chips">
                          {d.archetype && <span className="tr-chip strong">{t(`teambot.archetype.${d.archetype}` as MessageKey)}</span>}
                          <span className={['tr-chip', d.hasGuide ? 'ok' : ''].join(' ')}>{t(d.hasGuide ? 'timeroom.guides.ready' : 'timeroom.guides.pending')}</span>
                        </span>
                        {d.summary && <span className="tr-guide-tile-summary">{d.summary}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          {area.name === 'guide' && <TimeRoomGuide deckId={area.id} onBack={() => setArea({ name: 'guides' })} onTrain={(id) => setArea({ name: 'train', opp: id })} />}
          {area.name === 'reports' && (
            <section className="tr-panel">
              <BackButton onBack={hall} />
              <BotReports onReplay={onReplay} admin={dev} />
            </section>
          )}
          {area.name === 'workshop' && dev && (
            <section className="tr-panel">
              <BackButton onBack={hall} />
              <PanelHead icon="sliders" title={t('timeroom.door.workshop')} help={t('timeroom.workshop.help')} />
              <MetaRoutine />
              <MetaDecksPanel admin />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function Door({ id, icon, title, desc, meta, dev, onOpen }: { id: string; icon: IconName; title: string; desc: string; meta?: string; dev?: boolean; onOpen: () => void }) {
  return (
    <button className={['tr-door', dev ? 'dev' : ''].join(' ')} data-door={id} onClick={onOpen}>
      <span className="tr-door-icon">
        <Icon name={icon} size={26} />
      </span>
      <span className="tr-door-text">
        <b>{title}</b>
        <span>{desc}</span>
        {meta && <span className="tr-door-meta">{meta}</span>}
      </span>
      <span className="tr-door-go" aria-hidden="true">
        ›
      </span>
    </button>
  );
}

function PanelHead({ icon, title, help, children }: { icon: IconName; title: string; help?: string; children?: ReactNode }) {
  return (
    <div className="tr-panel-head">
      <div>
        <h2>
          <Icon name={icon} size={20} /> {title}
        </h2>
        {help && <p className="muted small">{help}</p>}
      </div>
      {children}
    </div>
  );
}

/** A ampulheta do saguão (arte original). A areia só corre com as animações completas. */
function Hourglass() {
  return (
    <svg className="tr-hourglass" viewBox="0 0 120 170" aria-hidden="true">
      <defs>
        <linearGradient id="tr-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#dfeaf2" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="tr-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7cd48" />
          <stop offset="1" stopColor="#e2a41c" />
        </linearGradient>
      </defs>
      <ellipse className="tr-hourglass-shadow" cx="60" cy="160" rx="42" ry="6" />
      <rect className="tr-hourglass-cap" x="18" y="8" width="84" height="12" rx="6" />
      <rect className="tr-hourglass-cap" x="18" y="140" width="84" height="12" rx="6" />
      <path className="tr-hourglass-glass" d="M30 20h60c0 28-20 44-26 60 6 16 26 32 26 60H30c0-28 20-44 26-60-6-16-26-32-26-60Z" fill="url(#tr-glass)" />
      <path className="tr-hourglass-top" d="M38 34h44c-3 16-14 27-22 38-8-11-19-22-22-38Z" fill="url(#tr-sand)" />
      <path className="tr-hourglass-bottom" d="M34 140c2-12 12-20 26-24 14 4 24 12 26 24Z" fill="url(#tr-sand)" />
      <line className="tr-hourglass-stream" x1="60" y1="72" x2="60" y2="118" />
    </svg>
  );
}

/** Jogar contra o Bot do Time: o seu deck, o deck do meta do bot (ou o sorteio entre eles), as regras e quem começa. */
function Train({
  decks,
  setDecks,
  reload,
  initialOpp,
  onBack,
  onStart,
  onOnline,
  onBuildDecks,
}: {
  decks: DeckSummary[];
  setDecks: React.Dispatch<React.SetStateAction<DeckSummary[]>>;
  reload: () => Promise<unknown>;
  initialOpp?: string;
  onBack: () => void;
  onStart: (setup: GameSetup) => void;
  onOnline: (seat: OnlineSeat) => void;
  onBuildDecks: (id?: string) => void;
}) {
  const t = useT();
  const { user } = useAuth();
  const [rules, setRulesNow] = useState<Rules>(() => {
    const v = read(LAST_RULES);
    return v === 'spoilers' || v === 'free' ? v : 'released';
  });
  const [mine, setMine] = useState<string>('');
  const [opp, setOpp] = useState<string>(initialOpp ?? RANDOM_DECK);
  const [first, setFirst] = useState<'random' | '0' | '1'>('random');
  const [botRooms, setBotRooms] = useState(false);
  const [nickname, setNickname] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggleFavorite = useFavoriteToggle(setDecks, setError);

  useEffect(() => {
    api.online
      .config()
      .then((c) => setBotRooms(c.botRooms))
      .catch(() => undefined);
    api
      .player()
      .then((p) => setNickname(p?.name ?? null))
      .catch(() => undefined);
  }, []);

  const mode = useMemo(() => trainMode(rules), [rules]);
  const plays = useCallback((d: DeckSummary | undefined): d is DeckSummary => Boolean(d && canPlay(d, mode.format, spoilerRule(mode))), [mode]);
  const meta = useMemo(() => decks.filter((d) => d.meta), [decks]);
  const pool = useMemo(() => meta.filter(plays), [meta, plays]);
  // A sugestão do seu deck: o último usado aqui, senão o equipado na tela inicial, senão o primeiro que vale.
  useEffect(() => {
    if (mine || !decks.length) return;
    let home: string | undefined;
    try {
      home = (JSON.parse(read(HOME_DECKS) ?? '[]') as string[])[0];
    } catch {
      home = undefined;
    }
    const pick = [read(LAST_DECK), home].find((id) => id && plays(decks.find((d) => d.id === id)));
    setMine(pick ?? decks.find((d) => plays(d) && !d.meta)?.id ?? decks.find(plays)?.id ?? decks.find((d) => d.valid)?.id ?? '');
  }, [decks, mine, plays]);

  const setRules = (r: Rules) => {
    setRulesNow(r);
    write(LAST_RULES, r);
  };
  const myDeck = decks.find((d) => d.id === mine);
  const oppDeck = decks.find((d) => d.id === opp);
  const ready = plays(myDeck) && (opp === RANDOM_DECK ? pool.length > 0 : plays(oppDeck));
  const server = botRooms && Boolean(user);
  const spoilerSet = currentSpoilerSet();

  const start = async () => {
    if (!myDeck) return;
    setBusy(true);
    setError(null);
    try {
      const botDeck = opp === RANDOM_DECK ? pool[Math.floor(Math.random() * pool.length)].id : opp;
      const firstPlayer = first === 'random' ? undefined : (Number(first) as PlayerId);
      write(LAST_DECK, myDeck.id);
      let notice: string | undefined;
      // O Bot do Time joga no servidor sempre que dá (o perfil do deck e o relógio maior ficam lá).
      if (server) {
        try {
          onOnline(await api.online.botRoom(myDeck.id, botDeck, mode, firstPlayer, 'team'));
          return;
        } catch (e) {
          // Servidor lotado: o treino roda no navegador.
          if (!(e instanceof ApiError && e.status === 503)) throw e;
          notice = t('menu.broadcastFull');
        }
      }
      const names: [string, string] = [nickname ?? t('menu.youName'), t('menu.botName')];
      const setup = await buildSetup('bot', [myDeck.id, botDeck], names, Math.floor(Math.random() * 1_000_000), mode.format, firstPlayer);
      const botLeader = decks.find((d) => d.id === botDeck)?.leader;
      const botProfile = (await api.bot.profile(botDeck, botLeader).catch(() => null))?.profile ?? undefined;
      const botHandGuess = (await api.bot.handGuess(myDeck.leader).catch(() => null))?.guess ?? undefined;
      onStart({ ...setup, spoilers: mode.spoilers, botLevel: 'team', ...(botProfile ? { botProfile } : {}), ...(botHandGuess ? { botHandGuess } : {}), ...(notice ? { notice } : {}) });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <section className="tr-panel tr-train">
      <BackButton onBack={onBack} />
      <PanelHead icon="swords" title={t('timeroom.train.title')} help={t('timeroom.train.help')} />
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
          <span className="tr-field-label" id="tr-rules">
            {t('menu.rules')}
          </span>
          <div className="seg small" role="group" aria-labelledby="tr-rules">
            {RULES.map(([v, label]) => (
              <button key={v} type="button" className={rules === v ? 'on' : ''} aria-pressed={rules === v} onClick={() => setRules(v)}>
                {v === 'spoilers' && spoilerSet ? t('menu.rulesSpoilerSet', { set: spoilerSet }) : t(label)}
              </button>
            ))}
          </div>
        </div>
        <div className="tr-field">
          <span className="tr-field-label" id="tr-first">
            {t('menu.whoStarts')}
          </span>
          <div className="seg small" role="group" aria-labelledby="tr-first">
            {FIRST.map(([v, label]) => (
              <button key={v} type="button" className={first === v ? 'on' : ''} aria-pressed={first === v} onClick={() => setFirst(v)}>
                {t(label)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="tr-field">
        <span className="tr-field-label">{t('timeroom.train.opponent')}</span>
        <div className="tr-opps" role="group" aria-label={t('timeroom.train.opponent')}>
          <button className={['tr-opp', opp === RANDOM_DECK ? 'on' : ''].join(' ')} aria-pressed={opp === RANDOM_DECK} onClick={() => setOpp(RANDOM_DECK)}>
            <LeaderArt size="small" />
            <span>
              <b>{t('timeroom.train.random')}</b>
              <span className="muted small">{t('timeroom.train.randomHint')}</span>
            </span>
          </button>
          {meta.map((d) => {
            const ok = plays(d);
            return (
              <button
                key={d.id}
                className={['tr-opp', opp === d.id ? 'on' : '', ok ? '' : 'off'].join(' ')}
                aria-pressed={opp === d.id}
                disabled={!ok}
                title={ok ? undefined : (whyNotPlayable(d, mode.format, spoilerRule(mode)) ?? undefined)}
                onClick={() => setOpp(d.id)}
              >
                <LeaderArt name={d.leaderName ?? d.name} image={d.leaderImage} colors={d.colors} size="small" />
                <span>
                  <b>{d.name}</b>
                  <span className="muted small">{d.leaderName ?? d.leader}</span>
                </span>
              </button>
            );
          })}
        </div>
        {decks.length > 0 && pool.length === 0 && <p className="muted small">{t('timeroom.train.noMeta')}</p>}
      </div>
      {error && <div className="error">{error}</div>}
      <div className="tr-train-go">
        <button className="btn primary" disabled={!ready || busy} onClick={start}>
          <Icon name="swords" size={18} />
          {busy ? t('common.loading') : t('timeroom.train.start')}
        </button>
        <span className="muted small">{server ? t('menu.botTeamServer') : t('timeroom.train.local')}</span>
      </div>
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
