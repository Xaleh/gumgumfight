// A régua do bot (docs/plano-bot-competitivo.md, seção 4.1): a estatística, a ordem dos quartetos, a série com
// parada antecipada e um quarteto de verdade.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CardData, DeckList } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { DATA_DIR } from '../src/paths';
import { cardsOf, parseVersion, playQuartet, type QuartetResult, quartetSpec, type ReguaContext, reguaDeck, seeded, versionOfLevel } from '../src/regua/core';
import { registryRow, runSeries, seriesLine, tally } from '../src/regua/run';
import { byInterval, llr, sequential, summarize } from '../src/regua/stats';

const repeat = (pattern: number[], times: number) => Array.from({ length: times }, () => pattern).flat();

describe('estatística da régua', () => {
  it('a média e o intervalo de 95% saem das notas dos quartetos', () => {
    const s = summarize(repeat([0.25, 0.75], 50));
    expect(s.n).toBe(100);
    expect(s.mean).toBeCloseTo(0.5, 10);
    // Desvio de 0,2513 entre quartetos; erro padrão 0,0251; intervalo de ±4,9 pontos.
    expect(s.se).toBeCloseTo(0.02513, 4);
    expect(s.low).toBeCloseTo(0.4507, 3);
    expect(s.high).toBeCloseTo(0.5493, 3);
  });

  it('com menos de dois quartetos não há intervalo', () => {
    expect(summarize([])).toMatchObject({ n: 0, low: 0, high: 1 });
    expect(summarize([0.75])).toMatchObject({ n: 1, mean: 0.75, low: 0, high: 1 });
  });

  it('a razão de verossimilhança sobe com A acima de 52,5% e desce abaixo', () => {
    expect(llr(repeat([0.5, 0.75], 40))).toBeGreaterThan(0);
    expect(llr(repeat([0.5, 0.5, 0.25, 0.75], 20))).toBeLessThan(0);
    expect(llr(repeat([0.5, 0.55], 40))).toBeCloseTo(0, 6);
  });

  it('o teste sequencial só decide depois do mínimo de quartetos', () => {
    const strong = repeat([1, 0.75], 30);
    expect(sequential(strong.slice(0, 19), 20)).toBeNull();
    expect(sequential(strong.slice(0, 20), 20)).toBe('A');
  });

  it('aponta A, aponta B, e diz que nenhuma é 5 pontos melhor', () => {
    expect(sequential(repeat([0.75, 0.5, 0.75, 0.5], 30), 20)).toBe('A');
    expect(sequential(repeat([0.25, 0.5, 0.25, 0.5], 30), 20)).toBe('B');
    // A mesma versão dos dois lados: todo quarteto dá 0,5 (variância zero).
    expect(sequential(repeat([0.5], 40), 20)).toBe('igual');
    expect(sequential(repeat([0.25, 0.75, 0.5, 0.5], 60), 20)).toBe('igual');
  });

  it('com pouca informação, continua', () => {
    expect(sequential(repeat([0.25, 0.75, 0.5, 0.75], 6), 20)).toBeNull();
  });

  it('no teto, o veredito sai do intervalo', () => {
    expect(byInterval(repeat([0.75, 0.5], 40))).toBe('A');
    expect(byInterval(repeat([0.25, 0.5], 40))).toBe('B');
    expect(byInterval(repeat([0.5, 0.5, 0.25, 0.75], 100))).toBe('igual');
    // Poucos quartetos e muita variação: o intervalo passa de 55%.
    expect(byInterval(repeat([0, 1, 0.5, 0.75], 5))).toBe('inconclusivo');
  });
});

describe('ordem dos quartetos', () => {
  it('cada rodada passa por todos os pares de decks uma vez, e a rodada seguinte troca os lugares', () => {
    const decks = 5;
    const pairs = (decks * (decks - 1)) / 2;
    const key = (d: [number, number]) => `${Math.min(...d)}-${Math.max(...d)}`;
    const round0 = Array.from({ length: pairs }, (_, q) => quartetSpec(q, decks, 100));
    const round1 = Array.from({ length: pairs }, (_, q) => quartetSpec(pairs + q, decks, 100));
    expect(new Set(round0.map((s) => key(s.decks))).size).toBe(pairs);
    for (let i = 0; i < pairs; i++) expect(round1[i].decks).toEqual([round0[i].decks[1], round0[i].decks[0]]);
  });

  it('a semente da série fixa a ordem, e cada quarteto tem a sua semente', () => {
    const a = Array.from({ length: 30 }, (_, q) => quartetSpec(q, 6, 100));
    const b = Array.from({ length: 30 }, (_, q) => quartetSpec(q, 6, 100));
    const c = Array.from({ length: 30 }, (_, q) => quartetSpec(q, 6, 101));
    expect(b).toEqual(a);
    expect(c.map((s) => s.decks)).not.toEqual(a.map((s) => s.decks));
    expect(new Set(a.map((s) => s.seed)).size).toBe(30);
  });
});

