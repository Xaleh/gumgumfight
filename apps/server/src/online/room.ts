// Uma partida online: o servidor guarda o estado completo e é a única autoridade.
//
// Cada jogador recebe só a própria visão (viewFor, no motor) pelo canal SSE. As
// ações chegam por POST com a versão (actionCount) da visão em que foram feitas,
// são traduzidas para os uids reais e aplicadas com applyAction.
//
// Relógio: cada jogador tem 17min30s no total. O tempo de um jogador só corre
// enquanto uma ação ou decisão está com ele (actingPlayer). Sem tempo, ele perde.
// Se o jogador da vez ficar desconectado por ABANDON_MS, perde por abandono.
//
// Nas partidas de torneio não há esse limite: com o oponente desconectado há AWAY_NOTICE_MS, quem
// ficou na mesa é avisado para chamar o Judge, que decide se espera ou aplica a derrota (`judgeLoss`).
// O organizador pode, se quiser, marcar um tempo para a derrota automática (`RoomTournament.disconnectMs`).
//
// Espectadores: conexões sem assento recebem a visão pública (viewFor com viewer
// null). Quem tem perfil de streamer ou admin pode pedir para ver também as mãos dos
// dois jogadores (as cartas das mãos entram como "extra" na visão pública); decks e
// Vida virada continuam escondidos.
//
// Mesa atrasada: as mãos dos dois
// jogadores só aparecem nas partidas de torneio e nas salas privadas em que quem criou liberou
// as mãos (`RoomData.showHands`, para um streamer transmitir o jogo de dois amigos); fora disso,
// ninguém vê a mão do oponente. Quem as vê sempre assiste atrasado (`Connection.delay`, no mínimo MIN_HANDS_DELAY_MS): a
// partida pode estar numa live, e o oponente não pode abrir a transmissão para ver a mão do outro. Cada atraso
// em uso tem a sua mesa, refeita a partir das ações gravadas e avançada no mesmo ritmo em que
// elas aconteceram; emotes, chat, dados e o aviso de revanche chegam com o mesmo atraso.
//
// Chat de quem assiste (`spectatorSay`): uma conversa só entre os espectadores, com o nome da conta de
// quem escreve. Os jogadores não a recebem: quem assiste vendo as mãos comentaria a mão de um para o outro.
// As últimas mensagens ficam na memória da sala, para quem chega no meio; nada vai para o banco.
//
// Salas de treino contra o bot (queue 'bot'): o assento do bot é jogado pelo próprio
// servidor, que decide olhando só a visão do bot (como um jogador de verdade).

import type { CrewBadge } from '../crews/store';
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import {
  type Action,
  actingPlayer,
  actionFromView,
  type Aliases,
  aliasRefs,
  applyAction,
  type CardData,
  type CardDef,
  type CardEngineText,
  type BotExplanation,
  type BotLevel,
  type BotPersonality,
  type DeckGuess,
  type DeckProfile,
  chooseBotAction,
  createAliases,
  createGame,
  type DeckList,
  type GameState,
  hiddenDecision,
  IllegalActionError,
  type LogEntry,
  type ManualOp,
  motionHoldMs,
  type Pending,
  type PlayerId,
  REPLAY_VERSION,
  upgradeReplayActions,
  viewFor,
} from '@gumgum/engine';
import { type ErrorParams, fail } from '../errors';
import type { PlayFormat } from '../stats/catalog';
import { chatPace, chatText, chatTooFast } from './chat-rules';

export const TIME_BANK_MS = 17 * 60_000 + 30_000;
/** Jogador da vez desconectado por este tempo perde por abandono (fora dos torneios: ver `Room.abandonMs`). */
export const ABANDON_MS = 2 * 60_000;
/** Torneio: com o oponente desconectado há este tempo, quem ficou na mesa é avisado para chamar o Judge. */
export const AWAY_NOTICE_MS = 30_000;
/**
 * Partida de torneio: o jogador de quem a mesa espera uma jogada e que não mexe em nada na tela por este
 * tempo passa a contar como ausente (`Room.idle`). O Judge e o organizador são chamados para decidir a
 * derrota, o oponente é avisado, e ele próprio, de que pode perder se demorar mais (ver `checkIdle`).
 */
export const INACTIVE_MS = 5 * 60_000;
/** Limite de ações por assento numa janela de RATE_WINDOW_MS. */
const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 10_000;
/** Escolha vazia menos de tanto depois da jogada anterior: provável toque duplo (log do servidor). */
const QUICK_SKIP_MS = 1500;
const MAX_ACTIONS = 5000;
/** Respostas que o Judge dá no lugar do jogador, no modo manual (`Room.judgeAct`). */
const JUDGE_ANSWERS = ['choose', 'answer', 'option', 'pass', 'manualDone', 'endTurn'] as const;
/** Espectadores por sala. */
export const MAX_SPECTATORS = 100;
/** Atraso padrão da mesa de quem vê as mãos dos jogadores (ver o começo do arquivo). */
export const HANDS_DELAY_MS = 3 * 60_000;
/** Atraso mínimo para ver as mãos dos dois jogadores e o máximo de qualquer mesa atrasada. */
export const MIN_HANDS_DELAY_MS = 60_000;
export const MAX_DELAY_MS = 10 * 60_000;
/** Pausa antes de cada jogada do bot, para a jogada ser visível. */
const BOT_DELAY_MS = 700;
/**
 * Faixa de tempo do bot nas decisões que escondem informação (Counter, carta da Vida, "pagar X?",
 * escolhas na mão ou no deck): um tempo fixo (ou uma resposta imediata) contaria ao oponente
 * que o bot não tinha o que usar.
 */
const BOT_HIDDEN_DECISION_MS = [800, 2000] as const;

export interface DiceThrow {
  seat: PlayerId;
  vx: number;
  vy: number;
}

export const EMOTES = ['hello', 'gg', 'nice', 'think', 'wow', 'oops', 'thanks', 'hurry'] as const;
export type EmoteId = (typeof EMOTES)[number];

/** Tamanho máximo de uma mensagem do chat da partida (o ritmo, por assento, está em chat-rules.ts). */
export const CHAT_MAX_LENGTH = 120;

/** Chat de quem assiste: o tamanho de uma mensagem (o ritmo, por conta, é o de chat-rules.ts) e quantas a sala guarda para quem chega. */
export const SPECTATOR_CHAT_MAX_LENGTH = 200;
export const SPECTATOR_CHAT_HISTORY = 50;

/** Mensagem do chat de quem assiste (ver `Room.spectatorSay`). */
export interface SpectatorMessage {
  /**
   * Único e crescente na sala, mesmo depois de um reinício do servidor (parte do instante da mensagem):
   * o navegador junta por ele o que chega duas vezes (ao reconectar, a conversa vem de novo).
   */
  id: number;
  userId: string;
  name: string;
  /** A mini logo do bando de quem escreveu, na hora da mensagem. */
  crew: CrewBadge | null;
  text: string;
  /** Quando foi escrita (ms). */
  at: number;
}

export type SpectatorSayResult = { ok: true; message: SpectatorMessage } | Extract<ActResult, { ok: false }>;

/**
 * private = sala com código; casual e ranked = filas; bot = treino contra o bot do
 * servidor; tournament = partida de uma rodada de torneio.
 */
export type RoomQueue = 'private' | 'casual' | 'ranked' | 'bot' | 'tournament';

/** Jogo de uma partida de torneio jogado na sala. */
export interface RoomTournament {
  id: string;
  name: string;
  round: number;
  /** Nome da rodada ("Rodada 3", "Semifinal"…). */
  label: string;
  /** Id da partida (série) em tournament_matches. */
  matchId: number;
  /** Jogo da série (1, 2, 3…) e melhor de quantos. */
  game: number;
  bestOf: number;
  /** Jogos já vencidos na série, por conta (userId). */
  wins: Record<string, number>;
  /** O assento que levou a derrota na partida inteira (match loss) pelo Judge: a série acabou com este jogo. */
  matchLoss?: PlayerId;
  /** Conta que começa este jogo (quem perdeu o anterior); ausente = sorteio. */
  firstUserId?: string | null;
  /**
   * Conta que escolhe se joga primeiro ou segundo neste jogo, sem sorteio (o cabeça de chave mais alto, no jogo 1
   * de uma série da eliminatória, com a opção do organizador); ausente ou null = sorteio.
   */
  chooserUserId?: string | null;
  /** O organizador liberou as mãos ao vivo para quem transmite (sem o atraso mínimo; ver `Room.handsLive`). */
  liveHands?: boolean;
  /**
   * Derrota automática do jogador desconectado, na própria vez, depois de tantos ms (escolha do organizador).
   * null ou ausente = sem derrota automática: só o Judge ou o organizador decide (ver `Room.abandonMs`).
   */
  disconnectMs?: number | null;
  /** Relógio de cada jogador neste jogo (escolha do organizador); ausente = `TIME_BANK_MS` (salas de antes da opção). */
  clockMs?: number;
  /** Torneio privado: a sala fica fora da lista "Assistir" e só assiste quem vê o torneio (convite, inscritos, Judges, organizador). */
  private?: boolean;
  /**
   * Sala do Tempo: a mesa é contra um jogador virtual, jogado pelo bot do servidor; este é o id dele no
   * torneio (`v:17`), que entra como vencedor ou perdedor no placar da série (o assento do bot não tem conta).
   */
  virtualId?: string;
}

export type RoomStatus = 'waiting' | 'playing' | 'finished';

/**
 * Por que uma sala de torneio ainda em espera fechou: a partida foi decidida sem jogo. `winner`: a conta
 * que venceu (null = derrota dos dois); `reason`: `noshow` = W.O. por ausência (do relógio, do Judge ou do
 * organizador); `judge` = resultado lançado pelo Judge ou pelo organizador; `drop` = o oponente saiu do
 * torneio. Vai no aviso `closed`, para quem esperava na sala ver o fim da partida.
 */
export interface RoomEnded {
  winner: string | null;
  reason: 'noshow' | 'judge' | 'drop';
}

export interface SeatInfo {
  ownerHash: string;
  /** Conta Google (obrigatória na ranqueada). */
  userId: string | null;
  name: string;
  bounty: number;
  tier: string;
  deckId: string | null;
  deck: DeckList;
  /** Segredo do assento: autoriza o canal SSE e as ações. */
  token: string;
  /** Assento jogado pelo bot do servidor. */
  bot?: boolean;
  /** Concluiu o tutorial: título "Aprendiz da Grand Line" ao lado do nome. */
  apprentice?: boolean;
}

/** Deck escolhido para a revanche, já conferido nas regras da sala. */
export type RematchDeck = Pick<SeatInfo, 'deckId' | 'deck'>;

export interface RoomResult {
  matchId: number | null;
  /** Recompensa antes e depois (ranqueada). */
  bounty: Array<{ before: number | null; after: number | null }> | null;
  error?: string;
  /** Chave de `error` para o cliente traduzir. */
  errorCode?: string;
}

/** As cartas com os textos para o motor fixados na sala (sem `pinned`, as cartas como estão). */
export function pinEngineTexts(cards: CardData[], pinned: Record<string, CardEngineText> | undefined): CardData[] {
  if (!pinned) return cards;
  return cards.map(({ engineText: _now, ...c }) => (pinned[c.id] ? { ...c, engineText: pinned[c.id] } : c));
}

