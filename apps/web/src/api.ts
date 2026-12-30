import { announceDeckChange } from './deckSync';
import { type MessageKey, type Params, t, type Translate, tryT } from './i18n';
import {
  type Action,
  barredSpoilers,
  type BotExplanation,
  type BotLevel,
  type BotPersonality,
  type CardData,
  type CardDef,
  type ChallengeSpec,
  type DeckDiff,
  type DeckList,
  type DeckGuess,
  type DeckProfile,
  type FormatId,
  formatLabel,
  type GameState,
  isCube,
  type LogEntry,
  type ManualOp,
  type Pending,
  type PlayerId,
  type PlayFormat,
  type PlayMode,
  type SpoilerRule,
  type TableRules,
  type LeaderNumbers,
} from '@gumgum/engine';

export type { FormatId, PlayFormat, PlayMode };

/** Detalhamento do deck (`GET /api/decks/:id/details`, plano Capitão): taxa de vitória por carta e contra cada Líder. */
export interface DeckDetails {
  deckId: string;
  games: number;
  wins: number;
  draws: number;
  /** Por carta: partidas com ela na lista, em que passou pela mão (`drawn`) e em que foi jogada (`played`). */
  cards: Array<{ id: string; games: number; wins: number; drawn: number; drawnWins: number; played: number; playedWins: number }>;
  /** Contra cada Líder, do mais enfrentado para o menos. */
  leaders: Array<{ leader: string; games: number; wins: number; draws: number; first: number; firstWins: number }>;
}

/** Uma versão do deck (`GET /api/decks/:id/versions`): a lista, o que mudou desde a anterior e os números dela. */
export interface DeckVersion {
  hash: string;
  number: number;
  leader: string;
  cards: Array<{ id: string; count: number }>;
  savedAt: string | null;
  firstPlayedAt: string | null;
  lastPlayedAt: string | null;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
  current: boolean;
  diff: DeckDiff;
}

export interface DeckSummary {
  id: string;
  name: string;
  kind: 'builtin' | 'user';
  /** Deck pronto do meta global (data/decks/meta): grupo "Decks do meta", jogado pelo Bot do Time (servidores antigos não mandam). */
  meta?: boolean;
  /** Deck pronto do All Blue (data/decks/allblue): só entra no sorteio do oponente nesse formato. */
  allBlue?: boolean;
  leader: string;
  leaderName: string | null;
  /** Imagem do Líder (null quando o servidor desliga as imagens). */
  leaderImage: string | null;
  colors: string[];
  size: number;
  valid: boolean;
  errors: string[];
  /** Por formato: o que impede o deck de ser usado nele (vazio = permitido), em português. */
  formats: Record<FormatId, string[]>;
  /** Os mesmos motivos, na mesma ordem, com a chave `rules.…` para traduzir (servidores antigos não mandam). */
  formatCodes?: Record<FormatId, Array<{ code: string; params: Params }>>;
  /** O que impede o deck de ser usado no Yonko (vazio = deck de 60, uma cópia de cada); servidores antigos não mandam. */
  yonko?: string[];
  /** Os mesmos motivos com a chave `rules.…` para traduzir. */
  yonkoCodes?: Array<{ code: string; params: Params }>;
  unscripted: number;
  /** Cartas de spoiler, ainda não lançadas (servidores antigos não mandam): o deck não vale na ranqueada. */
  spoilers?: string[];
  updatedAt: string;
  /** Hash da lista exata (o mesmo das partidas gravadas); servidores antigos não mandam. */
  deckHash?: string;
  /** Deck criado por você (na sua conta ou, sem login, neste navegador). Só o dono edita/apaga. */
  mine: boolean;
  /** A lista exata, só nos seus decks (`mine`); servidores antigos não mandam. */
  cards?: Array<{ id: string; count: number }>;
  /** Favorito seu (da conta ou, sem login, deste navegador); servidores antigos não mandam. */
  favorite?: boolean;
  /** Partidas jogadas com o deck por pessoas (não pelo robô); servidores antigos não mandam. */
  games?: number;
  /** Sua última partida com o deck (null = nunca jogou). */
  lastPlayedAt?: string | null;
}

/** Um lugar numa mesa do Yonko: a mesa, o código dela e o token do lugar (fica no navegador de quem senta). */
export interface YonkoSeatRef {
  id: string;
  code: string;
  token: string;
  status?: 'waiting' | 'playing' | 'finished';
}

/** Um lugar da sala de espera do Yonko como o servidor descreve (null = vazio). */
export interface YonkoSeatInfo {
  name: string;
  /** Bando de quem senta (a mini logo); servidores antigos não mandam. */
  crew?: CrewBadge | null;
  bot: boolean;
  ready: boolean;
  connected: boolean;
  leader: string;
  leaderName: string;
  colors: string[];
  deckName: string;
  /** Deck de teste (montado a partir de um deck de 50). */
  test: boolean;
  you: boolean;
}

/** O resumo de uma mesa do Yonko que chega pelo canal (`state.room`). */
export interface YonkoRoomInfo {
  id: string;
  code: string;
  status: 'waiting' | 'playing' | 'finished';
  host: number;
  /** O lugar da sala de quem recebe. */
  you: number | null;
  rules: TableRules;
  seats: Array<YonkoSeatInfo | null>;
  /** Por que ainda não dá para começar (só na espera). */
  problem: { code: string; text: string; params?: Params } | null;
  /** Na partida: o jogador do motor de quem recebe. */
  player: number | null;
  players: Array<{ seat: number; name: string; crew?: CrewBadge | null; bot: boolean; connected: boolean; leader: string; test: boolean }> | null;
  clock: { remaining: number[]; running: number | null; total: number; awaySince: number | null; abandonMs: number } | null;
}

/** Deck com a mesma lista que o construtor tentou salvar (resposta 409 `deckDuplicate`). */
export interface DeckDuplicate {
  id: string;
  name: string;
  kind: DeckSummary['kind'];
  mine: boolean;
}

/** Limpeza de decks (Admin/Dev): cópias idênticas, rascunhos abandonados e decks sem uso. */
export type DeckCleanupKind = 'dupes' | 'drafts' | 'idle';
export interface DeckCleanupRow {
  id: string;
  name: string;
  kind: DeckSummary['kind'];
  owner: 'account' | 'browser' | null;
  ownerName: string | null;
  size: number;
  games: number;
  lastPlayedAt: string | null;
  updatedAt: string;
  /** Fica (o original do grupo ou um deck pronto). */
  keep: boolean;
}
export interface DeckCleanup {
  kind: DeckCleanupKind;
  userDecks: number;
  counts: Record<DeckCleanupKind, number>;
  rules: { draftMaxCards: number; draftDays: number; idleDays: number };
  groups: Array<{ leader: string; leaderName: string | null; colors: string[]; rows: DeckCleanupRow[] }>;
}

let spoilerSetNow: string | null = null;

/**
 * Próxima coleção a ser lançada (`/api/config`): a única cujos spoilers valem nos modos
 * "+ spoilers" fora do Livre ("Standard + EB05"). null = nenhuma (ou o servidor não informou).
 */
export const currentSpoilerSet = (): string | null => spoilerSetNow;
export const setCurrentSpoilerSet = (set: string | null | undefined) => {
  spoilerSetNow = set ?? null;
};

/**
 * Deck completo e permitido no formato (cartas banidas ou rotacionadas impedem; no Livre, nada
 * impede). Pela regra de spoilers (`none`: ranqueada e torneios, salas e treinos sem spoilers;
 * `next`: com spoilers, só a coleção `spoilerSet`, a próxima a ser lançada), cartas ainda não
 * lançadas também impedem.
 */
export function canPlay(deck: DeckSummary, format: PlayFormat, spoilers: SpoilerRule = 'all', spoilerSet = currentSpoilerSet()): boolean {
  // O Selado não usa os decks salvos: o deck sai dos boosters (tela do Selado).
  if (format === 'sealed') return false;
  return (
    deck.valid && !(format !== 'free' && deck.formats?.[format]?.length) && !barredSpoilers(deck.spoilers ?? [], spoilers, spoilerSet).length
  );
}

/** Por que o deck não pode ser usado no formato (null = pode). */
export function whyNotPlayable(deck: DeckSummary, format: PlayFormat, spoilers: SpoilerRule = 'all', spoilerSet = currentSpoilerSet()): string | null {
  if (!deck.valid) return t('labels.deckIncomplete', { size: deck.size });
  if (format === 'sealed') return t('sealed.onlySealedDecks');
  const issues = (format !== 'free' && deck.formats?.[format]) || [];
  const codes = format !== 'free' ? deck.formatCodes?.[format] : undefined;
  if (issues.length) return issues.map((text, i) => tryT(codes?.[i]?.code, codes?.[i]?.params) ?? text).join('\n');
  const barred = barredSpoilers(deck.spoilers ?? [], spoilers, spoilerSet);
  return barred.length ? spoilerText(barred, spoilers, spoilerSet) : null;
}

/** Aviso de cartas de spoiler (as mesmas palavras de `spoilerIssues`, do motor). */
export function spoilerText(ids: string[], rule: SpoilerRule = 'none', spoilerSet = currentSpoilerSet()): string {
  const params = { n: ids.length, ids: ids.slice(0, 3).join(', ') + (ids.length > 3 ? '…' : '') };
  if (rule === 'next') return t('rules.spoilerNotNext', { ...params, set: spoilerSet ?? '—' });
  return t('rules.spoiler', params);
}

/**
 * Nome das regras de cartas de um torneio ou sala: "Standard", "Standard + EB05" (a coleção de
 * spoiler aceita), "Standard + spoilers" (sem saber qual), "Livre (vale tudo)"… (traduzido).
 */
export function modeLabel(
  m: { format: PlayFormat | string; spoilers?: boolean; spoilerSet?: string | null; sealedSet?: string | null; sealedPod?: string | null },
  tr: Translate = t,
): string {
  if (m.format === 'free') return tr('mode.free');
  if (m.format === 'sealed') {
    if (isCube(m.sealedSet)) return tr('mode.draftCube');
    if (m.sealedPod) return tr('mode.draft', { sets: (m.sealedSet ?? '').split('+').join(' + ') });
    if (m.sealedSet?.includes('+')) return tr('mode.packRush', { sets: m.sealedSet.split('+').join(' + ') });
    return m.sealedSet ? tr('mode.sealedSet', { set: m.sealedSet }) : tr('mode.sealed');
  }
  const format = formatLabel(m.format as FormatId);
  if (!m.spoilers) return format;
  return m.spoilerSet ? tr('mode.withSpoilerSet', { format, set: m.spoilerSet }) : tr('mode.withSpoilers', { format });
}

/** Agrupa decks para listas: meus, da comunidade (outros jogadores) e prontos. O título é chave (`t(title)`). */
export function deckGroups(decks: DeckSummary[]): Array<[MessageKey, DeckSummary[]]> {
  return [
    ['labels.deckGroup.mine', decks.filter((d) => d.kind === 'user' && d.mine)],
    ['labels.deckGroup.community', decks.filter((d) => d.kind === 'user' && !d.mine)],
    ['labels.deckGroup.meta', decks.filter((d) => d.kind === 'builtin' && d.meta)],
    ['labels.deckGroup.allBlue', decks.filter((d) => d.kind === 'builtin' && d.allBlue)],
    ['labels.deckGroup.builtin', decks.filter((d) => d.kind === 'builtin' && !d.meta && !d.allBlue)],
  ];
}

// ------------------------------------------------------------------ dono dos decks

const OWNER_KEY = 'gumgum.owner';
let ownerMemo: string | null = null;

/**
 * Código aleatório deste navegador, enviado em x-deck-owner. Sem login, quem o tem
 * pode editar os decks criados aqui; no login, esses decks passam para a conta.
 * Usa getRandomValues porque randomUUID exige HTTPS.
 */
export function ownerToken(): string {
  if (ownerMemo) return ownerMemo;
  try {
    const saved = localStorage.getItem(OWNER_KEY);
    if (saved && saved.length >= 16) return (ownerMemo = saved);
  } catch {
    /* armazenamento indisponível */
  }
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  ownerMemo = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    localStorage.setItem(OWNER_KEY, ownerMemo);
  } catch {
    /* vale só nesta sessão */
  }
  return ownerMemo;
}

/** Parte do leitor automático que recusou a linha (ver packages/engine/src/cards/diagnose.ts). */
export type GapStage = 'clause' | 'condition' | 'search' | 'cost' | 'static' | 'header' | 'timing' | 'keyword' | 'empty' | 'unknown';

/** Uma linha de efeito de uma carta ⚙: entendida ou não, e onde o leitor parou. */
export interface GapLine {
  line: string;
  ok: boolean;
  stage?: GapStage;
  fragment?: string;
  pattern?: string;
}

/** Carta com efeito parcial ou manual, com o diagnóstico do leitor (só para o perfil Dev). */
export interface GapCard {
  id: string;
  name: string;
  set: string;
  category: string;
  status: 'partial' | 'manual';
  provisional: boolean;
  isNew: boolean;
  /** As linhas são do texto para o motor, não do oficial. */
  engineText: boolean;
  firstSeen: string | null;
  lines: GapLine[];
}

/** O que o leitor faz com um texto: situação, linha por linha, e a tradução que sai do que ele leu. */
export interface EngineReading {
  status: 'vanilla' | 'scripted' | 'auto' | 'partial' | 'manual';
  lines: GapLine[];
  pt: { text: string; trigger?: string; complete: boolean };
}

/** Uma carta na tela de edição do texto para o motor (perfil Dev). */
export interface EngineTextDetail {
  card: { id: string; name: string; set: string; category: string; text: string; trigger: string | null };
  scripted: boolean;
  engineText: { text: string; trigger: string | null; authorName: string | null; updatedAt: string } | null;
  /** O texto oficial mudou depois que o texto para o motor foi escrito: ele não vale até ser revisto. */
  stale: boolean;
  official: EngineReading;
  current: EngineReading;
  history: Array<{ action: 'set' | 'remove'; text: string | null; trigger: string | null; authorName: string | null; at: string }>;
}

export interface EngineTextItem {
  cardId: string;
  name: string | null;
  set: string | null;
  missing: boolean;
  stale: boolean;
  status: EngineReading['status'] | null;
  officialStatus: EngineReading['status'] | null;
  authorName: string | null;
  updatedAt: string;
}

/** Frase que o leitor não entende, com as cartas que ficariam automáticas se ele aprendesse. */
export interface GapPattern {
  stage: GapStage;
  pattern: string;
  example: string;
  lines: number;
  cards: string[];
  sets: string[];
}

export interface GapSummary {
  total: number;
  newCount: number;
  sets: Array<{ set: string; partial: number; manual: number; new: number }>;
  stages: Partial<Record<GapStage, number>>;
  patternCount: number;
  patterns: GapPattern[];
}

export interface CoverageRow {
  set: string;
  total: number;
  vanilla: number;
  /** Script escrito à mão. */
  scripted: number;
  /** Lida por completo pelo leitor automático de efeitos. */
  auto: number;
  /** Parte automática, parte manual. */
  partial: number;
  manual: number;
  ptComplete: number;
}

export type DeckInput = Pick<DeckList, 'name' | 'leader' | 'cards' | 'arts'>;

export type ApiCard = CardData & { provisional?: boolean };

/** Coleção em que dá para abrir boosters no Selado. */
export interface SealedSetInfo {
  set: string;
  cards: number;
  leaders: number;
  /** Parte das cartas com efeito automatizado (0 a 1). */
  automated: number;
  /** Coleção ainda não lançada (pré-release de verdade). */
  spoiler: boolean;
  /** O booster da coleção: as vagas e a chance (0 a 1) de vir uma SR, uma SEC e um Líder (servidores antigos não mandam). */
  pack?: { commons: number; uncommons: number; rares: number; sr: number; sec: number; leader: number };
}
export type SealedDeck = { leader: string; cards: Array<{ id: string; count: number }> };
/** Resumo de uma coleção aberta (lista "seus decks selados"). */
export interface SealedPoolSummary {
  id: string;
  /** A coleção; no Pack Rush, a chave das coleções escolhidas ("OP01+OP05"). */
  set: string;
  createdAt: string;
  updatedAt: string;
  wins: number;
  losses: number;
  leader: string | null;
  size: number;
  /** Deck completo e conferido no servidor: dá para jogar. */
  ready: boolean;
  /** Deck de Draft: as cartas foram escolhidas num pod (`packs` são as escolhas de cada rodada). */
  draft?: boolean;
}

/** O Cubo em uso no Draft Cubo: a lista da temporada, com o uso que pôs cada carta nela. */
export interface CubeInfo {
  /** A chave do modo ("CUBE:T1"): é a "coleção" dos pods e dos decks de Draft Cubo. */
  key: string;
  id: string;
  name: string;
  publishedAt: string;
  source: { name: string; url: string; tournaments: number; decks: number; from: string; to: string };
  perColor: number;
  /** `usage`: parte dos decks que jogava a carta no melhor ano dela (0 a 1). */
  cards: Array<{ id: string; usage: number; decks: number }>;
}

/** O que o jogador vê de um pod de Draft. */
export interface DraftPod {
  id: string;
  code: string;
  /** A coleção, a chave das coleções no Pack Rush draft ("OP01+OP05") ou a do Cubo ("CUBE:T1"). */
  sets: string;
  status: 'waiting' | 'drafting' | 'done';
  host: boolean;
  you: number;
  seats: Array<{ name: string; bot: boolean; you: boolean; away: boolean; picked: number; choosing: boolean }>;
  capacity: number;
  rounds: number;
  round: number;
  packSize: number;
  /** O booster na mão (null: esperando o vizinho passar). */
  pack: string[] | null;
  packSet: string | null;
  /** Milissegundos até o servidor escolher por você. */
  timeLeft: number | null;
  passTo: string | null;
  picks: string[][];
  /** No fim: o deck selado com as escolhas. */
  poolId: string | null;
}
export interface SealedPool extends SealedPoolSummary {
  /** Os boosters, na ordem em que foram sorteados no servidor. */
  packs: string[][];
  /** A coleção de cada booster (no Pack Rush elas variam; servidores antigos não mandam). */
  packSets?: string[];
  deck: SealedDeck | null;
  issues: Array<{ level: 'error' | 'warning'; message: string; code: string; params: Params; cardId?: string }>;
}

/** Corpo de uma resposta de erro do servidor: `error` em português e `errorCode` (+ `errorParams`) para traduzir. */
type ErrorBody = { error?: string; errorCode?: string; errorParams?: Record<string, unknown> } & Record<string, unknown>;

const isParams = (v: unknown): v is Params => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Parâmetros de um erro prontos para a mensagem: só os valores simples; o motivo vindo do motor
 * (`issueCode` + `issueParams`, ex.: carta banida no formato) vira `{issue}` no idioma em vigor.
 */
function errorParams(raw: Record<string, unknown> | undefined): Params | undefined {
  if (!isParams(raw)) return undefined;
  const out: Params = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string' || typeof v === 'number') out[k] = v;
  const issue = typeof raw.issueCode === 'string' ? tryT(raw.issueCode, isParams(raw.issueParams) ? raw.issueParams : undefined) : undefined;
  if (issue) out.issue = issue;
  return out;
}

/**
 * Texto de um erro do servidor no idioma em vigor: a chave `errors.<errorCode>` se o
 * dicionário a conhece, senão o texto em português que veio em `error`, senão `fallback`.
 */
export function errorMessage(body: ErrorBody | null | undefined, fallback: string): string {
  const code = typeof body?.errorCode === 'string' ? body.errorCode : null;
  return (code ? tryT(`errors.${code}`, errorParams(body?.errorParams)) : undefined) ?? (typeof body?.error === 'string' ? body.error : null) ?? fallback;
}

/** Erro da API com o status e o corpo da resposta (ex.: a sala da partida em andamento). */
export class ApiError extends Error {
  readonly errorCode?: string;
  constructor(
    message: string,
    readonly status: number,
    readonly data: Record<string, unknown>,
  ) {
    super(message);
    if (typeof data.errorCode === 'string') this.errorCode = data.errorCode;
  }
}

/** ApiError a partir de uma resposta com erro (o corpo pode não ser JSON). */
async function apiError(res: Response, url: string): Promise<ApiError> {
  const body = (await res.json().catch(() => null)) as ErrorBody | null;
  return new ApiError(errorMessage(body, t('errors.http', { url, status: res.status })), res.status, body ?? {});
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'x-deck-owner': ownerToken() } });
  if (!res.ok) throw await apiError(res, url);
  return res.json() as Promise<T>;
}

/** Mudança na lista de decks: depois de dar certo, avisa as outras abas (`deckSync.ts`). */
function announced<T>(p: Promise<T>): Promise<T> {
  return p.then((r) => {
    announceDeckChange();
    return r;
  });
}

