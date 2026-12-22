// A régua do bot (docs/plano-bot-competitivo.md, seção 4.1): duas versões do bot, A e B, medidas uma contra a outra
// nos decks do meta, em partidas pareadas.
//
// Uma **versão** é o nível, os pesos por cima dos padrões, o perfil do deck ligado ou não, o deck provável do
// oponente ligado ou não e as opções da busca. Um **quarteto** são quatro partidas com a mesma semente e os mesmos
// dois decks nos mesmos lugares (o embaralhamento de cada deck é o mesmo nas quatro): A e B trocam de lugar, e cada
// lugar começa uma vez. O confronto entre os decks, a sorte da compra e a vantagem de quem começa se cancelam dentro
// do quarteto; o que sobra é a diferença entre as versões.
//
// A busca para por um teto de simulações (`maxSims`), não pelo relógio: a mesma série dá o mesmo resultado em
// qualquer máquina e com qualquer número de processos.

import {
  actingPlayer,
  actionFromView,
  applyAction,
  BOT_LEVELS,
  BOT_WEIGHTS,
  levelWeights,
  type BotLevel,
  type BotWeights,
  type CardData,
  chooseBotAction,
  createGame,
  type DeckGuess,
  deckGuessFrom,
  type DeckList,
  type DeckProfile,
  type GameState,
  identityAliases,
  isBotLevel,
  type LookaheadOptions,
  type PlannerOptions,
  type PlayerId,
  resetPlanner,
  viewFor,
} from '@gumgum/engine';

// ---------------------------------------------------------------------------
// Versão do bot
// ---------------------------------------------------------------------------

/** As opções da busca que uma versão pode trocar (o resto vem do nível). */
const PLANNER_KEYS = ['beamWidth', 'maxDepth', 'maxChoices'] as const;
type PlannerKey = (typeof PLANNER_KEYS)[number];

export interface BotVersion {
  name: string;
  level: BotLevel;
  /** Joga com o perfil do deck (`data/decks/meta/<id>.profile.json`), como o Bot do Time. */
  profile: boolean;
  /** Recebe o deck provável do Líder adversário (aqui, o deck do meta desse Líder), como no servidor. */
  handGuess: boolean;
  /** Teto de simulações da busca do turno. */
  maxSims: number;
  /** Pesos por cima dos padrões (os do perfil entram por cima destes). */
  weights?: Partial<BotWeights>;
  planner?: Partial<Pick<PlannerOptions, PlannerKey>>;
  /** Busca de dois turnos (D19): quantas linhas passam pela simulação do turno do oponente e em quantos mundos. */
  lookahead?: LookaheadOptions;
  /**
   * Muda só o desempate aleatório do bot. Duas versões iguais com `salt` diferente têm a mesma força e jogam
   * partidas diferentes: é o teste do ruído da régua (sem ele, versões iguais dão 2 a 2 em todo quarteto).
   */
  salt?: number;
}

/**
 * O teto padrão: 800 simulações é onde o relógio de 600 ms do nível Time corta a busca na máquina em que a régua foi
 * calibrada (cerca de 1 turno em 10 passa disso). Os níveis mais rasos quase nunca chegam lá.
 */
export const DEFAULT_MAX_SIMS = 800;

/** A versão de um nível como o servidor a joga: só o Time usa o perfil; o fácil não deduz a mão do oponente. */
export function versionOfLevel(level: BotLevel): BotVersion {
  return { name: level, level, profile: level === 'team', handGuess: level !== 'easy', maxSims: DEFAULT_MAX_SIMS };
}

