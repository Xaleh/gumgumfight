// O relógio (D21, docs/plano-bot-competitivo.md, seção 5a): em quantos turnos cada lado fecha a partida, projetado
// alguns turnos à frente com uma conta, não uma busca. É o conceito de tempo dos jogadores: quem tem o relógio mais
// curto é o agressor, e para ele um turno vale mais que uma carta; quem tem o relógio mais longo segura, e para ele
// uma carta vale mais que um turno.
//
// A conta, para um atacante contra um defensor, turno a turno do atacante:
// - Ataque: o Líder e os Personagens dele (desvirados), mais um corpo novo de `body` por turno enquanto houver mão
//   e espaço, com uma parte do DON!! do turno (o resto baixa cartas), distribuída como em `incomingHits`; o atacante
//   que ataca de novo (D20, `attacksAgain`) leva o DON!! da habilidade e vira dois ataques.
// - Defesa: os [Blocker]s seguram os ataques mais caros do primeiro turno (quem bloqueia costuma sair do campo); a
//   defesa do campo (D20, `fieldDefenses`), uma vez por turno, paga com descarte, e a dos Personagens da mão a partir
//   do segundo turno, um por turno; o resto sai do Counter da mão, que cresce com a compra e com cada Vida que vira
//   carta.
// - O defensor escolhe quais ataques deixar passar olhando o horizonte todo: passam os mais caros, até a Vida
//   acabar, e os outros ele cobre, dos mais baratos. Ele aguenta T turnos se o Counter de até o turno T cobre o
//   que sobra; o relógio é o último T que ele aguenta mais a fração do seguinte que o Counter cobre.
//
// Lê só a visão: a mão escondida conta pelo tamanho, com o Counter provável de uma carta (`HandModel`, ou o
// modelo fixo), e o deck do próprio bot pela composição que falta sair (`unseen`).

import { cardDef, counterValue, getPower, hasKeyword } from '../engine';
import type { GameState, PlayerId, PlayerState } from '../types';
import { HIDDEN_CARD } from '../view';
import { counterEventPowerOf, type HandModel } from './handguess';
import { attacksAgain, fieldDefenses } from './mechanics';

export interface ClockOptions {
  /** Turnos do atacante olhados à frente. */
  horizon: number;
  /** Fração do DON!! do turno que vai para o ataque (o resto baixa cartas). */
  donAttack: number;
  /** Poder do corpo novo que o atacante baixa a cada turno. */
  body: number;
  /** Cartas que entram no Counter do defensor a cada turno dele (compra menos o que ele baixa). */
  income: number;
  /** Counter provável de uma carta escondida da mão do oponente, quando não há `HandModel`. */
  hiddenCounter: number;
  /** A mão provável do oponente (`handguess.ts`). */
  model?: HandModel;
}

export const DEFAULT_CLOCK: ClockOptions = { horizon: 4, donAttack: 0.6, body: 5000, income: 0.5, hiddenCounter: 950 };

/** O relógio dos dois lados, do ponto de vista de `player`: `kill`, em quantos turnos dele o oponente cai; `die`, em quantos turnos do oponente ele cai. */
export interface Clock {
  kill: number;
  die: number;
}

export function clock(state: GameState, player: PlayerId, opts: ClockOptions = DEFAULT_CLOCK): Clock {
  const opp = (1 - player) as PlayerId;
  return { kill: turnsToKill(state, player, opp, opts), die: turnsToKill(state, opp, player, opts) };
}

const onField = (p: PlayerState) => p.donActive + p.donRested + p.leader.don + p.characters.reduce((n, c) => n + c.don, 0) + (p.stage?.don ?? 0);

/** Counter provável de uma carta que o `ps` ainda compra (a composição que falta sair; sem ela, `fallback`). */
function drawCounter(state: GameState, ps: PlayerState, fallback: number): number {
  if (!ps.unseen) return fallback;
  let sum = 0;
  let n = 0;
  for (const [id, count] of Object.entries(ps.unseen)) {
    const def = state.defs[id];
    if (!def) continue;
    const value = def.category === 'character' ? (def.counter ?? 0) : def.category === 'event' ? counterEventPowerOf(def) : 0;
    sum += value * count;
    n += count;
  }
  return n ? sum / n : fallback;
}

/**
 * O +poder (ou −poder) temporário da carta que já terá acabado no turno `t` do atacante: os "during this turn" e os
 * da batalha já no primeiro; todos os outros (que duram até o turno seguinte) a partir do segundo.
 */
function expired(state: GameState, uid: string, t: number): number {
  let sum = 0;
  for (const m of state.modifiers) {
    if (m.uid !== uid || m.kind !== 'power') continue;
    if (t >= 2 || m.duration === 'turn' || m.duration === 'battle') sum += m.amount;
  }
  return sum;
}

/** Counter provável de uma carta escondida pelo modelo da mão (índice = milhares cobertos). */
const modelCounter = (model: HandModel) => model.counter.reduce((s, p, i) => s + p * i * 1000, 0);

/**
 * Turnos do `attacker` até tirar a última Vida do `defender` e acertar mais uma vez (contínuo; `horizon + 1` se não
 * fecha dentro do horizonte). O primeiro turno contado é o próximo turno do atacante.
 */
