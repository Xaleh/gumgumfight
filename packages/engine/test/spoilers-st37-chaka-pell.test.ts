// Spoiler de 04/12/2026 (Cardkaizoku), com o texto como veio do site:
// - ST37-012 Chaka & Pell: "[On Your Opponent's Attack] [Once Per Turn] You may trash 1 card from your hand: If your
//   Leader has the {Alabasta} type, change the target of the attack to this Character."
// A troca de alvo não é [Blocker]: a carta não vira, e vale mesmo com ela já virada.

import { describe, expect, it } from 'vitest';
import { chooseBotAction } from '../src/bot/simple';
import { automationStatus, buildCardDef, parseCard } from '../src/cards';
import { applyAction, createGame } from '../src/engine';
import { translateCardPt } from '../src/i18n/render';
import type { CardData, DeckList, GameState, PlayerId } from '../src/types';
import { cards as baseCards, noDefense, toTurn } from './helpers';

const chaka: CardData = {
  id: 'ST37-012',
  name: 'Chaka & Pell',
  category: 'character',
  colors: ['blue'],
  cost: 5,
  power: 6000,
  attributes: ['Slash'],
  types: ['Alabasta'],
  text: "[Rush] (This card can attack on the turn in which it is played.)\n[On Your Opponent's Attack] [Once Per Turn] You may trash 1 card from your hand: If your Leader has the {Alabasta} type, change the target of the attack to this Character.",
};
const extra: CardData[] = [
  { id: 'CPY-100', name: 'Vivi', category: 'leader', colors: ['blue'], life: 5, power: 5000, types: ['Alabasta'], text: '' },
  { id: 'CPY-101', name: 'Capitão', category: 'leader', colors: ['blue'], life: 5, power: 5000, types: [], text: '' },
  { id: 'CPY-001', name: 'Recruta', category: 'character', colors: ['blue'], cost: 1, power: 1000, types: [], text: '' },
  { id: 'CPY-002', name: 'Gigante', category: 'character', colors: ['blue'], cost: 8, power: 9000, types: [], text: '' },
];
const cards = [...baseCards, chaka, ...extra];
const deck = (leader: string): DeckList => ({ id: leader, name: leader, leader, cards: [{ id: 'CPY-001', count: 50 }] });

function game(leaders: [string, string] = ['CPY-101', 'CPY-100']): GameState {
  let s = createGame({ seed: 7, firstPlayer: 0, cards, players: [{ name: 'A', deck: deck(leaders[0]) }, { name: 'B', deck: deck(leaders[1]) }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  return toTurn(s, 3);
}
const swap = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = s.players[player].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId };
  s.defs[cardId] ??= buildCardDef(cards.find((c) => c.id === cardId)!);
  return uid;
};
const field = (s: GameState, player: PlayerId, cardId: string, rested = false) => {
  const uid = swap(s, player, cardId);
  s.players[player].characters.push({ uid, rested, don: 0, playedOnTurn: 0 });
  return uid;
};

/** O Líder do jogador 0 (5000) ataca `target`, do jogador 1. */
const attack = (s: GameState, target: string, attacker = s.players[0].leader.uid) => applyAction(s, { type: 'attack', player: 0, attacker, target });
/** O jogador 1 aceita o efeito e descarta a primeira carta da mão. */
const pay = (s: GameState) => {
  s = applyAction(s, { type: 'answer', player: 1, yes: true });
  expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 1, promptKey: 'engine.chooseHandCardsToTrash', min: 1, max: 1 });
  return applyAction(s, { type: 'choose', player: 1, uids: [s.players[1].hand[0]] });
};
const COST = { kind: 'confirm', player: 1, promptKey: 'engine.useEffectWithCost' };

