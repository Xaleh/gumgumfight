// Spoilers de 05/12/2026 (Cardkaizoku), com o texto como veio do site:
// - EB06-003 Shanks: "[On Your Opponent's Attack] You may trash 2 cards from your hand: Set the base power of your
//   Leader to 7000 during this turn." (sem [Once Per Turn]).
// - EB06-016 Kuro: o site trouxe "You may give up to 1 of your opponent's rested DON!! cards to 1 of their Characters:
//   Set up to 1 of your DON!! cards as active.", mas a carta japonesa não tem "até" no custo ("相手のキャラ1枚に相手の
//   レストのドン!!1枚を付与できる：自分のドン!!1枚まで、アクティブにする。"): é preciso dar 1 DON!!. A carta está
//   escrita à mão em data/spoilers/eb06.json com o texto certo; a redação com "up to" continua lida (SKY-016 aqui).
// - EB06-055 Dracule Mihawk: "[On Play] You may reveal 3 cards with [Trigger] from your hand: Draw 3 cards." e
//   "[Trigger] K.O. up to 1 of your opponent's Characters with the "Slash" attribute and a cost of 7 or less, or 1 of
//   your opponent's Characters with a cost of 5 or less." (um Personagem só, que atenda a um dos dois filtros).

import { describe, expect, it } from 'vitest';
import { chooseBotAction } from '../src/bot/simple';
import { automationStatus, buildCardDef, parseCard } from '../src/cards';
import { applyAction, createGame, getPower, targetCandidates } from '../src/engine';
import { translateCardPt } from '../src/i18n/render';
import type { CardData, DeckList, GameState, PlayerId } from '../src/types';
import { cards as baseCards, noDefense, toTurn } from './helpers';

const shanks: CardData = {
  id: 'EB06-003',
  name: 'Shanks',
  category: 'character',
  colors: ['red'],
  cost: 7,
  power: 8000,
  attributes: ['Slash'],
  types: ['East Blue', 'Red-Haired Pirates'],
  text: "[On Play] If your Leader has the {Red-Haired Pirates} type, play up to 1 {Red-Haired Pirates} type Character card with 7000 power from your hand.\n[On Your Opponent's Attack] You may trash 2 cards from your hand: Set the base power of your Leader to 7000 during this turn.",
};
const kuro: CardData = {
  id: 'EB06-016',
  name: 'Kuro',
  category: 'character',
  colors: ['green'],
  cost: 5,
  power: 6000,
  counter: 1000,
  attributes: ['Slash'],
  types: ['East Blue', 'Black Cat Pirates'],
  text: "[End of Your Turn] Set up to 1 of your {East Blue} type Characters as active.\n[Activate: Main] [Once Per Turn] You may give 1 of your opponent's rested DON!! cards to 1 of your opponent's Characters: Set up to 1 of your DON!! cards as active.",
};
/** A mesma carta com o custo "up to 1", como o Cardkaizoku a trouxe: dar nenhum DON!! também paga. */
const kuroUpTo: CardData = {
  ...kuro,
  id: 'SKY-016',
  text: kuro.text!.replace("give 1 of your opponent's rested DON!! cards to 1 of your opponent's Characters", "give up to 1 of your opponent's rested DON!! cards to 1 of their Characters"),
};
const mihawk: CardData = {
  id: 'EB06-055',
  name: 'Dracule Mihawk',
  category: 'character',
  colors: ['yellow'],
  cost: 7,
  power: 8000,
  attributes: ['Slash'],
  types: ['East Blue', 'The Seven Warlords of the Sea'],
  text: '[On Play] You may reveal 3 cards with [Trigger] from your hand: Draw 3 cards.',
  trigger: 'K.O. up to 1 of your opponent\'s Characters with the "Slash" attribute and a cost of 7 or less, or 1 of your opponent\'s Characters with a cost of 5 or less.',
};
const extra: CardData[] = [
  { id: 'SKY-100', name: 'Capitão', category: 'leader', colors: ['red'], life: 5, power: 5000, types: [], text: '' },
  { id: 'SKY-001', name: 'Recruta', category: 'character', colors: ['red'], cost: 1, power: 1000, types: [], text: '' },
  { id: 'SKY-002', name: 'Seis Mil', category: 'character', colors: ['red'], cost: 5, power: 6000, types: [], text: '' },
  { id: 'SKY-003', name: 'Sete Mil', category: 'character', colors: ['red'], cost: 6, power: 7000, types: [], text: '' },
  { id: 'SKY-004', name: 'Carta com Gatilho', category: 'character', colors: ['yellow'], cost: 1, power: 1000, types: [], text: '', trigger: 'Draw 1 card.' },
  { id: 'SKY-005', name: 'Espadachim 7', category: 'character', colors: ['red'], cost: 7, power: 8000, attributes: ['Slash'], types: [], text: '' },
  { id: 'SKY-006', name: 'Espadachim 8', category: 'character', colors: ['red'], cost: 8, power: 9000, attributes: ['Slash'], types: [], text: '' },
  { id: 'SKY-007', name: 'Lutador 6', category: 'character', colors: ['red'], cost: 6, power: 7000, attributes: ['Strike'], types: [], text: '' },
  { id: 'SKY-008', name: 'Lutador 5', category: 'character', colors: ['red'], cost: 5, power: 6000, attributes: ['Strike'], types: [], text: '' },
  { id: 'SKY-009', name: 'Aldeão', category: 'character', colors: ['green'], cost: 2, power: 3000, types: ['East Blue'], text: '' },
];
const cards = [...baseCards, shanks, kuro, kuroUpTo, mihawk, ...extra];
const deck: DeckList = { id: 'd', name: 'd', leader: 'SKY-100', cards: [{ id: 'SKY-001', count: 50 }] };

