// Bot heurístico simples. O objetivo não é jogar bem, e sim produzir partidas
// plausíveis para testar a interface e o motor.

import { legalActions } from '../actions';
import { basePowerOf, cardDef, conditionHolds, counterValue, getPower, isMultiplayer, locate, opponent, opponentsOf, targetCandidates } from '../engine';
import type { Action, EffectStep, GameState, PlayerId } from '../types';
import { SIMPLE_STYLES, type SimpleStyle } from './personality';

/** `style`: os limiares da personalidade (`personality.ts`); sem ele, os do bot equilibrado. */
export function chooseBotAction(state: GameState, player: PlayerId, style: SimpleStyle = SIMPLE_STYLES.balanced): Action {
  const actions = legalActions(state, player);
  if (!actions.length) throw new Error('O bot não tem ações legais.');
  const pending = state.pending;
  if (pending) return choosePending(state, player, actions, style);
  return chooseMain(state, player, actions, style);
}

/**
 * O oponente que o bot mira. Com dois jogadores, o outro. Numa mesa maior, quem está mais perto de cair
 * (menos Vida); no empate, quem ameaça mais (mais poder em campo). Serve para completar mesa, não para
 * jogar bem: o bot não pesa quem o está atacando nem faz política.
 */
export function rivalOf(state: GameState, player: PlayerId): PlayerId {
  if (!isMultiplayer(state)) return opponent(player);
  const threat = (id: PlayerId) => state.players[id].characters.reduce((n, c) => n + getPower(state, c.uid), 0);
  const others = opponentsOf(state, player);
  let best = others[0] ?? opponent(player);
  for (const id of others) {
    const a = state.players[id];
    const b = state.players[best];
    if (a.life.length < b.life.length || (a.life.length === b.life.length && threat(id) > threat(best))) best = id;
  }
  return best;
}

function value(state: GameState, uid: string): number {
  const def = cardDef(state, uid);
  return (def.cost ?? 0) * 1000 + getPower(state, uid);
}

/**
 * Qual DON!! devolver ao deck de DON!! (DON!! −X). Primeiro os virados, que já não servem para nada.
 * No próprio turno, depois os dados a cartas (primeiro às que já atacaram), guardando os ativos para
 * jogar cartas; no turno do oponente, os ativos (Counter) valem menos que o poder na defesa.
 */
function pickDonToReturn(state: GameState, player: PlayerId, sources: string[]): number {
  const myTurn = state.activePlayer === player;
  const rank = (src: string): number => {
    if (src === 'rested') return 0;
    if (src === 'active') return myTurn ? 3 : 1;
    const rested = locate(state, src)?.fc.rested ?? false;
    return myTurn ? (rested ? 1 : 2) : 2;
  };
  let best = 0;
  sources.forEach((src, i) => {
    if (rank(src) < rank(sources[best])) best = i;
  });
  return best;
}

/**
 * A pergunta é uma substituição contra uma remoção (sem K.O.) feita pelo próprio efeito do bot
 * ("return 1 of your Characters", "add … to the top of your Life")? Ele escolheu remover: não paga.
 */
function ownRemoval(state: GameState, player: PlayerId): boolean {
  const frame = state.stack[state.stack.length - 1];
  const step = frame?.kind === 'effect' ? frame.steps[frame.i] : undefined;
  return step?.do === 'replaceRemoval' && step.action !== 'ko' && step.byPlayer === player;
}

/**
 * A pergunta é o custo de um "change the target of the attack to this Character" que não vale pagar? Não vale
 * quando a troca não acontece (a condição falha, a carta já é o alvo ou saiu do campo), quando o alvo atual não
 * corre perigo (o mesmo critério do [Blocker]) ou quando a carta só morreria no lugar dele. Com o Líder sem
 * Vida, levar o golpe salva a partida mesmo perdendo a carta.
 */
function wastedSelfRedirect(state: GameState, player: PlayerId, style: SimpleStyle): boolean {
  const frame = state.stack[state.stack.length - 1];
  const b = state.battle;
  if (frame?.kind !== 'effect' || !b) return false;
  const step = frame.steps.slice(frame.i + 1).find((s) => s.do === 'redirectAttack' && s.toSelf);
  if (!step) return false;
  if (b.target === frame.source || locate(state, frame.source)?.zone !== 'character' || !conditionHolds(state, player, frame.source, step.if)) return true;
  const me = state.players[player];
  // Ataque à carta de outro jogador (mesa com mais de dois): o bot não se mete.
  if (locate(state, b.target)?.player !== player) return true;
  const ap = getPower(state, b.attacker);
  const targetIsLeader = b.target === me.leader.uid;
  if (targetIsLeader && !me.life.length) return false;
  const dangerous = targetIsLeader ? me.life.length <= style.blockLife && ap >= getPower(state, b.target) : ap >= getPower(state, b.target) && value(state, b.target) >= style.blockCharValue;
  return !dangerous || ap >= getPower(state, frame.source);
}