/** Confere uma versão vinda de um json; devolve a versão ou a mensagem do erro. */
export function parseVersion(raw: unknown, fallbackName: string): BotVersion | string {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return 'a versão precisa ser um objeto json';
  const r = raw as Record<string, unknown>;
  const known = ['name', 'level', 'profile', 'handGuess', 'maxSims', 'weights', 'planner', 'salt', 'lookahead'];
  const extra = Object.keys(r).filter((k) => !known.includes(k));
  if (extra.length) return `campo desconhecido: ${extra.join(', ')} (valem: ${known.join(', ')})`;
  if (!isBotLevel(r.level)) return `"level" precisa ser um de: ${BOT_LEVELS.join(', ')}`;
  const base = versionOfLevel(r.level);
  const v: BotVersion = { ...base, name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 60) : fallbackName };
  for (const k of ['profile', 'handGuess'] as const) {
    if (r[k] === undefined) continue;
    if (typeof r[k] !== 'boolean') return `"${k}" precisa ser true ou false`;
    v[k] = r[k];
  }
  const positiveInt = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x > 0;
  if (r.maxSims !== undefined) {
    if (!positiveInt(r.maxSims)) return '"maxSims" precisa ser um inteiro positivo';
    v.maxSims = r.maxSims as number;
  }
  if (r.salt !== undefined) {
    if (!positiveInt(r.salt)) return '"salt" precisa ser um inteiro positivo';
    v.salt = r.salt as number;
  }
  if (r.weights !== undefined) {
    if (!r.weights || typeof r.weights !== 'object' || Array.isArray(r.weights)) return '"weights" precisa ser um objeto';
    const defaults = BOT_WEIGHTS as unknown as Record<string, unknown>;
    for (const [k, value] of Object.entries(r.weights as Record<string, unknown>)) {
      const d = defaults[k];
      const sameShape = Array.isArray(d) ? Array.isArray(value) && value.length === d.length && value.every((n) => typeof n === 'number' && Number.isFinite(n)) : typeof d === 'number' && typeof value === 'number' && Number.isFinite(value);
      if (!sameShape) return `peso inválido em "weights": ${k} (precisa existir nos pesos padrão do bot e ter o mesmo formato)`;
    }
    v.weights = r.weights as Partial<BotWeights>;
  }
  if (r.planner !== undefined) {
    if (!r.planner || typeof r.planner !== 'object' || Array.isArray(r.planner)) return '"planner" precisa ser um objeto';
    for (const [k, value] of Object.entries(r.planner as Record<string, unknown>)) {
      if (!PLANNER_KEYS.includes(k as PlannerKey)) return `opção desconhecida em "planner": ${k} (valem: ${PLANNER_KEYS.join(', ')})`;
      if (!positiveInt(value)) return `"planner.${k}" precisa ser um inteiro positivo`;
    }
    v.planner = r.planner as BotVersion['planner'];
  }
  if (r.lookahead !== undefined) {
    const la = r.lookahead as Record<string, unknown> | null;
    if (!la || typeof la !== 'object' || Array.isArray(la)) return '"lookahead" precisa ser um objeto { lines, worlds }';
    const extra = Object.keys(la).find((k) => k !== 'lines' && k !== 'worlds');
    if (extra) return `opção desconhecida em "lookahead": ${extra} (valem: lines, worlds)`;
    if (!positiveInt(la.lines) || !positiveInt(la.worlds)) return '"lookahead.lines" e "lookahead.worlds" precisam ser inteiros positivos';
    if (!v.handGuess) return '"lookahead" precisa do deck provável do oponente ("handGuess": true)';
    v.lookahead = { lines: la.lines as number, worlds: la.worlds as number };
  }
  return v;
}

// ---------------------------------------------------------------------------
// Decks e a ordem dos quartetos
// ---------------------------------------------------------------------------

export interface ReguaDeck {
  id: string;
  list: DeckList;
  profile: DeckProfile | null;
  /** O deck provável que o oponente deduz ao ver o Líder deste deck. */
  guess: DeckGuess | null;
}

/** As cartas que as listas usam (o id da lista pode trazer a arte: `OP01-001_p1`). */
export function cardsOf(all: CardData[], lists: DeckList[]): { cards: CardData[]; missing: string[] } {
  const ids = new Set(lists.flatMap((d) => [d.leader, ...d.cards.map((c) => c.id)]));
  const bases = new Set([...ids].map((id) => id.split('_')[0]));
  const cards = all.filter((c) => ids.has(c.id) || bases.has(c.id));
  const have = new Set(cards.map((c) => c.id));
  return { cards, missing: [...bases].filter((id) => !have.has(id)) };
}

export function reguaDeck(id: string, list: DeckList, profile: DeckProfile | null, cards: CardData[]): ReguaDeck {
  const byId = new Map(cards.map((c) => [c.id, c]));
  // Com as definições: a busca de dois turnos (D19) sorteia a mão do oponente com cartas de verdade.
  const guess = deckGuessFrom(list.leader, list.cards, byId, `meta:${id}`, true);
  return { id, list, profile, guess: guess.cards.length ? guess : null };
}

/** Sorteio com semente (o mesmo gerador da medição da rotina do meta). */
export function seeded(seed: number): () => number {
  let r = seed >>> 0;
  return () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

export interface QuartetSpec {
  q: number;
  /** A semente das quatro partidas. */
  seed: number;
  /** Os decks dos lugares 0 e 1 (índices na lista de decks). */
  decks: [number, number];
}

/**
 * O quarteto de número `q`: cada rodada passa por todos os pares de decks uma vez, numa ordem sorteada pela semente
 * da série; nas rodadas ímpares os dois decks trocam de lugar.
 */
export function quartetSpec(q: number, deckCount: number, seed: number): QuartetSpec {
  if (deckCount < 2) throw new Error('A régua precisa de pelo menos 2 decks.');
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < deckCount; i++) for (let j = i + 1; j < deckCount; j++) pairs.push([i, j]);
  const random = seeded(seed * 31 + 17);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const round = Math.floor(q / pairs.length);
  const [x, y] = pairs[q % pairs.length];
  return { q, seed: seed + q, decks: round % 2 ? [y, x] : [x, y] };
}

// ---------------------------------------------------------------------------
// As partidas
// ---------------------------------------------------------------------------

