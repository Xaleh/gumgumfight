import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type CardData, proxiedImageUrl } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { HttpError } from '../src/card-import';
import { type CardSource, chainNames, type Layer, resolveChain, saveDiffReport } from '../src/card-sources';
import { cardkaizokuManifestUrl, cardkaizokuSource, type KaizokuCard, mapKaizokuCard } from '../src/card-sources/cardkaizoku';
import { mapOptcgGgSpoiler, type OptcgGgSpoiler, optcgGgSpoilersUrl, optcgggSource, parseOptcgGgSpoilers } from '../src/card-sources/optcggg';
import { optcgleaksSource } from '../src/card-sources/optcgleaks';
import { apiEndpoints } from '../src/card-sources/optcgapi';
import {
  mapPunkCard,
  mapPunkRows,
  normalizePunkText,
  packsOf,
  type PunkCard,
  type PunkPack,
  punkrecordsSource,
  punkRecordsPackUrl,
  punkRecordsPacksUrl,
  selectPacks,
} from '../src/card-sources/punkrecords';
import { getCards, openDb, pendingSpoilers, upsertCards } from '../src/db';
import { seedSpoilers } from '../src/seed';
import { optcgLeaksDataUrl } from '../src/spoiler-feed';
import { refreshSpoilerFeeds, syncSpoilers } from '../src/spoiler-sync';

const BASE = 'https://api.test/api';
const DATA_FILE = 'card_data_v20261019T121531.json';

/** Linha no formato do Cardkaizoku. */
const kz = (cardNumber: string, extra: Partial<KaizokuCard & { products: unknown[] }> = {}): KaizokuCard => ({
  cardNumber,
  cardName: 'Karoo',
  cardType: 'CHARACTER',
  cost: '1',
  power: '2000',
  counter: '1000',
  color: 'Red',
  attribute: 'Strike',
  feature: 'Animal/Alabasta',
  text: '[On Play] Draw 1 card.',
  trigger: '',
  rarity: 'C',
  products: [],
  ...extra,
});

/** Carta pronta (CardData) de uma fonte de teste. */
const card = (id: string, extra: Partial<CardData> = {}): CardData => ({
  id,
  name: 'Karoo',
  category: 'character',
  colors: ['red'],
  cost: 1,
  power: 2000,
  counter: 1000,
  attributes: ['Strike'],
  types: ['Alabasta'],
  text: '[On Play] Draw 1 card.',
  set: id.split('-')[0],
  ...extra,
});

const source = (id: string, extra: Partial<CardSource> = {}): CardSource => ({ id, host: `${id}.test`, fetch: async () => ({ cards: [] }), ...extra });
const kaizokuLike = (extra: Partial<CardSource> = {}) =>
  source('cardkaizoku', { weakFields: ['cost', 'power', 'counter', 'life', 'colors'], mixesSpoilers: true, ...extra });

/** Rede falsa: URL -> resposta; o resto responde 404. */
function fakeNet(routes: Record<string, unknown>) {
  const calls: string[] = [];
  const fetchJson = async (url: string) => {
    calls.push(url);
    const body = routes[url];
    if (body === undefined) throw new HttpError(url, 404, 'Not Found');
    if (body instanceof Error) throw body;
    return body;
  };
  return { fetchJson, calls };
}
const kaizokuRoutes = (rows: KaizokuCard[]) => ({
  [cardkaizokuManifestUrl]: { cardData: { current: DATA_FILE } },
  [`https://cdn.cardkaizoku.com/${DATA_FILE}`]: rows,
});

describe('Cardkaizoku: mapeamento', () => {
  it('Líder com a Vida no campo do custo, cores e atributos separados por "/"', () => {
    expect(
      mapKaizokuCard(kz('OP01-001', { cardName: 'Roronoa Zoro', cardType: 'LEADER', cost: '5', power: '5000', counter: '', color: 'Red/Green', attribute: 'Slash/?' })),
    ).toMatchObject({ id: 'OP01-001', category: 'leader', life: 5, cost: undefined, counter: undefined, power: 5000, colors: ['red', 'green'], attributes: ['Slash'] });
    // Líder novo sem Vida: fica vazio (a fonte seguinte completa).
    expect(mapKaizokuCard(kz('ST37-001', { cardType: 'LEADER', cost: '' }))!.life).toBeUndefined();
  });

  it('texto no padrão das cartas impressas: <br/>, custo ➀, DON!! −1, <Atributo>, [Trigger] separado', () => {
    const c = mapKaizokuCard(
      kz('OP05-119', {
        text: "[On Play] DON!! −10: Place all of your Characters at the bottom of your deck. <br/> [Activate: Main] ➀: K.O. up to 1 of your opponent’s Characters with the <Wisdom> attribute and <Blocker>.",
        trigger: '[Trigger] Activate this card’s [On Play] effect.',
      }),
    )!;
    expect(c.text).toBe(
      "[On Play] DON!! -10: Place all of your Characters at the bottom of your deck.\n[Activate: Main] ①: K.O. up to 1 of your opponent's Characters with the \"Wisdom\" attribute and [Blocker].",
    );
    expect(c.trigger).toBe("Activate this card's [On Play] effect.");
    // [Trigger] no fim do texto, sem o campo próprio.
    expect(mapKaizokuCard(kz('P-130', { text: '[On Play] Draw 1 card.<br/>[Trigger] Draw 1 card.' }))).toMatchObject({
      text: '[On Play] Draw 1 card.',
      trigger: 'Draw 1 card.',
    });
    // Quebras de linha estragadas: "</br>" (P-098) e "<\br>", que o JSON lê como "<", backspace, "r>" (P-096).
    expect(mapKaizokuCard(kz('P-098', { text: '[Blocker]</br>[On Play] Draw 1 card.' }))!.text).toBe('[Blocker]\n[On Play] Draw 1 card.');
    expect(mapKaizokuCard(kz('P-096', { text: JSON.parse('"[On Play] Draw 1 card.<\\br>[Activate: Main] Draw 1 card."') }))!.text).toBe(
      '[On Play] Draw 1 card.\n[Activate: Main] Draw 1 card.',
    );
  });

  it('texto ainda não revelado, "-" de carta sem efeito e Líder de evento', () => {
    expect(mapKaizokuCard(kz('P-108', { text: null }))!.text).toBeUndefined();
    expect(mapKaizokuCard(kz('P-087', { text: '-' }))!.text).toBe('');
    expect(mapKaizokuCard(kz('P-000', { cardType: 'LEADER', text: 'This Leader can only be used in designated events according to the rules.' }))).toBeNull();
    expect(mapKaizokuCard(kz('', {}))).toBeNull();
    expect(mapKaizokuCard(kz('P-110', { cardName: '' }))).toBeNull();
  });

  it('baixa o arquivo do manifesto uma vez e marca as promos à venda', async () => {
    const net = fakeNet(kaizokuRoutes([kz('OP18-001'), kz('P-130'), kz('P-040', { products: [{ productID: 1 }] }), kz('OP18-001', { cardName: 'Repetida' })]));
    const src = cardkaizokuSource(net.fetchJson);
    const op18 = await src.fetch({ sets: ['OP-18'] });
    expect(op18.cards.map((c) => [c.id, c.name])).toEqual([['OP18-001', 'Karoo']]);
    expect([...(op18.released ?? [])]).toEqual(['P-040']);
    expect((await src.fetch({})).cards).toHaveLength(3);
    expect(net.calls).toHaveLength(2);
    expect(op18.cards[0].imageUrl).toBeUndefined();
  });
});