async function send<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: {
      'x-deck-owner': ownerToken(),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw await apiError(res, `${method} ${url}`);
  return (res.status === 204 ? undefined : res.json()) as Promise<T>;
}

/** Um erro agrupado do monitoramento (mesma impressão digital = mesma linha). */
export interface MonitorError {
  id: string;
  source: 'server' | 'web';
  kind: string;
  message: string;
  stack: string | null;
  url: string | null;
  status: number | null;
  release: string | null;
  userAgent: string | null;
  count: number;
  firstSeen: string;
  lastSeen: string;
  resolvedAt: string | null;
}

/**
 * Por que o app reabre um canal SSE que caiu: o servidor respondeu com erro (reiniciando, por exemplo) e o
 * navegador desistiu (`retry`), ou o canal ficou mudo (`watchdog`). Vai em `?r=` para o monitoramento.
 */
export type SseReopen = 'retry' | 'watchdog';

export interface MonitorSseTotals {
  opened: number;
  /** O navegador fechou o canal: a pessoa saiu da mesa, fechou a aba ou a rede caiu. */
  clientClosed: number;
  serverClosed: number;
  /** O canal caiu e foi reaberto (pelo navegador ou pelo app). */
  reconnects: number;
  /** O mesmo lugar abriu um canal novo por conta própria em até 2 min (recarregou a página, saiu e voltou). */
  returns: number;
  seconds: number;
  avgSeconds: number;
}

export interface MonitorSseHour {
  /** AAAA-MM-DDTHH (UTC). */
  hour: string;
  opened: number;
  clientClosed: number;
  serverClosed: number;
  reconnects: number;
  returns: number;
  peak: number;
  seconds: number;
}

export interface MonitorPanel {
  release: string;
  startedAt: string;
  uptimeSeconds: number;
  memory: { rssMb: number; heapMb: number };
  errors: { counts: { open: number; resolved: number; last24h: number }; list: MonitorError[] };
  sse: {
    open: { online: number; yonko: number; total: number };
    sinceStart: { online: MonitorSseTotals; yonko: MonitorSseTotals };
    hours: MonitorSseHour[];
  };
}

/** Status de um amigo: jogando uma partida, com o app aberto (menu, sala de espera, fila) ou fora. */
export type FriendPresence = 'playing' | 'online' | 'offline';

export interface FriendPerson {
  id: string;
  /** Nome público (o apelido do jogador, nunca o da conta Google). */
  name: string;
  bounty: number;
  /** Bando do jogador (a mini logo ao lado do nome); servidores antigos não mandam. */
  crew?: CrewBadge | null;
  /** A foto que a pessoa enviou no jogo (nunca a do Google); só vem de amigos aceitos. Sem ela, a inicial do nome. */
  picture?: string | null;
}

export interface FriendInvite {
  from: { id: string; name: string; picture?: string | null };
  /** Sala privada de dois jogadores ou mesa do Yonko. */
  kind: 'room' | 'yonko';
  /** Código da sala privada ou da mesa (o convite entra direto nela). */
  code: string;
  format: string;
  at: string;
}

export interface FriendList {
  /** Meu código de amigo (8 letras) e o teto de amigos. */
  code: string;
  /** Como os amigos me veem: o apelido e a foto enviada no jogo. */
  me: { name: string; picture: string | null };
  max: number;
  friends: Array<FriendPerson & { status: FriendPresence; since: string | null }>;
  incoming: Array<FriendPerson & { at: string }>;
  outgoing: Array<FriendPerson & { at: string }>;
  invites: FriendInvite[];
}

/**
 * player: joga e assiste sem ver as mãos; streamer: assiste vendo as mãos, transmite e troca a logo do playmat;
 * organizer: tudo do streamer, e cria e gerencia torneios; admin: tudo isso e muda os perfis;
 * dev: tudo do admin e as funções de desenvolvimento (ferramentas manuais, cobertura, testes).
 */
export type Role = 'player' | 'streamer' | 'organizer' | 'admin' | 'dev';

/** Nome de cada perfil: chave do dicionário (mostrar com `t(ROLE_LABEL[role])`). */
export const ROLE_LABEL: Record<Role, MessageKey> = {
  player: 'labels.role.player',
  streamer: 'labels.role.streamer',
  organizer: 'labels.role.organizer',
  admin: 'labels.role.admin',
  dev: 'labels.role.dev',
};
/** Poderes de administrador (o Dev é um Admin com as ferramentas de desenvolvimento). */
export const isAdmin = (role: Role | undefined) => role === 'admin' || role === 'dev';
/**
 * Quem transmite: assiste vendo as mãos e troca a logo do playmat. O Organizador
 * tem tudo o que o Streamer tem (igual a `seesHands` em apps/server/src/auth/store.ts).
 */
export const seesHands = (role: Role | undefined) => role === 'streamer' || role === 'organizer' || isAdmin(role);
/**
 * Funções de desenvolvimento, escondidas do público: ferramentas manuais na partida,
 * cobertura das cartas, opções de teste e treino no servidor contra o bot.
 */
export const isDev = (role: Role | undefined) => role === 'dev';

export interface User {
  id: string;
  /** Nome da conta Google (só você vê; o nome público é o do perfil de estatísticas). */
  name: string | null;
  email: string | null;
  /** Foto mostrada: a enviada pelo usuário ou, sem ela, a do Google. */
  picture: string | null;
  /** O usuário enviou a própria foto (pode voltar para a do Google). */
  customPicture: boolean;
  /**
   * Logo de quem transmite (perfis Streamer, Organizador, Admin e Dev) no centro do playmat da mesa lateral, no lugar
   * da logo padrão: só esta conta a vê. null = a logo padrão.
   */
  playmatLogo: string | null;
  role: Role;
  /** Plano de apoio ativo (null = sem plano). */
  supporter: SupporterState | null;
  /** Faz parte do Time do bot: joga contra o Bot do Time e marca as jogadas dele. */
  team: boolean;
}

/** Entra na Sala do Tempo (a seção do Time): a marca Time, que só o Dev dá, ou o próprio Dev. */
export const isTeam = (u: User | null | undefined) => Boolean(u && (u.team || isDev(u.role)));

// ------------------------------------------------------------------ apoio ao projeto

/** Planos de apoio mensal, do menor para o maior. */
export type SupporterTier = 'grumete' | 'capitao' | 'almirante';
export const SUPPORTER_TIERS: SupporterTier[] = ['grumete', 'capitao', 'almirante'];
export const TIER_LABEL: Record<SupporterTier, string> = { grumete: 'Grumete', capitao: 'Capitão', almirante: 'Almirante' };
export const tierRank = (t: SupporterTier | null | undefined) => (t ? SUPPORTER_TIERS.indexOf(t) + 1 : 0);
/** A conta tem o benefício do plano `min` (admins têm todos, para testar e moderar). */
export const hasPerk = (u: User | null | undefined, min: SupporterTier) => Boolean(u && (isAdmin(u.role) || tierRank(u.supporter?.tier) >= tierRank(min)));

export interface SupporterState {
  tier: SupporterTier;
  /** Até quando vale (null = sem prazo). */
  until: string | null;
  source: 'manual' | 'apoiase' | 'kofi' | null;
  /** Aparece na lista pública de Apoiadores. */
  public: boolean;
}

export interface TierInfo {
  id: SupporterTier;
  label: string;
  price: number;
  perks: string[];
}

/** Contabilidade do pote do torneio mensal dos Almirantes, de um mês (valores em reais). */
export interface PotLedger {
  month: string;
  payments: number;
  gross: number;
  fee: number;
  pot: number;
  app: number;
  carryIn: number;
  available: number;
  paidOut: number;
}

/** Acúmulo do pote: meses seguidos sem prêmio, o limite e se este mês o pote sai com quem se inscrever. */
export interface PotRollover {
  months: number;
  limit: number;
  forced: boolean;
}

export interface PotTournament {
  id: string;
  name: string;
  status: 'registration' | 'running' | 'finished';
  players: number;
}

/** O pote que o modal de apoio mostra: regras, mês atual, prêmios pagos e os últimos meses. */
export interface PotInfo {
  rules: { perSupport: number; minPlayers: number; lowPlayers: number; top4From: number };
  month: string;
  ledger: PotLedger;
  tournament: PotTournament | null;
  rollover: PotRollover;
  /** Reais de cada colocação com os inscritos de agora; vazio = o pote acumula. */
  plan: number[];
  payouts: Array<{ place: number; name: string; amount: number; paidAt: string }>;
  months: PotLedger[];
}

/** O mesmo mês para o admin: com o id das contas, para registrar quem recebeu. */
export interface PotAdminView {
  ledger: PotLedger;
  tournament: PotTournament | null;
  rollover: PotRollover;
  plan: number[];
  payouts: Array<{ place: number; userId: string | null; name: string; amount: number; paidAt: string }>;
  candidates: Array<{ userId: string; name: string }>;
}

export interface SupportInfo {
  enabled: boolean;
  pix: { key: string; name: string; city: string; codes: Array<{ amount: number | null; code: string }> } | null;
  coffeeUrl: string | null;
  monthlyUrl: string | null;
  contactUrl: string | null;
  /** O plano mensal vem da Apoia.se pelo e-mail da conta (mostra "Já apoio: verificar"). */
  apoiase: boolean;
  /** Custo mensal do site (meta). */
  goal: number | null;
  /** Soma mensal dos planos ativos. */
  covered: number;
  supporters: number;
  tiers: TierInfo[];
  me: (Omit<SupporterState, 'tier'> & { tier: SupporterTier | null }) | null;
}

export interface SupporterPayment {
  id: string;
  email: string | null;
  kind: string;
  tier: SupporterTier | null;
  amount: number;
  currency: string;
  paidAt: string;
  userId: string | null;
  userName: string | null;
}

export interface AdminUser extends User {
  createdAt: string;
  lastLoginAt: string;
  /** Apelido no jogo (null: a conta ainda não tem perfil de jogador, que nasce na primeira partida). */
  nickname: string | null;
  supporterTier: SupporterTier | null;
  supporterUntil: string | null;
  supporterSource: 'manual' | 'apoiase' | 'kofi' | null;
}

// ------------------------------------------------------------------ Bot do Time

/** A explicação de uma jogada do bot (painel do treinador): a posição da jogada no replay e o que o planejador explicou. */
export type CoachEntry = BotExplanation & { index: number; seat: PlayerId };

/** Um pacote do meta guardado (a rotina semanal; `docs/plano-rotina-do-meta.md`). */
export interface MetaPackInfo {
  id: string;
  createdAt: string;
  /** `tournaments`: Líderes do top 8 dos torneios da semana; `meta`: sem torneio, os do meta semanal. */
  source: 'tournaments' | 'meta';
  leaders: number;
}

export interface MetaPackStatus {
  packs: MetaPackInfo[];
  /** Há uma geração em andamento. */
  running: boolean;
  /** A rotina automática está ligada no servidor. */
  enabled: boolean;
  schedule: { weekday: number; hour: number; timeZone: string };
  /** A senha do pacote está configurada (a sessão agendada consegue baixar). */
  token: boolean;
}

/** Um rascunho de guia à espera da revisão do Dev (ou, já revisado, da publicação). */
export interface GuideReview {
  id: string;
  leader: string;
  name: string;
  round: string;
  pack: string | null;
  status: 'draft' | 'reviewed';
  questions: Array<{ id: string; text: string }>;
  answers: Record<string, string>;
  notes: string | null;
  reviewedAt: string | null;
  updatedAt: string | null;
  guide: string;
  /** Os Líderes que o rascunho cita (o do deck e os dos confrontos), para a revisão no guia visual. */
  leaders?: Record<string, GuideLeader>;
  /** As cartas que o rascunho cita pelo número: a revisão mostra a carta ao passar o mouse no nome. */
  cards?: CardData[];
}

/** Um deck do meta (`data/decks/meta`): o estado do guia e do perfil. */
/** Um Líder adversário dos confrontos de um perfil (o guia visual mostra a arte e o nome). */
export interface GuideLeader {
  name: string;
  colors: string[];
  imageUrl?: string;
}

export interface MetaDeckInfo {
  id: string;
  name: string;
  leader: string;
  hasGuide: boolean;
  hasProfile: boolean;
  archetype: string | null;
  summary: string | null;
  profileError: string | null;
  /** Guia ou perfil salvos pela tela (no banco), por cima dos arquivos de data/decks/meta. */
  overridden?: boolean;
  updatedAt: string;
}


/** Marcação de uma jogada do bot: a posição no replay, o que ele deveria ter feito e um comentário. */
export interface FeedbackMark {
  index: number;
  /** Qual passo da linha do bot foi marcado como errado (0 = o primeiro). */
  step?: number;
  /** A jogada esperada (uma ação legal daquela posição, por números de carta) ou texto livre. */
  expected?: Record<string, unknown> | string;
  comment?: string;
}
/** Relatório de uma partida contra o Bot do Time (o texto que a mesa monta com as jogadas marcadas). */
export interface BotReportItem {
  id: number;
  matchId: number;
  userId: string;
  userName: string | null;
  botLevel: string | null;
  botDeck: string | null;
  leader: string | null;
  oppLeader: string | null;
  rating: number | null;
  marks: number;
  report: string;
  usedAt: string | null;
  createdAt: string;
}
/** Uma linha do placar do Bot do Time contra o Time (D18). Taxa e intervalo de 0 a 1, sobre as partidas com vencedor. */
export interface ScoreLine {
  games: number;
  botWins: number;
  botLosses: number;
  draws: number;
  winRate: number | null;
  low: number | null;
  high: number | null;
  rated: number;
  avgRating: number | null;
}
export interface BotScoreboard {
  days: number;
  since: string;
  players: number;
  total: ScoreLine;
  byDeck: Array<ScoreLine & { deckId: string | null; deckName: string | null; leader: string }>;
  byLeader: Array<ScoreLine & { leader: string }>;
  leaders: Record<string, { name: string; colors: string[] }>;
}
export interface FeedbackDeckSummary {
  botDeck: string | null;
  leader: string | null;
  ratings: number;
  avgRating: number | null;
  openMarks: number;
  marks: number;
}

// ------------------------------------------------------------------ apps parceiros (tokens e OAuth)

/** Permissões de um token de parceiro; `profile` é sempre concedida. */
export type TokenScope = 'profile' | 'decks:read' | 'decks:write' | 'matches:read' | 'stats:read';

/** Um item da tela "Apps conectados": token pessoal ou app vinculado pelo OAuth (nunca o texto do token). */
export interface ConnectedToken {
  id: string;
  name: string | null;
  kind: 'personal' | 'app';
  client: { id: string; name: string } | null;
  scopes: TokenScope[];
  createdAt: string;
  lastUsedAt: string | null;
}

/** O que a tela de consentimento do OAuth mostra; com `errorCode`, o pedido do app estava errado. */
export type OAuthConsentInfo =
  | { client: { id: string; name: string }; scopes: TokenScope[]; loggedIn: boolean; already: boolean; errorCode?: undefined }
  | { errorCode: string; error: string; redirect: string | null };

export interface AppConfig {
  cardImages: boolean;
  /** CDN própria das imagens (null = imagens direto das fontes). */
  cardCdn?: string | null;
  languages: string[];
  googleClientId: string | null;
  /** O apoio está configurado: o item "Apoiar o projeto" aparece. */
  support: boolean;
  /** Chave pública para as notificações (null = desligadas no servidor). */
  pushKey?: string | null;
  /** Próxima coleção a ser lançada, a dos modos "+ spoilers" fora do Livre (servidores antigos não mandam). */
  spoilerSet?: string | null;
}


// ------------------------------------------------------------------ bandos e liga por pontos (roadmap E5)

/** O bando de um jogador: o que acompanha o nome dele (a mini logo) e abre a página do bando. */
export interface CrewBadge {
  id: string;
  name: string;
  /** Símbolo do emblema (um emoji da lista do servidor). */
  emblem: string;
  /** Cor de fundo do emblema. */
  color: string;
  /** Logo enviada pelo capitão (null = vale o emblema). */
  logo: string | null;
  /** Bando verificado de loja ou clube (selo dado pelo admin); ausente = não é. */
  verified?: true;
}

export interface CrewSummary extends CrewBadge {
  description: string | null;
  /** Qualquer conta entra pela lista; fechado = só com o convite. */
  open: boolean;
  members: number;
}

export interface CrewList {
  crews: CrewSummary[];
  /** Id do meu bando (null = sem bando ou sem login). */
  mine: string | null;
  emblems: string[];
  colors: string[];
  limits: { nameMin: number; nameMax: number; descriptionMax: number; members: number };
}

export interface CrewMember {
  userId: string;
  /** Id do perfil público (`/?perfil=`); null = o jogador escondeu o perfil. */
  playerId: string | null;
  name: string;
  bounty: number;
  tier: string;
  captain: boolean;
  joinedAt: string;
}

export interface CrewDetail extends CrewBadge {
  description: string | null;
  open: boolean;
  /** A loja parceira do bando verificado (servidores antigos não mandam). */
  store?: PublicSponsor | null;
  createdAt: string;
  captainId: string;
  members: CrewMember[];
  max: number;
  /** Sou deste bando. */
  mine: boolean;
  /** Capitão ou admin. */
  canManage: boolean;
  canJoin: boolean;
  /** Código de convite (só para quem é do bando). */
  code?: string;
}

/** O bando numa liga em andamento (a página do bando). */
export interface CrewLeagueStanding {
  id: string;
  name: string;
  endsOn: string;
  /** null = o bando ainda não pontuou nesta liga. */
  rank: number | null;
  points: number;
  /** Quantos bandos pontuaram. */
  crews: number;
  adjustment: number;
  /** Quantos membros contam para o bando (0 = todos). */
  crewTop: number;
  /** Quem pontuou pelo bando, do que mais trouxe para o que menos; `member` falso = saiu do bando (os pontos ficam). */
  scorers: Array<{ userId: string; playerId: string | null; name: string; points: number; member: boolean }>;
}

export interface CrewInput {
  name?: string;
  description?: string | null;
  emblem?: string;
  color?: string;
  open?: boolean;
}

export const LEAGUE_ACTIVITIES = [
  'tournamentJoin',
  'tournamentWin',
  'tournamentFinal',
  'tournamentTop4',
  'tournamentMatchWin',
  'daily',
  'dailyStreak',
  'rankedWin',
  'firstMatch',
] as const;
export type LeagueActivity = (typeof LEAGUE_ACTIVITIES)[number];
export type LeagueEventKind = LeagueActivity | 'adjustment';

export interface LeagueRules {
  /** Pontos de cada atividade (0 = não conta). */
  points: Record<LeagueActivity, number>;
  /** Vitórias na ranqueada que pontuam por dia (0 = sem teto). */
  rankedWinsPerDay: number;
  /** Quantos membros contam para o bando (0 = todos). */
  crewTop: number;
}

export type LeagueStatus = 'draft' | 'upcoming' | 'running' | 'finished';

export interface LeagueSummary {
  id: string;
  name: string;
  description: string | null;
  /** AAAA-MM-DD, horário de Brasília, os dois dias inclusive. */
  startsOn: string;
  endsOn: string;
  status: LeagueStatus;
  tournamentsPlanned: number | null;
  tournamentsDone: number;
  tournamentsLinked: number;
  players: number;
  crews: number;
  leader: { name: string; crew: CrewBadge | null; points: number } | null;
  leaderCrew: { crew: CrewBadge; points: number } | null;
  me: { rank: number; points: number } | null;
  /** A liga acabou e o resultado foi congelado: a classificação e o pódio não mudam mais (servidores antigos não mandam). */
  final?: boolean;
}

/** Troféu de liga no perfil público: pódio individual (`player`) ou de quem pontuou por um bando do pódio (`crew`). */
export interface LeagueTrophy {
  leagueId: string;
  leagueName: string;
  /** Último dia da liga (AAAA-MM-DD). */
  endsOn: string;
  kind: 'player' | 'crew';
  /** 1 a 3. */
  rank: number;
  /** Do jogador (player) ou do bando (crew). */
  points: number;
  /** O bando como era no fim da liga. */
  crew: { id: string; name: string; emblem: string; color: string } | null;
}

export interface LeaguePlayerRow {
  rank: number;
  userId: string;
  /** Id do perfil público; null = o jogador escondeu o perfil. */
  playerId: string | null;
  name: string;
  crew: CrewBadge | null;
  points: number;
  breakdown: Partial<Record<LeagueEventKind, { count: number; points: number }>>;
}

export interface LeagueCrewRow {
  /** null = o bando ainda não pontuou. */
  rank: number | null;
  crew: CrewBadge;
  points: number;
  scorers: number;
  top: Array<{ userId: string; name: string; points: number }>;
  adjustment: number;
}

export interface LeagueTournament {
  id: string;
  name: string;
  status: TournamentStatus;
  startsAt: string | null;
  finishedAt: string | null;
  players: number;
  champion: { userId: string; name: string; crew: CrewBadge | null } | null;
  counted: boolean;
}

