// Carrega os JSON de `data/` (cartas provisórias e decks) no banco.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CardCategory, CardData, DeckList } from '@gumgum/engine';
import { type DB, pruneSpoilers, SPOILER_SOURCE, upsertCards, upsertDeck, upsertTranslations } from './db';
import { DATA_DIR } from './paths';

export function seed(db: DB) {
  const cardsDir = join(DATA_DIR, 'cards');
  const decksDir = join(DATA_DIR, 'decks');
  let written = 0;
  let skipped = 0;
  for (const f of readdirSync(cardsDir).filter((f) => f.endsWith('.json'))) {
    const file = JSON.parse(readFileSync(join(cardsDir, f), 'utf8')) as { provisional?: boolean; cards: CardData[] };
    const r = upsertCards(db, file.cards, { provisional: file.provisional ?? true, source: `fixture:${f}` });
    written += r.written;
    skipped += r.skipped;
  }
  const spoilers = seedSpoilers(db, join(DATA_DIR, 'spoilers'));
  let decks = 0;
  for (const f of readdirSync(decksDir).filter((f) => f.endsWith('.json'))) {
    upsertDeck(db, JSON.parse(readFileSync(join(decksDir, f), 'utf8')) as DeckList);
    decks++;
  }
  // Decks do meta global (data/decks/meta/<id>.json): os decks que o Bot do Time joga. O guia
  // (<id>.md) e o perfil (<id>.profile.json) ficam na mesma pasta e não entram no banco.
  const metaDir = join(decksDir, 'meta');
  if (existsSync(metaDir)) {
    for (const f of readdirSync(metaDir).filter((f) => f.endsWith('.json') && !f.endsWith('.profile.json'))) {
      upsertDeck(db, JSON.parse(readFileSync(join(metaDir, f), 'utf8')) as DeckList, 'builtin', null, 'meta');
      decks++;
    }
  }
  // Decks prontos do All Blue (data/decks/allblue/<id>.json): só cartas C, UC, R e promo. Ficam num
  // grupo à parte para não entrarem no sorteio do oponente nem na Sala do Tempo dos outros formatos.
  const allBlueDir = join(decksDir, 'allblue');
  if (existsSync(allBlueDir)) {
    for (const f of readdirSync(allBlueDir).filter((f) => f.endsWith('.json'))) {
      upsertDeck(db, JSON.parse(readFileSync(join(allBlueDir, f), 'utf8')) as DeckList, 'builtin', null, 'allblue');
      decks++;
    }
  }
  // Traduções manuais: data/translations/<lang>.json -> { "cards": { "ID": { "text", "trigger" } } }
  let translations = 0;
  const trDir = join(DATA_DIR, 'translations');
  if (existsSync(trDir)) {
    for (const f of readdirSync(trDir).filter((f) => f.endsWith('.json'))) {
      const file = JSON.parse(readFileSync(join(trDir, f), 'utf8')) as {
        cards?: Record<string, { text: string; trigger?: string }>;
      };
      const rows = Object.entries(file.cards ?? {}).map(([id, t]) => ({ id, ...t }));
      upsertTranslations(db, f.replace(/\.json$/, ''), rows);
      translations += rows.length;
    }
  }
  return { written, skipped, decks, translations, spoilers };
}

/**
 * Arquivo de spoilers (data/spoilers/<coleção>.json): cartas anunciadas que a API
 * ainda não tem. `feed` liga a busca automática nos sites de spoiler; as cartas
 * escritas em `cards` têm prioridade sobre as baixadas. `source`/`url` do arquivo
 * valem para as cartas que não têm os seus.
 */
export interface SpoilerFile {
  set: string;
  title?: string;
  release?: string;
  /** Liga a busca automática nas fontes de SPOILER_SOURCES (true; arquivos antigos têm "optcgleaks"). */
  feed?: boolean | string;
  source?: string;
  url?: string;
  cards?: Array<Partial<CardData> & { id: string; name: string; category: CardCategory }>;
}

const CATEGORIES: CardCategory[] = ['leader', 'character', 'event', 'stage'];

/** Completa uma carta de spoiler; null se faltar o essencial (número, nome, categoria). */
export function spoilerCard(file: SpoilerFile, c: NonNullable<SpoilerFile['cards']>[number]): CardData | null {
  const id = typeof c.id === 'string' ? c.id.trim().toUpperCase() : '';
  if (!/^[A-Z]+\d*-\d+$/.test(id) || !c.name || !CATEGORIES.includes(c.category)) return null;
  return {
    ...c,
    id,
    colors: c.colors ?? [],
    types: c.types ?? [],
    text: c.text ?? '',
    set: c.set ?? id.split('-')[0],
    spoiler: c.spoiler ?? { source: file.source ?? 'spoiler', ...(file.url ? { url: file.url } : {}) },
  };
}

/** Lê os arquivos de spoiler: cartas escritas à mão (válidas) e as recusadas. */
export function readSpoilerFiles(dir: string) {
  const files: Array<{ name: string; file: SpoilerFile; cards: CardData[]; invalid: string[] }> = [];
  if (!existsSync(dir)) return files;
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const file = JSON.parse(readFileSync(join(dir, name), 'utf8')) as SpoilerFile;
    const cards: CardData[] = [];
    const invalid: string[] = [];
    for (const c of file.cards ?? []) {
      const card = spoilerCard(file, c);
      if (card) cards.push(card);
      else invalid.push(`${name}: ${c?.id ?? '?'}`);
    }
    files.push({ name, file, cards, invalid });
  }
  return files;
}

/** Origem das cartas escritas nos arquivos ("spoiler:op18.json"). */
const FILE_SOURCES = `${SPOILER_SOURCE}%.json`;

/**
 * Grava as cartas de spoiler dos arquivos como provisórias: nunca sobrescrevem uma
 * carta que já veio da API, e a importação oficial as substitui (imagem e textos oficiais).
 */
export function seedSpoilers(db: DB, dir: string) {
  const out = { written: 0, official: 0, invalid: [] as string[], removed: 0 };
  const seen: string[] = [];
  for (const { name, cards, invalid } of readSpoilerFiles(dir)) {
    // A imagem que a carta ganhou de uma fonte de spoilers (o arquivo não a tem) continua com ela.
    const r = upsertCards(db, cards, { provisional: true, source: `${SPOILER_SOURCE}${name}`, keepImage: true });
    out.written += r.written;
    out.official += r.skipped;
    out.invalid.push(...invalid);
    seen.push(...cards.map((c) => c.id));
  }
  out.removed = pruneSpoilers(db, seen, { source: FILE_SOURCES });
  return out;
}
