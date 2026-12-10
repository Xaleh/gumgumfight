// As cartas citadas no texto de um guia (docs/plano-secao-sala-do-tempo.md): acha no texto os trechos que falam de uma
// carta conhecida (as da lista do deck e as que o guia cita pelo número) para o guia mostrar a carta ao passar o mouse.
//
// Um trecho vira menção quando aponta para uma carta só:
//   - o número da carta ("OP14-013");
//   - o nome inteiro ("Lucky.Roux"), um pedaço seguido dele ("I Have a Plan", "Twin Jet Pistol") ou uma palavra do nome
//     de um Personagem ("Hawkins"), se só uma carta conhecida tem esse trecho;
//   - o apelido com o custo ("Bonney de 5", "Luffy de 1"): o custo desfaz a dúvida entre duas cartas de mesmo nome.
// Nome que serve a duas cartas ("Luffy" num deck com dois Luffy) não vira menção, a não ser que só uma delas seja da
// lista do deck (a outra foi só citada). O Líder do próprio deck só pelo número: no texto, o nome dele quase sempre
// fala do deck, não da carta. Depois de "Líder" ("o Líder Newgate"), o nome só serve a uma carta de Líder.

import type { CardData } from '@gumgum/engine';

type MentionCard = Pick<CardData, 'id' | 'name' | 'category' | 'cost'>;

export interface CardMention {
  start: number;
  end: number;
  id: string;
}

export interface MentionIndex {
  ids: ReadonlySet<string>;
  /** Trecho do nome (as palavras, separadas por um espaço) → as cartas que o têm. */
  phrases: ReadonlyMap<string, readonly MentionCard[]>;
  /** O nome inteiro, nas mesmas palavras. */
  full: ReadonlyMap<string, string>;
  ownLeader: string | null;
  /** As cartas da lista do deck: entre duas cartas que servem ao mesmo trecho, vale a da lista. */
  primary: ReadonlySet<string>;
  maxWords: number;
}

const CARD_ID = /^[A-Z]{1,4}\d{2}-\d{3}$/;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;
/** Palavras que sozinhas não apontam para uma carta (títulos e artigos dos nomes em inglês). */
const WEAK = new Set(['The', 'Miss', 'Saint', 'Captain', 'Mr', 'Ms', 'Dr', 'Don', 'Lord', 'Sir', 'Big', 'All', 'One', 'Two']);

const wordsOf = (name: string) => name.match(WORD) ?? [];

/**
 * O índice das cartas conhecidas do guia. Carta repetida (da lista e citada) entra uma vez. `primary`: os números das
 * cartas da lista do deck.
 */
export function buildMentionIndex(cards: readonly MentionCard[], ownLeader: string | null = null, primary: Iterable<string> = []): MentionIndex {
  const byId = new Map<string, MentionCard>();
  for (const c of cards) if (!byId.has(c.id)) byId.set(c.id, c);
  const phrases = new Map<string, MentionCard[]>();
  const full = new Map<string, string>();
  let maxWords = 1;
  for (const card of byId.values()) {
    const words = wordsOf(card.name);
    if (!words.length) continue;
    maxWords = Math.max(maxWords, Math.min(words.length, 14));
    full.set(card.id, words.join(' '));
    const seen = new Set<string>();
    for (let i = 0; i < words.length; i++) {
      for (let n = 1; n <= Math.min(14, words.length - i); n++) {
        const whole = n === words.length;
        if (n === 1 && !whole) {
          const w = words[i];
          // Uma palavra só: de Personagem ou Líder, com inicial maiúscula e três letras ou mais.
          if (card.category === 'event' || card.category === 'stage') continue;
          if (w.length < 3 || WEAK.has(w) || w[0] !== w[0].toUpperCase() || /^\d/.test(w)) continue;
        }
        const key = words.slice(i, i + n).join(' ');
        if (seen.has(key)) continue;
        seen.add(key);
        phrases.set(key, [...(phrases.get(key) ?? []), card]);
      }
    }
  }
  // O Líder do deck conta como carta da lista: "Law" continua servindo a duas cartas (o Líder e o Law de 9).
  return { ids: new Set(byId.keys()), phrases, full, ownLeader, primary: new Set([...primary, ...(ownLeader ? [ownLeader] : [])]), maxWords };
}

