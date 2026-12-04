// Torneio expresso (docs/plano-secao-sala-do-tempo.md, fase 2): um torneio simulado de uma pessoa só, que o
// servidor monta e toca sozinho. O jogador escolhe o deck e o número de rodadas; o evento tem 2^rodadas jogadores,
// todos os outros virtuais, com os decks do meta do momento (os de `data/decks/meta` que valem no Standard) na
// proporção do último pacote do meta. Suíço em melhor de 1, sem top cut: a rodada começa na hora e a seguinte sai
// quando a mesa do jogador termina.
//
// É o motor do torneio simulado (`chamber.ts`) com um evento montado na hora e guardado no próprio torneio
// (`tournaments.chamber_preset`), em vez de lido de `data/chamber`.

import type { DB, StoredDeck } from '../db';
import type { MetaPack } from '../meta/pack';
import { advanceChamber, type ChamberPreset, entrants, playableBuiltins } from './chamber';
import { roundComplete } from './clock';
import { getChamberPreset, getTournament, listMatches, listPlayers, listRunningChamber, startRound, type Tournament } from './store';

/** A marca do torneio expresso em `tournaments.chamber` (não é nome de arquivo: nunca bate com um preset de `data/chamber`). */
export const EXPRESS_CHAMBER = '@express';
export const isExpress = (t: Pick<Tournament, 'chamber'>) => t.chamber === EXPRESS_CHAMBER;

/** Rodadas que o jogador pode pedir (o evento tem 2^rodadas jogadores: de 4 a 128). */
export const MIN_EXPRESS_ROUNDS = 2;
export const MAX_EXPRESS_ROUNDS = 7;
export const expressSize = (rounds: number) => 2 ** rounds;
/** Torneios expressos guardados por conta (os mais antigos saem quando um novo é aberto). */
export const KEEP_EXPRESS = 20;

/** De onde saiu a proporção dos decks: a presença no meta global, o meta semanal, o top 8 dos torneios da semana, ou partes iguais. */
export type ExpressBasis = 'global' | 'meta' | 'tournaments' | 'even';

export interface ExpressDeck {
  deckId: string;
  deckName: string;
  leader: string;
  /** Fração dos virtuais do evento com este deck (a soma dá 1). */
  share: number;
}

export interface ExpressField {
  format: 'standard';
  /** Com a próxima coleção: ligado quando algum deck do meta só vale com as cartas de spoiler. */
  spoilers: boolean;
  decks: ExpressDeck[];
  basis: ExpressBasis;
  /** O pacote do meta de onde saiu a proporção (null: nenhum pacote gerado ainda). */
  pack: { id: string; createdAt: string } | null;
  /** Taxa de vitória entre os Líderes do campo (do pacote), para as mesas só de virtuais. */
  matchups: ChamberPreset['matchups'];
}

/** Partidas mínimas de um confronto do pacote para ele pesar nas mesas estatísticas. */
const MIN_MATCHUP_GAMES = 20;

/**
 * O peso de cada Líder no pacote, pela primeira medida que diz algo sobre algum deles: as partidas do Líder no
 * meta global (a soma dos confrontos), as do meta semanal, ou as aparições no top 8 dos torneios da semana.
 * Quem não aparece na medida escolhida fica com metade do menor peso (entra no evento, mas pouco).
 */
export function packWeights(pack: MetaPack | null, leaders: string[]): { basis: ExpressBasis; weights: Map<string, number> } {
  const even = () => ({ basis: 'even' as const, weights: new Map(leaders.map((l) => [l, 1])) });
  if (!pack || !leaders.length) return even();
  const sum = (rows: Array<{ leader: string; n: number }>) => {
    const out = new Map<string, number>();
    for (const r of rows) out.set(r.leader, (out.get(r.leader) ?? 0) + r.n);
    return out;
  };
  const metaRows = new Map<string, number>();
  for (const r of [...(pack.meta?.played ?? []), ...(pack.meta?.winning ?? [])]) metaRows.set(r.leader, r.games);
  const measures: Array<[ExpressBasis, Map<string, number>]> = [
    ['global', pack.matchupQueue ? sum(pack.leaders.map((l) => ({ leader: l.leader, n: l.matchups.reduce((s, m) => s + m.games, 0) }))) : new Map()],
    ['meta', metaRows],
    ['tournaments', sum(pack.tournaments.flatMap((t) => t.top.map((r) => ({ leader: r.leader, n: 1 }))))],
  ];
  for (const [basis, measure] of measures) {
    const known = leaders.map((l) => measure.get(l) ?? 0).filter((n) => n > 0);
    if (!known.length) continue;
    const floor = Math.min(...known) / 2;
    return { basis, weights: new Map(leaders.map((l) => [l, measure.get(l) || floor])) };
  }
  return even();
}

