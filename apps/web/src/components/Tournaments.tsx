import { formatLabel, PLAY_FORMATS, playMode, spoilerRule } from '@gumgum/engine';
import { Fragment, lazy, type ReactNode, Suspense, useCallback, useEffect, useState } from 'react';
import {
  type AdminSponsor,
  api,
  ApiError,
  APP_OUTCOMES,
  canPlay,
  currentSpoilerSet,
  type DeckSummary,
  isAdmin,
  isTeam,
  type JudgePlays,
  type OnlineSeat,
  type OrganizeLimits,
  type PrizeInput,
  type PublicSponsor,
  STRUCTURE_LABEL,
  type TournamentDetail,
  type TournamentIncidents,
  type TournamentInput,
  type TournamentMatchInfo,
  type TournamentPrize,
  type TournamentStage,
  type TournamentSummary,
  type TournamentWarnings,
  TOURNAMENT_STATUS_LABEL,
  TIER_LABEL,
  modeLabel,
  type WatchTarget,
  winsNeeded,
  whyNotPlayable,
} from '../api';
import { useDeckSync } from '../deckSync';
import { GoogleButton, useAuth } from '../auth';
import { playsFromSetup } from '../game/judgePlays';
import { setupFromReplay } from '../game/setup';
import type { GameSetup } from '../game/useGame';
import { type Locale, type MessageKey, type Translate, tryT, useLocale, useT } from '../i18n';
import { fmtDateTime, fmtTime } from '../i18n/format';
import { poll } from '../poll';
import { prizePhoto } from '../picture';
import { deckTime } from '../deckLibrary';
import { CrewName } from './CrewBadge';
import { DeckPicker } from './DeckPicker';
import { DeckStateChip, LeaderBanner, useFavoriteToggle } from './DeckTile';
import { useNow } from './HomeBlocks';
import { Icon } from './Icons';
import { PlaysSheet } from './JudgePlays';
import { LeaderArt } from './LeaderArt';
import { openReplay, ReportsPanel } from './Reports';
import { BracketPanel, BracketTreeView, liveTree } from './TournamentBracket';
import { centsText, TicketAdminPanel, TicketBadge, TicketFormFields, TicketPanel } from './TournamentTickets';
import { ChoiceCards, clock, ClockSelect, DEFAULT_CLOCK_MIN, Field, FormSection, Note, ToggleRow } from './TourFormParts';
import { useSettings } from '../settings';
import { PageMenu } from './AppShell';
import { clearPendingTour, type PendingTour, pendingTour, setPendingTour } from '../tourPending';
import { TOURNAMENT_INVITE_PARAM, TOURNAMENT_PARAM } from '../screenRoute';

/** Kit de divulgação: carregado só quando aberto (desenho em canvas e geradores de ZIP/PDF). */
const TournamentRecap = lazy(() => import('./TournamentRecap'));
/** Lobby do torneio (mesas em cartões, relógios para o Judge): carregado quando aberto. */
const TournamentLobby = lazy(() => import('./TournamentLobby'));
/** Painel do meta (aba "Meta" da lista): carregado quando aberto. */
const TournamentMeta = lazy(() => import('./TournamentMeta'));
/** Sala do Tempo: o formulário e o painel do evento (só quem é do Time abre; carregados quando precisam). */
const ChamberPanel = lazy(() => import('./Chamber').then((m) => ({ default: m.ChamberPanel })));

// Neste arquivo `t` costuma ser o torneio; a função de tradução (`useT()`) se chama `tr`.

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

const dateTime = (iso: string | null, locale: Locale) => (iso ? fmtDateTime(iso, locale) : null);

/** ISO → valor do <input type="datetime-local"> (hora local). */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

const time = (iso: string | null, locale: Locale) => (iso ? fmtTime(iso, locale) : null);

/** Junta trechos independentes com " · " (os vazios somem). */
const dots = (...parts: Array<string | null | false | undefined>) => parts.filter(Boolean).join(' · ');

/** "restam 4min30s" (ou "o prazo acabou"). */
const remaining = (tr: Translate, deadline: string, now: number) => {
  const left = Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1000));
  if (!left) return tr('tour.deadlineOver');
  return tr('tour.remaining', { m: Math.floor(left / 60), s: String(left % 60).padStart(2, '0') });
};

/** Minutos de um intervalo em ms ("30 min"). */
const minutes = (tr: Translate, ms: number) => tr('tour.minutes', { n: Math.round(ms / 60_000) });

/** As pendências do torneio no início automático, em texto ("2 relatos não resolvidos; 1 chamado de Judge aberto"). */
const pendingReasons = (tr: Translate, pending: NonNullable<TournamentDetail['autoPending']>) =>
  [
    ...(pending.reports ? [tr('tour.holdReports', { n: pending.reports })] : []),
    ...(pending.calls ? [tr('tour.holdCalls', { n: pending.calls })] : []),
    ...(pending.warnings.length ? [tr('tour.holdWarnings', { names: pending.warnings.join(', ') })] : []),
  ].join('; ');

/** Fases da eliminatória que o organizador pode escolher (vagas; 256 = toda a eliminatória). */
const PHASES = [256, 32, 16, 8, 4, 2];
/** Derrota automática por desconexão: os minutos oferecidos no formulário (o servidor aceita de 1 a 30). */
const DISCONNECT_MINUTES = [2, 3, 5, 10, 15];
export const TOP_CUTS = [2, 4, 8, 16, 32, 64];

/** Sala do Tempo: "Piloto 17" no idioma da interface (o servidor grava o nome em português); os humanos ficam como são. */
export function virtualName(tr: Translate, p: { userId: string; name: string; virtual?: boolean }): string {
  if (!p.virtual) return p.name;
  const n = Number(p.userId.slice(2));
  return Number.isInteger(n) ? tr('chamber.pilot', { n }) : p.name;
}

/** Nome da fase da eliminatória pelo número de vagas (mesma regra do servidor). */
export function phaseName(tr: Translate, size: number): string {
  if (size <= 2) return tr('tour.phase.final');
  if (size === 4) return tr('tour.phase.semi');
  if (size === 8) return tr('tour.phase.quarter');
  if (size === 16) return tr('tour.phase.r16');
  return tr('tour.phase.roundOf', { n: size });
}

/** A fase em minúsculas, no meio de uma frase ("quartas de final"). */
export function phaseLower(tr: Translate, size: number): string {
  if (size <= 2) return tr('tour.phaseLow.final');
  if (size === 4) return tr('tour.phaseLow.semi');
  if (size === 8) return tr('tour.phaseLow.quarter');
  if (size === 16) return tr('tour.phaseLow.r16');
  return tr('tour.phaseLow.roundOf', { n: size });
}

/** "das quartas de final", "da final"… */
function phaseFrom(tr: Translate, size: number): string {
  if (size >= 256) return tr('tour.phaseFrom.start');
  if (size <= 2) return tr('tour.phaseFrom.final');
  if (size === 4) return tr('tour.phaseFrom.semi');
  if (size === 8) return tr('tour.phaseFrom.quarter');
  if (size === 16) return tr('tour.phaseFrom.r16');
  return tr('tour.phaseFrom.roundOf', { n: size });
}

/** Nome curto da fase para os botões das rodadas. */
function shortPhase(tr: Translate, size: number): string {
  if (size <= 2) return tr('tour.phaseShort.final');
  if (size === 4) return tr('tour.phaseShort.semi');
  if (size === 8) return tr('tour.phaseShort.quarter');
  if (size === 16) return tr('tour.phaseShort.r16');
  return tr('tour.phaseShort.roundOf', { n: size });
}

/** Vagas da fase eliminatória de uma rodada (cada mesa tem 2 vagas; na Sala do Tempo a lista traz só as mesas com humano, `tables` conta todas). */
const roundSize = (r: { matches: Array<{ third?: boolean }>; tables?: number }) => (r.tables ?? r.matches.filter((m) => !m.third).length) * 2;

/**
 * Rótulo da rodada, no idioma da interface. Mesma regra do `label` que o servidor manda
 * (fase pelo nº de mesas na eliminatória; "Rodada N" no suíço).
 */
const roundLabel = (tr: Translate, r: { round: number; stage: TournamentStage; matches: Array<{ third?: boolean }>; tables?: number }) =>
  r.stage === 'elim' ? phaseName(tr, roundSize(r)) : tr('tour.roundN', { n: r.round });

/** "Melhor de 3" (ou "Jogo único"). */
const bestOfLabel = (tr: Translate, n: number) => (n === 1 ? tr('tour.singleGame') : tr('tour.bestOf', { n }));

/** Mensagem com trechos em JSX: os `{slot}` que ficaram sem preencher no `tr()` viram os elementos de `slots`. */
function rich(text: string, slots: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const m = /^\{(\w+)\}$/.exec(part);
    return m && m[1] in slots ? <Fragment key={i}>{slots[m[1]]}</Fragment> : part;
  });
}

/**
 * Torneios: a lista, a página de cada torneio (inscrição, rodadas, classificação e
 * inscritos) e, para organizadores e admins, a criação e o gerenciamento.
 */
export function Tournaments({
  initialId,
  initialLobby,
  onExit,
  onPlay,
  onWatch,
  onReplay,
  onLeague,
  onOpen,
  onBuildDeck,
  initialInvite,
  onChamberBack,
}: {
  initialId?: string;
  /** A página de uma sala do torneio simulado volta para a seção "Sala do Tempo" (a lista comum não tem essas salas). */
  onChamberBack?: (express: boolean) => void;
  /** O código do convite que veio no link de um torneio privado (vale para o torneio `initialId`). */
  initialInvite?: string;
  /** Abriu um torneio (ou voltou para a lista, null): o App põe no endereço e no histórico. */
  onOpen?: (id: string | null) => void;
  /**
   * Leva para o construtor montar (ou, com `open`, ajustar) um deck para o torneio; "Voltar" de lá traz
   * de volta para a página dele. A inscrição fica pendente (tourPending.ts) até ser confirmada.
   */
  onBuildDeck?: (tour: PendingTour, open?: string) => void;
  /** Abre direto o lobby do torneio (toque na notificação de chamado de Judge). */
  initialLobby?: boolean;
  /** Abre a liga por pontos de que o torneio faz parte. */
  onLeague?: (leagueId: string) => void;
  onExit: () => void;
  /** Entra na sala online da partida do torneio (`lobby`: a partida foi aberta do lobby, e "Voltar" leva para ele). */
  onPlay: (seat: OnlineSeat, tournamentId: string, lobby?: boolean) => void;
  onWatch: (target: WatchTarget, tournamentId: string, lobby?: boolean) => void;
  /** Abre o replay gravado de um jogo (auditoria). */
  onReplay: (setup: GameSetup, tournamentId: string) => void;
}) {
  const tr = useT();
  const [openId, setOpenIdNow] = useState<string | null>(initialId ?? null);
  const setOpenId = (id: string | null) => {
    setOpenIdNow(id);
    onOpen?.(id);
  };
  // O endereço mudou por fora (Voltar do navegador, notificação): abre o torneio dele.
  useEffect(() => setOpenIdNow(initialId ?? null), [initialId]);
  /** Criando um torneio: o limite de jogadores de quem cria (null = não está criando). */
  const [creating, setCreating] = useState<number | null>(null);
  /** Torneio que acabou de ser criado: a página abre com o convite para os grupos em destaque. */
  const [createdId, setCreatedId] = useState<string | null>(null);

  if (creating !== null) {
    return (
      <TournamentForm
        cap={creating}
        onCancel={() => setCreating(null)}
        onSaved={(t) => {
          setCreating(null);
          setCreatedId(t.id);
          setOpenId(t.id);
        }}
      />
    );
  }
  if (openId) {
    return (
      <TournamentPage
        id={openId}
        inviteCode={openId === initialId ? initialInvite : undefined}
        initialLobby={initialLobby}
        justCreated={createdId === openId}
        onExit={onExit}
        onBack={() => setOpenId(null)}
        onDeleted={() => setOpenId(null)}
        onChamberBack={onChamberBack}
        onPlay={(seat, lobby) => onPlay(seat, openId, lobby)}
        onWatch={(t, lobby) => onWatch(t, openId, lobby)}
        onReplay={(setup) => onReplay(setup, openId)}
        onLeague={onLeague}
        onBuildDeck={onBuildDeck}
      />
    );
  }
  return <TournamentList onExit={onExit} onOpen={setOpenId} onCreate={setCreating} />;
}

// ------------------------------------------------------------------ divulgação

/**
 * Link da página do torneio (o mesmo das notificações: abre direto no torneio). `invite`: o código do convite
 * de um torneio privado, que dá o acesso a quem abre o link logado.
 */
const tournamentLink = (id: string, invite?: string | null) =>
  `${location.origin}/?${TOURNAMENT_PARAM}=${encodeURIComponent(id)}${invite ? `&${TOURNAMENT_INVITE_PARAM}=${encodeURIComponent(invite)}` : ''}`;