/**
 * A pergunta, durante um ataque, é o custo de um "set the base power of your Leader to N" (EB06-003 Shanks, sem
 * [Once Per Turn]) que não muda a batalha? Não muda quando o poder base já é esse ou maior, quando o alvo não é
 * o Líder, quando o ataque já falha ou continua acertando mesmo assim. E, como no Counter, o bot só gasta cartas
 * para defender o Líder com a Vida baixa.
 */
function wastedLeaderBasePower(state: GameState, player: PlayerId, style: SimpleStyle): boolean {
  const frame = state.stack[state.stack.length - 1];
  const b = state.battle;
  if (frame?.kind !== 'effect' || !b) return false;
  const step = frame.steps.slice(frame.i + 1).find((s) => s.do === 'basePower' && s.target === 'ownLeader' && s.amount !== undefined);
  if (step?.do !== 'basePower') return false;
  const me = state.players[player];
  const gain = (step.amount ?? 0) - basePowerOf(state, me.leader.uid);
  if (gain <= 0 || b.target !== me.leader.uid) return true;
  const ap = getPower(state, b.attacker);
  const tp = getPower(state, me.leader.uid);
  return ap < tp || ap >= tp + gain || me.life.length > style.counterLife;
}

function choosePending(state: GameState, player: PlayerId, actions: Action[], style: SimpleStyle): Action {
  const pending = state.pending!;
  const me = state.players[player];

  switch (pending.kind) {
    case 'mulligan': {
      const cheap = me.hand.filter((u) => {
        const d = cardDef(state, u);
        return d.category === 'character' && (d.cost ?? 0) <= 3;
      }).length;
      return { type: 'mulligan', player, redraw: cheap < 2 };
    }

    // Vencendo o sorteio, o bot joga primeiro.
    case 'chooseFirst':
      return { type: 'answer', player, yes: true };

    // Paga custos opcionais quando dá; sem como pagar, só resta recusar. "Draw up to N": compra
    // enquanto o deck tiver folga (o deck vazio perde a partida).
    case 'confirm':
      if (pending.drawUpTo) return { type: 'answer', player, yes: me.deck.length > 5 };
      return { type: 'answer', player, yes: !pending.cannot && !ownRemoval(state, player) && !wastedSelfRedirect(state, player, style) && !wastedLeaderBasePower(state, player, style) };

    // Carta da Vida: ativa o [Trigger] quando há um; senão só coloca na mão.
    case 'lifeCard':
      return actions.find((a) => a.type === 'answer' && a.yes) ?? { type: 'answer', player, yes: false };

    case 'option': {
      if (pending.don) return { type: 'option', player, index: pickDonToReturn(state, player, pending.don) };
      // Opções do próprio efeito: a primeira; escolhendo pelo oponente ("Your opponent chooses one"): a última.
      const own = state.cards[pending.source]?.owner === player;
      return { type: 'option', player, index: own ? 0 : pending.options.length - 1 };
    }

    case 'manual':
      // O bot ainda não sabe aplicar efeitos manuais: só confirma.
      return { type: 'manualDone', player };

    case 'selectTargets': {
      const uids = chooseTargets(state, player, pending);
      // Completa escolhas obrigatórias (ex.: "trash 2 cards", "return 1 of your Characters"): as de menor valor.
      for (const u of [...pending.options].sort((a, b) => value(state, a) - value(state, b))) {
        if (uids.length >= pending.min) break;
        if (!uids.includes(u)) uids.push(u);
      }
      return { type: 'choose', player, uids: uids.slice(0, pending.max) };
    }

    case 'block': {
      const b = state.battle!;
      const ap = getPower(state, b.attacker);
      const tp = getPower(state, b.target);
      const targetIsLeader = b.target === me.leader.uid;
      const dangerous = targetIsLeader ? me.life.length <= style.blockLife && ap >= tp : ap >= tp && value(state, b.target) >= style.blockCharValue;
      if (dangerous) {
        const blockers = [...pending.options].sort((x, y) => value(state, x) - value(state, y));
        return { type: 'choose', player, uids: [blockers[0]] };
      }
      return { type: 'choose', player, uids: [] };
    }

    case 'counter': {
      // Mesa com mais de dois: o bot não se mete na batalha dos outros.
      if (pending.bystander) return { type: 'pass', player };
      const b = state.battle!;
      const ap = getPower(state, b.attacker);
      const tp = getPower(state, b.target);
      if (ap < tp) return { type: 'pass', player };
      const targetIsLeader = b.target === me.leader.uid;
      const worth = targetIsLeader ? me.life.length <= style.counterLife : (cardDef(state, b.target).cost ?? 0) >= style.counterCharCost;
      if (!worth) return { type: 'pass', player };
      const need = ap - tp + 1;
      const boost = (uid: string) => {
        const d = cardDef(state, uid);
        if (d.category !== 'event') return counterValue(state, uid);
        const steps = d.abilities.find((a) => a.timing === 'counter')?.steps ?? [];
        return steps.reduce((sum, st) => sum + (st.do === 'power' ? st.amount : 0), 0);
      };
      const total = pending.options.reduce((s, u) => s + boost(u), 0);
      if (total < need) return { type: 'pass', player };
      // Usa o menor Counter que resolve sozinho; senão o maior disponível.
      const sorted = [...pending.options].sort((x, y) => boost(x) - boost(y));
      const single = sorted.find((u) => boost(u) >= need);
      return { type: 'counter', player, uid: single ?? sorted[sorted.length - 1] };
    }
  }
}

