// A mecânica de um deck, lida do texto das cartas em campo (D20): o que ele tem de defesa além do Counter
// da mão, quais atacantes atacam de novo no mesmo turno e de onde vem a compra. Nada aqui conhece nome de
// carta: a conta sai das habilidades que o motor já entende (`abilities` das definições), e por isso vale
// para qualquer deck e muda sozinha quando a lista troca uma carta.
//
// - Defesa (`fieldDefenses`): "[On Your Opponent's Attack] … your Leader gains +1000" (Charlotte Linlin),
//   "When your Leader … is attacked, … your Leader gains +3000" (Edward.Newgate), "… give up to 1 of your
//   opponent's Characters −3000" (Shiki), com o custo de cada uma (cartas da mão, DON!!).
// - Ataque (`attacksAgain`): "[When Attacking] … set this Leader as active" (o Líder do Luffy OP18), com o
//   DON!! anexado que a habilidade pede.
// - Compra (`drawSources`): as habilidades de campo que compram a cada turno (o [When Attacking] do Líder
//   do Xebec), marcando as que dependem de uma condição.
//
// Os dois lados usam a mesma conta: as cartas em campo são públicas, então o bot lê a mecânica do oponente
// sem espiar nada.

import { cardDef, conditionHolds, isNegated, matchesFilter, ownerOf, usedKey } from '../engine';
import type { Ability, AbilityCost, AbilityTiming, CardFilter, EffectStep, GameState, PlayerId, TargetRef } from '../types';

/** Uma defesa que o campo dá contra um ataque ao Líder, uma vez por turno. */
export interface FieldDefense {
  /** A carta da habilidade. */
  uid: string;
  /** +poder no Líder atacado durante a batalha. */
  power: number;
  /** −poder no atacante. */
  minus: number;
  /** O −poder alcança um Líder atacante (senão, só um Personagem). */
  vsLeader: boolean;
  /** Cartas da mão descartadas para pagar. */
  discard: number;
  /** Só servem para o descarte as cartas que casam com o filtro. */
  filter?: CardFilter;
  /** DON!! ativos virados para pagar. */
  restDon: number;
}

/** Uma habilidade de campo que compra cartas. */
export interface DrawSource {
  uid: string;
  timing: AbilityTiming;
  count: number;
  /** Cartas da mão descartadas para pagar. */
  discard: number;
  /** A compra depende de uma condição (uma carta revelada, "if you have…"): pode não vir. */
  conditional: boolean;
}

/** A mecânica de um lado: o que o campo dele dá agora. */
export interface DeckMechanics {
  defense: FieldDefense[];
  /** Atacantes que voltam a ficar em pé ao atacar, com o DON!! anexado que isso pede. */
  attacksAgain: Array<{ uid: string; don: number }>;
  draws: DrawSource[];
}

interface Cost {
  discard: number;
  filter?: CardFilter;
  restDon: number;
}

/** Custos que a conta entende; uma habilidade com outro custo (devolver DON!!, tirar Vida…) fica de fora. */
const KNOWN_COSTS = new Set<keyof AbilityCost>(['trashFromHand', 'trashFilter', 'restDon', 'restSelf']);

function addCost(cost: Cost, c: AbilityCost | undefined): boolean {
  if (!c) return true;
  for (const [k, v] of Object.entries(c)) if (v !== undefined && !KNOWN_COSTS.has(k as keyof AbilityCost)) return false;
  cost.discard += c.trashFromHand ?? 0;
  cost.restDon += c.restDon ?? 0;
  if (c.trashFilter) cost.filter = c.trashFilter;
  return true;
}

/** O custo da habilidade: o `cost` dela, os passos `payCost` e o descarte como passo ("trash 1 card … to activate"). */
function costOfAbility(a: Ability): Cost | null {
  const cost: Cost = { discard: 0, restDon: 0 };
  if (!addCost(cost, a.cost)) return null;
  for (const st of a.steps) {
    if (st.do === 'payCost' && !addCost(cost, st.cost)) return null;
    if (st.do === 'trashFromHand' && !st.upTo) {
      cost.discard += st.count;
      if (st.filter) cost.filter = st.filter;
    }
  }
  return cost;
}

/** Passo que vale sempre: sem "If …" e sem depender de um "If" anterior. */
const unconditional = (st: EffectStep) => !st.if && !st.afterIf;

/** O alvo é o próprio Líder (ou a carta atacada, que na conta é o Líder). */
function ownLeaderTarget(t: TargetRef): boolean {
  if (t === 'ownLeader' || t === 'battleTarget') return true;
  return typeof t === 'object' && t.side === 'own' && t.kinds.includes('leader');
}

/** A habilidade responde a um ataque do oponente ao Líder de quem a controla. */
function answersAttack(state: GameState, owner: PlayerId, a: Ability): boolean {
  if (a.timing === 'onOpponentAttack') return true;
  if (a.timing !== 'event' || !a.event) return false;
  const leader = cardDef(state, state.players[owner].leader.uid);
  const events = a.event.kind === 'anyOf' ? a.event.events : [a.event];
  return events.some((e) => e.kind === 'leaderBattle' && (!e.filter || matchesFilter(leader, e.filter)));
}

