// A régua do bot (docs/plano-bot-competitivo.md, seção 4.1): duas versões do bot, uma contra a outra, nos decks do
// meta, em partidas pareadas, com intervalo de 95% e parada antecipada.
//
//   npm run bot:regua -w @gumgum/server -- --a <versão> --b <versão> [opções]
//
//   --a, --b <nível|arquivo.json>   a versão: um nível (easy, normal, hard, team), como o servidor o joga, ou um
//                                   arquivo json: { "level": "team", "name"?, "profile"?, "handGuess"?, "maxSims"?,
//                                   "weights"?: { ...pesos por cima dos padrões }, "planner"?: { "beamWidth"?,
//                                   "maxDepth"?, "maxChoices"? }, "salt"?: N }
//                                   (`salt` muda só o desempate aleatório: a mesma versão com `salt` diferente
//                                   mede o ruído da régua)
//   --decks <id,id,...>             os decks (ids de data/decks/meta); padrão: todos
//   --games <N>                     teto de partidas (padrão 1500; a série joga de 4 em 4)
//   --min <N>                       quartetos antes de o teste sequencial poder decidir (padrão 30)
//   --seed <N>                      semente da série (padrão 100)
//   --jobs <N>                      processos (padrão: os núcleos da máquina menos um)
//   --cards <arquivo.json>          as cartas (lista de CardData, como a de GET /api/cards); padrão: o banco (DB_PATH)
//   --ate-o-teto                    sem parada antecipada: joga todas as partidas
//   --sem-registro                  não grava a linha em docs/bot-regua-registro.md
//
// Uma série dá o mesmo resultado em qualquer máquina e com qualquer --jobs: a busca para por um teto de simulações
// (`maxSims`, padrão 800), não pelo relógio.

import { type ChildProcess, fork } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { brasiliaDate, type CardData, type DeckList, type DeckProfile, isBotLevel, validateProfile } from '@gumgum/engine';
import { cliPath, DATA_DIR, DB_PATH, fromUserCwd, ROOT } from './paths';
import { type BotVersion, cardsOf, parseVersion, playQuartet, type QuartetResult, type ReguaContext, reguaDeck, versionOfLevel } from './regua/core';
import { deckTable, progressLine, REGISTRY_HEADER, registryRow, runSeries, seriesLine } from './regua/run';

type ToWorker = { type: 'init'; ctx: ReguaContext } | { type: 'quartet'; q: number };
type FromWorker = { type: 'result'; result: QuartetResult } | { type: 'error'; message: string };

const args = process.argv.slice(2);

// ---------------------------------------------------------------------------
// Processo que joga os quartetos
// ---------------------------------------------------------------------------

function worker() {
  let ctx: ReguaContext | null = null;
  process.on('message', (m: ToWorker) => {
    if (m.type === 'init') {
      ctx = m.ctx;
      return;
    }
    try {
      if (!ctx) throw new Error('quarteto pedido antes das cartas e dos decks');
      process.send!({ type: 'result', result: playQuartet(ctx, m.q) } satisfies FromWorker);
    } catch (e) {
      process.send!({ type: 'error', message: e instanceof Error ? (e.stack ?? e.message) : String(e) } satisfies FromWorker);
    }
  });
}

class Pool {
  private idle: ChildProcess[] = [];
  private waiting = new Map<ChildProcess, { ok: (r: QuartetResult) => void; fail: (e: Error) => void }>();
  private all: ChildProcess[] = [];
  private closed = false;

  constructor(jobs: number, ctx: ReguaContext) {
    for (let i = 0; i < jobs; i++) {
      const child = fork(cliPath('bot-regua-cli'), ['--worker'], { execArgv: process.execArgv });
      child.send({ type: 'init', ctx } satisfies ToWorker);
      child.on('message', (m: FromWorker) => {
        const job = this.waiting.get(child);
        this.waiting.delete(child);
        this.idle.push(child);
        if (!job) return;
        if (m.type === 'result') job.ok(m.result);
        else job.fail(new Error(m.message));
      });
      child.on('exit', (code) => {
        if (this.closed) return;
        this.waiting.get(child)?.fail(new Error(`um processo da régua parou no meio (código ${code})`));
        this.waiting.delete(child);
      });
      this.all.push(child);
      this.idle.push(child);
    }
  }

  /** A série nunca pede mais quartetos ao mesmo tempo do que há processos. */
  play(q: number): Promise<QuartetResult> {
    const child = this.idle.pop();
    if (!child) return Promise.reject(new Error('sem processo livre na régua'));
    return new Promise((ok, fail) => {
      this.waiting.set(child, { ok, fail });
      child.send({ type: 'quartet', q } satisfies ToWorker);
    });
  }

  close() {
    this.closed = true;
    for (const c of this.all) c.kill();
  }
}

// ---------------------------------------------------------------------------
// A série
// ---------------------------------------------------------------------------

function opt(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}
function num(name: string, fallback: number): number {
  const raw = opt(name);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) die(`--${name} precisa ser um número positivo (veio "${raw}").`);
  return Math.floor(n);
}
function die(msg: string): never {
  console.error(msg);
  process.exit(1);
}

const META = join(DATA_DIR, 'decks', 'meta');
const REGISTRY = join(ROOT, 'docs', 'bot-regua-registro.md');