/** Turno 3, vez do jogador 0. */
function game(): GameState {
  let s = createGame({ seed: 7, firstPlayer: 0, cards, players: [{ name: 'A', deck }, { name: 'B', deck }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  return toTurn(s, 3);
}
/** Troca a carta do fundo do deck por `cardId` (mutação direta, só para testes). */
const swap = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = s.players[player].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId };
  s.defs[cardId] ??= buildCardDef(cards.find((c) => c.id === cardId)!);
  return uid;
};
/** Coloca `cardId` direto no campo, sem [On Play]. */
const field = (s: GameState, player: PlayerId, cardId: string, rested = false) => {
  const uid = swap(s, player, cardId);
  s.players[player].characters.push({ uid, rested, don: 0, playedOnTurn: 0 });
  return uid;
};
const toHand = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = swap(s, player, cardId);
  s.players[player].hand.push(uid);
  return uid;
};
const COST = { kind: 'confirm', promptKey: 'engine.useEffectWithCost' };

describe('EB06-003 Shanks', () => {
  it('a carta é lida por inteiro e a tradução sai completa', () => {
    expect(parseCard(shanks).unparsed).toEqual([]);
    expect(automationStatus(shanks)).toBe('auto');
    expect(parseCard(shanks).abilities[1]).toEqual({
      timing: 'onOpponentAttack',
      steps: [
        { do: 'payCost', cost: { trashFromHand: 2 } },
        { do: 'basePower', target: 'ownLeader', amount: 7000, duration: 'turn' },
      ],
    });
    expect(translateCardPt(shanks)).toMatchObject({
      complete: true,
      text:
        '[Ao Jogar] Se o seu Líder tiver o tipo {Red-Haired Pirates}, jogue até 1 Personagem do tipo {Red-Haired Pirates} com 7000 de poder da sua mão.\n' +
        '[No Ataque do Oponente] Você pode descartar 2 cartas da sua mão: O poder base do seu Líder passa a ser 7000 durante este turno.',
    });
  });

  /** O jogador 1 aceita o efeito e descarta as duas primeiras cartas da mão. */
  const pay = (s: GameState) => {
    expect(s.pending).toMatchObject({ ...COST, player: 1 });
    s = applyAction(s, { type: 'answer', player: 1, yes: true });
    return applyAction(s, { type: 'choose', player: 1, uids: s.players[1].hand.slice(0, 2) });
  };

  it('pagando, o Líder fica com 7000 de poder base até o fim do turno e o ataque de 6000 falha', () => {
    let s = game();
    field(s, 1, shanks.id);
    const six = field(s, 0, 'SKY-002');
    const other = field(s, 0, 'SKY-002');
    const leader = s.players[1].leader.uid;
    const [hand, life] = [s.players[1].hand.length, s.players[1].life.length];
    s = pay(applyAction(s, { type: 'attack', player: 0, attacker: six, target: leader }));
    expect(getPower(s, leader)).toBe(7000);
    expect(s.players[1].hand).toHaveLength(hand - 2);
    expect(s.log.some((l) => l.key === 'log.basePowerSet' && l.params?.n === 7000)).toBe(true);
    s = noDefense(s);
    expect(s.players[1].life).toHaveLength(life);
    // Sem [Once Per Turn]: no ataque seguinte a pergunta abre de novo, e o poder base continua 7000.
    s = applyAction(s, { type: 'attack', player: 0, attacker: other, target: leader });
    expect(s.pending).toMatchObject({ ...COST, player: 1 });
    s = noDefense(applyAction(s, { type: 'answer', player: 1, yes: false }));
    expect(s.players[1].life).toHaveLength(life);
    // "during this turn": no turno seguinte o Líder volta a 5000.
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(getPower(s, leader)).toBe(5000);
  });

  it('recusando, nada é descartado e o Líder leva o dano', () => {
    let s = game();
    field(s, 1, shanks.id);
    const six = field(s, 0, 'SKY-002');
    const [hand, life] = [s.players[1].hand.length, s.players[1].life.length];
    s = applyAction(s, { type: 'attack', player: 0, attacker: six, target: s.players[1].leader.uid });
    s = noDefense(applyAction(s, { type: 'answer', player: 1, yes: false }));
    expect(s.players[1].life).toHaveLength(life - 1);
    expect(s.players[1].hand).toHaveLength(hand + 1);
  });

  it('o bot só paga quando salva o Líder com a Vida baixa, e não paga de novo no mesmo turno', () => {
    const setup = (attacker: string, life: number) => {
      const s = game();
      field(s, 1, shanks.id);
      const uid = field(s, 0, attacker);
      const other = field(s, 0, attacker);
      s.players[1].trash.push(...s.players[1].life.splice(life));
      return { s: applyAction(s, { type: 'attack', player: 0, attacker: uid, target: s.players[1].leader.uid }), other };
    };
    // Vida cheia: não gasta 2 cartas por 1 de Vida.
    expect(chooseBotAction(setup('SKY-002', 5).s, 1)).toEqual({ type: 'answer', player: 1, yes: false });
    // 7000 continua acertando um Líder de 7000: pagar não muda a batalha.
    expect(chooseBotAction(setup('SKY-003', 1).s, 1)).toEqual({ type: 'answer', player: 1, yes: false });
    // Última Vida e o ataque de 6000 passa a falhar: paga.
    const { s: low, other } = setup('SKY-002', 1);
    expect(chooseBotAction(low, 1)).toEqual({ type: 'answer', player: 1, yes: true });
    let s = noDefense(pay(low));
    // O poder base já é 7000: pagar de novo não muda nada.
    s = applyAction(s, { type: 'attack', player: 0, attacker: other, target: s.players[1].leader.uid });
    expect(s.pending).toMatchObject({ ...COST, player: 1 });
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: false });
  });
});