type SelectPending = Extract<NonNullable<GameState['pending']>, { kind: 'selectTargets' }>;

function chooseTargets(state: GameState, player: PlayerId, pending: SelectPending): string[] {
  const me = state.players[player];
  const opts = [...pending.options];
  if (pending.intent === 'discard') {
    opts.sort((a, b) => value(state, a) - value(state, b));
    return opts.slice(0, Math.max(1, pending.min));
  }
  if (pending.intent === 'harm') {
    // Efeitos que atingem "qualquer personagem": só mira os do oponente.
    // Escolha obrigatória (sem "up to") de várias: as do oponente primeiro; o que faltar sai das
    // próprias de menor valor (completado em chooseBotAction).
    const theirs = opts.filter((u) => state.cards[u].owner !== player);
    if (!theirs.length) return [];
    theirs.sort((a, b) => value(state, b) - value(state, a));
    return theirs.slice(0, Math.max(1, pending.min));
  }
  // Cartas fora do campo (busca no deck, descarte): a mais valiosa.
  if (opts.every((u) => !locate(state, u))) {
    if (pending.ordered) return [];
    opts.sort((a, b) => value(state, b) - value(state, a));
    return opts.slice(0, pending.max);
  }
  // help: prioriza quem está na batalha, depois quem ainda pode atacar.
  const b = state.battle;
  if (b && opts.includes(b.target) && locate(state, b.target)?.player === player) return [b.target];
  if (b && opts.includes(b.attacker)) return [b.attacker];
  const active = opts.filter((u) => !locate(state, u)?.fc.rested);
  const pool = active.length ? active : opts;
  const leader = pool.find((u) => u === me.leader.uid);
  return [leader ?? pool[0]];
}

