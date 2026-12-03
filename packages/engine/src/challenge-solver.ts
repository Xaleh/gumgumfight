// Analisador de desafios: joga todas as linhas possíveis de quem resolve (o oponente responde sempre igual, pelas
// regras do desafio) e mede o quanto o desafio é apertado: quantas decisões tem a linha mais curta, a chance de
// resolver jogando ao acaso, em quantos pontos da solução uma jogada plausível põe tudo a perder e quantas soluções
// de fato diferentes existem.
//
// Serve para montar e graduar desafios (a escala Fácil / Médio / Difícil sai destes números) e para conferir que um
// desafio tem a solução que o autor pensou, e não outra mais simples. Nunca roda para quem está jogando.

import { actingPlayer, legalActions } from './actions';
import { type ChallengeSpec, type ChallengeStatus, challengeStatus, runChallenge, SOLVER } from './challenge';
import { cardDef } from './engine';
import type { Action, GameState } from './types';

export interface ChallengeAnalysis {
  /** A busca terminou dentro do limite de mesas (sem isso, os números são um piso e a dificuldade não é medida). */
  complete: boolean;
  /** Mesas diferentes visitadas. */
  states: number;
  solvable: boolean;
  /** Decisões da linha mais curta que resolve (DON!! seguidos na mesma carta contam uma vez). */
  steps: number;
  /** Linhas completas diferentes (a ordem de anexar DON!! não conta) e quantas delas resolvem. */
  lines: number;
  winningLines: number;
  /** Chance de resolver jogando ao acaso, sem passar a vez enquanto houver outra jogada. De 0 a 1. */
  luck: number;
  /** Pontos da linha mais curta em que outra jogada (que não seja passar a vez) deixa o desafio sem solução. */
  traps: number;
  /**
   * Soluções de fato diferentes: conjuntos distintos de jogadas (sem contar DON!! nem a ordem) entre as linhas que
   * resolvem. 1 = solução única. Para de contar em `PLAN_CAP`.
   */
  plans: number;
  /** Primeiras jogadas possíveis e quantas delas ainda deixam o desafio com solução. */
  firstMoves: number;
  goodFirstMoves: number;
  /** A linha mais curta que resolve (ações de quem joga). */
  solution: Action[];
  /** Dificuldade medida, de 1 a 3 (null = sem solução ou busca incompleta). */
  level: 1 | 2 | 3 | null;
}

export interface AnalyzeOptions {
  /** Limite de mesas diferentes (padrão 60 000). */
  maxStates?: number;
}

export interface AnalyzeAsyncOptions extends AnalyzeOptions {
  /** Tempo máximo, em ms (padrão 20 000): passou disso, a medida sai incompleta. */
  maxMs?: number;
  /** Quanto a busca trabalha antes de devolver a vez ao resto do programa, em ms (padrão 12). */
  sliceMs?: number;
}

/** Teto da contagem de soluções diferentes (acima disso o desafio já é frouxo). */
export const PLAN_CAP = 24;

/**
 * O que identifica uma mesa: tudo menos o histórico, as definições e o que só serve para desfazer. Vira dois números
 * de 32 bits (a mesa escrita por extenso tem alguns KB, e a busca guarda dezenas de milhares delas).
 */
function keyOf(s: GameState, donOn: string | null): string {
  const { log: _log, defs: _defs, cards: _cards, cancel: _cancel, checkpoint: _checkpoint, actionCount: _count, ...rest } = s as GameState & { actionCount?: number };
  const text = JSON.stringify(rest);
  let a = 0x811c9dc5;
  let b = 5381;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = (Math.imul(b, 33) + c) | 0;
  }
  return `${donOn ?? ''}|${a >>> 0}|${b >>> 0}|${text.length}`;
}

/** Jogadas que a busca experimenta (desfazer e tirar DON!! só voltam atrás). */
const SEARCHED = new Set<Action['type']>(['playCard', 'attachDon', 'activate', 'attack', 'endTurn', 'choose', 'answer', 'counter', 'pass', 'option']);

const fieldCard = (s: GameState, uid: string) => {
  const me = s.players[SOLVER];
  return [me.leader, ...me.characters].find((c) => c.uid === uid);
};

/** A carta tem efeito contínuo ligado por [DON!! xN] (o DON!! nela vale mesmo sem ela agir). */
const donPassive = (s: GameState, uid: string) => cardDef(s, uid).abilities.some((ab) => ab.don && ab.timing !== 'whenAttacking' && ab.timing !== 'activateMain');

/**
 * As jogadas que a busca experimenta na mesa `s`. Duas podas, que não mudam o que tem solução e tiram da conta o que
 * ninguém faria:
 *   - DON!! numa carta virada (ela não ataca mais; se um efeito a levantar, o DON!! pode ir depois), a não ser que
 *     ela tenha efeito contínuo ligado por [DON!! xN];
 *   - depois de um DON!! em `donOn`, só mais DON!! nela ou uma jogada dela (ver `visit`).
 */