describe('versão do bot', () => {
  it('o nível sozinho vale a versão como o servidor a joga', () => {
    expect(versionOfLevel('team')).toMatchObject({ level: 'team', profile: true, handGuess: true });
    expect(versionOfLevel('hard')).toMatchObject({ level: 'hard', profile: false, handGuess: true });
    expect(versionOfLevel('easy')).toMatchObject({ level: 'easy', profile: false, handGuess: false });
  });

  it('o json troca só o que traz', () => {
    const v = parseVersion({ level: 'team', profile: false, maxSims: 300, weights: { lifeExtra: 5000 }, planner: { beamWidth: 12 } }, 'teste');
    expect(v).toEqual({ name: 'teste', level: 'team', profile: false, handGuess: true, maxSims: 300, weights: { lifeExtra: 5000 }, planner: { beamWidth: 12 } });
  });

  it('recusa o que não entende', () => {
    expect(parseVersion({ level: 'deus' }, 'x')).toMatch(/level/);
    expect(parseVersion({ level: 'team', maxSims: 0 }, 'x')).toMatch(/maxSims/);
    expect(parseVersion({ level: 'team', weights: { naoExiste: 1 } }, 'x')).toMatch(/naoExiste/);
    expect(parseVersion({ level: 'team', weights: { life: [1, 2] } }, 'x')).toMatch(/life/);
    expect(parseVersion({ level: 'team', planner: { timeBudgetMs: 50 } }, 'x')).toMatch(/timeBudgetMs/);
    expect(parseVersion({ level: 'team', relogio: 1 }, 'x')).toMatch(/relogio/);
    expect(parseVersion({ level: 'team', salt: -1 }, 'x')).toMatch(/salt/);
    expect(parseVersion({ level: 'team', lookahead: { lines: 0, worlds: 6 } }, 'x')).toMatch(/lookahead/);
    expect(parseVersion({ level: 'team', lookahead: { lines: 6, worlds: 6, depth: 2 } }, 'x')).toMatch(/depth/);
    expect(parseVersion({ level: 'team', handGuess: false, lookahead: { lines: 6, worlds: 6 } }, 'x')).toMatch(/handGuess/);
  });

  it('a busca de dois turnos entra com o deck provável do oponente', () => {
    expect(parseVersion({ level: 'team', lookahead: { lines: 6, worlds: 4 } }, 'x')).toMatchObject({ lookahead: { lines: 6, worlds: 4 }, handGuess: true });
  });
});

/** Um quarteto de mentira com a nota dada (as quatro partidas batem com a nota). */
function fake(q: number, score: number): QuartetResult {
  const wins = Math.round(score * 4);
  const games = ([0, 1] as const).flatMap((aSeat) => ([0, 1] as const).map((first) => ({ aSeat, first, winner: null as 'A' | 'B' | null, turns: 10 })));
  games.forEach((g, i) => (g.winner = i < wins ? 'A' : 'B'));
  return { q, seed: 100 + q, decks: ['x', 'y'], score: wins / 4, games, a: { searches: 10, cut: 1, lookahead: 4, switched: 1 }, b: { searches: 10, cut: 2, lookahead: 0, switched: 0 } };
}

/** Uma série de mentira: a nota de cada quarteto sai do número dele; os quartetos terminam fora de ordem. */
function fakeSeries(scoreOf: (q: number) => number, jobs: number, over: Partial<Parameters<typeof runSeries>[0]> = {}) {
  const played: number[] = [];
  const delay = seeded(7);
  const result = runSeries({
    maxQuartets: 200,
    minQuartets: 20,
    earlyStop: true,
    jobs,
    play: (q) => {
      played.push(q);
      return new Promise((ok) => setTimeout(() => ok(fake(q, scoreOf(q))), Math.floor(delay() * 5)));
    },
    ...over,
  });
  return result.then((r) => ({ r, played }));
}

