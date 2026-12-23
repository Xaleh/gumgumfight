// Dossiê de um Líder (apps/server/src/meta/dossier.ts): a seção de escolhas de alvo separa a carta que a busca pegou
// da ordem das cartas que voltam para o fundo do deck, e diz de qual efeito veio a escolha.

import type { CardData } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import type { DecisionRecord } from '../src/decisions/extract';
import { buildDossier } from '../src/meta/dossier';

const card = (id: string, name: string, category: CardData['category'], cost?: number) => [id, { id, name, category, cost } as CardData] as const;
const cards = new Map<string, CardData>([
  card('OP09-042', 'Buggy', 'leader'),
  card('ST01-001', 'Monkey.D.Luffy', 'leader'),
  card('OP09-056', 'Mr.3(Galdino)', 'character', 1),
  card('OP16-056', 'Mr.3(Galdino)', 'character', 4),
  card('OP09-051', 'Mohji', 'character', 2),
  card('OP09-047', 'Cabaji', 'character', 4),
  card('OP09-050', 'Crocodile', 'character', 5),
]);

let index = 0;
function rec(kind: DecisionRecord['kind'], chosen: DecisionRecord['chosen'], extra: Partial<DecisionRecord> = {}): DecisionRecord {
  return {
    match: 1,
    seat: 0,
    player: 'p1',
    user: null,
    mode: 'bot',
    queue: 'casual',
    format: 'standard',
    tier: null,
    bounty: null,
    playedAt: '2026-12-21',
    index: index++,
    leader: 'OP09-042',
    oppLeader: 'ST01-001',
    turn: 3,
    myTurn: true,
    kind,
    life: 5,
    oppLife: 5,
    hand: 5,
    oppHand: 5,
    don: 3,
    oppDon: 3,
    legal: 4,
    chosen,
    won: true,
    ...extra,
  };
}

describe('dossiê: escolhas de alvo', () => {
  it('a ordem do fundo depois da busca não conta como carta escolhida; o efeito de outra carta aparece no contexto', () => {
    index = 0;
    const records = [
      // O Mr.3 de 1 entra, a busca pega o Mohji e as outras quatro vão para o fundo, em ordem.
      rec('main', { type: 'playCard', card: 'OP09-056' }),
      rec('selectTargets', { type: 'choose', cards: ['OP09-051'] }, { prompt: 'searchToHand', source: 'OP09-056' }),
      rec('selectTargets', { type: 'choose', cards: ['OP09-047', 'OP09-050', 'OP16-056', 'OP16-056'] }, { prompt: 'orderBottomCards', source: 'OP09-056', arrange: true }),
      // O Mohji entra, e a escolha seguinte vem do efeito de outra carta (o Crocodile), não do Mohji.
      rec('main', { type: 'playCard', card: 'OP09-051' }),
      rec('selectTargets', { type: 'choose', cards: ['OP09-047'] }, { prompt: 'chooseCharacter', source: 'OP09-050' }),
    ];
    const { text } = buildDossier({ leader: 'OP09-042', records, turns: [], cards });
    const section = text.slice(text.indexOf('## Escolhas'));
    // A busca do Mr.3 pegou só o Mohji: as cartas do fundo (Cabaji, Crocodile, Mr.3 de 4) não entram como escolhidas.
    expect(section).toContain('após playCard Mr.3(Galdino)[OP09-056 1c] (1): Mohji[OP09-051 2c] 1');
    expect(section).not.toMatch(/após playCard Mr\.3\(Galdino\)\[OP09-056 1c\] \(1\):.*(Cabaji|Crocodile|OP16-056)/);
    // A ordem fica numa linha à parte, pelo efeito que a abriu.
    expect(section).toContain('só a ordem das cartas (fundo ou topo do deck, Vida), não contadas acima, por efeito: Mr.3(Galdino)[OP09-056 1c] 1');
    // A escolha que veio do efeito de outra carta diz qual.
    expect(section).toContain('após playCard Mohji[OP09-051 2c] → efeito de Crocodile[OP09-050 5c] (1): Cabaji[OP09-047 4c] 1');
  });

  it('registros sem a pergunta gravada (extração antiga) seguem a contagem de antes', () => {
    index = 0;
    const records = [
      rec('main', { type: 'playCard', card: 'OP09-056' }),
      rec('selectTargets', { type: 'choose', cards: ['OP09-051'] }),
      rec('selectTargets', { type: 'choose', cards: ['OP09-047'] }),
    ];
    const { text } = buildDossier({ leader: 'OP09-042', records, turns: [], cards });
    expect(text).toContain('após playCard Mr.3(Galdino)[OP09-056 1c] (2): ');
    expect(text).not.toContain('só a ordem das cartas');
  });
});