export interface LeagueEvent {
  kind: LeagueEventKind;
  points: number;
  at: string;
  tournament?: { id: string; name: string };
  day?: string;
  reason?: string;
}

export interface LeagueAdjustment {
  id: number;
  userId: string | null;
  crewId: string | null;
  /** Nome do jogador ou do bando. */
  target: string;
  points: number;
  reason: string;
  createdAt: string;
}

export interface LeagueDetail extends Omit<LeagueSummary, 'me'> {
  rules: LeagueRules;
  activities: LeagueActivity[];
  limits: { streakDays: number; finalMinPlayers: number; top4MinPlayers: number };
  tournaments: LeagueTournament[];
  standings: { players: LeaguePlayerRow[]; crews: LeagueCrewRow[] };
  /** Quem pede (null sem login): a linha na classificação, o bando e o extrato de pontos. */
  me: { userId: string; row: LeaguePlayerRow | null; crew: LeagueCrewRow | null; events: LeagueEvent[] } | null;
  canManage: boolean;
  /** Só para admins. */
  published?: boolean;
  adjustments?: LeagueAdjustment[];
  /** Liga de loja: a loja parceira do cabeçalho e a conta Organizador responsável (servidores antigos não mandam). */
  sponsor?: PublicSponsor | null;
  organizer?: { userId: string; name: string } | null;
  /** O torneio da semana: dia, hora, o torneio aberto agora e quando sai o próximo. */
  weekly?: LeagueWeeklyView | null;
  /** Admin ou o Organizador da liga: cuida do torneio da semana e dos torneios da liga. */
  canOrganize?: boolean;
  /** O modelo inteiro (só para quem cuida dele). */
  weeklyTemplate?: LeagueWeeklyInput | null;
}

export interface LeagueWeeklyView {
  enabled: boolean;
  /** 0 = domingo … 6 = sábado (horário de Brasília). */
  weekday: number;
  /** HH:MM. */
  time: string;
  name: string;
  format: string | null;
  structure: string | null;
  /** O torneio da semana aberto agora (inscrições ou em andamento). */
  open: string | null;
  /** Quando sai o próximo (ISO), se nenhum estiver aberto. */
  nextAt: string | null;
}

/** O modelo do torneio da semana: o formulário do torneio sem nome, data e check-in (o servidor preenche). */
export interface LeagueWeeklyInput {
  enabled: boolean;
  weekday: number;
  time: string;
  name: string;
  tournament: {
    format?: string;
    spoilers?: boolean;
    structure?: 'swiss' | 'single';
    swissBestOf?: number;
    topCut?: number | null;
    maxPlayers?: number | null;
    toleranceMin?: number;
    clockMin?: number;
    description?: string;
  };
}

export interface LeagueInput {
  name?: string;
  description?: string | null;
  startsOn?: string;
  endsOn?: string;
  tournamentsPlanned?: number | null;
  rules?: { points?: Partial<Record<LeagueActivity, number>>; rankedWinsPerDay?: number; crewTop?: number };
  published?: boolean;
}

export interface LeagueCandidate {
  id: string;
  name: string;
  status: TournamentStatus;
  startsAt: string | null;
  finishedAt: string | null;
  players: number;
  official: boolean;
}

