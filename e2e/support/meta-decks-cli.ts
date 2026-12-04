// Põe (ou tira) três decks do meta jogáveis no banco dos testes de ponta a ponta, com a mesma função do servidor
// (`upsertDeck`). Os decks do meta do repositório pedem cartas que o banco dos testes não tem; estes são cópias de
// Starter Decks que valem no Standard, no grupo `meta`: é o que o torneio expresso precisa para montar o evento.
// Uso: tsx e2e/support/meta-decks-cli.ts <banco> add|remove.

import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [dbPath, action] = process.argv.slice(2);
if (!dbPath || (action !== 'add' && action !== 'remove')) {
  console.error('uso: tsx e2e/support/meta-decks-cli.ts <banco> add|remove');
  process.exit(1);
}

/** [id do deck do meta de teste, o Starter Deck copiado, o nome na tela]. */
const DECKS = [
  ['e2e-meta-ace', 'st13-ace', 'Meta de teste Ace'],
  ['e2e-meta-luffy', 'st21-luffy', 'Meta de teste Luffy'],
  ['e2e-meta-yamato', 'st28-yamato', 'Meta de teste Yamato'],
] as const;

// Caminho em variável: o typecheck do e2e não percorre o servidor (que tem o seu próprio tsconfig).
const server = join(dirname(fileURLToPath(import.meta.url)), '../../apps/server/src');
const { openDb, getDeck, upsertDeck } = await import(pathToFileURL(join(server, 'db.ts')).href);

const db = openDb(dbPath);
if (action === 'add') {
  for (const [id, from, name] of DECKS) {
    const d = getDeck(db, from);
    if (!d) throw new Error(`Starter Deck ${from} não está no banco`);
    upsertDeck(db, { id, name, leader: d.leader, cards: d.cards }, 'builtin', null, 'meta');
  }
} else {
  for (const [id] of DECKS) db.prepare('DELETE FROM decks WHERE id = ?').run(id);
}
db.close();