describe('ST37-012 Chaka & Pell: a leitura da carta', () => {
  it('a carta é lida por inteiro e a tradução sai completa', () => {
    expect(parseCard(chaka).unparsed).toEqual([]);
    expect(automationStatus(chaka)).toBe('auto');
    expect(parseCard(chaka).keywords).toEqual(['rush']);
    expect(parseCard(chaka).abilities).toEqual([
      {
        timing: 'onOpponentAttack',
        oncePerTurn: true,
        steps: [
          { do: 'payCost', cost: { trashFromHand: 1 } },
          { do: 'redirectAttack', spec: { side: 'own', kinds: ['character'], upTo: 1 }, toSelf: true, if: { leaderHasType: 'Alabasta' } },
        ],
      },
    ]);
    const pt = translateCardPt(chaka);
    expect(pt.complete).toBe(true);
    expect(pt.text).toBe(
      '[Rush] (Esta carta pode atacar no turno em que for jogada.)\n' +
        '[No Ataque do Oponente] [Uma Vez por Turno] Você pode descartar 1 carta da sua mão: Se o seu Líder tiver o tipo {Alabasta}, mude o alvo do ataque para este Personagem.',
    );
  });
});

describe('ST37-012 Chaka & Pell: o ataque do oponente', () => {
  it('pagando o custo, o ataque ao Líder passa a mirar a carta, que não vira e aguenta o golpe', () => {
    let s = game();
    const cp = field(s, 1, chaka.id);
    const [hand, life] = [s.players[1].hand.length, s.players[1].life.length];
    s = attack(s, s.players[1].leader.uid);
    expect(s.pending).toMatchObject({ ...COST, source: cp });
    s = pay(s);
    expect(s.battle?.target).toBe(cp);
    expect(s.players[1].hand).toHaveLength(hand - 1);
    expect(s.players[1].trash).toHaveLength(1);
    expect(s.players[1].characters.find((c) => c.uid === cp)?.rested).toBe(false);
    expect(s.log.some((l) => l.key === 'log.retarget' && l.params?.card === 'Chaka & Pell')).toBe(true);
    s = noDefense(s);
    // 5000 contra 6000: o ataque falha, o Líder não perde Vida e a carta segue em campo.
    expect(s.battle).toBeFalsy();
    expect(s.players[1].life).toHaveLength(life);
    expect(s.players[1].characters.some((c) => c.uid === cp)).toBe(true);
  });

  it('protege outro Personagem: o golpe que o nocautearia acerta a carta no lugar dele', () => {
    let s = game();
    const cp = field(s, 1, chaka.id);
    const weak = field(s, 1, 'CPY-001', true);
    s = pay(attack(s, weak));
    expect(s.battle?.target).toBe(cp);
    s = noDefense(s);
    expect(s.players[1].characters.map((c) => c.uid)).toEqual([cp, weak]);
  });

  it('a troca vale com a carta virada (não é [Blocker]) e um atacante mais forte a nocauteia', () => {
    let s = game();
    const cp = field(s, 1, chaka.id, true);
    const giant = field(s, 0, 'CPY-002');
    const life = s.players[1].life.length;
    s = pay(attack(s, s.players[1].leader.uid, giant));
    expect(s.battle?.target).toBe(cp);
    s = noDefense(s);
    expect(s.players[1].characters.some((c) => c.uid === cp)).toBe(false);
    expect(s.players[1].life).toHaveLength(life);
  });

  it('recusando, nada é descartado e o ataque segue no Líder', () => {
    let s = game();
    field(s, 1, chaka.id);
    const [hand, life] = [s.players[1].hand.length, s.players[1].life.length];
    s = attack(s, s.players[1].leader.uid);
    s = applyAction(s, { type: 'answer', player: 1, yes: false });
    expect(s.battle?.target).toBe(s.players[1].leader.uid);
    s = noDefense(s);
    expect(s.players[1].life).toHaveLength(life - 1);
    expect(s.players[1].hand).toHaveLength(hand + 1);
  });

  it('[Once Per Turn]: no segundo ataque do turno a pergunta não abre; recusar não gasta o uso', () => {
    let s = game();
    field(s, 1, chaka.id);
    const giant = field(s, 0, 'CPY-002');
    const other = field(s, 0, 'CPY-002');
    s = attack(s, s.players[1].leader.uid);
    s = noDefense(applyAction(s, { type: 'answer', player: 1, yes: false }));
    s = attack(s, s.players[1].leader.uid, giant);
    expect(s.pending).toMatchObject(COST);
    s = noDefense(pay(s));
    s = attack(s, s.players[1].leader.uid, other);
    expect(s.pending).not.toMatchObject({ kind: 'confirm' });
    expect(s.battle?.target).toBe(s.players[1].leader.uid);
  });

  it('sem Líder {Alabasta} o custo pode ser pago, mas o alvo não muda', () => {
    let s = game(['CPY-101', 'CPY-101']);
    field(s, 1, chaka.id);
    const hand = s.players[1].hand.length;
    s = pay(attack(s, s.players[1].leader.uid));
    expect(s.players[1].hand).toHaveLength(hand - 1);
    expect(s.battle?.target).toBe(s.players[1].leader.uid);
    expect(s.log.some((l) => l.key === 'log.retarget')).toBe(false);
  });

  it('sem cartas na mão, só resta recusar', () => {
    let s = game();
    field(s, 1, chaka.id);
    s.players[1].trash.push(...s.players[1].hand.splice(0));
    s = attack(s, s.players[1].leader.uid);
    if (s.pending?.kind === 'confirm') {
      expect(s.pending.cannot).toBeTruthy();
      s = applyAction(s, { type: 'answer', player: 1, yes: false });
    }
    expect(s.battle?.target).toBe(s.players[1].leader.uid);
  });

  it('[Rush]: ataca no turno em que é jogada', () => {
    let s = game(['CPY-100', 'CPY-101']);
    const uid = swap(s, 0, chaka.id);
    s.players[0].hand.push(uid);
    s.players[0].donActive = 10;
    s = applyAction(s, { type: 'playCard', player: 0, uid });
    s = applyAction(s, { type: 'attack', player: 0, attacker: uid, target: s.players[1].leader.uid });
    expect(s.battle?.attacker).toBe(uid);
  });
});

