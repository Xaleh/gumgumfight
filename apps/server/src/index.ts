import './env';
import { buildApp } from './app';
import { cdnFromEnv } from './card-cdn';
import { globalStatsSyncHours, serverOptions, spoilerSyncHours } from './config';
import { countCards, type DB, openDb, recordCardGaps } from './db';
import { DEFAULT_API_BASE } from './optcgapi';
import { join } from 'node:path';
import { DATA_DIR, DB_PATH } from './paths';
import { watchProcess } from './monitor/routes';
import { seed } from './seed';
import { scheduleSpoilerSync } from './spoiler-sync';
import { scheduleGlobalStatsSync } from './stats/global';
import { metaPackRunner, scheduleMetaPack } from './meta/schedule';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';

let db: DB;
try {
  db = openDb();
} catch (err) {
  console.error(`\nFalha ao abrir o banco SQLite (${DB_PATH}).`);
  console.error('Verifique se a pasta tem permissão de escrita e se o Node é 22.13 ou mais recente (node -v).\n');
  throw err;
}
// Monitoramento: exceções e promessas rejeitadas sem tratamento ficam gravadas antes de o processo cair.
watchProcess(db);
// Sempre sincroniza os decks e cartas provisórias (nunca sobrescreve cartas da API).
const r = seed(db);
console.log(`Banco ${DB_PATH}: ${countCards(db)} cartas, ${r.decks} decks.`);
// Cartas ⚙ que entraram desde a última vez (cartas provisórias novas ou o leitor mudou).
const gaps = recordCardGaps(db);
if (gaps.added) console.log(`Cobertura: ${gaps.added} carta(s) nova(s) com efeito parcial ou manual (⚙).`);
if (r.spoilers.written || r.spoilers.removed || r.spoilers.invalid.length) {
  console.log(
    `Spoilers: ${r.spoilers.written} cartas, ${r.spoilers.official} já oficiais, ${r.spoilers.removed} removidas` +
      (r.spoilers.invalid.length ? `, inválidas: ${r.spoilers.invalid.join(', ')}` : ''),
  );
}

// Busca os spoilers novos e troca pelas cartas oficiais quando a API as publicar.
const syncHours = spoilerSyncHours();
if (syncHours) {
  scheduleSpoilerSync(db, {
    base: process.env.CARD_API_BASE ?? DEFAULT_API_BASE,
    dir: join(DATA_DIR, 'spoilers'),
    hours: syncHours,
    log: (msg) => console.log(msg),
    cdn: cdnFromEnv(),
  });
}

// Meta global: busca as estatísticas das filas do TCG Matchmaking (só com a chave configurada).
const globalHours = globalStatsSyncHours();
if (serverOptions.globalStats && globalHours) {
  scheduleGlobalStatsSync(db, { api: serverOptions.globalStats, hours: globalHours, log: (msg) => console.log(msg) });
}

// Pacote do meta: a rotina semanal gera o pacote num processo à parte (o botão do Dev usa o mesmo gerador).
const packRunner = metaPackRunner((msg) => console.log(msg));
if (serverOptions.metaPack?.enabled) scheduleMetaPack(db, { schedule: serverOptions.metaPack.schedule, runner: packRunner });

// META_GUIDE_DRAFTS_DIR: outra pasta para os rascunhos de guia (os testes de ponta a ponta usam uma pasta própria,
// porque os rascunhos do repositório mudam a cada noite da rotina do meta).
const app = buildApp(db, { logger: process.env.NODE_ENV !== 'test', metaPackRunner: packRunner, guideDraftsDir: process.env.META_GUIDE_DRAFTS_DIR || undefined });
// pm2 reload / Ctrl+C: fecha os canais das partidas online (os navegadores reconectam no
// processo novo, que refaz as salas a partir do banco).
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    const force = setTimeout(() => process.exit(0), 1500);
    force.unref();
    app.close().finally(() => process.exit(0));
  });
}

app.listen({ port: PORT, host: HOST }).catch((err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\nA porta ${PORT} já está em uso. Feche o outro processo ou use PORT=<outra porta>.\n`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