describe('EB06-016 Kuro', () => {
  it('a carta é lida por inteiro e a tradução sai completa', () => {
    expect(parseCard(kuro).unparsed).toEqual([]);
    expect(automationStatus(kuro)).toBe('auto');
    expect(parseCard(kuro).abilities[1]).toEqual({
      timing: 'activateMain',
      oncePerTurn: true,
      cost: { giveOppDon: 1 },
      steps: [{ do: 'setDonActive', count: 1, upTo: true }],
    });
    expect(translateCardPt(kuro)).toMatchObject({
      complete: true,
      text:
        '[Fim do Seu Turno] Deixe até 1 dos seus Personagens do tipo {East Blue} ativo.\n' +
        '[Ativar: Principal] [Uma Vez por Turno] Você pode dar 1 DON!! virado do oponente a 1 Personagem dele: Deixe até 1 dos seus DON!! ativo.',
    });
  });

  it('a redação com "up to 1" no custo também é lida, e a tradução diz "até 1"', () => {
    expect(parseCard(kuroUpTo).unparsed).toEqual([]);
    expect(parseCard(kuroUpTo).abilities[1].cost).toEqual({ giveOppDon: 1, giveOppDonUpTo: true });
    expect(translateCardPt(kuroUpTo).text).toContain('Você pode dar até 1 DON!! virado do oponente a 1 Personagem dele:');
  });

  /** Kuro do jogador 0 em campo, com 2 DON!! virados e 1 ativo. */
  const withKuro = (cardId = kuro.id) => {
    const s = game();
    const uid = field(s, 0, cardId);
    const total = s.players[0].donActive + s.players[0].donRested;
    s.players[0].donRested = 2;
    s.players[0].donActive = total - 2;
    return { s, uid, active: total - 2 };
  };
  const activate = (s: GameState, uid: string) => applyAction(s, { type: 'activate', player: 0, uid, ability: 1 });
  /** "Set up to 1 … as active": a pergunta vai do máximo para 0. */
  const setActive = (s: GameState, n: 0 | 1) => {
    expect(s.pending).toMatchObject({ kind: 'option', player: 0, promptKey: 'engine.howManyDonToSetActive', options: ['1', '0'] });
    return applyAction(s, { type: 'option', player: 0, index: 1 - n });
  };

  it('dá 1 DON!! virado do oponente a um Personagem dele e deixa 1 DON!! seu ativo', () => {
    let { s, uid, active } = withKuro();
    const theirs = field(s, 1, 'SKY-002');
    s.players[1].donRested = 2;
    s = activate(s, uid);
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0, options: [theirs], min: 1, max: 1 });
    s = applyAction(s, { type: 'choose', player: 0, uids: [theirs] });
    expect(s.players[1].donRested).toBe(1);
    expect(s.players[1].characters.find((c) => c.uid === theirs)?.don).toBe(1);
    s = setActive(s, 1);
    expect(s.players[0].donActive).toBe(active + 1);
    expect(s.players[0].donRested).toBe(1);
    // [Once Per Turn]
    expect(() => activate(s, uid)).toThrow();
  });

  it('sem DON!! virado do oponente, ou sem Personagem dele, o custo não pode ser pago e nenhum DON!! fica ativo', () => {
    for (const lacks of ['don', 'character'] as const) {
      let { s, uid, active } = withKuro();
      if (lacks === 'don') {
        field(s, 1, 'SKY-002');
        s.players[1].donActive += s.players[1].donRested;
        s.players[1].donRested = 0;
      } else {
        s.players[1].characters = [];
        s.players[1].donRested = 2;
      }
      try {
        s = activate(s, uid);
        if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
      } catch {
        // recusar a ativação também serve
      }
      expect(`${lacks}: ${s.pending?.kind ?? 'nada'}`).toBe(`${lacks}: nada`);
      expect(s.players[0].donActive).toBe(active);
    }
  });

  it('redação "up to 1": sem dar DON!! nenhum (escolha vazia, ou oponente sem DON!! virado), o efeito acontece do mesmo jeito', () => {
    let { s, uid, active } = withKuro(kuroUpTo.id);
    const theirs = field(s, 1, 'SKY-002');
    s.players[1].donRested = 2;
    s = activate(s, uid);
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    s = setActive(applyAction(s, { type: 'choose', player: 0, uids: [] }), 1);
    expect(s.players[1].donRested).toBe(2);
    expect(s.players[1].characters.find((c) => c.uid === theirs)?.don).toBe(0);
    expect(s.players[0].donActive).toBe(active + 1);

    ({ s, uid, active } = withKuro(kuroUpTo.id));
    s.players[1].donActive += s.players[1].donRested;
    s.players[1].donRested = 0;
    s = activate(s, uid);
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    s = setActive(s, 1);
    expect(s.pending).toBeFalsy();
    expect(s.players[0].donActive).toBe(active + 1);
  });

  it('[End of Your Turn]: deixa ativo até 1 Personagem {East Blue} seu', () => {
    let { s } = withKuro();
    const villager = field(s, 0, 'SKY-009', true);
    const recruit = field(s, 0, 'SKY-001', true);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0 });
    expect((s.pending as { options: string[] }).options).toContain(villager);
    expect((s.pending as { options: string[] }).options).not.toContain(recruit);
    s = applyAction(s, { type: 'choose', player: 0, uids: [villager] });
    expect(s.players[0].characters.find((c) => c.uid === villager)?.rested).toBe(false);
  });
});

