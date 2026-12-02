import type { CardData } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { parseCardQuery } from '../src/cardSearch';
import { activeFilterCount, cardRarities, type CardFilters, FILTER_RARITIES, matchesCardFilters, NO_FILTERS, RARITY_LABEL } from '../src/components/CardFilterBar';
import { LOCALES, translate } from '../src/i18n';

const card = (id: string, rarity: string | undefined, extra: Partial<CardData> = {}): CardData => ({
  id,
  name: id,
  category: 'character',
  colors: ['red'],
  cost: 1,
  power: 1000,
  attributes: [],
  types: [],
  text: '',
  rarity,
  ...extra,
});

const CARDS = [
  card('OP01-001', 'L', { category: 'leader' }),
  card('OP01-006', 'UC'),
  card('OP01-013', 'C'),
  card('OP01-016', 'R'),
  card('OP01-025', 'SR'),
  card('OP01-120', 'SEC'),
  card('P-041', 'P'),
  card('P-006', 'PR'),
  card('OP18-023', undefined),
  card('OP02-013', 'Super Rare'),
];

const ids = (filters: Partial<CardFilters>) => {
  const f = { ...NO_FILTERS, ...filters };
  const q = parseCardQuery(f.query);
  return CARDS.filter((c) => matchesCardFilters(c, f, q)).map((c) => c.id);
};

describe('filtro de raridade', () => {
  it('sem raridade escolhida, passa tudo', () => {
    expect(ids({})).toHaveLength(CARDS.length);
  });

  it('mostra só as cartas da raridade escolhida', () => {
    expect(ids({ rarity: 'C' })).toEqual(['OP01-013']);
    expect(ids({ rarity: 'UC' })).toEqual(['OP01-006']);
    expect(ids({ rarity: 'R' })).toEqual(['OP01-016']);
    expect(ids({ rarity: 'SEC' })).toEqual(['OP01-120']);
  });

  it('lê a raridade pelo código do motor: "PR" e "P" são promo, e o nome por extenso também vale', () => {
    expect(ids({ rarity: 'P' })).toEqual(['P-041', 'P-006']);
    expect(ids({ rarity: 'SR' })).toEqual(['OP01-025', 'OP02-013']);
  });

  it('combina com os outros filtros e com a busca', () => {
    expect(ids({ rarity: 'SR', query: 'OP02' })).toEqual(['OP02-013']);
    expect(ids({ rarity: 'SR', category: 'leader' })).toEqual([]);
  });

  it('conta como filtro ligado', () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...NO_FILTERS, rarity: 'R' })).toBe(1);
  });
});

describe('raridades do seletor', () => {
  it('lista só as que existem entre as cartas, da mais comum à mais rara, sem o Líder', () => {
    expect(cardRarities(CARDS)).toEqual(['C', 'UC', 'R', 'SR', 'SEC', 'P']);
    expect(cardRarities([card('a', 'SR'), card('b', 'C'), card('c', 'L'), card('d', '?')])).toEqual(['C', 'SR']);
    expect(cardRarities([])).toEqual([]);
  });

  it('toda raridade tem nome em todos os idiomas', () => {
    for (const locale of LOCALES) {
      for (const r of FILTER_RARITIES) expect(translate(locale.code, RARITY_LABEL[r])).toContain(`(${r})`);
    }
  });
});