function movesOf(s: GameState, donOn: string | null): Action[] {
  const bound = donOn !== null && !donPassive(s, donOn);
  return legalActions(s, SOLVER).filter((a) => {
    if (!SEARCHED.has(a.type)) return false;
    if (a.type === 'attachDon') {
      if (bound && a.target !== donOn) return false;
      return !fieldCard(s, a.target)?.rested || donPassive(s, a.target);
    }
    if (!bound) return true;
    if (a.type === 'attack') return a.attacker === donOn;
    if (a.type === 'activate') return a.uid === donOn;
    return false;
  });
}

/**
 * Uma jogada de quem resolve e as respostas do oponente. O histórico não entra na conta e só pesaria: cada jogada
 * copia a mesa inteira, e a busca faz dezenas de milhares delas.
 */
function step(s: GameState, spec: ChallengeSpec, a: Action): GameState | null {
  const run = runChallenge(s, spec, [a]);
  if (run.error) return null;
  if (run.state.log.length) run.state.log = [];
  return run.state;
}

/** A jogada como parte de uma solução: quem fez o quê em quem, pelo número da carta (DON!! não conta). */
function label(s: GameState, a: Action): string | null {
  const id = (uid: string) => {
    const owner = s.players.findIndex((p) => p.leader.uid === uid);
    return owner >= 0 ? `L${owner}` : (s.cards[uid]?.cardId ?? uid);
  };
  switch (a.type) {
    case 'attachDon':
    case 'endTurn':
      return null;
    case 'playCard':
      return `play:${id(a.uid)}`;
    case 'activate':
      return `act:${id(a.uid)}:${a.ability}`;
    case 'attack':
      return `atk:${id(a.attacker)}>${id(a.target)}`;
    case 'choose':
      return `pick:${a.uids.map(id).sort().join('+')}`;
    case 'counter':
      return `ctr:${id(a.uid)}`;
    case 'answer':
      return `ans:${a.yes}`;
    case 'option':
      return `opt:${a.index}`;
    default:
      return a.type;
  }
}

const SOLVED_PLANS: ReadonlySet<string> = new Set(['']);
const NO_PLANS: ReadonlySet<string> = new Set();

interface Node {
  /** Linhas completas a partir daqui e quantas resolvem. */
  lines: number;
  wins: number;
  luck: number;
  /** Decisões até resolver pela linha mais curta (Infinity = sem solução). */
  steps: number;
  best: Action | null;
  /** Jogadas possíveis aqui (sem passar a vez) e quantas mantêm a solução. */
  moves: number;
  good: number;
  /** Soluções diferentes daqui em diante: as jogadas de cada uma, em ordem alfabética (até `PLAN_CAP`). */
  plans: ReadonlySet<string>;
}

/**
 * Dificuldade medida. A régua olha para o que faz um desafio ser difícil de verdade: solução comprida (`steps`),
 * armadilhas no caminho (`traps`) e pouca chance de acertar tentando (`luck`).
 *
 *   Difícil  8 ou mais decisões, 6 ou mais armadilhas e menos de 0,1% de chance ao acaso
 *   Médio    6 ou mais decisões, 3 ou mais armadilhas e menos de 1% de chance ao acaso
 *   Fácil    o resto
 */
export function measuredLevel(a: Pick<ChallengeAnalysis, 'solvable' | 'complete' | 'luck' | 'steps' | 'traps'>): 1 | 2 | 3 | null {
  if (!a.solvable || !a.complete) return null;
  if (a.steps >= 8 && a.traps >= 6 && a.luck < 0.001) return 3;
  if (a.steps >= 6 && a.traps >= 3 && a.luck < 0.01) return 2;
  return 1;
}

/** A cada quantas mesas novas a busca oferece uma pausa (ver `analyzeChallengeAsync`). */
const YIELD_EVERY = 64;

/**
 * A busca, em passos: devolve `undefined` a cada `YIELD_EVERY` mesas novas, para quem chama poder parar ou ceder a
 * vez, e termina com a medida. `stop()` verdadeiro encerra a busca como se o limite de mesas tivesse chegado.
 */