/** O que é gravado no banco para refazer a sala depois de reiniciar o servidor. */
export interface RoomData {
  id: string;
  code: string | null;
  queue: RoomQueue;
  format: PlayFormat;
  /**
   * Sala privada, treino contra o bot e torneio: aceita cartas de spoiler (o Livre sempre
   * aceita). As filas não têm o campo: a casual aceita spoilers e a ranqueada não.
   */
  spoilers?: boolean;
  /** Com spoilers (fora do Livre), a coleção aceita, a próxima a ser lançada na criação ("Standard + EB05"). */
  spoilerSet?: string;
  /** No Selado (`format: 'sealed'`), a coleção dos boosters: os dois decks saem dela. */
  sealedSet?: string;
  /** Sala de decks de Draft: o pod em que foram draftados (só entram decks do mesmo pod). */
  sealedPod?: string;
  createdAt: number;
  seats: SeatInfo[];
  seed128: number[] | null;
  /**
   * O vencedor do sorteio escolhe se joga primeiro. Salas gravadas antes desta
   * opção não têm o campo e continuam sendo refeitas como foram jogadas.
   */
  chooseFirst?: boolean;
  aliasSalt: string;
  actions: Action[];
  remaining: [number, number];
  result: RoomResult | null;
  /** Ids das salas de revanche pedidas (por assento). */
  rematch?: [boolean, boolean];
  /** Deck trocado no pedido de revanche (por assento; null: segue o mesmo). */
  rematchDecks?: [RematchDeck | null, RematchDeck | null];
  rematchRoom?: string | null;
  tournament?: RoomTournament;
  /** Quem começa, quando não é sorteado (jogos 2+ de uma série de torneio). */
  firstPlayer?: PlayerId;
  /** Quem escolhe se joga primeiro ou segundo, sem sorteio (torneio: o cabeça de chave mais alto; ver `GameConfig.firstChooser`). */
  firstChooser?: PlayerId;
  /** Treino contra o bot: o nível do bot do servidor (ausente = `hard`, o padrão das salas antigas). */
  botLevel?: BotLevel;
  /** Treino contra o bot: o estilo do bot (ausente = equilibrado; o Bot do Time não tem). */
  botPersonality?: BotPersonality;
  /**
   * Versão do motor (`REPLAY_VERSION`) em que a partida começou. Salas começadas antes da
   * versão 9 não têm o campo e são refeitas com a preparação antiga (`legacySetup`).
   */
  replayVersion?: number;
  /**
   * Textos para o motor (perfil Dev) das cartas da partida quando ela começou: a sala é refeita com
   * eles mesmo que o Dev mude o texto depois. Salas gravadas antes do campo usam os de agora.
   */
  engineTexts?: Record<string, CardEngineText>;
  /**
   * Quando cada ação de `actions` aconteceu (ms), o tempo dos dois jogadores logo depois dela e a
   * espera da animação dela (ms, ver `commit`): é o que a mesa atrasada de quem vê as mãos reproduz.
   * Salas gravadas antes do campo não o têm (e antes da espera, não têm o 4º valor).
   */
  timeline?: Array<[at: number, left0: number, left1: number, hold?: number]>;
  /** Quando a partida começou (ms). */
  startedAt?: number;
  /** Sala privada: quem criou liberou as mãos dos jogadores para quem transmite (streamer e admin, com atraso). */
  showHands?: boolean;
  /**
   * Partida de torneio pausada à espera do Judge (chamado de um jogador, `by` = assento, ou do
   * próprio Judge/organizador, `by` = null): o relógio para e nenhuma jogada é aceita até `resume`.
   */
  pause?: { by: PlayerId | null; at: number } | null;
  /** Pausas já feitas (`[de, até]`; `até` = null na pausa em curso), para a mesa atrasada descontar o tempo parado. */
  pauses?: Array<[number, number | null]>;
  /**
   * Modo manual do Judge (partida de torneio pausada): quem entrou (`by` = conta, `name` = nome no log)
   * pode corrigir a mesa e responder no lugar do jogador (`judgeAct`). Sai com `leaveManual` ou ao retomar.
   */
  manual?: { by: string; name: string; at: number } | null;
  /**
   * Respostas que o Judge deu no lugar do jogador (posição da ação → nome de quem respondeu): no
   * replay elas são ações comuns do jogador, e as jogadas do Judge (`plays`) precisam dizer quem foi.
   */
  answeredBy?: Record<number, string>;
}

/** Visão compartilhada entre conexões (ver `Room.sharedState`): `room`, `view` e `lastAction` já em JSON. */
interface SharedState {
  room: string;
  view: string;
  defs: Record<string, CardDef>;
  log: LogEntry[];
  lastAction: string;
}

export interface Connection {
  /** Assento do jogador; null = espectador. */
  seat: PlayerId | null;
  /** Espectador vendo as mãos dos dois jogadores (streamer ou admin), na mesa atrasada (ao vivo só com `Room.handsLive`). */
  hands?: boolean;
  /** Atraso que quem vê as mãos escolheu (ms); ausente = o padrão. Ver `lateDelay`. */
  delay?: number;
  /** Judge do torneio (ou organizador): vê as duas mãos ao vivo, sem atraso, só nas salas de torneio. */
  judge?: boolean;
  /** Bot do Time: o jogador (do Time) recebe a explicação de cada jogada do bot (`coach`). */
  coach?: boolean;
  /**
   * Espectador que não recebe o chat de quem assiste: a conta que joga esta partida (aberta em outra aba).
   */
  noSpectatorChat?: boolean;
  send: (event: string, data: unknown) => void;
  /**
   * Entrega um evento já serializado (o `state`, igual para todos os espectadores com a mesma
   * visão, é serializado uma vez e escrito em cada canal). Sem isso, o objeto vai por `send`.
   */
  sendJson?: (event: string, json: string) => void;
  /** Encerra a resposta (o navegador reconecta sozinho). */
  end?: () => void;
  /** Definições e linhas do log já enviadas por esta conexão. */
  sentDefs: Set<string>;
  sentLog: number;
}

export interface RoomDeps {
  cards: (ids: string[]) => CardData[];
  now?: () => number;
  /** Chamado a cada mudança (para gravar no banco). */
  save?: (room: Room) => void;
  /** Fim da partida: grava as estatísticas e devolve o resultado. */
  finish?: (room: Room) => RoomResult;
  log?: (msg: string) => void;
  /** Ações por assento a cada 10 s (padrão RATE_LIMIT). */
  rateLimit?: number;
  /** Pausa antes de cada jogada do bot (padrão BOT_DELAY_MS; os testes usam 0). */
  botDelayMs?: number;
  /** Momentos que viram notificação no celular (ver push/routes.ts). */
  onEvent?: (room: Room, event: RoomEvent) => void;
  /** Partida de torneio: tempo sem sinal de vida até a ausência por inatividade (padrão `INACTIVE_MS`; null = desligada). */
  inactiveMs?: number | null;
  /** Uma conexão entrou ou saiu (o número de espectadores da lista "Assistir" mudou). */
  onPresence?: (room: Room) => void;
  /**
   * Bot do Time: o perfil do deck que o bot joga (`data/decks/meta/<id>.profile.json`), pelo id do deck; num deck que
   * não é do meta, o do deck do meta com o mesmo Líder.
   */
  botProfile?: (deckId: string | null, leader: string | null) => DeckProfile | undefined;
  /**
   * O deck provável do Líder do oponente do bot (`stats/handguess.ts`): o bot deduz a mão dele pelo que o meta joga
   * com esse Líder, sem as partidas do próprio oponente e sem nunca ler a lista dele.
   */
  botHandGuess?: (leader: string | null, ownerHash: string | null) => DeckGuess | null;
  /** A mini logo do bando de uma conta (roadmap E5), para a faixa do nome na mesa; sem isso, nenhuma. */
  crewOf?: (userId: string) => CrewBadge | null;
}

/**
 * `start`: os dois jogadores estão na sala e a partida começou. `turn`: a vez passou para
 * um assento humano (começo do turno ou uma decisão no turno do oponente, como o Counter).
 * `seats`: quem avisar — só jogadores humanos longe do app (sem conexão ou com o app fora
 * da tela), nunca quem acabou de entrar na sala. `idle`: partida de torneio, o jogador de `seats`
 * ficou ausente por inatividade (`INACTIVE_MS`): ele é avisado, e o Judge e o organizador são chamados.
 */
export type RoomEvent = { type: 'start' | 'turn' | 'idle'; seats: PlayerId[] };

/** A explicação de uma jogada do bot (evento `coach`): a posição da jogada no replay e o que o planejador explicou. */
export type CoachEntry = BotExplanation & { index: number; seat: PlayerId };
/** Quantas explicações ficam guardadas por sala (para quem reconecta). */
const COACH_LOG_MAX = 200;

/** Intervalo mínimo entre dois avisos de "sua vez" para o mesmo assento (ataques com Blocker e Counter em sequência). */
export const TURN_NOTICE_MS = 30_000;

/**
 * Resultado de uma ação. Recusa: `code` é o status HTTP; `errorCode` (+ `errorParams`) é a chave
 * que o cliente traduz. Sem `errorCode` quando o texto vem do motor (`IllegalActionError`).
 */
export type ActResult = { ok: true; actionCount: number } | { ok: false; code: number; error: string; errorCode?: string; errorParams?: ErrorParams };

export const randomToken = () => randomBytes(24).toString('base64url');

/** Uma mesa atrasada: o estado depois das primeiras `count` ações, para quem assiste com `delay` de atraso. */
interface LateTable {
  delay: number;
  state: GameState;
  count: number;
  lastAction: Action | null;
  /** Emotes, chat (o da partida e o de quem assiste), dados e revanche que ainda não passaram do atraso desta mesa. */
  events: LateEvent[];
  timer: ReturnType<typeof setTimeout> | null;
}

/** Evento fora do jogo à espera do atraso: sai depois das `after` primeiras ações e de `at` + atraso. */
interface LateEvent {
  at: number;
  after: number;
  event: string;
  data: unknown;
}

/** Uma jogada da partida, para o Judge (ver `Room.plays`). */
export interface JudgePlay {
  /** Posição da ação na partida. */
  count: number;
  turn: number;
  player: PlayerId;
  /** A ação, com os uids reais. */
  action: Action;
  /** A pergunta aberta antes da ação (null = o jogador agiu no próprio turno). */
  pending: Pending | null;
  /** Linhas do log que a ação gerou, com as secretas; `logFrom` = a posição da primeira no log da partida. */
  lines: LogEntry[];
  logFrom: number;
  /** Resposta dada pelo Judge no lugar do jogador: o nome de quem respondeu. */
  by?: string;
  /**
   * Milissegundos desde a jogada anterior (da sala, de qualquer jogador). Uma resposta vazia poucos
   * centésimos depois da anterior é toque duplo no celular, não decisão.
   */
  sinceMs?: number;
}

export interface JudgePlays {
  actionCount: number;
  names: [string, string];
  plays: JudgePlay[];
  /** A pergunta aberta agora (para o Judge responder no lugar do jogador). */
  pending: Pending | null;
  /** uid → número da carta, só das cartas citadas nas jogadas e nas perguntas. */
  cards: Record<string, string>;
  defs: Record<string, CardDef>;
}

