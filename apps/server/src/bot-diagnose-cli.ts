// Diagnóstico de partidas contra o Bot do Time (apps/server/src/diagnose/core.ts): os replays baixados da mesa
// ("⤓ Baixar replay") viram um relatório com, em cada turno do bot, as melhores linhas e o que cada lente diz delas.
//
//   npm run bot:diagnose -w @gumgum/server -- [opções] <replay.json | pasta> ...
//
//   --cards <arquivo.json>      as cartas (lista de CardData, como a de GET /api/cards); padrão: o banco (DB_PATH)
//   --out <arquivo.md>          o relatório (padrão: diagnostico-bot.md na pasta em que o comando rodou)
//   --bot-seat <0|1>            o lado do bot (padrão: o lado chamado "Bot", senão o 1)
//   --linhas <N>                linhas da busca do turno por turno (padrão 4)
//   --mundos <N>                mundos da lente de dois turnos (padrão 6)
//   --simulacoes <N>            partidas simuladas até o fim por linha (padrão 8; 0 desliga, e o veredito some)
//   --nivel <normal|hard|team>  o bot das partidas simuladas e do oráculo (padrão normal; hard é umas 5 vezes mais lento)
//   --folga <N>                 pontos de chance para um turno ser decisivo (padrão 35)
//   --seed <N>                  semente (padrão 100)
//   --jobs <N>                  processos, um replay por vez em cada (padrão: os núcleos menos um)
//   --defesa                    em vez das linhas do turno, as decisões de defesa do bot no turno do oponente
//                               (Counter, bloqueio, habilidade de campo), com o que o Bot do Time de hoje faria em
//                               cada uma (D20); relatório padrão: defesa-bot.md
//   --pesos <json>              com --defesa: pesos por cima dos padrão do bot de hoje, como na régua
//                               (por exemplo '{"clockDie":3000}'), para medir uma mudança de peso
//
// O diagnóstico usa só o que o replay tem: as duas listas, a semente e as jogadas. A mão do oponente entra só no
// oráculo e nas partidas simuladas; a busca do bot e a lente de dois turnos a sorteiam do deck provável do Líder.

import { type ChildProcess, fork } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { basename, join } from 'node:path';
import { type BotWeights, brasiliaDate, type CardData, type DeckList, type DeckProfile, isBotLevel, type PlayerId, validateProfile } from '@gumgum/engine';
import { DEFAULT_DIAGNOSE, type DiagnoseOptions, diagnoseReplay, type GameReport, type MetaDeck } from './diagnose/core';
import { DEFAULT_DEFENSE, type DefenseReport, defenseReplay, renderDefense, summarize } from './diagnose/defense';
import { renderReport, VERDICTS } from './diagnose/report';
import { cliPath, DATA_DIR, DB_PATH, fromUserCwd } from './paths';
import { cardsOf } from './regua/core';
import type { ReplayFileInput } from './team/trace';

type Job = { path: string; name: string };
type ToWorker = { type: 'init'; cards: CardData[]; meta: MetaDeck[]; opts: DiagnoseOptions; seat?: PlayerId; defense: boolean; weights?: Partial<BotWeights> } | { type: 'job'; job: Job };
type FromWorker = { type: 'result'; report: GameReport } | { type: 'defense'; report: DefenseReport } | { type: 'error'; message: string };

const META = join(DATA_DIR, 'decks', 'meta');
const args = process.argv.slice(2);

function opt(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function die(message: string): never {
  console.error(message);
  process.exit(1);
}

function num(name: string, fallback: number, min = 0): number {
  const raw = opt(name);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min) die(`--${name} precisa ser um inteiro a partir de ${min}.`);
  return n;
}

function worker() {
  let init: Extract<ToWorker, { type: 'init' }> | null = null;
  process.on('message', (m: ToWorker) => {
    if (m.type === 'init') {
      init = m;
      return;
    }
    try {
      if (!init) throw new Error('replay pedido antes das cartas');
      const file = JSON.parse(readFileSync(m.job.path, 'utf8')) as ReplayFileInput;
      if (init.defense) {
        const opts = { sims: init.opts.botSims, seed: init.opts.seed, weights: init.weights };
        process.send!({ type: 'defense', report: defenseReplay(m.job.name, file, init.cards, init.meta, opts, init.seat) } satisfies FromWorker);
      } else process.send!({ type: 'result', report: diagnoseReplay(m.job.name, file, init.cards, init.meta, init.opts, init.seat) } satisfies FromWorker);
    } catch (e) {
      process.send!({ type: 'error', message: `${m.job.name}: ${e instanceof Error ? (e.stack ?? e.message) : String(e)}` } satisfies FromWorker);
    }
  });
}

