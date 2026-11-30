// Punk Records (github.com/buhbbl/punk-records): espelho estático, em JSON, da lista oficial de cartas
// da Bandai (gerado pelo vegapull e atualizado toda semana). Servido pelo GitHub, sem API nem chave:
//
//   <base>/<idioma>/packs.json            {"569101": { id, raw_title: "BOOSTER PACK -ROMANCE DAWN- [OP-01]",
//                                                     title_parts: { prefix, title, label: "OP-01" } }, ...}
//   <base>/<idioma>/data/<pacote>.json    [{ id: "OP01-016", pack_id, name, rarity, category, colors, cost,
//                                           attributes, power, counter, types, effect, trigger, img_full_url }]
//
// Cada impressão é uma linha: "OP01-016" é a carta e "OP01-016_p1", "OP01-016_p2"… são as artes
// alternativas (também nos pacotes "Promotion card" e "Other Product Card"); "_r1" é reimpressão com a
// mesma ilustração e fica de fora. Impressões de uma carta de outra coleção saem em `artOnly` (só
// somam artes à carta já gravada), como na optcgapi. Nos Líderes o custo é a Vida; a raridade vem por extenso
// (SuperRare, SecretRare…) e aqui vira a sigla da optcgapi. O texto segue o padrão oficial, com o
// atributo entre "<>" e, às vezes, o [Trigger] junto do efeito. Só lista o que a Bandai já publicou:
// serve como fonte oficial, não de spoilers. Imagens nos domínios da Bandai (já aceitos pela CDN própria).
//
// Variáveis: PUNK_RECORDS_BASE (padrão: o repositório no raw.githubusercontent.com) e
// PUNK_RECORDS_LANG (padrão: english; english-asia, japanese, chinese-hongkong, chinese-taiwan, thai, french).

import { type CardArt, type CardCategory, type CardData, type Color } from '@gumgum/engine';
import type { FetchJson } from '../card-import';
import { baseCardId, normalizeSetId, splitTrigger } from '../optcgapi';
import { normalizeLeaksText } from '../spoiler-feed';
import type { CardSource, SourceCards } from './chain';

export const PUNK_RECORDS = 'github.com/buhbbl/punk-records';
export const DEFAULT_PUNK_RECORDS_BASE = 'https://raw.githubusercontent.com/buhbbl/punk-records/main';
export const DEFAULT_PUNK_RECORDS_LANG = 'english';

export interface PunkPack {
  id: string;
  raw_title?: string;
  title_parts?: { prefix?: string | null; title?: string | null; label?: string | null } | null;
}

export interface PunkCard {
  id: string;
  pack_id?: string;
  name?: string;
  rarity?: string | null;
  category?: string | null;
  img_full_url?: string | null;
  img_url?: string | null;
  colors?: string[] | null;
  cost?: number | null;
  attributes?: string[] | null;
  power?: number | null;
  counter?: number | null;
  types?: string[] | null;
  effect?: string | null;
  trigger?: string | null;
  block_number?: number | null;
}

export const punkRecordsPacksUrl = (base: string, lang: string) => `${base}/${lang}/packs.json`;
export const punkRecordsPackUrl = (base: string, lang: string, packId: string) => `${base}/${lang}/data/${encodeURIComponent(packId)}.json`;

const COLORS: Color[] = ['red', 'green', 'blue', 'purple', 'black', 'yellow'];
const CATEGORIES: CardCategory[] = ['leader', 'character', 'event', 'stage'];

/** Raridade por extenso -> sigla usada pela optcgapi (e no banco). */
const RARITY: Record<string, string> = {
  common: 'C',
  uncommon: 'UC',
  rare: 'R',
  superrare: 'SR',
  secretrare: 'SEC',
  leader: 'L',
  special: 'SP',
  treasurerare: 'TR',
  promo: 'PR',
};
const rarity = (raw: unknown) => (raw ? RARITY[String(raw).replace(/[\s_-]/g, '').toLowerCase()] ?? String(raw) : undefined);

/** Pacotes promocionais (sem código de coleção no título): entram quando a coleção pedida é "P". */
const isPromoPack = (p: PunkPack) => !p.title_parts?.label && /promotion|other product/i.test(p.raw_title ?? p.title_parts?.title ?? '');

/** Os pacotes como um mapa id -> pacote (o arquivo é um objeto, mas aceita lista). */
export function packsOf(body: unknown): Map<string, PunkPack> {
  const list = Array.isArray(body) ? (body as PunkPack[]) : Object.values((body ?? {}) as Record<string, PunkPack>);
  return new Map(list.filter((p) => p && typeof p.id === 'string').map((p) => [p.id, p]));
}