function* search(start: GameState, spec: ChallengeSpec, maxStates: number, stop: () => boolean): Generator<undefined, ChallengeAnalysis, void> {
  const turn = start.turn;
  const memo = new Map<string, Node>();
  let complete = true;
  const ended = (status: ChallengeStatus): Node => {
    const won = status === 'solved';
    return { lines: 1, wins: won ? 1 : 0, luck: won ? 1 : 0, steps: won ? 0 : Infinity, best: null, moves: 0, good: 0, plans: won ? SOLVED_PLANS : NO_PLANS };
  };

  /**
   * `donOn`: a carta que acabou de receber DON!! (null = a jogada anterior não foi um DON!!). Depois de um DON!!, só
   * vale mais DON!! na mesma carta ou uma jogada dela (atacar, ativar): pôr o DON!! antes da hora não ganha nada, e
   * sem essa regra "DON!! no Líder, depois no Zoro" e "no Zoro, depois no Líder" contariam como linhas diferentes.
   * Carta com efeito contínuo ligado por [DON!! xN] fica de fora da regra (o DON!! nela muda o resto da mesa).
   */
  function* visit(s: GameState, donOn: string | null): Generator<undefined, Node, void> {
    const status = challengeStatus(s, spec, turn);
    if (status !== 'playing') return ended(status);
    const key = keyOf(s, donOn);
    const seen = memo.get(key);
    if (seen) return seen;
    const dead = ended('failed');
    if (memo.size >= maxStates || stop()) {
      complete = false;
      return dead;
    }
    // Reserva a entrada (uma mesa não volta a si mesma num turno, mas a guarda evita laço se um efeito permitir).
    memo.set(key, dead);
    if (memo.size % YIELD_EVERY === 0) yield;
    if (actingPlayer(s) !== SOLVER) return dead;
    const node: Node = { lines: 0, wins: 0, luck: 0, steps: Infinity, best: null, moves: 0, good: 0, plans: NO_PLANS };
    const plans = new Set<string>();
    let luck = 0;
    for (const a of movesOf(s, donOn)) {
      const next = a.type === 'attachDon' ? a.target : null;
      const after = step(s, spec, a);
      if (!after) continue;
      const child = yield* visit(after, next);
      node.lines += child.lines;
      node.wins += child.wins;
      // DON!! na mesma carta do anterior continua a mesma decisão.
      const cost = next !== null && next === donOn ? 0 : 1;
      if (child.steps + cost < node.steps) {
        node.steps = child.steps + cost;
        node.best = a;
      }
      if (child.wins > 0 && plans.size < PLAN_CAP) {
        const l = label(s, a);
        for (const p of child.plans) {
          plans.add(l ? [...(p ? p.split('|') : []), l].sort().join('|') : p);
          if (plans.size >= PLAN_CAP) break;
        }
      }
      if (a.type !== 'endTurn') {
        node.moves++;
        if (child.wins > 0) node.good++;
        luck += child.luck;
      }
    }
    // Sem outra jogada, o acaso passa a vez.
    node.luck = node.moves ? luck / node.moves : 0;
    node.plans = plans;
    if (node.lines === 0) node.lines = 1;
    memo.set(key, node);
    return node;
  }

  const first = runChallenge(start, spec, []).state;
  first.log = [];
  const root = yield* visit(first, null);

  // Refaz a linha mais curta contando as armadilhas (as mesas dela já estão todas guardadas).
  const solution: Action[] = [];
  let traps = 0;
  if (root.wins > 0) {
    let s = first;
    let donOn: string | null = null;
    for (let guard = 0; guard < 400 && challengeStatus(s, spec, turn) === 'playing'; guard++) {
      const node = memo.get(keyOf(s, donOn));
      const best = node?.best;
      if (!node || !best) break;
      if (node.moves > node.good) traps++;
      solution.push(best);
      donOn = best.type === 'attachDon' ? best.target : null;
      const after = step(s, spec, best);
      if (!after) break;
      s = after;
    }
  }
  const out = {
    complete,
    states: memo.size,
    solvable: root.wins > 0,
    steps: root.wins > 0 ? root.steps : 0,
    lines: root.lines,
    winningLines: root.wins,
    luck: root.luck,
    traps,
    plans: root.plans.size,
    firstMoves: root.moves,
    goodFirstMoves: root.good,
    solution,
  };
  return { ...out, level: measuredLevel(out) };
}

/** Mede o desafio a partir da mesa `start` (a de `buildChallenge`), de uma vez. */
export function analyzeChallenge(start: GameState, spec: ChallengeSpec, { maxStates = 60_000 }: AnalyzeOptions = {}): ChallengeAnalysis {
  const run = search(start, spec, maxStates, () => false);
  for (;;) {
    const r = run.next();
    if (r.done) return r.value;
  }
}

/**
 * A mesma medida sem prender o programa: trabalha em fatias de `sliceMs` e cede a vez entre elas (o servidor continua
 * atendendo as partidas enquanto a Administração mede um desafio). Passou de `maxMs`, sai incompleta.
 */
export async function analyzeChallengeAsync(
  start: GameState,
  spec: ChallengeSpec,
  { maxStates = 60_000, maxMs = 20_000, sliceMs = 12 }: AnalyzeAsyncOptions = {},
): Promise<ChallengeAnalysis> {
  const deadline = Date.now() + maxMs;
  const run = search(start, spec, maxStates, () => Date.now() > deadline);
  for (;;) {
    const until = Date.now() + sliceMs;
    for (;;) {
      const r = run.next();
      if (r.done) return r.value;
      if (Date.now() >= until) break;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
}
