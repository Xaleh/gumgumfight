// Seção "Sala do Tempo": o markdown dos guias (blocos e capítulos), os números da lista de um deck e as regras do treino.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CardData } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { isPointsSection, placeQuestions, questionTopic, topicOf } from '../src/components/GuideDraftReview';
import { ATTACK_WORDS, parseMatchups, PLAN_WORDS, planWord, verdictOf } from '../src/components/GuideMatchups';
import { buildMentionIndex, findMentions } from '../src/components/cardMentions';
import { parseBlocks, splitGuide, stepsOf, titled } from '../src/components/Markdown';
import { firstLine, trainMode } from '../src/components/TimeRoom';
import { expressSteps, sharePercents } from '../src/components/TimeRoomExpress';
import { guideLayout, guideNumbers, readMinutes, sectionIcon } from '../src/components/TimeRoomGuide';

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

describe('confrontos do guia em cartões', () => {
  // A versão interna de cada guia (`fontes/`), com as marcas de leitura: é o formato que os rascunhos da rotina usam.
  const chapter = (file: string) => splitGuide(readFileSync(join(__dirname, '../../../data/decks/meta/fontes', file), 'utf8')).sections.find((s) => sectionIcon(s.title) === 'chart')!.body;

  it('dá o lado pelo texto da leitura e, sem ele, pela porcentagem', () => {
    expect(verdictOf('favorável', 40)).toBe('good');
    expect(verdictOf('levemente favorável', null)).toBe('goodSoft');
    expect(verdictOf('levemente desfavorável', null)).toBe('badSoft');
    expect(verdictOf('Desfavorável', 70)).toBe('bad');
    expect(verdictOf('equilibrado', null)).toBe('even');
    expect(verdictOf('', 50)).toBe('even');
    expect(verdictOf('', 60)).toBe('good');
    expect(verdictOf('', 35)).toBe('bad');
    expect(verdictOf('', null)).toBeNull();
  });

  it('lê a tabela e a lista "como jogar" do guia do Law', () => {
    const p = parseMatchups(chapter('op14-law.md'), 'OP14-001')!;
    expect(p.rows).toHaveLength(14);
    expect(p.rows[0]).toEqual({ name: 'Luffy', id: 'ST10-002', mirror: false, pct: 78, games: 205, verdict: 'good' });
    expect(p.rows.find((r) => r.mirror)).toMatchObject({ id: 'OP14-001', pct: 50, games: 96, verdict: 'even' });
    expect(p.rows.find((r) => r.id === 'OP17-039')).toMatchObject({ pct: 38, games: 383, verdict: 'bad' });
    expect(p.rows.find((r) => r.id === 'EB05-010')).toMatchObject({ verdict: 'badSoft' });
    expect(p.howTo.map((h) => [h.name, h.rows.map((r) => r.id), h.verdict])).toEqual([
      ['Xebec', ['OP17-039'], 'bad'],
      ['Spandam', ['OP18-079'], 'bad'],
      ['Espelho', ['OP14-001'], 'even'],
      ['Buggy', ['OP09-042'], 'good'],
      ['Gunko', ['OP18-060'], 'even'],
      ['Franky', ['OP18-021'], 'goodSoft'],
      // Líder fora da tabela: o item fica sem linha e sem lado.
      ['Yamato OP16-079', [], null],
      ['Enel', ['OP15-058'], 'bad'],
      ['Luffy ST10-002', ['ST10-002'], 'good'],
      ['Luffy OP13-001', ['OP13-001'], 'good'],
      ['Ms. All Sunday', ['OP18-041'], 'good'],
      ['Nico Robin EB05-010', ['EB05-010'], 'badSoft'],
      ['Sabo OP13-004', ['OP13-004'], 'good'],
    ]);
    expect(p.howTo[0].text).toMatch(/^ele defende de graça/);
    // O resto do capítulo segue como markdown, na ordem: a abertura, a tabela, o torneio, os números de fora, "como
    // jogar", a lista e os outros Líderes.
    expect(p.blocks.map((b) => b.kind)).toEqual(['paragraph', 'matchups', 'paragraph', 'paragraph', 'paragraph', 'howTo', 'paragraph']);
  });

  it('acha o Líder pelo nome curto, junta dois Líderes num item e marca a leitura do rascunho', () => {
    const xebec = parseMatchups(chapter('op17-xebec.md'), 'OP17-039')!;
    expect(xebec.rows.find((r) => r.mirror)).toMatchObject({ games: 1434 });
    const law = xebec.howTo.find((h) => h.name === 'Law vermelho')!;
    expect(law).toMatchObject({ verdict: 'good', reading: false });
    expect(law.rows.map((r) => r.id)).toEqual(['OP14-001']);
    expect(xebec.howTo.find((h) => h.name === 'Teach')!.rows.map((r) => r.id)).toEqual(['OP09-081']);
    expect(xebec.howTo.find((h) => h.name === 'Gunko')).toMatchObject({ reading: true, verdict: 'bad' });
    expect(xebec.howTo.find((h) => h.name === 'Gunko')!.text).toMatch(/^0-3 no torneio/);
    // O guia do Gunko foi publicado (05/12/2026): o primeiro item de "como jogar" junta os dois Luffy.
    const gunko = parseMatchups(chapter('op18-gunko.md'), 'OP18-060')!;
    expect(gunko.howTo[0].rows.map((r) => r.id)).toEqual(['ST10-002', 'OP13-001']);
  });

  it('separa as linhas fixas do plano de cada confronto (D23)', () => {
    const body = [
      '| Confronto | Vitórias | Leitura |',
      '|---|---|---|',
      '| Buggy OP09-042 | 44% (826) | desfavorável |',
      '',
      'Como jogar cada um:',
      '',
      '- **Buggy (desfavorável)**: comece e baixe 2 Kyo.',
      '  - **Ele quer:** acumular mão e fechar com o Buggy de 10.',
      '  - **Começo:** corrida. Bata na Vida dele.',
      '  - **Meio:** controle de campo. Tire a Alvida.',
      '  - **Fim:** corrida.',
      '  - **Atacar:** os dois: Personagens primeiro, por causa do Trigger.',
      '  - **Guardar:** a Stussy, para a Alvida.',
      '  - **Trocar de plano:** se ele não deitar Personagens cedo.',
      '  - o Captain John ajuda.',
    ].join('\n');
    const buggy = parseMatchups(body, 'OP17-039')!.howTo[0];
    expect(buggy.text).toBe('comece e baixe 2 Kyo. o Captain John ajuda.');
    expect(buggy.plan.map((p) => p.label)).toEqual(['Ele quer', 'Começo', 'Meio', 'Fim', 'Atacar', 'Guardar', 'Trocar de plano']);
    expect(buggy.plan[1].text).toBe('corrida. Bata na Vida dele.');
    expect(buggy.plan.slice(1, 4).map((p) => planWord(p.text, PLAN_WORDS))).toEqual(['race', 'control', 'race']);
    expect(planWord(buggy.plan[4].text, ATTACK_WORDS)).toBe('both');
    expect(planWord('Vidas extras', ATTACK_WORDS)).toBeNull();
    expect(planWord('Personagens', ATTACK_WORDS)).toBe('board');
  });

  it('em todo guia, Começo, Meio e Fim abrem com um plano, e Atacar com um alvo', () => {
    for (const dir of ['', 'fontes', 'drafts']) {
      const base = join(__dirname, '../../../data/decks/meta', dir);
      for (const file of readdirSync(base).filter((f) => f.endsWith('.md') && f !== 'README.md')) {
        const section = splitGuide(readFileSync(join(base, file), 'utf8')).sections.find((s) => sectionIcon(s.title) === 'chart');
        const parsed = section ? parseMatchups(section.body, null) : null;
        for (const h of parsed?.howTo ?? []) {
          for (const p of h.plan) {
            const where = `${dir}/${file}, ${h.name}, ${p.label}`;
            if (['Começo', 'Meio', 'Fim'].includes(p.label)) expect(planWord(p.text, PLAN_WORDS), where).not.toBeNull();
            if (p.label === 'Atacar') expect(planWord(p.text, ATTACK_WORDS), where).not.toBeNull();
          }
        }
      }
    }
  });

  it('sem a tabela de confrontos, o capítulo fica como está', () => {
    expect(parseMatchups('Só texto.\n\n- **Buggy**: corrida', null)).toBeNull();
  });
});