function chooseMain(state: GameState, player: PlayerId, actions: Action[], style: SimpleStyle): Action {
  const me = state.players[player];
  const opp = state.players[rivalOf(state, player)];
  const canBattle = isMultiplayer(state) ? (state.turnsTaken?.[player] ?? 0) > 1 : state.turn > 2;
  const find = <T extends Action['type']>(type: T, pred: (a: Extract<Action, { type: T }>) => boolean = () => true) =>
    actions.find((a): a is Extract<Action, { type: T }> => a.type === type && pred(a as Extract<Action, { type: T }>));

  /**
   * DON!! virado tem para onde ir? (P-136 Usopp, "[Activate: Main] Give up to 1 rested DON!! card to 1
   * of your {Land of Wano} type Leader or Character cards", sem custo nem [Once Per Turn]: sem alvo, não
   * faz nada e o bot o ativaria sem parar.)
   */
  const donTargets = (uid: string, step: EffectStep) =>
    step.do === 'giveRestedDon' && (typeof step.target !== 'object' || targetCandidates(state, player, uid, step.target).length > 0);

  // 1) Habilidades que dão DON!! virados (só vale se houver DON!! virados e ataques possíveis).
  const giveDon = find('activate', (a) => {
    const ab = cardDef(state, a.uid).abilities[a.ability];
    const step = ab.steps[0];
    return step?.do === 'giveRestedDon' && !step.fromOpponent && me.donRested > 0 && canBattle && !ab.cost?.restSelf && donTargets(a.uid, step);
  });
  if (giveDon) return giveDon;

  // 2) Jogar cartas: personagem mais caro, stage, eventos com alvo.
  const plays = actions
    .filter((a): a is Extract<Action, { type: 'playCard' }> => a.type === 'playCard')
    .filter((a) => {
      const def = cardDef(state, a.uid);
      if (def.category === 'stage') return !me.stage;
      if (def.category === 'character') return me.characters.length < 5;
      const main = def.abilities.find((ab) => ab.timing === 'main');
      const step = main?.steps[0];
      if (!step) return false;
      if (step.do === 'ko' || step.do === 'rest') return opp.characters.length > 0 && canBattle;
      if (step.do === 'returnToHand' || step.do === 'toDeckBottom') return hitsOpponent(state, player, a.uid, step, 1);
      if (step.do === 'draw') return me.deck.length > 5;
      return false;
    })
    .sort((a, b) => (cardDef(state, b.uid).cost ?? 0) - (cardDef(state, a.uid).cost ?? 0));
  if (plays.length) return plays[0];

  // 3) Outras habilidades ativáveis úteis.
  const other = find('activate', (a) => {
    const ab = cardDef(state, a.uid).abilities[a.ability];
    const step = ab.steps[0];
    if (!step || !canBattle) return false;
    if (step.do === 'rest') return opp.characters.some((c) => !c.rested);
    if (step.do === 'giveRestedDon') return !step.fromOpponent && me.donRested > 0 && donTargets(a.uid, step);
    if (step.do === 'power') {
      // Custos de DON!! −X só valem se o bônus ajudar vários ataques.
      if (ab.cost?.donMinus) {
        if (typeof step.target !== 'object' || !step.target.all) return false;
        const ready = targetCandidates(state, player, a.uid, step.target).filter((u) => !locate(state, u)?.fc.rested);
        return ready.length >= 2;
      }
      return !me.leader.rested;
    }
    // Devolver personagens custa caro (ex.: DON!! −4): só vale contra alvos de custo 3+.
    if (step.do === 'returnToHand' || step.do === 'toDeckBottom') return hitsOpponent(state, player, a.uid, step, 3);
    if (step.do === 'playFrom') return me.characters.length < 5;
    if (step.do === 'trashLife') return opp.life.length > 0;
    if (step.do === 'addDonFromDeck') return me.donDeck > 0;
    return false;
  });
  if (other) return other;

  if (canBattle) {
    // 4) Anexar DON!!: primeiro no líder até superar o líder oponente, depois nos personagens.
    const oppLeaderPower = getPower(state, opp.leader.uid);
    const attackers = [me.leader, ...me.characters].filter(
      (fc) => !fc.rested && actions.some((a) => a.type === 'attack' && a.attacker === fc.uid),
    );
    for (const fc of attackers) {
      if (getPower(state, fc.uid) < oppLeaderPower + 1000) {
        const attach = find('attachDon', (a) => a.target === fc.uid);
        if (attach && keepDonForLeaderAbility(state, player) < me.donActive) return attach;
      }
    }

    // 5) Atacar.
    const attacks = actions.filter((a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack');
    for (const fc of attackers) {
      const ap = getPower(state, fc.uid);
      const mine = attacks.filter((a) => a.attacker === fc.uid);
      const isLeader = (uid: string) => locate(state, uid)?.zone === 'leader';
      const koTarget = mine
        .filter((a) => !isLeader(a.target) && getPower(state, a.target) <= ap)
        .sort((x, y) => value(state, y.target) - value(state, x.target))[0];
      if (koTarget && (cardDef(state, koTarget.target).cost ?? 0) >= style.koFirstCost) return koTarget;
      const leaderAttack = mine.find((a) => a.target === opp.leader.uid);
      if (leaderAttack && ap >= oppLeaderPower) return leaderAttack;
      if (koTarget) return koTarget;
      // Mesa com mais de dois: sem como acertar o Líder que ele mira, serve o de outro oponente.
      const otherLeader = mine.find((a) => isLeader(a.target) && a.target !== opp.leader.uid && ap >= getPower(state, a.target));
      if (otherLeader) return otherLeader;
    }

    // 6) Habilidades de "desvirar" (ex.: líder Kid) depois dos ataques.
    const setActive = find('activate', (a) => {
      const ab = cardDef(state, a.uid).abilities[a.ability];
      return ab.steps[0]?.do === 'setActive' && Boolean(locate(state, a.uid)?.fc.rested);
    });
    if (setActive) return setActive;
  }

  return { type: 'endTurn', player };
}

/** O efeito atinge algum personagem do oponente com custo >= minCost? */
function hitsOpponent(state: GameState, player: PlayerId, source: string, step: EffectStep, minCost: number): boolean {
  if (!('target' in step) || typeof step.target !== 'object') return false;
  return targetCandidates(state, player, source, step.target).some(
    (u) => state.cards[u].owner !== player && (cardDef(state, u).cost ?? 0) >= minCost,
  );
}

/** Reserva DON!! para habilidades do líder que custam DON!! (ex.: ③ do Kid). */
function keepDonForLeaderAbility(state: GameState, player: PlayerId): number {
  const leader = state.players[player].leader;
  const ab = cardDef(state, leader.uid).abilities.find((a) => a.timing === 'activateMain' && a.cost?.restDon);
  return ab && !state.usedThisTurn.some((k) => k.startsWith(`${leader.uid}:`)) ? ab.cost!.restDon! : 0;
}