/** O que pode ficar entre duas palavras do mesmo nome: espaço, ponto, aspas, "&". */
const INSIDE = /^(?:[ .]|"| ?& ?|\. )$/;
const COST = /^\s+de\s+(\d{1,2})(?![\d.,]*\d)/;
/** Depois (ou antes) de um pedaço de nome, um nome que continua ("Kid & Killer", "Monkey.D.Garp"). */
const GLUE_AFTER = /^(?:\.| ?& ?)[\p{L}\p{N}]/u;
const GLUE_BEFORE = /[\p{L}\p{N}](?:\.| ?& ?)$/u;
const AFTER_LEADER = /\b(?:L[ií]der|Leader)\s+$/i;

/** As menções de um texto, na ordem, sem sobreposição. */
export function findMentions(text: string, index: MentionIndex): CardMention[] {
  const out: CardMention[] = [];
  if (!index.ids.size) return out;
  const words = [...text.matchAll(WORD)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));
  let i = 0;
  while (i < words.length) {
    const w = words[i];
    if (CARD_ID.test(w.text)) {
      if (index.ids.has(w.text)) out.push({ start: w.start, end: w.end, id: w.text });
      i++;
      continue;
    }
    let hit: { n: number; end: number; id: string } | null = null;
    for (let n = Math.min(index.maxWords, words.length - i); n >= 1 && !hit; n--) {
      let ok = true;
      for (let k = 1; k < n && ok; k++) ok = INSIDE.test(text.slice(words[i + k - 1].end, words[i + k].start));
      if (!ok) continue;
      const key = words
        .slice(i, i + n)
        .map((x) => x.text)
        .join(' ');
      const cands = index.phrases.get(key);
      if (!cands) continue;
      const last = words[i + n - 1];
      const after = text.slice(last.end);
      const cost = COST.exec(after);
      const isFull = (c: MentionCard) => index.full.get(c.id) === key;
      /** A carta de um grupo: a única, a única de nome inteiro ou a única da lista do deck. */
      const one = (list: readonly MentionCard[]): MentionCard | null => {
        if (list.length <= 1) return list[0] ?? null;
        const whole = list.filter(isFull);
        if (whole.length === 1) return whole[0];
        const own = (whole.length ? whole : list).filter((c) => index.primary.has(c.id));
        return own.length === 1 ? own[0] : null;
      };
      let card: MentionCard | null = null;
      let end = last.end;
      if (cost && Number(cost[1]) <= 10) {
        // "Bonney de 5": só serve a carta desse custo; sem nenhuma, o texto fala de outra carta ("Newgate de 6").
        const pick = one(cands.filter((c) => c.category !== 'leader' && c.cost === Number(cost[1])));
        if (pick) {
          card = pick;
          end = last.end + cost[0].length;
        } else break;
      } else {
        card = one(cands);
        // Um pedaço do nome colado em outro nome ("Kid & Killer", "Monkey.D.Garp") não é esta carta.
        if (card && !isFull(card) && (GLUE_AFTER.test(after) || GLUE_BEFORE.test(text.slice(0, w.start)))) card = null;
      }
      if (card && card.category !== 'leader' && AFTER_LEADER.test(text.slice(0, w.start))) card = null;
      if (card && card.id !== index.ownLeader) hit = { n, end, id: card.id };
      else if (cands.length) break;
    }
    if (hit) {
      out.push({ start: w.start, end: hit.end, id: hit.id });
      // Pula as palavras do trecho e as do custo ("de 5").
      while (i < words.length && words[i].start < hit.end) i++;
    } else i++;
  }
  return out;
}
