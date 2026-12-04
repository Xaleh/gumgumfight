// Seção "Sala do Tempo": o markdown dos guias (blocos e capítulos), os números da lista de um deck e as regras do treino.

import type { CardData } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { parseBlocks, splitGuide } from '../src/components/Markdown';
import { firstLine, trainMode } from '../src/components/TimeRoom';
import { expressSteps, sharePercents } from '../src/components/TimeRoomExpress';
import { guideNumbers, sectionIcon } from '../src/components/TimeRoomGuide';

describe('markdown dos guias', () => {
  it('separa títulos, parágrafos, listas com um nível de recuo, citações, tabelas e linhas', () => {
    const blocks = parseBlocks(
      ['# Guia', '', 'Primeira linha', 'segue no mesmo parágrafo.', '', '- um', '  - filho', '- dois', '  continua', '', '1. passo', '2. outro', '', '> nota', '> segue', '', '---', '', '| Carta | Qtd |', '| --- | --- |', '| Luffy | 4 |', '| Zoro |'].join(
        '\n',
      ),
    );
    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: 'Guia' },
      { kind: 'paragraph', text: 'Primeira linha segue no mesmo parágrafo.' },
      {
        kind: 'list',
        ordered: false,
        items: [
          { text: 'um', children: [{ text: 'filho', children: [] }] },
          { text: 'dois continua', children: [] },
        ],
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          { text: 'passo', children: [] },
          { text: 'outro', children: [] },
        ],
      },
      { kind: 'quote', text: 'nota segue' },
      { kind: 'rule' },
      { kind: 'table', head: ['Carta', 'Qtd'], rows: [['Luffy', '4'], ['Zoro']] },
    ]);
  });

  it('o que parece HTML fica como texto, e uma barra sem a linha de traços não vira tabela', () => {
    expect(parseBlocks('<script>alert(1)</script>')).toEqual([{ kind: 'paragraph', text: '<script>alert(1)</script>' }]);
    expect(parseBlocks('a | b')).toEqual([{ kind: 'paragraph', text: 'a | b' }]);
  });

  it('divide o guia em capítulos pelos títulos de segundo nível', () => {
    const g = splitGuide(['# Law Vermelho', '', 'Abertura do guia.', '', '## Plano de jogo', 'Bater cedo.', '', '### Detalhe', 'fica no capítulo', '', '## Mulligan', '- Bonney'].join('\n'));
    expect(g.title).toBe('Law Vermelho');
    expect(g.intro).toBe('Abertura do guia.');
    expect(g.sections).toEqual([
      { title: 'Plano de jogo', body: 'Bater cedo.\n\n### Detalhe\nfica no capítulo' },
      { title: 'Mulligan', body: '- Bonney' },
    ]);
    // Sem títulos: tudo é abertura.
    expect(splitGuide('só um texto')).toEqual({ title: null, intro: 'só um texto', sections: [] });
  });

  it('escolhe o ícone do capítulo pelo assunto do título', () => {
    expect(sectionIcon('Mulligan')).not.toBe(sectionIcon('Matchups'));
    expect(sectionIcon('Um título qualquer')).toBe('book');
  });
});

describe('números da lista de um deck', () => {
  const card = (id: string, category: CardData['category'], cost: number, counter?: number) => ({ id, category, cost, ...(counter ? { counter } : {}) }) as unknown as CardData;
  const byId = new Map<string, CardData>(
    [card('C1', 'character', 1, 1000), card('C2', 'character', 2, 2000), card('C12', 'character', 12), card('E1', 'event', 3), card('S1', 'stage', 1)].map((c) => [c.id, c]),
  );

  it('conta a curva de custo (10 ou mais numa coluna só) e o counter por tipo de carta', () => {
    const n = guideNumbers(
      [
        { id: 'C1', count: 4 },
        { id: 'C2', count: 3 },
        { id: 'C12', count: 2 },
        { id: 'E1', count: 4 },
        { id: 'S1', count: 1 },
        { id: 'XX', count: 9 },
      ],
      byId,
    );
    // Carta que o banco não conhece entra na conta do deck, mas não na curva nem no counter.
    expect(n.total).toBe(23);
    expect(n.curve).toHaveLength(11);
    expect(n.curve[1]).toBe(5);
    expect(n.curve[2]).toBe(3);
    expect(n.curve[3]).toBe(4);
    expect(n.curve[10]).toBe(2);
    expect(n.counter).toEqual({ big: 3, small: 4, none: 2, events: 4, stages: 1 });
  });
});

describe('treino da Sala do Tempo', () => {
  it('as regras: Standard só com as lançadas, com a próxima coleção, ou Livre', () => {
    expect(trainMode('released', 'OP18')).toMatchObject({ format: 'standard', spoilers: false });
    expect(trainMode('spoilers', 'OP18')).toMatchObject({ format: 'standard', spoilers: true, spoilerSet: 'OP18' });
    expect(trainMode('spoilers', null)).not.toHaveProperty('spoilerSet');
    expect(trainMode('free', 'OP18')).toMatchObject({ format: 'free' });
  });

  it('de um aviso com várias linhas mostra a primeira e a conta das demais', () => {
    expect(firstLine(null)).toBeNull();
    expect(firstLine('uma só')).toBe('uma só');
    expect(firstLine('ST03-001 rotacionou\nST03-002 rotacionou\nST03-004 rotacionou')).toBe('ST03-001 rotacionou (+2)');
  });
});

describe('Torneio expresso', () => {
  const ref = (userId: string) => ({ userId, name: userId });
  const match = (id: number, p1: string, p2: string | null, result: string | null, winner: string | null) => ({ id, p1: ref(p1), p2: p2 ? ref(p2) : null, result, winner });
  const detail = (round: number, status: string, rounds: Array<ReturnType<typeof match>[]>) =>
    ({ round, status, totalRounds: 4, rounds: rounds.map((matches) => ({ matches })) }) as unknown as Parameters<typeof expressSteps>[0];

  it('as rodadas vistas pelo jogador: vencidas, perdidas, a da vez e as que faltam', () => {
    const t = detail(3, 'running', [[match(1, 'me', 'v:1', 'p1', 'me')], [match(2, 'v:2', 'me', 'p1', 'v:2')], [match(3, 'me', 'v:3', null, null)]]);
    expect(expressSteps(t, 'me')).toEqual({ steps: ['win', 'loss', 'now', 'todo'], wins: 1, losses: 1 });
    // Bye conta como vitória; derrota dupla, como derrota; encerrado, nada fica "da vez".
    const done = detail(4, 'finished', [[match(1, 'me', null, 'bye', 'me')], [match(2, 'me', 'v:2', 'none', null)], [match(3, 'me', 'v:3', 'p2', 'v:3')], [match(4, 'v:4', 'me', 'p2', 'me')]]);
    expect(expressSteps(done, 'me')).toEqual({ steps: ['win', 'loss', 'loss', 'win'], wins: 2, losses: 2 });
    // Quem abandonou não tem mesa nas rodadas seguintes.
    const left = detail(4, 'finished', [[match(1, 'me', 'v:1', 'p2', 'v:1')], [], [], []]);
    expect(expressSteps(left, 'me').steps).toEqual(['loss', 'todo', 'todo', 'todo']);
  });

  it('as frações do campo viram porcentagens inteiras que somam 100', () => {
    expect(sharePercents([0.5714, 0.2857, 0.1429])).toEqual([57, 29, 14]);
    expect(sharePercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(sharePercents([2, 1])).toEqual([67, 33]);
    expect(sharePercents([])).toEqual([]);
    expect(sharePercents([0, 0])).toEqual([0, 0]);
  });
});