describe('cadeia de fontes', () => {
  it('vence a primeira fonte; campos fracos e vazios vêm da seguinte; imagem de quem tem', () => {
    const layers: Layer[] = [
      { source: kaizokuLike(), cards: [card('EB05-027', { name: 'Hina', power: 0, counter: 2000, text: '[On Play] Draw 2 cards.', attributes: [] })] },
      {
        source: source('optcgleaks'),
        cards: [card('EB05-027', { name: 'Hina?', power: 6000, counter: 1000, text: '[On Play] Draw 2 card.', attributes: ['Ranged'], imageUrl: 'https://leaks.test/eb05-027.webp' })],
      },
    ];
    const { cards, report } = resolveChain(layers, { kind: 'spoiler' });
    expect(cards).toHaveLength(1);
    expect(cards[0].source.id).toBe('cardkaizoku');
    expect(cards[0].card).toMatchObject({
      name: 'Hina',
      power: 6000,
      counter: 1000,
      attributes: ['Ranged'],
      text: '[On Play] Draw 2 cards.',
      imageUrl: 'https://leaks.test/eb05-027.webp',
    });
    expect(report.filled).toBe(1);
    expect(report.diffs.map((d) => [d.field, d.used])).toEqual(
      expect.arrayContaining([
        ['power', 'optcgleaks'],
        ['counter', 'optcgleaks'],
        ['name', 'cardkaizoku'],
        ['text', 'cardkaizoku'],
      ]),
    );
    expect(report.bySet).toEqual({ EB05: { cardkaizoku: 1 } });
  });

  it('Líder sem Vida na fonte principal recebe a da seguinte', () => {
    const leader = (life?: number) => card('OP18-001', { category: 'leader', cost: undefined, counter: undefined, life });
    const { cards } = resolveChain(
      [
        { source: kaizokuLike(), cards: [leader(undefined)] },
        { source: source('optcgleaks'), cards: [leader(4)] },
      ],
      { kind: 'spoiler' },
    );
    expect(cards[0].card.life).toBe(4);
  });

  it('ordem dos tipos e aspas tipográficas não contam como divergência', () => {
    const { report } = resolveChain(
      [
        { source: kaizokuLike(), cards: [card('OP01-001', { types: ['A', 'B'], text: 'Your opponent’s turn.' })] },
        { source: source('optcgapi'), cards: [card('OP01-001', { types: ['B', 'A'], text: "Your opponent's turn." })] },
      ],
      { kind: 'official' },
    );
    expect(report.diffs).toEqual([]);
  });

  it('texto que o leitor entende menos não substitui o da fonte seguinte', () => {
    const { cards, report } = resolveChain(
      [
        { source: kaizokuLike(), cards: [card('OP01-002', { text: 'Gibberish the reader cannot parse at all.' })] },
        { source: source('optcgapi'), cards: [card('OP01-002', { text: '[On Play] Draw 1 card.', trigger: 'Draw 1 card.' })] },
      ],
      { kind: 'official' },
    );
    expect(cards[0].card).toMatchObject({ text: '[On Play] Draw 1 card.', trigger: 'Draw 1 card.' });
    expect(cards[0].source.id).toBe('cardkaizoku');
    expect(report.diffs.find((d) => d.field === 'text')?.used).toBe('optcgapi');
  });

  it('como fonte oficial, quem mistura spoilers só traz coleções confirmadas e promos à venda', () => {
    const layers: Layer[] = [
      {
        source: kaizokuLike(),
        cards: [card('OP17-001'), card('OP18-001'), card('P-040'), card('P-130'), card('P-100'), card('ST37-001')],
        released: new Set(['P-040']),
      },
      { source: source('optcgapi'), cards: [card('OP17-002'), card('P-100')] },
    ];
    const { cards, report } = resolveChain(layers, { kind: 'official', officialSet: (s) => s === 'ST37' });
    expect(cards.map((c) => c.card.id)).toEqual(['OP17-001', 'OP17-002', 'P-040', 'P-100', 'ST37-001']);
    expect(report.skipped).toEqual([
      { id: 'OP18-001', source: 'cardkaizoku', reason: 'coleção sem fonte oficial (vai como spoiler)' },
      { id: 'P-130', source: 'cardkaizoku', reason: 'promo ainda não lançada (vai como spoiler)' },
    ]);
  });

  it('carta sem texto em nenhuma fonte (ainda não revelada inteira) fica de fora', () => {
    const { cards, report } = resolveChain([{ source: kaizokuLike(), cards: [card('P-108', { text: undefined as unknown as string })] }], {
      kind: 'spoiler',
    });
    expect(cards).toEqual([]);
    expect(report.skipped[0]).toMatchObject({ id: 'P-108' });
  });

  it('uma fonte só: a carta sai como veio', () => {
    const c = card('OP01-003', { arts: [{ id: 'OP01-003_p1', imageUrl: 'https://x.test/p1.jpg' }], imageUrl: 'https://x.test/n.jpg', notes: ['nota'] });
    const { cards, report } = resolveChain([{ source: source('optcgapi'), cards: [c], raw: new Map([['OP01-003', { bruto: 1 }]]) }], {
      kind: 'official',
    });
    expect(cards[0].card).toEqual(c);
    expect(cards[0].raw).toEqual({ bruto: 1 });
    expect(report).toMatchObject({ filled: 0, diffs: [], skipped: [] });
  });

  it('arte com rótulo genérico ganha o estilo que outra fonte dá à mesma impressão', () => {
    const BANDAI = 'https://en.onepiece-cardgame.com/images/cardlist/card';
    const punk = card('OP09-051', {
      imageUrl: `${BANDAI}/OP09-051.png`,
      arts: [
        { id: 'OP09-051_P1', imageUrl: `${BANDAI}/OP09-051_p1.png`, label: 'Parallel' },
        { id: 'OP09-051_P2', imageUrl: `${BANDAI}/OP09-051_p2.png`, label: 'Parallel' },
        { id: 'OP09-051_P3', imageUrl: `${BANDAI}/OP09-051_p3.png`, label: 'SP' },
        { id: 'OP09-051_P6', imageUrl: `${BANDAI}/OP09-051_p6.png`, label: 'Parallel' },
      ],
    });
    const api = card('OP09-051', {
      imageUrl: 'https://api.test/OP09-051.jpg',
      arts: [
        { id: 'OP09-051_p1', imageUrl: 'https://api.test/OP09-051_p1.jpg', label: 'Alternate Art' },
        { id: 'OP09-051_p2', imageUrl: 'https://api.test/OP09-051_p2.jpg', label: 'Alternate Art · Manga' },
        // Rótulo específico não é trocado; nome de coleção não é estilo.
        { id: 'OP09-051_p3', imageUrl: 'https://api.test/OP09-051_p3.jpg', label: 'Wanted Poster' },
        { id: 'OP09-051_p6', imageUrl: 'https://api.test/OP09-051_p6.jpg', label: 'Starter Deck 25: BLUE Buggy' },
      ],
    });
    const { cards } = resolveChain(
      [
        { source: source('punkrecords'), cards: [punk] },
        { source: source('optcgapi'), cards: [api] },
      ],
      { kind: 'official' },
    );
    expect(cards[0].card.arts?.map((a) => `${a.id}=${a.label}`)).toEqual(['OP09-051_P1=Parallel', 'OP09-051_P2=Manga', 'OP09-051_P3=SP', 'OP09-051_P6=Parallel']);
    expect(cards[0].card.arts?.[1].imageUrl).toBe(`${BANDAI}/OP09-051_p2.png`);
  });

  it('relatório de divergências: uma seção por importação no mesmo arquivo', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'diff-')), 'card-source-diff.json');
    const report = { bySet: {}, filled: 0, diffs: [], skipped: [] };
    saveDiffReport('official', [source('a'), source('b')], report, path);
    saveDiffReport('spoiler:OP18', [source('a')], report, path);
    const saved = JSON.parse(readFileSync(path, 'utf8'));
    expect(Object.keys(saved)).toEqual(['official', 'spoiler:OP18']);
    expect(saved.official.chain).toEqual(['a', 'b']);
  });
});

