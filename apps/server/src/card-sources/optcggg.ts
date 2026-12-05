// OPTCG.GG (www.optcg.gg/spoilers) como fonte só de imagens dos spoilers (provisória: o site não
// publica termos nem API; entra só com `optcggg` em SPOILER_SOURCES, e sai tirando o nome de lá).
//
// A página traz todas as coleções anunciadas de uma vez, dentro dos dados do Next.js
// (`self.__next_f.push([1,"..."])`), numa lista por coleção:
//   "spoilers":[{ "card_code":"EB06-003", "name":"Shanks", "set_code":"EB06",
//                 "image_url":"https://image.optcg.gg/images/spoilers/EB06/<uuid>.png", "is_published":true, ... }]
//
// Cuidados:
// - só a imagem é usada: os dados da carta (texto, custo, cores) continuam vindo das outras fontes, e a
//   carta que só este site tem fica de fora (`imagesOnly`, veja chain.ts);
// - as imagens são as fotos das revelações (as do EB06 estão em japonês); a oficial da Bandai entra no
//   lugar quando a lista oficial publicar a carta, como acontece com as do optcgleaks;
// - a página sem a lista (mudou de formato) conta como fonte fora do ar: as cartas ficam com a imagem
//   que já tinham.

import { CARD_IMAGE_ORIGINS, CARD_IMAGE_SAFE_PATH, type CardData } from '@gumgum/engine';
import { type FetchText, fetchText as defaultFetchText } from '../card-cdn/official';
import type { CardSource } from './chain';

export const OPTCGGG = 'optcg.gg';
export const optcgGgSpoilersUrl = 'https://www.optcg.gg/spoilers';
/** Origem das imagens: a mesma da lista de origens aceitas (cópia para a CDN e /card-img/). */
const IMAGES = CARD_IMAGE_ORIGINS.optcggg;

export interface OptcgGgSpoiler {
  card_code?: string | null;
  name?: string | null;
  set_code?: string | null;
  image_url?: string | null;
  is_published?: boolean | null;
}

/** Os trechos de dados do Next.js juntos; página sem eles, o próprio HTML. */
function flightData(html: string): string {
  let out = '';
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) {
    try {
      out += JSON.parse(m[1]) as string;
    } catch {
      // trecho que não é uma string JSON: fica de fora
    }
  }
  return out || html;
}

/** A lista JSON que começa em `start` (um "["), até o "]" que a fecha; null se não fechar. */
function balancedArray(text: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') i++;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === '[' || ch === '{') depth++;
    else if ((ch === ']' || ch === '}') && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/** Todas as cartas das listas "spoilers" da página. */
export function parseOptcgGgSpoilers(html: string): OptcgGgSpoiler[] {
  const data = flightData(html);
  const rows: OptcgGgSpoiler[] = [];
  const KEY = '"spoilers":[';
  for (let at = data.indexOf(KEY); at !== -1; at = data.indexOf(KEY, at + KEY.length)) {
    const json = balancedArray(data, at + KEY.length - 1);
    if (!json) continue;
    try {
      const list = JSON.parse(json) as unknown;
      if (Array.isArray(list)) rows.push(...list.filter((r): r is OptcgGgSpoiler => Boolean(r) && typeof r === 'object'));
    } catch {
      // lista cortada ou fora do formato: fica de fora
    }
  }
  return rows;
}

/** Carta só com o número, o nome e a imagem; null sem número de carta ou sem imagem do próprio site. */
export function mapOptcgGgSpoiler(row: OptcgGgSpoiler): CardData | null {
  const id = String(row.card_code ?? '').trim().toUpperCase();
  const imageUrl = String(row.image_url ?? '').trim();
  if (!/^[A-Z]+\d*-\d{3}$/.test(id) || row.is_published === false) return null;
  if (!imageUrl.startsWith(IMAGES) || !CARD_IMAGE_SAFE_PATH.test(imageUrl.slice(IMAGES.length))) return null;
  return { id, name: String(row.name ?? id), category: 'character', colors: [], types: [], set: id.split('-')[0], imageUrl } as unknown as CardData;
}

export async function fetchOptcgGgCards(fetchText: FetchText = defaultFetchText): Promise<CardData[]> {
  const rows = parseOptcgGgSpoilers(await fetchText(optcgGgSpoilersUrl));
  if (!rows.length) throw new Error(`${optcgGgSpoilersUrl}: página sem a lista de spoilers`);
  const cards = new Map<string, CardData>();
  for (const row of rows) {
    const card = mapOptcgGgSpoiler(row);
    // A mesma carta em mais de uma lista: vale a primeira.
    if (card && !cards.has(card.id)) cards.set(card.id, card);
  }
  return [...cards.values()];
}

export function optcgggSource(fetchText: FetchText = defaultFetchText): CardSource {
  // Uma página só para todas as coleções: baixa uma vez por rodada.
  let all: Promise<CardData[]> | undefined;
  return {
    id: 'optcggg',
    host: OPTCGGG,
    pageUrl: () => optcgGgSpoilersUrl,
    imagesOnly: true,
    async fetch({ sets }) {
      all ??= fetchOptcgGgCards(fetchText).catch((err) => {
        all = undefined;
        throw err;
      });
      const cards = await all;
      const wanted = sets && new Set(sets.map((s) => s.toUpperCase().replace('-', '')));
      return { cards: wanted ? cards.filter((c) => wanted.has(c.set!)) : cards };
    },
  };
}