/** A jogada `count` (`action`), do estado de antes (`before`) para o de depois (`after`). */
function playOf(count: number, before: GameState, action: Action, after: GameState): JudgePlay {
  const logFrom = before.log.length;
  return { count, turn: before.turn, player: action.player, action, pending: before.pending ?? null, lines: after.log.slice(logFrom), logFrom };
}

/** Cartas citadas por uma ação. */
function playRefs(a: Action): string[] {
  switch (a.type) {
    case 'playCard':
    case 'activate':
      return [a.uid];
    case 'attachDon':
    case 'detachDon':
      return [a.target];
    case 'attack':
      return [a.attacker, a.target];
    case 'counter':
      return a.target ? [a.uid, a.target] : [a.uid];
    case 'choose':
      return a.uids;
    case 'manual':
    case 'judge':
      return 'uid' in a.op ? [a.op.uid] : [];
    default:
      return [];
  }
}

/** Cartas citadas por uma pergunta (as opções, a carta de origem, as mostradas). */
function pendingRefs(p: Pending | null | undefined): string[] {
  if (!p) return [];
  switch (p.kind) {
    case 'selectTargets':
      return [p.source, ...p.options, ...(p.shown ?? [])];
    case 'block':
    case 'counter':
      return p.options;
    case 'lifeCard':
      return [p.card];
    case 'confirm':
    case 'manual':
      return [p.source];
    case 'option':
      return [p.source, ...(p.shown ?? []), ...(p.don ?? []).filter((d) => d !== 'active' && d !== 'rested')];
    default:
      return [];
  }
}

/**
 * Atraso da mesa de uma conexão: só quem vê as mãos assiste atrasado, com o atraso que escolheu (ou o padrão) e
 * nunca abaixo de `minHands` (MIN_HANDS_DELAY_MS, ou 0 onde o organizador liberou as mãos ao vivo; ver `Room.handsLive`).
 */
export function lateDelay(c: Pick<Connection, 'seat' | 'hands' | 'delay' | 'judge'>, minHands = MIN_HANDS_DELAY_MS): number {
  if (c.seat !== null || c.judge || !c.hands) return 0;
  return Math.max(minHands, c.delay === undefined ? HANDS_DELAY_MS : Math.min(MAX_DELAY_MS, Math.max(0, c.delay)));
}

/**
 * Cartas a mais na visão de quem vê as mãos (sempre da mesa atrasada): as duas mãos e a carta
 * da Vida que o dono está olhando.
 */
function handsOf(state: GameState): string[] {
  const p = state.pending;
  return [...state.players.flatMap((ps) => ps.hand), ...(p?.kind === 'lifeCard' ? [p.card] : [])];
}

/**
 * Como a mesa terminou: as mãos, as cartas da Vida e a próxima carta que cada um compraria (o topo do
 * deck, índice 0). É o que os dois jogadores (e o Judge) veem de uma partida de torneio encerrada: o
 * resto do deck continua fechado, como as listas, até o torneio terminar.
 */
function finalCardsOf(state: GameState): string[] {
  return state.players.flatMap((ps) => [...ps.hand, ...ps.life, ...ps.deck.slice(0, 1)]);
}

/** Relógio inicial de cada jogador na sala: o do torneio, ou o padrão das filas. */
const bankMs = (d: Pick<RoomData, 'tournament'>) => d.tournament?.clockMs ?? TIME_BANK_MS;

export function newRoomData(
  init: Pick<RoomData, 'queue' | 'format' | 'spoilers' | 'spoilerSet' | 'sealedSet' | 'sealedPod' | 'code' | 'tournament'> & { id?: string; seats: SeatInfo[] },
): RoomData {
  return {
    ...(init.tournament ? { tournament: init.tournament } : {}),
    ...(init.spoilers !== undefined ? { spoilers: init.spoilers } : {}),
    ...(init.spoilerSet ? { spoilerSet: init.spoilerSet } : {}),
    ...(init.sealedSet ? { sealedSet: init.sealedSet } : {}),
    ...(init.sealedPod ? { sealedPod: init.sealedPod } : {}),
    id: init.id ?? randomBytes(9).toString('base64url'),
    code: init.code,
    queue: init.queue,
    format: init.format,
    createdAt: Date.now(),
    seats: init.seats,
    seed128: null,
    chooseFirst: true,
    aliasSalt: randomBytes(16).toString('hex'),
    actions: [],
    remaining: [bankMs(init), bankMs(init)],
    result: null,
  };
}

export class Room {
  readonly data: RoomData;
  state: GameState | null = null;
  private aliases: Aliases | null = null;
  private readonly conns = new Set<Connection>();
  private running: PlayerId | null = null;
  /** Pausada pelo Judge: o relógio não corre e as jogadas são recusadas (`data.pause`). */
  private paused = false;
  /**
   * Desde quando o tempo do jogador da vez conta (ms). Logo depois de uma jogada fica no futuro: a
   * espera da animação dela (`motionHoldMs`) não é cobrada de ninguém (ver `commit`).
   */
  private since = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  /** Desde quando o jogador da vez está sem conexão. */
  private awaySince: number | null = null;
  /** Desde quando cada jogador humano está sem conexão com a sala, seja a vez de quem for (null = conectado). Só em memória. */
  private gone: [number | null, number | null] = [null, null];
  private recent: [number[], number[]] = [[], []];
  private lastEmote: [number, number] = [0, 0];
  /** Instantes das mensagens de chat recentes de cada assento (rate limit). */
  private chatTimes: [number[], number[]] = [[], []];
  /** Chat de quem assiste: as últimas mensagens (para quem chega) e os instantes das recentes de cada conta (ritmo). Só em memória. */
  private spectatorLog: SpectatorMessage[] = [];
  private spectatorTimes = new Map<string, number[]>();
  /**
   * Lançamento do dado do sorteio de cada assento (velocidade em larguras/alturas da
   * mesa por segundo). Só para a animação: o vencedor já saiu da seed. Fica em memória.
   */
  private diceThrows: [DiceThrow | null, DiceThrow | null] = [null, null];
  private diceAt: [number, number] = [0, 0];
  /** Mesas atrasadas, por atraso; cada uma só existe enquanto alguém assiste com aquele atraso. */
  private readonly lates = new Map<number, LateTable>();
  /** Emotes, chat, dados e revanche dos últimos MAX_DELAY_MS (para as mesas atrasadas que surgirem). Só em memória. */
  private recentEvents: LateEvent[] = [];
  private lastAction: Action | null = null;
  /** As jogadas da partida para o Judge (`plays`), registradas enquanto a mesa anda (`rebuild` e `commit`). */
  private plays_: JudgePlay[] = [];
  /** Último aviso de "sua vez" de cada assento. */
  private turnNoticeAt: [number, number] = [-Infinity, -Infinity];
  /** O jogador está com o app fora da tela (o navegador avisa em /focus). Só em memória. */
  private hidden: [boolean, boolean] = [false, false];
  /** Desde quando a mesa espera a jogada de quem está na vez agora (ou desde a retomada da pausa). Só em memória. */
  private actingSince = 0;
  /** Último sinal de vida de cada assento: uma jogada ou um toque na tela (`touch`). Só em memória. */
  private lastTouch: [number, number] = [0, 0];
  /** Jogador ausente por inatividade (partida de torneio; ver `INACTIVE_MS`) e desde quando está sem mexer em nada. */
  private idle_: { seat: PlayerId; at: number } | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly deps: Required<Pick<RoomDeps, 'now' | 'log'>> & RoomDeps;

  constructor(data: RoomData, deps: RoomDeps) {
    this.data = data;
    this.deps = { ...deps, now: deps.now ?? (() => Date.now()), log: deps.log ?? (() => {}) };
    if (data.seed128) this.rebuild();
  }

  get id() {
    return this.data.id;
  }

  get status(): RoomStatus {
    if (!this.state) return 'waiting';
    return this.state.phase === 'gameover' ? 'finished' : 'playing';
  }

  get ranked() {
    return this.data.queue === 'ranked';
  }

  /** As mãos dos jogadores podem aparecer para quem assiste (com o perfil e o atraso): torneio ou sala privada liberada. */
  get handsAllowed(): boolean {
    return this.data.queue === 'tournament' || (this.data.queue === 'private' && Boolean(this.data.showHands));
  }

  /**
   * As mãos podem aparecer ao vivo, sem o atraso mínimo: partida de torneio em que o organizador
   * liberou as mãos ao vivo. Fora disso, quem vê as mãos assiste com pelo menos MIN_HANDS_DELAY_MS.
   */
  get handsLive(): boolean {
    return this.data.queue === 'tournament' && Boolean(this.data.tournament?.liveHands);
  }

  /** Atraso mínimo de quem vê as mãos nesta sala (ms). */
  get minHandsDelay(): number {
    return this.handsLive ? 0 : MIN_HANDS_DELAY_MS;
  }

  /**
   * Tempo que o jogador da vez pode ficar desconectado antes de perder por abandono (ms). Nas partidas de
   * torneio é o que o organizador marcou, ou null: sem derrota automática, só o Judge decide. Fora delas
   * (filas, sala privada, treino e a Sala do Tempo, que é contra o bot), ABANDON_MS.
   */
  get abandonMs(): number | null {
    return this.data.queue === 'tournament' ? (this.data.tournament?.disconnectMs ?? null) : ABANDON_MS;
  }

  /** Atraso da mesa desta conexão (ver `lateDelay`). */
  delayOf(c: Pick<Connection, 'seat' | 'hands' | 'delay' | 'judge'>): number {
    return lateDelay(c, this.minHandsDelay);
  }

  private isLate(c: Connection): boolean {
    return this.delayOf(c) > 0;
  }

  /**
   * Partida de torneio: o fim não revela as cartas escondidas (o que sobrou no deck e na mão
   * do oponente), e o replay não sai da sala. As listas só se abrem quando o torneio termina,
   * na página dele; até lá, ninguém leva a lista do adversário da mesa.
   */
  get sealed(): boolean {
    return this.data.queue === 'tournament';
  }

  /**
   * Partida (série) de torneio decidida com este jogo: o vencedor chegou à maioria da melhor de N, ou o
   * Judge aplicou a derrota na partida inteira. Só então a mesa final se abre para os dois jogadores e
   * para o Judge (`finalCardsOf`): no meio da série, a mão de um jogo diria o que vem nos próximos.
   */
  get seriesOver(): boolean {
    const t = this.data.tournament;
    if (!t || !this.state || this.state.phase !== 'gameover') return false;
    if (t.matchLoss !== undefined) return true;
    const winner = this.state.winner;
    if (winner === null) return false;
    const seat = this.data.seats[winner];
    const id = seat?.bot ? t.virtualId : seat?.userId;
    return (id ? (t.wins[id] ?? 0) : 0) + 1 >= Math.floor(t.bestOf / 2) + 1;
  }

  seatOf(token: unknown): PlayerId | null {
    if (typeof token !== 'string') return null;
    const i = this.data.seats.findIndex((s) => s.token === token);
    return i === 0 || i === 1 ? i : null;
  }