// Linhas no formato do Punk Records (uma por impressão), com os pacotes do packs.json.
const PUNK = 'https://punk.test';
const punkPacks: Record<string, PunkPack> = {
  '569001': { id: '569001', raw_title: 'STARTER DECK -Straw Hat Crew- [ST-01]', title_parts: { prefix: 'STARTER DECK', title: 'Straw Hat Crew', label: 'ST-01' } },
  '569101': { id: '569101', raw_title: 'BOOSTER PACK -ROMANCE DAWN- [OP-01]', title_parts: { prefix: 'BOOSTER PACK', title: 'ROMANCE DAWN', label: 'OP-01' } },
  '569301': { id: '569301', raw_title: 'PREMIUM BOOSTER -ONE PIECE CARD THE BEST- [PRB-01]', title_parts: { prefix: 'PREMIUM BOOSTER', title: 'ONE PIECE CARD THE BEST', label: 'PRB-01' } },
  '569801': { id: '569801', raw_title: 'Other Product Card', title_parts: { prefix: null, title: 'Other Product Card', label: null } },
  '569901': { id: '569901', raw_title: 'Promotion card', title_parts: { prefix: null, title: 'Promotion card', label: null } },
};
const pk = (id: string, pack_id: string, extra: Partial<PunkCard> = {}): PunkCard => ({
  id,
  pack_id,
  name: 'Nami',
  rarity: 'Rare',
  category: 'Character',
  img_full_url: `https://en.onepiece-cardgame.com/images/cardlist/card/${id}.png`,
  colors: ['Red'],
  cost: 1,
  attributes: ['Special'],
  power: 2000,
  counter: 1000,
  types: ['Straw Hat Crew'],
  effect: '[On Play] Look at 5 cards from the top of your deck; reveal up to 1 {Straw Hat Crew} type card other than [Nami] and add it to your hand.',
  trigger: null,
  block_number: 1,
  ...extra,
});
const punkRows: PunkCard[] = [
  pk('OP01-016', '569101'),
  pk('OP01-016_p1', '569101'), // Parallel da mesma coleção
  pk('OP01-016_p2', '569801'), // outro produto
  pk('OP01-016_p3', '569301', { rarity: 'Special' }), // SP no Premium Booster
  pk('OP01-016_r1', '569001'), // reimpressão: mesma ilustração
  pk('OP01-001', '569101', { name: 'Roronoa Zoro', rarity: 'Leader', category: 'Leader', cost: 5, power: 5000, counter: null, attributes: ['Slash'], effect: '[DON!! x1] [Your Turn] All of your Characters gain +1000 power.' }),
  pk('OP01-006', '569101', { name: 'Otama', cost: 1, power: null, counter: 2000, effect: '[On Play] Give up to 1 of your opponent\'s Characters −2000 power during this turn.' }),
  pk('OP01-009', '569101', { name: 'Gum-Gum Pistol', category: 'Event', cost: null, power: null, counter: null, attributes: [], effect: '[Main] K.O. up to 1 of your opponent\'s Characters with 3000 power or less. [Trigger] Play this card.' }),
  pk('P-001', '569901', { name: 'Monkey.D.Luffy', rarity: 'Promo', cost: 6, power: 7000, counter: null, attributes: ['Strike'], effect: '[DON!! x2] This Character gains [Rush].' }),
  pk('EB01-003_p2', '569901', { rarity: 'Promo' }), // promo de carta de outra coleção, sem a carta base
  pk('ST01-001', '569001', { name: 'Monkey.D.Luffy', rarity: 'Leader', category: 'Leader', cost: 5, power: 5000, counter: null, effect: '[Activate: Main] [Once Per Turn] Give this Leader or 1 of your Characters up to 1 rested DON!! card.' }),
  pk('OP01-016', '569901'), // linha repetida: vale a primeira
  pk('OP01-999', '569101', { category: 'Don' }),
];
const punkRoutes = (rows = punkRows, lang = 'english') => {
  const routes: Record<string, unknown> = { [punkRecordsPacksUrl(PUNK, lang)]: punkPacks };
  for (const id of Object.keys(punkPacks)) routes[punkRecordsPackUrl(PUNK, lang, id)] = rows.filter((r) => r.pack_id === id);
  return routes;
};