/** Pacotes das coleções pedidas ("ST-01", "OP01", "P"); sem `sets`, todos. */
export function selectPacks(packs: Map<string, PunkPack>, sets?: string[]): PunkPack[] {
  const all = [...packs.values()];
  if (!sets) return all;
  const wanted = new Set(sets.map((s) => normalizeSetId(s)));
  return all.filter((p) => {
    if (/^P-?$/i.test(p.title_parts?.label ?? '') || isPromoPack(p)) return wanted.has('P');
    const label = p.title_parts?.label?.trim();
    return Boolean(label) && wanted.has(normalizeSetId(label!));
  });
}

/** Erros conhecidos da lista oficial (o tipo certo é o da carta impressa); os mesmos da fonte `bandai`. */
const TYPE_ERRORS: Record<string, string> = { 音楽: 'Music' };

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
/** O gerador grava null onde a carta tem 0 (poder 0 da Otama, custo 0 de um Evento): campo que toda carta tem vale 0. */
const numOrZero = (v: unknown): number => num(v) ?? 0;
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : []);

/** Custo de DON!! "➁" (símbolo do site) vira "②" (o das cartas impressas, que o leitor entende). */
const DINGBAT_DIGITS = /[➀-➉]/g;

/**
 * Texto do site no padrão do motor (além do que vale para o optcgleaks): custo ➁ vira ②, "<Slash>" (também
 * com os sinais de largura inteira ＜＞) vira "Slash" entre aspas, sinal de menos e aspas tipográficas viram
 * os da máquina, as opções de "chooses one: - A. - B." viram "• A. • B." e "-" é carta sem efeito.
 */