export const api = {
  config: () => get<AppConfig>('/api/config'),
  push: {
    /** Grava a inscrição deste navegador nas notificações, com o idioma, os avisos escolhidos e o fuso (horário de silêncio da fila). */
    save: (subscription: PushSubscriptionJSON, prefs: { locale: string; matches: boolean; tournaments: boolean; queue: boolean; friends: boolean; league: boolean }) =>
      send<void>('PUT', '/api/push/subscription', { subscription, ...prefs, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    remove: (endpoint: string) => send<void>('DELETE', '/api/push/subscription', { endpoint }),
  },
  /** Amigos (só com login): código de amigo, pedidos, status online e convites para partida. */
  friends: {
    /** A lista também conta esta conta como online para os amigos. */
    list: () => get<FriendList>('/api/friends'),
    request: (code: string) => send<{ id: string; name: string; status: 'pending' | 'accepted' }>('POST', '/api/friends/requests', { code }),
    /** O mesmo pedido pela página do jogador (o id do perfil público); aceita na hora se ele já tinha pedido. */
    requestByProfile: (profile: string) => send<{ id: string; name: string; status: 'pending' | 'accepted' }>('POST', '/api/friends/requests', { profile }),
    accept: (id: string) => send<{ id: string; status: 'accepted' }>('POST', `/api/friends/${encodeURIComponent(id)}/accept`),
    /** Recusar um pedido, cancelar o que enviei ou desfazer a amizade. */
    remove: (id: string) => send<void>('DELETE', `/api/friends/${encodeURIComponent(id)}`),
    /** Avisa o amigo (push e tela inicial) da sala privada que acabei de criar. */
    invite: (id: string, seat: OnlineSeat) => send<{ ok: true }>('POST', `/api/friends/${encodeURIComponent(id)}/invite`, seat),
    /** Chama o amigo para a mesa do Yonko em que tenho lugar (a sala de espera). */
    inviteYonko: (id: string, seat: Pick<YonkoSeatRef, 'id' | 'token'>) =>
      send<{ ok: true }>('POST', `/api/friends/${encodeURIComponent(id)}/invite`, { tableId: seat.id, token: seat.token }),
    declineInvite: (code: string) => send<void>('DELETE', `/api/friends/invites/${encodeURIComponent(code)}`),
  },
  /** Bandos: os times de jogadores (só com login para criar e entrar). */
  crews: {
    list: (q = '') => get<CrewList>(`/api/crews${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    get: (id: string) => get<CrewDetail>(`/api/crews/${encodeURIComponent(id)}`),
    /** O bando de um convite (`/?bando=CÓDIGO`). */
    byCode: (code: string) => get<CrewDetail>(`/api/crews/code/${encodeURIComponent(code)}`),
    create: (input: CrewInput) => send<CrewDetail>('POST', '/api/crews', input),
    update: (id: string, input: CrewInput) => send<CrewDetail>('PUT', `/api/crews/${encodeURIComponent(id)}`, input),
    disband: (id: string) => send<void>('DELETE', `/api/crews/${encodeURIComponent(id)}`),
    /** Logo do bando (data URL já recortada e reduzida; ver `picture.ts`). */
    setLogo: (id: string, image: string) => send<CrewDetail>('PUT', `/api/crews/${encodeURIComponent(id)}/logo`, { image }),
    removeLogo: (id: string) => send<CrewDetail>('DELETE', `/api/crews/${encodeURIComponent(id)}/logo`),
    join: (id: string, code?: string) => send<CrewDetail>('POST', `/api/crews/${encodeURIComponent(id)}/join`, code ? { code } : {}),
    leave: (id: string) => send<{ disbanded: boolean; captainId: string | null }>('POST', `/api/crews/${encodeURIComponent(id)}/leave`),
    kick: (id: string, userId: string) => send<CrewDetail>('DELETE', `/api/crews/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`),
    setCaptain: (id: string, userId: string) => send<CrewDetail>('PUT', `/api/crews/${encodeURIComponent(id)}/captain`, { userId }),
    renewCode: (id: string) => send<{ code: string }>('POST', `/api/crews/${encodeURIComponent(id)}/code`),
    /** Chama um amigo para o bando (notificação com o link do convite). */
    invite: (id: string, userId: string) => send<{ ok: true }>('POST', `/api/crews/${encodeURIComponent(id)}/invite`, { userId }),
    /** Selo de bando verificado de loja ou clube (só admin). */
    setVerified: (id: string, verified: boolean, storeId: string | null) => send<CrewDetail>('PUT', `/api/crews/${encodeURIComponent(id)}/verified`, { verified, storeId }),
    /** O bando nas ligas em andamento: posição, pontos e quanto cada um trouxe. */
    league: (id: string) => get<{ leagues: CrewLeagueStanding[] }>(`/api/crews/${encodeURIComponent(id)}/league`),
  },
  /** Liga por pontos: classificação de jogadores e de bandos; só admins criam e configuram. */
  leagues: {
    list: () => get<{ leagues: LeagueSummary[]; canManage: boolean; defaults: LeagueRules; activities: LeagueActivity[] }>('/api/leagues'),
    get: (id: string) => get<LeagueDetail>(`/api/leagues/${encodeURIComponent(id)}`),
    create: (input: LeagueInput) => send<{ id: string }>('POST', '/api/admin/leagues', input),
    update: (id: string, input: LeagueInput) => send<{ id: string }>('PUT', `/api/admin/leagues/${encodeURIComponent(id)}`, input),
    remove: (id: string) => send<void>('DELETE', `/api/admin/leagues/${encodeURIComponent(id)}`),
    candidates: (id: string) => get<{ tournaments: LeagueCandidate[] }>(`/api/admin/leagues/${encodeURIComponent(id)}/tournaments`),
    addTournament: (id: string, tournamentId: string) => send<{ id: string }>('POST', `/api/admin/leagues/${encodeURIComponent(id)}/tournaments`, { tournamentId }),
    removeTournament: (id: string, tournamentId: string) =>
      send<void>('DELETE', `/api/admin/leagues/${encodeURIComponent(id)}/tournaments/${encodeURIComponent(tournamentId)}`),
    adjust: (id: string, target: { userId: string } | { playerId: string } | { crewId: string }, points: number, reason: string) =>
      send<{ id: number }>('POST', `/api/admin/leagues/${encodeURIComponent(id)}/adjustments`, { ...target, points, reason }),
    removeAdjustment: (id: string, adjustmentId: number) => send<void>('DELETE', `/api/admin/leagues/${encodeURIComponent(id)}/adjustments/${adjustmentId}`),
    /** Liga de loja (só admin): a conta Organizador responsável e a loja parceira (null = nenhuma). */
    setShop: (id: string, shop: { organizerId: string | null; sponsorId: string | null }) => send<{ id: string }>('PUT', `/api/admin/leagues/${encodeURIComponent(id)}/shop`, shop),
    /** O torneio da semana (admin ou o Organizador da liga). */
    setWeekly: (id: string, weekly: LeagueWeeklyInput) => send<{ id: string; nextAt: string | null }>('PUT', `/api/leagues/${encodeURIComponent(id)}/weekly`, weekly),
    removeWeekly: (id: string) => send<void>('DELETE', `/api/leagues/${encodeURIComponent(id)}/weekly`),
  },
  me: () => get<{ user: User | null }>('/api/auth/me'),
  /** Troca o ID token do botão do Google por uma sessão (cookie). */
  googleLogin: (credential: string) => send<{ user: User; claimedDecks: number }>('POST', '/api/auth/google', { credential }),
  logout: () => send<void>('POST', '/api/auth/logout'),
  /** Troca a foto da conta (data URL já reduzida; ver `picture.ts`). */
  setPicture: (image: string) => send<{ user: User }>('PUT', '/api/auth/me/picture', { image }),
  /** Remove a foto enviada: volta a valer a do Google. */
  removePicture: () => send<{ user: User }>('DELETE', '/api/auth/me/picture'),
  /** Logo de quem transmite no playmat da mesa lateral (data URL já reduzida; ver `picture.ts`). */
  setPlaymatLogo: (image: string) => send<{ user: User }>('PUT', '/api/auth/me/playmat-logo', { image }),
  /** Tira a logo enviada: o playmat volta a mostrar a padrão. */
  removePlaymatLogo: () => send<{ user: User }>('DELETE', '/api/auth/me/playmat-logo'),
  decks: () => get<DeckSummary[]>('/api/decks'),
  deck: (id: string) =>
    get<{ deck: DeckList & { kind: DeckSummary['kind']; mine: boolean }; cards: ApiCard[]; summary: DeckSummary }>(
      `/api/decks/${encodeURIComponent(id)}`,
    ),
  /** Versões do deck, da mais nova para a mais antiga (roadmap C2). */
  deckDetails: (id: string) => get<DeckDetails>(`/api/decks/${encodeURIComponent(id)}/details`),
  deckVersions: (id: string) => get<{ deckId: string; total: number; versions: DeckVersion[] }>(`/api/decks/${encodeURIComponent(id)}/versions`),
  cards: () => get<ApiCard[]>('/api/cards'),
  /** Spoilers que chegaram nos últimos `days` dias, do mais novo para o mais antigo (cartão de dicas da espera). */
  recentSpoilers: () => get<{ days: number; cards: Array<ApiCard & { addedAt: string }> }>('/api/spoilers/recent'),
  coverage: () => get<{ total: CoverageRow; sets: CoverageRow[] }>('/api/coverage'),
  /** Perfil Dev: lacunas do leitor automático (resumo, cartas e as novas com ⚙). */
  cardGaps: () => get<GapSummary>('/api/dev/card-gaps'),
  cardGapsNewCount: () => get<{ newCount: number }>('/api/dev/card-gaps/new-count'),
  cardGapCards: (q: { set: string } | { ids: string[] } | { new: true }) =>
    get<{ cards: GapCard[] }>(
      `/api/dev/card-gaps/cards?${'set' in q ? `set=${encodeURIComponent(q.set)}` : 'ids' in q ? `ids=${q.ids.map(encodeURIComponent).join(',')}` : 'new=1'}`,
    ),
  markCardGapsReviewed: (ids?: string[]) => send<{ reviewed: number }>('POST', '/api/dev/card-gaps/reviewed', ids ? { ids } : {}),
  /** Perfil Dev: texto para o motor (redação que o leitor entende, no lugar do texto oficial). */
  engineTexts: () => get<{ texts: EngineTextItem[] }>('/api/dev/engine-texts'),
  engineText: (id: string) => get<EngineTextDetail>(`/api/dev/engine-texts/${encodeURIComponent(id)}`),
  previewEngineText: (cardId: string, text: string, trigger: string) =>
    send<EngineReading>('POST', '/api/dev/engine-texts/preview', { cardId, text, trigger }),
  saveEngineText: (id: string, text: string, trigger: string) =>
    send<EngineTextDetail>('PUT', `/api/dev/engine-texts/${encodeURIComponent(id)}`, { text, trigger }),
  removeEngineText: (id: string) => send<EngineTextDetail>('DELETE', `/api/dev/engine-texts/${encodeURIComponent(id)}`),
  /** `checkDuplicate`: responde 409 `deckDuplicate` (com `duplicate`) quando já existe um deck com a mesma lista. */
  createDeck: (d: DeckInput, opts: { checkDuplicate?: boolean } = {}) => announced(send<DeckSummary>('POST', '/api/decks', { ...d, ...opts })),
  favoriteDeck: (id: string, favorite: boolean) => announced(send<{ id: string; favorite: boolean }>('PUT', `/api/decks/${encodeURIComponent(id)}/favorite`, { favorite })),
  deckCleanup: (kind: DeckCleanupKind) => get<DeckCleanup>(`/api/admin/decks/cleanup?kind=${kind}`),
  deleteDecks: (ids: string[]) => announced(send<{ deleted: number }>('POST', '/api/admin/decks/delete', { ids })),
  updateDeck: (id: string, d: DeckInput) => announced(send<DeckSummary>('PUT', `/api/decks/${encodeURIComponent(id)}`, d)),
  /** Só o nome: o dono ou um admin/dev (em decks de outros jogadores). */
  renameDeck: (id: string, name: string) => announced(send<DeckSummary>('PUT', `/api/decks/${encodeURIComponent(id)}/name`, { name })),
  deleteDeck: (id: string) => announced(send<void>('DELETE', `/api/decks/${encodeURIComponent(id)}`)),
  /** Envia o replay de uma partida terminada; o servidor refaz a partida antes de gravar as estatísticas. */
  saveMatch: (m: MatchUpload) => send<{ id: number }>('POST', '/api/matches', m).catch(() => undefined),
  player: () => get<PlayerProfile | null>('/api/players/me'),
  rename: (name: string) => send<PlayerProfile>('PUT', '/api/players/me', { name }),
  /** Perfil público (roadmap E1): a página aberta por `/?perfil=<id>`, o replay de uma partida dele e o que aparece. */
  profiles: {
    get: (id: string) => get<PublicProfile>(`/api/profiles/${encodeURIComponent(id)}`),
    replay: (id: string, matchId: number) => get<Record<string, unknown>>(`/api/profiles/${encodeURIComponent(id)}/matches/${matchId}/replay`),
    save: (settings: Partial<ProfileSettings>) => send<{ id: string; settings: ProfileSettings }>('PUT', '/api/players/me/profile', settings),
  },
  statsMeta: () => get<StatsMeta>('/api/stats/meta'),
  stats: (f: StatsQuery) => get<StatsOverview>(`/api/stats?${statsQs(f)}`),
  cardStats: (f: StatsQuery) => get<CardStatsResponse>(`/api/stats/cards?${statsQs(f)}`),
  /** Amostra das Estatísticas Pro (top 3 da ranqueada e dos torneios nos últimos 30 dias). */
  statsTeaser: (format?: string) =>
    get<{ total: number; leaders: number; top: Array<WinCount & { leader: string }>; cards: Record<string, CardInfo> }>(
      `/api/stats/teaser${format ? `?format=${encodeURIComponent(format)}` : ''}`,
    ),
  /** Decks de um Líder: cartas no deck, deck médio e decks populares (com os filtros das estatísticas). */
  leaderDecks: (f: StatsQuery) => get<LeaderDecksResponse>(`/api/stats/decks?${statsQs(f)}`),
  /** Números de um Líder para as sugestões do construtor (C3); a comparação com o deck roda no navegador. */
  leaderSuggestions: (f: StatsQuery) => get<LeaderSuggestionsResponse>(`/api/stats/suggestions?${statsQs(f)}`),
  trend: (f: StatsQuery, weeks = 6) => get<TrendResponse>(`/api/stats/trend?${statsQs({ ...f, weeks: String(weeks) })}`),
  /** Meta global (TCG Matchmaking): Líderes e matchups de uma fila (sem fila: a primeira). */
  globalStats: (queue?: string) => get<GlobalStats>(`/api/stats/global${queue ? `?queue=${encodeURIComponent(queue)}` : ''}`),
  /** Todos os matchups de um Líder da fila (a resposta principal traz só a matriz dos mais jogados). */
  globalMatchups: (queue: string, leader: string) =>
    get<GlobalMatchups>(`/api/stats/global/matchups?queue=${encodeURIComponent(queue)}&leader=${encodeURIComponent(leader)}`),
  /** Tendência semanal da fila, a partir dos resumos diários que o servidor guarda. */
  globalTrend: (queue: string, weeks = 6) => get<GlobalTrendResponse>(`/api/stats/global/trend?queue=${encodeURIComponent(queue)}&weeks=${weeks}`),
  /** O mesmo Líder nas partidas daqui (no formato da fila) e na fila deles. */
  globalCompare: (queue: string, format?: string) =>
    get<GlobalCompare>(`/api/stats/global/compare?queue=${encodeURIComponent(queue)}${format ? `&format=${encodeURIComponent(format)}` : ''}`),
  /** Selado (Pré-release): os boosters abertos de quem pede e o deck montado com eles. */
  sealed: {
    sets: () => get<{ packs: number; deckSize: number; rush?: { min: number; max: number }; sets: SealedSetInfo[] }>('/api/sealed/sets'),
    pools: () => get<SealedPoolSummary[]>('/api/sealed/pools'),
    /** Uma coleção: Selado. Várias: Pack Rush (cada booster sorteado entre elas). */
    open: (sets: string[]) => send<SealedPool>('POST', '/api/sealed/pools', sets.length > 1 ? { sets } : { set: sets[0] }),
    pool: (id: string) => get<SealedPool>(`/api/sealed/pools/${encodeURIComponent(id)}`),
    saveDeck: (id: string, deck: SealedDeck) => send<SealedPool>('PUT', `/api/sealed/pools/${encodeURIComponent(id)}/deck`, deck),
    remove: (id: string) => send<void>('DELETE', `/api/sealed/pools/${encodeURIComponent(id)}`),
    /** Deck do bot para o treino no navegador: ele abre os próprios boosters da mesma coleção. */
    botDeck: (id: string) => send<SealedDeck & { name: string }>('POST', `/api/sealed/pools/${encodeURIComponent(id)}/bot`),
  },
  /** Draft: pod de 8 (bots nos lugares vazios); cada um fica com uma carta do booster e passa o resto. */
  draft: {
    active: () => get<{ pod: Pick<DraftPod, 'id' | 'code' | 'sets' | 'status'> | null }>('/api/draft/active'),
    cube: () => get<{ cube: CubeInfo | null }>('/api/draft/cube'),
    /** `cube`: Draft Cubo (os boosters saem do Cubo em uso, e `sets` não conta). */
    create: (sets: string[], cube = false) => send<DraftPod>('POST', '/api/draft/pods', cube ? { cube: true } : { sets }),
    join: (code: string) => send<DraftPod>('POST', '/api/draft/pods/join', { code }),
    pod: (id: string) => get<DraftPod>(`/api/draft/pods/${encodeURIComponent(id)}`),
    start: (id: string) => send<DraftPod>('POST', `/api/draft/pods/${encodeURIComponent(id)}/start`),
    pick: (id: string, card: string) => send<DraftPod>('POST', `/api/draft/pods/${encodeURIComponent(id)}/pick`, { card }),
    leave: (id: string) => send<void>('POST', `/api/draft/pods/${encodeURIComponent(id)}/leave`),
  },
  /** Desafio do dia: o enunciado e a mesa de hoje; cada jogada refaz a tentativa no servidor. */
  daily: {
    /** `brief`: sem a mesa (o cartão da home). */
    today: (brief = false) => get<DailyToday>(`/api/daily${brief ? '?brief=1' : ''}`),
    play: (day: string, actions: Action[]) => send<DailyPlay>('POST', '/api/daily/play', { day, actions }),
    hint: (day: string) => send<DailyHint>('POST', '/api/daily/hint', { day }),
  },
  tutorial: {
    progress: () => get<TutorialProgressDto>('/api/tutorial/progress'),
    saveProgress: (p: { done: string[]; dismissed: boolean; completed: boolean; reset?: boolean }) => send<TutorialProgressDto>('PUT', '/api/tutorial/progress', p),
    /** Evento anônimo de lição (sem esperar resposta; falhas são ignoradas). */
    event: (lesson: string, event: TutorialEventKind, step = '') => send<void>('POST', '/api/tutorial/events', { lesson, event, step }).catch(() => undefined),
  },
  admin: {
    /** Editor de desafios do dia: os desafios (catálogo e Administração), salvar um conferido e apagar um que não saiu. */
    daily: {
      challenges: () => get<AdminDailyQueue>('/api/admin/daily/challenges'),
      /** Um desafio inteiro (com a solução gravada, nos da Administração), para editar ou duplicar. */
      challenge: (id: string) => get<AdminDailyDetail>(`/api/admin/daily/challenges/${encodeURIComponent(id)}`),
      save: (body: AdminDailyBody) => send<{ id: string; next: number }>('POST', '/api/admin/daily/challenges', body),
      update: (id: string, body: AdminDailyBody) => send<{ id: string }>('PUT', `/api/admin/daily/challenges/${encodeURIComponent(id)}`, body),
      remove: (id: string) => send<void>('DELETE', `/api/admin/daily/challenges/${encodeURIComponent(id)}`),
      /** Fixa (ou solta, com null) a data em que o desafio sai. */
      pin: (id: string, day: string | null) => send<{ id: string; day: string | null }>('PUT', `/api/admin/daily/challenges/${encodeURIComponent(id)}/pin`, { day }),
      /** Corrige o nível (`null` = o do desafio) e tira ou devolve da fila automática. */
      meta: (id: string, patch: { level?: 1 | 2 | 3 | null; retired?: boolean | null }) =>
        send<{ id: string; level: 1 | 2 | 3; baseLevel: 1 | 2 | 3; retired: boolean }>('PUT', `/api/admin/daily/challenges/${encodeURIComponent(id)}/meta`, patch),
      /** Mede a dificuldade com o analisador do motor (pode levar alguns segundos). */
      measure: (spec: Omit<ChallengeSpec, 'id'>) => send<AdminDailyMeasure>('POST', '/api/admin/daily/measure', { spec }),
      /** Ordem manual dos que ainda não saíram. */
      order: (order: string[]) => send<{ queue: string[] }>('PUT', '/api/admin/daily/queue', { order }),
    },
    tutorial: (days = 30) => get<{ days: number; since: string; lessons: TutorialFunnel[] }>(`/api/admin/tutorial?days=${days}`),
    /** Monitoramento (A2): erros do servidor e do navegador, canais SSE e o processo. */
    monitor: {
      get: (resolved = false) => get<MonitorPanel>(`/api/admin/monitor${resolved ? '?resolved=1' : ''}`),
      /** Lança um erro no servidor (a resposta é um 500 de propósito). */
      testError: () => send<void>('POST', '/api/admin/monitor/test-error'),
      resolve: (id: string) => send<{ ok: true }>('POST', `/api/admin/monitor/errors/${encodeURIComponent(id)}/resolve`),
      clear: (all = false) => send<{ removed: number }>('DELETE', `/api/admin/monitor/errors${all ? '?all=1' : ''}`),
    },
    users: (q = '') => get<AdminUser[]>(`/api/admin/users?q=${encodeURIComponent(q)}`),
    setRole: (id: string, role: Role) => send<User>('PUT', `/api/admin/users/${encodeURIComponent(id)}/role`, { role }),
    /** Entra no (ou sai do) Time do bot. */
    setTeam: (id: string, team: boolean) => send<User>('PUT', `/api/admin/users/${encodeURIComponent(id)}/team`, { team }),
    /** Plano dado à mão; `until` "AAAA-MM-DD" ou null (sem prazo). */
    setSupporter: (id: string, tier: SupporterTier | null, until: string | null) =>
      send<Pick<AdminUser, 'id' | 'supporterTier' | 'supporterUntil' | 'supporterSource'>>('PUT', `/api/admin/users/${encodeURIComponent(id)}/supporter`, {
        tier,
        until,
      }),
    payments: () => get<SupporterPayment[]>('/api/admin/support/payments'),
    pot: (month: string) => get<PotAdminView>(`/api/admin/support/pot/${month}`),
    potTournament: (month: string, tournamentId: string | null) =>
      send<PotAdminView>('PUT', `/api/admin/support/pot/${month}/tournament`, { tournamentId }),
    potPay: (month: string, place: number, userId: string) => send<PotAdminView>('POST', `/api/admin/support/pot/${month}/payouts`, { place, userId }),
    potUndo: (month: string, place: number) => send<PotAdminView>('DELETE', `/api/admin/support/pot/${month}/payouts/${place}`),
    sponsors: () => get<AdminSponsor[]>('/api/admin/sponsors'),
    createSponsor: (s: SponsorInput) => send<AdminSponsor>('POST', '/api/admin/sponsors', s),
    updateSponsor: (id: string, s: SponsorInput) => send<AdminSponsor>('PUT', `/api/admin/sponsors/${encodeURIComponent(id)}`, s),
    deleteSponsor: (id: string) => send<void>('DELETE', `/api/admin/sponsors/${encodeURIComponent(id)}`),
    /** Logo em data URL (PNG, JPEG ou WebP); null apaga. */
    setSponsorLogo: (id: string, image: string | null) => send<AdminSponsor>('PUT', `/api/admin/sponsors/${encodeURIComponent(id)}/logo`, { image }),
  },
  /** Lojas de ingressos de quem organiza (Shopify): o aviso de pedido pago de cada uma vira ingresso nos torneios. */
  ticketStores: {
    list: () => get<{ stores: TicketStore[]; canCreate: boolean; topics: string[] }>('/api/ticket-stores'),
    create: (input: TicketStoreInput) => send<TicketStore>('POST', '/api/ticket-stores', input),
    update: (id: string, input: TicketStoreInput) => send<TicketStore>('PUT', `/api/ticket-stores/${encodeURIComponent(id)}`, input),
    remove: (id: string) => send<void>('DELETE', `/api/ticket-stores/${encodeURIComponent(id)}`),
  },
  sponsors: (placement?: 'tournaments' | 'home') =>
    get<{ sponsors: PublicSponsor[]; contactUrl: string | null }>(`/api/sponsors${placement ? `?placement=${placement}` : ''}`),
  support: {
    info: () => get<SupportInfo>('/api/support'),
    supporters: () => get<Array<{ name: string; tier: SupporterTier }>>('/api/support/supporters'),
    pot: () => get<PotInfo>('/api/support/pot'),
    setPublic: (visible: boolean) => send<{ public: boolean }>('PUT', '/api/support/me', { public: visible }),
    /** Consulta agora, na Apoia.se, o apoio do e-mail da conta. */
    verifyApoiase: () =>
      send<{ isBacker: boolean; isPaidThisMonth: boolean; tier: SupporterTier | null; until: string | null }>('POST', '/api/support/apoiase/sync'),
  },
  tournaments: {
    list: () => get<{ tournaments: TournamentSummary[]; canCreate: boolean; organize: OrganizeLimits | null; canChamber?: boolean }>('/api/tournaments'),
    /** As salas do tempo (torneio simulado), que a lista comum não traz. Só para quem é do Time. */
    chambers: () => get<{ tournaments: TournamentSummary[]; canChamber?: boolean }>('/api/tournaments?chamber=1'),
    /** Sala do Tempo: os eventos simuláveis (só para quem é do Time). */
    chamberPresets: () => get<{ presets: ChamberPreset[]; botRooms: boolean; minPlayers: number; maxPlayers: number }>('/api/tournaments/chamber/presets'),
    createChamber: (input: ChamberInput) => send<TournamentDetail>('POST', '/api/tournaments/chamber', input),
    /** Torneio expresso: o campo de agora (decks do meta e a fração de cada um) e os torneios de quem pede. Só para o Time. */
    express: () => get<ExpressInfo>('/api/tournaments/express'),
    /** Abre e começa um torneio expresso (um por vez): devolve a página dele, já na rodada 1. */
    createExpress: (input: { deckId: string; rounds: number; name?: string }) => send<TournamentDetail>('POST', '/api/tournaments/express', input),
    /** Painel do meta: torneios encerrados no formato e nos últimos `days` dias (sem: todos). */
    meta: (q: { format?: FormatId; days?: number } = {}) =>
      get<TournamentMeta>(`/api/tournaments/meta?${new URLSearchParams({ ...(q.format ? { format: q.format } : {}), ...(q.days ? { days: String(q.days) } : {}) })}`),
    get: (id: string) => get<TournamentDetail>(`/api/tournaments/${encodeURIComponent(id)}`),
    /** Torneio privado: aceita o convite do link (a conta passa a ver o torneio e pode se inscrever). */
    acceptInvite: (id: string, code: string) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/invite/accept`, { code }),
    /** Torneio privado (quem gerencia): gera um link de convite novo; o antigo para de valer. */
    regenerateInvite: (id: string) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/invite/regenerate`),
    /** Torneio privado (quem gerencia): tira a pessoa do torneio (o acesso e, antes do início, a inscrição). */
    removeInvite: (id: string, userId: string) =>
      send<TournamentDetail>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/invites/${encodeURIComponent(userId)}`),
    /** Torneio privado em eliminação simples: o organizador monta a chave da primeira rodada (no lugar do sorteio). */
    saveBracket: (id: string, slots: Array<string | null>, sides?: boolean) =>
      send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/bracket`, { slots, ...(sides === undefined ? {} : { sides }) }),
    /** Desfaz a chave montada: a primeira rodada volta a ser sorteada no início. */
    resetBracket: (id: string) => send<TournamentDetail>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/bracket`),
    create: (t: TournamentInput) => send<TournamentDetail>('POST', '/api/tournaments', t),
    update: (id: string, t: TournamentInput) => send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}`, t),
    remove: (id: string) => send<void>('DELETE', `/api/tournaments/${encodeURIComponent(id)}`),
    register: (id: string, deckId: string) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/register`, { deckId }),
    /** Check-in (torneios com hora marcada; abre 30 min antes do início). */
    checkIn: (id: string) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/checkin`),
    /** Torneios em que a conta está em jogo agora (atalho da tela inicial). */
    me: () => get<{ entries: TournamentMine[] }>('/api/tournaments/me'),
    /** Cancela a inscrição ou, com o torneio em andamento, desiste. */
    leave: (id: string) => send<TournamentDetail>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/register`),
    /** `begin`: gera a rodada e já a inicia (sem ele, os jogadores marcam "Estou pronto" e o organizador inicia depois). */
    start: (id: string, begin = false) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/start`, { begin }),
    next: (id: string, begin = false) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/next`, { begin }),
    /** Liga ou desliga o início automático (ligar com a rodada gerada e à espera do start já a inicia). */
    setAuto: (id: string, on: boolean) => send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/auto`, { on }),
    /** Inicia a rodada atual: as salas de todas as mesas abrem ao mesmo tempo. */
    beginRound: (id: string) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/rounds/begin`),
    ready: (id: string, matchId: number, ready: boolean) =>
      send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/ready`, { ready }),
    /** `q` (Judge e organizador): busca os inscritos pelo e-mail ou pelo nome da conta, no servidor (`search`). */
    lobby: (id: string, q?: string) => get<TournamentLobby>(`/api/tournaments/${encodeURIComponent(id)}/lobby${q ? `?${new URLSearchParams({ q })}` : ''}`),
    /** Chat do lobby: as últimas mensagens (sem novidade, o navegador reaproveita a resposta pelo ETag). */
    chat: (id: string) => get<LobbyChat>(`/api/tournaments/${encodeURIComponent(id)}/chat`),
    /** Manda uma mensagem (o servidor censura palavrões) e devolve a conversa já com ela. */
    chatSend: (id: string, text: string) => send<LobbyChat>('POST', `/api/tournaments/${encodeURIComponent(id)}/chat`, { text }),
    /** Apaga uma mensagem: quem escreveu, um Judge ou o organizador. */
    chatRemove: (id: string, messageId: number) => send<LobbyChat>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/chat/${messageId}`),
    addJudge: (id: string, player: string) => send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/judges`, { player }),
    removeJudge: (id: string, userId: string) =>
      send<TournamentDetail>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/judges/${encodeURIComponent(userId)}`),
    addPrize: (id: string, prize: PrizeInput) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/prizes`, prize),
    updatePrize: (id: string, prizeId: number, prize: PrizeInput) =>
      send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/prizes/${prizeId}`, prize),
    removePrize: (id: string, prizeId: number) => send<TournamentDetail>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/prizes/${prizeId}`),
    /**
     * "Chamar o Judge": pausa a partida (um dos jogadores, o Judge ou o organizador). O jogador conta o motivo,
     * um texto e a linha do próprio histórico da jogada do problema (`logIndex`), tudo opcional.
     */
    call: (id: string, matchId: number, report?: { reason?: CallReason; details?: string; logIndex?: number }) =>
      send<{ callId: number }>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/call`, report ?? {}),
    /** O Judge (ou o organizador) aplica a derrota neste jogo ao jogador que desconectou e não voltou. */
    loss: (id: string, matchId: number, userId: string, note?: string) =>
      send<void>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/loss`, { userId, ...(note ? { note } : {}) }),
    /**
     * O Judge (ou o organizador) aplica a derrota neste jogo a um jogador por decisão dele, conectado ou não. O motivo
     * é obrigatório e fica nas ocorrências do torneio.
     */
    gameLoss: (id: string, matchId: number, userId: string, note: string) =>
      send<void>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/game-loss`, { userId, note }),
    /**
     * Derrota na partida inteira (match loss): o jogo em andamento termina e a série fecha a favor do oponente, com
     * os jogos que faltavam para ele. Motivo obrigatório, como em `gameLoss`.
     */
    matchLoss: (id: string, matchId: number, userId: string, note: string) =>
      send<void>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/match-loss`, { userId, note }),
    /**
     * O Judge (ou o organizador) define o vencedor de uma partida pendente sem jogo, mesmo com um dos jogadores
     * fora da sala. `noShow`: derrota por ausência (W.O.) de quem não entrou na sala (na segunda, sai do torneio).
     */
    decide: (id: string, matchId: number, winner: string, noShow: boolean, note?: string) =>
      send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/decide`, { winner, noShow, ...(note ? { note } : {}) }),
    /** W.O. de uma vez a todos os que ainda não entraram na sala nesta rodada (Judge ou organizador). */
    noShowAll: (id: string) => send<{ tables: number; players: number; removed: number }>('POST', `/api/tournaments/${encodeURIComponent(id)}/rounds/noshow`),
    /**
     * Voltar à sala de uma partida decidida, para ver como a mesa terminou: quem jogou recebe o assento de volta
     * (com o `token`); o Judge e o organizador, só a sala.
     */
    finalRoom: (id: string, matchId: number) =>
      send<{ roomId: string; token?: string }>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/final`),
    /** O chamado aberto da partida, para o painel do Judge (null = nenhum). */
    callInfo: (id: string, matchId: number) => get<{ call: JudgeCall | null }>(`/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/call`),
    /** O Judge (ou o organizador) retoma a partida, com o desfecho do chamado e o relato ao organizador. */
    resume: (id: string, matchId: number, note?: string, outcome?: CallOutcome) =>
      send<void>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/resume`, { note, outcome }),
    /** Modo manual do Judge: entra (pausa a partida) ou sai (a partida continua pausada até retomar). */
    manual: (id: string, matchId: number, on: boolean, note?: string) =>
      send<{ manual: { by: string; name: string; at: number } | null; actionCount: number }>(
        'POST',
        `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/manual`,
        { on, note },
      ),
    /** Todas as jogadas da partida em andamento, com o que cada jogador escolheu (Judge e organizador). */
    plays: (id: string, matchId: number) => get<JudgePlays>(`/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/plays`),
    /** Correção do Judge pelo lado de `player`: ferramenta manual (`op`) ou resposta no lugar dele (`action`). */
    judgeAction: (id: string, matchId: number, body: { seq: number; player: PlayerId; note: string; op?: ManualOp; action?: JudgeAnswer }) =>
      send<{ actionCount: number }>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/judge-action`, body),
    warn: (id: string, userId: string, reason: string, matchId?: number) =>
      send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/players/${encodeURIComponent(userId)}/warnings`, { reason, matchId }),
    revokeWarning: (id: string, warningId: number) =>
      send<TournamentDetail>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/warnings/${warningId}`),
    /** O organizador mantém no torneio quem atingiu o limite de warnings (destrava a próxima rodada). */
    keepPlayer: (id: string, userId: string) =>
      send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/players/${encodeURIComponent(userId)}/warnings/keep`),
    incidents: (id: string) => get<TournamentIncidents>(`/api/tournaments/${encodeURIComponent(id)}/incidents`),
    finish: (id: string) => send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/finish`),
    /** Placar da série [p1, p2] ([0, 0] apaga). */
    setScore: (id: string, matchId: number, wins: [number, number]) =>
      send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/result`, { wins }),
    /** Derrota dupla: os dois perdem (`dropBoth`: e saem do torneio). */
    doubleLoss: (id: string, matchId: number, dropBoth: boolean) =>
      send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/result`, { result: 'double', dropBoth }),
    drop: (id: string, userId: string) =>
      send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/players/${encodeURIComponent(userId)}/drop`),
    /** Desfaz a desistência (`restoreMatch`: a partida da rodada atual volta a ficar pendente). */
    reinstate: (id: string, userId: string, restoreMatch: boolean) =>
      send<TournamentDetail>('POST', `/api/tournaments/${encodeURIComponent(id)}/players/${encodeURIComponent(userId)}/reinstate`, { restoreMatch }),
    /** Libera a inscrição atrasada (para todos, ou só para o apelido `player`) ou a fecha. */
    lateEntry: (id: string, open: boolean, player?: string) =>
      send<TournamentDetail>('PUT', `/api/tournaments/${encodeURIComponent(id)}/late`, { open, player }),
    play: (id: string, matchId: number) => send<OnlineSeat>('POST', `/api/tournaments/${encodeURIComponent(id)}/matches/${matchId}/play`),
    /** Kit de divulgação (quem gerencia, com o torneio encerrado). */
    recap: (id: string) => get<TournamentRecap>(`/api/tournaments/${encodeURIComponent(id)}/recap`),
    /** Torneio com ingresso: o ingresso de quem vê (a página consulta enquanto espera a loja confirmar a compra). */
    ticket: (id: string) => get<TicketView>(`/api/tournaments/${encodeURIComponent(id)}/ticket`),
    /** "Tenho um código": o ingresso que alguém comprou a mais e repassou. */
    redeemTicket: (id: string, code: string) => send<TicketView>('POST', `/api/tournaments/${encodeURIComponent(id)}/ticket/redeem`, { code }),
    /** Para quem gerencia: os ingressos vendidos e a lista de convidados. */
    tickets: (id: string) => get<TicketAdmin>(`/api/tournaments/${encodeURIComponent(id)}/tickets`),
    addGuests: (id: string, emails: string) => send<TicketAdmin>('PUT', `/api/tournaments/${encodeURIComponent(id)}/guests`, { emails }),
    removeGuest: (id: string, email: string) => send<TicketAdmin>('DELETE', `/api/tournaments/${encodeURIComponent(id)}/guests?${new URLSearchParams({ email })}`),
    /** Ingresso por Pix: manda o comprovante (data URL; sem ele, só a chave muda) e a chave Pix de quem joga. */
    sendPix: (id: string, prizeKey: string, receipt: string | null) =>
      send<TicketView>('POST', `/api/tournaments/${encodeURIComponent(id)}/ticket/pix`, { prizeKey, ...(receipt ? { receipt } : {}) }),
    /** Para quem gerencia: aprova o pagamento por Pix ou o recusa (com o motivo). */
    decidePix: (id: string, userId: string, approve: boolean, note?: string) =>
      send<TicketAdmin>('POST', `/api/tournaments/${encodeURIComponent(id)}/pix/${encodeURIComponent(userId)}`, { approve, ...(note ? { note } : {}) }),
  },
  /** Tela "Apps conectados": tokens pessoais e apps vinculados (só com login). */
  tokens: {
    list: () => get<{ scopes: TokenScope[]; tokens: ConnectedToken[] }>('/api/tokens'),
    /** O texto do token vem só nesta resposta. */
    create: (name: string, scopes: TokenScope[]) => send<ConnectedToken & { token: string }>('POST', '/api/tokens', { name, scopes }),
    /** Revoga um token pessoal ou, se for um app, todos os tokens dele para a conta. */
    revoke: (id: string) => send<void>('DELETE', `/api/tokens/${encodeURIComponent(id)}`),
  },
  /** Tela de consentimento do OAuth (`/oauth/authorize?…`): `query` é a query da página, sem o `?`. */
  oauth: {
    consent: (query: string) => get<OAuthConsentInfo>(`/api/oauth/consent?${query}`),
    decide: (params: Record<string, string>, decision: 'allow' | 'deny') => send<{ redirect: string }>('POST', '/api/oauth/consent', { ...params, decision }),
  },
  /** Auditoria: replay e relatos de problemas (bugs) das partidas gravadas. */
  matches: {
    replay: (id: number) => get<Record<string, unknown>>(`/api/matches/${id}/replay`),
    /** Replay embutido (`/replay/<id>?t=`): o link assinado é a credencial. Vem com as cartas usadas e as origens dos parceiros. */
    embedReplay: (id: number, token: string) =>
      get<{ replay: Record<string, unknown>; cards: ApiCard[]; origins: string[] }>(`/api/replay/${id}?t=${encodeURIComponent(token)}`),
    report: (id: number, form: ReportForm) => send<MatchReport>('POST', `/api/matches/${id}/report`, form),
  },
  /** Bot do Time: os decks do meta (guia e perfil), as correções (marcações de jogadas e notas) e a caixa de correções. */
  bot: {
    profiles: () => get<{ decks: MetaDeckInfo[] }>('/api/bot/profiles'),
    /** `leader`: num deck que não é do meta, o perfil do deck do meta com o mesmo Líder. */
    profile: (id: string, leader?: string) =>
      get<MetaDeckInfo & { profile: DeckProfile | null; guide: string | null; leaders?: Record<string, GuideLeader>; cards?: CardData[] }>(
        `/api/bot/profiles/${encodeURIComponent(id)}${leader ? `?leader=${encodeURIComponent(leader)}` : ''}`,
      ),
    /** Salva o guia (markdown) e/ou o perfil (JSON; o servidor confere); null volta ao arquivo. Só admin. */
    saveProfile: (id: string, patch: { guide?: string | null; profile?: unknown }) =>
      send<MetaDeckInfo & { profile: DeckProfile | null; guide: string | null }>('PUT', `/api/bot/profiles/${encodeURIComponent(id)}`, patch),
    /** O deck provável de um Líder (D2): o bot do navegador deduz a mão do oponente por ele. */
    handGuess: (leader: string) => get<{ guess: DeckGuess | null }>(`/api/bot/hand-guess?leader=${encodeURIComponent(leader)}`),
    /** O agente fora da partida está ligado neste servidor. */
    agent: () => get<{ enabled: boolean }>('/api/bot/agent'),
    /** Agente: o guia vira um rascunho de perfil com as justificativas (não salva). Só admin. */
    generateProfile: (id: string) => send<{ profile: DeckProfile; why: Record<string, string> }>('POST', `/api/bot/profiles/${encodeURIComponent(id)}/generate`, {}),
    /** Agente: a partida do bot comparada com o guia do deck. Só admin. */
    reviewMatch: (matchId: number) => send<{ deckId: string | null; review: string }>('POST', `/api/bot/matches/${matchId}/review`, {}),
    feedback: (matchId: number, form: { level?: BotLevel; rating?: number; comment?: string; marks?: FeedbackMark[]; report?: string }) =>
      send<{ ids: number[]; reportId: number | null }>('POST', '/api/bot/feedback', { matchId, ...form }),
    /** Relatórios das partidas (`used`: false = só os ainda não usados). */
    reports: (used?: boolean) => get<{ reports: BotReportItem[] }>(`/api/bot/reports${used === undefined ? '' : `?used=${used ? 1 : 0}`}`),
    /** Marca (ou desmarca) um relatório como já usado para melhorar o bot. Só admin. */
    setReportUsed: (id: number, used: boolean) => send<BotReportItem>('PUT', `/api/bot/reports/${id}`, { used }),
    /** O pacote para o Claude: os relatórios, o guia e o perfil dos decks e os replays (markdown). */
    reportPackage: (ids: number[]) => get<{ filename: string; content: string }>(`/api/bot/reports/package?ids=${ids.join(',')}`),
    feedbackSummary: () => get<{ decks: FeedbackDeckSummary[] }>('/api/bot/feedback/summary'),
    /** Placar do Bot do Time contra o Time nos últimos `days` dias (D18). Só o Dev. */
    scoreboard: (days = 30) => get<BotScoreboard>(`/api/bot/scoreboard?days=${days}`),
  },
  /** Rotina do meta (só o Dev): o pacote semanal e a revisão dos rascunhos de guia. */
  meta: {
    packs: () => get<MetaPackStatus>('/api/meta-pack'),
    runPack: () => send<{ id: string }>('POST', '/api/meta-pack/run', {}),
    guides: () => get<{ guides: GuideReview[] }>('/api/meta-guides'),
    saveGuide: (id: string, patch: { answers?: Record<string, string>; notes?: string | null; reviewed?: boolean }) =>
      send<GuideReview>('PUT', `/api/meta-guides/${encodeURIComponent(id)}`, patch),
  },
  reports: {
    list: (opts: { tournament?: string; status?: 'open' | 'resolved' | 'all' } = {}) =>
      get<{ reports: MatchReport[] }>(
        `/api/reports?${new URLSearchParams({ ...(opts.tournament ? { tournament: opts.tournament } : {}), status: opts.status ?? 'open' })}`,
      ),
    resolve: (id: number, resolved: boolean, note?: string) => send<MatchReport>('PUT', `/api/reports/${id}`, { resolved, note }),
  },
  /** Mesas online do Yonko (todos contra todos): ver apps/server/src/yonko/. */
  yonko: {
    config: () => get<{ timeBankMs: number; abandonMs: number; seats: number; minPlayers: number }>('/api/yonko/config'),
    /** As mesas em que este navegador (ou conta) tem lugar, com o token: voltar depois de recarregar. */
    active: () => get<YonkoSeatRef[]>('/api/yonko/active'),
    create: (deckId: string, rules: TableRules) => send<YonkoSeatRef>('POST', '/api/yonko/tables', { deckId, rules }),
    join: (code: string, deckId: string) => send<YonkoSeatRef>('POST', '/api/yonko/tables/join', { code, deckId }),
    deck: (id: string, t: string, deckId: string) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/deck`, { t, deckId }),
    ready: (id: string, t: string, ready: boolean) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/ready`, { t, ready }),
    rules: (id: string, t: string, rules: TableRules) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/rules`, { t, rules }),
    bot: (id: string, t: string, seat?: number) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/bot`, { t, ...(seat !== undefined ? { seat } : {}) }),
    clear: (id: string, t: string, seat: number) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/clear`, { t, seat }),
    start: (id: string, t: string) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/start`, { t }),
    action: (id: string, t: string, seq: number, action: Action) =>
      send<{ ok: true; actionCount: number }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/action`, { t, seq, action }),
    reopen: (id: string, t: string) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/reopen`, { t }),
    leave: (id: string, t: string) => send<{ ok: true }>('POST', `/api/yonko/tables/${encodeURIComponent(id)}/leave`, { t }),
    /** `reopen`: o app reabre o canal que caiu (o monitoramento conta como reconexão, e não como volta à mesa). */
    eventsUrl: (id: string, t: string, reopen?: SseReopen) =>
      `/api/yonko/tables/${encodeURIComponent(id)}/events?t=${encodeURIComponent(t)}${reopen ? `&r=${reopen}` : ''}`,
  },
  online: {
    config: () => get<{ timeBankMs: number; botRooms: boolean }>('/api/online/config'),
    active: () => get<ActiveRoom[]>('/api/online/active'),
    /** Contadores do menu; a consulta também conta este navegador como conectado. */
    stats: () => get<OnlineStats>('/api/online/stats'),
    /** Treino contra o bot transmitido: o servidor joga pelo bot e a partida aparece em "Assistir" (exige login). */
    botRoom: (deckId: string, botDeckId: string, mode: PlayMode, first?: PlayerId, level?: BotLevel, personality?: BotPersonality) =>
      send<{ roomId: string; token: string }>('POST', '/api/online/bot', {
        deckId,
        botDeckId,
        ...mode,
        ...(first !== undefined ? { first } : {}),
        ...(level ? { level } : {}),
        ...(personality ? { personality } : {}),
      }),
    live: () => get<{ rooms: LiveRoom[]; hands: boolean }>('/api/online/live'),
    byCode: (code: string) => get<LiveRoom>(`/api/online/watch/${encodeURIComponent(code)}`),
    room: (roomId: string) => get<LiveRoom>(`/api/online/rooms/${encodeURIComponent(roomId)}`),
    /** Decks dos dois jogadores (painel de decklist de quem transmite): a mesma permissão de "Ver mãos". */
    decks: (roomId: string) => get<RoomDecks>(`/api/online/rooms/${encodeURIComponent(roomId)}/decks`),
    /** O deck de quem joga (só o do próprio assento, pelo token): painel de decklist da mesa. */
    myDeck: (roomId: string, token: string) =>
      get<RoomDecks>(`/api/online/rooms/${encodeURIComponent(roomId)}/my-deck?t=${encodeURIComponent(token)}`),
    watchUrl: (roomId: string, hands: boolean, judge = false, reopen?: SseReopen) => {
      const query = [judge ? 'judge=1' : hands ? 'hands=1' : '', reopen ? `r=${reopen}` : ''].filter(Boolean).join('&');
      return `/api/online/rooms/${roomId}/watch${query ? `?${query}` : ''}`;
    },
    /** Atraso com que a conta assiste vendo as mãos (perfil Streamer, Organizador ou Admin). */
    handsDelay: () => get<HandsDelay>('/api/online/hands-delay'),
    setHandsDelay: (delayS: number) => send<HandsDelay>('PUT', '/api/online/hands-delay', { delayS }),
    /** `showHands`: libera as mãos dos jogadores para quem transmite (streamer, com atraso). */
    createRoom: (deckId: string, mode: PlayMode, showHands = false) =>
      send<{ roomId: string; code: string; token: string }>('POST', '/api/online/rooms', { deckId, ...mode, ...(showHands ? { showHands } : {}) }),
    joinRoom: (code: string, deckId: string) => send<{ roomId: string; token: string }>('POST', '/api/online/rooms/join', { code, deckId }),
    /** `leader` (só casual): Líder do oponente desejado no primeiro minuto. */
    enqueue: (deckId: string, format: FormatId, queue: QueueKind, leader?: string | null) =>
      send<{ ticket: string }>('POST', '/api/online/queue', { deckId, format, queue, ...(leader ? { leader } : {}) }),
    /** Líderes que dá para escolher na fila casual do formato (e quantos estão na fila com cada um). */
    leaders: (format: FormatId) => get<QueueLeader[]>(`/api/online/leaders?format=${encodeURIComponent(format)}`),
    poll: (ticket: string) => get<QueuePoll>(`/api/online/queue/${encodeURIComponent(ticket)}`),
    cancel: (ticket: string) => send<void>('DELETE', `/api/online/queue/${encodeURIComponent(ticket)}`),
    /** Sai da fila ao fechar a página (vai mesmo com a página fechando). */
    leaveQueue: (ticket: string) =>
      fetch(`/api/online/queue/${encodeURIComponent(ticket)}`, { method: 'DELETE', keepalive: true }).catch(() => undefined),
    act: (roomId: string, t: string, seq: number, action: Action) =>
      send<{ ok: true; actionCount: number }>('POST', `/api/online/rooms/${roomId}/action`, { t, seq, action }),
    emote: (roomId: string, t: string, emote: string) => send<void>('POST', `/api/online/rooms/${roomId}/emote`, { t, emote }),
    /** Mensagem do chat da partida (o servidor censura palavrões antes de repassar). */
    chat: (roomId: string, t: string, text: string) => send<void>('POST', `/api/online/rooms/${roomId}/chat`, { t, text }),
    /** Mensagem do chat de quem assiste (exige login; quem joga a partida não escreve). Devolve a mensagem como ficou. */
    spectatorChat: (roomId: string, text: string) => send<SpectatorMessage>('POST', `/api/online/rooms/${roomId}/spectator-chat`, { text }),
    /** O app saiu da tela ou voltou (decide se a vez que chega vira notificação). Vai mesmo com a página fechando. */
    focus: (roomId: string, t: string, visible: boolean) =>
      fetch(`/api/online/rooms/${roomId}/focus`, {
        method: 'POST',
        keepalive: true,
        headers: { 'content-type': 'application/json', 'x-deck-owner': ownerToken() },
        body: JSON.stringify({ t, visible }),
      }).catch(() => undefined),
    /**
     * Sinal de vida do jogador (ele tocou na tela): numa partida de torneio, quem não dá sinal na própria vez
     * por `inactiveMs` fica ausente por inatividade.
     */
    activity: (roomId: string, t: string) =>
      fetch(`/api/online/rooms/${roomId}/activity`, {
        method: 'POST',
        keepalive: true,
        headers: { 'content-type': 'application/json', 'x-deck-owner': ownerToken() },
        body: JSON.stringify({ t }),
      }).catch(() => undefined),
    /** Lançamento do dado do sorteio (velocidade em larguras/alturas da mesa por segundo). */
    dice: (roomId: string, t: string, vx: number, vy: number) => send<void>('POST', `/api/online/rooms/${roomId}/dice`, { t, vx, vy }),
    /** Pede revanche; com `deckId`, troca o próprio deck para ela. */
    rematch: (roomId: string, t: string, deckId?: string) => send<void>('POST', `/api/online/rooms/${roomId}/rematch`, { t, ...(deckId ? { deckId } : {}) }),
    leave: (roomId: string, t: string) => send<void>('POST', `/api/online/rooms/${roomId}/leave`, { t }),
    replay: (roomId: string) => get<Record<string, unknown>>(`/api/online/rooms/${roomId}/replay`),
    eventsUrl: (roomId: string, t: string, reopen?: SseReopen) => `/api/online/rooms/${roomId}/events?t=${encodeURIComponent(t)}${reopen ? `&r=${reopen}` : ''}`,
  },
};