/** Um guia no formato antigo (um capítulo por assunto), como os rascunhos da rotina até 10/12/2026. */
const OLD_FORMAT = [
  '# Deck de teste (OP00): guia do deck',
  '> **Rascunho para revisão**, escrito a partir do pacote de teste.',
  '## Lista de referência (média das listas, pesada pelos resultados)\n\n| Qtd | Carta |\n|---|---|\n| 4 | Carta |\n\n- **Núcleo**: a carta.',
  '## Plano de jogo\n\nO plano.',
  '## Quem começa\n\nComece.',
  '## Mulligan\n\nTroque.',
  '## Curva (por DON!! do turno)\n\nA curva.',
  '## Habilidade do Líder\n\nUse.',
  '## Ataque: Vida ou Personagens\n\nNa Vida.',
  '## Counter e bloqueio\n\nGuarde.',
  '## Trigger\n\nAceite.',
  '## Descarte\n\nSem Counter primeiro.',
  '## Matchups\n\nOs confrontos.',
  '## Pontos a conferir\n\n1. Um ponto.',
  '## Revisão\n\n1. **Mulligan**: certo.',
].join('\n\n');

describe('revisão do rascunho no guia: cada ponto no seu capítulo', () => {
  const read = (file: string) => readFileSync(join(__dirname, '../../../data/decks/meta', file), 'utf8');

  it('dá o assunto pelo id do ponto e, sem ele, pelo texto', () => {
    expect(questionTopic({ id: 'quem-comeca', text: 'x' })).toBe('comeca');
    expect(questionTopic({ id: 'lider-vida', text: 'x' })).toBe('lider');
    expect(questionTopic({ id: 'ataque-personagem', text: 'x' })).toBe('ataque');
    expect(questionTopic({ id: 'lista-sleeptids', text: 'x' })).toBe('lista');
    expect(questionTopic({ id: 'buggy-10', text: 'O Buggy de 10 entra na lista?' })).toBe('lista');
    expect(questionTopic({ id: 'buster-call', text: 'Guardar o Buster Call para o fim?' })).toBeNull();
    expect(topicOf('Habilidade do Líder')).toBe('lider');
    expect(topicOf('Ataque: Vida ou Personagens')).toBe('ataque');
    expect(isPointsSection('Pontos a conferir')).toBe(true);
  });

  it('num rascunho no formato antigo, os pontos caem nos capítulos certos e "Pontos a conferir" não recebe nenhum', () => {
    // Os pontos da revisão dos guias publicados entre 05/12 e 08/12/2026, quando os rascunhos tinham um capítulo por assunto.
    const q = (...ids: string[]) => ids.map((id) => ({ id, text: 'x' }));
    const sets: Array<Array<{ id: string; text: string }>> = [
      q('lider', 'lista', 'quem-comeca', 'mulligan', 'counter-cedo', 'matchups'),
      q('lista', 'lider', 'ataque-personagem', 'mulligan', 'quem-comeca', 'matchups'),
      [...q('lider-ordem', 'descarte'), { id: 'buggy-10', text: 'O Buggy de 10 volta para o fundo do deck se você não tiver 5 Personagens de custo 5 ou mais.' }, ...q('mulligan', 'lista', 'quem-comeca', 'matchups')],
      q('lista-prisoner', 'lista-brook', 'quem-comeca', 'mulligan', 'plano-lets-go', 'counter-prisoner', 'matchups'),
      [
        { id: 'lider-vida', text: 'O Líder vira para ganhar 1 de Vida, então perde o ataque. Qual é a regra para o bot: quando ativar em vez de atacar?' },
        { id: 'trigger', text: 'Aceitaram o [Trigger] em 279 de 444 vezes. Quais [Trigger] deste deck se recusam, e em que situação?' },
      ],
    ];
    const { sections } = splitGuide(OLD_FORMAT);
    const expected: Record<string, string | RegExp> = {
      mulligan: 'Mulligan',
      'quem-comeca': 'Quem começa',
      matchups: 'Matchups',
      lista: /^Lista de referência/,
      'lista-prisoner': /^Lista de referência/,
      'lista-brook': /^Lista de referência/,
      descarte: 'Descarte',
      lider: 'Habilidade do Líder',
      'lider-ordem': 'Habilidade do Líder',
      'lider-vida': 'Habilidade do Líder',
      'ataque-personagem': 'Ataque: Vida ou Personagens',
      'plano-lets-go': 'Plano de jogo',
      'counter-cedo': 'Counter e bloqueio',
      'counter-prisoner': 'Counter e bloqueio',
      trigger: 'Trigger',
    };
    for (const questions of sets) {
      const { bySection, rest } = placeQuestions(sections, questions);
      const where = new Map([...bySection].flatMap(([i, qs]) => qs.map((x) => [x.id, sections[i].title] as const)));
      expect(where.size + rest.length).toBe(questions.length);
      expect([...bySection.keys()].some((i) => isPointsSection(sections[i].title))).toBe(false);
      for (const [id, title] of where) if (id in expected) expect(title, id).toMatch(expected[id] instanceof RegExp ? expected[id] : new RegExp(`^${expected[id]}$`));
    }
  });
});

