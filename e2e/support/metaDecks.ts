// Decks do meta jogáveis nos testes: três cópias de Starter Decks gravadas direto no banco temporário
// (meta-decks-cli.ts, com a função do servidor). Nenhuma rota de teste na produção.

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { DB_PATH, ROOT } from './paths';

const run = (action: 'add' | 'remove') =>
  execFileSync('npx', ['tsx', join(ROOT, 'e2e/support/meta-decks-cli.ts'), DB_PATH, action], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });

/** Os nomes dos decks, como a tela os mostra. */
export const META_DECKS = ['Meta de teste Ace', 'Meta de teste Luffy', 'Meta de teste Yamato'];

export const addMetaDecks = () => void run('add');
/** Tira os decks: os outros testes seguem com o meta do repositório. */
export const removeMetaDecks = () => void run('remove');