/** Atraso de quem assiste vendo as mãos (ver apps/server/src/online/hands-delay.ts). */
export interface HandsDelay {
  /** Atraso escolhido, em segundos (0 a 600). */
  delayS: number;
  /** Mínimo que vale fora dos torneios com mãos ao vivo (s). */
  minDelayS: number;
}

// ------------------------------------------------------------------ online

export type QueueKind = 'casual' | 'ranked';

export interface OnlineSeat {
  roomId: string;
  token: string;
}

/** Espectador: assiste a uma sala (com as mãos à mostra, se for streamer ou admin). */
export interface WatchTarget {
  roomId: string;
  hands: boolean;
  /** Judge do torneio (ou organizador): entra na sala vendo as duas mãos ao vivo, retoma a partida pausada e dá warnings. */
  judge?: boolean;
}

/** Mensagem do chat de quem assiste (apps/server/src/online/room.ts: `SpectatorMessage`), já censurada pelo servidor. */
export interface SpectatorMessage {
  /** Único e crescente na sala: junta o que chega duas vezes e põe a conversa em ordem. */
  id: number;
  userId: string;
  name: string;
  crew: CrewBadge | null;
  text: string;
  /** Quando foi escrita (ms, relógio do servidor). */
  at: number;
}

export type RoomQueue = 'private' | QueueKind | 'bot' | 'tournament';

export interface ActiveRoom extends OnlineSeat {
  status: 'waiting' | 'playing';
  queue: RoomQueue;
  code: string | null;
  /** Mesa de torneio: de qual torneio é (dá para jogar dois torneios ao mesmo tempo). */
  tournamentId?: string;
}

/** Partida na lista "Assistir". */
export interface LiveRoom {
  id: string;
  /** Quem pede joga esta partida (só na lista "Assistir"): não dá para vê-la com as mãos. */
  mine?: boolean;
  queue: RoomQueue;
  format: PlayFormat;
  /** Aceita cartas de spoiler (sala privada, treino contra o bot e torneio; ausente nas filas). */
  spoilers?: boolean;
  /** Com spoilers, a coleção aceita ("Standard + EB05"); servidores antigos não mandam. */
  spoilerSet?: string | null;
  /** No Selado, a coleção dos boosters. */
  sealedSet?: string | null;
  /** Sala de decks de Draft: o pod. */
  sealedPod?: string | null;
  status: 'playing' | 'finished';
  players: Array<{
    name: string;
    leader: string;
    leaderName: string | null;
    leaderImage: string | null;
    colors: string[];
    tier: string;
    bounty: number;
    bot: boolean;
    life: number;
    hand: number;
  }>;
  turn: number;
  spectators: number;
  /** As mãos dos jogadores podem aparecer para quem transmite (torneio ou sala privada liberada). */
  handsAllowed?: boolean;
  /** As mãos podem aparecer ao vivo, sem o atraso mínimo (torneio em que o organizador liberou). */
  handsLive?: boolean;
  createdAt: number;
  /** Jogo de uma partida de torneio. */
  tournament: { id: string; name: string; round: number; label: string; game: number; bestOf: number } | null;
}

/** Decks dos jogadores de uma sala, com as cartas usadas (painel de decklist de quem transmite). */
export interface RoomDecks {
  /** O deck salvo de quem joga (`my-deck`), quando veio de um. */
  deckId?: string | null;
  players: Array<{ name: string; bot: boolean; deck: Omit<DeckList, 'id'> }>;
  cards: ApiCard[];
}

/** Contadores públicos do menu (só números). */
export interface OnlineStats {
  /** Pessoas no menu, jogando, na fila ou assistindo. */
  online: number;
  /** Partidas em andamento, por tipo de sala. */
  playing: Record<RoomQueue, number>;
  /** Salas privadas esperando o segundo jogador. */
  waiting: number;
  queue: Record<QueueKind, Record<FormatId, number>>;
  spectators: number;
}

export type QueuePoll =
  /** `leaderWait`: quanto falta para a escolha de Líder (`wantLeader`) expirar; 0 = qualquer oponente. */
  | { status: 'waiting'; waited: number; players: number; wantLeader?: string | null; leaderWait?: number }
  | { status: 'matched'; roomId: string; token: string };

/** Líder que dá para escolher como oponente na fila casual. */
export interface QueueLeader {
  id: string;
  name: string;
  imageUrl: string | null;
  colors: string[];
  /** Jogadores na fila casual do formato com este Líder agora. */
  queue: number;
}

