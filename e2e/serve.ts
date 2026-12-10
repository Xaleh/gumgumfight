// Servidor dos testes de ponta a ponta: o mesmo `apps/server/src/index.ts` da produção, com um banco
// SQLite novo a cada execução (em e2e/.tmp/<porta>, apagado antes de subir) e servindo o build do web
// (`apps/web/dist`). Quem chama é o `webServer` do playwright.config.ts; `npm run e2e` compila o web antes.

import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DB_PATH, PORT, ROOT, TMP_DIR } from './support/paths';

const dist = join(ROOT, 'apps/web/dist');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('\nFalta o build do web (apps/web/dist). Rode `npm run build` ou use `npm run e2e`, que compila antes.\n');
  process.exit(1);
}

rmSync(TMP_DIR, { recursive: true, force: true });
mkdirSync(TMP_DIR, { recursive: true });

// Rascunho de guia do teste da rotina do meta (meta-routine.spec.ts): uma versão nova do guia do Xebec, numa pasta
// própria, que cita uma carta do banco de teste (o Zoro do ST01) para o teste do nome de carta no texto. Os rascunhos do repositório (data/decks/meta/drafts) entram e saem a cada noite da rotina.
const draftsDir = join(TMP_DIR, 'drafts');
mkdirSync(draftsDir, { recursive: true });
writeFileSync(join(draftsDir, 'op17-xebec.md'), '# Rocks.D.Xebec Azul (OP17): guia do deck\n\n> **Rascunho para revisão.** Texto do teste.\n\n## Plano de jogo\n\nA mão é o recurso do deck.\n\n## Mulligan\n\nTroque a mão sem personagem de 4, como o Roronoa Zoro (ST01-013).\n');
writeFileSync(
  join(draftsDir, 'op17-xebec.json'),
  JSON.stringify({
    leader: 'OP17-039',
    name: 'Rocks.D.Xebec Azul (OP17)',
    round: '2026-12-02',
    pack: null,
    questions: ['quem-comeca', 'mulligan', 'descarte', 'matchups', 'lista', 'xebec-counter'].map((id) => ({ id, text: `Ponto a conferir: ${id}?` })),
  }),
);

Object.assign(process.env, {
  DB_PATH,
  META_GUIDE_DRAFTS_DIR: draftsDir,
  WEB_DIST: dist,
  PORT,
  HOST: '127.0.0.1',
  // Sem log por requisição e sem as buscas periódicas (spoilers, meta global, Apoia.se).
  NODE_ENV: 'test',
  // Sem imagens das cartas: os testes não dependem de sites de fora.
  CARD_IMAGES: 'off',
  PUSH: 'off',
  // Ausência por inatividade nas partidas de torneio: desligada (os testes deixam a mesa parada enquanto conferem
  // outras telas), a menos que o teste dela peça um tempo curto (E2E_IDLE_SECONDS; ver tournament-idle.spec.ts).
  TOURNAMENT_IDLE_SECONDS: process.env.E2E_IDLE_SECONDS || 'off',
});

// Caminho em variável: o typecheck do e2e não percorre o servidor (que tem o seu próprio tsconfig).
const server = pathToFileURL(join(ROOT, 'apps/server/src/index.ts')).href;
await import(server);