export interface GameResult {
  /** O lugar da versão A nesta partida. */
  aSeat: PlayerId;
  first: PlayerId;
  /** null: a partida não terminou no limite de ações. */
  winner: 'A' | 'B' | null;
  turns: number;
}

/**
 * O que uma versão fez nas partidas: as buscas do turno e quantas o teto cortou; com a busca de dois turnos, quantas
 * vezes ela comparou linhas e quantas trocou a melhor linha do turno por outra.
 */
export interface SearchCount {
  searches: number;
  cut: number;
  lookahead: number;
  switched: number;
}

export const emptyCount = (): SearchCount => ({ searches: 0, cut: 0, lookahead: 0, switched: 0 });

export interface QuartetResult {
  q: number;
  seed: number;
  /** Os ids dos decks dos lugares 0 e 1. */
  decks: [string, string];
  /** A fração dos pontos de A nas quatro partidas (vitória 1, partida sem fim 0,5). */
  score: number;
  games: GameResult[];
  a: SearchCount;
  b: SearchCount;
}

export interface ReguaContext {
  cards: CardData[];
  decks: ReguaDeck[];
  a: BotVersion;
  b: BotVersion;
  /** A semente da série. */
  seed: number;
}

const MAX_ACTIONS = 4000;

/** As opções do bot de uma versão no lugar `seat`, com o deck `own` contra o deck `opp`. */
function botOptions(v: BotVersion, own: ReguaDeck, opp: ReguaDeck, random: () => number, count: SearchCount): Partial<PlannerOptions> {
  return {
    ...v.planner,
    random,
    maxSims: v.maxSims,
    // Os pesos da versão vão por cima dos do nível dela (o Time tem o relógio do D21).
    ...(v.weights ? { weights: { ...levelWeights(v.level), ...v.weights } } : {}),
    ...(v.profile && own.profile ? { profile: own.profile } : {}),
    ...(v.handGuess && opp.guess ? { handGuess: opp.guess } : {}),
    ...(v.lookahead ? { lookahead: v.lookahead } : {}),
    onSearch: (_sims, cut) => {
      count.searches++;
      if (cut) count.cut++;
    },
    onLookahead: (pick) => {
      count.lookahead++;
      if (pick > 0) count.switched++;
    },
  };
}

/** Uma partida: os decks `decks` nos lugares 0 e 1, a versão A no lugar `aSeat`, `first` começando. */
function playGame(ctx: ReguaContext, spec: QuartetSpec, aSeat: PlayerId, first: PlayerId, counts: { a: SearchCount; b: SearchCount }): GameResult {
  const decks = [ctx.decks[spec.decks[0]], ctx.decks[spec.decks[1]]];
  let s: GameState = createGame({
    seed: spec.seed,
    firstPlayer: first,
    cards: ctx.cards,
    players: [
      { name: aSeat === 0 ? 'A' : 'B', deck: decks[0].list, isBot: true },
      { name: aSeat === 0 ? 'B' : 'A', deck: decks[1].list, isBot: true },
    ],
  });
  const aliases = identityAliases(s);
  resetPlanner();
  // O desempate de cada lugar sai da semente e do lugar, não de quem começa nem de qual versão está nele (a não ser
  // pelo `salt` da versão): nas quatro partidas do quarteto, o mesmo lugar recebe os mesmos sorteios.
  const seats = ([0, 1] as const).map((seat) => {
    const isA = seat === aSeat;
    const v = isA ? ctx.a : ctx.b;
    const random = seeded(spec.seed * 7919 + seat * 104729 + 1 + (v.salt ?? 0) * 15485863);
    return { level: v.level, over: botOptions(v, decks[seat], decks[1 - seat], random, isA ? counts.a : counts.b) };
  });
  for (let i = 0; i < MAX_ACTIONS && s.phase !== 'gameover'; i++) {
    const p = actingPlayer(s)!;
    const a = chooseBotAction(viewFor(s, p, aliases), p, seats[p].level, seats[p].over);
    const action = actionFromView(s, aliases, a);
    if (typeof action === 'string') throw new Error(`ação inválida do bot (quarteto ${spec.q}, semente ${spec.seed}): ${action}`);
    s = applyAction(s, action);
  }
  const done = s.phase === 'gameover' && s.winner !== null;
  return { aSeat, first, winner: done ? (s.winner === aSeat ? 'A' : 'B') : null, turns: s.turn };
}

export function playQuartet(ctx: ReguaContext, q: number): QuartetResult {
  const spec = quartetSpec(q, ctx.decks.length, ctx.seed);
  const counts = { a: emptyCount(), b: emptyCount() };
  const games: GameResult[] = [];
  for (const aSeat of [0, 1] as const) for (const first of [0, 1] as const) games.push(playGame(ctx, spec, aSeat, first, counts));
  const points = games.reduce((n, g) => n + (g.winner === 'A' ? 1 : g.winner === null ? 0.5 : 0), 0);
  return { q, seed: spec.seed, decks: [ctx.decks[spec.decks[0]].id, ctx.decks[spec.decks[1]].id], score: points / games.length, games, ...counts };
}