/** Os confrontos do pacote entre os Líderes dados, como a matriz de um preset (só os com partidas suficientes). */
export function packMatchups(pack: MetaPack | null, leaders: string[]): ChamberPreset['matchups'] {
  const out: ChamberPreset['matchups'] = {};
  if (!pack) return out;
  const field = new Set(leaders);
  for (const l of pack.leaders) {
    if (!field.has(l.leader)) continue;
    for (const m of l.matchups) {
      if (!field.has(m.oppLeader) || m.oppLeader === l.leader || m.games < MIN_MATCHUP_GAMES) continue;
      (out[l.leader] ??= {})[m.oppLeader] = Math.min(0.95, Math.max(0.05, m.wins / m.games));
    }
  }
  return out;
}

/**
 * O campo do torneio expresso agora: os decks do meta que valem no Standard e a fração de cada um. Um deck do
 * meta que só vale com a próxima coleção liga os spoilers do evento (senão ele ficaria de fora). Sem nenhum deck
 * do meta jogável, `decks` vem vazio e o torneio não abre.
 */
export function expressField(db: DB, pack: MetaPack | null, at: Date): ExpressField {
  const metaOf = (spoilers: boolean): StoredDeck[] =>
    playableBuiltins(db, { format: 'standard', spoilers }, at)
      .filter((d) => d.group === 'meta')
      .sort((a, b) => a.id.localeCompare(b.id));
  const plain = metaOf(false);
  const open = metaOf(true);
  const spoilers = open.length > plain.length;
  const decks = spoilers ? open : plain;
  const leaders = [...new Set(decks.map((d) => d.leader))];
  const { basis, weights } = packWeights(pack, leaders);
  // Dois decks do meta com o mesmo Líder dividem a fatia dele.
  const perLeader = new Map<string, number>();
  for (const d of decks) perLeader.set(d.leader, (perLeader.get(d.leader) ?? 0) + 1);
  const raw = decks.map((d) => (weights.get(d.leader) ?? 0) / perLeader.get(d.leader)!);
  const total = raw.reduce((s, w) => s + w, 0);
  return {
    format: 'standard',
    spoilers,
    decks: decks.map((d, i) => ({ deckId: d.id, deckName: d.name, leader: d.leader, share: total > 0 ? raw[i] / total : 1 / decks.length })),
    basis,
    pack: pack ? { id: pack.id, createdAt: pack.createdAt } : null,
    matchups: packMatchups(pack, leaders),
  };
}

/** O evento do torneio expresso, no formato de um preset do torneio simulado: só os decks do meta, sem "outros". */
export function expressPreset(field: ExpressField, rounds: number, name: string): ChamberPreset {
  return {
    id: EXPRESS_CHAMBER,
    name,
    description: '',
    format: field.format,
    spoilers: field.spoilers,
    players: expressSize(rounds),
    rounds,
    topCut: null,
    bo3From: null,
    bo5From: null,
    leaders: field.decks.map((d) => ({ leader: d.leader, share: d.share, deck: d.deckId })),
    matchups: field.matchups,
  };
}

/** O evento guardado num torneio (o do expresso); null se o torneio não tem um ou o JSON não serve. */
export function frozenPreset(db: DB, t: Pick<Tournament, 'id' | 'chamber'>): ChamberPreset | null {
  if (!t.chamber) return null;
  const raw = getChamberPreset(db, t.id) as Partial<ChamberPreset> | null;
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.leaders) || typeof raw.players !== 'number') return null;
  return { ...(raw as ChamberPreset), id: t.chamber, matchups: raw.matchups ?? {} };
}

/**
 * Toca um torneio expresso até onde dá sem o jogador: inicia a rodada gerada e, com a rodada completa (a mesa do
 * jogador terminou, ele saiu ou está de bye), gera a seguinte ou encerra. Devolve se algo andou.
 */
export function runExpress(db: DB, id: string, at: string): boolean {
  let moved = false;
  // Cada volta inicia ou fecha uma rodada: o teto cobre as rodadas todas com folga.
  for (let guard = 0; guard < 4 * MAX_EXPRESS_ROUNDS; guard++) {
    const t = getTournament(db, id);
    if (!t || !isExpress(t) || t.status !== 'running') break;
    if (!t.roundStartedAt) {
      startRound(db, t.id, at);
      moved = true;
      continue;
    }
    const matches = listMatches(db, t.id);
    if (!roundComplete(t, matches)) break;
    const preset = frozenPreset(db, t);
    if (!preset) break;
    advanceChamber(db, t, preset, entrants(db, t, listPlayers(db, t.id)), matches, at);
    moved = true;
  }
  return moved;
}

/** Toca todos os torneios expressos em andamento (o relógio dos torneios chama: cobre o resultado lançado à mão). */
export function runAllExpress(db: DB, at: string): string[] {
  return listRunningChamber(db, EXPRESS_CHAMBER)
    .filter((t) => runExpress(db, t.id, at))
    .map((t) => t.id);
}