export function normalizePunkText(raw: string | null | undefined): string {
  const text = String(raw ?? '').trim();
  if (text === '-' || text === '—') return '';
  const fixed = text
    .replace(DINGBAT_DIGITS, (d) => String.fromCharCode(0x2460 + d.charCodeAt(0) - 0x2780))
    .replace(/＜/g, '<')
    .replace(/＞/g, '>')
    .replace(/[−–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/(choose(?:s)? (?:one|up to \d+|\d+):)(.*)$/i, (_m, head: string, rest: string) => head + rest.replace(/(^|\s)-\s+(?=[A-Z"[{(])/g, '$1• '));
  return normalizeLeaksText(fixed).text;
}

/** Rótulo de uma arte alternativa: raridade especial, pacote diferente do da carta, ou "Parallel". */
export function printLabel(print: PunkCard, cardPack: string | undefined, packs: Map<string, PunkPack>): string | undefined {
  const r = String(print.rarity ?? '').replace(/[\s_-]/g, '').toLowerCase();
  if (r === 'special') return 'SP';
  if (r === 'treasurerare') return 'Treasure Rare';
  if (print.pack_id && print.pack_id !== cardPack) {
    // Impressão de fora da coleção da carta (ou carta só com artes): o produto de origem.
    const pack = packs.get(print.pack_id);
    const title = pack?.title_parts?.title?.trim() || pack?.raw_title?.trim();
    if (!title) return undefined;
    if (/^promotion card$/i.test(title)) return 'Promo';
    const label = pack?.title_parts?.label?.trim();
    return label ? `${title} (${label})` : title;
  }
  return 'Parallel';
}

/** A carta (impressão base) no formato CardData; null sem número, nome ou categoria conhecida. */
export function mapPunkCard(raw: PunkCard): CardData | null {
  const id = baseCardId(String(raw.id ?? '')).toUpperCase();
  const name = String(raw.name ?? '').trim();
  const category = String(raw.category ?? '').toLowerCase() as CardCategory;
  if (!/^[A-Z]+\d*-\d+$/.test(id) || !name || !CATEGORIES.includes(category)) return null;

  const explicitTrigger = normalizePunkText(raw.trigger).replace(/^\s*\[?Trigger\]?\s*/i, '');
  // O [Trigger] às vezes vem no fim do efeito (com ou sem o campo próprio preenchido).
  const split = splitTrigger(normalizePunkText(raw.effect));
  const trigger = explicitTrigger || split.trigger;
  const aliases = [...split.text.matchAll(/[Aa]lso treat this card's name as \[([^\]]+)\](?: and \[([^\]]+)\])?/g)].flatMap((m) => m.slice(1).filter(Boolean));
  const hasPower = category === 'leader' || category === 'character';
  const image = raw.img_full_url?.trim();

  return {
    id,
    name,
    category,
    colors: strings(raw.colors)
      .map((c) => c.toLowerCase())
      .filter((c): c is Color => COLORS.includes(c as Color)),
    // Nos Líderes o site guarda a Vida no campo do custo.
    cost: category === 'leader' ? undefined : numOrZero(raw.cost),
    life: category === 'leader' ? num(raw.cost) : undefined,
    power: hasPower ? numOrZero(raw.power) : undefined,
    counter: category === 'character' ? num(raw.counter) || undefined : undefined,
    attributes: strings(raw.attributes).filter((a) => !/^unknown$/i.test(a)),
    types: strings(raw.types).map((t) => TYPE_ERRORS[t] ?? t),
    text: split.text,
    ...(trigger ? { trigger } : {}),
    ...(aliases.length ? { aliases } : {}),
    set: id.split('-')[0],
    ...(rarity(raw.rarity) ? { rarity: rarity(raw.rarity) } : {}),
    ...(image ? { imageUrl: image } : {}),
  };
}

export interface PunkRowsResult {
  cards: CardData[];
  raw: Map<string, unknown>;
  /** Cartas de que só vieram impressões de outra coleção: valem pelas artes (como na optcgapi). */
  artOnly: Set<string>;
  /** Linhas sem número, nome ou categoria conhecida (DON!!). */
  ignored: number;
}

/**
 * Junta as linhas (uma por impressão) em cartas com artes. Sem a impressão base na resposta (a promo de
 * uma carta de coleção no pacote "Promotion card", a SP de uma carta antiga no Premium Booster), a
 * carta sai em `artOnly` com todas as impressões como artes: a que já está no banco só ganha as artes.
 * `sets` diz quais coleções foram pedidas: a impressão base de uma coleção não pedida também conta
 * como de fora.
 */
export function mapPunkRows(rows: PunkCard[], packs: Map<string, PunkPack>, sets?: string[]): PunkRowsResult {
  const wanted = sets ? new Set(sets.map((s) => (/^P-?$/i.test(s) ? 'P' : normalizeSetId(s).replace('-', '')))) : null;
  const groups = new Map<string, PunkCard[]>();
  const seen = new Set<string>();
  let ignored = 0;
  for (const row of rows) {
    const rowId = String(row?.id ?? '').trim().toUpperCase();
    // O arquivo repete alguma impressão de vez em quando; vale a primeira.
    if (!rowId || seen.has(rowId)) continue;
    seen.add(rowId);
    const base = baseCardId(rowId);
    groups.set(base, [...(groups.get(base) ?? []), row]);
  }

  const cards: CardData[] = [];
  const raw = new Map<string, unknown>();
  const artOnly = new Set<string>();
  for (const [base, prints] of groups) {
    const main = prints.find((p) => String(p.id).toUpperCase() === base);
    const foreign = !main || Boolean(wanted && !wanted.has(base.split('-')[0]));
    const first = main ?? prints[0];
    const card = mapPunkCard(first);
    if (!card) {
      ignored += prints.length;
      continue;
    }
    const arts: CardArt[] = [];
    for (const p of prints) {
      // De fora, todas as impressões são artes; da coleção, a base é a imagem da carta.
      if ((!foreign && p === first) || !p.img_full_url) continue;
      const pid = String(p.id).toUpperCase();
      // Reimpressão (_r1): mesma ilustração com outro selo.
      if (/_r\d+$/i.test(pid)) continue;
      if (arts.some((a) => a.id === pid || a.imageUrl === p.img_full_url) || (!foreign && p.img_full_url === card.imageUrl)) continue;
      const label = printLabel(p, foreign ? undefined : first.pack_id, packs);
      arts.push({ id: pid, imageUrl: p.img_full_url, ...(label ? { label } : {}) });
    }
    if (foreign && !arts.length) {
      ignored += prints.length;
      continue;
    }
    if (foreign) artOnly.add(card.id);
    cards.push(arts.length ? { ...card, arts } : card);
    raw.set(card.id, { ...first, prints: prints.filter((p) => p !== first).map((p) => p.id) });
  }
  return { cards, raw, artOnly, ignored };
}

export function punkrecordsSource(opts: {
  fetchJson: FetchJson;
  base?: string;
  lang?: string;
  /** Avisa cada arquivo baixado ("<url>: N entradas"). */
  onBody?: (label: string, entries: number) => void;
}): CardSource {
  const base = (opts.base?.trim() || DEFAULT_PUNK_RECORDS_BASE).replace(/\/+$/, '');
  const lang = opts.lang?.trim() || DEFAULT_PUNK_RECORDS_LANG;
  return {
    id: 'punkrecords',
    host: PUNK_RECORDS,
    async fetch({ sets }) {
      const packs = packsOf(await opts.fetchJson(punkRecordsPacksUrl(base, lang)));
      if (!packs.size) throw new Error(`${punkRecordsPacksUrl(base, lang)}: nenhum pacote na resposta`);
      const rows: PunkCard[] = [];
      for (const pack of selectPacks(packs, sets)) {
        const url = punkRecordsPackUrl(base, lang, pack.id);
        const body = await opts.fetchJson(url);
        if (!Array.isArray(body)) throw new Error(`${url}: resposta não é uma lista de cartas`);
        opts.onBody?.(url, body.length);
        rows.push(...(body as PunkCard[]));
      }
      const { cards, raw, artOnly, ignored } = mapPunkRows(rows, packs, sets);
      return { cards, raw, artOnly, ...(ignored ? { ignored } : {}) } as SourceCards & { ignored?: number };
    },
  };
}