describe('série da régua', () => {
  const better = (q: number) => [0.75, 0.5, 0.75, 0.5, 1, 0.5][q % 6];
  const same = (q: number) => [0.5, 0.25, 0.75, 0.5][q % 4];

  it('para quando o teste decide, e o placar não depende do número de processos', async () => {
    const one = await fakeSeries(better, 1);
    const four = await fakeSeries(better, 4);
    expect(one.r.verdict).toBe('A');
    expect(one.r.stopped).toBe('teste');
    expect(one.r.quartets.length).toBeLessThan(200);
    expect(four.r.quartets.map((x) => x.q)).toEqual(one.r.quartets.map((x) => x.q));
    expect(four.r.summary).toEqual(one.r.summary);
    expect(four.r.verdict).toBe(one.r.verdict);
  });

  it('versões iguais: nenhuma é 5 pontos melhor', async () => {
    const { r } = await fakeSeries(same, 3);
    expect(r.verdict).toBe('igual');
    expect(r.summary.mean).toBeCloseTo(0.5, 2);
  });

  it('sem parada antecipada, vai até o teto e não joga além dele', async () => {
    const { r, played } = await fakeSeries(better, 4, { maxQuartets: 30, earlyStop: false });
    expect(r.stopped).toBe('teto');
    expect(r.quartets).toHaveLength(30);
    expect(played.sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect(r.verdict).toBe('A');
  });

  it('um quarteto que falha derruba a série', async () => {
    const boom = runSeries({ maxQuartets: 10, minQuartets: 2, earlyStop: true, jobs: 2, play: (q) => (q === 3 ? Promise.reject(new Error('quebrou')) : Promise.resolve(fake(q, 0.5))) });
    await expect(boom).rejects.toThrow('quebrou');
  });

  it('a linha do resultado e a do registro', () => {
    const r = tally([fake(0, 0.75), fake(1, 0.5), fake(2, 0.75), fake(3, 0.5)], 'A', 'teste');
    expect(r.games).toBe(16);
    expect(r.first.games).toBe(8);
    expect(r.a).toEqual({ searches: 40, cut: 4, lookahead: 16, switched: 4 });
    // Em cada partida A joga com um deck e B com o outro: 8 partidas de cada versão com cada deck. A fez 10 pontos
    // em 16 (8 com o deck x, do lugar 0, e 2 com o y), e B os outros 6 (todos com o x).
    expect(r.byDeck).toEqual([
      { deck: 'x', games: 8, a: 8, b: 6 },
      { deck: 'y', games: 8, a: 2, b: 0 },
    ]);
    const labels = { a: 'nova', b: 'team', decks: 14, seed: 100 };
    const line = seriesLine(r, labels);
    expect(line).toContain('RÉGUA A (nova) x B (team): A fez 62,5% dos pontos');
    expect(line).toContain('em 16 partidas, 4 quartetos, 14 decks');
    expect(line).toContain('veredito: A é melhor (teste sequencial)');
    expect(line).toContain('buscas cortadas pelo teto: A 10%, B 20%');
    // Só A usou a busca de dois turnos: B fica de fora da conta.
    expect(line).toContain('dois turnos: A trocou a linha em 25% de 16');
    expect(line).not.toContain('B trocou');
    expect(registryRow(r, labels, '2026-12-12')).toMatch(/^\| 2026-12-12 \| nova \| team \| 14 \| 16 \| 62,5% \| .* \| A é melhor \(teste sequencial\) \| 100 \|$/);
  });
});

describe('um quarteto de verdade', () => {
  const load = <T>(file: string) => JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8')) as T;
  const all = ['st01', 'st02'].flatMap((set) => load<{ cards: CardData[] }>(`cards/${set}.json`).cards);
  const lists = [load<DeckList>('decks/st01-luffy.json'), load<DeckList>('decks/st02-kid.json')];
  const { cards, missing } = cardsOf(all, lists);
  const decks = [reguaDeck('st01-luffy', lists[0], null, cards), reguaDeck('st02-kid', lists[1], null, cards)];
  const ctx = (a: ReguaContext['a'], b: ReguaContext['b']): ReguaContext => ({ cards, decks, a, b, seed: 100 });

  it('as listas têm todas as cartas, e cada deck vira o deck provável do Líder dele', () => {
    expect(missing).toEqual([]);
    expect(decks[0].guess?.leader).toBe(lists[0].leader);
    expect(decks[0].guess?.source).toBe('meta:st01-luffy');
    // Com as definições das cartas: a busca de dois turnos sorteia mundos com elas.
    expect(Object.keys(decks[0].guess?.defs ?? {}).length).toBe(decks[0].guess?.cards.length);
  });

  const v = versionOfLevel('normal');
  let plain: QuartetResult | null = null;
  /** O quarteto 0 com a mesma versão dos dois lados (jogado uma vez só). */
  const samePlain = () => (plain ??= playQuartet(ctx(v, v), 0));

  it('a mesma versão dos dois lados dá 2 a 2 em todo quarteto, e o quarteto repete', () => {
    const first = samePlain();
    expect(first.games).toHaveLength(4);
    expect(first.games.map((g) => [g.aSeat, g.first])).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
    // Com as versões iguais, a partida em que A está no lugar 0 é a mesma em que B está no lugar 0: quem ganha
    // é o lugar, e A e B ficam com duas partidas cada.
    expect(first.score).toBe(0.5);
    expect(first.games.every((g) => g.winner !== null)).toBe(true);
    expect(first.a.searches).toBeGreaterThan(0);
    expect(playQuartet(ctx(v, v), 0)).toEqual(first);
  }, 120_000);

  it('com `salt`, a mesma versão joga partidas diferentes (o teste do ruído da régua)', () => {
    const salted = playQuartet(ctx(v, { ...v, salt: 1 }), 0);
    // O lugar 0 com a versão sem sal joga igual nas duas séries só até o oponente jogar diferente: os turnos mudam.
    expect(salted.games.map((g) => g.turns)).not.toEqual(samePlain().games.map((g) => g.turns));
  }, 120_000);
});
