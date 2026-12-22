// D21: o relógio (`bot/clock.ts`), em quantos turnos cada lado fecha a partida, e o termo dele na avaliação.

import { describe, expect, it } from 'vitest';
import { clock, DEFAULT_CLOCK, turnsToKill } from '../src/bot/clock';
import { clockValue, DEFAULT_WEIGHTS } from '../src/bot/evaluate';
import { buildCardDef } from '../src/cards';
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
  {
    id: 'TS-C2',
    name: 'Counter de teste',
    category: 'character',
    colors: ['blue'],
    cost: 2,
    power: 3000,
    counter: 2000,
    types: ['Rocks Pirates'],
    text: '',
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
 * Turno 4, do jogador 1 (Luffy ST01, `don` DON!! ativos); sem Personagens nem mão dos dois lados. O jogador 0 joga com
 * o Líder do Xebec e `life` de Vida.
 */
function board(don: number, life = 5): GameState {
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
  return s;
}

const H = DEFAULT_CLOCK.horizon;

describe('D21: o relógio', () => {
  it('ninguém ataca no primeiro turno de cada um, e a partida acabada fecha o relógio', () => {
    const s = started(1, [kid, luffy]);
    expect(s.turn).toBe(1);
    // Com um turno de horizonte, o próximo turno de quem joga em segundo é o 2: ele não ataca.
    const second = (1 - s.activePlayer) as PlayerId;
    expect(clock(s, second, { ...DEFAULT_CLOCK, horizon: 1 }).kill).toBe(2);
    const over = { ...board(0), phase: 'gameover' as const, winner: 1 as PlayerId };
    expect(turnsToKill(over, 1, 0)).toBe(0);
    expect(turnsToKill(over, 0, 1)).toBe(H + 1);
  });

  it('menos Vida encurta o relógio de quem defende, e o Counter na mão o alonga', () => {
    const die = (life: number, counters: number) => {
      const s = board(2, life);
      for (let i = 0; i < counters; i++) add(s, 0, 'TS-C2', 'hand');
      return turnsToKill(s, 1, 0);
    };
    expect(die(1, 0)).toBeLessThan(die(3, 0));
    expect(die(3, 0)).toBeLessThan(H + 1);
    expect(die(1, 3)).toBeGreaterThan(die(1, 0));
  });

  it('a mecânica do deck entra na conta: o Newgate alonga a defesa do Xebec, o Líder do Luffy OP18 encurta', () => {
    const plain = board(2, 1);
    const withNewgate = board(2, 1);
    add(withNewgate, 0, 'OP17-040', 'field');
    for (let i = 0; i < 3; i++) {
      add(withNewgate, 0, 'TS-C2', 'hand');
      add(plain, 0, 'TS-C2', 'hand');
    }
    expect(turnsToKill(withNewgate, 1, 0)).toBeGreaterThan(turnsToKill(plain, 1, 0));
    const luffyOp18 = board(2, 1);
    for (let i = 0; i < 3; i++) add(luffyOp18, 0, 'TS-C2', 'hand');
    setLeader(luffyOp18, 1, 'OP18-022');
    expect(turnsToKill(luffyOp18, 1, 0)).toBeLessThan(turnsToKill(plain, 1, 0));
  });

  it('na avaliação, o relógio mais curto do bot pesa contra ele (e nada com os pesos zerados)', () => {
    const w = { ...DEFAULT_WEIGHTS, clockDie: 1000 };
    const near = board(2, 1);
    const far = board(2, 4);
    expect(clockValue(near, 0, { ...DEFAULT_WEIGHTS, clockKill: 0, clockDie: 0 })).toBe(0);
    expect(clockValue(near, 0, w)).toBeLessThan(clockValue(far, 0, w));
  });
});