export interface OnlineRoomInfo {
  id: string;
  code: string | null;
  queue: RoomQueue;
  format: PlayFormat;
  /** Aceita cartas de spoiler (sala privada, treino contra o bot e torneio; ausente nas filas). */
  spoilers?: boolean;
  /** Com spoilers, a coleção aceita ("Standard + EB05"); servidores antigos não mandam. */
  spoilerSet?: string | null;
  /** No Selado, a coleção dos boosters. */
  sealedSet?: string | null;
  /** Sala de decks de Draft: o pod. */
  sealedPod?: string | null;
  /** Jogo de uma partida de torneio; `score`: placar da série antes deste jogo, na ordem dos assentos. */
  tournament: {
    id: string;
    name: string;
    round: number;
    label: string;
    matchId: number;
    game: number;
    bestOf: number;
    score: number[];
    /** O assento que levou a derrota na partida inteira pelo Judge (match loss): a série acabou com este jogo. */
    matchLoss?: PlayerId;
    /** Oponente desconectado há tanto tempo (ms): a mesa avisa quem ficou para chamar o Judge (servidores antigos não mandam). */
    awayNoticeMs?: number;
    /** Derrota automática do desconectado, na própria vez, marcada pelo organizador (ms); null = só o Judge ou o organizador decide. */
    abandonMs?: number | null;
    /** Tempo sem mexer em nada, na própria vez, até o jogador contar como ausente por inatividade (ms). */
    inactiveMs?: number | null;
  } | null;
  /**
   * Partida de torneio: o jogador ausente por inatividade agora (o assento e há quanto tempo está sem mexer em
   * nada, em ms). O Judge e o organizador foram chamados para decidir a derrota.
   */
  idle?: { seat: PlayerId; ms: number } | null;
  status: 'waiting' | 'playing' | 'finished';
  /** Seu assento; null = você está assistindo. */
  you: PlayerId | null;
  /** `awayMs`: há quanto tempo o jogador está sem conexão (ms, na hora em que o estado saiu do servidor); null ou ausente = conectado. */
  players: Array<{
    name: string;
    userId?: string | null;
    /** Bando do jogador (a mini logo na faixa do nome); servidores antigos não mandam. */
    crew?: CrewBadge | null;
    bounty: number;
    tier: string;
    leader: string;
    connected: boolean;
    awayMs?: number | null;
    bot: boolean;
    apprentice?: boolean;
  }>;
  spectators: number;
  /** `hold`: por quantos ms (a partir deste estado) o tempo do jogador da vez ainda fica parado pela animação da última jogada. */
  clock: { remaining: [number, number]; running: PlayerId | null; total: number; awaySince: number | null; paused?: boolean; hold?: number };
  /** Partida de torneio pausada por um chamado de Judge (`by`: assento que chamou; null = o Judge/organizador). */
  pause?: { by: PlayerId | null; at: number } | null;
  /** Modo manual do Judge: quem está corrigindo a mesa (a partida fica pausada). */
  manual?: { name: string; at: number } | null;
  /** `error`: texto em português; mostrar com `errorMessage(result, …)`, que traduz `errorCode`. */
  result: {
    matchId: number | null;
    bounty: Array<{ before: number | null; after: number | null }> | null;
    error?: string;
    errorCode?: string;
  } | null;
  rematch: [boolean, boolean];
  /** Treino contra o bot: o nível do bot do servidor (servidores antigos não mandam). */
  botLevel?: BotLevel;
  /** Treino contra o bot: o estilo do bot (ausente = equilibrado). */
  botPersonality?: BotPersonality;
  /** Treino contra o bot: o deck que o bot joga (relatório do Bot do Time). */
  botDeckId?: string | null;
  botDeckName?: string | null;
  /** Atraso da mesa desta conexão em ms (quem vê as mãos); 0 ou ausente = ao vivo. */
  delay?: number;
  /** As mãos dos jogadores podem aparecer para quem transmite (torneio ou sala privada liberada). */
  handsAllowed?: boolean;
  /** As mãos podem aparecer ao vivo, sem o atraso mínimo (torneio em que o organizador liberou). */
  handsLive?: boolean;
}

// ------------------------------------------------------------------ torneios

export type TournamentStructure = 'swiss' | 'single';
export type TournamentStatus = 'registration' | 'running' | 'finished';
/** Não há empate no One Piece TCG. */
export type TournamentResult = 'p1' | 'p2';

/** Chaves do dicionário (mostrar com `t(STRUCTURE_LABEL[s])`). */
export const STRUCTURE_LABEL: Record<TournamentStructure, MessageKey> = { swiss: 'labels.structure.swiss', single: 'labels.structure.single' };
export const TOURNAMENT_STATUS_LABEL: Record<TournamentStatus, MessageKey> = {
  registration: 'labels.tourStatus.registration',
  running: 'labels.tourStatus.running',
  finished: 'labels.tourStatus.finished',
};

export interface TournamentInput {
  name: string;
  description: string;
  /** Standard, EGB ou Livre (vale tudo, inclusive as banidas). */
  format: PlayFormat;
  /** Aceita cartas de spoiler, ainda não lançadas (o Livre sempre aceita). */
  spoilers: boolean;
  structure: TournamentStructure;
  /** Rodadas do suíço: null = calculado pelo número de inscritos no início. */
  rounds: number | null;
  /** Partidas do suíço: melhor de 1 ou de 3. */
  swissBestOf: number;
  /** Suíço: quantos vão para a eliminatória no fim (null = sem top cut). */
  topCut: number | null;
  /** Eliminatória: melhor de 3 / de 5 a partir da fase com estas vagas (8 = quartas; null = nunca). */
  bo3From: number | null;
  bo5From: number | null;
  maxPlayers: number | null;
  /** ISO. Com `checkIn`, o torneio começa sozinho nesta hora. */
  startsAt: string | null;
  /** Check-in 30 min antes e tolerância por rodada iniciada (W.O. automático). */
  checkIn: boolean;
  /** Com check-in: o torneio começa sozinho na hora marcada (para quando o organizador não está presente). */
  autoStart: boolean;
  /** Quem transmite (Streamer, Organizador e Admin) pode mostrar as mãos dos jogadores ao vivo, sem o atraso mínimo de 1 min. */
  liveHands: boolean;
  /** Warnings que um jogador pode receber antes de o organizador ter de decidir a eliminação (null = sem regra). */
  maxWarnings: number | null;
  /** Minutos desconectado, na própria vez, até a derrota automática no jogo (1 a 30); null = só o Judge ou o organizador decide. */
  disconnectMin: number | null;
  /** Minutos para entrar na sala em cada rodada (1 a 60). */
  toleranceMin: number;
  /** Relógio de cada jogador em cada jogo, em minutos (5 a 60; padrão 20). */
  clockMin?: number;
  /** Torneio privado: fora das listas; só vê e entra quem aceitou o convite (o link que o organizador copia). */
  private?: boolean;
  /** Disputa de 3º lugar: os perdedores das semifinais jogam entre si na rodada da final. */
  thirdPlace?: boolean;
  /** Na eliminatória, o cabeça de chave mais alto escolhe se joga primeiro ou segundo no jogo 1 de cada série. */
  seedChoice?: boolean;
  /** Só admin: prêmio anunciado e loja patrocinadora. */
  prize?: string | null;
  sponsorId?: string | null;
  /** A inscrição e o lobby são só para quem tem ingresso ou está na lista de convidados. */
  ticketed?: boolean;
  /** Loja de ingressos do organizador (null = só a lista de convidados). */
  ticketStoreId?: string | null;
  /** Link da página do produto do ingresso na loja (ou o número da variante). */
  ticketProduct?: string | null;
  /** Ingresso pago por Pix (sem loja): a chave Pix que recebe; vazio = não é por Pix. */
  ticketPixKey?: string | null;
  /** Valor do ingresso por Pix, como digitado ("25,00"); vazio = não informado. */
  ticketPixPrice?: string | null;
}

/** O que o torneio com ingresso mostra a todos. */
export interface TournamentTicket {
  /** Nome do produto na loja (null = não se sabe, ou torneio só com lista de convidados). */
  title: string | null;
  /** Página do produto na loja. */
  url: string | null;
  store: string | null;
  /** Dá para comprar pelo site (loja e produto definidos). */
  online: boolean;
  /** Ingresso pago por Pix e conferido pelo organizador; `price` em centavos (null = não informado). Servidores antigos não mandam. */
  pix?: { price: number | null } | null;
}

export type PixStatus = 'pending' | 'approved' | 'rejected';

/** O pagamento por Pix de quem vê o torneio. */
export interface MyPix {
  status: PixStatus;
  /** Chave Pix da pessoa, para receber um prêmio. */
  prizeKey: string | null;
  /** Motivo da recusa. */
  note: string | null;
  sentAt: string;
  decidedAt: string | null;
}

/** O ingresso de quem vê o torneio. */
export interface MyTicket {
  /** Pode se inscrever e abrir o lobby: tem ingresso ou está na lista de convidados. */
  has: boolean;
  guest: boolean;
  /** É quem criou o torneio: joga sem ingresso (servidores antigos não mandam). */
  organizer?: boolean;
  /** Códigos dos ingressos que a conta comprou a mais, para repassar. */
  spare: string[];
  /** Link de compra que já leva a conta (null = sem login, ou torneio sem loja). */
  buyUrl: string | null;
  /** Ingresso por Pix, para quem está logado: a chave que recebe o pagamento (null = não é por Pix). */
  pixKey?: string | null;
  /** O pagamento por Pix de quem vê (null = ainda não mandou). */
  pix?: MyPix | null;
}

export interface TicketView {
  ticket: TournamentTicket | null;
  myTicket: MyTicket | null;
}

/** Loja de ingressos de um organizador (Shopify). */
export interface TicketStore {
  id: string;
  name: string;
  domain: string;
  /** O segredo dos avisos já foi informado (o valor nunca volta do servidor). */
  hasSecret: boolean;
  /** Último aviso da loja com assinatura válida (null = a loja ainda não avisou nada). */
  lastEventAt: string | null;
  lastTopic: string | null;
  /** Caminho do aviso (webhook) desta loja, a colar no admin do Shopify depois do endereço do site. */
  webhookPath: string;
  /** Torneios que usam a loja. */
  tournaments: number;
}

export interface TicketStoreInput {
  name: string;
  domain: string;
  /** Vazio = mantém o que já está gravado. */
  secret?: string;
}

export type TicketState = 'revoked' | 'used' | 'usedElsewhere' | 'held' | 'spare';

/** Para quem gerencia o torneio: os ingressos do produto e a lista de convidados. */
export interface TicketAdmin {
  store: { id: string; name: string; hasSecret: boolean; lastEventAt: string | null } | null;
  counts: { sold: number; used: number; held: number; spare: number; revoked: number };
  tickets: Array<{ code: string | null; orderName: string; email: string | null; state: TicketState; holderName: string | null; createdAt: string }>;
  guests: Array<{ email: string; addedAt: string }>;
  maxGuests: number;
  /** Inscritos com o ingresso reembolsado depois do início: continuam na chave até o organizador decidir. */
  revokedPlayers: Array<{ userId: string; name: string; dropped: boolean }>;
  /** Ingresso por Pix: a chave que recebe e o valor (centavos); null = o ingresso não é por Pix. Servidores antigos não mandam. */
  pix?: { key: string; price: number | null } | null;
  /** Os pagamentos por Pix: os que esperam primeiro. */
  pixPayments?: PixPaymentAdmin[];
}

/** Um pagamento por Pix, para quem gerencia: o comprovante e a chave do jogador para a premiação. */
export interface PixPaymentAdmin {
  userId: string;
  /** Apelido público (null = conta sem perfil). */
  name: string | null;
  status: PixStatus;
  prizeKey: string | null;
  note: string | null;
  sentAt: string;
  decidedAt: string | null;
  /** Está inscrito no torneio. */
  registered: boolean;
  /** Endereço do comprovante (abre numa aba nova; o PDF é baixado). */
  receiptUrl: string | null;
  receiptPdf: boolean;
}

export interface TournamentSummary {
  id: string;
  name: string;
  format: PlayFormat;
  /** Aceita cartas de spoiler (servidores antigos não mandam). */
  spoilers?: boolean;
  /** Com spoilers, a coleção aceita ("Standard + EB05"); servidores antigos não mandam. */
  spoilerSet?: string | null;
  /** No Selado, a coleção dos boosters. */
  sealedSet?: string | null;
  /** Sala de decks de Draft: o pod. */
  sealedPod?: string | null;
  structure: TournamentStructure;
  topCut: number | null;
  status: TournamentStatus;
  round: number;
  totalRounds: number | null;
  players: number;
  maxPlayers: number | null;
  startsAt: string | null;
  checkIn: boolean;
  autoStart?: boolean;
  checkInOpensAt: string | null;
  organizerName: string | null;
  /** Você está inscrito. */
  registered: boolean;
  /** A inscrição e o lobby são só para quem tem ingresso (servidores antigos não mandam). */
  ticketed?: boolean;
  /** Selo do antigo torneio do time (Torneio da Tripulação): só os torneios de antes o têm. */
  official: boolean;
  prize: string | null;
  sponsor: PublicSponsor | null;
  /** Torneio privado: só aparece na lista de quem pode vê-lo (servidores antigos não mandam). */
  private?: boolean;
  /** Sala do Tempo (torneio simulado do Time) e o tamanho do evento simulado. */
  chamber?: boolean;
  chamberSize?: number | null;
}

/** Sala do Tempo: um evento simulável (preset de `data/chamber`), com o deck que o bot joga por cada Líder. */
export interface ChamberPreset {
  id: string;
  name: string;
  description: string;
  format: PlayFormat;
  spoilers: boolean;
  spoilerSet: string | null;
  players: number;
  rounds: number | null;
  topCut: number | null;
  bo3From: number | null;
  bo5From: number | null;
  leaders: ChamberLeaderInfo[];
  /** Decks prontos válidos no formato entre os quais a fatia "outros" sorteia. */
  others: number;
}

export interface ChamberLeaderInfo {
  leader: string;
  leaderName: string | null;
  leaderImage?: string | null;
  colors: string[];
  /** Fração dos jogadores do evento (0..1). */
  share: number;
  /** Deck que o bot joga por este Líder (null = nenhum deck pronto válido: vira "outros"). */
  deckId: string | null;
  deckName: string | null;
  /** O deck é do grupo "Decks do meta" (guia e perfil do Bot do Time). */
  meta: boolean;
  /** Virtuais com este Líder (depois do início). */
  count?: number;
}

/** Sala do Tempo na página do torneio. */
export interface ChamberInfo {
  preset: string;
  /** Torneio expresso: o servidor inicia e gera as rodadas sozinho (servidores antigos não mandam). */
  express?: boolean;
  presetName: string;
  description: string;
  presetMissing: boolean;
  size: number | null;
  virtuals: number;
  botRooms: boolean;
  /** Decks prontos válidos no formato entre os quais a fatia "outros" sorteia. */
  otherDecks: number;
  leaders: ChamberLeaderInfo[];

  others: Array<{ leader: string; leaderName: string | null; colors: string[]; count: number }>;
}

/** Torneio expresso: um deck do meta no campo e a fração dos virtuais que o jogam. */
export interface ExpressDeck {
  deckId: string;
  deckName: string;
  leader: string;
  share: number;
}

/** Torneio expresso: um torneio de quem pede, com a campanha dele. */
export interface ExpressRun {
  id: string;
  name: string;
  status: TournamentStatus;
  round: number;
  rounds: number | null;
  /** Jogadores do evento (o jogador e os virtuais). */
  players: number | null;
  createdAt: string;
  finishedAt: string | null;
  deckName: string | null;
  leader: string | null;
  wins: number;
  losses: number;
  rank: number | null;
  /** O jogador abandonou antes do fim. */
  dropped: boolean;
}

export interface ExpressInfo {
  /** O treino contra o bot do servidor está ligado (sem ele, o torneio não abre). */
  botRooms: boolean;
  minRounds: number;
  maxRounds: number;
  field: {
    format: PlayFormat;
    spoilers: boolean;
    spoilerSet: string | null;
    /** De onde saiu a proporção: o meta global, o meta semanal, o top 8 dos torneios da semana ou partes iguais. */
    basis: 'global' | 'meta' | 'tournaments' | 'even';
    /** O pacote do meta de origem (o dia, AAAA-MM-DD); null = nenhum pacote ainda. */
    pack: string | null;
    decks: ExpressDeck[];
  };
  /** O em andamento primeiro; depois os encerrados, do mais novo para o mais antigo. */
  runs: ExpressRun[];
}

export interface ChamberInput {
  preset: string;
  name?: string;
  players?: number;
  rounds?: number | null;
  topCut?: number | null;
  bo3From?: number | null;
  bo5From?: number | null;
}

/** Torneio encerrado no painel do meta. */
export interface MetaEvent {
  id: string;
  name: string;
  format: PlayFormat;
  spoilers: boolean;
  official: boolean;
  finishedAt: string | null;
  players: number;
  /** 1º da classificação final (null = sem partidas decididas). */
  champion: { name: string; leader: string } | null;
}

/** Painel do meta dos torneios (só torneios encerrados; vitórias contam séries, sem bye nem espelho). */
export interface TournamentMeta {
  totals: { events: number; players: number; leaders: number; matches: number };
  latest: MetaEvent | null;
  recent: MetaEvent[];
  upcoming: Array<{
    id: string;
    name: string;
    format: PlayFormat;
    spoilers: boolean;
    /** Com spoilers, a coleção aceita ("Standard + EB05"); servidores antigos não mandam. */
    spoilerSet?: string | null;
    official: boolean;
    prize: string | null;
    status: 'registration' | 'running';
    startsAt: string | null;
    players: number;
    maxPlayers: number | null;
  }>;
  leaders: Array<{ leader: string; entries: number; share: number; wins: number; losses: number; titles: number }>;
  players: Array<{ name: string; events: number; titles: number; wins: number; losses: number; leader: string }>;
  cards: Record<string, CardInfo>;
}

/** Limites de quem organiza: só Organizador e Admin criam torneios (sem cota). */
export interface OrganizeLimits {
  kind: 'role';
  maxPlayers: number;
}

/** Loja patrocinadora (o que o site mostra). */
export interface PublicSponsor {
  id: string;
  name: string;
  url: string | null;
  offer: string | null;
  placements: Array<'tournaments' | 'home'>;
  logoUrl: string | null;
}

export interface AdminSponsor extends PublicSponsor {
  startsAt: string | null;
  endsAt: string | null;
  sort: number;
  active: boolean;
}

export interface SponsorInput {
  name: string;
  url: string | null;
  offer: string | null;
  placements: Array<'tournaments' | 'home'>;
  startsAt: string | null;
  endsAt: string | null;
  sort: number;
}

/** Torneio em que a conta está em jogo agora (check-in aberto ou em andamento), para o atalho da tela inicial. */
export interface TournamentMine {
  id: string;
  name: string;
  status: TournamentStatus;
  startsAt: string | null;
  checkInOpensAt: string | null;
  checkedIn: boolean;
  round: number;
  label: string | null;
  /** Prazo para entrar na sala na rodada atual. */
  deadline: string | null;
  /** A rodada já foi iniciada pelo organizador (as salas abriram). */
  roundStarted?: boolean;
  match: {
    id: number;
    table: number;
    /** null = bye. */
    opponent: string | null;
    bestOf: number;
    game: number;
    result: TournamentResult | 'bye' | 'none' | 'loss' | null;
    winner: string | null;
    room: 'waiting' | 'playing' | 'finished' | null;
    /** Você marcou "Estou pronto". */
    ready?: boolean;
  } | null;
}

/** Warnings de um inscrito: a contagem é pública; os motivos só para o Judge, o organizador e o próprio jogador. */
export interface TournamentWarnings {
  count: number;
  max: number | null;
  limitReached: boolean;
  /** Para quem gerencia: atingiu o limite e falta decidir (manter ou eliminar). */
  pending: boolean;
  list: Array<{ id: number; reason: string; givenAt: string; round: number; byName: string; revoked: boolean }> | null;
}

/** Um lado de uma mesa do lobby. */
export interface LobbyPlayer {
  userId: string;
  name: string;
  leaderName: string | null;
  leaderImage: string | null;
  colors: string[];
  checkedIn: boolean;
  dropped: boolean;
  warnings: { count: number; max: number | null; pending: boolean } | null;
  /** Sala do Tempo: jogador virtual (o bot joga por ele). */
  virtual?: boolean;
}

export interface LobbyTable {
  id: number;
  table: number;
  /** Disputa de 3º lugar (servidores antigos não mandam). */
  third?: boolean;
  bestOf: number;
  wins: [number, number];
  game: number;
  result: TournamentResult | 'bye' | 'none' | 'loss' | null;
  winner: string | null;
  reportedBy: TournamentMatchInfo['reportedBy'];
  roomId: string | null;
  room: 'waiting' | 'playing' | 'finished' | null;
  /** Sala pausada por um chamado de Judge. */
  paused: boolean;
  /** A sala do último jogo da partida decidida ainda existe: quem a jogou (e o Judge) volta para ver como a mesa terminou. */
  finalRoom?: boolean;
  /** Só para o Judge e o organizador: o jogador ausente por inatividade agora (não mexe em nada, na própria vez) e desde quando. */
  idle?: { userId: string | null; since: string } | null;
  p1: LobbyPlayer & LobbySide;
  p2: (LobbyPlayer & LobbySide) | null;
  /** Chamado de Judge aberto (`byName` só para o Judge e o organizador). */
  call: { id: number; openedAt: string; byName: string | null; reason: CallReason | null } | null;
}

export interface LobbySide {
  ready: boolean;
  present: boolean;
  /**
   * Só para o Judge e o organizador: a rodada começou e o jogador ainda não entrou na sala (o check-in da
   * rodada 1 não conta aqui). É quem leva o W.O. dado à mão.
   */
  missing?: boolean;
  /** Só para o Judge e o organizador (null para os outros). */
  connected: boolean | null;
  remaining: number | null;
  running: boolean;
}

