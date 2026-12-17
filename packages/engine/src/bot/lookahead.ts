// Busca de dois turnos (roadmap D19, docs/plano-bot-competitivo.md, seção 5): o bot olha além do próprio turno.
//
// A busca em feixe do turno (`planner.ts`) entrega as melhores linhas. Para cada uma, o turno seguinte do oponente é
// simulado em vários "mundos": a mão, o deck e a Vida dele saem do deck provável do Líder dele (`DeckGuess`, nunca a
// lista de verdade), menos o que o bot já viu dele, com as cartas de Counter mais prováveis na mão (quem joga guarda
// os Counters). O oponente simulado é o bot heurístico (`simple.ts`), e as defesas do próprio bot nos ataques dele
// também. A linha vale a média da avaliação no começo do turno seguinte do bot, e a de maior média vence.
//
// O que isso pega sem regra nova: a linha que deixa o Líder ao alcance perde valor porque o oponente simulado ataca;
// a que guarda Counter ganha porque a defesa simulada o usa; a que baixa a carta que abre a resposta do oponente perde
// porque a resposta acontece na simulação. Os mesmos mundos valem para todas as linhas, para a comparação ser justa.

import { actingPlayer } from '../actions';
import { applyAction, opponent } from '../engine';
import { nextRandom } from '../rng';
import type { CardDef, GameState, PlayerId } from '../types';
import { HIDDEN_CARD } from '../view';
import { evaluate, type Weights } from './evaluate';
import type { DeckGuess } from './handguess';
import { chooseBotAction as simpleBot } from './simple';

/** Quantas linhas e quantos mundos a busca de dois turnos usa. */
export interface LookaheadOptions {
  /** As melhores linhas da busca do turno que passam pela simulação do turno do oponente (4 a 6 no plano). */
  lines: number;
  /** Mundos sorteados: cada um é uma mão, um deck e uma Vida do oponente (4 a 8 no plano). */
  worlds: number;
}

/** Teto de ações no turno simulado do oponente (as do bot nas defesas entram na conta). */
const MAX_OPP_ACTIONS = 120;

/** Um mundo: para cada carta escondida do oponente (pelo uid da visão), a carta sorteada. */
export type World = Map<string, string>;

/**
 * Sorteia um mundo: cada carta escondida do oponente de `me` (mão, Vida e deck, nessa ordem) recebe uma carta do deck
 * provável, sem reposição, menos as cópias que o bot já viu dele. Na mão, as cartas com Counter pesam `hold` vezes
 * mais. Cartas que o deck provável não explica (a lista tem menos de 50) e as que não têm definição em `guess.defs`
 * ficam escondidas (sem efeito na simulação, como hoje).
 */
export function sampleWorld(state: GameState, me: PlayerId, guess: DeckGuess, hold: number, random: () => number): World {
  const world: World = new Map();
  const opp = opponent(me);
  const ps = state.players[opp];
  const defs = guess.defs ?? {};
  const seen = new Map<string, number>();
  for (const c of Object.values(state.cards)) {
    if (c.owner !== opp || c.uid === ps.leader.uid || c.cardId === HIDDEN_CARD) continue;
    seen.set(c.cardId, (seen.get(c.cardId) ?? 0) + 1);
  }
  const pool = guess.cards.filter((c) => defs[c.id]).map((c) => ({ id: c.id, counter: Boolean(c.counter || c.event), left: Math.max(0, c.count - (seen.get(c.id) ?? 0)) }));
  const listed = guess.cards.reduce((n, c) => n + c.count, 0);
  const filler = Math.max(0, 50 - listed);
  const hidden = (zone: string[]) => zone.filter((u) => state.cards[u]?.cardId === HIDDEN_CARD);
  const draw = (uid: string, inHand: boolean) => {
    const weight = (x: (typeof pool)[number]) => x.left * (inHand && x.counter ? Math.max(0, hold) : 1);
    const total = pool.reduce((s, x) => s + weight(x), filler);
    if (total <= 0) return;
    let r = random() * total;
    for (const x of pool) {
      r -= weight(x);
      if (r < 0) {
        world.set(uid, x.id);
        x.left = Math.max(0, x.left - 1);
        return;
      }
    }
    // Caiu na parte que a lista não explica: a carta fica escondida.
  };
  for (const uid of hidden(ps.hand)) draw(uid, true);
  for (const uid of hidden(ps.life)) draw(uid, false);
  for (const uid of hidden(ps.deck)) draw(uid, false);
  return world;
}

/** O estado com as cartas escondidas trocadas pelas do mundo (só as que continuam escondidas) e as definições delas. */
export function applyWorld(state: GameState, world: World, defs: Record<string, CardDef>): GameState {
  if (!world.size) return state;
  const cards = { ...state.cards };
  const used: Record<string, CardDef> = {};
  for (const [uid, id] of world) {
    const c = cards[uid];
    if (!c || c.cardId !== HIDDEN_CARD) continue;
    cards[uid] = { ...c, cardId: id };
    used[id] = defs[id];
  }
  return { ...state, cards, defs: { ...state.defs, ...used } };
}