  /** Segundo jogador entrou: embaralha e começa. `by`: quem entrou agora (não precisa de aviso). */
  start(by?: PlayerId) {
    if (this.state || this.data.seats.length !== 2) return;
    this.data.seed128 = [0, 1, 2, 3].map(() => randomInt(0, 2 ** 32) | 0);
    this.data.replayVersion = REPLAY_VERSION;
    this.data.engineTexts = Object.fromEntries(
      this.deps
        .cards(this.cardIds())
        .filter((c) => c.engineText)
        .map((c) => [c.id, c.engineText!]),
    );
    this.data.startedAt = this.deps.now();
    this.data.timeline = [];
    this.rebuild();
    this.save();
    this.broadcast();
    const seats = ([0, 1] as const).filter((p) => p !== by && this.away(p));
    if (seats.length) this.deps.onEvent?.(this, { type: 'start', seats });
  }

  private cardIds() {
    return [...new Set(this.data.seats.flatMap((s) => [s.deck.leader, ...s.deck.cards.map((c) => c.id)]))];
  }

  private config() {
    const [a, b] = this.data.seats;
    return {
      seed: 0,
      seed128: this.data.seed128!,
      chooseFirst: Boolean(this.data.chooseFirst),
      ...(this.data.firstPlayer !== undefined ? { firstPlayer: this.data.firstPlayer } : {}),
      ...(this.data.firstChooser !== undefined ? { firstChooser: this.data.firstChooser } : {}),
      ...(this.legacySetup ? { legacySetup: true } : {}),
      cards: pinEngineTexts(this.deps.cards(this.cardIds()), this.data.engineTexts),
      players: [
        { name: a.name, deck: a.deck, isBot: Boolean(a.bot) },
        { name: b.name, deck: b.deck, isBot: Boolean(b.bot) },
      ] as [{ name: string; deck: DeckList; isBot: boolean }, { name: string; deck: DeckList; isBot: boolean }],
    };
  }

  /** Partida começada antes da versão 9 dos replays: preparação antiga (ordem da Vida, "at the start of the game"). */
  get legacySetup(): boolean {
    return (this.data.replayVersion ?? 8) < 9;
  }

  /** Cria o jogo e refaz as ações gravadas (ao começar ou depois de reiniciar o servidor). */
  private rebuild() {
    const config = this.config();
    let state = createGame(config);
    let i = 0;
    const salt = this.data.aliasSalt;
    this.aliases = createAliases(state, () => `k${createHmac('sha256', salt).update(String(i++)).digest('base64url').slice(0, 10)}`);
    // Partida começada numa versão anterior do motor (deploy no meio do jogo): as perguntas que o motor
    // passou a fazer recebem a resposta que ele dava sozinho (`upgradeReplayActions`).
    if ((this.data.replayVersion ?? 8) < REPLAY_VERSION && this.data.actions.length) this.data.actions = upgradeReplayActions(config, this.data.actions);
    // Sem o instante das ações (sala gravada antes do campo, ou ações refeitas acima), elas contam
    // como feitas agora: a mesa atrasada nunca mostra as mãos de agora antes da hora.
    const now = this.deps.now();
    // O instante de cada jogada só vale para o intervalo entre elas se foi gravado de verdade.
    const timed = this.data.timeline?.length === this.data.actions.length;
    if (!timed) {
      this.data.timeline = this.data.actions.map(() => [now, this.data.remaining[0], this.data.remaining[1]]);
    }
    this.data.startedAt ??= now;
    // As jogadas para o Judge saem daqui e de `commit`, da própria mesa: refazer a partida depois, com as
    // cartas como estão no banco naquele momento, poderia dar outra mesa (uma carta corrigida no meio do jogo).
    const plays: JudgePlay[] = [];
    for (const [i, a] of this.data.actions.entries()) {
      const before = state;
      state = applyAction(before, a);
      const play = playOf(i, before, a, state);
      if (timed && i > 0) play.sinceMs = this.data.timeline![i][0] - this.data.timeline![i - 1][0];
      plays.push(play);
    }
    this.state = state;
    this.plays_ = plays;
    this.lastAction = this.data.actions[this.data.actions.length - 1] ?? null;
    // O tempo em que o servidor ficou fora do ar não conta para ninguém.
    this.startClock();
  }

  private startClock() {
    this.running = this.state && this.state.phase !== 'gameover' ? actingPlayer(this.state) : null;
    this.paused = Boolean(this.data.pause) && this.running !== null;
    if (!this.paused && this.data.pause) this.data.pause = null;
    if (!this.paused && this.data.manual) this.data.manual = null;
    this.since = this.deps.now();
    this.awaySince = null;
    this.actingSince = this.since;
    this.idle_ = null;
    this.updatePresence();
    this.schedule();
    this.scheduleIdle();
    this.driveBot();
  }

  // ------------------------------------------------------------------ ausência por inatividade (torneio)

  /** Tempo sem mexer em nada, na própria vez, até contar como ausente (ms); null fora das partidas de torneio. */
  get inactiveMs(): number | null {
    if (this.data.queue !== 'tournament') return null;
    return this.deps.inactiveMs === undefined ? INACTIVE_MS : this.deps.inactiveMs;
  }

  /** O jogador ausente por inatividade agora (o assento e desde quando está sem mexer em nada), ou null. */
  get idle(): { seat: PlayerId; at: number } | null {
    return this.idle_;
  }

  /** De quando conta a inatividade de quem está na vez: do último sinal de vida dele, ou de quando a vez passou a ele. */
  private idleBase(seat: PlayerId) {
    return Math.max(this.actingSince, this.lastTouch[seat]);
  }