/** Lobby do torneio (`GET /api/tournaments/:id/lobby`). */
export interface TournamentLobby {
  id: string;
  name: string;
  status: TournamentStatus;
  round: number;
  label: string | null;
  stage: TournamentStage | null;
  roundAt: string | null;
  roundStartedAt: string | null;
  deadline: string | null;
  clockMs: number;
  startsAt: string | null;
  checkIn: boolean;
  autoStart: boolean;
  checkInOpen: boolean;
  checkedIn: number;
  roundComplete: boolean;
  /** O lobby tem chat (a Sala do Tempo não tem). */
  chat: boolean;
  viewer: { userId: string | null; manage: boolean; judge: boolean };
  judges: TournamentPlayerRef[];
  warningsPending: TournamentPlayerRef[];
  players: LobbyPlayer[];
  tables: LobbyTable[];
  pendingTables: number;
  readyTables: number;
  /** Derrotas por ausência (W.O.) que tiram o jogador do torneio. */
  noShowLimit?: number;
  /** Só para o Judge e o organizador: mesas e jogadores que levariam o W.O. dado de uma vez. */
  missing?: { tables: number; players: number };
  /** Mesas com um jogador ausente por inatividade, à espera da decisão do Judge ou do organizador (só eles recebem). */
  idles?: Array<{ matchId: number; table: number; roomId: string | null; since: string; name: string; names: string[] }>;
  /** A busca pedida (`q`): os inscritos achados pelo e-mail ou pelo nome da conta (o servidor não manda nenhum dos dois). */
  search?: { q: string; userIds: string[] } | null;
  /** Salas pedindo a presença do Judge agora (só o Judge e o organizador). */
  calls: Array<{ matchId: number; table: number; roomId: string | null; openedAt: string; names: string[]; reason: CallReason | null }>;
}

/** Mensagem do chat do lobby (já censurada pelo servidor). */
export interface LobbyChatMessage {
  id: number;
  userId: string;
  name: string;
  /** O papel de quem escreveu, na hora da mensagem. */
  role: 'organizer' | 'judge' | 'player';
  /** Bando de quem escreveu (a mini logo); servidores antigos não mandam. */
  crew?: CrewBadge | null;
  text: string;
  at: string;
}

/** Chat do lobby do torneio (`GET /api/tournaments/:id/chat`). */
export interface LobbyChat {
  /** Muda quando alguém escreve ou apaga. */
  rev: string;
  /**
   * A conta pode escrever (`ok`) ou por que não: sem login, não participa do torneio (só inscritos,
   * Judges e o organizador escrevem) ou o chat já fechou (um tempo depois do fim do torneio).
   */
  post: 'ok' | 'login' | 'participants' | 'closed';
  /** Pode apagar as mensagens dos outros (Judge e organizador); a própria, qualquer um apaga. */
  moderate: boolean;
  /** Tamanho máximo de uma mensagem. */
  max: number;
  messages: LobbyChatMessage[];
}

/** O motivo de quem chama o Judge (um toque). */
/** `disconnect`: o oponente desconectou e não voltou (o chamado do aviso da mesa). `misclick` só existe nos chamados antigos. */
export const CALL_REASONS = ['effect', 'choice', 'misclick', 'stuck', 'rules', 'conduct', 'disconnect', 'other'] as const;
export type CallReason = (typeof CALL_REASONS)[number];
/** O desfecho com que o Judge fecha o chamado; os de erro do app abrem o chamado de ajuste da plataforma. */
/**
 * `disconnect_back`: o Judge esperou o desconectado e a partida seguiu; `disconnect_loss`: aplicou a derrota no jogo (o chamado fecha sozinho);
 * `game_loss`/`match_loss`: aplicou a derrota no jogo ou na partida inteira por decisão dele (também fecham sozinhos).
 */
export const CALL_OUTCOMES = ['no_issue', 'misclick', 'app_fixed', 'app_unfixed', 'rules', 'conduct', 'disconnect_back', 'disconnect_loss', 'game_loss', 'match_loss', 'other'] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];
export const APP_OUTCOMES: readonly CallOutcome[] = ['app_fixed', 'app_unfixed'];

/** O chamado aberto da partida, para o painel do Judge. */
export interface JudgeCall {
  id: number;
  openedAt: string;
  byName: string;
  /** Chamado por um dos jogadores (e não pelo próprio Judge ou pelo organizador). */
  byPlayer: boolean;
  reason: CallReason | null;
  details: string | null;
  /** A jogada apontada (posição da ação, a mesma de `JudgePlay.count`) e o turno dela. */
  play: number | null;
  playTurn: number | null;
  /** Correções que o Judge já fez na mesa desde que o chamado abriu. */
  fixes: number;
}

/** Ocorrências do torneio: chamados de Judge (com o relato) e warnings. */
export interface TournamentIncidents {
  calls: Array<{
    id: number;
    matchId: number;
    roomId: string | null;
    game: number;
    openedByName: string;
    openedAt: string;
    resolvedByName: string | null;
    resolvedAt: string | null;
    note: string | null;
    reason: CallReason | null;
    details: string | null;
    play: number | null;
    playTurn: number | null;
    outcome: CallOutcome | null;
    /** O chamado de ajuste da plataforma (relato para Admin e Dev), quando o desfecho foi erro do app. */
    reportId: number | null;
    match: { round: number; table: number; names: Array<string | null> } | null;
  }>;
  warnings: Array<{
    id: number;
    userId: string;
    name: string;
    byName: string;
    givenAt: string;
    round: number;
    reason: string;
    revokedAt: string | null;
    match: { round: number; table: number; names: Array<string | null> } | null;
  }>;
  /** Modo manual do Judge: entrar/sair e correções, as mais recentes primeiro (`undo`: o desfazer, que só existe nos torneios antigos). */
  interventions?: Array<{
    id: number;
    matchId: number;
    game: number;
    role: 'admin' | 'dev' | 'organizer' | 'judge';
    /**
     * `loss`: derrota no jogo aplicada a um jogador desconectado (`payload`: `{ userId, name }`); `game_loss`: derrota no
     * jogo por decisão do Judge (`payload`: `{ userId, name, opponent }`, o motivo em `note`); `match_loss`: o mesmo, na
     * partida inteira (`payload` também com `wins`, o placar final da série na ordem p1, p2). `walkover`: W.O. dado à
     * mão a quem não entrou na sala (`payload`: `{ userId, name, opponent, removed }`); `winner`: vencedor definido
     * sem jogo (`payload`: `{ userId, name, winner, wins }`, com `name` de quem perdeu).
     */
    kind: 'manual_on' | 'manual_off' | 'undo' | 'judge_action' | 'loss' | 'game_loss' | 'match_loss' | 'walkover' | 'winner';
    payload: unknown;
    removedCount: number;
    note: string | null;
    at: string;
    byName: string;
    match: { round: number; table: number; names: Array<string | null> } | null;
  }>;
}

/** Uma jogada da partida, para o Judge (`count`: a posição da ação na partida). */
export interface JudgePlay {
  count: number;
  turn: number;
  player: PlayerId;
  /** A ação, com os uids reais (os de `JudgePlays.cards`). */
  action: Action;
  /** A pergunta aberta antes da ação (as opções que havia); null = o jogador agiu no próprio turno. */
  pending: Pending | null;
  /** Linhas do log que a ação gerou, com as secretas (o Judge vê tudo); `logFrom` = a posição da primeira. */
  lines: LogEntry[];
  logFrom: number;
  /** Resposta dada pelo Judge no lugar do jogador: o nome de quem respondeu. */
  by?: string;
  /** Milissegundos desde a jogada anterior (toque duplo: resposta vazia poucos centésimos depois). */
  sinceMs?: number;
}

/** As jogadas de uma partida, com os nomes e textos só das cartas citadas (nunca a seed). */
export interface JudgePlays {
  actionCount: number;
  names: [string, string];
  plays: JudgePlay[];
  /** A pergunta aberta agora (para responder no lugar do jogador, no modo manual). */
  pending: Pending | null;
  /** uid → número da carta. */
  cards: Record<string, string>;
  defs: Record<string, CardDef>;
  /**
   * Jogo gravado refeito no navegador: o motor recusou a jogada `count` (de `total`), e a lista para antes
   * dela. Acontece quando uma carta da partida mudou desde o jogo.
   */
  failed?: { count: number; total: number; message: string };
}

/** Resposta do Judge no lugar do jogador à pergunta aberta (as cartas pelos uids de `JudgePlays`). */
export type JudgeAnswer =
  | { type: 'choose'; uids: string[] }
  | { type: 'answer'; yes: boolean }
  | { type: 'option'; index: number }
  | { type: 'pass' | 'manualDone' | 'endTurn' };

export interface TournamentPlayerRef {
  userId: string;
  name: string;
  /** Bando do jogador (a mini logo ao lado do nome). */
  crew?: CrewBadge | null;
  /** Sala do Tempo: jogador virtual (o bot joga por ele) e o Líder de cada lado (públicos desde o início). */
  virtual?: boolean;
  leader?: string | null;
  leaderName?: string | null;
  leaderImage?: string | null;
  colors?: string[];
}

export interface TournamentMatchInfo {
  id: number;
  table: number;
  /** Disputa de 3º lugar: fica na rodada da final, fora da chave (servidores antigos não mandam). */
  third?: boolean;
  p1: TournamentPlayerRef;
  /** null = bye. */
  p2: TournamentPlayerRef | null;
  bestOf: number;
  /** Jogos vencidos por p1 e p2 na série. */
  wins: [number, number];
  /** Jogo da série em disputa (1, 2, 3…). */
  game: number;
  /** none = derrota dupla (W.O. duplo ou lançada pelo organizador); loss = inscrição atrasada (derrota sem oponente). */
  result: TournamentResult | 'bye' | 'none' | 'loss' | null;
  winner: string | null;
  /** game = sala online; drop = desistência; noshow = W.O. automático; late = inscrição atrasada; sim = mesa só de virtuais (Sala do Tempo). */
  reportedBy: 'game' | 'bye' | 'drop' | 'noshow' | 'late' | 'sim' | 'organizer' | null;
  roomId: string | null;
  /** Situação da sala online (null = nenhuma sala aberta agora). */
  room: 'waiting' | 'playing' | 'finished' | null;
  /** Cada jogador já entrou na sala da série (ou, na rodada 1, fez check-in). */
  present: [boolean, boolean];
  /** "Estou pronto" de cada jogador (antes de a rodada começar). */
  ready?: [boolean, boolean];
  /** Chamado de Judge aberto: a sala está pausada à espera dele. */
  call?: { id: number; openedAt: string; byName: string } | null;
  /** Jogos disputados nas salas desta série (todos ficam gravados). `statsMatchId`: replay, para quem pode vê-lo. */
  games: TournamentGame[];
}

export interface TournamentGame {
  game: number;
  winner: TournamentPlayerRef | null;
  /** Entrou no placar da série. */
  counted: boolean;
  playedAt: string;
  statsMatchId: number | null;
}

/** Problema relatado por um jogador ao fim de uma partida ranqueada ou de torneio. */
/** Formulário de relato de bug ao fim da partida. */
export interface ReportForm {
  /** A interação que deu problema. */
  text: string;
  card?: string;
  expected?: string;
  notify?: boolean;
}

export interface MatchReport {
  id: number;
  matchId: number;
  tournamentId: string | null;
  reporterId: string;
  reporterName: string;
  /** O que aconteceu: a interação que deu problema. */
  text: string;
  /** A carta com problema. */
  card: string | null;
  /** O que deveria ter acontecido. */
  expected: string | null;
  /** O jogador quer ser avisado quando o problema for resolvido. */
  notify: boolean;
  /** Quando o aviso da correção foi enviado. */
  notifiedAt: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  note: string | null;
  /** `judge`: chamado de ajuste aberto sozinho quando o Judge fechou um chamado como erro do app. */
  source: 'player' | 'judge';
  /** A jogada do problema (posição da ação no replay). */
  play: number | null;
  /** A partida gravada (quando a lista vem com o resumo). */
  match?: MatchSummary | null;
}

export interface MatchSummary {
  id: number;
  queue: RoomQueue | string;
  format: FormatId | string;
  winner: number | null;
  turns: number | null;
  reason: string | null;
  playedAt: string;
  players: Array<{ seat: number; name: string; userId: string | null; leader: string; deckId: string | null; won: boolean }>;
  tournament: { id: string; name: string; matchId: number; game: number; round: number; table: number } | null;
}

export interface TournamentStanding {
  rank: number;
  userId: string;
  name: string;
  crew?: CrewBadge | null;
  points: number;
  wins: number;
  losses: number;
  byes: number;
  omw: number;
  oomw: number;
  dropped: boolean;
  /** Entrou na fase eliminatória (top cut ou chave). */
  inElim: boolean;
  elimWins: number;
  alive: boolean;
  /** Sala do Tempo: jogador virtual e o Líder de cada um. */
  virtual?: boolean;
  leader?: string | null;
  leaderName?: string | null;
  leaderImage?: string | null;
  colors?: string[];
}

export type TournamentStage = 'swiss' | 'elim';

/** Carta do kit de divulgação; `image` vem pelo mesmo domínio (`/card-img/…`) para desenhar no canvas. */
export interface RecapCard {
  id: string;
  name: string;
  set: string | null;
  cost: number | null;
  category: string;
  colors: string[];
  image: string | null;
}

export interface RecapRecord {
  wins: number;
  losses: number;
  byes: number;
}

export interface RecapPlayer {
  rank: number;
  userId: string;
  name: string;
  /** Bando do jogador (o emblema e o nome no cartaz do campeão); servidores antigos não mandam. */
  crew?: CrewBadge | null;
  dropped: boolean;
  deckName: string;
  leader: RecapCard;
  /** Sem o líder, ordenadas por custo, cada carta uma vez com a quantidade. */
  cards: Array<RecapCard & { count: number }>;
  swiss: RecapRecord | null;
  elim: RecapRecord | null;
}

export interface RecapRound {
  round: number;
  stage: TournamentStage;
  size: number;
  bestOf: number;
  opponent: { name: string; leader: RecapCard } | null;
  outcome: 'win' | 'loss' | 'bye' | 'none' | 'pending';
  /** Placar do ponto de vista do campeão. */
  score: [number, number];
  how: 'game' | 'bye' | 'drop' | 'noshow' | 'late' | 'organizer' | null;
  /**
   * Jogos que contaram: venceu? começou (curva ímpar de DON!!) ou foi o segundo (curva par)? venceu o
   * dado (null = jogo sem dado, como os 2+ da série, ou sem gravação)?
   */
  games: Array<{ game: number; won: boolean | null; first: boolean | null; wonRoll?: boolean | null }>;
}

export interface LeaderCount {
  leader: RecapCard;
  count: number;
}

export interface TournamentRecap {
  tournament: {
    id: string;
    name: string;
    format: string;
    /** Aceita cartas de spoiler (recaps antigos não têm). */
    spoilers?: boolean;
    /** Com spoilers, a coleção aceita ("Standard + EB05"); servidores antigos não mandam. */
    spoilerSet?: string | null;
    structure: TournamentStructure;
    topCut: number | null;
    players: number;
    swissRounds: number | null;
    startedAt: string | null;
    finishedAt: string | null;
    organizerName: string | null;
    official: boolean;
    prize: string | null;
    sponsor: PublicSponsor | null;
    earlyFinish: boolean;
  };
  champion: RecapPlayer | null;
  campaign: RecapRound[];
  top: RecapPlayer[];
  leadersTop8: LeaderCount[];
  leadersAll: LeaderCount[];
  cardImages: boolean;
}

/** Item da premiação de um torneio: colocação, o prêmio, link do produto e foto enviada. */
export interface TournamentPrize {
  id: number;
  place: string | null;
  title: string;
  url: string | null;
  imageUrl: string | null;
}

export interface PrizeInput {
  place: string | null;
  title: string;
  url: string | null;
  /** Foto em data URL (PNG, JPEG ou WebP); null apaga; ausente mantém. */
  image?: string | null;
}

/** Quem aceitou o convite de um torneio privado (para o organizador). */
export interface TournamentGuest {
  userId: string;
  name: string;
  acceptedAt: string;
  /** Já se inscreveu. */
  registered: boolean;
}

/**
 * A chave da primeira rodada como vai valer com os inscritos de agora. `slots`: as vagas em ordem, duas por
 * mesa (o id do inscrito; null = bye); os vencedores de mesas vizinhas se cruzam na fase seguinte.
 */
export interface TournamentBracket {
  /** O organizador montou a chave (false = o início sorteia, e `slots` é só o ponto de partida do editor). */
  manual: boolean;
  slots: Array<string | null>;
  /** Alguém entrou ou saiu depois de a chave ser salva: ela foi ajustada sem sorteio. */
  changed: boolean;
  /** Cada metade da chave tem a sua numeração de cabeças de chave (duas chaves que só se encontram na final). */
  sides?: boolean;
}

export interface TournamentDetail {
  id: string;
  name: string;
  description: string;
  /** Ligas por pontos de que o torneio faz parte (servidores antigos não mandam). */
  leagues?: Array<{ id: string; name: string }>;
  format: PlayFormat;
  /** Aceita cartas de spoiler (servidores antigos não mandam). */
  spoilers?: boolean;
  /** Com spoilers, a coleção aceita ("Standard + EB05"); servidores antigos não mandam. */
  spoilerSet?: string | null;
  /** No Selado, a coleção dos boosters. */
  sealedSet?: string | null;
  /** Sala de decks de Draft: o pod. */
  sealedPod?: string | null;
  structure: TournamentStructure;
  swissBestOf: number;
  topCut: number | null;
  bo3From: number | null;
  bo5From: number | null;
  /** Disputa de 3º lugar (servidores antigos não mandam). */
  thirdPlace?: boolean;
  /** Na eliminatória, o cabeça de chave mais alto escolhe se joga primeiro ou segundo no jogo 1 de cada série (servidores antigos não mandam). */
  seedChoice?: boolean;
  /** O número do cabeça de chave de cada jogador na eliminatória, por id; null = não se mostram. */
  elimSeeds?: Record<string, number> | null;
  /** Na chave montada, cada metade tem a sua numeração de cabeças de chave. */
  bracketSides?: boolean;
  status: TournamentStatus;
  round: number;
  /** Fase da rodada atual. */
  stage: TournamentStage | null;
  /** Rodadas previstas (suíço + top cut, ou a chave). */
  totalRounds: number;
  swissRounds: number | null;
  /** Suíço com rodadas calculadas pelo número de inscritos. */
  roundsAuto: boolean;
  /** Relógio de cada jogador em cada jogo (ms): quem zera o tempo perde. */
  clockMs: number;
  /** O mesmo relógio em minutos, como o organizador escolheu (servidores antigos não mandam). */
  clockMin?: number;
  maxPlayers: number | null;
  startsAt: string | null;
  /** Torneio com hora marcada: check-in, início automático (opção) e W.O. por ausência. */
  checkIn: boolean;
  autoStart: boolean;
  /** Quem transmite pode mostrar as mãos dos jogadores ao vivo, sem o atraso mínimo (servidores antigos não mandam). */
  liveHands?: boolean;
  /** Warnings até o organizador ter de decidir a eliminação (null = sem regra). */
  maxWarnings: number | null;
  /** Minutos desconectado, na própria vez, até a derrota automática no jogo; null = só o Judge ou o organizador decide (servidores antigos não mandam). */
  disconnectMin?: number | null;
  checkInMs: number;
  toleranceMin: number;
  toleranceMs: number;
  checkInOpensAt: string | null;
  checkInOpen: boolean;
  /** Inscritos que já fizeram check-in. */
  checkedIn: number;
  roundAt: string | null;
  /** A rodada atual foi iniciada pelo organizador (as salas abriram); null = pareamentos à espera do início. */
  roundStartedAt: string | null;
  /** Mesas da rodada atual ainda por jogar e quantas têm os dois jogadores prontos. */
  tables: number;
  readyTables: number;
  /** Prazo para entrar na sala na rodada atual (null = sem tolerância correndo). */
  deadline: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  organizerName: string | null;
  official: boolean;
  prize: string | null;
  sponsor: PublicSponsor | null;
  /** Premiação apresentada pelo organizador (servidores antigos não mandam). */
  prizes?: TournamentPrize[];
  /** Itens da premiação que o organizador pode cadastrar. */
  maxPrizes?: number;
  /** Torneio do pote mensal: só Almirantes se inscrevem. */
  potOnly: boolean;
  /** Torneio privado: fora das listas; só o vê quem aceitou o convite, os inscritos, os Judges e o organizador. */
  private?: boolean;
  /** Para quem gerencia o torneio privado: o código do link de convite e quem já o aceitou. */
  invite?: { code: string | null; guests: TournamentGuest[] } | null;
  /**
   * A chave da primeira rodada foi (ou, para quem gerencia, vai ser) montada pelo organizador, e não sorteada
   * (só no torneio privado em eliminação simples; servidores antigos não mandam).
   */
  manualBracket?: boolean;
  /** Para quem gerencia o torneio privado em eliminação simples, antes do início: a chave da primeira rodada. */
  bracket?: TournamentBracket | null;
  /** Limite de jogadores que quem pede pode escolher ao editar. */
  maxPlayersCap: number;
  canManage: boolean;
  /** Quem vê é Judge deste torneio (ou organizador/admin). */
  isJudge: boolean;
  /** Judges escolhidos pelo organizador (sem nenhum, o organizador é o Judge). */
  judges: TournamentPlayerRef[];
  /** Para quem gerencia: jogadores que atingiram o limite de warnings e esperam a decisão (a próxima rodada fica travada). */
  warningsPending: TournamentPlayerRef[];
  /** Chamados de Judge abertos agora (salas pausadas), para o Judge e o organizador. */
  openCalls: Array<{ id: number; matchId: number; table: number; roomId: string | null; openedAt: string; names: string[] }>;
  canRegister: boolean;
  /** Inscrição atrasada liberada para quem vê (entra na rodada 2 com uma derrota). */
  canLateRegister: boolean;
  /** Torneio com ingresso: o produto na loja do organizador (null ou ausente = torneio sem ingresso). */
  ticket?: TournamentTicket | null;
  /** O ingresso de quem vê (null = torneio sem ingresso). */
  myTicket?: MyTicket | null;
  /** Quem vê pode abrir o lobby (no torneio com ingresso, só quem tem ingresso, os inscritos, os Judges e o organizador). */
  lobbyAllowed?: boolean;
  /** Para quem gerencia: a loja e o produto do ingresso, como estão no formulário. */
  ticketStoreId?: string | null;
  ticketProduct?: string | null;
  /** Para quem gerencia: a chave Pix e o valor (centavos) do ingresso por Pix. */
  ticketPixKey?: string | null;
  ticketPixPrice?: number | null;
  /** Para quem gerencia: a janela da inscrição atrasada está aberta (suíço, rodada 1). */
  lateWindow: boolean;
  /** Para quem gerencia: a quem a inscrição atrasada foi liberada (null = fechada). */
  lateEntry: { all: boolean; name: string | null } | null;
  me: {
    deckId: string | null;
    deckName: string;
    leader: string;
    dropped: boolean;
    matchId: number | null;
    /** "Estou pronto" na partida da rodada. */
    ready: boolean;
    checkedInAt: string | null;
    warnings: TournamentWarnings;
    /** Antes do início: por que a lista inscrita não vai valer no torneio (carta banida com data). */
    deckIssue?: { message: string; code: string; params: Params } | null;
  } | null;
  /** Para quem gerencia, antes do início: inscritos cujo deck não vai valer no torneio. */
  staleDecks?: string[];
  players: Array<{
    userId: string;
    name: string;
    seed: number | null;
    dropped: boolean;
    /**
     * Para quem gerencia, nos que saíram: pode voltar ao torneio? `optional` = a partida da
     * rodada pode ser devolvida; `required` = só volta devolvendo-a; null = não pode voltar.
     */
    reinstate: 'no' | 'optional' | 'required' | null;
    checkedIn: boolean;
    warnings: TournamentWarnings;
    /** Líder do deck: null enquanto as inscrições estão abertas (só o organizador e o próprio jogador o veem). */
    leader: string | null;
    leaderName: string | null;
    leaderImage: string | null;
    colors: string[];
    /** Plano de apoio ativo (selo ao lado do nome). */
    supporter: SupporterTier | null;
    /** Para o organizador e os Judges: o ingresso foi reembolsado depois do início (servidores antigos não mandam). */
    ticketRevoked?: boolean;
    /** Bando do jogador (a mini logo ao lado do nome); servidores antigos não mandam. */
    crew?: CrewBadge | null;
    /** Lista do deck: só para o organizador, o próprio jogador e, no fim, para todos. */
    deck: { name: string; leader: string; cards: Array<{ id: string; count: number; name: string | null }> } | null;
  }>;
  rounds: Array<{
    round: number;
    stage: TournamentStage;
    label: string;
    bestOf: number;
    /** Mesas da rodada (todas, menos a disputa de 3º lugar) e, na Sala do Tempo, quantas só de virtuais saíram no sorteio (a lista traz só as com humano). */
    tables?: number;
    virtualTables?: number;
    matches: TournamentMatchInfo[];
  }>;
  standings: TournamentStanding[];
  /** Jogadores classificados (Sala do Tempo: `standings` é um recorte). */
  standingsTotal?: number;
  /** Sala do Tempo (torneio simulado do Time); null nos torneios comuns. */
  chamber?: ChamberInfo | null;