/**
 * Joga o turno do oponente de `me` a partir de `state` (logo depois do fim do turno do bot) até o turno seguinte do
 * bot começar, com o bot heurístico dos dois lados (o oponente joga e ataca; o bot responde às perguntas dele:
 * bloqueio, Counter, Trigger). Devolve o estado onde parou (o começo do turno do bot, o fim da partida ou o teto).
 */
export function playOpponentTurn(state: GameState, me: PlayerId): GameState {
  let s = state;
  for (let i = 0; i < MAX_OPP_ACTIONS && s.phase !== 'gameover'; i++) {
    if (s.activePlayer === me && !s.pending) break;
    const actor = actingPlayer(s);
    if (actor === null) break;
    try {
      s = applyAction(s, simpleBot(s, actor));
    } catch {
      break;
    }
  }
  return s;
}

/** Uma linha candidata: o estado no fim do turno do bot e o que a nota dela tem além da avaliação (risco, custo, ruído). */
export interface LookaheadLine {
  end: GameState;
  adjust: number;
}

/**
 * Quanto a média de uma linha tem de passar a da melhor linha do turno, em erros-padrão da diferença pareada (mundo a
 * mundo), para a busca de dois turnos trocar de linha. Com poucos mundos, a diferença entre duas linhas parecidas é
 * quase só ruído (o turno simulado do oponente muda muito de um mundo para outro); sem esse limiar, a escolha virava
 * um sorteio entre linhas que a busca do turno já tinha separado.
 */
export const SWITCH_Z = 2;

/**
 * O valor de cada linha em cada mundo: a avaliação no começo do turno seguinte do bot, mais o ajuste da linha. Linhas
 * que já decidiram a partida valem a avaliação delas em todos os mundos (vitória ou derrota não têm turno seguinte).
 */
export function lookaheadSamples(lines: LookaheadLine[], me: PlayerId, guess: DeckGuess, weights: Weights, opts: LookaheadOptions, random: () => number): number[][] {
  const defs = guess.defs ?? {};
  // No começo do turno do bot, a ameaça do próximo ataque do oponente ainda não conta: o bot vai jogar antes dele
  // (é o que a busca do próprio turno faz, em `defenseOrPlan`). Com ela, uma linha perdia dezenas de milhares de
  // pontos num mundo em que o oponente monta um ataque fatal que o bot ainda pode desfazer.
  const w: Weights = { ...weights, threat: 0, threatHit: 0, lethal: 0 };
  // Os mesmos mundos para todas as linhas (sorteados no fim da primeira: as cartas escondidas do oponente são as mesmas
  // em todas). Um sorteio só de `random` semeia o gerador dos mundos: com um `random` constante (os testes), os mundos
  // continuam diferentes entre si, e a escolha continua determinística.
  const base = lines[0].end;
  const holder = { rng: Math.floor(random() * 4294967296) | 0 };
  const next = () => nextRandom(holder);
  const worlds = Array.from({ length: Math.max(1, opts.worlds) }, () => sampleWorld(base, me, guess, weights.guessHold, next));
  return lines.map((line) => {
    if (line.end.phase === 'gameover') return worlds.map(() => evaluate(line.end, me, weights) + line.adjust);
    return worlds.map((world) => evaluate(playOpponentTurn(applyWorld(line.end, world, defs), me), me, w) + line.adjust);
  });
}

/** A média de cada linha nos mundos. */
export function lookaheadValues(lines: LookaheadLine[], me: PlayerId, guess: DeckGuess, weights: Weights, opts: LookaheadOptions, random: () => number): number[] {
  return lookaheadSamples(lines, me, guess, weights, opts, random).map(mean);
}

/**
 * A linha que a busca de dois turnos escolhe: a primeira (a melhor do turno), a não ser que outra a passe com folga,
 * isto é, com a média da diferença mundo a mundo acima de `SWITCH_Z` erros-padrão; entre as que passam, a de maior
 * média.
 */
export function pickLine(samples: number[][]): number {
  let pick = 0;
  for (let i = 1; i < samples.length; i++) {
    const diff = samples[i].map((v, k) => v - samples[0][k]);
    const m = mean(diff);
    const n = diff.length;
    const sd = n > 1 ? Math.sqrt(diff.reduce((s, d) => s + (d - m) ** 2, 0) / (n - 1)) : 0;
    if (m > SWITCH_Z * (sd / Math.sqrt(n)) && m > 0 && mean(samples[i]) > mean(samples[pick])) pick = i;
  }
  return pick;
}

function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
}