describe('cartas citadas no texto do guia', () => {
  const card = (id: string, name: string, cost: number | undefined, category: CardData['category'] = 'character') => ({ id, name, cost, category });
  const cards = [
    card('OP14-001', 'Trafalgar Law', undefined, 'leader'),
    card('OP14-013', 'Monkey.D.Luffy', 1),
    card('OP14-010', 'Basil Hawkins', 1),
    card('OP14-014', 'Eustass"Captain"Kid', 4),
    card('PRB02-003', 'Lucky.Roux', 4),
    card('EB05-001', 'Jewelry Bonney', 5),
    card('OP14-007', 'Jewelry Bonney', 6),
    card('OP14-015', 'Roronoa Zoro', 7),
    card('OP14-009', 'Trafalgar Law', 9),
    card('OP17-005', 'Edward.Newgate', 10),
    card('OP14-019', 'I Have a Plan to Take Down One of the Four Emperors!!', 1, 'event'),
    // Citadas pelo número, fora da lista.
    card('EB04-007', 'Roronoa Zoro', 7),
    card('OP17-039', 'Rocks.D.Xebec', undefined, 'leader'),
  ];
  const list = cards.filter((c) => c.category !== 'leader' && c.id !== 'EB04-007').map((c) => c.id);
  const index = buildMentionIndex(cards, 'OP14-001', list);
  const found = (text: string) => findMentions(text, index).map((m) => [text.slice(m.start, m.end), m.id]);

  it('acha a carta pelo número, pelo nome inteiro, por um pedaço do nome e pelo apelido com o custo', () => {
    expect(found('O Luffy de 1 busca a Bonney de 5 (EB05-001).')).toEqual([
      ['Luffy de 1', 'OP14-013'],
      ['Bonney de 5', 'EB05-001'],
      ['EB05-001', 'EB05-001'],
    ]);
    expect(found('Lucky.Roux, Hawkins e o evento I Have a Plan')).toEqual([
      ['Lucky.Roux', 'PRB02-003'],
      ['Hawkins', 'OP14-010'],
      ['I Have a Plan', 'OP14-019'],
    ]);
    expect(found('a Jewelry Bonney de 6 e o Kid')).toEqual([
      ['Jewelry Bonney de 6', 'OP14-007'],
      ['Kid', 'OP14-014'],
    ]);
  });

  it('nome que serve a duas cartas não vira menção, e o Líder do deck só pelo número', () => {
    // Duas Bonney sem o custo; "Law" é o Líder e o Law de 9; com o custo, o Law de 9.
    expect(found('A Bonney protege o Law.')).toEqual([]);
    expect(found('Trafalgar Law (OP14-001) e o Law de 9')).toEqual([
      ['OP14-001', 'OP14-001'],
      ['Law de 9', 'OP14-009'],
    ]);
    // Entre a carta da lista e a que foi só citada, vale a da lista.
    expect(found('o Zoro de 7 fecha')).toEqual([['Zoro de 7', 'OP14-015']]);
    // O Líder adversário pelo nome.
    expect(found('contra o Xebec')).toEqual([['Xebec', 'OP17-039']]);
  });

  it('não confunde com outra carta: custo que nenhuma tem, nome colado em outro, "Líder" antes e números grandes', () => {
    expect(found('o Newgate de 6 do Xebec')).toEqual([['Xebec', 'OP17-039']]);
    expect(found('Kid & Killer e Monkey.D.Garp')).toEqual([]);
    expect(found('o Líder Newgate')).toEqual([]);
    expect(found('o Newgate de 10000 de poder')).toEqual([['Newgate', 'OP17-005']]);
    expect(found('um plano para o One Piece')).toEqual([]);
    expect(findMentions('Bonney de 5', buildMentionIndex([]))).toEqual([]);
  });
});