  /** Todas as partidas da rodada atual têm resultado. */
  roundComplete: boolean;
  /** O que o botão de avançar faz: outra rodada do suíço, o top cut, a próxima fase da chave ou encerrar. */
  next: 'swiss' | 'cut' | 'elim' | 'finish' | null;
  /** Relatos abertos dos jogadores (só para quem gerencia). */
  openReports: number;
  /**
   * Início automático, para o Judge e o organizador: as pendências do torneio (relatos não resolvidos, chamados de
   * Judge abertos, warnings à espera), que não seguram a próxima rodada; null = nada pendente, ou sem início automático.
   */
  autoPending: { reports: number; calls: number; warnings: string[] } | null;
  /** Para quem gerencia: dá para ligar ou desligar o início automático agora (torneio com hora marcada e check-in, antes do fim). */
  canToggleAuto: boolean;
}

/** Vitórias necessárias numa melhor de N. */
export const winsNeeded = (bestOf: number) => Math.floor(bestOf / 2) + 1;

/** Nome da fase da eliminatória pelo número de vagas. */
export function phaseLabel(size: number): string {
  if (size <= 2) return t('labels.phase.final');
  if (size === 4) return t('labels.phase.semifinal');
  if (size === 8) return t('labels.phase.quarterfinal');
  if (size === 16) return t('labels.phase.roundOf16');
  return t('labels.phase.roundOf', { n: size });
}

// ------------------------------------------------------------------ estatísticas

export interface MatchUpload {
  mode: 'bot';
  format: PlayFormat;
  /** O treino aceitava spoilers (aí não entra nas estatísticas). */
  spoilers?: boolean;
  seed: number;
  firstPlayer?: PlayerId;
  /** O vencedor do sorteio escolheu quem começa (primeira ação). */
  chooseFirst?: boolean;
  deckIds: [string, string];
  decks: [DeckList, DeckList];
  actions: Action[];
  /** O nível do bot (o placar do Bot do Time lê da partida gravada). */
  botLevel?: BotLevel;
}

export interface PlayerProfile {
  id: string;
  name: string;
  /** Recompensa em Beries (ranqueada). */
  bounty: number;
  rankedGames: number;
  tier: string;
  /** Concluiu o tutorial: título "Aprendiz da Grand Line" (só em /api/players/me). */
  apprentice?: boolean;
}

/** O que o jogador mostra no perfil público. */
export interface ProfileSettings {
  /** false = o link não abre para os outros. */
  visible: boolean;
  leaders: boolean;
  matches: boolean;
  /** Replays das partidas recentes (contra pessoas, só se o oponente também libera os dele). */
  replays: boolean;
  /** Ids dos decks mostrados (até 6). */
  decks: string[];
}

export interface PublicProfileMatch {
  id: number;
  playedAt: string;
  queue: string;
  format: string;
  leader: string;
  oppLeader: string;
  /** Do oponente só sai se era bot ou pessoa (nunca o nome). */
  oppController: 'human' | 'bot';
  won: boolean;
  draw: boolean;
  wentFirst: boolean;
  turns: number | null;
  /** Variação da recompensa na ranqueada. */
  bountyDelta: number | null;
  /** O replay pode ser aberto. */
  replay: boolean;
}

/** Perfil público (`GET /api/profiles/:id`); as seções que o jogador escondeu vêm null. */
export interface PublicProfile {
  id: string;
  name: string;
  /** Bando do jogador (a mini logo ao lado do nome e o link para a página do bando). */
  crew?: CrewBadge | null;
  /** Troféus de liga (servidores antigos não mandam). */
  trophies?: LeagueTrophy[];
  bounty: number;
  tier: string;
  rankedGames: number;
  /** Desde quando o jogador existe (ISO). */
  since: string;
  record: { games: number; wins: number } | null;
  leaders: Array<{ leader: string; games: number; wins: number }> | null;
  matches: PublicProfileMatch[] | null;
  decks: Array<DeckList & { games: number; wins: number }>;
  /** Quem pede é o dono (aí vem `settings`). */
  mine: boolean;
  /**
   * Amizade com o dono (só quando ele tem conta e não sou eu): `signin` (preciso entrar), `none`,
   * `sent` (meu pedido esperando), `received` (o pedido dele esperando por mim) ou `friends`.
   */
  friend?: 'signin' | 'none' | 'sent' | 'received' | 'friends';
  settings?: ProfileSettings;
  cards: Record<string, { name: string; category: string; colors: string[]; imageUrl?: string }>;
}

/** Progresso do tutorial gravado no servidor (conta ou navegador). */
export interface TutorialProgressDto {
  done: string[];
  dismissed: boolean;
  apprentice: boolean;
}

export type TutorialEventKind = 'start' | 'step' | 'fail' | 'exit' | 'complete';

/** Funil de uma lição na Administração. */
export interface TutorialFunnel {
  lesson: string;
  starts: number;
  completes: number;
  exits: number;
  fails: number;
  steps: Array<{ step: string; reached: number; exits: number; fails: number }>;
}

export interface Tier {
  id: string;
  label: string;
  min: number;
  max: number | null;
}

export interface CardInfo {
  name: string;
  category: string;
  colors: string[];
  imageUrl?: string;
}

export interface WinCount {
  games: number;
  wins: number;
}

export interface StatsMeta {
  /** Estatísticas Pro liberadas para quem pede (plano Capitão ou acima, ou servidor sem apoio configurado). */
  pro: boolean;
  /** O servidor separa as estatísticas gerais (casual) das Pro (ranqueada e torneios). */
  proGate: boolean;
  formats: Array<{ id: FormatId; label: string }>;
  queues: Array<{ id: string; label: string }>;
  tiers: Tier[];
  leaders: Array<{ leader: string; games: number }>;
  me: PlayerProfile | null;
  myDecks: Array<WinCount & { hash: string; leader: string; deckId: string | null; lastPlayed: string }>;
  cards: Record<string, CardInfo>;
  /** Meta global (TCG Matchmaking): as filas já baixadas pelo servidor; null = desligado neste servidor. */
  global: { queues: GlobalQueue[] } | null;
}

export interface StatsQuery {
  format?: string;
  queue?: string;
  /** `bot`: partidas bot x bot de versões antigas (ficam fora das estatísticas de pessoas). */
  by?: 'human' | 'bot';
  opponent?: string;
  tiers?: string[];
  leader?: string;
  oppLeader?: string;
  first?: string;
  days?: string;
  mine?: boolean;
  deck?: string;
  weeks?: string;
}

export interface StatsSummary extends WinCount {
  matches: number;
  players: number;
  first: WinCount;
  second: WinCount;
  mulligan: WinCount;
  keep: WinCount;
}

export interface StatsOverview {
  summary: StatsSummary;
  leaders: Array<WinCount & { leader: string; lists: number; firstGames: number; firstWins: number }>;
  matchups: Array<WinCount & { leader: string; oppLeader: string; firstGames: number; firstWins: number }>;
  cards: Record<string, CardInfo>;
}

export interface CardStatRow extends WinCount {
  cardId: string;
  avgCopies: number;
  openingGames: number;
  openingWins: number;
  drawnGames: number;
  drawnWins: number;
  notDrawnGames: number;
  notDrawnWins: number;
  playedGames: number;
  playedWins: number;
  timesPlayed: number;
}

export interface CardStatsResponse {
  summary: StatsSummary;
  rows: CardStatRow[];
  cards: Record<string, CardInfo>;
}

export interface TrendResponse {
  /** Segunda-feira de cada semana (AAAA-MM-DD), da mais antiga à atual. */
  weeks: string[];
  rows: Array<WinCount & { week: string; leader: string }>;
  cards: Record<string, CardInfo>;
}

export interface LeaderSuggestionsResponse extends LeaderNumbers {
  /** `casual`: estatísticas gerais (só partidas casuais); `all`: Estatísticas Pro (todas as filas). */
  scope: 'casual' | 'all';
  minGames: number;
}

export interface LeaderDecksResponse {
  leader: string;
  /** Partidas do Líder no filtro e listas diferentes. */
  games: number;
  lists: number;
  /** Cartas por partidas com a carta: fração (0..1), partidas com 1..4 cópias e a cópia mais comum. */
  cards: Array<{ cardId: string; games: number; share: number; copies: [number, number, number, number]; usual: number }>;
  /** Deck médio (até 50 cartas). */
  average: Array<{ id: string; count: number }>;
  /** Listas mais jogadas. */
  popular: Array<WinCount & { hash: string; players: number; cards: Array<{ id: string; count: number }> }>;
  cardInfo: Record<string, CardInfo>;
}

/** Fila do TCG Matchmaking já baixada pelo servidor (meta global). */
export interface GlobalQueue {
  /** Chave na API deles (`lw`, `lw_eastern`...). */
  key: string;
  /** Nome na API deles ("LW Standard"). */
  name: string;
  sort: number;
  /** Formato nosso equivalente (para comparar); null = sem equivalente (Special Queue). */
  format: FormatId | null;
  /** Só jogadores com recompensa (rating deles) acima de N bilhões; null = fila aberta. */
  minBounty: number | null;
  /** Janela móvel dos últimos 7 dias (filas "LW", Last Week); false = total acumulado da temporada. */
  window: boolean;
  /** Período do filtro: últimos 7 dias, uma temporada (`season`) ou uma fila à parte (Special Queue). */
  period: 'week' | 'season' | 'other';
  /** Coleção da temporada ("OP17"); null fora das filas de temporada. */
  season: string | null;
  /** Quando o JSON mudou na API deles (null = não informado). */
  lastModified: string | null;
  /** Quando o servidor baixou. */
  fetchedAt: string;
}

/** Contagens de quem foi segundo separadas das de quem começou (lá, só uma parte das partidas tem essa informação). */
export interface SplitCount {
  secondGames: number;
  secondWins: number;
}

export interface GlobalStats {
  /** Fila servida (null = o servidor ainda não baixou nenhuma). */
  queue: GlobalQueue | null;
  queues: GlobalQueue[];
  /** Resumo usado na seta de subiu/desceu (null = ainda não há com o que comparar). */
  previous: { day: string } | null;
  summary: StatsSummary | null;
  leaders: Array<
    StatsOverview['leaders'][number] &
      SplitCount & {
        label: string;
        /** Posição por partidas (1 = mais jogado). */
        rank: number;
        /** Posição, partidas e vitórias no resumo de comparação (null = não estava lá). */
        prevRank: number | null;
        prevGames: number | null;
        prevWins: number | null;
      }
  >;
  matchups: Array<StatsOverview['matchups'][number] & SplitCount>;
  cards: Record<string, CardInfo>;
}

export interface GlobalMatchups {
  queue: GlobalQueue | null;
  leader: string;
  matchups: GlobalStats['matchups'];
  cards: Record<string, CardInfo>;
}

export interface GlobalTrendResponse extends TrendResponse {
  queue: GlobalQueue | null;
  /** Primeiro dia com resumo guardado (null = nenhum ainda). */
  since: string | null;
}

export interface GlobalCompare {
  queue: GlobalQueue;
  format: FormatId;
  here: { games: number };
  global: { games: number };
  rows: Array<{ leader: string; here: WinCount | null; global: WinCount | null }>;
  cards: Record<string, CardInfo>;
}

function statsQs(f: StatsQuery): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === '' || v === false) continue;
    if (Array.isArray(v)) {
      if (v.length) q.set(k, v.join(','));
    } else q.set(k, v === true ? '1' : String(v));
  }
  return q.toString();
}

// ------------------------------------------------------------------ desafio do dia

export type DailyStatus = 'playing' | 'solved' | 'failed';
export interface DailyDefense {
  eventCounters: boolean;
  triggers: boolean;
}
export interface DailyResult {
  attempts: number;
  solved: boolean;
  /** Pediu a dica antes de resolver. */
  hinted: boolean;
}
/** Um texto do desafio por idioma da interface (`pt-BR` é a base). */
export type DailyText = Partial<Record<string, string>>;
export interface DailyStreak {
  current: number;
  best: number;
  solved: number;
}
export interface DailyToday {
  day: string;
  number: number;
  challenge: {
    id: string;
    goal: 'lethal' | 'survive';
    level: 1 | 2 | 3;
    revealHand: boolean;
    /** A Vida de quem apanha neste turno está virada para cima (a do oponente no letal, a sua no "sobreviva"). */
    revealLife: boolean;
    /** "Sobreviva": a ordem dos ataques do oponente (número da carta ou 'leader'). */
    attacks: Array<{ attacker: string; target: string }>;
    /** "Ache o letal": o que o oponente faz na defesa além de bloquear e usar o Counter dos Personagens. */
    defense: DailyDefense;
    /** Enunciado livre por idioma (null = nenhum). */
    intro: DailyText | null;
    /** Tem dica para pedir depois da primeira tentativa. */
    hasHint: boolean;
  };
  /** A mesa no começo, como o jogador a vê (sem `brief`). */
  view?: GameState;
  /** A dica, para quem já a pediu ou já resolveu (sem `brief`). */
  hint?: DailyText | null;
  /** Por que a linha certa funciona: só para quem já resolveu (sem `brief`). */
  explain?: DailyText | null;
  stats: DailyDayStats;
  result: DailyResult;
  streak: DailyStreak;
  history: Array<{ day: string; number: number; attempts: number; solved: boolean }>;
}
export interface DailyPlay {
  day: string;
  status: DailyStatus;
  applied: number;
  error?: { index: number; message: string };
  view: GameState;
  result: DailyResult;
  streak: DailyStreak;
  hint: DailyText | null;
  explain: DailyText | null;
}
export interface DailyHint {
  day: string;
  hint: DailyText;
  result: DailyResult;
}

/** Números de um dia do desafio: abriram, tentaram, resolveram e a média de tentativas de quem resolveu. */
export interface DailyDayStats {
  opened: number;
  players: number;
  solvers: number;
  avgAttempts: number | null;
}

/** Desafio na lista do editor (sem a solução). `next`: posição na fila automática (0 = o próximo; -1 = com data fixa). */
export interface AdminDailyChallenge {
  id: string;
  source: 'catalog' | 'admin';
  goal: 'lethal' | 'survive';
  level: 1 | 2 | 3;
  decks: string[];
  leaders: Array<{ id: string; name: string }>;
  note: string | null;
  createdAt: string | null;
  days: string[];
  next: number;
  pinnedDay: string | null;
  /** Nível com que foi escrito (difere de `level` quando a Administração corrigiu). */
  baseLevel: 1 | 2 | 3;
  /** Fora da fila automática: só sai com data fixa. */
  retired: boolean;
  hasHint: boolean;
  hasExplain: boolean;
  /** Números de quem jogou, somando os dias em que saiu (null = ainda não saiu). */
  stats: AdminDailyStats | null;
}

/** Números de um desafio e o que eles dizem do nível (`measured` null = gente de menos para dizer). */
export interface AdminDailyStats {
  days: number;
  opened: number;
  players: number;
  solvers: number;
  firstTry: number;
  hinted: number;
  avgAttempts: number | null;
  measured: 1 | 2 | 3 | null;
  verdict: 'tooEasy' | 'tooHard' | null;
}

/** A medida do analisador do motor para um desafio do editor. */
export interface AdminDailyMeasure {
  complete: boolean;
  states: number;
  solvable: boolean;
  steps: number;
  lines: number;
  winningLines: number;
  luck: number;
  traps: number;
  plans: number;
  firstMoves: number;
  goodFirstMoves: number;
  level: 1 | 2 | 3 | null;
}

export interface AdminDailyQueue {
  today: string;
  /** Fila automática (ids), na ordem de base: os que ainda não saíram e depois os que saíram há mais tempo. */
  queue: string[];
  /** Os próximos dias, com o desafio previsto para cada um pelo ritmo da semana. */
  upcoming: Array<{ day: string; id: string; pinned: boolean }>;
  /** Nível de cada dia da semana (0 = domingo). */
  weekLevels: Array<1 | 2 | 3>;
  /** A partir de quantos jogadores os números de um desafio dizem alguma coisa. */
  statsMinPlayers: number;
  /** Datas fixas por vir. */
  pinned: Array<{ day: string; challengeId: string }>;
  /** Últimos dias publicados, com os números. */
  published: Array<{ day: string; challenge_id: string; number: number } & DailyDayStats>;
  challenges: AdminDailyChallenge[];
}

export interface AdminDailyBody {
  spec: Omit<ChallengeSpec, 'id'>;
  solution: Action[];
  wrong: Action[] | null;
  note?: string;
  allowManual?: boolean;
}

export interface AdminDailyDetail {
  id: string;
  source: 'catalog' | 'admin';
  spec: Omit<ChallengeSpec, 'id'>;
  solution: Action[] | null;
  wrong: Action[] | null;
  note: string | null;
  published: boolean;
}
