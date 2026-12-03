// Lista média e composição de Counter de um Líder (docs/plano-rotina-do-meta.md), a partir das listas jogadas:
// cada lista pesa pelo que ganhou (nos torneios, as vitórias sem contar bye; na ranqueada, as vitórias da lista).
// É o método do guia do Law: entram as 50 cópias com mais peso, e no empate vale a lista de melhor colocação.

import type { CardData } from '@gumgum/engine';

export const DECK_SIZE = 50;

/** Uma lista jogada com o Líder e quanto ela pesa na média. */
export interface WeightedList {
  /** De onde veio, para o guia citar a amostra ("Semanal #01 · #1 6-0"). */
  label: string;
  cards: Array<{ id: string; count: number }>;
  weight: number;
  /** Colocação e inscritos do torneio (a lista de referência do desempate); ausente fora de torneio. */
  rank?: number;
  players?: number;
}

export interface AverageCard {
  id: string;
  /** Cópias na lista média. */
  count: number;
  /** Média de cópias pesada pelas listas. */
  average: number;
  /** Cópias na lista de referência (a de melhor colocação). */
  best: number;
}

export interface AverageList {
  /** Listas com peso maior que zero, e o peso somado. */
  lists: number;
  weight: number;
  /** As 50 cartas (menos, se a amostra não chega a 50 cópias). */
  cards: AverageCard[];
  /** Cartas que ficaram de fora, da mais usada para a menos. */
  out: Array<{ id: string; average: number }>;
  /** A lista de referência do desempate. */
  best: string | null;
}

const copies = (l: WeightedList): Map<string, number> => {
  const m = new Map<string, number>();
  for (const c of l.cards) if (c.count > 0) m.set(c.id, Math.min(4, (m.get(c.id) ?? 0) + c.count));
  return m;
};

/**
 * A lista média: cada "cópia k da carta X" pesa a soma dos pesos das listas que têm ao menos k cópias de X; entram
 * as 50 de mais peso. No empate, a cópia que a lista de referência tem vem primeiro (depois, a ordem do número).
 */
export function averageList(all: WeightedList[]): AverageList {
  const lists = all.filter((l) => l.weight > 0).map((l) => ({ ...l, map: copies(l) }));
  const weight = lists.reduce((n, l) => n + l.weight, 0);
  if (!lists.length) return { lists: 0, weight: 0, cards: [], out: [], best: null };
  // Referência: a melhor colocação num torneio de 20 ou mais; sem isso, a lista de mais peso.
  const rankKey = (l: (typeof lists)[number]) => (l.rank !== undefined && (l.players ?? 0) >= 20 ? l.rank : 9999);
  const best = [...lists].sort((a, b) => rankKey(a) - rankKey(b) || b.weight - a.weight)[0];
  const ids = new Set(lists.flatMap((l) => [...l.map.keys()]));
  const slots: Array<{ w: number; inBest: boolean; id: string; k: number }> = [];
  for (const id of ids) {
    for (let k = 1; k <= 4; k++) {
      const w = lists.reduce((n, l) => n + ((l.map.get(id) ?? 0) >= k ? l.weight : 0), 0);
      if (w > 0) slots.push({ w, inBest: (best.map.get(id) ?? 0) >= k, id, k });
    }
  }
  slots.sort((a, b) => b.w - a.w || Number(b.inBest) - Number(a.inBest) || a.id.localeCompare(b.id) || a.k - b.k);
  const deck = new Map<string, number>();
  for (const s of slots.slice(0, DECK_SIZE)) deck.set(s.id, (deck.get(s.id) ?? 0) + 1);
  const average = (id: string) => lists.reduce((n, l) => n + l.weight * (l.map.get(id) ?? 0), 0) / weight;
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    lists: lists.length,
    weight,
    cards: [...deck].map(([id, count]) => ({ id, count, average: round(average(id)), best: best.map.get(id) ?? 0 })).sort((a, b) => a.id.localeCompare(b.id)),
    out: [...ids].filter((id) => !deck.has(id)).map((id) => ({ id, average: round(average(id)) })).sort((a, b) => b.average - a.average || a.id.localeCompare(b.id)),
    best: best.label,
  };
}

/** Valor de Counter de uma carta: o da carta, ou o bônus do Evento de [Counter] (2000 quando o texto não diz). */
function counterValue(c: CardData | undefined): { value: number; event: boolean } {
  if (!c) return { value: 0, event: false };
  const text = c.text ?? '';
  if (c.category === 'event' && text.includes('[Counter]')) {
    const m = text.match(/\+(\d+)/);
    return { value: Math.max(c.counter ?? 0, m ? Number(m[1]) : 2000), event: true };
  }
  return { value: c.counter ?? 0, event: false };
}

export interface CounterMix {
  lists: number;
  weight: number;
  /** Fração das cartas do deck que servem de Counter (0..1). */
  counterCard: number;
  /** Entre as que servem, a fração de 2000 ou mais. */
  counterBig: number;
  /** Fração das cartas do deck que são Evento de [Counter]. */
  events: number;
}

/** Composição de Counter das listas de um Líder (os campos `counterCard` e `counterBig` do matchup no perfil do bot). */
export function counterMix(all: WeightedList[], cards: Map<string, CardData>): CounterMix | null {
  const lists = all.filter((l) => l.weight > 0);
  if (!lists.length) return null;
  let total = 0;
  let counter = 0;
  let big = 0;
  let events = 0;
  for (const l of lists) {
    for (const c of l.cards) {
      const k = c.count * l.weight;
      total += k;
      const v = counterValue(cards.get(c.id.split('_')[0]));
      if (!v.value) continue;
      counter += k;
      if (v.value >= 2000) big += k;
      if (v.event) events += k;
    }
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return { lists: lists.length, weight: lists.reduce((n, l) => n + l.weight, 0), counterCard: total ? round(counter / total) : 0, counterBig: counter ? round(big / counter) : 0, events: total ? round(events / total) : 0 };
}
