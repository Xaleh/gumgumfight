// D20: a mecânica do deck lida das cartas (`bot/mechanics.ts`) e a projeção de defesa que a usa
// (`incomingHits`). As cartas são as das partidas que abriram o card: o Xebec (OP17) do Bot do Time contra o
// Luffy Verde (OP18), com o texto oficial.

import { describe, expect, it } from 'vitest';
import { incomingHits } from '../src/bot/evaluate';
import { attacksAgain, deckMechanics, drawSources, fieldDefenses } from '../src/bot/mechanics';
import { buildCardDef } from '../src/cards';
import { usedKey } from '../src/engine';
import type { CardData, GameState, PlayerId } from '../src/types';
import { kid, luffy, started, toTurn } from './helpers';

const extra: CardData[] = [
  {
    id: 'OP17-039',
    name: 'Rocks.D.Xebec',
    category: 'leader',
    colors: ['blue'],
    life: 5,
    power: 5000,
    types: ['Rocks Pirates'],
    text: '[When Attacking] You may trash 1 card from your hand: Reveal 1 card from the top of your deck. If the revealed card\'s type includes "Rocks Pirates", draw 2 cards.',
  },
  {
    id: 'OP17-040',
    name: 'Edward.Newgate',
    category: 'character',
    colors: ['blue'],
    cost: 6,
    power: 8000,
    counter: 0,
    types: ['Rocks Pirates'],
    text: '[On Play] Draw 1 card. [Once Per Turn] When your Leader with a type including "Rocks Pirates" attacks or is attacked, you may trash 1 card from your hand to activate this effect. Your Leader gains +3000 power during this battle.',
  },
  {
    id: 'OP17-049',
    name: 'Charlotte Linlin',
    category: 'character',
    colors: ['blue'],
    cost: 5,
    power: 7000,
    counter: 0,
    types: ['Rocks Pirates'],
    text: "[On Play] Your opponent chooses one: • Draw 2 cards. • Your opponent trashes 2 cards from their hand. [On Your Opponent's Attack] [Once Per Turn] You may trash 1 card from your hand: Up to 1 of your Leader or Characters gains +1000 power during this battle.",
  },
  {
    id: 'OP17-048',
    name: 'Shiki',
    category: 'character',
    colors: ['blue'],
    cost: 7,
    power: 9000,
    counter: 0,
    types: ['Rocks Pirates'],
    text: '[Rush: Character] [When Attacking]/[On Your Opponent\'s Attack] [Once Per Turn] You may trash 1 card with a type including "Rocks Pirates" from your hand: Give up to 1 of your opponent\'s Characters -3000 power during this turn.',
  },
  {
    id: 'OP18-022',
    name: 'Monkey.D.Luffy',
    category: 'leader',
    colors: ['green'],
    life: 5,
    power: 5000,
    types: ['Water Seven', 'Straw Hat Crew'],
    text: '[DON!! x3] [When Attacking] [Once Per Turn] You may set this Leader as active. If you do, this Leader will not become active in your next Refresh Phase.',
  },
];

let n = 0;
function def(s: GameState, id: string) {
  s.defs[id] ??= buildCardDef(extra.find((c) => c.id === id)!);
}
function setLeader(s: GameState, p: PlayerId, id: string) {
  def(s, id);
  s.cards[s.players[p].leader.uid].cardId = id;
}
function add(s: GameState, p: PlayerId, id: string, where: 'field' | 'hand'): string {
  def(s, id);
  const uid = `m${++n}`;
  s.cards[uid] = { uid, cardId: id, owner: p };
  if (where === 'hand') s.players[p].hand.push(uid);
  else s.players[p].characters.push({ uid, rested: false, don: 0, playedOnTurn: 0 });
  return uid;
}

/**
 * Turno 4, do jogador 1 (Luffy ST01), atacando o jogador 0 com o Líder (5000) e `don` DON!! ativos; sem
 * Personagens dos dois lados. O jogador 0 joga com o Líder do Xebec, `life` de Vida e duas cartas sem Counter na mão.
 */
function attackOnXebec(don: number, life = 1): GameState {
  const s = toTurn(started(1, [kid, luffy]), 4);
  setLeader(s, 0, 'OP17-039');
  for (const p of [0, 1] as const) {
    s.players[p].deck.push(...s.players[p].hand, ...s.players[p].characters.map((c) => c.uid));
    s.players[p].hand = [];
    s.players[p].characters = [];
  }
  s.players[1].donRested += s.players[1].donActive;
  s.players[1].donActive = don;
  s.players[1].leader.rested = false;
  s.players[0].life = s.players[0].life.slice(0, life);
  add(s, 0, 'OP17-040', 'hand');
  add(s, 0, 'OP17-040', 'hand');
  return s;
}