function loadVersion(flag: 'a' | 'b'): BotVersion {
  const ref = opt(flag);
  if (!ref) die(`Falta --${flag} <nível|arquivo.json>.`);
  if (isBotLevel(ref)) return versionOfLevel(ref);
  const path = fromUserCwd(ref);
  if (!existsSync(path)) die(`--${flag}: "${ref}" não é um nível (easy, normal, hard, team) nem um arquivo que existe (${path}).`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    die(`--${flag}: ${path} não é json válido (${e instanceof Error ? e.message : e}).`);
  }
  const v = parseVersion(raw, ref.split('/').pop()!.replace(/\.json$/, ''));
  return typeof v === 'string' ? die(`--${flag} (${path}): ${v}.`) : v;
}

function loadDecks(): Array<{ id: string; list: DeckList; profile: DeckProfile | null }> {
  const all = readdirSync(META)
    .filter((f) => f.endsWith('.json') && !f.endsWith('.profile.json'))
    .map((f) => f.replace(/\.json$/, ''))
    .sort();
  const ids = opt('decks')
    ? opt('decks')!
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : all;
  const unknown = ids.filter((id) => !all.includes(id));
  if (unknown.length) die(`Deck que não está em data/decks/meta: ${unknown.join(', ')}. Os que existem: ${all.join(', ')}.`);
  if (new Set(ids).size < 2) die('A régua precisa de pelo menos 2 decks diferentes.');
  return [...new Set(ids)].map((id) => {
    const list = JSON.parse(readFileSync(join(META, `${id}.json`), 'utf8')) as DeckList;
    const profilePath = join(META, `${id}.profile.json`);
    let profile: DeckProfile | null = null;
    if (existsSync(profilePath)) {
      const p = validateProfile(JSON.parse(readFileSync(profilePath, 'utf8')));
      if (typeof p === 'string') die(`Perfil inválido (${profilePath}): ${p}`);
      profile = p as DeckProfile;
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
    // O banco só é aberto sem --cards (os processos que jogam os quartetos não o abrem).
    const { getCards, openDb } = await import('./db');
    const ids = [...new Set(lists.flatMap((d) => [d.leader, ...d.cards.map((c) => c.id)]).map((id) => id.split('_')[0]))];
    all = getCards(openDb(DB_PATH), ids) as CardData[];
  }
  const { cards, missing } = cardsOf(all, lists);
  if (missing.length) die(`Cartas que faltam (${file ?? DB_PATH}): ${missing.join(', ')}. Importe as cartas (npm run cards:import) ou passe --cards.`);
  return cards;
}

function writeRegistry(row: string) {
  if (!existsSync(REGISTRY)) {
    writeFileSync(
      REGISTRY,
      '# Régua do bot: registro\n\n' +
        'As séries da régua do bot ([plano](plano-bot-competitivo.md), seção 4.1), uma linha por série, a mais nova embaixo.\n' +
        'Cada série compara duas versões do bot, A e B, em partidas pareadas nos decks do meta. "Pontos de A" é a fração das\n' +
        'partidas que A ganhou (partida sem fim vale meia).\n\n' +
        `${REGISTRY_HEADER}\n`,
    );
  }
  const text = readFileSync(REGISTRY, 'utf8');
  appendFileSync(REGISTRY, `${text.endsWith('\n') ? '' : '\n'}${row}\n`);
}

async function main() {
  const a = loadVersion('a');
  const b = loadVersion('b');
  const loaded = loadDecks();
  const cards = await loadCards(loaded.map((d) => d.list));
  const decks = loaded.map((d) => reguaDeck(d.id, d.list, d.profile, cards));
  const seed = num('seed', 100);
  const maxQuartets = Math.ceil(num('games', 1500) / 4);
  const minQuartets = Math.min(maxQuartets, num('min', 30));
  const jobs = Math.min(maxQuartets, num('jobs', Math.max(1, availableParallelism() - 1)));
  const earlyStop = !args.includes('--ate-o-teto');
  const labels = { a: a.name, b: b.name, decks: decks.length, seed };

  console.log(`A: ${JSON.stringify(a)}`);
  console.log(`B: ${JSON.stringify(b)}`);
  console.log(`${decks.length} decks (${decks.map((d) => d.id).join(', ')})`);
  console.log(`até ${maxQuartets * 4} partidas (${maxQuartets} quartetos), semente ${seed}, ${jobs} processo(s)${earlyStop ? `, parada antecipada a partir de ${minQuartets} quartetos` : ', sem parada antecipada'}`);

  const t0 = Date.now();
  const seconds = () => Math.round((Date.now() - t0) / 1000);
  const pool = new Pool(jobs, { cards, decks, a, b, seed });
  let lastLog = 0;
  try {
    const result = await runSeries({
      maxQuartets,
      minQuartets,
      earlyStop,
      jobs,
      play: (q) => pool.play(q),
      onProgress: (p) => {
        if (Date.now() - lastLog < 30_000 || p.quartets.length >= maxQuartets) return;
        lastLog = Date.now();
        console.log(`${progressLine(p, maxQuartets * 4)} | ${seconds()} s`);
      },
    });
    console.log(`\nCada versão com cada deck:\n${deckTable(result)}\n`);
    console.log(`FINAL ${seriesLine(result, labels)} | ${seconds()} s`);
    if (!args.includes('--sem-registro')) {
      writeRegistry(registryRow(result, labels, brasiliaDate()));
      console.log(`Linha gravada em ${REGISTRY}`);
    }
  } catch (e) {
    console.error(`A série parou: ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  } finally {
    pool.close();
  }
}

if (args.includes('--worker')) worker();
else void main();