/** Divulgação do torneio: manda o convite (com o link da página) num grupo de WhatsApp ou copia o texto. */
function ShareTournament({ text, created }: { text: string; created?: boolean }) {
  const tr = useT();
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard?.writeText(text).then(
      () => setCopied(true),
      () => undefined,
    );
  return (
    <div className={['tour-share', created ? 'created' : ''].join(' ')}>
      {created && <p className="small">{tr('tour.createdShare')}</p>}
      <div className="btn-row tour-share-row">
        <a className="btn small whatsapp" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          {tr('tour.shareWhatsApp')}
        </a>
        <button className="btn small" onClick={copy}>
          {copied ? tr('tour.inviteCopied') : tr('tour.copyInvite')}
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ prêmio anunciado e lojas parceiras

/** Selos do torneio: o do antigo torneio do time (só os torneios de antes o têm), o prêmio e a loja. */
function OfficialBadges({
  t,
  hideSponsor,
}: {
  t: Pick<TournamentSummary, 'official' | 'prize' | 'sponsor'>;
  /** Na página do torneio a loja aparece com o logo logo abaixo. */
  hideSponsor?: boolean;
}) {
  const tr = useT();
  if (!t.official && !t.prize && !t.sponsor) return null;
  return (
    <span className="tour-official-line">
      {t.official && <span className="tour-badge official">{tr('tour.officialBadge')}</span>}
      {t.prize && <span className="tour-prize">🏆 {t.prize}</span>}
      {t.sponsor && !hideSponsor && <span className="muted small">{tr('tour.sponsoredBy', { name: t.sponsor.name })}</span>}
    </span>
  );
}

function SponsorCard({ sp }: { sp: PublicSponsor }) {
  const inner = (
    <>
      {sp.logoUrl ? <img src={sp.logoUrl} alt="" loading="lazy" /> : <span className="sponsor-initial">{sp.name.slice(0, 1)}</span>}
      <span className="sponsor-text">
        <b>{sp.name}</b>
        {sp.offer && <span className="small">{sp.offer}</span>}
      </span>
    </>
  );
  return sp.url ? (
    <a className="sponsor-card" href={sp.url} target="_blank" rel="noopener noreferrer sponsored">
      {inner}
    </a>
  ) : (
    <div className="sponsor-card">{inner}</div>
  );
}

/** Faixa "Lojas parceiras" com o convite para novas lojas. */
export function SponsorsStrip({ placement, hideEmpty }: { placement: 'tournaments' | 'home'; /** Sem lojas, nem mostra o convite. */ hideEmpty?: boolean }) {
  const tr = useT();
  const [data, setData] = useState<{ sponsors: PublicSponsor[]; contactUrl: string | null } | null>(null);
  useEffect(() => {
    api
      .sponsors(placement)
      .then(setData)
      .catch(() => setData(null));
  }, [placement]);
  if (!data || (!data.sponsors.length && (!data.contactUrl || hideEmpty))) return null;
  return (
    <section className="menu-card sponsors-strip" aria-label={tr('sponsors.title')}>
      <div className="sponsors-head">
        <h3>
          <Icon name="store" size={18} /> {tr('sponsors.title')}
        </h3>
        {data.contactUrl && (
          <a className="text-link small" href={data.contactUrl} target="_blank" rel="noopener noreferrer">
            {tr('sponsors.become')}
          </a>
        )}
      </div>
      {data.sponsors.length > 0 ? (
        <div className="sponsors-list">
          {data.sponsors.map((sp) => (
            <SponsorCard key={sp.id} sp={sp} />
          ))}
        </div>
      ) : (
        <p className="muted small">{tr('sponsors.empty')}</p>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ lista

function TournamentList({
  onExit,
  onOpen,
  onCreate,
}: {
  onExit: () => void;
  onOpen: (id: string) => void;
  onCreate: (cap: number) => void;
}) {
  const { user } = useAuth();
  const tr = useT();
  const locale = useLocale();
  const [data, setData] = useState<{ tournaments: TournamentSummary[]; canCreate: boolean; organize: OrganizeLimits | null; canChamber?: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'meta'>('list');

  useEffect(() => {
    let stop = false;
    api.tournaments
      .list()
      .then((d) => !stop && (setData(d), setError(null)))
      .catch((e) => !stop && setError(errorText(e)));
    return () => {
      stop = true;
    };
  }, [user?.id]);

  return (
    <div className="coverage tournaments">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {tr('tour.backMenu')}
        </button>
        <h2>{tr('tour.title')}</h2>
        {data?.canCreate && (
          <button className="btn small primary tour-create" onClick={() => onCreate(data.organize?.maxPlayers ?? 256)}>
            {tr('tour.create')}
          </button>
        )}
        <PageMenu />
      </header>
      <div className="coverage-body">
        <div className="seg tour-tabs tour-views">
          <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>
            {tr('tmeta.tabList')}
          </button>
          <button className={view === 'meta' ? 'on' : ''} onClick={() => setView('meta')}>
            {tr('tmeta.tabMeta')}
          </button>
        </div>
        {view === 'meta' ? (
          <Suspense fallback={<p className="muted">{tr('common.loading')}</p>}>
            <TournamentMeta onOpen={onOpen} />
          </Suspense>
        ) : (
          <>
            {error && <div className="error">{error}</div>}
            {!user && <p className="muted small">{tr('tour.signInToRegister')}</p>}
            <SponsorsStrip placement="tournaments" />
            {data === null && !error && <p className="muted">{tr('common.loading')}</p>}
            {data?.tournaments.length === 0 && <p className="muted">{tr(data.canCreate ? 'tour.emptyCreate' : 'tour.emptyOrganizer')}</p>}
            <div className="tour-list">
              {data?.tournaments.map((t) => (
                <button key={t.id} className={['tour-card', t.official ? 'official' : '', t.chamber ? 'chamber' : ''].join(' ')} onClick={() => onOpen(t.id)}>
                  <div className="tour-card-head">
                    <strong>
                      {t.name}
                      {t.chamber && <span className="tour-badge chamber">⏳ {tr('chamber.badge')}</span>}
                      {t.private && <span className="tour-badge private">{tr('tour.privateBadge')}</span>}
                      {t.ticketed && <TicketBadge />}
                    </strong>
                    <span className={['tour-status', t.status].join(' ')}>{tr(TOURNAMENT_STATUS_LABEL[t.status])}</span>
                  </div>
                  <OfficialBadges t={t} />
                  <span className="muted small">
                    {dots(
                      modeLabel(t),
                      t.topCut ? tr('tour.plusTopCut', { text: tr(STRUCTURE_LABEL[t.structure]), n: t.topCut }) : tr(STRUCTURE_LABEL[t.structure]),
                      t.chamber && t.chamberSize
                        ? tr('chamber.virtualsLine', { humans: t.players, virtuals: Math.max(0, t.chamberSize - t.players), total: t.chamberSize })
                        : t.maxPlayers
                          ? tr('tour.playersOfMax', { n: t.players, max: t.maxPlayers })
                          : tr('tour.playersCount', { n: t.players }),
                      t.status === 'running' &&

                        (t.totalRounds ? tr('tour.roundOfTotalShort', { n: t.round, total: t.totalRounds }) : tr('tour.roundN', { n: t.round })),
                    )}
                  </span>
                  <span className="muted small">
                    {dots(
                      t.organizerName ? tr('tour.organizedBy', { name: t.organizerName }) : null,
                      t.startsAt && t.status === 'registration' ? tr('tour.startsAt', { date: dateTime(t.startsAt, locale) }) : null,
                    )}
                  </span>
                  {t.registered && <span className="tour-registered">{tr('tour.youRegistered')}</span>}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ criação e edição

function TournamentForm({
  initial,
  cap,
  onCancel,
  onSaved,
}: {
  initial?: TournamentDetail;
  /** Limite de jogadores de quem cria (plano de apoiador: 64). */
  cap: number;
  onCancel: () => void;
  onSaved: (t: TournamentDetail) => void;
}) {
  const tr = useT();
  const { user } = useAuth();
  const settings = useSettings();
  const admin = isAdmin(user?.role);
  /** Com spoilers, só vale a próxima coleção a ser lançada. */
  const spoilerSetNow = currentSpoilerSet();
  const [sponsors, setSponsors] = useState<AdminSponsor[]>([]);
  useEffect(() => {
    if (admin) api.admin.sponsors().then(setSponsors, () => setSponsors([]));
  }, [admin]);
  const [form, setForm] = useState<TournamentInput>(() => ({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    format: initial?.format ?? 'standard',
    spoilers: initial?.spoilers ?? false,
    structure: initial?.structure ?? 'swiss',
    rounds: initial && !initial.roundsAuto ? initial.swissRounds : null,
    swissBestOf: initial?.swissBestOf ?? 1,
    topCut: initial?.topCut ?? null,
    bo3From: initial?.bo3From ?? null,
    bo5From: initial?.bo5From ?? null,
    maxPlayers: initial?.maxPlayers ?? null,
    startsAt: initial?.startsAt ?? null,
    checkIn: initial?.checkIn ?? true,
    // O início automático (com a tolerância de 5 minutos para o W.O.) é o padrão de quem marca a hora.
    autoStart: initial?.autoStart ?? true,
    liveHands: initial?.liveHands ?? false,
    maxWarnings: initial?.maxWarnings ?? null,
    disconnectMin: initial?.disconnectMin ?? null,
    toleranceMin: initial?.toleranceMin ?? 5,
    clockMin: initial?.clockMin ?? DEFAULT_CLOCK_MIN,
    private: initial?.private ?? false,
    thirdPlace: initial?.thirdPlace ?? false,
    seedChoice: initial?.seedChoice ?? false,
    prize: initial?.prize ?? null,
    sponsorId: initial?.sponsor?.id ?? null,
    ticketed: Boolean(initial?.ticket),
    ticketStoreId: initial?.ticketStoreId ?? null,
    ticketProduct: initial?.ticketProduct ?? '',
    ticketPixKey: initial?.ticketPixKey ?? null,
    ticketPixPrice: initial?.ticketPixPrice ? centsText(initial.ticketPixPrice) : '',
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof TournamentInput>(k: K, v: TournamentInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // Sem data de início não há check-in nem início automático.
      const checkIn = form.checkIn && Boolean(form.startsAt);
      const input = { ...form, checkIn, autoStart: checkIn && form.autoStart };
      onSaved(initial ? await api.tournaments.update(initial.id, input) : await api.tournaments.create(input));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const swiss = form.structure === 'swiss';
  const elim = form.structure === 'single' || form.topCut !== null;
  const hasStart = Boolean(form.startsAt);
  const formatHint = tr(form.format === 'free' ? 'tour.formatFreeHint' : form.spoilers ? 'tour.formatSpoilersHint' : 'tour.formatReleasedHint', {
    set: spoilerSetNow ?? '—',
  });

  return (
    <div className="coverage tournaments">
      <header className="builder-header">
        <button className="btn small" onClick={onCancel}>
          {tr('tour.back')}
        </button>
        <h2>{tr(initial ? 'tour.editTitle' : 'tour.newTitle')}</h2>
      </header>
      <div className="coverage-body">
        <form
          className={['tf-form', `anim-${settings.animations}`].join(' ')}
          onSubmit={(e) => {
            e.preventDefault();
            if (!saving && form.name.trim().length >= 3) void save();
          }}
        >
          <FormSection id="tf-info" icon="📝" title={tr('tf.sectionInfo')} hint={tr('tf.sectionInfoHint')}>
            <Field id="tour-name" label={tr('tour.name')}>
              <input id="tour-name" className="admin-search" value={form.name} maxLength={80} autoComplete="off" onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field id="tour-desc" label={tr('tour.description')} optional>
              <textarea
                id="tour-desc"
                className="admin-search"
                rows={3}
                maxLength={2000}
                placeholder={tr('tour.descriptionPlaceholder')}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </Field>
          </FormSection>

          <FormSection id="tf-format" icon="🃏" title={tr('tf.sectionFormat')} hint={tr('tf.sectionFormatHint')}>
            <ChoiceCards
              compact
              label={tr('tour.format')}
              value={form.format}
              options={PLAY_FORMATS.map((f) => ({ value: f, title: f === 'free' ? tr('mode.freeShort') : formatLabel(f) }))}
              onChange={(f) => setForm((x) => ({ ...x, ...playMode(f, x.spoilers) }))}
            />
            {/* O Livre sempre aceita spoilers: a opção fica ligada e travada. */}
            <ToggleRow
              id="tour-spoilers"
              label={spoilerSetNow ? tr('tour.spoilersOptionSet', { set: spoilerSetNow }) : tr('tour.spoilersOption')}
              checked={form.spoilers}
              disabled={form.format === 'free'}
              onChange={(on) => set('spoilers', on)}
            />
            <Note tone={form.format === 'free' ? 'warn' : undefined}>{formatHint}</Note>
          </FormSection>

          <FormSection id="tf-structure" icon="🧭" title={tr('tf.sectionStructure')} hint={tr('tf.sectionStructureHint')}>
            <ChoiceCards
              label={tr('tour.structure')}
              value={form.structure}
              options={[
                { value: 'swiss', icon: '🔁', title: tr(STRUCTURE_LABEL.swiss), hint: tr('tour.swissHint') },
                { value: 'single', icon: '🏆', title: tr(STRUCTURE_LABEL.single), hint: tr('tour.singleHint') },
              ]}
              onChange={(s) => set('structure', s)}
            />
            {!swiss && form.private && <Note>{tr('bracket.formHint')}</Note>}
            {swiss && (
              <div className="tf-grid">
                <Field id="tour-rounds" label={tr('tour.rounds')} hint={tr('tour.roundsAutoHint')}>
                  <input
                    id="tour-rounds"
                    className="admin-search"
                    type="number"
                    min={1}
                    max={15}
                    placeholder={tr('tour.auto')}
                    value={form.rounds ?? ''}
                    onChange={(e) => set('rounds', num(e.target.value))}
                  />
                </Field>
                <Field label={tr('tour.swissMatches')}>
                  <ChoiceCards
                    compact
                    label={tr('tour.swissMatches')}
                    value={form.swissBestOf}
                    options={[1, 3].map((n) => ({ value: n, title: bestOfLabel(tr, n) }))}
                    onChange={(n) => set('swissBestOf', n)}
                  />
                </Field>
                <Field id="tour-cut" label={tr('tour.topCut')}>
                  <select id="tour-cut" className="admin-search" value={form.topCut ?? ''} onChange={(e) => set('topCut', e.target.value ? Number(e.target.value) : null)}>
                    <option value="">{tr('tour.noTopCut')}</option>
                    {TOP_CUTS.map((n) => (
                      <option key={n} value={n}>
                        {tr('tour.topCutOption', { n, phase: phaseLower(tr, n) })}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            )}
            {elim && (
              <div className="tf-sub">
                <div className="tf-grid">
                  {(
                    [
                      ['bo3From', 'tour.bo3From', 'tour-bo3'],
                      ['bo5From', 'tour.bo5From', 'tour-bo5'],
                    ] as const
                  ).map(([key, label, id]) => (
                    <Field key={key} id={id} label={tr(label)}>
                      <select id={id} className="admin-search" value={form[key] ?? ''} onChange={(e) => set(key, e.target.value ? Number(e.target.value) : null)}>
                        <option value="">{tr('tour.never')}</option>
                        {PHASES.map((size) => (
                          <option key={size} value={size}>
                            {size >= 256 ? tr('tour.phase.all') : phaseName(tr, size)}
                          </option>
                        ))}
                      </select>
                    </Field>
                  ))}
                </div>
                <p className="tf-hint">{tr('tour.bestOfHint')}</p>
                {/* Com top cut de 2 só há a final: não existe quem dispute o 3º lugar. */}
                {(form.structure === 'single' || (form.topCut ?? 0) >= 4) && (
                  <ToggleRow
                    id="tour-third"
                    label={tr('tour.thirdPlaceOption')}
                    hint={tr('tour.thirdPlaceHint')}
                    checked={Boolean(form.thirdPlace)}
                    onChange={(on) => set('thirdPlace', on)}
                  />
                )}
                <ToggleRow
                  id="tour-seed-choice"
                  label={tr('tour.seedChoiceOption')}
                  hint={tr(swiss ? 'tour.seedChoiceHintCut' : 'tour.seedChoiceHintSingle')}
                  checked={Boolean(form.seedChoice)}
                  onChange={(on) => set('seedChoice', on)}
                />
              </div>
            )}
          </FormSection>

          <FormSection id="tf-schedule" icon="🗓️" title={tr('tf.sectionSchedule')} hint={tr('tf.sectionScheduleHint')}>
            <div className="tf-grid">
              <Field id="tour-max" label={tr('tour.maxPlayers')} hint={cap < 256 ? tr('tour.capHint', { max: cap }) : undefined}>
                <input
                  id="tour-max"
                  className="admin-search"
                  type="number"
                  min={2}
                  max={cap}
                  placeholder={cap < 256 ? tr('tour.capPlaceholder', { max: cap }) : tr('tour.noLimit')}
                  value={form.maxPlayers ?? ''}
                  onChange={(e) => set('maxPlayers', num(e.target.value))}
                />
              </Field>
              <Field id="tour-start" label={tr('tour.startsAtLabel')} optional>
                <input
                  id="tour-start"
                  className="admin-search"
                  type="datetime-local"
                  value={toLocalInput(form.startsAt)}
                  onChange={(e) => set('startsAt', e.target.value ? new Date(e.target.value).toISOString() : null)}
                />
              </Field>
            </div>
            {/* Sem data de início não há check-in: a opção fica desligada e explica o porquê. */}
            <ToggleRow
              id="tour-checkin"
              label={tr('tour.checkInOption')}
              hint={hasStart ? tr('tour.checkInHint') : tr('tour.noStartHint')}
              checked={form.checkIn && hasStart}
              disabled={!hasStart}
              onChange={(on) => set('checkIn', on)}
            >
              <div className="tf-narrow">
                <Field id="tour-tolerance" label={tr('tour.tolerance')}>
                  <input
                    id="tour-tolerance"
                    className="admin-search"
                    type="number"
                    min={1}
                    max={60}
                    value={form.toleranceMin}
                    onChange={(e) => set('toleranceMin', Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                  />
                </Field>
              </div>
              <ToggleRow
                nested
                id="tour-autostart"
                label={tr('tour.autoStartOption')}
                hint={tr(form.autoStart ? 'tour.autoStartOnHint' : 'tour.autoStartOffHint')}
                checked={form.autoStart}
                onChange={(on) => set('autoStart', on)}
              />
            </ToggleRow>
          </FormSection>

          <FormSection id="tf-table" icon="⚖️" title={tr('tf.sectionTable')} hint={tr('tf.sectionTableHint')}>
            <div className="tf-grid">
              <Field id="tour-clock" label={tr('tour.clockLabel')} hint={tr('tour.clockHint')}>
                <ClockSelect id="tour-clock" value={form.clockMin ?? DEFAULT_CLOCK_MIN} onChange={(n) => set('clockMin', n)} />
              </Field>
              <Field id="tour-warnings" label={tr('tour.maxWarnings')} hint={tr('tour.maxWarningsHint')}>
                <select id="tour-warnings" className="admin-search" value={form.maxWarnings ?? ''} onChange={(e) => set('maxWarnings', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">{tr('tour.maxWarningsNone')}</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {tr('tour.maxWarningsN', { n })}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="tour-disconnect" label={tr('tour.disconnect')} hint={tr('tour.disconnectHint')}>
                <select id="tour-disconnect" className="admin-search" value={form.disconnectMin ?? ''} onChange={(e) => set('disconnectMin', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">{tr('tour.disconnectJudge')}</option>
                  {DISCONNECT_MINUTES.map((n) => (
                    <option key={n} value={n}>
                      {tr('tour.disconnectAuto', { n })}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <ToggleRow id="tour-livehands" label={tr('tour.liveHandsOption')} hint={tr('tour.liveHandsHint')} checked={form.liveHands} onChange={(on) => set('liveHands', on)} />
          </FormSection>

          <FormSection id="tf-access" icon="🔒" title={tr('tf.sectionAccess')} hint={tr('tf.sectionAccessHint')}>
            <ToggleRow id="tour-private" label={tr('tour.privateOption')} hint={tr('tour.privateHint')} checked={Boolean(form.private)} onChange={(on) => set('private', on)} />
          </FormSection>

          <FormSection id="tf-ticket" icon="🎟️" title={tr('tf.sectionTicket')} hint={tr('tf.sectionTicketHint')}>
            <TicketFormFields form={form} patch={(fields) => setForm((f) => ({ ...f, ...fields }))} initial={initial} />
          </FormSection>

          {admin && (
            <FormSection id="tf-sponsor" icon="⭐" title={tr('tf.sectionSponsor')} hint={tr('tf.sectionSponsorHint')}>
              <div className="tf-grid">
                <Field id="tour-prize" label={tr('tour.prize')} optional>
                  <input
                    id="tour-prize"
                    className="admin-search"
                    maxLength={200}
                    placeholder={tr('tour.prizePlaceholder')}
                    value={form.prize ?? ''}
                    onChange={(e) => set('prize', e.target.value || null)}
                  />
                </Field>
                <Field id="tour-sponsor" label={tr('tour.sponsor')} optional>
                  <select id="tour-sponsor" className="admin-search" value={form.sponsorId ?? ''} onChange={(e) => set('sponsorId', e.target.value || null)}>
                    <option value="">{tr('tour.sponsorNone')}</option>
                    {sponsors.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                        {sp.active ? '' : ` ${tr('tour.sponsorInactive')}`}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <p className="tf-hint">{tr('tour.sponsorHint')}</p>
            </FormSection>
          )}

          <div className="tf-actions">
            {error && <div className="error">{error}</div>}
            <div className="tf-actions-row">
              <span className="tf-summary">
                {dots(modeLabel({ ...form, spoilerSet: spoilerSetNow }, tr), tr(STRUCTURE_LABEL[form.structure]), form.private && tr('tour.privateBadge'), form.ticketed && tr('tix.badge'))}
              </span>
              <button type="button" className="btn" onClick={onCancel}>
                {tr('common.cancel')}
              </button>
              <button type="submit" className="btn primary" disabled={saving || form.name.trim().length < 3}>
                {saving ? tr('common.saving') : initial ? tr('common.save') : tr('tour.createSubmit')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ página do torneio

type Tab = 'rounds' | 'standings' | 'players' | 'reports' | 'incidents';

/** Texto do botão de avançar, conforme o próximo passo. */
function nextLabel(tr: Translate, t: TournamentDetail): string {
  if (t.next === 'finish') return tr('tour.nextFinish');
  if (t.next === 'cut') return tr('tour.nextCut', { n: t.topCut });
  if (t.next === 'elim') {
    const current = t.rounds[t.round - 1]?.matches.length ?? 0;
    return tr('tour.nextPhase', { phase: phaseName(tr, current) });
  }
  return tr('tour.nextRound', { n: t.round + 1 });
}

function TournamentPage({
  id,
  inviteCode,
  initialLobby,
  justCreated,
  onExit,
  onBack: onBackList,
  onDeleted: onDeletedList,
  onChamberBack,
  onPlay,
  onWatch,
  onReplay,
  onLeague,
  onBuildDeck,
}: {
  id: string;
  /** O código do convite que veio no link (torneio privado): aceito sozinho quando a conta ainda não vê o torneio. */
  inviteCode?: string;
  initialLobby?: boolean;
  onBuildDeck?: (tour: PendingTour, open?: string) => void;
  onLeague?: (leagueId: string) => void;
  /** Acabou de ser criado: o convite para os grupos aparece em destaque. */
  justCreated?: boolean;
  /** Volta para o menu principal. */
  onExit: () => void;
  /** Volta uma tela: a lista de torneios. */
  onBack: () => void;
  onDeleted: () => void;
  onChamberBack?: (express: boolean) => void;
  onPlay: (seat: OnlineSeat, lobby?: boolean) => void;
  onWatch: (t: WatchTarget, lobby?: boolean) => void;
  onReplay: (setup: GameSetup) => void;
}) {
  const { user, clientId, ready } = useAuth();
  const tr = useT();
  const locale = useLocale();
  const [t, setT] = useState<TournamentDetail | null>(null);
  // Sala do torneio simulado: "voltar" (e o fim de uma sala apagada) leva para a seção "Sala do Tempo".
  const toRoom = Boolean(t?.chamber && onChamberBack);
  const backToRoom = () => onChamberBack!(Boolean(t?.chamber?.express));
  const onBack = toRoom ? backToRoom : onBackList;
  const onDeleted = toRoom ? backToRoom : onDeletedList;
  const [error, setError] = useState<string | null>(null);
  /** Chegou pelo link de convite de um torneio privado sem estar logado: falta entrar com a conta para aceitar. */
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<Tab | null>(null);
  const [viewRound, setViewRound] = useState<number | null>(null);
  /** Aba das rodadas: a chave em árvore aberta acima da lista (null = ainda não escolheu: aberta na eliminatória). */
  const [treeOpen, setTreeOpen] = useState<boolean | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [lobbyOpen, setLobbyOpen] = useState(Boolean(initialLobby));
  /** "Jogadas e escolhas" de um jogo gravado (Judge e organizador). */
  const [plays, setPlays] = useState<JudgePlays | null>(null);

  // Torneio privado: para quem ainda não o vê, o servidor responde 404. Com o código do convite no link, a conta
  // logada aceita o convite (e passa a vê-lo); sem login, a página pede a conta primeiro.
  const signedIn = Boolean(user);
  const load = useCallback(
    () =>
      api.tournaments
        .get(id)
        .catch((e) => {
          if (!inviteCode || !(e instanceof ApiError) || e.status !== 404) throw e;
          if (!signedIn) {
            // Enquanto a sessão ainda está sendo lida, espera: o pedido de login só aparece para quem não tem conta aberta.
            if (ready) setNeedsSignIn(true);
            return null;
          }
          return api.tournaments.acceptInvite(id, inviteCode);
        })
        .then((d) => {
          if (!d) return;
          setT(d);
          setError(null);
          setNeedsSignIn(false);
        })
        .catch((e) => setError(errorText(e))),
    [id, inviteCode, signedIn, ready],
  );

  // Os resultados das partidas online chegam sozinhos: atualiza a cada 5 s durante o torneio
  // (sem sobrepor consultas e espaçando as tentativas quando falha: ver `poll`).
  useEffect(() => {
    void load();
  }, [load, user?.id]);
  useEffect(() => {
    if (t?.status !== 'running') return;
    return poll(
      () =>
        api.tournaments.get(id).then(
          (d) => setT(d),
          (e) => {
            setError(errorText(e));
            throw e;
          },
        ),
      5000,
      { immediate: false },
    );
  }, [t?.status, id]);

  /** Ação que devolve o torneio atualizado. */
  const run = async (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError(null);
    try {
      const next = await fn();
      if (next) setT(next);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  // No torneio com ingresso o lobby é de quem tem ingresso: sem ele, fica a página (com o aviso no botão).
  if (lobbyOpen && t && t.lobbyAllowed !== false) {
    return (
      <Suspense fallback={<p className="muted">{tr('common.loading')}</p>}>
        <TournamentLobby
          id={t.id}
          detail={t}
          onClose={() => setLobbyOpen(false)}
          onPlay={(seat) => onPlay(seat, true)}
          onWatch={(w) => onWatch(w, true)}
          run={run}
          busy={busy}
          actionError={error}
        />
      </Suspense>
    );
  }

  if (editing && t) {
    return (
      <TournamentForm
        initial={t}
        cap={t.maxPlayersCap}
        onCancel={() => setEditing(false)}
        onSaved={(saved) => {
          setT(saved);
          setEditing(false);
        }}
      />
    );
  }

  const activeTab: Tab = tab ?? (t?.status === 'registration' ? 'players' : t?.status === 'finished' ? 'standings' : 'rounds');
  const shownRound = viewRound ?? t?.round ?? 0;
  /** A eliminatória em árvore, acima da lista por fase (null = não há: ainda no suíço, Sala do Tempo…). */
  const tree = t && t.round > 0 ? liveTree(t) : null;
  const showTree = tree !== null && (treeOpen ?? t?.rounds[t.round - 1]?.stage === 'elim');
  const lastRound = t?.next === 'finish';
  const current = t?.rounds[t.round - 1];

  /** "Suíço (5 rodadas) em melhor de 3 + Top 8": estrutura com rodadas, série e top cut. */
  const structureText = (t: TournamentDetail) => {
    let text = tr(STRUCTURE_LABEL[t.structure]);
    if (t.structure === 'swiss') {
      text =
        t.roundsAuto && t.status === 'registration'
          ? tr('tour.swissAutoRounds', { structure: text })
          : tr('tour.swissNRounds', { structure: text, n: t.swissRounds ?? t.totalRounds });
    }
    if (t.structure === 'swiss' && t.swissBestOf > 1) text = tr('tour.swissBestOf', { text, n: t.swissBestOf });
    if (t.topCut) text = tr('tour.plusTopCut', { text, n: t.topCut });
    if (t.thirdPlace) text = tr('tour.plusThird', { text });
    return text;
  };
  /** "\n\n🎁 *Premiação*\n• 1º lugar: 1 booster box https://…": uma linha por item (vazio sem premiação). */
  const prizeLines = (prizes: TournamentPrize[]) =>
    prizes.length
      ? `\n\n🎁 *${tr('tour.prizesTitle')}*\n${prizes.map((p) => `• ${p.place ? `${p.place}: ` : ''}${p.title}${p.url ? ` ${p.url}` : ''}`).join('\n')}`
      : '';
  /** Convite para os grupos: nome, regras, início, prêmio, a premiação (com os links dos produtos) e o link da página do torneio. */
  const invite = (t: TournamentDetail) =>
    tr('tour.shareText', {
      name: t.name,
      details:
        dots(
          modeLabel(t),
          structureText(t),
          t.startsAt && t.status === 'registration' && tr('tour.startsAt', { date: dateTime(t.startsAt, locale) }),
          t.prize && `🏆 ${t.prize}`,
        ) + prizeLines(t.prizes ?? []),
      link: tournamentLink(t.id, t.invite?.code),
    });

  return (
    <div className="coverage tournaments">
      <header className="builder-header">
        <button className="btn small" onClick={onBack}>
          {toRoom ? tr('timeroom.back') : tr('tour.backList')}
        </button>
        <h2>
          {t?.name ?? tr('tour.tournament')}
          {t?.chamber && <span className="tour-badge chamber">⏳ {tr('chamber.badge')}</span>}
          {t?.private && <span className="tour-badge private">{tr('tour.privateBadge')}</span>}
        </h2>
        <button className="btn small header-menu" onClick={onExit}>
          {tr('tour.menu')}
        </button>
        <PageMenu />
      </header>
      <div className="coverage-body tour-page">
        {error && <div className="error">{error}</div>}
        {!t && !error && !needsSignIn && <p className="muted">{tr('common.loading')}</p>}
        {!t && needsSignIn && (
          <section className="menu-card tour-private-signin">
            <p>
              <span className="tour-badge private">{tr('tour.privateBadge')}</span> {tr('tour.privateSignIn')}
            </p>
            {clientId && <GoogleButton clientId={clientId} />}
          </section>
        )}
        {t && (
          <>
            <section className="menu-card tour-info">
              <div className="tour-card-head">
                <span className={['tour-status', t.status].join(' ')}>{tr(TOURNAMENT_STATUS_LABEL[t.status])}</span>
                {t.status === 'running' && current && (
                  <strong>
                    {dots(
                      current.stage === 'elim' ? roundLabel(tr, current) : tr('tour.roundOfTotal', { n: t.round, total: t.swissRounds ?? t.totalRounds }),
                      current.bestOf > 1 && bestOfLabel(tr, current.bestOf),
                    )}
                  </strong>
                )}
              </div>
              {/* O essencial em fichas; as regras do torneio numa lista com ícones (ver "página do torneio" no styles.css). */}
              <dl className="tp-facts">
                <div>
                  <dt>{tr('tp.factFormat')}</dt>
                  <dd>{modeLabel(t)}</dd>
                </div>
                <div>
                  <dt>{tr('tp.factStructure')}</dt>
                  <dd>{structureText(t)}</dd>
                </div>
                <div>
                  <dt>{tr('tp.factPlayers')}</dt>
                  <dd>
                    {t.chamber
                      ? tr('chamber.virtualsLine', {
                          humans: t.players.length,
                          virtuals: t.status === 'registration' ? Math.max(0, (t.chamber.size ?? 0) - t.players.length) : t.chamber.virtuals,
                          total: t.status === 'registration' ? (t.chamber.size ?? t.players.length) : t.players.length + t.chamber.virtuals,
                        })
                      : t.maxPlayers
                        ? `${t.players.length} / ${t.maxPlayers}`
                        : t.players.length}
                  </dd>
                </div>
                {t.organizerName && (
                  <div>
                    <dt>{tr('tp.factOrganizer')}</dt>
                    <dd>{t.organizerName}</dd>
                  </div>
                )}
                {t.startsAt && t.status === 'registration' && (
                  <div>
                    <dt>{tr('tp.factStart')}</dt>
                    <dd>{dateTime(t.startsAt, locale)}</dd>
                  </div>
                )}
              </dl>
              <ul className="tp-rules">
                {t.checkIn && t.status === 'registration' && (
                  <li className="tour-checkin-info">
                    <span aria-hidden="true">✅</span>
                    <span>
                      {dots(
                        t.checkInOpen
                          ? tr('tour.checkInOpen', { before: minutes(tr, t.checkInMs) })
                          : tr('tour.checkInOpensAt', { time: time(t.checkInOpensAt, locale), before: minutes(tr, t.checkInMs) }),
                        t.autoStart ? tr('tour.autoStart', { date: dateTime(t.startsAt, locale) }) : tr('tour.manualStart', { date: dateTime(t.startsAt, locale) }),
                        tr('tour.checkedInCount', { n: t.checkedIn, total: t.players.length }),
                      )}
                    </span>
                  </li>
                )}
                {t.checkIn && t.status === 'running' && (
                  <li>
                    <span aria-hidden="true">⏳</span>
                    <span>{tr('tour.toleranceInfo', { tolerance: minutes(tr, t.toleranceMs) })}</span>
                  </li>
                )}
                {t.seedChoice && (
                  <li>
                    <span aria-hidden="true">🔢</span>
                    <span>{tr('tour.seedChoiceLine')}</span>
                  </li>
                )}
                {t.private && (
                  <li>
                    <span aria-hidden="true">🔒</span>
                    <span>{tr('tour.privateLine')}</span>
                  </li>
                )}
                {t.ticket && (
                  <li>
                    <span aria-hidden="true">🎟️</span>
                    <span>{tr('tix.line')}</span>
                  </li>
                )}
                {(t.bo3From || t.bo5From) && (
                  <li>
                    <span aria-hidden="true">🏆</span>
                    <span>
                      {tr('tour.elimLine', {
                        rules: [
                          t.bo3From ? tr('tour.elimBo3', { phase: phaseFrom(tr, t.bo3From) }) : null,
                          t.bo5From ? tr('tour.elimBo5', { phase: phaseFrom(tr, t.bo5From) }) : null,
                        ]
                          .filter(Boolean)
                          .join('; '),
                      })}
                    </span>
                  </li>
                )}
                <li>
                  <span aria-hidden="true">⏱️</span>
                  {/* O texto traz o próprio ⏱ na frente (é o mesmo do convite): aqui o ícone já está na coluna. */}
                  <span>{tr('tour.clockInfo', { clock: clock(tr, t.clockMs) }).replace(/^⏱\uFE0F?\s*/u, '')}</span>
                </li>
                {t.maxWarnings !== null && (
                  <li>
                    <span aria-hidden="true">⚠️</span>
                    <span>{tr('tour.maxWarningsInfo', { n: t.maxWarnings })}</span>
                  </li>
                )}
                {/* A Sala do Tempo é contra o bot (sem oponente para chamar o Judge): lá a regra não aparece. */}
                {t.status !== 'finished' && !t.chamber && t.disconnectMin !== undefined && (
                  <li>
                    <span aria-hidden="true">📶</span>
                    <span>{t.disconnectMin ? tr('tour.disconnectInfoAuto', { n: t.disconnectMin }) : tr('tour.disconnectInfoJudge')}</span>
                  </li>
                )}
                {t.liveHands && (
                  <li>
                    <span aria-hidden="true">📺</span>
                    <span>{tr('tour.liveHandsInfo')}</span>
                  </li>
                )}
              </ul>
              {(t.judges.length > 0 || t.isJudge) && (
                <p className="small tour-judges-line">
                  <b>{tr('tour.judgesLabel')}</b> {t.judges.length ? t.judges.map((j) => j.name).join(', ') : tr('tour.judgeIsOrganizer')}
                  {t.isJudge && <span className="tour-badge gold">{tr('tour.youAreJudge')}</span>}
                </p>
              )}
              {t.status !== 'finished' && (
                <div className="tp-actions">
                  <button
                    className="btn primary small"
                    disabled={t.lobbyAllowed === false}
                    title={t.lobbyAllowed === false ? tr('tix.lobbyLocked') : undefined}
                    onClick={() => setLobbyOpen(true)}
                  >
                    {t.openCalls.length ? tr('tour.openLobbyCalls', { n: t.openCalls.length }) : tr('tour.openLobby')}
                  </button>
                  {/* No privado, só quem gerencia tem o link que dá acesso: os convidados não divulgam. */}
                  {(!t.private || t.invite) && <ShareTournament text={invite(t)} created={justCreated} />}
                </div>
              )}
              <OfficialBadges t={t} hideSponsor />
              {t.sponsor && (
                <div className="tour-sponsor">
                  <span className="muted small">{tr('tour.sponsorLabel')}</span>
                  <SponsorCard sp={t.sponsor} />
                </div>
              )}
              {t.description && <p className="tour-desc">{t.description}</p>}
              {t.leagues?.map((l) => (
                <p key={l.id} className="tour-league">
                  {onLeague ? (
                    <button type="button" className="text-link" onClick={() => onLeague(l.id)}>
                      {tr('league.tourTag', { name: l.name })}
                    </button>
                  ) : (
                    tr('league.tourTag', { name: l.name })
                  )}
                </p>
              ))}
              {t.status === 'finished' && t.standings[0] && (
                <p className="tour-champion">
                  {rich(tr('tour.champion'), {
                    name: (
                      <b>
                        <CrewName crew={t.standings[0].crew}>{t.standings[0].name}</CrewName>
                      </b>
                    ),
                  })}
                </p>
              )}
            </section>

            {t.chamber && (
              <Suspense fallback={null}>
                <ChamberPanel t={t} chamber={t.chamber} />
              </Suspense>
            )}

            {!t.chamber && <Prizes t={t} busy={busy} run={run} onSaved={setT} />}

            <TicketPanel t={t} onChanged={load} />

            <MyArea t={t} busy={busy} run={run} onPlay={onPlay} setError={setError} onBuildDeck={onBuildDeck} />

            {t.canManage && (
              <section className="menu-card tour-manage">
                <h2>{tr('tour.manage')}</h2>
                {t.staleDecks && t.staleDecks.length > 0 && (
                  <div className="error">{tr('tour.staleDecks', { n: t.staleDecks.length, names: t.staleDecks.join(', ') })}</div>
                )}
                <div className="btn-row">
                  {t.status === 'registration' && (
                    <>
                      {!t.chamber && (
                        <button className="btn" disabled={busy} onClick={() => setEditing(true)}>
                          {tr('tour.edit')}
                        </button>
                      )}
                      <button
                        className="btn primary"
                        disabled={busy || t.players.length < (t.chamber ? 1 : 2) || Boolean(t.chamber?.presetMissing) || t.chamber?.botRooms === false}
                        title={t.players.length < 2 && !t.chamber ? tr('tour.needTwo') : undefined}
                        onClick={() =>
                          run(
                            () => api.tournaments.start(t.id),
                            t.chamber
                              ? tr('chamber.confirmStart', { humans: t.players.length, virtuals: Math.max(0, (t.chamber.size ?? 0) - t.players.length) })
                              : tr(t.manualBracket ? 'bracket.confirmStart' : 'tour.confirmStart', { n: t.players.length }),
                          ).then(() => {
                            setTab('rounds');
                            setViewRound(null);
                          })
                        }
                      >
                        {tr('tour.start')}
                      </button>
                    </>
                  )}
                  {t.status === 'running' && !t.roundStartedAt && (
                    <button
                      className="btn primary"
                      disabled={busy}
                      onClick={() => run(() => api.tournaments.beginRound(t.id), tr('tour.confirmBeginRound', { ready: t.readyTables, tables: t.tables }))}
                    >
                      {tr('tour.beginRound', { ready: t.readyTables, tables: t.tables })}
                    </button>
                  )}
                  {t.status === 'running' && (
                    <>
                      <button
                        className="btn primary"
                        disabled={busy || !t.roundComplete || t.warningsPending.length > 0}
                        title={t.roundComplete ? (t.warningsPending.length ? tr('tour.warningsPendingTitle') : undefined) : tr('tour.roundIncomplete')}
                        onClick={() =>
                          run(() => api.tournaments.next(t.id), lastRound ? tr('tour.confirmLastRound') : undefined).then(() => setViewRound(null))
                        }
                      >
                        {nextLabel(tr, t)}
                      </button>
                      {!lastRound && (
                        <button className="btn" disabled={busy} onClick={() => run(() => api.tournaments.finish(t.id), tr('tour.confirmFinish'))}>
                          {tr('tour.finishNow')}
                        </button>
                      )}
                    </>
                  )}
                  {t.status === 'finished' && (
                    <button className="btn primary" disabled={busy} onClick={() => setRecapOpen(true)}>
                      {tr('recap.button')}
                    </button>
                  )}
                  <button
                    className="btn danger"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api.tournaments.remove(t.id);
                        onDeleted();
                      }, tr('tour.confirmDelete', { name: t.name }))
                    }
                  >
                    {tr('tour.delete')}
                  </button>
                </div>
                {t.status === 'running' && !t.roundStartedAt && <p className="muted small">{tr('tour.beginRoundHint')}</p>}
                {t.status === 'running' && (t.autoStart || t.canToggleAuto) && (
                  <div className="tour-auto">
                    <p className="muted small">
                      {t.autoStart ? tr('tour.autoNextHint') : tr('tour.autoOffHint')}
                      {t.autoStart && t.autoPending && <> {tr('tour.autoPending', { reasons: pendingReasons(tr, t.autoPending) })}</>}
                    </p>
                    {t.canToggleAuto && (
                      <button
                        className="btn small"
                        disabled={busy}
                        onClick={() =>
                          run(
                            () => api.tournaments.setAuto(t.id, !t.autoStart),
                            t.autoStart ? tr('tour.confirmAutoOff') : tr(t.roundStartedAt ? 'tour.confirmAutoOn' : 'tour.confirmAutoOnBegin'),
                          )
                        }
                      >
                        {tr(t.autoStart ? 'tour.autoTurnOff' : 'tour.autoTurnOn')}
                      </button>
                    )}
                  </div>
                )}
                {t.warningsPending.length > 0 && (
                  <WarningsPending t={t} busy={busy} run={run} />
                )}
                {t.lateWindow && <LateEntry t={t} busy={busy} run={run} />}
                {t.invite && <InvitePanel t={t} invite={t.invite} busy={busy} run={run} />}
                {t.bracket && <BracketPanel t={t} bracket={t.bracket} busy={busy} onChanged={setT} />}
                {t.status !== 'finished' && <Judges t={t} busy={busy} run={run} />}
                {t.ticket && <TicketAdminPanel t={t} />}
                {t.status === 'registration' && t.checkIn && (
                  <p className="muted small">
                    {t.autoStart
                      ? tr('tour.autoStartHint', { date: dateTime(t.startsAt, locale), tolerance: minutes(tr, t.toleranceMs) })
                      : tr('tour.manualStartHint', { date: dateTime(t.startsAt, locale), tolerance: minutes(tr, t.toleranceMs) })}
                  </p>
                )}
                {t.status === 'finished' && <p className="muted small">{tr('recap.hint')}</p>}
                {t.status !== 'registration' && <p className="muted small">{tr('tour.manageHint')}</p>}
              </section>
            )}
            {plays && <PlaysSheet data={plays} onClose={() => setPlays(null)} />}
            {recapOpen && t.canManage && (
              <Suspense fallback={null}>
                <TournamentRecap id={t.id} onClose={() => setRecapOpen(false)} />
              </Suspense>
            )}

            <div className="seg tour-tabs">
              {t.status !== 'registration' && (
                <button className={activeTab === 'rounds' ? 'on' : ''} onClick={() => setTab('rounds')}>
                  {tr('tour.tabRounds')}
                </button>
              )}
              {t.status !== 'registration' && (
                <button className={activeTab === 'standings' ? 'on' : ''} onClick={() => setTab('standings')}>
                  {tr('tour.tabStandings')}
                </button>
              )}
              <button className={activeTab === 'players' ? 'on' : ''} onClick={() => setTab('players')}>
                {tr('tour.tabPlayers', { n: t.players.length })}
              </button>
              {t.canManage && t.status !== 'registration' && (
                <button className={activeTab === 'reports' ? 'on' : ''} onClick={() => setTab('reports')}>
                  {t.openReports ? tr('tour.tabReportsCount', { n: t.openReports }) : tr('tour.tabReports')}
                </button>
              )}
              {t.isJudge && t.status !== 'registration' && (
                <button className={activeTab === 'incidents' ? 'on' : ''} onClick={() => setTab('incidents')}>
                  {tr('tour.tabIncidents')}
                </button>
              )}
            </div>

            {activeTab === 'rounds' && t.round > 0 && (
              <section className="menu-card">
                {tree && (
                  <div className="tour-tree">
                    <div className="tour-tree-head">
                      <h3>{tr('bracket.treeTitle')}</h3>
                      <button type="button" className="btn small" aria-expanded={showTree} onClick={() => setTreeOpen(!showTree)}>
                        {tr(showTree ? 'bracket.hide' : 'bracket.show')}
                      </button>
                    </div>
                    {showTree && (
                      <>
                        <BracketTreeView
                          tree={tree}
                          names={new Map([...t.rounds.flatMap((r) => r.matches.flatMap((m) => [m.p1, ...(m.p2 ? [m.p2] : [])])), ...t.players].map((p) => [p.userId, p.name]))}
                          seeds={t.elimSeeds ? new Map(Object.entries(t.elimSeeds)) : null}
                          sides={Boolean(t.bracketSides)}
                          you={user?.id ?? null}
                          onOpen={setViewRound}
                        />
                        <p className="muted small tour-bracket-note">{tr('bracket.treeHint')}</p>
                      </>
                    )}
                  </div>
                )}
                {t.round > 1 && (
                  <div className="seg small tour-rounds">
                    {t.rounds.map((r) => (
                      <button
                        key={r.round}
                        className={shownRound === r.round ? 'on' : ''}
                        title={roundLabel(tr, r)}
                        onClick={() => setViewRound(r.round)}
                      >
                        {r.stage === 'elim' ? shortPhase(tr, roundSize(r)) : r.round}
                      </button>
                    ))}
                  </div>
                )}
                {t.rounds[shownRound - 1] && (
                  <h3 className="tour-round-title">
                    {roundLabel(tr, t.rounds[shownRound - 1])}
                    <span className="muted small"> · {bestOfLabel(tr, t.rounds[shownRound - 1].bestOf)}</span>
                  </h3>
                )}
                {t.manualBracket && shownRound === 1 && <p className="muted small tour-bracket-note">{tr('bracket.manualNote')}</p>}
                {t.chamber && (t.rounds[shownRound - 1]?.virtualTables ?? 0) > 0 && (
                  <p className="muted small chamber-sim-line">⏳ {tr('chamber.virtualTables', { n: t.rounds[shownRound - 1]!.virtualTables! })}</p>
                )}

                <div className="tour-matches">
                  {t.rounds[shownRound - 1]?.matches.map((m) => (
                    <MatchRow
                      key={m.id}
                      m={m}
                      editable={t.canManage && t.status !== 'registration'}
                      current={t.status === 'running' && shownRound === t.round}
                      deadline={shownRound === t.round ? t.deadline : null}
                      busy={busy}
                      canDrop={t.status === 'running'}
                      judge={t.isJudge}
                      started={Boolean(t.roundStartedAt)}
                      onScore={(wins) => run(() => api.tournaments.setScore(t.id, m.id, wins))}
                      onDouble={(dropBoth) => run(() => api.tournaments.doubleLoss(t.id, m.id, dropBoth))}
                      onWatch={(asJudge) => m.roomId && onWatch({ roomId: m.roomId, hands: false, ...(asJudge ? { judge: true } : {}) })}
                      onReplay={(statsMatchId) => run(() => openReplay(statsMatchId, onReplay))}
                      onPlays={
                        t.isJudge || t.canManage
                          ? (statsMatchId) =>
                              run(() =>
                                api.matches
                                  .replay(statsMatchId)
                                  .then((r) => setupFromReplay(r as never))
                                  .then((setup) => setPlays(playsFromSetup(setup))),
                              )
                          : undefined
                      }
                      replaysSealed={t.status === 'running' && !t.canManage && !t.isJudge && Boolean(user && (m.p1.userId === user.id || m.p2?.userId === user.id))}
                    />
                  ))}
                </div>
              </section>
            )}

            {activeTab === 'standings' && <Standings t={t} />}

            {activeTab === 'reports' && t.canManage && <ReportsPanel tournament={t.id} onReplay={onReplay} />}

            {activeTab === 'incidents' && t.isJudge && <Incidents t={t} busy={busy} run={run} />}

            {activeTab === 'players' && (
              <Players
                t={t}
                busy={busy}
                onDrop={(userId, name) =>
                  run(
                    () => api.tournaments.drop(t.id, userId),
                    t.status === 'registration' ? tr('tour.confirmRemove', { name }) : tr('tour.confirmDrop', { name }),
                  )
                }
                onReinstate={(userId, restore) => run(() => api.tournaments.reinstate(t.id, userId, restore))}
                onWarn={(userId, reason) => run(() => api.tournaments.warn(t.id, userId, reason))}
                onRevoke={(warningId) => run(() => api.tournaments.revokeWarning(t.id, warningId))}
                onKeep={(userId) => run(() => api.tournaments.keepPlayer(t.id, userId))}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Inscrição, a partida da rodada e a desistência de quem está vendo. */
function MyArea({
  t,
  busy,
  run,
  onPlay,
  setError,
  onBuildDeck,
}: {
  t: TournamentDetail;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
  onPlay: (seat: OnlineSeat) => void;
  setError: (e: string | null) => void;
  onBuildDeck?: (tour: PendingTour, open?: string) => void;
}) {
  const { user } = useAuth();
  const tr = useT();
  const locale = useLocale();
  const [decks, setDecks] = useState<DeckSummary[] | null>(null);
  const [deckId, setDeckId] = useState<string>(t.me?.deckId ?? '');
  const [picking, setPicking] = useState(false);
  /** Inscrição deixada pela metade neste torneio: o jogador foi montar o deck e voltou (tourPending.ts). */
  const [pending] = useState(() => {
    const p = pendingTour();
    return p && p.id === t.id ? p : null;
  });
  const setLoadedDecks = useCallback(
    (fn: DeckSummary[] | ((ds: DeckSummary[]) => DeckSummary[])) => setDecks((ds) => (ds ? (typeof fn === 'function' ? fn(ds) : fn) : ds)),
    [],
  );
  const toggleFavorite = useFavoriteToggle(setLoadedDecks, setError);

  /** Inscrição atrasada liberada (suíço, rodada 1): o mesmo formulário, entrando com uma derrota. */
  const late = t.status === 'running' && !t.me && t.canLateRegister;

  const wantsDecks = (t.status === 'registration' || late) && Boolean(user);
  useEffect(() => {
    if (!wantsDecks) return;
    let stop = false;
    api
      .decks()
      .then((d) => !stop && setDecks(d))
      .catch((e) => !stop && setError(errorText(e)));
    return () => {
      stop = true;
    };
  }, [wantsDecks, user, setError]);
  // Deck montado em outra aba (ou outro aparelho, pelo botão do seletor) aparece sem recarregar a página.
  const reloadDecks = useCallback(() => api.decks().then(setDecks), []);
  useDeckSync(() => void reloadDecks().catch(() => undefined), wantsDecks);

  // Inscrito (aqui ou em outro aparelho): a pendência já não serve.
  const registered = Boolean(t.me);
  useEffect(() => {
    if (registered) clearPendingTour(t.id);
  }, [registered, t.id]);

  // Voltou do construtor: escolhe sozinho o deck montado para o torneio (ou o mais novo dos meus que vale nele).
  useEffect(() => {
    if (!pending || !decks || registered) return;
    const rule = spoilerRule(t);
    const spoilerSet = t.spoilerSet ?? currentSpoilerSet();
    const ok = (d: DeckSummary) => canPlay(d, t.format, rule, spoilerSet);
    setDeckId((cur) => {
      if (cur) return cur;
      const built = pending.deckId ? decks.find((d) => d.id === pending.deckId && ok(d)) : undefined;
      const fresh = decks
        .filter((d) => d.mine && ok(d) && deckTime(d.updatedAt) >= pending.at - 60_000)
        .sort((a, b) => deckTime(b.updatedAt) - deckTime(a.updatedAt))[0];
      return (built ?? fresh)?.id ?? cur;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, decks, registered]);

  // Torneio com ingresso: quem ainda não tem ingresso vê o painel do ingresso (TicketPanel) no lugar da inscrição.
  if (t.myTicket && !t.myTicket.has && !t.me) return null;

  if (!user) {
    return t.status === 'registration' ? (
      <section className="menu-card">
        <p className="muted small">{tr('tour.signInToRegisterHere')}</p>
      </section>
    ) : null;
  }

  // Judge do torneio (sem gerenciá-lo): não joga o torneio.
  if (!t.me && t.isJudge && !t.canManage && t.status !== 'finished') {
    return (
      <section className="menu-card tour-me">
        <p className="small">{tr('errors.judgeCannotRegister')}</p>
      </section>
    );
  }

  // Sala do Tempo: só quem é do Time se inscreve.
  if (t.chamber && !t.me && !isTeam(user)) {
    return t.status === 'registration' ? (
      <section className="menu-card tour-me">
        <p className="small">{tr('chamber.teamOnlyRegister')}</p>
      </section>
    ) : null;
  }

  if (t.status === 'registration' || late) {
    const rule = spoilerRule(t);
    const spoilerSet = t.spoilerSet ?? currentSpoilerSet();
    const playable = decks?.filter((d) => canPlay(d, t.format, rule, spoilerSet)) ?? [];
    const chosen = decks?.find((d) => d.id === deckId);
    const full = t.maxPlayers !== null && t.players.length >= t.maxPlayers && !t.me;
    /** Leva para o construtor (`open`: ajustar esse deck) e deixa a inscrição pendente até a volta. */
    const build = onBuildDeck
      ? (open?: string) => {
          const tour: PendingTour = { id: t.id, name: t.name, format: t.format, spoilers: rule, spoilerSet, startsAt: t.startsAt, at: Date.now() };
          setPendingTour(tour);
          onBuildDeck(tour, open);
        }
      : undefined;
    const noneKey = build
      ? t.spoilers
        ? 'tour.noPlayableBuild'
        : 'tour.noPlayableBuildReleased'
      : t.spoilers
        ? 'tour.noPlayableDeck'
        : 'tour.noPlayableDeckReleased';
    const none = Boolean(decks && !playable.length);
    /** Sem deck escolhido, o botão não fica travado: abre a escolha do deck (ou o construtor, se não há nenhum que vale). */
    const register = () => {
      if (!deckId) {
        if (playable.length) setPicking(true);
        else build?.();
        return;
      }
      void run(() =>
        api.tournaments.register(t.id, deckId).then((r) => {
          clearPendingTour(t.id);
          return r;
        }),
      );
    };
    const deckField = (
      <>
        <button type="button" className="dk-chosen" aria-labelledby="tour-deck" disabled={!decks} onClick={() => setPicking(true)}>
          {chosen ? (
            <>
              <LeaderBanner deck={chosen} />
              <span className="dk-chosen-info">
                <b>{chosen.name}</b>
                <DeckStateChip deck={chosen} />
              </span>
            </>
          ) : (
            <span className="dk-chosen-info muted">{tr(decks ? 'tour.chooseDeck' : 'common.loading')}</span>
          )}
          <span className="dk-chosen-action">
            {tr(chosen ? 'decks.change' : 'decks.choose')}
            <Icon name="chevron" size={14} />
          </span>
        </button>
        {picking && decks && (
          <DeckPicker
            title={tr('decks.choose')}
            context={tr('decks.context.tournament', { rules: modeLabel(t) })}
            decks={decks}
            value={deckId}
            canUse={(d) => canPlay(d, t.format, rule, spoilerSet)}
            whyNot={(d) => whyNotPlayable(d, t.format, rule, spoilerSet)}
            onPick={(id) => {
              setDeckId(id);
              setPicking(false);
            }}
            onClose={() => setPicking(false)}
            onFavorite={toggleFavorite}
            onEdit={build ? (id) => build(id) : undefined}
            onRefresh={reloadDecks}
          />
        )}
      </>
    );
    return (
      <section className="menu-card tour-me">
        <h2>{tr(t.me ? 'tour.myRegistration' : late ? 'tour.lateRegistration' : 'tour.registration')}</h2>
        {late && <p className="small">{tr('tour.lateRegisterHint')}</p>}
        {t.me && <p className="small">{rich(tr('tour.registeredWith'), { deck: <b>{t.me.deckName}</b> })}</p>}
        {t.me?.deckIssue && (
          <div className="error">{tr('tour.deckIssue', { issue: tryT(t.me.deckIssue.code, t.me.deckIssue.params) ?? t.me.deckIssue.message })}</div>
        )}
        {t.me && t.checkIn && (
          <div className="tour-checkin">
            {t.me.checkedInAt ? (
              <p className="tour-my-result">{tr('tour.checkedInAt', { time: time(t.me.checkedInAt, locale), date: dateTime(t.startsAt, locale) })}</p>
            ) : t.checkInOpen ? (
              <>
                <button className="btn primary" disabled={busy} onClick={() => run(() => api.tournaments.checkIn(t.id))}>
                  {tr('tour.doCheckIn')}
                </button>
                <p className="muted small">{tr('tour.checkInNow', { date: dateTime(t.startsAt, locale), tolerance: minutes(tr, t.toleranceMs) })}</p>
              </>
            ) : (
              <p className="muted small">
                {tr('tour.checkInLater', {
                  time: time(t.checkInOpensAt, locale),
                  before: minutes(tr, t.checkInMs),
                  date: dateTime(t.startsAt, locale),
                })}
              </p>
            )}
          </div>
        )}
        {t.potOnly && !t.me && !t.canRegister ? (
          <p className="muted">{tr('errors.potAlmiranteOnly')}</p>
        ) : full ? (
          <p className="muted">{tr('tour.full')}</p>
        ) : t.me ? (
          <>
            <div className="field">
              <span className="field-label" id="tour-deck">
                {tr('tour.deckLabel', { format: modeLabel(t) })}
              </span>
              {deckField}
              {none && <p className="muted small">{tr(noneKey, { format: modeLabel(t) })}</p>}
              {build && (
                <button type="button" className="btn small tour-build-link" onClick={() => build()}>
                  <Icon name="plus" size={14} /> {tr('tour.buildNewDeck')}
                </button>
              )}
            </div>
            <div className="btn-row">
              <button className="btn primary" disabled={busy || !deckId || t.me.deckId === deckId} onClick={register}>
                {tr('tour.changeDeck')}
              </button>
              <button className="btn" disabled={busy} onClick={() => run(() => api.tournaments.leave(t.id), tr('tour.confirmLeave'))}>
                {tr('tour.cancelRegistration')}
              </button>
            </div>
          </>
        ) : (
          // Primeira inscrição: passo a passo (deck, confirmar, check-in), sem nada travado.
          <ol className="tour-steps">
            <li className={['tour-step', chosen ? 'done' : 'current'].join(' ')}>
              <span className="tour-step-n" aria-hidden="true">
                {chosen ? <Icon name="check" size={14} /> : '1'}
              </span>
              <div className="tour-step-body">
                <span className="tour-step-title" id="tour-deck">
                  {tr('tour.step.deck', { format: modeLabel(t) })}
                </span>
                {none ? (
                  <>
                    <p className="small">{tr(noneKey, { format: modeLabel(t) })}</p>
                    {build && (
                      <div className="btn-row">
                        <button type="button" className="btn primary" onClick={() => build()}>
                          <Icon name="deck" size={16} /> {tr('tour.buildDeck')}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {deckField}
                    {build && (
                      <button type="button" className="btn small tour-build-link" onClick={() => build()}>
                        <Icon name="plus" size={14} /> {tr('tour.buildNewDeck')}
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
            <li className={['tour-step', chosen ? 'current' : 'todo'].join(' ')}>
              <span className="tour-step-n" aria-hidden="true">
                2
              </span>
              <div className="tour-step-body">
                <span className="tour-step-title">{tr(late ? 'tour.step.confirmLate' : 'tour.step.confirm')}</span>
                {pending && chosen && <p className="small tour-step-ready">{tr('tour.pendingReady', { deck: chosen.name })}</p>}
                <div className="btn-row">
                  <button className="btn primary" disabled={busy || !decks} onClick={register}>
                    {tr(late ? 'tour.lateRegister' : 'tour.register')}
                  </button>
                </div>
                {!chosen && decks && <p className="muted small">{tr(none ? 'tour.step.confirmNeedsBuild' : 'tour.step.confirmNeedsDeck')}</p>}
              </div>
            </li>
            {t.checkIn && !late && (
              <li className="tour-step todo">
                <span className="tour-step-n" aria-hidden="true">
                  3
                </span>
                <div className="tour-step-body">
                  <span className="tour-step-title">{tr('tour.step.checkIn')}</span>
                  <p className="muted small">{tr('tour.step.checkInHint', { before: minutes(tr, t.checkInMs), date: dateTime(t.startsAt, locale) })}</p>
                </div>
              </li>
            )}
          </ol>
        )}
      </section>
    );
  }

  if (!t.me) return null;
  if (t.status === 'finished') {
    const s = t.standings.find((x) => x.userId === user.id);
    return s ? (
      <section className="menu-card tour-me">
        <p>
          {rich(tr(t.structure === 'swiss' ? 'tour.finishedPlaceSwiss' : 'tour.finishedPlace', { wins: s.wins, losses: s.losses }), {
            rank: <b>{tr('tour.ordinal', { n: s.rank })}</b>,
          })}
        </p>
      </section>
    ) : null;
  }
  if (t.me.dropped) {
    return (
      <section className="menu-card tour-me">
        <p className="muted">{tr('tour.youDropped')}</p>
      </section>
    );
  }
  const round = t.rounds[t.round - 1];
  const m = round?.matches.find((x) => x.id === t.me!.matchId);
  const opp = m && (m.p1.userId === user.id ? m.p2 : m.p1);
  const mine = m && (m.p1.userId === user.id ? 0 : 1);
  /** Sala do Tempo: a campanha do oponente virtual no evento. */
  const oppRecord = opp?.virtual ? t.standings.find((s) => s.userId === opp.userId) : undefined;
  return (
    <section className="menu-card tour-me">
      <h2>
        {dots(
          tr('tour.myMatch', { round: round ? roundLabel(tr, round) : tr('tour.roundN', { n: t.round }) }),
          m && m.bestOf > 1 && bestOfLabel(tr, m.bestOf),
        )}
      </h2>
      {!m ? (
        <p className="muted">{tr('tour.notInRound')}</p>
      ) : !opp ? (
        m.result === 'loss' ? (
          <p>{tr('tour.lateLossRound')}</p>
        ) : (
          <p>{rich(tr('tour.byeRound'), { bye: <b>{tr('tour.bye')}</b> })}</p>
        )
      ) : (
        <>
          <p>
            {opp.virtual
              ? rich(tr('chamber.tableVsVirtual', { table: m.table, leader: opp.leaderName ?? opp.leader ?? '?' }), { opp: <b>{virtualName(tr, opp)}</b> })
              : rich(tr('tour.tableVs', { table: m.table }), { opp: <b>{opp.name}</b> })}
            {oppRecord && <span className="muted small"> · {tr('chamber.opponentRecord', { wins: oppRecord.wins, losses: oppRecord.losses })}</span>}
            {m.bestOf > 1 && (
              <>
                {' · '}
                {rich(tr('tour.score'), {
                  score: (
                    <b>
                      {m.wins[mine!]}–{m.wins[1 - mine!]}
                    </b>
                  ),
                })}
              </>
            )}
          </p>
          {m.result ? (
            <p className="tour-my-result">
              {[
                m.result === 'none'
                  ? tr(m.reportedBy === 'noshow' ? 'tour.resultDoubleNoShow' : 'tour.resultDoubleLoss')
                  : m.winner === user.id
                    ? tr(m.reportedBy === 'noshow' ? 'tour.resultWinNoShow' : 'tour.resultWin')
                    : tr('tour.resultLoss'),
                tr('tour.waitNextRound'),
              ].join(' ')}
            </p>
          ) : !t.roundStartedAt ? (
            <>
              <p className="muted small">{tr('tour.waitingBegin')}</p>
              <button
                className={['btn', t.me.ready ? '' : 'primary'].join(' ')}
                disabled={busy}
                onClick={() => run(() => api.tournaments.ready(t.id, m.id, !t.me!.ready))}
              >
                {t.me.ready ? tr('tour.readyOn') : tr('tour.readyBtn')}
              </button>
              <p className="muted small">
                {m.ready?.[1 - mine!] ? tr('tour.oppReady', { name: virtualName(tr, opp) }) : tr('tour.oppNotReady', { name: virtualName(tr, opp) })}
              </p>
            </>
          ) : (
            <>
              {t.deadline && (!m.present[mine!] || !m.present[1 - mine!]) && <Deadline deadline={t.deadline} mine={m.present[mine!]} />}
              <button
                className="btn primary"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    onPlay(await api.tournaments.play(t.id, m.id));
                  })
                }
              >
                {m.room === 'playing' ? tr('tour.backToGame') : m.bestOf > 1 ? tr('tour.playGameN', { n: m.game }) : opp.virtual ? tr('chamber.playBot') : tr('tour.playMatch')}
              </button>
              <p className="muted small">
                {opp.virtual
                  ? [tr('chamber.botHint'), m.bestOf > 1 ? tr('tour.seriesHint', { n: winsNeeded(m.bestOf) }) : null].filter(Boolean).join(' ')
                  : m.room === 'waiting'
                    ? tr('tour.someoneWaiting')
                    : [tr('tour.enterHint'), m.bestOf > 1 ? tr('tour.seriesHint', { n: winsNeeded(m.bestOf) }) : null].filter(Boolean).join(' ')}
              </p>
            </>
          )}
        </>
      )}
      {t.me.warnings.count > 0 && <MyWarnings w={t.me.warnings} />}
      <div className="btn-row">
        <button className="btn small" disabled={busy} onClick={() => run(() => api.tournaments.leave(t.id), tr('tour.confirmDropSelf'))}>
          {tr('tour.dropSelf')}
        </button>
      </div>
    </section>
  );
}

const REPORTED: Record<NonNullable<TournamentMatchInfo['reportedBy']>, MessageKey> = {
  game: 'tour.reported.game',
  bye: 'tour.reported.bye',
  drop: 'tour.reported.drop',
  noshow: 'tour.reported.noshow',
  late: 'tour.reported.late',
  sim: 'tour.reported.sim',
  organizer: 'tour.reported.organizer',
};

/** Confirmação na própria linha (com uma opção marcável), no lugar do `confirm()` do navegador. */
function InlineConfirm({
  text,
  option,
  busy,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  text: string;
  option?: { label: string; checked: boolean; onChange: (v: boolean) => void };
  busy: boolean;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const tr = useT();
  return (
    <div className="tour-confirm" role="group">
      <p className="small">{text}</p>
      {option && (
        <label className="check">
          <input type="checkbox" checked={option.checked} onChange={(e) => option.onChange(e.target.checked)} />
          {option.label}
        </label>
      )}
      <div className="btn-row">
        <button className="btn small primary" disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button className="btn small" disabled={busy} onClick={onCancel}>
          {tr('common.cancel')}
        </button>
      </div>
    </div>
  );
}

/** Inscrição atrasada (suíço, durante a rodada 1): liberar para todos, para um jogador pelo apelido, ou fechar. */
function LateEntry({
  t,
  busy,
  run,
}: {
  t: TournamentDetail;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
}) {
  const tr = useT();
  const [player, setPlayer] = useState('');
  const status = !t.lateEntry ? tr('tour.lateClosed') : t.lateEntry.all ? tr('tour.lateOpenAll') : tr('tour.lateOpenFor', { name: t.lateEntry.name ?? '?' });
  return (
    <div className="tour-late">
      <h3>{tr('tour.lateTitle')}</h3>
      <p className="small">
        <b>{status}</b> · <span className="muted">{tr('tour.lateHint')}</span>
      </p>
      <div className="btn-row">
        {!t.lateEntry?.all && (
          <button className="btn small" disabled={busy} onClick={() => run(() => api.tournaments.lateEntry(t.id, true))}>
            {tr('tour.lateOpenAllBtn')}
          </button>
        )}
        {t.lateEntry && (
          <button className="btn small" disabled={busy} onClick={() => run(() => api.tournaments.lateEntry(t.id, false))}>
            {tr('tour.lateCloseBtn')}
          </button>
        )}
      </div>
      <form
        className="btn-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (player.trim()) void run(() => api.tournaments.lateEntry(t.id, true, player.trim())).then(() => setPlayer(''));
        }}
      >
        <input
          className="admin-search"
          value={player}
          maxLength={40}
          placeholder={tr('tour.latePlayerPlaceholder')}
          aria-label={tr('tour.latePlayerPlaceholder')}
          onChange={(e) => setPlayer(e.target.value)}
        />
        <button className="btn small" type="submit" disabled={busy || !player.trim()}>
          {tr('tour.lateOpenForBtn')}
        </button>
      </form>
    </div>
  );
}

/** Prazo para entrar na sala (contagem regressiva). */
function Deadline({ deadline, mine }: { deadline: string; mine: boolean }) {
  const tr = useT();
  const locale = useLocale();
  const now = useNow(1000);
  return (
    <p className="tour-deadline">
      {rich(tr(mine ? 'tour.deadlineOpp' : 'tour.deadlineMe', { left: remaining(tr, deadline, now) }), { time: <b>{time(deadline, locale)}</b> })}
    </p>
  );
}

/** Placares finais possíveis de uma melhor de N, do ponto de vista de p1 e depois de p2. */
function finalScores(bestOf: number): Array<[number, number]> {
  const need = winsNeeded(bestOf);
  const p1 = Array.from({ length: need }, (_, k): [number, number] => [need, k]);
  const p2 = Array.from({ length: need }, (_, k): [number, number] => [need - 1 - k, need]);
  return [...p1, ...p2];
}

function MatchRow({
  m,
  editable,
  current,
  deadline,
  busy,
  canDrop,
  judge,
  started,
  onScore,
  onDouble,
  onWatch,
  onReplay,
  onPlays,
  replaysSealed,
}: {
  m: TournamentMatchInfo;
  /** O organizador pode lançar ou corrigir o placar. */
  editable: boolean;
  /** Quem vê jogou esta partida, mas o torneio ainda corre: os replays (com as listas) só abrem no fim. */
  replaysSealed: boolean;
  /** Rodada atual (só nela o placar pode ser apagado). */
  current: boolean;
  /** Quem vê é Judge: assiste vendo as mãos e o chamado aberto. */
  judge: boolean;
  /** A rodada já foi iniciada (antes disso, as mesas mostram quem está pronto). */
  started: boolean;
  /** Prazo para entrar na sala (tolerância correndo): mostra quem ainda falta. */
  deadline: string | null;
  busy: boolean;
  /** Torneio em andamento: a derrota dupla pode também tirar os dois. */
  canDrop: boolean;
  onScore: (wins: [number, number]) => void;
  /** Derrota dupla (`dropBoth`: os dois saem do torneio). */
  onDouble: (dropBoth: boolean) => void;
  /** `asJudge`: entra com o papel de Judge; senão assiste como espectador. */
  onWatch: (asJudge: boolean) => void;
  /** Abre o replay gravado de um jogo da série. */
  onReplay: (statsMatchId: number) => void;
  /** Judge e organizador: as jogadas do jogo gravado, com o que cada jogador escolheu. */
  onPlays?: (statsMatchId: number) => void;
}) {
  const tr = useT();
  const locale = useLocale();
  const name = (p: TournamentMatchInfo['p1'] | null, won: boolean) =>
    p ? (
      <span className="tour-side">
        <span className={['tour-player', won ? 'won' : m.result ? 'lost' : ''].join(' ')}>
          <CrewName crew={p.crew}>{virtualName(tr, p)}</CrewName>
        </span>
        {p.virtual && <span className="tour-badge chamber-virtual">{tr('chamber.virtualTag')}</span>}
        {p.leaderName && <span className="muted small chamber-leader-tag">{p.leaderName}</span>}
      </span>
    ) : null;
  const [askDouble, setAskDouble] = useState(false);
  const [dropBoth, setDropBoth] = useState(false);
  /** Placar escolhido à espera da confirmação (um clique errado não lança resultado); [0, 0] = apagar. */
  const [askScore, setAskScore] = useState<[number, number] | null>(null);
  const played = m.wins[0] + m.wins[1] > 0;
  const missing = deadline && !m.result && m.p2 ? [m.p1, m.p2].filter((_, i) => !m.present[i]).map((p) => p.name) : [];
  return (
    <div className="tour-match">
      <span className="tour-table muted small">
        {tr('tour.tableN', { n: m.table })}
        {m.third && <b className="tour-third-tag"> · {tr('tour.thirdPlace')}</b>}
      </span>
      <div className="tour-vs">
        {name(m.p1, m.winner === m.p1.userId)}
        {m.p2 ? (
          <>
            <span className={m.bestOf > 1 && (played || m.result) ? 'tour-score' : 'muted small'}>
              {m.bestOf > 1 && (played || m.result) ? `${m.wins[0]}–${m.wins[1]}` : tr('tour.vs')}
            </span>
            {name(m.p2, m.winner === m.p2.userId)}
          </>
        ) : (
          <span className="muted small">{tr(m.result === 'loss' ? 'tour.lateLoss' : 'tour.bye')}</span>
        )}
      </div>
      <div className="tour-match-side">
        {m.result === 'none' && <span className="muted small">{tr(m.reportedBy === 'noshow' ? 'tour.doubleNoShow' : 'tour.doubleLoss')}</span>}
        {m.result && m.result !== 'none' && m.reportedBy && m.reportedBy !== 'bye' && m.reportedBy !== 'late' && <span className="muted small">{tr(REPORTED[m.reportedBy])}</span>}
        {!m.result && m.call && <span className="tour-call-tag">{judge ? tr('tour.callOpenBy', { name: m.call.byName }) : tr('tour.callOpen')}</span>}
        {!m.result && m.room === 'playing' && (
          <button className={['btn', 'small', m.call && !judge ? 'danger' : ''].join(' ')} onClick={() => onWatch(false)}>
            {m.bestOf > 1 ? tr('tour.watchGameN', { n: m.game }) : tr('tour.watch')}
          </button>
        )}
        {judge && !m.result && m.room === 'playing' && (
          <button className={['btn', 'small', m.call ? 'danger' : ''].join(' ')} onClick={() => onWatch(true)}>
            {tr('tour.watchAsJudge')}
          </button>
        )}
        {!m.result && m.room !== 'playing' && !started && current && m.p2 && (
          <span className="muted small">{tr('tour.readyCount', { n: (m.ready ?? []).filter(Boolean).length })}</span>
        )}
        {!m.result && m.room !== 'playing' && (started || !current) && (
          <span className="muted small">
            {missing.length
              ? tr('tour.missing', { names: missing.length > 1 ? tr('tour.andNames', { a: missing[0], b: missing[1] }) : missing[0] })
              : m.room === 'waiting'
                ? tr('tour.inRoom')
                : m.bestOf > 1 && played
                  ? tr('tour.gamePending', { n: m.game })
                  : tr('tour.pending')}
          </span>
        )}
      </div>
      {editable && m.p2 && (
        <div className="seg small tour-result">
          {finalScores(m.bestOf).map(([a, b]) => {
            const winner = a > b ? m.p1.name : m.p2!.name;
            const on = m.wins[0] === a && m.wins[1] === b;
            return (
              <button
                key={`${a}-${b}`}
                className={on ? 'on' : ''}
                disabled={busy || on}
                onClick={() => {
                  setAskDouble(false);
                  setAskScore([a, b]);
                }}
              >
                {m.bestOf === 1
                  ? tr('tour.scoreWon', { name: winner })
                  : tr('tour.scoreSeries', { name: winner, a: Math.max(a, b), b: Math.min(a, b) })}
              </button>
            );
          })}
          <button
            className={m.result === 'none' ? 'on' : ''}
            disabled={busy || m.result === 'none'}
            title={tr('tour.doubleLossTitle')}
            onClick={() => {
              setDropBoth(false);
              setAskScore(null);
              setAskDouble(true);
            }}
          >
            {tr('tour.doubleLoss')}
          </button>
          {current && (played || m.result) && (
            <button
              disabled={busy}
              title={tr('tour.clearScore')}
              onClick={() => {
                setAskDouble(false);
                setAskScore([0, 0]);
              }}
            >
              ✕
            </button>
          )}
        </div>
      )}
      {editable && m.p2 && askScore && (
        <InlineConfirm
          text={
            askScore[0] === askScore[1]
              ? tr('ops.scoreClearConfirm')
              : m.bestOf === 1
                ? tr('ops.scoreConfirm', { name: askScore[0] > askScore[1] ? m.p1.name : m.p2.name })
                : tr('ops.scoreConfirmSeries', {
                    name: askScore[0] > askScore[1] ? m.p1.name : m.p2.name,
                    a: Math.max(askScore[0], askScore[1]),
                    b: Math.min(askScore[0], askScore[1]),
                  })
          }
          busy={busy}
          confirmLabel={askScore[0] === askScore[1] ? tr('ops.scoreClear') : tr('ops.confirmResult')}
          onConfirm={() => {
            const wins = askScore;
            setAskScore(null);
            onScore(wins);
          }}
          onCancel={() => setAskScore(null)}
        />
      )}
      {editable && m.p2 && askDouble && (
        <InlineConfirm
          text={tr('tour.confirmDoubleLoss', { a: m.p1.name, b: m.p2.name })}
          option={canDrop ? { label: tr('tour.doubleLossDropBoth'), checked: dropBoth, onChange: setDropBoth } : undefined}
          busy={busy}
          confirmLabel={tr('tour.doubleLoss')}
          onConfirm={() => {
            setAskDouble(false);
            onDouble(dropBoth);
          }}
          onCancel={() => setAskDouble(false)}
        />
      )}
      {m.games.length > 0 && (
        <details className="tour-games">
          <summary className="small">{tr('tour.recordedGames', { n: m.games.length })}</summary>
          <ul className="small">
            {m.games.map((g, i) => (
              <li key={i}>
                {rich(tr('tour.gameLine', { n: g.game, time: time(g.playedAt, locale) }), {
                  result: g.winner ? rich(tr('tour.gameWonBy'), { name: <b>{g.winner.name}</b> }) : tr('tour.gameNoWinner'),
                })}
                {!g.counted && <span className="muted"> · {tr('tour.notCounted')}</span>}
                {g.statsMatchId !== null && (
                  <button className="btn small" disabled={busy} onClick={() => onReplay(g.statsMatchId!)}>
                    {tr('tour.watchReplay')}
                  </button>
                )}
                {g.statsMatchId !== null && onPlays && (
                  <button className="btn small" disabled={busy} onClick={() => onPlays(g.statsMatchId!)}>
                    {tr('tour.gamePlays')}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {replaysSealed && <p className="muted small">{tr('tour.replaysAtEnd')}</p>}
        </details>
      )}
    </div>
  );
}

function Standings({ t }: { t: TournamentDetail }) {
  const tr = useT();
  const champion = t.status === 'finished' ? t.standings[0]?.userId : null;
  return (
    <section className="menu-card tour-standings">
      <table className="cov-table">
        <thead>
          <tr>
            <th>#</th>
            <th>{tr('tour.colPlayer')}</th>
            {t.chamber && <th>{tr('chamber.colLeader')}</th>}
            <th>{tr('tour.colPoints')}</th>
            <th>{tr('tour.colRecord')}</th>
            <th title={tr('tour.omwTitle')}>{tr('tour.colOmw')}</th>
            <th title={tr('tour.oomwTitle')}>{tr('tour.colOomw')}</th>
          </tr>
        </thead>
        <tbody>
          {t.standings.map((s) => (
            <tr key={s.userId} className={[s.dropped ? 'muted' : '', s.virtual ? 'chamber-virtual-row' : t.chamber ? 'chamber-human-row' : ''].join(' ')}>
              <td>{s.rank}</td>
              <td>
                <CrewName crew={s.crew}>{virtualName(tr, s)}</CrewName>
                {s.virtual && <span className="tour-badge chamber-virtual">{tr('chamber.virtualTag')}</span>}
                {s.userId === champion && <span className="tour-badge gold">{tr('tour.badgeChampion')}</span>}
                {s.dropped && <span className="tour-badge">{tr('tour.badgeDropped')}</span>}
                {t.topCut && s.inElim && s.userId !== champion && <span className="tour-badge">{tr('tour.badgeTopCut', { n: t.topCut })}</span>}
                {s.inElim && !s.alive && !s.dropped && t.status === 'running' && <span className="tour-badge">{tr('tour.badgeEliminated')}</span>}
              </td>
              {t.chamber && <td className="small">{s.leaderName ?? s.leader ?? '?'}</td>}
              <td>{s.points}</td>
              <td>
                {s.wins}-{s.losses}
              </td>
              <td>{pct(s.omw)}</td>
              <td>{pct(s.oomw)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {t.chamber && (t.standingsTotal ?? 0) > t.standings.length && <p className="muted small">{tr('chamber.standingsNote', { total: t.standingsTotal })}</p>}
      {t.structure === 'swiss' && (

        <p className="muted small">{[tr('tour.swissTiebreak'), t.topCut ? tr('tour.topCutAbove', { n: t.topCut }) : null].filter(Boolean).join(' ')}</p>
      )}
    </section>
  );
}

function Players({
  t,
  busy,
  onDrop,
  onReinstate,
  onWarn,
  onRevoke,
  onKeep,
}: {
  t: TournamentDetail;
  busy: boolean;
  onDrop: (userId: string, name: string) => void;
  /** Desfaz a desistência (`restore`: a partida da rodada volta a ficar pendente). */
  onReinstate: (userId: string, restore: boolean) => void;
  /** Warning do Judge ou do organizador (com o motivo). */
  onWarn: (userId: string, reason: string) => void;
  /** O organizador anula um warning. */
  onRevoke: (warningId: number) => void;
  /** O organizador mantém quem atingiu o limite de warnings. */
  onKeep: (userId: string) => void;
}) {
  const tr = useT();
  const { user } = useAuth();
  const [reinstating, setReinstating] = useState<string | null>(null);
  const [restore, setRestore] = useState(false);
  const [warning, setWarning] = useState<{ userId: string; reason: string } | null>(null);
  if (!t.players.length) {
    return (
      <section className="menu-card">
        <p className="muted">{tr('tour.noPlayers')}</p>
      </section>
    );
  }
  return (
    <section className="menu-card">
      <div className="tour-players">
        {t.players.map((p) => (
          <div key={p.userId} className={['tour-entry', p.dropped ? 'dropped' : ''].join(' ')}>
            <div className="tour-entry-head">
              <LeaderArt name={p.leader ? (p.leaderName ?? p.leader) : undefined} image={p.leaderImage} colors={p.colors} size="small" />
              <span className="watch-name">
                <b>
                  <CrewName crew={p.crew}>{p.name}</CrewName>
                  {p.supporter && (
                    <span className="supporter-tag" title={tr('support.tagTitleTier', { tier: TIER_LABEL[p.supporter] })}>
                      ❤ {TIER_LABEL[p.supporter]}
                    </span>
                  )}
                  {p.ticketRevoked && !p.dropped && (
                    <span className="tour-badge tix-revoked" title={tr('tix.revokedTitle')}>
                      {tr('tix.revokedBadge')}
                    </span>
                  )}
                </b>
                <span className="muted small">
                  {dots(
                    p.leader ? (p.leaderName ?? p.leader) : tr('tour.deckHidden'),
                    p.dropped && tr('tour.leftTournament'),
                    t.checkIn && t.status === 'registration' && p.checkedIn && tr('tour.checkedInTag'),
                  )}
                </span>
                {(p.warnings.count > 0 || p.warnings.pending) && <WarningDots w={p.warnings} />}
              </span>
              {t.isJudge && t.status === 'running' && !p.dropped && p.userId !== user?.id && (
                <button
                  className={['btn', 'small', warning?.userId === p.userId ? 'on' : ''].join(' ')}
                  disabled={busy}
                  onClick={() => setWarning(warning?.userId === p.userId ? null : { userId: p.userId, reason: '' })}
                >
                  {tr('tour.warnBtn')}
                </button>
              )}
              {t.canManage && t.status !== 'finished' && !p.dropped && (
                <button className="btn small" disabled={busy} onClick={() => onDrop(p.userId, p.name)}>
                  {tr(t.status === 'registration' ? 'tour.remove' : 'tour.drop')}
                </button>
              )}
              {t.canManage && p.dropped && p.reinstate && (
                <button
                  className="btn small"
                  disabled={busy}
                  onClick={() => {
                    setRestore(p.reinstate !== 'no');
                    setReinstating(p.userId);
                  }}
                >
                  {tr('tour.reinstate')}
                </button>
              )}
            </div>
            {reinstating === p.userId && p.reinstate && (
              <InlineConfirm
                text={[tr('tour.confirmReinstate', { name: p.name }), p.reinstate === 'required' ? tr('tour.reinstateRestoreRequired') : null]
                  .filter(Boolean)
                  .join(' ')}
                option={p.reinstate === 'optional' ? { label: tr('tour.reinstateRestore'), checked: restore, onChange: setRestore } : undefined}
                busy={busy}
                confirmLabel={tr('tour.reinstate')}
                onConfirm={() => {
                  setReinstating(null);
                  onReinstate(p.userId, p.reinstate === 'required' || (p.reinstate === 'optional' && restore));
                }}
                onCancel={() => setReinstating(null)}
              />
            )}
            {warning?.userId === p.userId && (
              <form
                className="tour-warn-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (warning.reason.trim().length < 3) return;
                  onWarn(p.userId, warning.reason.trim());
                  setWarning(null);
                }}
              >
                <input
                  className="admin-search"
                  maxLength={300}
                  autoFocus
                  placeholder={tr('tour.warnReasonPlaceholder')}
                  value={warning.reason}
                  onChange={(e) => setWarning({ ...warning, reason: e.target.value })}
                />
                <button className="btn small danger" type="submit" disabled={busy || warning.reason.trim().length < 3}>
                  {tr('tour.warnConfirm', { name: p.name })}
                </button>
                <button className="btn small" type="button" onClick={() => setWarning(null)}>
                  {tr('common.cancel')}
                </button>
              </form>
            )}
            {p.warnings.pending && t.canManage && !p.dropped && (
              <div className="tour-confirm tour-warn-pending" role="group">
                <p className="small">{tr('tour.warnLimitReached', { name: p.name, n: p.warnings.count, max: p.warnings.max })}</p>
                <div className="btn-row">
                  <button className="btn small danger" disabled={busy} onClick={() => onDrop(p.userId, p.name)}>
                    {tr('tour.eliminate')}
                  </button>
                  <button className="btn small primary" disabled={busy} onClick={() => onKeep(p.userId)}>
                    {tr('tour.keepPlayer')}
                  </button>
                </div>
              </div>
            )}
            {p.warnings.list && p.warnings.list.length > 0 && (
              <details className="tour-warn-list">
                <summary className="small">{tr('tour.warnHistory', { n: p.warnings.count })}</summary>
                <ul className="small">
                  {p.warnings.list.map((w) => (
                    <li key={w.id} className={w.revoked ? 'muted' : ''}>
                      {tr('tour.warnLine', { reason: w.reason, by: w.byName, round: w.round })}
                      {w.revoked && <span className="tour-badge">{tr('tour.warnRevoked')}</span>}
                      {!w.revoked && t.canManage && t.status !== 'finished' && (
                        <button className="btn small" disabled={busy} onClick={() => onRevoke(w.id)}>
                          {tr('tour.warnRevoke')}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {p.deck && (
              <details className="tour-deck">
                <summary className="small">{tr('tour.deckList', { name: p.deck.name })}</summary>
                <ul className="small">
                  {p.deck.cards.map((c) => (
                    <li key={c.id}>
                      {tr('tour.deckCardLine', { n: c.count, name: c.name ?? c.id })} <span className="muted">{c.id}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ))}
      </div>
      {t.status === 'registration' && !t.canManage && <p className="muted small">{tr('tour.decksRevealHint')}</p>}
      {t.status === 'running' && !t.canManage && <p className="muted small">{tr('tour.decksPublicHint')}</p>}
    </section>
  );
}

// ------------------------------------------------------------------ Judge, warnings e ocorrências

/** Bolinhas de warning (●●○ = 2 de 3); sem limite, só a contagem. */
export function WarningDots({ w }: { w: Pick<TournamentWarnings, 'count' | 'max' | 'pending' | 'limitReached'> }) {
  const tr = useT();
  const title = w.max !== null ? tr('tour.warnOfMax', { n: w.count, max: w.max }) : tr('tour.warnCount', { n: w.count });
  return (
    <span className={['warn-dots', w.limitReached ? 'limit' : '', w.pending ? 'pending' : ''].join(' ')} title={title} aria-label={title}>
      {w.max !== null
        ? Array.from({ length: Math.max(w.max, w.count) }, (_, i) => (
            <span key={i} className={['warn-dot', i < w.count ? 'on' : ''].join(' ')} />
          ))
        : Array.from({ length: w.count }, (_, i) => <span key={i} className="warn-dot on" />)}
      {w.pending && <span className="warn-pending-tag">{tr('tour.warnPendingTag')}</span>}
    </span>
  );
}

/** Os warnings de quem está vendo (na área "Sua partida"). */
function MyWarnings({ w }: { w: TournamentWarnings }) {
  const tr = useT();
  return (
    <div className="tour-my-warnings">
      <p className="small">
        <b>{w.max !== null ? tr('tour.myWarnings', { n: w.count, max: w.max }) : tr('tour.myWarningsNoMax', { n: w.count })}</b> <WarningDots w={w} />
      </p>
      {w.list && (
        <ul className="small">
          {w.list
            .filter((x) => !x.revoked)
            .map((x) => (
              <li key={x.id}>{tr('tour.warnLine', { reason: x.reason, by: x.byName, round: x.round })}</li>
            ))}
        </ul>
      )}
      {w.limitReached && <p className="small tour-warn-limit">{tr('tour.myWarnLimit')}</p>}
    </div>
  );
}

/** Para o organizador: quem atingiu o limite de warnings e espera a decisão (a próxima rodada fica travada). */
function WarningsPending({
  t,
  busy,
  run,
}: {
  t: TournamentDetail;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
}) {
  const tr = useT();
  return (
    <div className="error tour-warn-block">
      <p className="small">{tr('tour.warningsPendingIntro')}</p>
      {t.warningsPending.map((p) => {
        const w = t.players.find((x) => x.userId === p.userId)?.warnings;
        return (
          <div key={p.userId} className="btn-row tour-warn-pending-row">
            <b>{p.name}</b>
            {w && <WarningDots w={w} />}
            <button className="btn small danger" disabled={busy} onClick={() => run(() => api.tournaments.drop(t.id, p.userId), tr('tour.confirmDrop', { name: p.name }))}>
              {tr('tour.eliminate')}
            </button>
            <button className="btn small primary" disabled={busy} onClick={() => run(() => api.tournaments.keepPlayer(t.id, p.userId))}>
              {tr('tour.keepPlayer')}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** Judges do torneio (organizador): adicionar pelo apelido e remover. */
/**
 * Torneio privado, para quem gerencia: o link de convite (copiar e trocar por um novo) e quem já o aceitou,
 * com a opção de tirar cada pessoa do torneio.
 */
function InvitePanel({
  t,
  invite,
  busy,
  run,
}: {
  t: TournamentDetail;
  invite: NonNullable<TournamentDetail['invite']>;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
}) {
  const tr = useT();
  const [copied, setCopied] = useState(false);
  const link = tournamentLink(t.id, invite.code);
  // Link novo: o aviso de "copiado" era do antigo.
  useEffect(() => setCopied(false), [invite.code]);
  const copy = () =>
    navigator.clipboard?.writeText(link).then(
      () => setCopied(true),
      () => undefined,
    );
  return (
    <div className="tour-late tour-invite">
      <h3>{tr('tour.inviteTitle')}</h3>
      <p className="small muted">{tr('tour.inviteHint')}</p>
      <div className="btn-row tour-invite-link">
        <input className="admin-search" readOnly value={link} aria-label={tr('tour.inviteLinkLabel')} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn small primary" onClick={copy}>
          {copied ? tr('tour.inviteLinkCopied') : tr('tour.inviteLinkCopy')}
        </button>
        <button type="button" className="btn small" disabled={busy} onClick={() => run(() => api.tournaments.regenerateInvite(t.id), tr('tour.inviteRegenerateConfirm'))}>
          {tr('tour.inviteRegenerate')}
        </button>
      </div>
      <h4 className="tour-invite-guests">{tr('tour.inviteGuests', { n: invite.guests.length })}</h4>
      {invite.guests.length > 0 ? (
        <ul className="tour-judge-list">
          {invite.guests.map((g) => (
            <li key={g.userId}>
              <b>{g.name}</b>
              {g.registered && <span className="muted small">{tr('tour.inviteRegistered')}</span>}
              <button
                className="btn small"
                // Com o torneio em andamento, quem está jogando sai pela lista de inscritos ("Tirar").
                disabled={busy || (g.registered && t.status !== 'registration')}
                onClick={() => run(() => api.tournaments.removeInvite(t.id, g.userId), tr('tour.inviteRemoveConfirm', { name: g.name }))}
              >
                {tr('tour.inviteRemove')}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">{tr('tour.inviteNoGuests')}</p>
      )}
    </div>
  );
}

function Judges({
  t,
  busy,
  run,
}: {
  t: TournamentDetail;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
}) {
  const tr = useT();
  const [name, setName] = useState('');
  return (
    <div className="tour-late tour-judges">
      <h3>{tr('tour.judgesTitle')}</h3>
      <p className="small muted">{tr('tour.judgesHint')}</p>
      {t.judges.length > 0 ? (
        <ul className="tour-judge-list">
          {t.judges.map((j) => (
            <li key={j.userId}>
              <b>{j.name}</b>
              <button className="btn small" disabled={busy} onClick={() => run(() => api.tournaments.removeJudge(t.id, j.userId))}>
                {tr('tour.judgeRemove')}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small">
          <b>{tr('tour.judgeIsOrganizer')}</b>
        </p>
      )}
      <form
        className="btn-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void run(() => api.tournaments.addJudge(t.id, name.trim())).then(() => setName(''));
        }}
      >
        <input
          className="admin-search"
          value={name}
          maxLength={40}
          placeholder={tr('tour.judgePlaceholder')}
          aria-label={tr('tour.judgePlaceholder')}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn small" type="submit" disabled={busy || !name.trim()}>
          {tr('tour.judgeAdd')}
        </button>
      </form>
    </div>
  );
}

/**
 * Premiação: o que cada colocação ganha, com o link do produto e/ou a foto enviada. Todos
 * veem; o organizador cadastra, edita e remove os itens aqui mesmo (em qualquer fase).
 */
function Prizes({
  t,
  busy,
  run,
  onSaved,
}: {
  t: TournamentDetail;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
  onSaved: (t: TournamentDetail) => void;
}) {
  const tr = useT();
  /** Item em edição (`new` = cadastrando um novo). */
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  /** Foto aberta em tamanho grande (dentro do app: no app instalado, abrir a imagem numa aba prendia o jogador nela). */
  const [viewing, setViewing] = useState<TournamentPrize | null>(null);
  const prizes = t.prizes ?? [];
  if (!prizes.length && !t.canManage) return null;
  const max = t.maxPrizes ?? 10;
  const form = (initial?: TournamentPrize) => (
    <PrizeForm
      tournamentId={t.id}
      initial={initial}
      onCancel={() => setEditing(null)}
      onSaved={(next) => {
        onSaved(next);
        setEditing(null);
      }}
    />
  );
  return (
    <section className="menu-card tour-prizes">
      <div className="tour-prizes-head">
        <h3>
          <span className="tp-icon" aria-hidden="true">
            🏆
          </span>
          {tr('tour.prizesTitle')}
        </h3>
        {t.canManage && editing === null && prizes.length < max && (
          <button className="btn small" disabled={busy} onClick={() => setEditing('new')}>
            {tr('tour.prizeAdd')}
          </button>
        )}
      </div>
      {!prizes.length && editing === null && <p className="muted small">{tr('tour.prizesEmpty')}</p>}
      {prizes.length > 0 && (
        <ul className="tour-prize-list">
          {prizes.map((p) =>
            editing === p.id ? (
              <li key={p.id} className="tour-prize-editing">
                {form(p)}
              </li>
            ) : (
              <li key={p.id} className="tour-prize-item">
                {p.imageUrl ? (
                  <button type="button" className="tour-prize-photo" onClick={() => setViewing(p)} aria-label={`${tr('tour.prizePhoto')}: ${p.title}`}>
                    <img src={p.imageUrl} alt="" loading="lazy" />
                  </button>
                ) : (
                  <span className="tour-prize-photo empty" aria-hidden="true">
                    🏆
                  </span>
                )}
                <div className="tour-prize-body">
                  {p.place && <span className="tour-badge gold">{p.place}</span>}
                  <strong>{p.title}</strong>
                  {p.url && (
                    <a className="text-link" href={p.url} target="_blank" rel="noopener noreferrer">
                      {tr('tour.prizeLink')} ↗
                    </a>
                  )}
                  {t.canManage && editing === null && (
                    <div className="btn-row">
                      <button className="btn small" disabled={busy} onClick={() => setEditing(p.id)}>
                        {tr('tour.prizeEdit')}
                      </button>
                      <button
                        className="btn small danger"
                        disabled={busy}
                        onClick={() => run(() => api.tournaments.removePrize(t.id, p.id), tr('tour.prizeConfirmRemove', { title: p.title }))}
                      >
                        {tr('tour.prizeRemove')}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ),
          )}
        </ul>
      )}
      {editing === 'new' && form()}
      {t.canManage && prizes.length >= max && <p className="muted small">{tr('tour.prizesLimit', { n: max })}</p>}
      {viewing?.imageUrl && <PrizePhotoView prize={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}

/** Foto do prêmio ampliada, com o botão de fechar (e Esc, ou um toque fora da foto). */
function PrizePhotoView({ prize, onClose }: { prize: TournamentPrize; onClose: () => void }) {
  const tr = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop sheet-backdrop page-sheet centered" onClick={onClose}>
      <div className="sheet tour-prize-view" role="dialog" aria-modal="true" aria-label={prize.title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>
            {prize.place && <span className="tour-badge gold">{prize.place}</span>}
            {prize.title}
          </h3>
          <button className="zoom-close static" onClick={onClose} aria-label={tr('common.close')} autoFocus>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          <img src={prize.imageUrl!} alt={prize.title} />
          {prize.url && (
            <a className="text-link" href={prize.url} target="_blank" rel="noopener noreferrer">
              {tr('tour.prizeLink')} ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/** Cadastro ou edição de um item da premiação (a foto é reduzida no navegador antes de enviar). */
function PrizeForm({
  tournamentId,
  initial,
  onCancel,
  onSaved,
}: {
  tournamentId: string;
  initial?: TournamentPrize;
  onCancel: () => void;
  onSaved: (t: TournamentDetail) => void;
}) {
  const tr = useT();
  const [place, setPlace] = useState(initial?.place ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  /** Foto nova em data URL; null = tirar a foto; undefined = manter a atual. */
  const [image, setImage] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = image === undefined ? (initial?.imageUrl ?? null) : image;
  const id = initial ? `prize-${initial.id}` : 'prize-new';

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setImage(await prizePhoto(file));
      setError(null);
    } catch {
      setError(tr('tour.prizePhotoUnreadable'));
    }
  };
  const save = async () => {
    const body: PrizeInput = { place: place.trim() || null, title: title.trim(), url: url.trim() || null };
    if (image !== undefined) body.image = image;
    setBusy(true);
    setError(null);
    try {
      onSaved(initial ? await api.tournaments.updatePrize(tournamentId, initial.id, body) : await api.tournaments.addPrize(tournamentId, body));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="tour-prize-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {error && <div className="error">{error}</div>}
      <div className="tour-form-row">
        <div className="field">
          <label htmlFor={`${id}-place`}>{tr('tour.prizePlace')}</label>
          <input
            id={`${id}-place`}
            className="admin-search"
            maxLength={40}
            placeholder={tr('tour.prizePlacePlaceholder')}
            value={place}
            onChange={(e) => setPlace(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-title`}>{tr('tour.prizeTitle')}</label>
          <input
            id={`${id}-title`}
            className="admin-search"
            maxLength={120}
            required
            placeholder={tr('tour.prizeTitlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-url`}>{tr('tour.prizeUrl')}</label>
        <input
          id={`${id}-url`}
          className="admin-search"
          type="url"
          maxLength={500}
          placeholder="https://"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </div>
      <div className="field">
        <label>{tr('tour.prizePhoto')}</label>
        <div className="tour-prize-photo-row">
          {preview && (
            <span className="tour-prize-photo">
              <img src={preview} alt="" />
            </span>
          )}
          <label className="btn small">
            {preview ? tr('tour.prizePhotoChange') : tr('tour.prizePhotoChoose')}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {preview && (
            <button type="button" className="btn small" onClick={() => setImage(null)}>
              {tr('tour.prizePhotoRemove')}
            </button>
          )}
        </div>
      </div>
      <div className="btn-row">
        <button type="submit" className="btn primary small" disabled={busy || !title.trim()}>
          {busy ? tr('common.saving') : tr('common.save')}
        </button>
        <button type="button" className="btn small" disabled={busy} onClick={onCancel}>
          {tr('common.cancel')}
        </button>
      </div>
    </form>
  );
}

/** Ocorrências (Judge e organizador): chamados de Judge com o relato e os warnings. */
function Incidents({
  t,
  busy,
  run,
}: {
  t: TournamentDetail;
  busy: boolean;
  run: (fn: () => Promise<TournamentDetail | void>, confirmText?: string) => Promise<void>;
}) {
  const tr = useT();
  const locale = useLocale();
  const [data, setData] = useState<TournamentIncidents | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stop = false;
    api.tournaments
      .incidents(t.id)
      .then((d) => !stop && setData(d))
      .catch((e) => !stop && setError(errorText(e)));
    return () => {
      stop = true;
    };
  }, [t.id, t.openCalls.length, t.players]);
  const where = (m: { round: number; table: number; names: Array<string | null> } | null) =>
    m ? tr('tour.incidentWhere', { round: m.round, table: m.table, a: m.names[0] ?? '?', b: m.names[1] ?? '?' }) : '';
  return (
    <section className="menu-card tour-incidents">
      {error && <div className="error">{error}</div>}
      {!data && !error && <p className="muted">{tr('common.loading')}</p>}
      {data && (
        <>
          <h3>{tr('tour.incidentCalls', { n: data.calls.length })}</h3>
          {data.calls.length === 0 && <p className="muted small">{tr('tour.incidentNoCalls')}</p>}
          <ul className="tour-incident-list">
            {data.calls.map((c) => (
              <li key={c.id} className={c.resolvedAt ? '' : 'open'}>
                <b>{where(c.match)}</b>
                <span className="small">
                  {dots(
                    tr('tour.incidentOpened', { name: c.openedByName, time: time(c.openedAt, locale) }),
                    c.resolvedAt ? tr('tour.incidentResolved', { name: c.resolvedByName ?? '?', time: time(c.resolvedAt, locale) }) : tr('tour.incidentStillOpen'),
                  )}
                </span>
                {(c.reason || c.details) && (
                  <span className="small">
                    {dots(c.reason && tr(`judge.reason.${c.reason}`), c.details && `“${c.details}”`, c.play !== null && tr('judge.callPlay', { n: c.play + 1, turn: c.playTurn ?? '?' }))}
                  </span>
                )}
                {c.outcome && (
                  <span className="small">
                    <b>{tr(`judge.outcome.${c.outcome}`)}</b>
                    {APP_OUTCOMES.includes(c.outcome) && ` · ${tr(c.reportId !== null ? 'tour.incidentFixFiled' : 'tour.incidentFixWaiting')}`}
                  </span>
                )}
                {c.note && <span className="small tour-incident-note">{c.note}</span>}
              </li>
            ))}
          </ul>
          <h3>{tr('tour.incidentWarnings', { n: data.warnings.length })}</h3>
          {data.warnings.length === 0 && <p className="muted small">{tr('tour.incidentNoWarnings')}</p>}
          <ul className="tour-incident-list">
            {data.warnings.map((w) => (
              <li key={w.id} className={w.revokedAt ? 'muted' : ''}>
                <b>{w.name}</b>
                <span className="small">
                  {dots(tr('tour.warnLine', { reason: w.reason, by: w.byName, round: w.round }), w.match && where(w.match), time(w.givenAt, locale))}
                </span>
                {w.revokedAt && <span className="tour-badge">{tr('tour.warnRevoked')}</span>}
                {!w.revokedAt && t.canManage && t.status !== 'finished' && (
                  <button className="btn small" disabled={busy} onClick={() => run(() => api.tournaments.revokeWarning(t.id, w.id))}>
                    {tr('tour.warnRevoke')}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <h3>{tr('tour.incidentInterventions', { n: data.interventions?.length ?? 0 })}</h3>
          {!data.interventions?.length && <p className="muted small">{tr('tour.incidentNoInterventions')}</p>}
          <ul className="tour-incident-list">
            {(data.interventions ?? []).map((i) => (
              <li key={i.id}>
                <b>{dots(where(i.match), tr('tour.interventionBy', { name: i.byName, role: tr(`tour.interventionRole.${i.role}`) }))}</b>
                <span className="small">
                  {dots(
                    tr(`tour.intervention.${i.kind}`, {
                      n: i.removedCount,
                      game: i.game,
                      name: (i.payload as { name?: string } | null)?.name ?? '?',
                      winner: (i.payload as { winner?: string } | null)?.winner ?? '?',
                    }),
                    time(i.at, locale),
                  )}
                </span>
                {i.note && <span className="small tour-incident-note">{i.note}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