describe('Punk Records: mapeamento', () => {
  it('texto no padrão do motor: custo ➁, <Slash> e ＜Slash＞, menos e aspas tipográficas, opções com "-" e "-" de carta sem efeito', () => {
    expect(normalizePunkText('[Activate: Main] ➁ (You may rest…): Give −2000 power to a ＜Strike＞ or <Slash> attribute Character that isn’t “rested”.')).toBe(
      '[Activate: Main] ② (You may rest…): Give -2000 power to a "Strike" or "Slash" attribute Character that isn\'t "rested".',
    );
    expect(normalizePunkText('[On Play] Your opponent chooses one: - Trash 1 card from the top of your opponent\'s Life cards. - Add 1 card from the top of your deck to the top of your Life cards.')).toBe(
      '[On Play] Your opponent chooses one: • Trash 1 card from the top of your opponent\'s Life cards. • Add 1 card from the top of your deck to the top of your Life cards.',
    );
    expect(normalizePunkText('-')).toBe('');
    expect(normalizePunkText(null)).toBe('');
  });

  it('Líder com a Vida no custo, raridade por sigla, null que é 0, atributo Unknown fora, [Trigger] separado do efeito', () => {
    const zoro = mapPunkCard(punkRows[5])!;
    expect(zoro).toMatchObject({ id: 'OP01-001', category: 'leader', life: 5, cost: undefined, power: 5000, counter: undefined, rarity: 'L', set: 'OP01', colors: ['red'] });
    expect(mapPunkCard(punkRows[6])).toMatchObject({ id: 'OP01-006', power: 0, counter: 2000, text: "[On Play] Give up to 1 of your opponent's Characters -2000 power during this turn." });
    expect(mapPunkCard(punkRows[7])).toMatchObject({ id: 'OP01-009', category: 'event', cost: 0, power: undefined, text: "[Main] K.O. up to 1 of your opponent's Characters with 3000 power or less.", trigger: 'Play this card.' });
    expect(mapPunkCard(pk('OP01-010', '569101', { trigger: '[Trigger] Draw 1 card.', effect: '[Main] Draw 1 card. [Trigger] Draw 1 card.', attributes: ['Unknown', 'Strike'], rarity: 'SuperRare' }))).toMatchObject({
      text: '[Main] Draw 1 card.',
      trigger: 'Draw 1 card.',
      attributes: ['Strike'],
      rarity: 'SR',
    });
    expect(mapPunkCard(pk('OP01-121', '569101', { effect: "Also treat this card's name as [Kouzuki Oden] according to the rules. [Double Attack]", rarity: 'SecretRare' }))).toMatchObject({ aliases: ['Kouzuki Oden'], rarity: 'SEC' });
    expect(mapPunkCard(pk('ST11-005', '569011', { types: ['音楽', 'FILM'] }))!.types).toEqual(['Music', 'FILM']);
    expect(mapPunkCard(pk('OP01-999', '569101', { category: 'Don' }))).toBeNull();
    expect(mapPunkCard(pk('nada', '569101'))).toBeNull();
    expect(mapPunkCard(punkRows[8])).toMatchObject({ id: 'P-001', set: 'P', rarity: 'PR', imageUrl: 'https://en.onepiece-cardgame.com/images/cardlist/card/P-001.png' });
  });

  it('junta as impressões em artes com rótulo: Parallel, SP, outro produto; reimpressão e linha repetida ficam de fora', () => {
    const packs = packsOf(punkPacks);
    const { cards, raw, artOnly, ignored } = mapPunkRows(punkRows, packs);
    const nami = cards.find((c) => c.id === 'OP01-016')!;
    expect(nami.imageUrl).toBe('https://en.onepiece-cardgame.com/images/cardlist/card/OP01-016.png');
    expect(nami.arts).toEqual([
      { id: 'OP01-016_P1', imageUrl: 'https://en.onepiece-cardgame.com/images/cardlist/card/OP01-016_p1.png', label: 'Parallel' },
      { id: 'OP01-016_P2', imageUrl: 'https://en.onepiece-cardgame.com/images/cardlist/card/OP01-016_p2.png', label: 'Other Product Card' },
      { id: 'OP01-016_P3', imageUrl: 'https://en.onepiece-cardgame.com/images/cardlist/card/OP01-016_p3.png', label: 'SP' },
    ]);
    expect((raw.get('OP01-016') as { prints: string[] }).prints).toEqual(['OP01-016_p1', 'OP01-016_p2', 'OP01-016_p3', 'OP01-016_r1']);
    // A promo sem a impressão base vira carta só de artes (artOnly); o DON!! é ignorado.
    expect(cards.map((c) => c.id).sort()).toEqual(['EB01-003', 'OP01-001', 'OP01-006', 'OP01-009', 'OP01-016', 'P-001', 'ST01-001']);
    expect([...artOnly]).toEqual(['EB01-003']);
    expect(cards.find((c) => c.id === 'EB01-003')!.arts).toEqual([
      { id: 'EB01-003_P2', imageUrl: 'https://en.onepiece-cardgame.com/images/cardlist/card/EB01-003_p2.png', label: 'Promo' },
    ]);
    expect(ignored).toBe(1);
    // Pedindo só promocionais, as impressões de cartas de coleção também só somam artes, como na optcgapi.
    const promos = mapPunkRows(punkRows.filter((r) => r.pack_id === '569901' || r.pack_id === '569801'), packs, ['P']);
    expect(promos.cards.map((c) => c.id).sort()).toEqual(['EB01-003', 'OP01-016', 'P-001']);
    expect([...promos.artOnly].sort()).toEqual(['EB01-003', 'OP01-016']);
    expect(promos.cards.find((c) => c.id === 'OP01-016')!.arts?.map((a) => `${a.id}=${a.label}`)).toEqual(['OP01-016_P2=Other Product Card', 'OP01-016=Promo']);
  });

  it('coleções pedidas viram pacotes: ST01, op-01 e P (Promotion card + Other Product Card)', () => {
    const packs = packsOf(punkPacks);
    expect(selectPacks(packs, ['ST01', 'op-01']).map((p) => p.id)).toEqual(['569001', '569101']);
    expect(selectPacks(packs, ['P']).map((p) => p.id)).toEqual(['569801', '569901']);
    expect(selectPacks(packs, ['OP-99'])).toEqual([]);
    expect(selectPacks(packs).length).toBe(5);
    expect(packsOf(Object.values(punkPacks)).size).toBe(5);
  });

  it('baixa packs.json e um arquivo por pacote pedido; outro idioma muda o caminho', async () => {
    const net = fakeNet(punkRoutes());
    const bodies: string[] = [];
    const src = punkrecordsSource({ fetchJson: net.fetchJson, base: `${PUNK}/`, onBody: (l, n) => bodies.push(`${l}: ${n}`) });
    expect(src).toMatchObject({ id: 'punkrecords', host: 'github.com/buhbbl/punk-records' });
    const got = (await src.fetch({ sets: ['OP-01', 'P'] })) as { cards: CardData[]; artOnly?: Set<string>; ignored?: number };
    expect(net.calls).toEqual([punkRecordsPacksUrl(PUNK, 'english'), punkRecordsPackUrl(PUNK, 'english', '569101'), punkRecordsPackUrl(PUNK, 'english', '569801'), punkRecordsPackUrl(PUNK, 'english', '569901')]);
    expect(bodies).toHaveLength(3);
    expect(got.cards.map((c) => c.id).sort()).toEqual(['EB01-003', 'OP01-001', 'OP01-006', 'OP01-009', 'OP01-016', 'P-001']);
    // A arte do "Other Product Card" veio junto, porque a carta base está em OP-01; a do PRB-01 não foi baixada.
    expect(got.cards.find((c) => c.id === 'OP01-016')!.arts?.map((a) => a.label)).toEqual(['Parallel', 'Other Product Card']);
    expect([...(got.artOnly ?? [])]).toEqual(['EB01-003']);
    expect(got.ignored).toBe(1);

    const jp = fakeNet(punkRoutes(punkRows, 'japanese'));
    await punkrecordsSource({ fetchJson: jp.fetchJson, base: PUNK, lang: 'japanese' }).fetch({ sets: ['ST-01'] });
    expect(jp.calls).toEqual([punkRecordsPacksUrl(PUNK, 'japanese'), punkRecordsPackUrl(PUNK, 'japanese', '569001')]);

    await expect(punkrecordsSource({ fetchJson: fakeNet({}).fetchJson, base: PUNK }).fetch({})).rejects.toThrow(/404/);
  });

  it('na frente da optcgapi na cadeia: vence nos dados, a optcgapi completa o que faltar', () => {
    const packs = packsOf(punkPacks);
    const punk = mapPunkRows(punkRows, packs);
    const layers: Layer[] = [
      { source: source('punkrecords'), cards: punk.cards, raw: punk.raw },
      { source: source('optcgapi'), cards: [card('OP01-016', { name: 'Nami', cost: 1, counter: 1000, text: punk.cards.find((c) => c.id === 'OP01-016')!.text, imageUrl: 'https://optcgapi.com/media/static/Card_Images/OP01-016.jpg' })] },
    ];
    const { cards, report } = resolveChain(layers, { kind: 'official' });
    const nami = cards.find((r) => r.card.id === 'OP01-016')!;
    expect(nami.source.id).toBe('punkrecords');
    expect(nami.card.imageUrl).toBe('https://en.onepiece-cardgame.com/images/cardlist/card/OP01-016.png');
    expect(nami.card.arts).toHaveLength(3);
    expect(report.bySet.OP01).toEqual({ punkrecords: 4 });
  });
});