  private scheduleIdle() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    const limit = this.inactiveMs;
    if (limit === null || this.running === null || this.paused || this.idle_ || this.data.seats[this.running]?.bot) return;
    const wait = this.idleBase(this.running) + limit - this.deps.now();
    this.idleTimer = setTimeout(() => this.checkIdle(), Math.max(0, wait) + 5);
  }

  /**
   * Passou o tempo sem nenhum sinal de vida de quem está na vez: ele fica ausente (a sala mostra isso aos dois
   * e ao Judge) e o aviso sai uma vez (`idle`: o Judge e o organizador são chamados; o jogador é avisado de que
   * pode levar a derrota). A partida segue, com o relógio dele correndo: qualquer toque dele desfaz a ausência.
   */
  private checkIdle() {
    this.idleTimer = null;
    const limit = this.inactiveMs;
    const seat = this.running;
    if (limit === null || seat === null || this.paused || this.idle_ || !this.state || this.state.phase === 'gameover') return;
    const base = this.idleBase(seat);
    if (this.deps.now() - base < limit) return this.scheduleIdle();
    this.idle_ = { seat, at: base };
    this.broadcast();
    this.deps.onEvent?.(this, { type: 'idle', seats: [seat] });
  }

  /**
   * Sinal de vida de um jogador (o navegador manda quando ele toca na tela; cada jogada também conta): quem
   * estava ausente por inatividade deixa de estar.
   */
  touch(seat: PlayerId) {
    this.lastTouch[seat] = this.deps.now();
    if (this.idle_?.seat === seat) {
      this.idle_ = null;
      this.broadcast();
    }
    if (seat === this.running) this.scheduleIdle();
  }

  /** Desconta do jogador da vez o tempo desde a última mudança (nada durante a pausa nem na espera da animação). */
  private settle() {
    const now = this.deps.now();
    if (this.running !== null && !this.paused) this.data.remaining[this.running] = Math.max(0, this.data.remaining[this.running] - Math.max(0, now - this.since));
    this.since = now;
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.running === null || this.paused) return;
    const now = this.deps.now();
    const left = this.data.remaining[this.running] - (now - this.since);
    const limit = this.abandonMs;
    const away = this.awaySince === null || limit === null ? Infinity : this.awaySince + limit - now;
    const wait = Math.max(0, Math.min(left, away));
    this.timer = setTimeout(() => this.tick(), wait + 5);
  }

  /** O relógio do jogador da vez acabou, ou ele está ausente há tempo demais. */
  private tick() {
    this.timer = null;
    if (this.running === null || this.paused || !this.state || this.state.phase === 'gameover') return;
    this.settle();
    const p = this.running;
    const now = this.deps.now();
    const limit = this.abandonMs;
    const abandoned = limit !== null && this.awaySince !== null && now - this.awaySince >= limit;
    if (this.data.remaining[p] > 0 && !abandoned) return this.schedule();
    try {
      this.commit({ type: 'timeout', player: p, ...(abandoned && this.data.remaining[p] > 0 ? { abandoned: true } : {}) });
    } catch (e) {
      this.deps.log(`Partida online ${this.id}: falha no fim por tempo: ${e instanceof Error ? e.message : e}`);
    }
  }

  /** Aplica uma ação já com uids reais e avisa todo mundo. */
  private commit(action: Action) {
    this.settle();
    const prev = this.state!;
    this.state = applyAction(prev, action);
    const now = this.deps.now();
    const lastAt = this.data.timeline?.length ? this.data.timeline[this.data.timeline.length - 1][0] : undefined;
    const play = playOf(this.data.actions.length, prev, action, this.state);
    if (lastAt !== undefined) play.sinceMs = now - lastAt;
    this.plays_.push(play);
    this.data.actions.push(action);
    // Escolha vazia logo depois da jogada anterior, com cartas à escolha: provável toque duplo (relatos
    // de "o efeito não funcionou" no celular). Fica no log do servidor e, pelo `sinceMs`, nas jogadas do Judge.
    if (action.type === 'choose' && !action.uids.length && prev.pending?.kind === 'selectTargets' && prev.pending.options.length && play.sinceMs !== undefined && play.sinceMs < QUICK_SKIP_MS) {
      const card = prev.defs[prev.cards[prev.pending.source]?.cardId]?.name ?? '?';
      this.deps.log(`Partida online ${this.id}: escolha vazia ${play.sinceMs} ms depois da jogada anterior (${this.data.seats[action.player]?.name ?? action.player}, ${card}, ${prev.pending.options.length} opções).`);
    }
    this.lastAction = action;
    const before = this.running;
    this.running = this.state.phase === 'gameover' ? null : actingPlayer(this.state);
    // A jogada é sinal de vida de quem a fez (não o fim por tempo nem a derrota aplicada); a vez de outro conta do zero.
    if (action.type !== 'timeout') this.lastTouch[action.player] = now;
    if (this.running !== before) this.actingSince = now;
    this.idle_ = null;
    this.scheduleIdle();
    /**
     * A espera da animação: enquanto a mesa anima esta jogada (cartas voando, DON!!, o ataque ou a
     * habilidade em destaque), quem está na vez não consegue agir, então o tempo dele só volta a
     * contar quando ela acaba. É o mesmo para os dois, com ou sem animação, e sai do estado (não do
     * navegador): ninguém ganha tempo desligando a animação nem pedindo mais espera.
     */
    const hold = this.running === null ? 0 : Math.round(motionHoldMs(prev, this.state, action));
    this.since += hold;
    (this.data.timeline ??= []).push([this.since - hold, this.data.remaining[0], this.data.remaining[1], hold]);
    if (this.running === null || this.connected(this.running)) this.awaySince = null;
    else this.awaySince ??= this.deps.now();
    this.schedule();
    this.driveBot();
    if (this.state.phase === 'gameover' && !this.data.result) {
      try {
        this.data.result = this.deps.finish?.(this) ?? { matchId: null, bounty: null };
      } catch (e) {
        this.deps.log(`Partida online ${this.id}: falha ao gravar o resultado: ${e instanceof Error ? e.message : e}`);
        this.data.result = { matchId: null, bounty: null, ...fail('resultNotSaved', 'Não foi possível gravar o resultado.') };
      }
    }
    this.save();
    this.broadcast();
    this.advanceLate();
    if (this.running !== null && this.running !== before) this.turnNotice(this.running);
  }

  /** Avisa que a vez passou para `seat`, se ele estiver longe do app (no máximo um aviso a cada TURN_NOTICE_MS). */
  private turnNotice(seat: PlayerId) {
    if (!this.away(seat)) return;
    const now = this.deps.now();
    if (now - this.turnNoticeAt[seat] < TURN_NOTICE_MS) return;
    this.turnNoticeAt[seat] = now;
    this.deps.onEvent?.(this, { type: 'turn', seats: [seat] });
  }

  /** Jogador humano sem conexão com a sala ou com o app fora da tela (quem recebe notificação). */
  private away(seat: PlayerId) {
    const s = this.data.seats[seat];
    return Boolean(s && !s.bot && (this.hidden[seat] || !this.connected(seat)));
  }

  /** O navegador do jogador avisa quando o app sai da tela ou volta para ela. */
  setVisible(seat: PlayerId, visible: boolean) {
    this.hidden[seat] = !visible;
  }

  /** Ação de um jogador, feita sobre a visão de versão `seq`. */
  act(seat: PlayerId, seq: unknown, raw: unknown): ActResult {
    if (!this.state || !this.aliases) return { ok: false, code: 409, ...fail('matchNotStarted', 'A partida ainda não começou.') };
    if (this.state.phase === 'gameover') return { ok: false, code: 409, ...fail('matchOver', 'A partida já terminou.') };
    if (this.paused) return { ok: false, code: 409, ...fail('roomPaused', 'A partida está pausada à espera do Judge.') };
    const action = raw as Action;
    if (!action || typeof action !== 'object' || typeof action.type !== 'string') {
      return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
    }
    if (action.player !== seat) return { ok: false, code: 403, ...fail('notYourAction', 'Essa ação não é sua.') };
    // `timeout` é do relógio do servidor; `manual` (mexer na mesa à mão) não existe mais nas partidas online.
    if (action.type === 'timeout' || action.type === 'manual') return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
    if (this.data.actions.length >= MAX_ACTIONS) return { ok: false, code: 409, ...fail('matchTooLong', 'Partida longa demais.') };
    // Desistir vale a qualquer momento; o resto precisa da visão atual.
    if (action.type !== 'concede' && seq !== this.state.actionCount) {
      return { ok: false, code: 409, ...fail('boardChanged', 'A mesa mudou; tente de novo.') };
    }
    const now = this.deps.now();
    const recent = (this.recent[seat] = this.recent[seat].filter((t) => now - t < RATE_WINDOW_MS));
    if (recent.length >= (this.deps.rateLimit ?? RATE_LIMIT)) return { ok: false, code: 429, ...fail('tooManyActions', 'Muitas ações em pouco tempo.') };
    recent.push(now);

    const real = actionFromView(this.state, this.aliases, action);
    if (typeof real === 'string') return { ok: false, code: 422, error: real };
    try {
      // applyAction não muda o estado anterior: uma ação recusada não deixa rastro.
      this.commit(real);
    } catch (e) {
      if (e instanceof IllegalActionError) return { ok: false, code: 422, error: e.message };
      this.deps.log(`Partida online ${this.id}: erro do motor: ${e instanceof Error ? e.stack : e}`);
      return e instanceof Error ? { ok: false, code: 422, error: e.message } : { ok: false, code: 422, ...fail('invalidAction', 'Ação inválida.') };
    }
    return { ok: true, actionCount: this.state.actionCount };
  }

  // ------------------------------------------------------------------ pausa (chamado de Judge)

  get isPaused() {
    return this.paused;
  }

  /**
   * Chamado de Judge: congela a partida. `by`: o assento que chamou (null = o próprio Judge ou o
   * organizador). O tempo de quem estava jogando para de contar, o abandono também, e as jogadas
   * dos dois são recusadas até `resume`; o chat continua aberto para falarem com o Judge.
   */
  pause(by: PlayerId | null): ActResult {
    if (!this.state || this.state.phase === 'gameover') return { ok: false, code: 409, ...fail('matchNotStarted', 'A partida ainda não começou.') };
    if (this.paused) return { ok: false, code: 409, ...fail('roomAlreadyPaused', 'A partida já está pausada.') };
    this.settle();
    const now = this.deps.now();
    this.paused = true;
    this.data.pause = { by, at: now };
    (this.data.pauses ??= []).push([now, null]);
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
    // Com o Judge chamado, a ausência por inatividade deixa de contar (ele decide na mesa).
    this.idle_ = null;
    this.scheduleIdle();
    this.save();
    this.broadcast();
    return { ok: true, actionCount: this.state.actionCount };
  }

  /** O Judge (ou o organizador) libera a partida: o relógio volta de onde parou e o abandono recomeça do zero. Sai do modo manual. */
  resume(): ActResult {
    if (!this.paused) return { ok: false, code: 409, ...fail('roomNotPaused', 'A partida não está pausada.') };
    const now = this.deps.now();
    this.paused = false;
    this.data.pause = null;
    this.data.manual = null;
    const last = this.data.pauses?.[this.data.pauses.length - 1];
    if (last && last[1] === null) last[1] = now;
    this.since = now;
    this.awaySince = this.running !== null && !this.connected(this.running) ? now : null;
    this.actingSince = now;
    this.schedule();
    this.scheduleIdle();
    this.driveBot();
    this.save();
    this.broadcast();
    return { ok: true, actionCount: this.state?.actionCount ?? 0 };
  }

  /**
   * O Judge (ou o organizador) aplica a derrota neste jogo a um jogador, com a partida pausada ou não.
   * Sem `judge`: derrota por desconexão, só enquanto o jogador está sem conexão (se ele voltou, a partida
   * segue); o jogo termina como abandono dele (o mesmo fim da derrota automática). Com `judge` (o nome de
   * quem decidiu): derrota por decisão do Judge (uma penalidade, por exemplo), conectado ou não; o histórico
   * diz quem aplicou. `match`: a derrota vale a série inteira (match loss): a sala anota o assento
   * (`tournament.matchLoss`, para a tela de fim mostrar a série decidida) e quem chamou fecha o placar.
   * Só em partida de torneio.
   */
  judgeLoss(seat: unknown, judge?: string, match = false): ActResult {
    if (this.data.queue !== 'tournament') return { ok: false, code: 409, ...fail('judgeLossTournamentOnly', 'A derrota aplicada pelo Judge só existe nas partidas de torneio.') };
    if (!this.state || this.state.phase === 'gameover') return { ok: false, code: 409, ...fail('matchNotStarted', 'A partida ainda não começou.') };
    if (seat !== 0 && seat !== 1) return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
    // Sem motivo escrito: só para quem está fora da mesa (desconectado) ou ausente por inatividade.
    if (!judge && this.connected(seat) && this.idle_?.seat !== seat) {
      return { ok: false, code: 409, ...fail('playerBackOnline', 'Este jogador está conectado: a derrota por desconexão só vale para quem está fora da mesa.') };
    }
    if (match && (!judge || !this.data.tournament)) return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
    try {
      if (match) this.data.tournament!.matchLoss = seat;
      this.commit(judge ? { type: 'timeout', player: seat, judge, ...(match ? { match: true } : {}) } : { type: 'timeout', player: seat, abandoned: true });
    } catch (e) {
      if (this.data.tournament) delete this.data.tournament.matchLoss;
      this.deps.log(`Partida online ${this.id}: falha na derrota aplicada pelo Judge: ${e instanceof Error ? e.message : e}`);
      return { ok: false, code: 422, ...fail('invalidAction', 'Ação inválida.') };
    }
    // O jogo acabou: não há mais o que pausar.
    if (this.paused) this.resume();
    return { ok: true, actionCount: this.state.actionCount };
  }

  // ------------------------------------------------------------------ modo manual do Judge

  get manualMode() {
    return this.data.manual ?? null;
  }

  /**
   * O Judge entra no modo manual (só em partida de torneio): a partida pausa, se ainda não estava
   * (`pausedNow`), e só ele mexe na mesa até sair (`leaveManual`) ou retomar (`resume`).
   */
  enterManual(by: { id: string; name: string }): ActResult & { pausedNow?: boolean } {
    if (this.data.queue !== 'tournament') return { ok: false, code: 409, ...fail('manualTournamentOnly', 'O modo manual só existe nas partidas de torneio.') };
    if (!this.state || this.state.phase === 'gameover') return { ok: false, code: 409, ...fail('matchNotStarted', 'A partida ainda não começou.') };
    if (this.data.manual) return { ok: false, code: 409, ...fail('roomAlreadyManual', 'A partida já está no modo manual.') };
    let pausedNow = false;
    if (!this.paused) {
      const r = this.pause(null);
      if (!r.ok) return r;
      pausedNow = true;
    }
    this.data.manual = { by: by.id, name: by.name, at: this.deps.now() };
    this.save();
    this.broadcast();
    return { ok: true, actionCount: this.state.actionCount, pausedNow };
  }

  /** Sai do modo manual; a partida continua pausada até o Judge retomar. */
  leaveManual(): ActResult {
    if (!this.data.manual) return { ok: false, code: 409, ...fail('roomNotManual', 'A partida não está no modo manual.') };
    this.data.manual = null;
    this.save();
    this.broadcast();
    return { ok: true, actionCount: this.state?.actionCount ?? 0 };
  }

  /** Recusa do modo manual: a sala precisa estar nele, com a mesa na versão que o Judge viu (`seq`). */
  private manualRefusal(seq: unknown): ActResult | null {
    if (!this.state || !this.aliases || this.state.phase === 'gameover') return { ok: false, code: 409, ...fail('matchNotStarted', 'A partida ainda não começou.') };
    if (!this.data.manual || !this.paused) return { ok: false, code: 409, ...fail('roomNotManual', 'A partida não está no modo manual.') };
    if (seq !== this.state.actionCount) return { ok: false, code: 409, ...fail('boardChanged', 'A mesa mudou; tente de novo.') };
    return null;
  }

  /**
   * As jogadas da partida inteira, para o Judge e o organizador conferirem o que cada jogador fez e
   * escolheu. Cada uma traz a ação com os uids reais, a pergunta
   * que estava aberta antes dela (`pending`, completa: os alvos que havia para escolher, a carta da
   * Vida…) e as linhas do log que ela gerou, com as secretas (o Judge vê tudo). `cards`/`defs` dão o
   * nome e o texto só das cartas citadas. Nunca vai a seed: com ela daria para prever o deck.
   */
  plays(): JudgePlays | null {
    const state = this.state;
    if (!state) return null;
    const answered = this.data.answeredBy ?? {};
    const plays = this.plays_.map((p) => (answered[p.count] ? { ...p, by: answered[p.count] } : p));
    const cards: Record<string, string> = {};
    const defs: Record<string, CardDef> = {};
    const cite = (uid: unknown) => {
      if (typeof uid !== 'string' || cards[uid] || !state.cards[uid]) return;
      const id = state.cards[uid].cardId;
      cards[uid] = id;
      defs[id] ??= state.defs[id];
    };
    for (const p of plays) {
      playRefs(p.action).forEach(cite);
      pendingRefs(p.pending).forEach(cite);
    }
    pendingRefs(state.pending).forEach(cite);
    return {
      actionCount: state.actionCount,
      names: [state.players[0].name, state.players[1].name],
      plays,
      pending: state.pending ?? null,
      cards,
      defs,
    };
  }

  /**
   * A jogada que gerou a linha `index` do log (o jogador aponta a jogada do problema pelo próprio
   * histórico, que tem as mesmas linhas, na mesma ordem). null = linha da preparação ou que não existe mais.
   */
  playAtLine(index: number): { count: number; turn: number } | null {
    const play = this.plays_.find((p) => index >= p.logFrom && index < p.logFrom + p.lines.length);
    return play ? { count: play.count, turn: play.turn } : null;
  }

  /**
   * Correção do Judge no modo manual, pelo lado de `player`: `op` é uma ferramenta manual (vira a ação
   * `judge` do motor, com o nome de quem corrigiu no log) e `action` é uma resposta no lugar do jogador
   * à pergunta aberta (`JUDGE_ANSWERS`: escolher os alvos, sim/não, uma opção, passar, concluir o efeito
   * manual ou encerrar o turno). As cartas vêm com os apelidos da visão do Judge (as duas mãos à vista)
   * ou com os uids de `plays` (o Judge vê tudo: as opções de uma escolha podem estar no deck). O
   * relógio continua parado.
   */
  judgeAct(seq: unknown, player: unknown, input: { op?: unknown; action?: unknown }): ActResult & { action?: Action } {
    const refused = this.manualRefusal(seq);
    if (refused) return refused;
    if (player !== 0 && player !== 1) return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
    if (this.data.actions.length >= MAX_ACTIONS) return { ok: false, code: 409, ...fail('matchTooLong', 'Partida longa demais.') };
    const state = this.state!;
    // Apelido, uid real ou a posição de uma carta virada na visão ("~0:life:2").
    const real = (ref: unknown): string | null => {
      if (typeof ref !== 'string') return null;
      const at = /^~([01]):(hand|deck|life):(\d+)$/.exec(ref);
      if (at) return state.players[Number(at[1]) as PlayerId][at[2] as 'hand' | 'deck' | 'life'][Number(at[3])] ?? null;
      const uid = this.aliases!.toUid[ref] ?? ref;
      return state.cards[uid] ? uid : null;
    };
    const bad = { ok: false as const, code: 422, ...fail('invalidAction', 'Ação inválida.') };
    let action: Action;
    if (input.op !== undefined) {
      const op = input.op as ManualOp;
      if (!op || typeof op !== 'object' || typeof op.op !== 'string') return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
      if ('uid' in op) {
        const uid = real(op.uid);
        if (!uid) return bad;
        action = { type: 'judge', player, op: { ...op, uid }, by: this.data.manual!.name };
      } else action = { type: 'judge', player, op, by: this.data.manual!.name };
    } else {
      const raw = (input.action ?? {}) as { type?: unknown; uids?: unknown; yes?: unknown; index?: unknown };
      if (!JUDGE_ANSWERS.includes(raw.type as (typeof JUDGE_ANSWERS)[number])) return { ok: false, code: 400, ...fail('invalidAction', 'Ação inválida.') };
      if (raw.type === 'choose') {
        if (!Array.isArray(raw.uids)) return bad;
        const uids = raw.uids.map(real);
        if (!uids.every((u): u is string => u !== null)) return bad;
        action = { type: 'choose', player, uids };
      } else if (raw.type === 'answer') {
        if (typeof raw.yes !== 'boolean') return bad;
        action = { type: 'answer', player, yes: raw.yes };
      } else if (raw.type === 'option') {
        if (typeof raw.index !== 'number' || !Number.isInteger(raw.index)) return bad;
        action = { type: 'option', player, index: raw.index };
      } else action = { type: raw.type as 'manualDone' | 'pass' | 'endTurn', player };
    }
    // Uma resposta no lugar do jogador fica marcada com o nome de quem respondeu (a correção `judge` já o
    // leva); se o motor recusar a ação, a marca sai junto.
    const at = this.data.actions.length;
    try {
      if (action.type !== 'judge') (this.data.answeredBy ??= {})[at] = this.data.manual!.name;
      this.commit(action);
    } catch (e) {
      if (this.data.actions.length === at && this.data.answeredBy) delete this.data.answeredBy[at];
      if (e instanceof IllegalActionError) return { ok: false, code: 422, error: e.message };
      this.deps.log(`Partida online ${this.id}: erro do motor na correção do Judge: ${e instanceof Error ? e.stack : e}`);
      return { ok: false, code: 422, ...fail('invalidAction', 'Ação inválida.') };
    }
    // A correção terminou a partida (K.O. no Líder sem Vida, deck vazio…): não há mais o que pausar.
    if (this.state!.phase === 'gameover' && this.paused) this.resume();
    return { ok: true, actionCount: this.state!.actionCount, action };
  }

  /** Se a vez é do bot do servidor, agenda a jogada dele. */
  private driveBot() {
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
    const seat = this.running;
    if (seat === null || this.paused || !this.data.seats[seat]?.bot) return;
    const hidden = hiddenDecision(this.state?.pending);
    const delay =
      this.deps.botDelayMs ??
      (hidden ? BOT_HIDDEN_DECISION_MS[0] + Math.random() * (BOT_HIDDEN_DECISION_MS[1] - BOT_HIDDEN_DECISION_MS[0]) : BOT_DELAY_MS);
    this.botTimer = setTimeout(() => this.botMove(seat), delay);
  }

  private botMove(seat: PlayerId) {
    this.botTimer = null;
    if (!this.state || !this.aliases || this.state.phase === 'gameover' || this.running !== seat) return;
    try {
      // Decide pela visão do bot, como faria um jogador: sem espiar a mão do oponente.
      const state = this.state;
      const aliases = this.aliases;
      const view = viewFor(state, seat, aliases);
      const level = this.data.botLevel ?? 'hard';
      // O Bot do Time joga com o perfil do deck (pesos, papéis das cartas, mulligan e o confronto com o Líder adversário)
      // e explica cada decisão para o painel do treinador (só quando alguém do Time está vendo).
      const profile = level === 'team' ? this.deps.botProfile?.(this.data.seats[seat]?.deckId ?? null, this.data.seats[seat]?.deck.leader ?? null) : undefined;
      const coached = level === 'team' && [...this.conns].some((c) => c.coach);
      // As jogadas da explicação vão como o bot as viu, com os apelidos das cartas: são os mesmos da visão de quem
      // joga (a sala tem um mapa só), então a mesa dá o nome de cada carta que ela já vê. Carta que só o bot vê (a mão
      // dele) fica "desconhecida" até aparecer; os uids de verdade nunca saem da sala.
      const explain = coached ? (e: BotExplanation) => this.emitCoach({ index: this.data.actions.length, seat, ...e }) : undefined;
      const personality = level === 'team' ? undefined : this.data.botPersonality;
      // A mão provável do oponente: o deck que o Líder dele costuma jogar (nunca a lista dele).
      const opp = this.data.seats[seat === 0 ? 1 : 0];
      const handGuess = level !== 'easy' ? (this.deps.botHandGuess?.(opp?.deck.leader ?? null, opp?.ownerHash ?? null) ?? undefined) : undefined;
      const over =
        profile || explain || personality || handGuess
          ? { ...(profile ? { profile } : {}), ...(explain ? { explain } : {}), ...(personality ? { personality } : {}), ...(handGuess ? { handGuess } : {}) }
          : undefined;
      const real = actionFromView(state, aliases, chooseBotAction(view, seat, level, over));
      if (typeof real === 'string') throw new Error(real);
      this.commit(real);
    } catch (e) {
      // Bot travado: desiste, para a partida não ficar parada.
      this.deps.log(`Partida online ${this.id}: o bot falhou: ${e instanceof Error ? e.message : e}`);
      try {
        this.commit({ type: 'concede', player: seat });
      } catch {
        /* a partida já terminou */
      }
    }
  }

  /** O jogador jogou o dado do sorteio: os outros veem o mesmo lançamento. */
  throwDice(seat: PlayerId, vx: unknown, vy: unknown): ActResult {
    const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
    if (!ok(vx) || !ok(vy)) return { ok: false, code: 400, ...fail('invalidDiceThrow', 'Lançamento inválido.') };
    if (!this.state || this.state.phase !== 'mulligan') return { ok: false, code: 409, ...fail('diceAlreadyRolled', 'O sorteio já passou.') };
    if (this.diceThrows[seat]) return { ok: true, actionCount: this.state.actionCount };
    const clamp = (v: number) => Math.max(-12, Math.min(12, v));
    const t = { seat, vx: clamp(vx), vy: clamp(vy) };
    this.diceThrows[seat] = t;
    this.diceAt[seat] = this.deps.now();
    this.emit('dice', t);
    return { ok: true, actionCount: this.state.actionCount };
  }

  emote(seat: PlayerId, emote: unknown): ActResult {
    if (!EMOTES.includes(emote as EmoteId)) return { ok: false, code: 400, ...fail('invalidEmote', 'Emote inválido.') };
    const now = this.deps.now();
    if (now - this.lastEmote[seat] < 3000) return { ok: false, code: 429, ...fail('emoteTooFast', 'Espere um pouco.') };
    this.lastEmote[seat] = now;
    this.emit('emote', { seat, emote });
    return { ok: true, actionCount: this.state?.actionCount ?? 0 };
  }

  /**
   * Mensagem de texto do chat da partida: limpa, limita o tamanho e a frequência, censura
   * palavrões e manda para todas as conexões (os espectadores também veem). Nada fica
   * gravado: o chat vive só na memória da sala.
   */
  chat(seat: PlayerId, text: unknown): ActResult {
    const clean = chatText(text, CHAT_MAX_LENGTH);
    if (!clean.ok) return clean;
    const now = this.deps.now();
    const pace = chatPace(this.chatTimes[seat], now);
    this.chatTimes[seat] = pace.recent;
    if (!pace.allowed) return chatTooFast();
    pace.recent.push(now);
    this.emit('chat', { seat, text: clean.text });
    return { ok: true, actionCount: this.state?.actionCount ?? 0 };
  }

  /**
   * Mensagem do chat de quem assiste, de uma conta (quem pode escrever é conferido pela rota). O texto segue as
   * regras do chat da partida (limpo, com tamanho máximo, palavrões censurados e um ritmo por conta) e vai só
   * para os espectadores: na hora para quem assiste ao vivo e, na mesa atrasada, depois do atraso dela, como
   * tudo o que ela mostra (quem está atrás não lê o comentário de uma jogada que ainda não viu).
   */
  spectatorSay(author: Pick<SpectatorMessage, 'userId' | 'name' | 'crew'>, text: unknown): SpectatorSayResult {
    const clean = chatText(text, SPECTATOR_CHAT_MAX_LENGTH);
    if (!clean.ok) return clean;
    const now = this.deps.now();
    const pace = chatPace(this.spectatorTimes.get(author.userId) ?? [], now);
    this.spectatorTimes.set(author.userId, pace.recent);
    if (!pace.allowed) return chatTooFast();
    pace.recent.push(now);
    const last = this.spectatorLog[this.spectatorLog.length - 1];
    const message: SpectatorMessage = { id: Math.max(now, (last?.id ?? 0) + 1), userId: author.userId, name: author.name, crew: author.crew, text: clean.text, at: now };
    this.spectatorLog.push(message);
    if (this.spectatorLog.length > SPECTATOR_CHAT_HISTORY) this.spectatorLog.splice(0, this.spectatorLog.length - SPECTATOR_CHAT_HISTORY);
    this.emit('spectatorChat', message);
    return { ok: true, message };
  }

  /** A conexão recebe este evento? O chat de quem assiste é só dos espectadores (ver `spectatorSay`). */
  private hears(conn: Connection, event: string) {
    return event !== 'spectatorChat' || (conn.seat === null && !conn.noSpectatorChat);
  }

  // ------------------------------------------------------------------ conexões

  connected(seat: PlayerId) {
    if (this.data.seats[seat]?.bot) return true;
    for (const c of this.conns) if (c.seat === seat) return true;
    return false;
  }

  /** Espectadores conectados agora. */
  get spectators() {
    let n = 0;
    for (const c of this.conns) if (c.seat === null) n++;
    return n;
  }

  /** Esta conta (ou navegador) joga nesta sala? */
  isPlayer(ownerHash: string | null, userId: string | null) {
    return this.data.seats.some((s) => !s.bot && ((ownerHash !== null && s.ownerHash === ownerHash) || (userId !== null && s.userId === userId)));
  }

  attach(conn: Connection) {
    this.deps.onPresence?.(this);
    // Mãos dos jogadores só onde são permitidas (torneio ou sala privada liberada); o Judge, só em sala de torneio.
    if (conn.hands && !this.handsAllowed) conn.hands = false;
    if (conn.judge && this.data.queue !== 'tournament') conn.judge = false;
    if (this.isLate(conn)) {
      // Quem já assistia atrasado recebe o que venceu antes de quem chega agora.
      this.advanceLate();
      // Sem a mesa atrasada (não deu para refazê-la), assiste ao vivo, só com a visão pública.
      if (!this.ensureLate(this.delayOf(conn))) Object.assign(conn, { hands: false, delay: 0 });
    }
    const late = this.lateOf(conn);
    // O painel do treinador é só do jogador do Time no treino contra o Bot do Time.
    if (conn.coach && (conn.seat === null || this.data.queue !== 'bot' || this.data.botLevel !== 'team')) conn.coach = false;
    this.conns.add(conn);
    this.updatePresence();
    this.sendState([conn]);
    if (conn.coach) for (const entry of this.coachLog) conn.send('coach', entry);
    // Quem chega para assistir recebe a conversa dos espectadores até ali (na mesa atrasada, até o instante que ela mostra).
    if (this.spectatorLog.length && this.hears(conn, 'spectatorChat')) {
      const cutoff = this.deps.now() - (late?.delay ?? 0);
      const log = this.spectatorLog.filter((m) => m.at <= cutoff);
      if (log.length) conn.send('spectatorChatLog', log);
    }
    // Quem chega durante o sorteio vê os dados já jogados (na mesa atrasada, os que já passaram do atraso).
    if ((late ? late.state : this.state)?.phase === 'mulligan') {
      const cutoff = this.deps.now() - (late?.delay ?? 0);
      this.diceThrows.forEach((t, i) => t && (!late || this.diceAt[i] <= cutoff) && conn.send('dice', t));
    }
    this.broadcastPresence();
    if (late) this.advanceLate();
  }

  detach(conn: Connection) {
    this.conns.delete(conn);
    this.deps.onPresence?.(this);
    this.updatePresence();
    this.broadcastPresence();
    if (this.isLate(conn)) this.advanceLate();
  }

  // ------------------------------------------------------------------ mesa atrasada

  /** A mesa atrasada de uma conexão (null = assiste ao vivo). */
  private lateOf(conn: Connection): LateTable | null {
    return this.isLate(conn) ? (this.lates.get(this.delayOf(conn)) ?? null) : null;
  }

  /** Guarda um evento fora do jogo para as mesas atrasadas (as atuais e as que surgirem). */
  private queueLate(event: string, data: unknown) {
    const e: LateEvent = { at: this.deps.now(), after: this.data.actions.length, event, data };
    this.recentEvents = this.recentEvents.filter((x) => x.at > e.at - MAX_DELAY_MS);
    this.recentEvents.push(e);
    for (const late of this.lates.values()) late.events.push(e);
    this.advanceLate();
  }

  /** Explicações das jogadas do bot nesta partida (painel do treinador): as últimas, para quem reconecta. */
  private coachLog: CoachEntry[] = [];

  /** Manda a explicação de uma jogada do bot para quem é do Time (e a guarda para quem reconectar). */
  private emitCoach(entry: CoachEntry) {
    this.coachLog.push(entry);
    if (this.coachLog.length > COACH_LOG_MAX) this.coachLog.splice(0, this.coachLog.length - COACH_LOG_MAX);
    const json = JSON.stringify(entry);
    for (const c of this.conns) if (c.coach) this.deliver(c, 'coach', json);
  }

  /** Manda um evento agora para quem assiste ao vivo e, depois do atraso, para quem assiste atrasado. */
  private emit(event: string, data: unknown) {
    const json = JSON.stringify(data);
    for (const c of this.conns) if (!this.isLate(c) && this.hears(c, event)) this.deliver(c, event, json);
    this.queueLate(event, data);
  }

  /** Refaz a mesa de `delay` atrás para o primeiro espectador com esse atraso. */
  private ensureLate(delay: number): boolean {
    if (this.lates.has(delay)) return true;
    if (!this.state) return false;
    try {
      const cutoff = this.deps.now() - delay;
      const timeline = this.data.timeline ?? [];
      let state = createGame(this.config());
      let count = 0;
      while (count < this.data.actions.length && timeline[count][0] <= cutoff) state = applyAction(state, this.data.actions[count++]);
      const events = this.recentEvents.filter((e) => e.at > cutoff);
      this.lates.set(delay, { delay, state, count, lastAction: count ? this.data.actions[count - 1] : null, events, timer: null });
      return true;
    } catch (e) {
      this.deps.log(`Partida online ${this.id}: falha ao montar a mesa atrasada: ${e instanceof Error ? e.message : e}`);
      return false;
    }
  }

  /** Avança todas as mesas atrasadas (e descarta as que ficaram sem espectador). */
  private advanceLate() {
    for (const late of [...this.lates.values()]) this.advanceTable(late);
  }

  /**
   * Leva uma mesa atrasada até `delay` atrás: aplica as ações e entrega os eventos que já passaram
   * do atraso, na ordem em que aconteceram, e agenda o próximo passo. Sem ninguém com esse
   * atraso, a mesa é descartada (volta a ser refeita quando alguém chegar).
   */
  private advanceTable(late: LateTable) {
    if (late.timer) clearTimeout(late.timer);
    late.timer = null;
    const viewers = [...this.conns].filter((c) => this.isLate(c) && this.delayOf(c) === late.delay);
    if (!viewers.length) {
      this.lates.delete(late.delay);
      return;
    }
    const cutoff = this.deps.now() - late.delay;
    const timeline = this.data.timeline ?? [];
    try {
      for (;;) {
        const event = late.events[0];
        if (event && event.at <= cutoff && event.after <= late.count) {
          late.events.shift();
          for (const c of viewers) if (this.hears(c, event.event)) c.send(event.event, event.data);
          continue;
        }
        const nextAt = late.count < this.data.actions.length ? timeline[late.count][0] : Infinity;
        if (nextAt <= cutoff) {
          const action = this.data.actions[late.count];
          late.state = applyAction(late.state, action);
          late.count++;
          late.lastAction = action;
          this.sendState(viewers);
          continue;
        }
        const wake = Math.min(nextAt, event?.at ?? Infinity);
        if (wake !== Infinity) late.timer = setTimeout(() => this.advanceTable(late), wake - cutoff + 5);
        return;
      }
    } catch (e) {
      // O motor é determinístico: não deveria acontecer. Quem assistia reconecta e a mesa é refeita.
      this.deps.log(`Partida online ${this.id}: falha na mesa atrasada: ${e instanceof Error ? e.message : e}`);
      this.lates.delete(late.delay);
      for (const c of viewers) c.end?.();
    }
  }

  /** Relógio de uma mesa atrasada: como estava `delay` atrás. */
  private lateClock(late: LateTable) {
    const at = this.deps.now() - late.delay;
    const timeline = this.data.timeline ?? [];
    const prev = late.count ? timeline[late.count - 1] : [this.data.startedAt ?? at, bankMs(this.data), bankMs(this.data)];
    const next = timeline[late.count];
    const remaining: [number, number] = [prev[1], prev[2]];
    const running = late.state.phase === 'gameover' ? null : actingPlayer(late.state);
    // A espera da animação da ação anterior (o tempo só conta depois dela).
    const hold = prev[3] ?? 0;
    if (running !== null) {
      // O tempo parado pelo Judge entre a ação anterior e este instante não conta.
      let pausedMs = 0;
      for (const [from, to] of this.data.pauses ?? []) pausedMs += Math.max(0, Math.min(to ?? this.deps.now(), at) - Math.max(from, prev[0]));
      // Nunca abaixo do que ele tinha na ação seguinte (o servidor pode ter ficado fora do ar no meio).
      remaining[running] = Math.max(next ? (running === 0 ? next[1] : next[2]) : 0, remaining[running] - Math.max(0, at - prev[0] - hold - pausedMs));
    }
    const pausedAt = this.data.pause && this.data.pause.at <= at ? this.data.pause : null;
    return { remaining, running, total: bankMs(this.data), awaySince: null, paused: Boolean(pausedAt), hold: running !== null && !pausedAt ? Math.max(0, prev[0] + hold - at) : 0 };
  }

  private updatePresence() {
    const now = this.deps.now();
    for (const seat of [0, 1] as const) {
      if (!this.data.seats[seat] || this.connected(seat)) this.gone[seat] = null;
      else this.gone[seat] ??= now;
    }
    if (this.running === null) return;
    if (this.connected(this.running)) this.awaySince = null;
    else this.awaySince ??= now;
    if (this.state) this.schedule();
  }

  /** Há quanto tempo cada jogador está sem conexão com a sala (ms; null = conectado). */
  private awayMs(): [number | null, number | null] {
    const now = this.deps.now();
    return [0, 1].map((s) => (this.gone[s] === null || this.connected(s as PlayerId) ? null : Math.max(0, now - this.gone[s]!))) as [number | null, number | null];
  }

  private broadcastPresence() {
    const presence = [0, 1].map((s) => this.connected(s as PlayerId));
    const json = JSON.stringify({ connected: presence, away: this.awayMs(), spectators: this.spectators });
    for (const c of this.conns) this.deliver(c, 'presence', json);
  }

  /** Avisos fora do jogo (revanche). `data` recebe null para os espectadores; quem vê as mãos recebe depois do atraso. */
  notify(event: string, data: (seat: PlayerId | null) => unknown) {
    for (const c of this.conns) if (!this.isLate(c)) c.send(event, data(c.seat));
    this.queueLate(event, data(null));
  }

  /** Estado novo para quem assiste ao vivo (a mesa atrasada avança sozinha, em `advanceLate`). */
  broadcast() {
    this.sendState([...this.conns].filter((c) => !this.isLate(c)));
  }

  /** O relógio agora. `hold`: por quantos ms o tempo do jogador da vez ainda fica parado pela animação da última jogada. */
  clock() {
    const now = this.deps.now();
    const remaining = [...this.data.remaining] as [number, number];
    const on = this.running !== null && !this.paused;
    if (on) remaining[this.running!] = Math.max(0, remaining[this.running!] - Math.max(0, now - this.since));
    return { remaining, running: this.running, total: bankMs(this.data), awaySince: this.awaySince, paused: this.paused, hold: on ? Math.max(0, this.since - now) : 0 };
  }

  /**
   * Resumo da sala (sem o jogo) para a conexão `seat` (null = espectador); com `late`, como estava
   * na mesa atrasada.
   */
  info(seat: PlayerId | null, late: LateTable | null = null) {
    const over = late ? late.state.phase === 'gameover' : this.status === 'finished';
    const away = this.awayMs();
    return {
      id: this.id,
      code: this.data.code,
      queue: this.data.queue,
      format: this.data.format,
      ...(this.data.spoilers !== undefined ? { spoilers: this.data.spoilers } : {}),
      ...(this.data.spoilerSet ? { spoilerSet: this.data.spoilerSet } : {}),
      ...(this.data.sealedSet ? { sealedSet: this.data.sealedSet } : {}),
      ...(this.data.sealedPod ? { sealedPod: this.data.sealedPod } : {}),
      tournament: this.data.tournament
        ? {
            id: this.data.tournament.id,
            name: this.data.tournament.name,
            round: this.data.tournament.round,
            label: this.data.tournament.label,
            matchId: this.data.tournament.matchId,
            game: this.data.tournament.game,
            bestOf: this.data.tournament.bestOf,
            /** Placar da série antes deste jogo, na ordem dos assentos (o bot da Sala do Tempo joga pelo virtual). */
            score: this.data.seats.map((s) => {
              const id = s.bot ? this.data.tournament!.virtualId : s.userId;
              return id ? (this.data.tournament!.wins[id] ?? 0) : 0;
            }),
            /** O assento que levou a derrota na partida inteira pelo Judge (a série acabou com este jogo). */
            ...(this.data.tournament.matchLoss !== undefined && over ? { matchLoss: this.data.tournament.matchLoss } : {}),
            /**
             * Oponente desconectado (só na sala de torneio; a Sala do Tempo é contra o bot): depois de quanto
             * tempo fora a mesa avisa para chamar o Judge, e a derrota automática marcada pelo organizador
             * (ms na vez do desconectado; null = só o Judge ou o organizador decide).
             */
            ...(this.data.queue === 'tournament' ? { awayNoticeMs: AWAY_NOTICE_MS, abandonMs: this.abandonMs, inactiveMs: this.inactiveMs } : {}),
          }
        : null,
      status: late ? (over ? 'finished' : 'playing') : this.status,
      you: seat,
      players: this.data.seats.map((s, i) => ({
        name: s.name,
        /** Conta do jogador (para o Judge dar warning); null sem login ou bot. */
        userId: s.bot ? null : s.userId,
        /** Bando do jogador (a mini logo na frente do nome); null sem bando, sem login ou bot. */
        crew: !s.bot && s.userId ? (this.deps.crewOf?.(s.userId) ?? null) : null,
        bounty: s.bounty,
        tier: s.tier,
        apprentice: Boolean(s.apprentice),
        leader: s.deck.leader,
        connected: this.connected(i as PlayerId),
        /** Há quanto tempo está sem conexão (ms; null = conectado). Na mesa atrasada não vale: a conexão é a de agora. */
        awayMs: late ? null : away[i],
        bot: Boolean(s.bot),
      })),
      spectators: this.spectators,
      clock: late ? this.lateClock(late) : this.clock(),
      /** Pausada pelo chamado de Judge (`by`: assento que chamou; null = o Judge/organizador). */
      pause: !late && this.paused && this.data.pause ? { by: this.data.pause.by, at: this.data.pause.at } : null,
      /** Jogador ausente por inatividade (só ao vivo, em partida de torneio): o assento e há quanto tempo está sem mexer em nada (ms). */
      idle: !late && !over && this.idle_ ? { seat: this.idle_.seat, ms: Math.max(0, this.deps.now() - this.idle_.at) } : null,
      /** Modo manual do Judge (só ao vivo): quem está corrigindo a mesa. */
      manual: !late && this.paused && this.data.manual ? { name: this.data.manual.name, at: this.data.manual.at } : null,
      result: over ? this.data.result : null,
      rematch: over ? (this.data.rematch ?? [false, false]) : [false, false],
      /** Treino contra o bot: o nível do bot do servidor (a nota e as marcações do Time citam o nível). */
      ...(this.data.botLevel ? { botLevel: this.data.botLevel } : {}),
      /** Treino contra o bot: o estilo do bot (ausente = equilibrado). */
      ...(this.data.botPersonality ? { botPersonality: this.data.botPersonality } : {}),
      /** Treino contra o bot: o deck que o bot joga (relatório do Bot do Time; os decks prontos não são segredo). */
      ...(this.data.queue === 'bot' ? { botDeckId: this.data.seats.find((s) => s.bot)?.deckId ?? null, botDeckName: this.data.seats.find((s) => s.bot)?.deck.name ?? null } : {}),
      /** As mãos dos jogadores podem aparecer para quem transmite (torneio ou sala privada liberada). */
      handsAllowed: this.handsAllowed,
      /** As mãos podem aparecer ao vivo, sem o atraso mínimo (torneio com mãos ao vivo). */
      handsLive: this.handsLive,
      /** Atraso da mesa desta conexão (ms); 0 = ao vivo. */
      delay: late ? late.delay : 0,
    };
  }

  /**
   * O que entra no `state` de uma conexão: a mesa (ao vivo ou atrasada) e as
   * cartas a mais (as mãos). Conexões com a mesma `key` recebem a mesma visão.
   */
  private viewOf(conn: Connection) {
    const late = this.lateOf(conn);
    // As mãos dos dois só saem da mesa atrasada (ou ao vivo para o Judge e, no torneio com mãos ao vivo,
    // para quem as vê sem atraso), onde são permitidas: fora disso, nada a mais.
    const hands = this.handsAllowed && Boolean((late && conn.hands) || (!late && (conn.judge || (conn.hands && this.handsLive))));
    // Partida de torneio decidida: os dois jogadores e o Judge veem como a mesa terminou (ver `finalCardsOf`).
    const final = this.sealed && !late && (conn.seat !== null || Boolean(conn.judge)) && this.seriesOver;
    return { late, hands, final, key: `${late?.delay ?? 0}:${conn.seat}:${hands ? 1 : 0}:${final ? 1 : 0}` };
  }

  /**
   * Partes do `state` iguais para todas as conexões com a mesma visão, já em JSON (fan-out
   * compartilhado): `viewFor` e a serialização rodam uma vez por visão e não uma vez por conexão,
   * então 100 espectadores sem mãos custam o mesmo que 1. Só `defs` e `log` dependem da conexão
   * (o que ela ainda não recebeu) e são montados por fora, em `stateJson`.
   */
  private sharedState(conn: Connection, v: ReturnType<Room['viewOf']>): SharedState {
    const state = v.late ? v.late.state : this.state;
    const lastAction = v.late ? v.late.lastAction : this.lastAction;
    const room = JSON.stringify(this.info(conn.seat, v.late));
    if (!state || !this.aliases) return { room, view: 'null', defs: {}, log: [], lastAction: 'null' };
    const extra = [...(v.hands ? handsOf(state) : []), ...(v.final ? finalCardsOf(state) : [])];
    const opts = { revealEnd: !this.sealed };
    const { defs, log, ...view } = viewFor(state, conn.seat, this.aliases, extra, opts);
    return {
      room,
      view: JSON.stringify(view),
      defs,
      log,
      lastAction: lastAction ? JSON.stringify(aliasRefs(state, conn.seat, this.aliases, lastAction, extra, opts)) : 'null',
    };
  }

  /**
   * O `state` de uma conexão (JSON): a visão compartilhada mais só as definições de cartas e as
   * linhas do log que esta conexão ainda não recebeu.
   */
  private stateJson(conn: Connection, shared: SharedState): string {
    const newDefs: Record<string, CardDef> = {};
    for (const id in shared.defs) {
      if (!conn.sentDefs.has(id)) {
        conn.sentDefs.add(id);
        newDefs[id] = shared.defs[id];
      }
    }
    const from = Math.min(conn.sentLog, shared.log.length);
    const entries: LogEntry[] = from === 0 ? shared.log : shared.log.slice(from);
    conn.sentLog = shared.log.length;
    return `{"room":${shared.room},"view":${shared.view},"defs":${JSON.stringify(newDefs)},"log":${JSON.stringify({ from, entries })},"lastAction":${shared.lastAction}}`;
  }

  /** Entrega um evento já serializado (ou o objeto, para conexões sem `sendJson`). */
  private deliver(conn: Connection, event: string, json: string) {
    if (conn.sendJson) conn.sendJson(event, json);
    else conn.send(event, JSON.parse(json));
  }

  /** Manda o `state` a estas conexões, calculando cada visão distinta uma só vez. */
  private sendState(conns: Iterable<Connection>) {
    const shared = new Map<string, SharedState>();
    for (const conn of conns) {
      const v = this.viewOf(conn);
      let s = shared.get(v.key);
      if (!s) shared.set(v.key, (s = this.sharedState(conn, v)));
      this.deliver(conn, 'state', this.stateJson(conn, s));
    }
  }

  /** Replay completo (só depois do fim da partida; nunca numa partida de torneio, `sealed`). */
  replay() {
    if (!this.state || this.state.phase !== 'gameover' || this.sealed) return null;
    return {
      format: 'gumgumfight-replay' as const,
      version: this.data.replayVersion ?? 8,
      seed: 0,
      seed128: this.data.seed128,
      firstPlayer: this.state.firstPlayer,
      // Houve a escolha do vencedor do sorteio (não quando a sala já definia quem começa).
      ...(this.state.rollWinner !== undefined ? { chooseFirst: true } : {}),
      // A escolha não veio do sorteio: a mesa já dizia quem escolhia.
      ...(this.state.noRoll && this.state.rollWinner !== undefined ? { firstChooser: this.state.rollWinner } : {}),
      names: this.data.seats.map((s) => s.name),
      crews: this.data.seats.map((s) => (!s.bot && s.userId ? (this.deps.crewOf?.(s.userId) ?? null) : null)),
      deckIds: this.data.seats.map((s) => s.deckId),
      decks: this.data.seats.map((s) => s.deck),
      actions: this.data.actions,
      engineTexts: this.data.engineTexts ?? {},
    };
  }

  private save() {
    this.deps.save?.(this);
  }

  /**
   * Para o relógio e fecha as conexões. `closed`: a sala acabou (cancelada ou
   * expirada) e o navegador não deve reconectar; sem isso (servidor desligando),
   * o navegador reconecta e encontra a sala refeita a partir do banco. `ended`: a sala de torneio
   * em espera fechou porque a partida foi decidida sem jogo (vai no aviso, para quem esperava nela).
   */
  dispose(closed = true, ended?: RoomEnded) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    for (const late of this.lates.values()) if (late.timer) clearTimeout(late.timer);
    this.lates.clear();
    for (const c of this.conns) {
      if (closed) c.send('closed', ended ? { ended } : {});
      c.end?.();
    }
    this.conns.clear();
  }
}
