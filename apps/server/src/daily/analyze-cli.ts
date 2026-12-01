// Mede os desafios do catálogo (ou um desafio num arquivo JSON) com o analisador do motor: passos da linha mais curta,
// parte das linhas que resolve, armadilhas e o nível medido ao lado do nível declarado.
//
//   npm run daily:analyze -w @gumgum/server                 todos os do catálogo
//   npm run daily:analyze -w @gumgum/server -- isca usopp   só estes
//   npm run daily:analyze -w @gumgum/server -- rascunho.json [--line]   um desafio (ou uma lista) em JSON
//
// `--line` mostra a linha mais curta que resolve, pelo nome das cartas. Usa as cartas e os decks de `data/`.

import { readFileSync } from 'node:fs';
import {
  type Action,
  analyzeChallenge,
  buildChallenge,
  type CardData,
  type ChallengeSpec,
  type DeckList,
  type GameState,
  playMoves,
  runChallenge,
} from '@gumgum/engine';
import { getCards, getDeck, openDb } from '../db';
import { seed } from '../seed';
import { type CatalogChallenge, DAILY_CATALOG } from './catalog';

const db = openDb(':memory:');
seed(db);

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const names = args.filter((a) => !a.startsWith('--'));
const maxStates = Number([...flags].find((f) => f.startsWith('--max='))?.slice(6) ?? 200_000);

type Draft = ChallengeSpec & Partial<Pick<CatalogChallenge, 'solution' | 'wrong'>>;
let list: Draft[] = DAILY_CATALOG;
const file = names.find((n) => n.endsWith('.json'));
if (file) {
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as Draft | Draft[];
  list = Array.isArray(parsed) ? parsed : [parsed];
  const only = names.filter((n) => n !== file);
  if (only.length) list = list.filter((c) => only.includes(c.id));
} else if (names.length) list = DAILY_CATALOG.filter((c) => names.includes(c.id));

function build(c: ChallengeSpec): GameState {
  const decks = c.decks.map((id) => {
    const d = getDeck(db, id);
    if (!d) throw new Error(`deck ${id} não encontrado`);
    return d as DeckList;
  });
  const cards = getCards(db, [...new Set(decks.flatMap((d) => [d.leader, ...d.cards.map((x) => x.id)]))]) as CardData[];
  return buildChallenge({ seed: c.seed, cards, players: [{ name: 'Você', deck: decks[0] }, { name: 'Oponente', deck: decks[1] }] }, c);
}

/** Uma jogada pelo nome das cartas, na mesa `s` (a de antes da jogada). */
function describe(s: GameState, a: Action): string {
  const name = (uid: string) => {
    const owner = s.players.findIndex((p) => p.leader.uid === uid);
    if (owner >= 0) return owner === 0 ? 'Líder' : 'Líder dele';
    const def = s.defs[s.cards[uid]?.cardId ?? ''];
    return def ? `${def.name} (${s.cards[uid].cardId})` : uid;
  };
  switch (a.type) {
    case 'playCard':
      return `joga ${name(a.uid)}`;
    case 'attachDon':
      return `DON!! em ${name(a.target)}`;
    case 'activate':
      return `ativa ${name(a.uid)}`;
    case 'attack':
      return `${name(a.attacker)} ataca ${name(a.target)}`;
    case 'choose':
      return `escolhe ${a.uids.length ? a.uids.map(name).join(', ') : 'nada'}`;
    case 'counter':
      return `Counter com ${name(a.uid)}`;
    case 'answer':
      return a.yes ? 'sim' : 'não';
    case 'option':
      return `opção ${a.index + 1}`;
    case 'pass':
      return 'passa';
    case 'endTurn':
      return 'passa a vez';
    default:
      return a.type;
  }
}

const pct = (n: number) => `${(n * 100).toFixed(n < 0.1 ? 1 : 0)}%`;
const LEVEL = ['?', 'Fácil', 'Médio', 'Difícil'];

for (const c of list) {
  let start: GameState;
  try {
    start = build(c);
  } catch (e) {
    console.log(`${c.id}: a mesa não monta: ${e instanceof Error ? e.message : String(e)}`);
    continue;
  }
  const t0 = Date.now();
  const a = analyzeChallenge(start, c, { maxStates });
  const declared = c.level ?? 1;
  const mark = a.level === null ? '' : a.level === declared ? '' : `  ← medido ${LEVEL[a.level]}`;
  console.log(
    `${c.id.padEnd(14)} ${c.goal.padEnd(7)} ${LEVEL[declared].padEnd(7)} ` +
      (a.solvable
        ? `passos ${String(a.steps).padStart(2)} | resolvem ${a.winningLines}/${a.lines} | acaso ${pct(a.luck)} | armadilhas ${a.traps} | soluções ${a.plans} | 1ª jogada ${a.goodFirstMoves}/${a.firstMoves}`
        : 'SEM SOLUÇÃO') +
      ` | ${a.states} mesas${a.complete ? '' : ' (INCOMPLETO)'} ${Date.now() - t0} ms${mark}`,
  );
  if (c.solution) {
    const run = playMoves(start, c, c.solution);
    if (run.status !== 'solved' || run.error) console.log(`   ! a solução escrita não resolve (${run.status}${run.error ? `: ${run.error.message}` : ''})`);
  }
  if (c.wrong) {
    const run = playMoves(start, c, c.wrong);
    if (run.status !== 'failed' || run.error) console.log(`   ! a linha errada não falha (${run.status}${run.error ? `: ${run.error.message}` : ''})`);
  }
  if (flags.has('--line') && a.solvable) {
    let s = runChallenge(start, c, []).state;
    for (const act of a.solution) {
      console.log(`   ${describe(s, act)}`);
      s = runChallenge(s, c, [act]).state;
    }
  }
}