export function turnsToKill(state: GameState, attacker: PlayerId, defender: PlayerId, opts: ClockOptions = DEFAULT_CLOCK): number {
  if (state.phase === 'gameover') return state.winner === attacker ? 0 : opts.horizon + 1;
  const as = state.players[attacker];
  const ds = state.players[defender];
  const attackerActive = state.activePlayer === attacker;

  // O Counter do defensor: o que se vê na mão, as escondidas pelo modelo, e o que entra por carta nova.
  const hiddenValue = opts.model ? modelCounter(opts.model) : opts.hiddenCounter;
  let pool = 0;
  let free = 0;
  for (const uid of ds.hand) {
    const def = cardDef(state, uid);
    if (def.id === HIDDEN_CARD) {
      pool += hiddenValue;
      continue;
    }
    const value = def.category === 'event' ? counterEventPowerOf(def) : counterValue(state, uid);
    if (value) pool += value;
    else free++;
  }
  const perCard = drawCounter(state, ds, hiddenValue);

  // O que se repete em cada turno do atacante.
  const leaderNow = getPower(state, ds.leader.uid) - (state.activePlayer === defender ? ds.leader.don * 1000 : 0);
  const base = [as.leader, ...as.characters].map((c) => ({
    uid: c.uid,
    power: getPower(state, c.uid) - (attackerActive ? c.don * 1000 : 0),
    hits: hasKeyword(state, c.uid, 'doubleAttack') ? 2 : 1,
    blockable: !hasKeyword(state, c.uid, 'unblockable'),
    again: attacksAgain(state, c.uid, true),
  }));
  const blockers = ds.characters.filter((c) => hasKeyword(state, c.uid, 'blocker')).length;
  const field = fieldDefenses(state, defender, true);
  // Os Personagens da mão que defendem do campo (o Newgate) entram um por turno a partir do segundo, os maiores antes.
  const handCharacters = ds.hand.filter((uid) => {
    const def = cardDef(state, uid);
    return def.id !== HIDDEN_CARD && def.category === 'character';
  });
  const fromHand = fieldDefenses(state, defender, true, handCharacters).sort((x, y) => y.power + y.minus - (x.power + x.minus));
  const handLeft = as.hand.length;
  const donNow = onField(as);

  // As coberturas que faltam, turno a turno (cada ataque que passa pela defesa de graça vira um custo de Counter).
  const needs: number[] = [];
  const life = ds.life.length;
  let horizonFail = opts.horizon + 1;
  for (let t = 1; t <= opts.horizon; t++) {
    const turn = state.turn + 2 * t - (attackerActive ? 0 : 1);
    if (turn <= 2) continue;
    const bodies = Math.max(0, Math.min(5 - as.characters.length, t - 1, handLeft));
    const leaderPower = leaderNow - expired(state, ds.leader.uid, t);
    const attackers = [
      ...base.map((a) => ({ ...a, power: a.power - expired(state, a.uid, t) })),
      ...Array.from({ length: bodies }, () => ({ uid: '', power: opts.body, hits: 1, blockable: true, again: null as number | null })),
    ];
    let don = Math.floor(Math.min(10, donNow + Math.min(as.donDeck, 2 * t)) * opts.donAttack);
    const live: { power: number; hits: number; blockable: boolean }[] = [];
    for (const a of attackers.sort((x, y) => y.power - x.power)) {
      const k = Math.max(0, Math.ceil((leaderPower - a.power) / 1000));
      if (k > don) continue;
      const extra = a.again === null ? 0 : Math.max(0, a.again - k);
      const twice = a.again !== null && k + extra <= don;
      const spent = twice ? k + extra : k;
      don -= spent;
      a.power += spent * 1000;
      live.push(a);
      if (twice) live.push({ ...a });
    }
    if (!live.length) continue;
    for (; don > 0; don--) live.reduce((m, a) => (a.power < m.power ? a : m)).power += 1000;

    // Blockers nos mais caros, só no primeiro turno (quem bloqueia costuma sair do campo, ou o atacante dá um
    // jeito nele); a defesa do campo na maior cobertura que ela fecha sozinha.
    let b = t === 1 ? blockers : 0;
    const open = live
      .sort((x, y) => y.power - x.power)
      .filter((a) => !(a.blockable && b > 0 && b--))
      .flatMap((a) => Array.from({ length: a.hits }, () => a.power - leaderPower + 1000));
    // Um Personagem da mão por turno vira defesa de campo (a mesma carta não conta duas vezes).
    const played = new Set(fromHand.slice(0, Math.max(0, t - 1)).map((d) => d.uid));
    for (const d of [...field, ...fromHand.filter((x) => played.has(x.uid))]) {
      if (!open.length) break;
      const value = d.power + (d.vsLeader ? d.minus : 0);
      if (value <= 0) continue;
      const fits = open.filter((n) => n <= value);
      const i = open.indexOf(fits.length ? Math.max(...fits) : Math.max(...open));
      open[i] = Math.max(0, open[i] - value);
      // O descarte sai das cartas sem Counter enquanto houver; depois, do Counter.
      for (let k = 0; k < d.discard; k++) {
        if (free > 0) free--;
        else pool -= perCard;
      }
    }
    needs.push(...open);

    // O defensor aguenta até aqui? Passam os mais caros até a Vida acabar; os outros ele cobre.
    const sorted = [...needs].sort((x, y) => x - y);
    const covered = sorted.slice(0, Math.max(0, sorted.length - life));
    const cost = covered.reduce((s, n) => s + n, 0);
    const hitsTaken = Math.min(life, sorted.length);
    const available = pool + (hitsTaken + opts.income * t) * perCard;
    if (cost > available) {
      horizonFail = t - 1 + Math.max(0, available) / cost;
      break;
    }
  }
  return horizonFail;
}

/** Quanto o relógio pesa: perto do fim conta mais (quadrático), e o que passa do horizonte não conta. */
export function clockDanger(turns: number, horizon: number): number {
  const d = Math.max(0, horizon + 1 - turns);
  return d * d;
}