/** A habilidade já foi usada neste turno ("Once Per Turn"). */
const used = (state: GameState, uid: string, index: number) => state.usedThisTurn.includes(usedKey(uid, index));

function fieldCards(state: GameState, player: PlayerId): string[] {
  const ps = state.players[player];
  return [ps.leader.uid, ...ps.characters.map((c) => c.uid), ...(ps.stage ? [ps.stage.uid] : [])];
}

/**
 * As defesas que o campo de `player` dá contra um ataque do oponente ao Líder dele. `fresh`: a conta é do
 * turno seguinte do oponente (no próprio turno de `player`), quando o "Once Per Turn" já terá voltado; senão,
 * a habilidade usada neste turno fica de fora. `uids`: as cartas lidas (padrão: o campo; o relógio lê também os
 * Personagens da mão, que defendem depois de baixados).
 */
export function fieldDefenses(state: GameState, player: PlayerId, fresh = false, uids: string[] = fieldCards(state, player)): FieldDefense[] {
  const out: FieldDefense[] = [];
  for (const uid of uids) {
    if (isNegated(state, uid)) continue;
    cardDef(state, uid).abilities.forEach((a, i) => {
      // [DON!! xN] e [Your Turn] só valem no turno do dono: na defesa, nunca.
      if (a.don || a.yourTurn || !answersAttack(state, player, a)) return;
      if (a.oncePerTurn && !fresh && used(state, uid, i)) return;
      if (!conditionHolds(state, player, uid, a.condition)) return;
      const cost = costOfAbility(a);
      if (!cost) return;
      let power = 0;
      let minus = 0;
      let vsLeader = false;
      for (const st of a.steps) {
        if (st.do !== 'power' || !unconditional(st)) continue;
        if (st.amount > 0 && ownLeaderTarget(st.target)) power += st.amount;
        else if (st.amount < 0 && typeof st.target === 'object' && st.target.side === 'opponent') {
          minus -= st.amount;
          vsLeader ||= st.target.kinds.includes('leader');
        }
      }
      if (power || minus) out.push({ uid, power, minus, vsLeader, discard: cost.discard, filter: cost.filter, restDon: cost.restDon });
    });
  }
  return out;
}

/**
 * O DON!! anexado que `uid` precisa para atacar de novo no mesmo turno ("[When Attacking] … set this
 * Leader as active"), ou null se ele não tem como. `fresh`: como em `fieldDefenses`.
 */
export function attacksAgain(state: GameState, uid: string, fresh = false): number | null {
  if (isNegated(state, uid)) return null;
  const owner = ownerOf(state, uid);
  const abilities = cardDef(state, uid).abilities;
  for (let i = 0; i < abilities.length; i++) {
    const a = abilities[i];
    if (a.timing !== 'whenAttacking' || a.opponentsTurn) continue;
    if (!a.steps.some((st) => st.do === 'setActive' && st.target === 'self' && unconditional(st))) continue;
    if (a.oncePerTurn && !fresh && used(state, uid, i)) continue;
    if (!conditionHolds(state, owner, uid, a.condition) || !costOfAbility(a)) continue;
    return a.don ?? 0;
  }
  return null;
}

/** Momentos em que uma habilidade de campo se repete a cada turno. */
const RECURRING: AbilityTiming[] = ['whenAttacking', 'activateMain', 'endOfTurn', 'startOfTurn', 'startOfMainPhase'];

/** As habilidades de campo de `player` que compram cartas a cada turno. */
export function drawSources(state: GameState, player: PlayerId): DrawSource[] {
  const out: DrawSource[] = [];
  for (const uid of fieldCards(state, player)) {
    if (isNegated(state, uid)) continue;
    for (const a of cardDef(state, uid).abilities) {
      if (!RECURRING.includes(a.timing)) continue;
      const draws = a.steps.filter((st): st is Extract<EffectStep, { do: 'draw' }> => st.do === 'draw');
      if (!draws.length) continue;
      const cost = costOfAbility(a);
      const count = draws.reduce((n, st) => n + st.count, 0);
      out.push({ uid, timing: a.timing, count, discard: cost?.discard ?? 0, conditional: Boolean(a.condition) || draws.some((st) => !unconditional(st)) });
    }
  }
  return out;
}

/** A mecânica de `player` lida do campo dele. `fresh`: como em `fieldDefenses`. */
export function deckMechanics(state: GameState, player: PlayerId, fresh = false): DeckMechanics {
  const ps = state.players[player];
  const attacks: DeckMechanics['attacksAgain'] = [];
  for (const c of [ps.leader, ...ps.characters]) {
    const don = attacksAgain(state, c.uid, fresh);
    if (don !== null) attacks.push({ uid: c.uid, don });
  }
  return { defense: fieldDefenses(state, player, fresh), attacksAgain: attacks, draws: drawSources(state, player) };
}
