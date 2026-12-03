import { describe, expect, it } from 'vitest';
import { buildChallenge, type ChallengeSpec, runChallenge } from '../src/challenge';
import { analyzeChallenge, analyzeChallengeAsync, measuredLevel } from '../src/challenge-solver';
import type { GameConfig } from '../src/types';
import { cards, crocodile, luffy } from './helpers';

const config: GameConfig = {
  seed: 1,
  cards,
  players: [
    { name: 'Você', deck: luffy },
    { name: 'Oponente', deck: crocodile },
  ],
};

/** Letal: o Blocker do oponente tem que ser gasto com o ataque mais fraco. */
const bait: ChallengeSpec = {
  id: 'solver-bait',
  goal: 'lethal',
  decks: ['st01-luffy', 'st03-crocodile'],
  seed: 11,
  revealHand: true,
  scenario: {
    turn: 7,
    active: 0,
    sides: [
      { characters: ['ST01-013', 'ST01-003'], donActive: 2, life: 3 },
      { characters: ['ST03-008'], life: ['ST03-009'], donRested: 6 },
    ],
  },
};

/** Sobreviva: três ataques, um Blocker e 3000 de Counter na mão. */
const wall: ChallengeSpec = {
  id: 'solver-wall',
  goal: 'survive',
  decks: ['st01-luffy', 'st03-crocodile'],
  seed: 12,
  scenario: {
    turn: 8,
    active: 1,
    sides: [
      { hand: ['ST01-011', 'ST01-008', 'ST01-004'], characters: ['ST01-006'], life: 0, donRested: 6 },
      { characters: ['ST03-012', 'ST03-002'], leader: { don: 1 }, life: 3, donRested: 5 },
    ],
  },
  attacks: [
    { attacker: 'ST03-012', target: 'leader' },
    { attacker: 'leader', target: 'leader' },
    { attacker: 'ST03-002', target: 'leader' },
  ],
};

describe('analisador de desafios', () => {
  it('acha a linha mais curta, e ela resolve de verdade', () => {
    const start = buildChallenge(config, bait);
    const a = analyzeChallenge(start, bait);
    expect(a).toMatchObject({ complete: true, solvable: true, steps: 4 });
    expect(a.winningLines).toBeGreaterThan(0);
    expect(a.lines).toBeGreaterThan(a.winningLines);
    const run = runChallenge(start, bait, a.solution);
    expect(run.error).toBeUndefined();
    expect(run.status).toBe('solved');
  });

  it('mede o acaso, as armadilhas e as primeiras jogadas que mantêm a solução', () => {
    const a = analyzeChallenge(buildChallenge(config, bait), bait);
    // Jogando ao acaso (sem passar a vez à toa) resolve às vezes, não sempre.
    expect(a.luck).toBeGreaterThan(0.02);
    expect(a.luck).toBeLessThan(0.5);
    expect(a.traps).toBeGreaterThanOrEqual(1);
    // Atacar de cara com o Líder ou com o Zoro gasta o Blocker no golpe errado: nem toda primeira jogada serve.
    expect(a.goodFirstMoves).toBeGreaterThan(0);
    expect(a.goodFirstMoves).toBeLessThan(a.firstMoves);
  });

  it('conta as soluções de fato diferentes: a ordem e os DON!! não contam', () => {
    // No "sobreviva", bloquear o Pacifista ou o Weevil (os dois de 6000 e 5000+1) dá duas defesas diferentes.
    const a = analyzeChallenge(buildChallenge(config, wall), wall);
    expect(a).toMatchObject({ complete: true, solvable: true, plans: 2 });
    expect(a.winningLines).toBe(2);
    expect(runChallenge(buildChallenge(config, wall), wall, a.solution).status).toBe('solved');
  });

  it('desafio sem solução: a busca termina e diz', () => {
    const spec: ChallengeSpec = { ...bait, id: 'solver-none', scenario: { ...bait.scenario, sides: [{ characters: ['ST01-013', 'ST01-003'], life: 3 }, bait.scenario.sides[1]] } };
    const a = analyzeChallenge(buildChallenge(config, spec), spec);
    expect(a).toMatchObject({ complete: true, solvable: false, steps: 0, winningLines: 0, plans: 0, level: null });
    expect(a.solution).toEqual([]);
  });

  it('passou do limite de mesas, a medida sai incompleta e sem nível', () => {
    const a = analyzeChallenge(buildChallenge(config, bait), bait, { maxStates: 20 });
    expect(a.complete).toBe(false);
    expect(a.states).toBeLessThanOrEqual(20);
    expect(a.level).toBeNull();
  });

  it('a medida em fatias dá o mesmo resultado e respeita o tempo máximo', async () => {
    const start = buildChallenge(config, bait);
    const { solution: _a, ...sync } = analyzeChallenge(start, bait);
    const { solution: _b, ...sliced } = await analyzeChallengeAsync(start, bait, { sliceMs: 1 });
    expect(sliced).toEqual(sync);
    const late = await analyzeChallengeAsync(start, bait, { maxMs: -1 });
    expect(late.complete).toBe(false);
  });

  it('a régua do nível: decisões, armadilhas e acaso', () => {
    const base = { solvable: true, complete: true };
    expect(measuredLevel({ ...base, steps: 4, traps: 2, luck: 0.1 })).toBe(1);
    expect(measuredLevel({ ...base, steps: 7, traps: 4, luck: 0.005 })).toBe(2);
    // Comprido mas frouxo continua fácil; apertado mas curto também.
    expect(measuredLevel({ ...base, steps: 12, traps: 6, luck: 0.2 })).toBe(1);
    expect(measuredLevel({ ...base, steps: 5, traps: 5, luck: 0.0001 })).toBe(1);
    expect(measuredLevel({ ...base, steps: 10, traps: 7, luck: 0.0005 })).toBe(3);
    // Comprido e raro, mas com poucas armadilhas no caminho: médio.
    expect(measuredLevel({ ...base, steps: 10, traps: 4, luck: 0.0005 })).toBe(2);
    expect(measuredLevel({ ...base, steps: 10, traps: 7, luck: 0.005 })).toBe(2);
    expect(measuredLevel({ ...base, solvable: false, steps: 0, traps: 0, luck: 0 })).toBeNull();
    expect(measuredLevel({ ...base, complete: false, steps: 10, traps: 7, luck: 0.0005 })).toBeNull();
  });
});
