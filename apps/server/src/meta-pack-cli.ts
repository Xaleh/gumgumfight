// Gera o pacote do meta (docs/plano-rotina-do-meta.md) e grava no banco. É o que a rotina semanal do servidor roda
// num processo à parte; também serve à mão.
//
//   npm run meta:pack -w @gumgum/server -- [opções]
//
//   --id <AAAA-MM-DD>     id do pacote (padrão: o dia de hoje no fuso da rotina)
//   --days <N>            janela dos torneios e do meta semanal (padrão 7)
//   --list-days <N>       janela das listas que entram na lista média (padrão 60)
//   --sample-days <N>     sem torneio na semana: janela das partidas de cada Líder (padrão 30)
//   --max-matches <N>     sem torneio na semana: teto de partidas por Líder (padrão 40)
//   --out <arquivo.json>  grava o pacote também num arquivo
//   --dry                 não grava no banco (só mostra o resumo e, com --out, o arquivo)
//
// Lê o banco inteiro e escreve só a tabela `meta_packs`.

import { writeFileSync } from 'node:fs';
import { metaPackOptions } from './config';
import { openDb } from './db';
import { buildMetaPack } from './meta/pack';
import { localParts } from './meta/schedule';
import { saveMetaPack } from './meta/store';
import { DB_PATH, fromUserCwd } from './paths';
import { MetaProfiles } from './team/profiles';

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const num = (name: string): number | undefined => {
  const v = Number(opt(name));
  return Number.isInteger(v) && v > 0 ? v : undefined;
};

const db = openDb();
const now = new Date();
const id = opt('id') ?? localParts(now, metaPackOptions().schedule.timeZone).date;
if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) {
  console.error(`Id inválido: ${id} (use AAAA-MM-DD).`);
  process.exit(1);
}
const t0 = Date.now();
const pack = buildMetaPack(db, {
  id,
  now,
  days: num('days'),
  listDays: num('list-days'),
  sampleDays: num('sample-days'),
  maxMatches: num('max-matches'),
  profiles: new MetaProfiles(undefined, db),
  log: (msg) => console.log(msg),
});
const dry = args.includes('--dry');
if (!dry) saveMetaPack(db, pack);
const out = opt('out');
if (out) writeFileSync(fromUserCwd(out), JSON.stringify(pack, null, 1));
console.log(
  `Pacote do meta ${pack.id} (${pack.source === 'tournaments' ? `${pack.tournaments.length} torneio(s) na semana` : `sem torneio na semana: meta semanal (${pack.meta?.source === 'site' ? 'partidas do site' : pack.meta?.source})`}) | ` +
    `${pack.leaders.length} Líderes | ${((Date.now() - t0) / 1000).toFixed(0)} s | banco ${DB_PATH}${dry ? ' (não gravado)' : ''}`,
);
for (const l of pack.leaders) console.log(`  ${l.leader} ${l.name}: ${l.sample.games} jogos, ${l.sample.decisions} decisões, lista ${l.list.source} (${l.list.lists}) | ${l.reasons.join('; ')}`);