describe('ST37-012 Chaka & Pell: o bot', () => {
  it('paga para salvar o Líder na última Vida quando a carta aguenta o golpe', () => {
    let s = game();
    field(s, 1, chaka.id);
    s.players[1].trash.push(...s.players[1].life.splice(1));
    s = attack(s, s.players[1].leader.uid);
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: true });
  });

  it('não paga com o Líder cheio de Vida, nem para a carta morrer no lugar de outro Personagem', () => {
    let s = game();
    field(s, 1, chaka.id);
    s = attack(s, s.players[1].leader.uid);
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: false });

    s = game();
    field(s, 1, chaka.id);
    const big = field(s, 1, 'CPY-002', true);
    const giant = field(s, 0, 'CPY-002');
    s = attack(s, big, giant);
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: false });
  });

  it('sem Vida, leva o golpe mesmo perdendo a carta', () => {
    let s = game();
    field(s, 1, chaka.id);
    const giant = field(s, 0, 'CPY-002');
    s.players[1].trash.push(...s.players[1].life.splice(0));
    s = attack(s, s.players[1].leader.uid, giant);
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: true });
  });

  it('não paga quando a troca não acontece: a carta já é o alvo, ou o Líder não é {Alabasta}', () => {
    let s = game();
    const cp = field(s, 1, chaka.id, true);
    s = attack(s, cp);
    expect(s.pending).toMatchObject(COST);
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: false });

    s = game(['CPY-101', 'CPY-101']);
    field(s, 1, chaka.id);
    s.players[1].trash.push(...s.players[1].life.splice(0));
    s = attack(s, s.players[1].leader.uid);
    expect(chooseBotAction(s, 1)).toEqual({ type: 'answer', player: 1, yes: false });
  });
});
