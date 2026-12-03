// Medição de um deck do meta no auto-jogo (docs/plano-rotina-do-meta.md): bot contra bot, no nível Time.
//
//   npm run meta:bench -w @gumgum/server -- --deck <A> --vs <B> [opções]
//
//   --deck <id|arquivo.json>         o deck medido (id de data/decks/meta, ou um arquivo de lista)
//   --vs <id|arquivo.json>           o adversário
//   --profile <id|arquivo|none>      perfil do deck medido (padrão: o do próprio deck, se existe; `none`: sem perfil)
//   --vs-profile <id|arquivo|none>   perfil do adversário (padrão: none)
//   --games <N>                      partidas (padrão 80; cada semente é jogada com cada lado começando)
//   --ms <N>                         tempo por decisão (padrão 100)
//   --seed <N>                       primeira semente (padrão 100)
//   --cards <arquivo.json>           as cartas (lista de CardData, como a de GET /api/cards); padrão: o banco (DB_PATH)
//
// Para saber se um perfil ajudou, rode a mesma série duas vezes (mesmas sementes): com o perfil e com `--profile none`.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type CardData, type DeckList, type DeckProfile, validateProfile } from '@gumgum/engine';
import { getCards, openDb } from './db';
import { benchLine, runBench } from './meta/bench';
import { DATA_DIR, DB_PATH, fromUserCwd } from './paths';

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const num = (name: string, fallback: number): number => {
  const n = Number(opt(name));
  return opt(name) && Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};
const die = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};

const META = join(DATA_DIR, 'decks', 'meta');
const isFile = (ref: string) => ref.endsWith('.json') || ref.includes('/');

function loadDeck(ref: string | undefined, flag: string): DeckList {
  if (!ref) return die(`Falta --${flag} <id|arquivo.json>.`);
  const path = isFile(ref) ? fromUserCwd(ref) : join(META, `${ref}.json`);
  if (!existsSync(path)) return die(`Lista não encontrada: ${path}`);
  return JSON.parse(readFileSync(path, 'utf8')) as DeckList;
}

function loadProfile(ref: string | undefined, deckRef: string | undefined, own: boolean): DeckProfile | null {
  if (ref === 'none') return null;
  let path: string | null = null;
  if (ref) path = isFile(ref) ? fromUserCwd(ref) : join(META, `${ref}.profile.json`);
  else if (own && deckRef && !isFile(deckRef)) path = join(META, `${deckRef}.profile.json`);
  if (!path) return null;
  if (!existsSync(path)) return ref ? die(`Perfil não encontrado: ${path}`) : null;
  const p = validateProfile(JSON.parse(readFileSync(path, 'utf8')));
  return typeof p === 'string' ? die(`Perfil inválido (${path}): ${p}`) : p;
}

const deckA = loadDeck(opt('deck'), 'deck');
const deckB = loadDeck(opt('vs'), 'vs');
const profileA = loadProfile(opt('profile'), opt('deck'), true);
const profileB = loadProfile(opt('vs-profile'), opt('vs'), false);
const games = num('games', 80);
const ms = num('ms', 100);
const seed = num('seed', 100);

const ids = [...new Set([deckA.leader, deckB.leader, ...deckA.cards.map((c) => c.id), ...deckB.cards.map((c) => c.id)])];
const base = (id: string) => id.split('_')[0];
let cards: CardData[];
const cardsFile = opt('cards');
if (cardsFile) {
  const all = JSON.parse(readFileSync(fromUserCwd(cardsFile), 'utf8')) as CardData[];
  cards = all.filter((c) => ids.some((id) => base(id) === c.id || id === c.id));
} else {
  cards = getCards(openDb(DB_PATH), [...new Set(ids.map(base))]) as CardData[];
}
const missing = [...new Set(ids.map(base))].filter((id) => !cards.some((c) => c.id === id));
if (missing.length) die(`Cartas que faltam (${cardsFile ?? DB_PATH}): ${missing.join(', ')}. Importe as cartas (npm run cards:import) ou passe --cards.`);

console.log(`A: ${deckA.name} (${deckA.leader}) ${profileA ? `com o perfil ${profileA.id}` : 'sem perfil'} | B: ${deckB.name} (${deckB.leader}) ${profileB ? `com o perfil ${profileB.id}` : 'sem perfil'}`);
console.log(`${games} partidas, ${ms} ms por decisão, sementes a partir de ${seed}`);
const t0 = Date.now();
const result = runBench({
  cards,
  deckA,
  deckB,
  profileA,
  profileB,
  games,
  ms,
  seed,
  onProgress: (done, r) => {
    if (done % 10 === 0 && done < games) console.log(`${done}/${games}: A ${r.winsA} x ${r.winsB} B | ${Math.round((Date.now() - t0) / 1000)} s`);
  },
});
console.log(`FINAL ${benchLine(result)} | ${Math.round((Date.now() - t0) / 1000)} s`);
