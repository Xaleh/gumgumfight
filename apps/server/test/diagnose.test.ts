// O diagnóstico de partidas contra o Bot do Time (docs/plano-bot-competitivo.md, seção 5.1): uma partida curta
// entre os bots heurísticos, gravada como o replay que a mesa baixa, passa pelas lentes e vira o relatório.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { actingPlayer, type Action, applyAction, type CardData, chooseSimpleBotAction, createGame, type DeckList } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { botSeatOf, type DiagnoseOptions, diagnoseReplay, type MetaDeck } from '../src/diagnose/core';
import { defenseReplay, renderDefense, summarize } from '../src/diagnose/defense';
import { renderReport } from '../src/diagnose/report';
import { DATA_DIR } from '../src/paths';
import { cardsOf } from '../src/regua/core';
import type { ReplayFileInput } from '../src/team/trace';

const load = <T>(file: string) => JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8')) as T;
const all = ['st01', 'st02'].flatMap((set) => load<{ cards: CardData[] }>(`cards/${set}.json`).cards);
const lists: [DeckList, DeckList] = [load<DeckList>('decks/st01-luffy.json'), load<DeckList>('decks/st02-kid.json')];
const { cards } = cardsOf(all, lists);
const meta: MetaDeck[] = [
  { id: 'st01-luffy', list: lists[0], profile: null },
  { id: 'st02-kid', list: lists[1], profile: null },
];

/** As jogadas dos bots heurísticos até o começo do turno `upTo` (o replay fica sem o fim da partida). */
function replay(seed: number, upTo: number): ReplayFileInput {
  let s = createGame({ seed, firstPlayer: 0, cards, players: [{ name: 'Jogador', deck: lists[0] }, { name: 'Bot', deck: lists[1] }] });
  const actions: Action[] = [];
  while (s.phase !== 'gameover' && s.turn < upTo) {
    const a = chooseSimpleBotAction(s, actingPlayer(s)!);
    actions.push(a);
    s = applyAction(s, a);
  }
  return { seed, firstPlayer: 0, decks: lists, names: ['Jogador', 'Bot'], actions } as ReplayFileInput;
}

const opts: DiagnoseOptions = { lines: 2, worlds: 2, rollouts: 1, rolloutLevel: 'normal', rolloutSims: 100, botSims: 200, gap: 0.35, seed: 1 };

describe('diagnóstico de replays contra o bot', () => {
  it('o lado do bot é o informado, senão o chamado "Bot", senão o 1', () => {
    const file = { names: ['Bot do Time', 'Ana'] } as ReplayFileInput;
    expect(botSeatOf(file)).toBe(0);
    expect(botSeatOf(file, 1)).toBe(1);
    expect(botSeatOf({ names: ['Ana', 'Rui'] } as ReplayFileInput)).toBe(1);
    expect(botSeatOf({ names: ['Botelho', 'Rui'] } as ReplayFileInput)).toBe(1);
  });

  it('cada turno do bot traz a jogada feita, as linhas da busca e as quatro lentes', () => {
    const report = diagnoseReplay('curta.json', replay(7, 6), cards, meta, opts);
    expect(report.error).toBeUndefined();
    expect(report.botSeat).toBe(1);
    expect(report.guessSource).toBe('meta:st01-luffy');
    // O Jogador começa: os turnos do bot são os pares, até o 4 (o replay para no começo do 6).
    expect(report.bot.map((t) => t.turn)).toEqual([2, 4]);
    for (const t of report.bot) {
      expect(t.lines.filter((l) => l.played)).toHaveLength(1);
      expect(t.lines.some((l) => l.rank === 0)).toBe(true);
      // Linhas iguais viram uma só, e as escolhas aparecem com o nome das cartas reais.
      const texts = t.lines.map((l) => l.text);
      expect(new Set(texts).size).toBe(texts.length);
      expect(texts.join(' ')).not.toContain('?');
      for (const l of t.lines) {
        expect(l.twoTurns).not.toBeNull();
        expect(l.twoTurnsLost).toBeGreaterThanOrEqual(0);
        expect([0, 0.5, 1]).toContain(l.win);
      }
      expect(t.start).not.toBeNull();
      const n = t.lines.length;
      for (const pick of Object.values(t.picks)) expect(pick === null || (pick >= 0 && pick < n)).toBe(true);
      if (t.verdict === 'igual') expect(t.gap < opts.gap || t.picks.rollouts === t.lines.findIndex((l) => l.played)).toBe(true);
      else expect(t.gap).toBeGreaterThanOrEqual(opts.gap);
    }
    // O mesmo replay com a mesma semente dá o mesmo diagnóstico.
    expect(diagnoseReplay('curta.json', replay(7, 6), cards, meta, opts)).toEqual(report);

    const md = renderReport([report], cards, opts, '17/12/2026');
    expect(md).toContain('# Diagnóstico do Bot do Time');
    expect(md).toContain('## Partida 1: curta.json');
    expect(md).toContain('### Turno 2:');
    expect(md).toContain('▶ jogada');
  }, 180_000);

  it('um replay que não refaz com as cartas vira um aviso, não um erro', () => {
    const file = replay(7, 3);
    const broken = { ...file, actions: [...file.actions, { type: 'attack', player: 0, attacker: 'nada', target: 'nada' } as Action] };
    const report = diagnoseReplay('quebrado.json', broken, cards, meta, opts);
    expect(report.error).toMatch(/não refaz/);
    expect(renderReport([report], cards, opts, '17/12/2026')).toContain('não deu para diagnosticar');
  });

  it('modo de defesa: cada pergunta ao bot no turno do oponente, com o que o bot de hoje faria', () => {
    const file = replay(7, 12);
    const report = defenseReplay('curta.json', file, cards, meta, { sims: 200, seed: 1 });
    expect(report.error).toBeUndefined();
    expect(report.decisions.length).toBeGreaterThan(0);
    for (const d of report.decisions) {
      // Só perguntas no turno do Jogador (os ímpares), ao bot.
      expect(d.turn % 2).toBe(1);
      expect(d.played).not.toBe('');
      expect(d.changed).toBe(d.played !== d.now);
      if (d.kind === 'counter') expect(d.battle).not.toBeNull();
    }
    expect(report.decisions.some((d) => d.kind === 'counter' && d.first)).toBe(true);
    // Determinístico, e o resumo conta o que o relatório lista.
    expect(defenseReplay('curta.json', file, cards, meta, { sims: 200, seed: 1 })).toEqual(report);
    const sum = summarize([report]);
    expect(sum.decisions).toBe(report.decisions.length);
    expect(sum.nowDefended).toBeLessThanOrEqual(sum.coverable);
    const md = renderDefense([report], '# Defesa');
    expect(md).toContain('## Resumo');
    expect(md).toContain(`Decisões de defesa: ${sum.decisions}`);
  }, 180_000);
});