describe('CARD_SOURCES e SPOILER_SOURCES', () => {
  it('padrão: optcgapi e optcgleaks', () => {
    expect(chainNames('official', {})).toEqual({ names: ['optcgapi'], warnings: [] });
    expect(chainNames('spoiler', {})).toEqual({ names: ['optcgleaks'], warnings: [] });
  });

  it('lê a ordem, ignora repetidas e avisa as desconhecidas, as previstas e as do tipo errado', () => {
    expect(chainNames('official', { CARD_SOURCES: 'Cardkaizoku, optcgapi,cardkaizoku' }).names).toEqual(['cardkaizoku', 'optcgapi']);
    expect(chainNames('official', { CARD_SOURCES: 'punkrecords,optcgapi' }).names).toEqual(['punkrecords', 'optcgapi']);
    expect(chainNames('spoiler', { SPOILER_SOURCES: 'punkrecords,optcgleaks' })).toMatchObject({ names: ['optcgleaks'], warnings: ['SPOILER_SOURCES=punkrecords,optcgleaks', 'punkrecords: não serve para SPOILER_SOURCES'] });
    const r = chainNames('official', { CARD_SOURCES: 'sweetapp,cardkaizoku,optcgleaks,xyz' });
    expect(r.names).toEqual(['cardkaizoku']);
    expect(r.warnings).toEqual([
      'CARD_SOURCES=sweetapp,cardkaizoku,optcgleaks,xyz',
      'sweetapp: fonte ainda não disponível',
      'optcgleaks: não serve para CARD_SOURCES',
      'xyz: fonte desconhecida',
    ]);
    // Nenhuma válida: vale o padrão.
    expect(chainNames('spoiler', { SPOILER_SOURCES: 'optcgapi' }).names).toEqual(['optcgleaks']);
    // O optcg.gg (só imagens) entra só quando é pedido, e só nos spoilers.
    expect(chainNames('spoiler', { SPOILER_SOURCES: 'cardkaizoku,optcgleaks,optcggg' })).toEqual({ names: ['cardkaizoku', 'optcgleaks', 'optcggg'], warnings: [] });
    expect(chainNames('official', { CARD_SOURCES: 'optcgapi,optcggg' }).warnings).toContain('optcggg: não serve para CARD_SOURCES');
  });

  it('promocionais da optcgapi ficam em /allPromos/', () => {
    expect(apiEndpoints(BASE, ['P', 'OP-01', 'ST01'])).toEqual([`${BASE}/allPromos/`, `${BASE}/sets/OP-01/`, `${BASE}/decks/ST-01/`]);
  });
});

// Amostra real de https://images.optcgleaks.com/<set>/<set>.json
const leaks = JSON.parse(readFileSync(join(__dirname, 'fixtures/optcgleaks-sample.json'), 'utf8'));

function feedDir(files: Record<string, object>) {
  const dir = mkdtempSync(join(tmpdir(), 'feed-'));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(body));
  return dir;
}