describe('D20: a mecânica do deck lida das cartas', () => {
  it('lê a defesa do Xebec: Newgate +3000, Linlin +1000 e Shiki −3000 só em Personagem, com o custo', () => {
    const s = attackOnXebec(0);
    const newgate = add(s, 0, 'OP17-040', 'field');
    const linlin = add(s, 0, 'OP17-049', 'field');
    const shiki = add(s, 0, 'OP17-048', 'field');
    const d = fieldDefenses(s, 0);
    expect(d.find((x) => x.uid === newgate)).toMatchObject({ power: 3000, minus: 0, discard: 1, restDon: 0 });
    expect(d.find((x) => x.uid === linlin)).toMatchObject({ power: 1000, minus: 0, discard: 1 });
    expect(d.find((x) => x.uid === shiki)).toMatchObject({ power: 0, minus: 3000, vsLeader: false, discard: 1, filter: { typeIncludes: 'Rocks Pirates' } });
  });

  it('o Newgate só defende um Líder Rocks Pirates', () => {
    const s = attackOnXebec(0);
    setLeader(s, 0, 'OP18-022');
    const newgate = add(s, 0, 'OP17-040', 'field');
    expect(fieldDefenses(s, 0).some((x) => x.uid === newgate)).toBe(false);
  });

  it('"Once Per Turn": a defesa usada neste turno fica de fora, e volta na conta do turno seguinte', () => {
    const s = attackOnXebec(0);
    const newgate = add(s, 0, 'OP17-040', 'field');
    s.usedThisTurn.push(usedKey(newgate, 1));
    expect(fieldDefenses(s, 0).some((x) => x.uid === newgate)).toBe(false);
    expect(fieldDefenses(s, 0, true).some((x) => x.uid === newgate)).toBe(true);
  });

  it('lê o ataque duplo do Líder do Luffy OP18 (3 DON!! anexados) e a compra do Líder do Xebec', () => {
    const s = attackOnXebec(0);
    setLeader(s, 1, 'OP18-022');
    expect(attacksAgain(s, s.players[1].leader.uid)).toBe(3);
    expect(attacksAgain(s, s.players[0].leader.uid)).toBeNull();
    expect(deckMechanics(s, 1).attacksAgain).toEqual([{ uid: s.players[1].leader.uid, don: 3 }]);
    expect(drawSources(s, 0)).toEqual([{ uid: s.players[0].leader.uid, timing: 'whenAttacking', count: 2, discard: 1, conditional: true }]);
  });
});

describe('D20: a projeção de defesa usa a mecânica', () => {
  it('o Newgate segura o ataque de 7000 no Líder de 5000 sem Counter na mão', () => {
    const s = attackOnXebec(2);
    expect(incomingHits(s, 0)).toBe(1);
    add(s, 0, 'OP17-040', 'field');
    expect(incomingHits(s, 0)).toBe(0);
  });

  it('o Newgate e a Linlin juntos seguram o ataque de 8000; sem cartas para descartar, não', () => {
    const s = attackOnXebec(3);
    add(s, 0, 'OP17-040', 'field');
    expect(incomingHits(s, 0)).toBe(1);
    add(s, 0, 'OP17-049', 'field');
    expect(incomingHits(s, 0)).toBe(0);
    s.players[0].deck.push(...s.players[0].hand.splice(0));
    expect(incomingHits(s, 0)).toBe(1);
  });

  it('o −3000 do Shiki não alcança o Líder atacante', () => {
    const s = attackOnXebec(2);
    add(s, 0, 'OP17-048', 'field');
    expect(incomingHits(s, 0)).toBe(1);
  });

  it('o Líder do Luffy OP18 com 3 DON!! para anexar ataca duas vezes; com 2, uma', () => {
    const three = attackOnXebec(3, 2);
    setLeader(three, 1, 'OP18-022');
    expect(incomingHits(three, 0)).toBe(2);
    const two = attackOnXebec(2, 2);
    setLeader(two, 1, 'OP18-022');
    expect(incomingHits(two, 0)).toBe(1);
  });
});
