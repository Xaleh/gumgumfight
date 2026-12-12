// O teto de simulações da busca do turno (`maxSims`): com ele o relógio não vale, e a mesma posição dá a mesma jogada
// em qualquer máquina. É o que a régua do bot usa para uma série repetir (docs/plano-bot-competitivo.md, seção 4.1).

import { describe, expect, it } from 'vitest';
import { planAction, plannerOptions, resetPlanner } from '../src/bot/planner';
import type { Action, GameState } from '../src/types';
import { identityAliases, viewFor } from '../src/view';
import { kid, luffy, started, toTurn } from './helpers';

/** Sorteio com semente: o desempate do bot repete de uma rodada para a outra. */
function seeded(seed: number): () => number {
  let r = seed >>> 0;
  return () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

function position(): GameState {
  return toTurn(started(3, [luffy, kid]), 7);
}

interface Run {
  action: Action;
  searches: Array<{ sims: number; cut: boolean }>;
}

function decide(s: GameState, over: Parameters<typeof plannerOptions>[1]): Run {
  resetPlanner();
  const searches: Run['searches'] = [];
  const opts = plannerOptions('team', { random: seeded(11), onSearch: (sims, cut) => searches.push({ sims, cut }), ...over });
  const action = planAction(viewFor(s, 0, identityAliases(s)), 0, opts);
  return { action, searches };
}

describe('teto de simulações da busca (maxSims)', () => {
  it('com o teto, a busca não olha o relógio', () => {
    const now = () => {
      throw new Error('a busca consultou o relógio');
    };
    expect(() => decide(position(), { maxSims: 200, now })).not.toThrow();
  });

  it('a mesma posição e o mesmo sorteio dão a mesma jogada, com o relógio que for', () => {
    let t = 0;
    const a = decide(position(), { maxSims: 200, now: () => (t += 1000) });
    const b = decide(position(), { maxSims: 200, now: () => 0 });
    expect(b.action).toEqual(a.action);
    expect(b.searches).toEqual(a.searches);
  });

  it('o teto corta a busca, e a raiz é sempre expandida', () => {
    const free = decide(position(), { maxSims: 1e9 });
    expect(free.searches).toHaveLength(1);
    expect(free.searches[0].cut).toBe(false);
    expect(free.searches[0].sims).toBeGreaterThan(20);

    const tight = decide(position(), { maxSims: 1 });
    expect(tight.searches[0].cut).toBe(true);
    expect(tight.searches[0].sims).toBeLessThan(free.searches[0].sims);
    // Mesmo com o teto no mínimo, o bot olha uma jogada à frente: a raiz inteira é simulada.
    expect(tight.searches[0].sims).toBeGreaterThan(1);
  });

  it('sem o teto, vale o relógio', () => {
    let t = 0;
    const slowClock = decide(position(), { timeBudgetMs: 5, now: () => (t += 10) });
    expect(slowClock.searches[0].cut).toBe(true);
    const fastClock = decide(position(), { timeBudgetMs: 60_000, now: () => 0 });
    expect(fastClock.searches[0].cut).toBe(false);
  });
});
