// Os números que os dados do sorteio mostram: enfeite (o vencedor já saiu do motor), mas com a cara de dois
// dados de verdade rolados até não empatar, e iguais nas telas dos dois jogadores.
import { describe, expect, it } from 'vitest';
import { diceValues } from '../src/game/diceValues';

/** Apelidos de carta parecidos com os das partidas online ("k" + 10 caracteres), sempre os mesmos a cada execução. */
function samples(n: number) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let r = 12345;
  const next = () => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) >>> 16;
  const alias = () => `k${Array.from({ length: 10 }, () => chars[next() % chars.length]).join('')}`;
  return Array.from({ length: n }, (_, i) => ({ seed: 0, leaders: [alias(), alias()] as [string, string], winner: (i % 2) as 0 | 1 }));
}

describe('números dos dados do sorteio', () => {
  it('o vencedor tira o número maior, de 1 a 6, sem empate', () => {
    for (const s of samples(2000)) {
      const v = diceValues(s.seed, s.leaders, s.winner);
      const loser = s.winner === 0 ? 1 : 0;
      expect(v[s.winner]).toBeGreaterThan(v[loser]);
      expect(v[loser]).toBeGreaterThanOrEqual(1);
      expect(v[s.winner]).toBeLessThanOrEqual(6);
    }
  });

  it('a mesma partida dá os mesmos números (as duas telas mostram o mesmo)', () => {
    for (const s of samples(200)) expect(diceValues(s.seed, s.leaders, s.winner)).toEqual(diceValues(s.seed, s.leaders, s.winner));
  });

  it('os 15 resultados de dois dados de verdade saem com a mesma frequência', () => {
    const n = 30000;
    const count = new Map<string, number>();
    let loserOne = 0;
    for (const s of samples(n)) {
      const v = diceValues(s.seed, s.leaders, s.winner);
      const hi = v[s.winner];
      const lo = v[s.winner === 0 ? 1 : 0];
      count.set(`${hi}x${lo}`, (count.get(`${hi}x${lo}`) ?? 0) + 1);
      if (lo === 1) loserOne++;
    }
    expect(count.size).toBe(15);
    // Cada par: 1 em 15 (2000 em 30 mil), com folga de 10%.
    for (const c of count.values()) expect(Math.abs(c - n / 15)).toBeLessThan(n / 150);
    // Quem perde tira 1 em um terço das vezes, como em dados de verdade (e não em quase metade).
    expect(loserOne / n).toBeGreaterThan(0.31);
    expect(loserOne / n).toBeLessThan(0.355);
  });

  it('partidas no navegador (seed diferente de zero) também variam com a seed', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) seen.add(diceValues(seed, ['c1', 'c52'], 0).join('x'));
    expect(seen.size).toBe(15);
  });
});