describe('EB06-055 Dracule Mihawk', () => {
  it('a carta é lida por inteiro e a tradução sai completa', () => {
    expect(parseCard(mihawk).unparsed).toEqual([]);
    expect(automationStatus(mihawk)).toBe('auto');
    expect(parseCard(mihawk).abilities).toEqual([
      { timing: 'onPlay', steps: [{ do: 'payCost', cost: { reveal: { count: 3, filter: { hasTrigger: true } } } }, { do: 'draw', count: 3 }] },
      {
        timing: 'trigger',
        steps: [{ do: 'ko', target: { side: 'opponent', kinds: ['character'], upTo: 1, either: [{ attribute: 'Slash', maxCost: 7 }, { maxCost: 5 }] } }],
      },
    ]);
    expect(translateCardPt(mihawk)).toMatchObject({
      complete: true,
      text: '[Ao Jogar] Você pode revelar 3 cartas com [Trigger] da sua mão: Compre 3 cartas.',
      trigger: 'Nocauteie (K.O.) até 1 Personagem do oponente (do atributo Slash com custo 7 ou menos ou com custo 5 ou menos).',
    });
  });

  const playMihawk = (s: GameState) => {
    const uid = toHand(s, 0, mihawk.id);
    s.players[0].donActive = 10;
    return applyAction(s, { type: 'playCard', player: 0, uid });
  };

  it('[On Play]: revelando 3 cartas com [Trigger] da mão, compra 3; as reveladas continuam na mão', () => {
    let s = game();
    const triggers = [toHand(s, 0, 'SKY-004'), toHand(s, 0, 'SKY-004'), toHand(s, 0, 'SKY-004')];
    s = playMihawk(s);
    const hand = s.players[0].hand.length;
    expect(s.pending).toMatchObject({ ...COST, player: 0 });
    s = applyAction(s, { type: 'answer', player: 0, yes: true });
    // Só as cartas com [Trigger] podem ser reveladas.
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0, min: 3, max: 3 });
    expect([...(s.pending as { options: string[] }).options].sort()).toEqual([...triggers].sort());
    s = applyAction(s, { type: 'choose', player: 0, uids: triggers });
    expect(s.players[0].hand).toHaveLength(hand + 3);
    for (const u of triggers) expect(s.players[0].hand).toContain(u);
  });

  it('[On Play]: com só 2 cartas com [Trigger] na mão, não dá para pagar', () => {
    let s = game();
    toHand(s, 0, 'SKY-004');
    toHand(s, 0, 'SKY-004');
    s = playMihawk(s);
    const hand = s.players[0].hand.length;
    if (s.pending?.kind === 'confirm') {
      expect(s.pending.cannot).toBeTruthy();
      s = applyAction(s, { type: 'answer', player: 0, yes: false });
    }
    expect(s.pending).toBeFalsy();
    expect(s.players[0].hand).toHaveLength(hand);
  });

  it('[Trigger]: vale um "Slash" de custo 7 ou menos, ou qualquer Personagem de custo 5 ou menos', () => {
    const s = game();
    const src = field(s, 0, mihawk.id);
    const slash7 = field(s, 1, 'SKY-005');
    field(s, 1, 'SKY-006'); // "Slash" de custo 8
    field(s, 1, 'SKY-007'); // sem "Slash", custo 6
    const strike5 = field(s, 1, 'SKY-008');
    const spec = parseCard(mihawk).abilities[1].steps[0];
    if (spec.do !== 'ko' || typeof spec.target !== 'object') throw new Error('passo inesperado');
    expect([...targetCandidates(s, 0, src, spec.target)].sort()).toEqual([slash7, strike5].sort());
  });

  it('[Trigger]: virada da Vida, a carta nocauteia o Personagem escolhido', () => {
    let s = game();
    const slash7 = field(s, 0, 'SKY-005');
    const strike6 = field(s, 0, 'SKY-007');
    const top = s.players[1].life.at(-1)!;
    s.cards[top] = { ...s.cards[top], cardId: mihawk.id };
    s.defs[mihawk.id] ??= buildCardDef(mihawk);
    s = applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: s.players[1].leader.uid });
    if (s.pending?.kind === 'block') s = applyAction(s, { type: 'choose', player: 1, uids: [] });
    if (s.pending?.kind === 'counter') s = applyAction(s, { type: 'pass', player: 1 });
    expect(s.pending).toMatchObject({ kind: 'lifeCard', player: 1 });
    s = applyAction(s, { type: 'answer', player: 1, yes: true });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 1, options: [slash7], max: 1 });
    s = applyAction(s, { type: 'choose', player: 1, uids: [slash7] });
    expect(s.players[0].characters.map((c) => c.uid)).toEqual([strike6]);
    expect(s.players[1].trash).toContain(top);
  });
});