describe('spoilers pela cadeia Cardkaizoku > optcgleaks', () => {
  const rows = [
    kz('EB05-010', { cardName: 'Nico Robin', cardType: 'LEADER', cost: '', power: '5000', counter: '', color: 'Green/Yellow', feature: 'Straw Hat Crew', text: '[Activate: Main] [Once Per Turn] Draw 1 card.' }),
    kz('EB05-099', { cardName: 'Só no Cardkaizoku' }),
    kz('P-130', { cardName: 'Monkey.D.Garp' }),
    kz('P-100', { cardName: 'Marshall.D.Teach', products: [{ productID: 1 }] }),
  ];
  const chain = (net: ReturnType<typeof fakeNet>) => [cardkaizokuSource(net.fetchJson), optcgleaksSource(net.fetchJson)];

  it('junta as fontes, marca de onde veio cada carta e completa a Vida e a imagem', async () => {
    const db = openDb(':memory:');
    const net = fakeNet({ ...kaizokuRoutes(rows), [optcgLeaksDataUrl('EB05')]: leaks.eb05 });
    const dir = feedDir({ 'eb05.json': { set: 'EB05', feed: true } });
    const r = await refreshSpoilerFeeds(db, dir, { chain: chain(net) });
    expect(r.errors).toEqual([]);
    expect(pendingSpoilers(db)).toEqual(['EB05-010', 'EB05-016', 'EB05-056', 'EB05-099']);
    const [robin, only] = getCards(db, ['EB05-010', 'EB05-099']);
    expect(robin).toMatchObject({
      name: 'Nico Robin',
      text: '[Activate: Main] [Once Per Turn] Draw 1 card.',
      life: 4,
      imageUrl: 'https://images.optcgleaks.com/eb05/images/eb05-010_v2.webp',
      spoiler: { source: 'cardkaizoku.com', url: 'https://www.cardkaizoku.com/spoilers' },
    });
    expect(only.spoiler?.source).toBe('cardkaizoku.com');
    expect(only.imageUrl).toBeUndefined();
    expect(getCards(db, ['EB05-016'])[0].spoiler?.source).toBe('optcgleaks.com');
  });

  it('as artes alternativas vêm da fonte da imagem e não se perdem com ela fora do ar', async () => {
    const db = openDb(':memory:');
    upsertCards(db, [card('OP01-016', { name: 'Nami', imageUrl: 'https://optcgapi.test/OP01-016.jpg' })], { provisional: false, source: 'api:test' });
    const dir = feedDir({ 'eb05.json': { set: 'EB05', feed: true } });
    const r = await refreshSpoilerFeeds(db, dir, { chain: chain(fakeNet({ ...kaizokuRoutes(rows), [optcgLeaksDataUrl('EB05')]: leaks.eb05 })) });
    expect(r.sets).toEqual([{ set: 'EB05', written: 4, removed: 0, arts: { cards: 1, added: 1, removed: 0 } }]);
    // A carta é a do Cardkaizoku; a imagem e as artes, do optcgleaks.
    const artIds = () => getCards(db, ['EB05-010', 'OP01-016']).map((c) => c.arts?.map((a) => a.id));
    expect(getCards(db, ['EB05-010'])[0].spoiler?.source).toBe('cardkaizoku.com');
    expect(artIds()).toEqual([['eb05-010a'], ['op01-016sp_v2']]);
    const down = fakeNet({ ...kaizokuRoutes(rows), [optcgLeaksDataUrl('EB05')]: new Error('ECONNRESET') });
    await refreshSpoilerFeeds(db, dir, { chain: chain(down) });
    expect(artIds()).toEqual([['eb05-010a'], ['op01-016sp_v2']]);
  });

  it('no lançamento, a carta antiga reimpressa (SP) não faz as outras fontes regravarem a coleção dela', async () => {
    const db = openDb(':memory:');
    // Coleção antiga já oficial, com imagem (a da optcgapi) e arte.
    const old = [card('OP01-016', { name: 'Nami', imageUrl: 'https://optcgapi.test/OP01-016.jpg' }), card('OP01-017', { name: 'Usopp', imageUrl: 'https://optcgapi.test/OP01-017.jpg' })];
    upsertCards(db, old, { provisional: false, source: 'api:optcgapi.test' });
    const row = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
      card_set_id: id, card_image_id: id, card_name: name, set_id: 'EB-05', card_type: 'Character', card_color: 'Red', card_cost: '1', card_power: '2000',
      counter_amount: '1000', sub_types: 'Alabasta', card_text: '[On Play] Draw 1 card.', card_image: `https://optcgapi.test/${id}.jpg`, ...extra,
    });
    const net = fakeNet({
      // O Cardkaizoku tem a coleção nova e a antiga (sem imagens, com o texto dele).
      ...kaizokuRoutes([kz('EB05-099', { cardName: 'Nova' }), kz('OP01-016', { cardName: 'Nami', text: 'Texto do Cardkaizoku.' }), kz('OP01-017', { cardName: 'Usopp', text: 'Texto do Cardkaizoku.' })]),
      [optcgLeaksDataUrl('EB05')]: leaks.eb05,
      [`${BASE}/allSets/`]: [{ set_id: 'EB-05' }],
      [`${BASE}/allDecks/`]: [],
      [`${BASE}/sets/EB-05/`]: [row('EB05-099', 'Nova'), row('OP01-016', 'Nami (OP01-016) (SP)', { card_image_id: 'OP01-016_p4', card_image: 'https://optcgapi.test/OP01-016_p4.jpg' })],
    });
    const dir = feedDir({ 'eb05.json': { set: 'EB05', feed: true } });
    await refreshSpoilerFeeds(db, dir, { chain: chain(net) });
    const r = await syncSpoilers(db, { base: BASE, fetchJson: net.fetchJson, chain: [cardkaizokuSource(net.fetchJson), source('optcgapi')] });
    expect(r.errors).toEqual([]);
    expect(r.official).toContain('EB05-099');
    const [nami, usopp] = getCards(db, ['OP01-016', 'OP01-017']);
    // A coleção antiga fica como estava (imagem e texto); a Nami só ganha a arte oficial, no lugar da do site.
    expect(usopp).toMatchObject({ imageUrl: 'https://optcgapi.test/OP01-017.jpg', text: '[On Play] Draw 1 card.' });
    expect(nami).toMatchObject({ imageUrl: 'https://optcgapi.test/OP01-016.jpg', text: '[On Play] Draw 1 card.' });
    expect(nami.arts).toEqual([{ id: 'OP01-016_p4', imageUrl: 'https://optcgapi.test/OP01-016_p4.jpg', label: 'SP' }]);
  });

  it('com uma fonte fora do ar, grava o que veio e não apaga nada', async () => {
    const db = openDb(':memory:');
    const dir = feedDir({ 'eb05.json': { set: 'EB05', feed: true } });
    await refreshSpoilerFeeds(db, dir, { chain: chain(fakeNet({ ...kaizokuRoutes(rows), [optcgLeaksDataUrl('EB05')]: leaks.eb05 })) });
    const down = fakeNet({ ...kaizokuRoutes(rows), [optcgLeaksDataUrl('EB05')]: new Error('ECONNRESET') });
    const r = await refreshSpoilerFeeds(db, dir, { chain: chain(down) });
    expect(r.errors).toEqual(['optcgleaks: ECONNRESET']);
    expect(r.sets).toEqual([{ set: 'EB05', written: 2, removed: 0 }]);
    expect(pendingSpoilers(db)).toHaveLength(4);
  });

  it('promocionais anunciadas: as oficiais do banco não viram spoiler; coleção que a fonte não tem não é erro', async () => {
    const db = openDb(':memory:');
    upsertCards(db, [card('P-100', { name: 'Marshall.D.Teach' })], { provisional: false, source: 'api:test' });
    const net = fakeNet(kaizokuRoutes(rows));
    const dir = feedDir({ 'p.json': { set: 'P', feed: true }, 'st37.json': { set: 'ST37', feed: true } });
    const r = await refreshSpoilerFeeds(db, dir, { chain: chain(net) });
    expect(r).toEqual({ sets: [{ set: 'P', written: 1, removed: 0 }], errors: [] });
    expect(pendingSpoilers(db)).toEqual(['P-130']);
    expect(getCards(db, ['P-100'])[0].provisional).toBe(false);
    expect(net.calls).not.toContain(optcgLeaksDataUrl('P'));
  });

  it('promo anunciada vira oficial quando aparece em /allPromos/ (ou fica à venda), com os dados da cadeia', async () => {
    const db = openDb(':memory:');
    const net = fakeNet({
      ...kaizokuRoutes(rows),
      [`${BASE}/allSets/`]: [],
      [`${BASE}/allDecks/`]: [],
      [`${BASE}/allPromos/`]: [
        {
          card_set_id: 'P-130',
          card_image_id: 'P-130',
          card_name: 'Monkey.D.Garp',
          set_id: 'P',
          card_type: 'Character',
          card_color: 'Red',
          card_cost: '1',
          card_power: '3000',
          counter_amount: '1000',
          sub_types: 'Navy',
          card_text: '[On Play] Draw 1 crad.',
          card_image: 'https://optcgapi.test/P-130.jpg',
        },
      ],
    });
    const dir = feedDir({ 'p.json': { set: 'P', feed: true } });
    await refreshSpoilerFeeds(db, dir, { chain: chain(net) });
    // P-100 já está à venda, mas a busca de spoilers não confirma lançamento: fica para a troca pelas oficiais.
    expect(pendingSpoilers(db)).toEqual(['P-100', 'P-130']);
    const r = await syncSpoilers(db, { base: BASE, fetchJson: net.fetchJson, chain: [cardkaizokuSource(net.fetchJson)] });
    // P-130 apareceu na API; P-100 o Cardkaizoku dá como à venda.
    expect(r).toMatchObject({ official: ['P-100', 'P-130'], imported: 2, errors: [] });
    const [garp] = getCards(db, ['P-130']);
    expect(garp).toMatchObject({
      provisional: false,
      text: '[On Play] Draw 1 card.',
      power: 3000,
      imageUrl: 'https://optcgapi.test/P-130.jpg',
    });
    expect(garp.spoiler).toBeUndefined();
  });
});