describe('o guia em formato de artigo', () => {
  // A versão interna do guia do Law (`fontes/`): tem a citação de origem, os números da amostra e a revisão, como um rascunho.
  const law = splitGuide(readFileSync(join(__dirname, '../../../data/decks/meta/fontes/op14-law.md'), 'utf8'));

  it('separa a versão curta, a lista, os capítulos de leitura e o que fica recolhido no fim', () => {
    const layout = guideLayout(law);
    expect(layout.short?.title).toBe('Versão curta');
    expect(layout.list?.title).toMatch(/^Lista de referência/);
    expect(layout.chapters.map((c) => c.title)).toEqual([
      'Começo de jogo: achar a Bonney de 5',
      'Meio de jogo: a Bonney de 5 e a troca de poder do Líder',
      'Fim de jogo: Law de 9, Zoro de 7 e Roger',
      'Plano de turnos para treinar',
      'Ataque: Vida ou Personagens',
      'Defesa: Counter, bloqueio e Trigger',
      'Detalhes que decidem',
      'Confrontos',
    ]);
    expect(layout.folded.map((c) => c.title)).toEqual(['Os números da amostra', 'Revisão']);
    // A abertura: a citação (de onde saiu a amostra) vai para o pé; o parágrafo apresenta o deck.
    expect(layout.note).toMatch(/^\*\*Revisado pelo dono do projeto/);
    expect(layout.lead).toMatch(/^\*\*O Law quer encher o campo/);
    expect(layout.lead).not.toContain('>');
    expect(readMinutes(layout)).toBeGreaterThan(3);
  });

  it('o guia no formato antigo continua inteiro: a lista primeiro, os capítulos e a revisão recolhida', () => {
    const old = guideLayout(splitGuide(OLD_FORMAT));
    expect(old.short).toBeNull();
    expect(old.lead).toBe('');
    expect(old.note).toMatch(/^\*\*Rascunho para revisão/);
    expect(old.list?.title).toMatch(/^Lista de referência/);
    expect(old.chapters.map((c) => c.title)).toEqual(['Plano de jogo', 'Quem começa', 'Mulligan', 'Curva (por DON!! do turno)', 'Habilidade do Líder', 'Ataque: Vida ou Personagens', 'Counter e bloqueio', 'Trigger', 'Descarte', 'Matchups', 'Pontos a conferir']);
    expect(old.folded.map((c) => c.title)).toEqual(['Revisão']);
    expect(guideLayout(splitGuide('só um texto'))).toEqual({ note: '', lead: 'só um texto', short: null, list: null, chapters: [], folded: [] });
  });

  it('todo guia publicado está no formato de artigo: versão curta, as fases, o plano em passos e os confrontos', () => {
    const dir = join(__dirname, '../../../data/decks/meta');
    const guides = readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md');
    expect(guides.length).toBeGreaterThan(10);
    for (const file of guides) {
      const parts = splitGuide(readFileSync(join(dir, file), 'utf8'));
      const layout = guideLayout(parts);
      const titles = layout.chapters.map((c) => c.title);
      expect(layout.short?.title, file).toBe('Versão curta');
      expect(layout.lead, file).toMatch(/^\*\*/);
      for (const phase of [/^Começo de jogo: /, /^Meio de jogo: /, /^Fim de jogo: /, /^Plano de turnos para treinar$/, /^Ataque: /, /^Defesa: /]) expect(titles.some((t) => phase.test(t)), `${file}: ${phase}`).toBe(true);
      const plan = parseBlocks(layout.chapters.find((c) => c.title === 'Plano de turnos para treinar')!.body);
      expect(stepsOf(plan[0])?.length ?? 0, file).toBeGreaterThanOrEqual(3);
      // O guia que o jogador lê não traz a origem do texto, os números da amostra nem a revisão: isso fica em `fontes/`.
      expect(layout.note, file).toBe('');
      expect(layout.folded, file).toEqual([]);
      if (!titles.includes('Confrontos')) continue;
      expect(layout.list?.title, file).toBe('Lista de referência');
      expect(titles[titles.length - 1], file).toBe('Confrontos');
      expect(existsSync(join(dir, 'fontes', file)), `fontes/${file}`).toBe(true);
      // Os pontos de uma revisão caem nas fases de jogo.
      const q = ['lista', 'quem-comeca', 'mulligan', 'lider', 'plano', 'counter', 'trigger', 'ataque', 'matchups'].map((id) => ({ id, text: 'x' }));
      const { bySection, rest } = placeQuestions(parts.sections, q);
      const where = Object.fromEntries([...bySection].flatMap(([i, qs]) => qs.map((x) => [x.id, parts.sections[i].title] as const)));
      expect(rest, file).toEqual([]);
      expect(where.lista, file).toMatch(/^Lista de referência/);
      expect(where['quem-comeca'], file).toMatch(/^Começo de jogo/);
      expect(where.mulligan, file).toMatch(/^Começo de jogo/);
      expect(where.lider, file).toMatch(/^Meio de jogo/);
      expect(where.plano, file).toBe('Plano de turnos para treinar');
      expect(where.counter, file).toMatch(/^Defesa/);
      expect(where.trigger, file).toMatch(/^Defesa/);
      expect(where.ataque, file).toMatch(/^Ataque/);
      expect(where.matchups, file).toBe('Confrontos');
    }
  });

  it('o guia que o jogador lê é escrito em voz de jogador: sem a amostra, a revisão, o bot nem as contagens', () => {
    const dir = join(__dirname, '../../../data/decks/meta');
    // As palavras que mostram de onde o texto saiu; a tabela dos confrontos (porcentagem e jogos) é a única contagem que fica.
    const process = /amostra|rascunho|revis[ãa]o|revisad[oa]|\(leitura|\bbots?\b|rotina|\bpacote|torneio|campe[ãa]o|\bcolocad[oa]|semanal|replay|\bregistro|\barquivo|m[ée]dia das listas|m[ée]dia pesada|dono do projeto|\bperfil\b|matchmaking|\bfila\b/i;
    const counted = /(?<!Mr\.)\b\d+ d[eo]s? \d+\b(?! DON)|\b\d+ vez(?:es)?\b|\(\d+(?:[.,]\d+)?\)|\d%/;
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md')) {
      const lines = readFileSync(join(dir, file), 'utf8').split('\n').filter((l) => !l.startsWith('|'));
      for (const line of lines) {
        expect(line, file).not.toMatch(process);
        expect(line, file).not.toMatch(counted);
      }
    }
  });

  it('o aviso em destaque e o passo a passo pedem o título em negrito com a pontuação', () => {
    expect(titled('**Ordem das jogadas:** primeiro o Law.')).toEqual({ title: 'Ordem das jogadas', text: 'primeiro o Law.' });
    expect(titled('**A ordem do turno.** Baixe o Law.')).toEqual({ title: 'A ordem do turno', text: 'Baixe o Law.' });
    expect(titled('**Mulligan**: o critério é este.')).toEqual({ title: 'Mulligan', text: 'o critério é este.' });
    expect(titled('**Revisado em 03/12/2026** (rascunho de 02/12/2026).')).toBeNull();
    expect(titled('texto sem título')).toBeNull();
    const plan = parseBlocks(law.sections.find((s) => s.title === 'Plano de turnos para treinar')!.body);
    expect(stepsOf(plan[0])!.map((s) => s.title)).toEqual([
      '3 DON!!: prepare a Bonney',
      '4 DON!! (em segundo): um Blocker',
      '5 DON!!: Bonney de 5',
      '7 DON!!: Bonney de 5 de novo',
      '9 DON!!: Law de 9',
      '10 DON!!: Law de 9 ou Newgate de 10',
    ]);
    expect(stepsOf(parseBlocks('1. passo\n2. outro')[0])).toBeNull();
    expect(stepsOf(parseBlocks('- **Um**: a\n- **Dois**: b')[0])).toBeNull();
  });

  it('na revisão de um rascunho no formato novo, cada ponto cai no capítulo da fase de jogo', () => {
    const q = (...ids: string[]) => ids.map((id) => ({ id, text: 'x' }));
    const { bySection, rest } = placeQuestions(law.sections, q('lista', 'quem-comeca', 'mulligan', 'lider-troca', 'plano', 'counter-cedo', 'trigger', 'descarte', 'ataque-personagem', 'matchups', 'buster-call'));
    const where = new Map([...bySection].flatMap(([i, qs]) => qs.map((x) => [x.id, law.sections[i].title] as const)));
    expect(Object.fromEntries(where)).toEqual({
      lista: 'Lista de referência (média das listas, pesada pelos resultados)',
      'quem-comeca': 'Começo de jogo: achar a Bonney de 5',
      mulligan: 'Começo de jogo: achar a Bonney de 5',
      'lider-troca': 'Meio de jogo: a Bonney de 5 e a troca de poder do Líder',
      plano: 'Plano de turnos para treinar',
      'counter-cedo': 'Defesa: Counter, bloqueio e Trigger',
      trigger: 'Defesa: Counter, bloqueio e Trigger',
      descarte: 'Detalhes que decidem',
      'ataque-personagem': 'Ataque: Vida ou Personagens',
      matchups: 'Confrontos',
    });
    expect(rest.map((x) => x.id)).toEqual(['buster-call']);
  });
});