/** Os replays: os arquivos dados e os .json das pastas dadas. */
function replayFiles(): Job[] {
  const flags = new Set(['--cards', '--out', '--bot-seat', '--linhas', '--mundos', '--simulacoes', '--nivel', '--folga', '--seed', '--jobs', '--pesos']);
  const refs = args.filter((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
  if (!refs.length) die('Passe os replays: npm run bot:diagnose -w @gumgum/server -- --cards cartas.json replay1.json replay2.json (ou uma pasta).');
  const out: Job[] = [];
  for (const ref of refs) {
    const path = fromUserCwd(ref);
    if (!existsSync(path)) die(`Não achei ${path}.`);
    if (statSync(path).isDirectory()) {
      for (const f of readdirSync(path).filter((x) => x.endsWith('.json')).sort()) out.push({ path: join(path, f), name: f });
    } else out.push({ path, name: basename(path) });
  }
  return out;
}

function loadMeta(): MetaDeck[] {
  return readdirSync(META)
    .filter((f) => f.endsWith('.json') && !f.endsWith('.profile.json'))
    .sort()
    .map((f) => {
      const id = f.replace(/\.json$/, '');
      const list = JSON.parse(readFileSync(join(META, f), 'utf8')) as DeckList;
      const profilePath = join(META, `${id}.profile.json`);
      let profile: DeckProfile | null = null;
      if (existsSync(profilePath)) {
        const p = validateProfile(JSON.parse(readFileSync(profilePath, 'utf8')));
        if (typeof p !== 'string') profile = p as DeckProfile;
      }
      return { id, list, profile };
    });
}

async function loadCards(lists: DeckList[]): Promise<CardData[]> {
  const file = opt('cards');
  let all: CardData[];
  if (file) {
    const path = fromUserCwd(file);
    if (!existsSync(path)) die(`--cards: arquivo não encontrado (${path}).`);
    all = JSON.parse(readFileSync(path, 'utf8')) as CardData[];
  } else {
    const { getCards, openDb } = await import('./db');
    const ids = [...new Set(lists.flatMap((d) => [d.leader, ...d.cards.map((c) => c.id)]).map((id) => id.split('_')[0]))];
    all = getCards(openDb(DB_PATH), ids) as CardData[];
  }
  const { cards, missing } = cardsOf(all, lists);
  if (missing.length) die(`Cartas que faltam (${file ?? DB_PATH}): ${missing.join(', ')}. Baixe as cartas de novo (curl -sS https://gumgumfight.app/api/cards -o cartas.json).`);
  return cards;
}

async function main() {
  const jobs = replayFiles();
  const level = opt('nivel') ?? DEFAULT_DIAGNOSE.rolloutLevel;
  if (!isBotLevel(level) || level === 'easy') die('--nivel precisa ser normal, hard ou team.');
  const seatRaw = opt('bot-seat');
  if (seatRaw !== undefined && seatRaw !== '0' && seatRaw !== '1') die('--bot-seat precisa ser 0 ou 1.');
  const seat = seatRaw === undefined ? undefined : (Number(seatRaw) as PlayerId);
  const opts: DiagnoseOptions = {
    lines: num('linhas', DEFAULT_DIAGNOSE.lines, 1),
    worlds: num('mundos', DEFAULT_DIAGNOSE.worlds, 1),
    rollouts: num('simulacoes', DEFAULT_DIAGNOSE.rollouts, 0),
    rolloutLevel: level,
    rolloutSims: DEFAULT_DIAGNOSE.rolloutSims,
    botSims: DEFAULT_DIAGNOSE.botSims,
    gap: num('folga', DEFAULT_DIAGNOSE.gap * 100, 1) / 100,
    seed: num('seed', DEFAULT_DIAGNOSE.seed),
  };
  const meta = loadMeta();
  const files = jobs.map((j) => {
    try {
      return JSON.parse(readFileSync(j.path, 'utf8')) as ReplayFileInput;
    } catch {
      return die(`${j.path} não é json válido.`);
    }
  });
  const lists = [...meta.map((m) => m.list), ...files.flatMap((f) => (Array.isArray(f.decks) ? f.decks : []))];
  const cards = await loadCards(lists);
  const parallel = Math.max(1, Math.min(jobs.length, num('jobs', Math.max(1, availableParallelism() - 1), 1)));
  const defense = args.includes('--defesa');
  let weights: Partial<BotWeights> | undefined;
  if (opt('pesos')) {
    try {
      weights = JSON.parse(opt('pesos')!) as Partial<BotWeights>;
    } catch {
      die('--pesos precisa ser um json, por exemplo \'{"clockDie":3000}\'.');
    }
  }
  if (defense) console.log(`${jobs.length} replay(s), ${parallel} processo(s) · decisões de defesa, Bot do Time com ${DEFAULT_DEFENSE.sims} simulações por decisão`);
  else console.log(`${jobs.length} replay(s), ${parallel} processo(s) · ${opts.lines} linhas, ${opts.worlds} mundos, ${opts.rollouts} partidas simuladas por linha (bot ${opts.rolloutLevel})`);

  const t0 = Date.now();
  const reports: GameReport[] = new Array(jobs.length);
  const defenses: DefenseReport[] = new Array(jobs.length);
  const children: ChildProcess[] = [];
  let next = 0;
  let done = 0;
  await new Promise<void>((resolve, reject) => {
    const feed = (child: ChildProcess) => {
      if (next >= jobs.length) return;
      const i = next++;
      child.once('message', (m: FromWorker) => {
        if (m.type === 'error') {
          reject(new Error(m.message));
          return;
        }
        done++;
        const secs = Math.round((Date.now() - t0) / 1000);
        if (m.type === 'defense') {
          defenses[i] = m.report;
          const r = m.report;
          console.log(`${done}/${jobs.length} ${r.file}: ${r.error ? `erro (${r.error})` : `${r.decisions.length} decisões de defesa, ${r.decisions.filter((d) => d.changed).length} mudam`} | ${secs} s`);
        } else {
          reports[i] = m.report;
          const r = m.report;
          const decisive = r.bot.filter((t) => t.verdict !== 'igual').length;
          console.log(`${done}/${jobs.length} ${r.file}: ${r.error ? `erro (${r.error})` : `${r.bot.length} turnos do bot, ${decisive} decisivo(s)`} | ${secs} s`);
        }
        if (done === jobs.length) resolve();
        else feed(child);
      });
      child.send({ type: 'job', job: jobs[i] } satisfies ToWorker);
    };
    for (let k = 0; k < parallel; k++) {
      const child = fork(cliPath('bot-diagnose-cli'), ['--worker'], { execArgv: process.execArgv });
      child.on('exit', (code) => {
        if (done < jobs.length && code) reject(new Error(`um processo do diagnóstico parou no meio (código ${code})`));
      });
      children.push(child);
      child.send({ type: 'init', cards, meta, opts, seat, defense, weights } satisfies ToWorker);
      feed(child);
    }
  }).finally(() => children.forEach((c) => c.kill()));

  if (defense) {
    const out = fromUserCwd(opt('out') ?? 'defesa-bot.md');
    const header = `# Defesa do Bot do Time nas partidas de gente (${brasiliaDate(new Date())})\n\n${jobs.length} replay(s). Em cada pergunta ao bot no turno do oponente, o que ele fez na partida e o que o Bot do Time de hoje faria na mesma posição (${DEFAULT_DEFENSE.sims} simulações por decisão, semente ${opts.seed}).`;
    writeFileSync(out, `${renderDefense(defenses, header)}\n`);
    const sum = summarize(defenses);
    console.log(`  ataques ao Líder que a mão segurava: ${sum.coverable}; segurou na partida ${sum.playedDefended}, hoje ${sum.nowDefended}`);
    console.log(`  habilidades de campo: ${sum.abilities}; aceitou na partida ${sum.playedYes}, hoje ${sum.nowYes}`);
    console.log(`Relatório em ${out}`);
    return;
  }
  const out = fromUserCwd(opt('out') ?? 'diagnostico-bot.md');
  writeFileSync(out, `${renderReport(reports, cards, opts, brasiliaDate(new Date()))}\n`);
  const turns = reports.flatMap((r) => r.bot);
  for (const v of Object.keys(VERDICTS) as Array<keyof typeof VERDICTS>) console.log(`  ${VERDICTS[v]}: ${turns.filter((t) => t.verdict === v).length}`);
  console.log(`Relatório em ${out}`);
}

if (args.includes('--worker')) worker();
else
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