describe('optcg.gg: fonte só de imagens dos spoilers', () => {
  const GG = 'https://image.optcg.gg/images/spoilers';
  const gg = (card_code: string, extra: Partial<OptcgGgSpoiler> & Record<string, unknown> = {}) => ({
    id: `uuid-${card_code}`,
    card_code,
    name: 'Karoo',
    rarity: 'C',
    set_code: card_code.split('-')[0],
    image_url: `${GG}/${card_code.split('-')[0]}/uuid-${card_code}.png`,
    source_image_url: null,
    is_published: true,
    details: { color: 'Red', card_type: 'Character', cost: 9, power: 9000, traits: [], effect: null },
    ...extra,
  });
  /** A página como o site a manda: os dados do Next.js em trechos, cortados em qualquer ponto. */
  const page = (sets: Array<{ setCode: string; spoilers: object[] }>) => {
    const data = `5:["$","$La",null,{"children":[["$","$L14",null,${JSON.stringify({ sets })}]]}]\n`;
    const cut = Math.floor(data.length / 2);
    const chunk = (part: string) => `<script>self.__next_f.push([1,${JSON.stringify(part)}])</script>`;
    return `<html><body><h1>Spoilers</h1>${chunk('0:{"P":null}\n')}${chunk(data.slice(0, cut))}${chunk(data.slice(cut))}</body></html>`;
  };
  const fakeText = (routes: Record<string, string | Error>) => {
    const calls: string[] = [];
    const fetchText = async (url: string) => {
      calls.push(url);
      const body = routes[url];
      if (body instanceof Error) throw body;
      if (body === undefined) throw new Error(`${url} respondeu 404`);
      return body;
    };
    return { fetchText, calls };
  };

  it('lê as listas da página: nomes com aspas e colchetes, trechos cortados no meio', () => {
    const html = page([
      { setCode: 'EB06', spoilers: [gg('EB06-003', { name: 'Shanks' }), gg('EB06-016', { name: 'Kuro "of a Hundred Plans" [x]}' })] },
      { setCode: 'P', spoilers: [gg('P-160', { name: 'Mr.Prince' })] },
    ]);
    expect(parseOptcgGgSpoilers(html).map((r) => [r.card_code, r.name])).toEqual([['EB06-003', 'Shanks'], ['EB06-016', 'Kuro "of a Hundred Plans" [x]}'], ['P-160', 'Mr.Prince']]);
    expect(parseOptcgGgSpoilers('<html><body>Fora do ar</body></html>')).toEqual([]);
  });

  it('só vale carta com número, publicada e com imagem do próprio site', () => {
    expect(mapOptcgGgSpoiler(gg('eb06-003', { name: 'Shanks' }))).toMatchObject({ id: 'EB06-003', name: 'Shanks', set: 'EB06', imageUrl: `${GG}/eb06/uuid-eb06-003.png` });
    expect(mapOptcgGgSpoiler(gg('P-160'))).toMatchObject({ id: 'P-160', set: 'P' });
    // Carta ainda sem número (o site a lista como "WT100"), rascunho, sem imagem e imagem de outro endereço.
    expect(mapOptcgGgSpoiler(gg('WT100'))).toBeNull();
    expect(mapOptcgGgSpoiler(gg('EB06-003', { is_published: false }))).toBeNull();
    expect(mapOptcgGgSpoiler(gg('EB06-003', { image_url: null }))).toBeNull();
    expect(mapOptcgGgSpoiler(gg('EB06-003', { image_url: 'https://outro.test/EB06-003.png' }))).toBeNull();
    expect(mapOptcgGgSpoiler(gg('EB06-003', { image_url: `${GG}/EB06/../segredo.png` }))).toBeNull();
    // Os dados da carta (custo, cor, efeito) não são usados.
    expect(mapOptcgGgSpoiler(gg('EB06-003'))).not.toHaveProperty('cost');
    expect(proxiedImageUrl(`${GG}/EB06/uuid-EB06-003.png`)).toBe('/card-img/optcggg/EB06/uuid-EB06-003.png');
  });

  it('baixa a página uma vez por rodada e separa por coleção; página sem a lista é erro', async () => {
    const net = fakeText({ [optcgGgSpoilersUrl]: page([{ setCode: 'EB06', spoilers: [gg('EB06-003'), gg('EB06-003', { image_url: `${GG}/EB06/repetida.png` })] }, { setCode: 'P', spoilers: [gg('P-160')] }]) });
    const src = optcgggSource(net.fetchText);
    expect(src).toMatchObject({ id: 'optcggg', host: 'optcg.gg', imagesOnly: true });
    expect((await src.fetch({ sets: ['EB06'] })).cards.map((c) => [c.id, c.imageUrl])).toEqual([['EB06-003', `${GG}/EB06/uuid-EB06-003.png`]]);
    expect((await src.fetch({ sets: ['P'] })).cards.map((c) => c.id)).toEqual(['P-160']);
    expect((await src.fetch({ sets: ['ST37'] })).cards).toEqual([]);
    expect(net.calls).toEqual([optcgGgSpoilersUrl]);
    await expect(optcgggSource(fakeText({ [optcgGgSpoilersUrl]: '<html>Em manutenção</html>' }).fetchText).fetch({ sets: ['EB06'] })).rejects.toThrow('página sem a lista de spoilers');
  });

  it('na cadeia: dá a imagem a quem não tem, não mexe nos dados e não traz carta sozinha', () => {
    const layers: Layer[] = [
      { source: kaizokuLike(), cards: [card('EB06-003', { name: 'Shanks', cost: 7 }), card('EB06-001', { name: 'Luffy' })] },
      { source: source('optcgleaks'), cards: [card('EB06-001', { name: 'Luffy', imageUrl: 'https://images.optcgleaks.com/eb06/images/eb06-001.webp' })] },
      {
        source: source('optcggg', { imagesOnly: true }),
        cards: [
          card('EB06-003', { name: 'SHANKS (JP)', cost: 9, colors: ['blue'], text: 'Outro texto.', imageUrl: `${GG}/EB06/a.png` }),
          card('EB06-001', { imageUrl: `${GG}/EB06/b.png` }),
          card('EB06-099', { imageUrl: `${GG}/EB06/c.png` }),
        ],
      },
    ];
    const { cards, report } = resolveChain(layers, { kind: 'spoiler' });
    expect(cards.map((r) => [r.card.id, r.source.id, r.card.imageUrl])).toEqual([
      // A primeira fonte com imagem vence: o optcgleaks na frente do optcg.gg.
      ['EB06-001', 'cardkaizoku', 'https://images.optcgleaks.com/eb06/images/eb06-001.webp'],
      ['EB06-003', 'cardkaizoku', `${GG}/EB06/a.png`],
    ]);
    // Custo e cor são campos fracos do Cardkaizoku, mas o optcg.gg não os completa nem diverge.
    expect(cards[1].card).toMatchObject({ name: 'Shanks', cost: 7, colors: ['red'], text: '[On Play] Draw 1 card.' });
    expect(report.diffs).toEqual([]);
    expect(report.skipped).toEqual([{ id: 'EB06-099', source: 'optcggg', reason: 'só a imagem (nenhuma fonte de dados tem a carta)' }]);
    expect(report.bySet).toEqual({ EB06: { cardkaizoku: 2 } });
  });

  describe('na busca dos spoilers (Cardkaizoku > optcgleaks > optcg.gg)', () => {
    const rows = [kz('EB05-010', { cardName: 'Nico Robin' }), kz('EB05-099', { cardName: 'Só no Cardkaizoku' }), kz('EB05-098', { cardName: 'Texto errado no site', text: '[On Play] Draw 2 cards.' })];
    const ggPage = page([{ setCode: 'EB05', spoilers: [gg('EB05-010'), gg('EB05-099'), gg('EB05-098'), gg('EB05-077')] }]);
    const written = { id: 'EB05-098', name: 'Escrita à mão', category: 'character', colors: ['red'], cost: 1, power: 2000, text: '[On Play] Draw 1 card.' };
    const files = { 'eb05.json': { set: 'EB05', feed: true, cards: [written] } };
    const chain = (ggBody: string | Error) => {
      const net = fakeNet({ ...kaizokuRoutes(rows), [optcgLeaksDataUrl('EB05')]: leaks.eb05 });
      return [cardkaizokuSource(net.fetchJson), optcgleaksSource(net.fetchJson), optcgggSource(fakeText({ [optcgGgSpoilersUrl]: ggBody }).fetchText)];
    };
    const imageOf = (db: ReturnType<typeof openDb>, id: string) => getCards(db, [id])[0]?.imageUrl;

    it('a carta sem imagem ganha a do optcg.gg; a que já tem a do optcgleaks fica com ela', async () => {
      const db = openDb(':memory:');
      const dir = feedDir(files);
      seedSpoilers(db, dir);
      const r = await refreshSpoilerFeeds(db, dir, { chain: chain(ggPage) });
      expect(r.errors).toEqual([]);
      expect(imageOf(db, 'EB05-099')).toBe(`${GG}/EB05/uuid-EB05-099.png`);
      expect(imageOf(db, 'EB05-010')).toBe('https://images.optcgleaks.com/eb05/images/eb05-010_v2.webp');
      // A carta continua sendo a do Cardkaizoku (dados e crédito); a que só o optcg.gg tem não entra.
      expect(getCards(db, ['EB05-099'])[0]).toMatchObject({ name: 'Só no Cardkaizoku', cost: 1, colors: ['red'], spoiler: { source: 'cardkaizoku.com' } });
      expect(pendingSpoilers(db)).not.toContain('EB05-077');
    });

    it('a carta escrita à mão continua com os dados do arquivo e ganha a imagem, que não se perde ao reiniciar', async () => {
      const db = openDb(':memory:');
      const dir = feedDir(files);
      seedSpoilers(db, dir);
      expect(imageOf(db, 'EB05-098')).toBeUndefined();
      await refreshSpoilerFeeds(db, dir, { chain: chain(ggPage) });
      expect(getCards(db, ['EB05-098'])[0]).toMatchObject({ name: 'Escrita à mão', text: '[On Play] Draw 1 card.', imageUrl: `${GG}/EB05/uuid-EB05-098.png` });
      // Ao subir de novo, o arquivo (sem imagem) é gravado antes da busca: a imagem fica.
      expect(seedSpoilers(db, dir)).toMatchObject({ written: 1, removed: 0 });
      expect(getCards(db, ['EB05-098'])[0]).toMatchObject({ name: 'Escrita à mão', imageUrl: `${GG}/EB05/uuid-EB05-098.png` });
    });

    it('com o optcg.gg fora do ar (ou a página mudada), as imagens que ele deu ficam e o erro aparece', async () => {
      const db = openDb(':memory:');
      const dir = feedDir(files);
      seedSpoilers(db, dir);
      await refreshSpoilerFeeds(db, dir, { chain: chain(ggPage) });
      for (const down of [new Error('ECONNRESET'), '<html>Em manutenção</html>']) {
        const r = await refreshSpoilerFeeds(db, dir, { chain: chain(down) });
        expect(r.errors).toHaveLength(1);
        expect(r.errors[0]).toMatch(/^optcggg: /);
        expect(imageOf(db, 'EB05-099')).toBe(`${GG}/EB05/uuid-EB05-099.png`);
        expect(imageOf(db, 'EB05-098')).toBe(`${GG}/EB05/uuid-EB05-098.png`);
        expect(pendingSpoilers(db)).toEqual(expect.arrayContaining(['EB05-010', 'EB05-098', 'EB05-099']));
      }
    });

    it('sem o optcg.gg na cadeia, tudo fica como antes (carta sem imagem)', async () => {
      const db = openDb(':memory:');
      const dir = feedDir(files);
      seedSpoilers(db, dir);
      await refreshSpoilerFeeds(db, dir, { chain: chain(ggPage).slice(0, 2) });
      expect(imageOf(db, 'EB05-099')).toBeUndefined();
      expect(imageOf(db, 'EB05-098')).toBeUndefined();
    });
  });
});
