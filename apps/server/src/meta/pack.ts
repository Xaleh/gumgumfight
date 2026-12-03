// Pacote do meta (docs/plano-rotina-do-meta.md): o que a rotina semanal entrega para os guias e os perfis do Bot do
// Time. Por Líder, o dossiê das decisões (dos replays), a lista média, os confrontos do meta global e o que o deck do
// meta já tem (guia, perfil). Os Líderes são os do top 8 dos torneios da semana; sem torneio na semana, os 8 mais
// jogados e os 8 mais vitoriosos do meta semanal.
//
// Só lê o banco (a gravação do pacote fica com quem chama) e não leva nome nem conta de jogador.

import type { CardData } from '@gumgum/engine';
import { type DB, getCards } from '../db';
import { type DecisionRecord, extractMatch, selectMatches, type TurnRecord } from '../decisions/extract';
import { getGlobalSnapshot, type GlobalMatchup, listGlobalQueues } from '../stats/global';
import { leaderLists, leaderStats } from '../stats/store';
import type { MetaProfiles } from '../team/profiles';
import { standings } from '../tournaments/pairing';
import { listFinished, listMatches, listPlayers } from '../tournaments/store';
import { buildDossier, type DossierPlayer } from './dossier';
import { type AverageList, averageList, type CounterMix, counterMix, type WeightedList } from './lists';

export interface MetaPackOptions {
  /** Dia local da execução (AAAA-MM-DD): o id do pacote. */
  id: string;
  now?: Date;
  /** Janela dos torneios e do meta semanal, em dias (padrão 7). */
  days?: number;
  /** Janela das listas dos torneios que entram na lista média, em dias (padrão 60). */
  listDays?: number;
  /** Sem torneio na semana: janela das partidas da amostra de cada Líder, em dias (padrão 30), e o teto de partidas por Líder. */
  sampleDays?: number;
  maxMatches?: number;
  /** Líderes por critério (top 8 do torneio; 8 mais jogados; 8 mais vitoriosos). */
  top?: number;
  /** Decks do meta que já existem (para dizer o que cada Líder já tem). */
  profiles?: MetaProfiles | null;
  log?: (msg: string) => void;
}

export interface PackTournament {
  id: string;
  name: string;
  finishedAt: string | null;
  players: number;
  top: Array<{ rank: number; leader: string; wins: number; losses: number }>;
}

export interface PackMetaRow {
  leader: string;
  games: number;
  wins: number;
}

export interface PackLeader {
  leader: string;
  name: string;
  /** Por que o Líder entrou ("top 8 do Semanal #02 (#1)", "3º mais jogado (412 partidas)"). */
  reasons: string[];
  /** A amostra do dossiê: de onde veio e o tamanho. Com poucas partidas, o guia não se sustenta. */
  sample: { source: 'tournament' | 'matches'; matches: number; games: number; wins: number; decisions: number; failed: number };
  dossier: string;
  /** Lista média e de onde vieram as listas. */
  list: AverageList & { source: 'tournaments' | 'ranked' | 'none' };
  /** Confrontos do meta global (fila semanal), do mais jogado para o menos. */
  matchups: Array<{ oppLeader: string; name: string; games: number; wins: number }>;
  /** O deck do meta que já existe para o Líder, se houver. */
  deck: { id: string; hasGuide: boolean; hasProfile: boolean } | null;
}

export interface MetaPack {
  id: string;
  createdAt: string;
  /** `tournaments`: houve torneio na semana; `meta`: os Líderes saíram do meta semanal. */
  source: 'tournaments' | 'meta';
  window: { days: number; since: string };
  tournaments: PackTournament[];
  /** O meta semanal usado na seleção (só sem torneio): a fila global ou as partidas do próprio site. */
  meta: { source: string; played: PackMetaRow[]; winning: PackMetaRow[] } | null;
  /** Fila do meta global de onde vieram os confrontos (null: sem meta global sincronizado). */
  matchupQueue: string | null;
  leaders: PackLeader[];
  /** Composição de Counter das listas de cada Líder com listas nos torneios (o `counterCard`/`counterBig` do perfil). */
  counters: Record<string, CounterMix>;
  /** As cartas citadas (Líderes e listas médias), para quem lê o pacote sem o banco. */
  cards: Record<string, Pick<CardData, 'name' | 'category' | 'cost' | 'power' | 'counter' | 'text' | 'trigger' | 'colors' | 'types'>>;
}

/** Datas do banco (`datetime('now')`: UTC, sem fuso). */
const sqlTime = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
const DAY = 86_400_000;
const ordinal = (n: number) => `${n}º`;

/** A fila semanal do Standard no meta global: a de recompensa mais alta primeiro (os melhores jogadores), depois a aberta. */
function weeklyQueue(db: DB) {
  const queues = listGlobalQueues(db).filter((q) => q.format === 'standard' && q.window);
  queues.sort((a, b) => Number(b.minBounty === 1) - Number(a.minBounty === 1) || (a.minBounty ?? 0) - (b.minBounty ?? 0) || a.sort - b.sort);
  return queues.length ? getGlobalSnapshot(db, queues[0].key) : null;
}

/** Os mais jogados e os mais vitoriosos (com um mínimo de partidas, para um Líder de três jogos não liderar). */
export function pickMeta(rows: PackMetaRow[], top: number): { played: PackMetaRow[]; winning: PackMetaRow[] } {
  const total = rows.reduce((n, r) => n + r.games, 0);
  const min = Math.max(10, Math.ceil(total * 0.01));
  const played = [...rows].sort((a, b) => b.games - a.games || a.leader.localeCompare(b.leader)).slice(0, top);
  const winning = rows
    .filter((r) => r.games >= min)
    .sort((a, b) => b.wins / b.games - a.wins / a.games || b.games - a.games || a.leader.localeCompare(b.leader))
    .slice(0, top);
  return { played, winning };
}

export function buildMetaPack(db: DB, opts: MetaPackOptions): MetaPack {
  const { id, now = new Date(), days = 7, listDays = 60, sampleDays = 30, maxMatches = 40, top = 8, profiles = null, log = () => {} } = opts;
  const since = sqlTime(new Date(now.getTime() - days * DAY));

  // Listas dos torneios (a lista média e a composição de Counter usam uma janela maior que a da semana).
  const listsByLeader = new Map<string, WeightedList[]>();
  const tournaments: PackTournament[] = [];
  const playersOf = new Map<string, Map<string, DossierPlayer>>();
  const placementsOf = new Map<string, Map<string, number>>();
  const reasons = new Map<string, string[]>();
  const reason = (leader: string, text: string) => reasons.set(leader, [...(reasons.get(leader) ?? []), text]);
  for (const t of listFinished(db, { format: 'standard', since: sqlTime(new Date(now.getTime() - listDays * DAY)) })) {
    const players = listPlayers(db, t.id);
    const table = standings(players, listMatches(db, t.id));
    const byId = new Map(players.map((p) => [p.userId, p]));
    for (const s of table) {
      const p = byId.get(s.userId);
      if (!p?.deck?.leader) continue;
      const list = { label: `${t.name} · #${s.rank} ${s.wins}-${s.losses}`, cards: p.deck.cards, weight: Math.max(0, s.wins - s.byes), rank: s.rank, players: players.length };
      listsByLeader.set(p.deck.leader, [...(listsByLeader.get(p.deck.leader) ?? []), list]);
    }
    if ((t.finishedAt ?? '') < since) continue;
    // Torneio da semana: o top 8 escolhe os Líderes, e a classificação acompanha as decisões no dossiê.
    const topRows = table.filter((s) => s.rank <= top && byId.get(s.userId)?.deck?.leader);
    tournaments.push({ id: t.id, name: t.name, finishedAt: t.finishedAt, players: players.length, top: topRows.map((s) => ({ rank: s.rank, leader: byId.get(s.userId)!.deck.leader, wins: s.wins, losses: s.losses })) });
    for (const s of topRows) reason(byId.get(s.userId)!.deck.leader, `top ${top} do ${t.name} (#${s.rank})`);
    playersOf.set(t.id, new Map(table.flatMap((s) => (byId.get(s.userId) ? [[s.userId, { rank: s.rank, wins: s.wins, losses: s.losses, cards: byId.get(s.userId)!.deck.cards }] as const] : []))));
    placementsOf.set(t.id, new Map(table.map((s) => [s.userId, s.rank])));
  }

  // Sem torneio na semana: os Líderes saem do meta semanal (a fila global; sem ela, as partidas do próprio site).
  const global = weeklyQueue(db);
  let meta: MetaPack['meta'] = null;
  if (!tournaments.length) {
    const rows: PackMetaRow[] = global
      ? global.snapshot.leaders.map((l) => ({ leader: l.leader, games: l.games, wins: l.wins }))
      : leaderStats(db, { by: 'human', format: 'standard', days }).map((l) => ({ leader: l.leader, games: l.games, wins: l.wins }));
    const picked = pickMeta(rows, top);
    meta = { source: global ? `global:${global.queue.key}` : 'site', ...picked };
    picked.played.forEach((r, i) => reason(r.leader, `${ordinal(i + 1)} mais jogado (${r.games} partidas)`));
    picked.winning.forEach((r, i) => reason(r.leader, `${ordinal(i + 1)} mais vitorioso (${Math.round((100 * r.wins) / r.games)}% em ${r.games} partidas)`));
  }

  // As decisões: cada partida é refeita uma vez, mesmo quando serve a dois Líderes.
  const extracted = new Map<number, { records: DecisionRecord[]; turns: TurnRecord[]; failed: boolean }>();
  const extract = (matchId: number, placements?: Map<string, number>) => {
    let e = extracted.get(matchId);
    if (!e) {
      const r = extractMatch(db, matchId, { placements });
      extracted.set(matchId, (e = { records: r.records, turns: r.turns, failed: Boolean(r.error) }));
    }
    return e;
  };
  const leaders = [...reasons.keys()];
  const matchesOf = new Map<string, number[]>();
  const players = new Map<string, DossierPlayer>();
  if (tournaments.length) {
    const ids: number[] = [];
    for (const t of tournaments) {
      for (const m of selectMatches(db, { tournament: t.id, limit: 5000 })) {
        extract(m, placementsOf.get(t.id));
        ids.push(m);
      }
      for (const [u, p] of playersOf.get(t.id)!) if (!players.has(u)) players.set(u, p);
    }
    for (const l of leaders) matchesOf.set(l, ids);
  } else {
    const sampleSince = sqlTime(new Date(now.getTime() - sampleDays * DAY));
    for (const l of leaders) {
      const ids = [...new Set(['tournament', 'ranked'].flatMap((queue) => selectMatches(db, { queue, leader: l, since: sampleSince, limit: maxMatches })))].slice(0, maxMatches);
      for (const m of ids) extract(m);
      matchesOf.set(l, ids);
    }
  }
  log(`Pacote do meta: ${leaders.length} Líderes, ${extracted.size} partidas refeitas.`);

  const used = new Set<string>(leaders);
  const matchupsOf = (leader: string): GlobalMatchup[] => (global ? global.snapshot.matchups.filter((m) => m.leader === leader).sort((a, b) => b.games - a.games) : []);
  const decks = profiles?.list() ?? [];
  const draft = leaders.map((leader) => {
    const ids = matchesOf.get(leader) ?? [];
    const parts = ids.map((m) => extracted.get(m)!);
    const records = parts.flatMap((p) => p.records);
    const fromTournaments = listsByLeader.get(leader) ?? [];
    let source: PackLeader['list']['source'] = 'tournaments';
    let average = averageList(fromTournaments);
    if (!average.lists) {
      const ranked = leaderLists(db, { by: 'human', format: 'standard', queue: 'ranked', leader, days: sampleDays }).map((r) => ({ label: `ranqueada · ${r.wins} vitórias em ${r.games}`, cards: r.cards, weight: r.wins }));
      average = averageList(ranked);
      source = average.lists ? 'ranked' : 'none';
    }
    for (const c of average.cards) used.add(c.id);
    const matchups = matchupsOf(leader).slice(0, 14);
    for (const m of matchups) used.add(m.oppLeader);
    for (const r of records) if (r.leader === leader) used.add(r.oppLeader);
    const mine = records.filter((r) => r.leader === leader);
    return { leader, parts, records, turns: parts.flatMap((p) => p.turns), average, source, matchups, matches: new Set(mine.map((r) => r.match)).size };
  });

  // As cartas que o dossiê cita (jogadas, alvos, listas) vêm do banco de uma vez.
  for (const d of draft) for (const r of d.records) for (const idc of [r.chosen.card, r.chosen.target, r.battle?.attacker, r.battle?.target, ...(r.chosen.cards ?? [])]) if (idc) used.add(idc);
  for (const d of draft) for (const t of d.turns) for (const idc of [...t.human.played, ...t.human.attacks.flatMap((a) => [a.attacker, a.target])]) used.add(idc);
  for (const p of players.values()) for (const c of p.cards) used.add(c.id);
  const cards = new Map(getCards(db, [...used]).map((c) => [c.id, c as CardData] as const));
  const name = (idc: string) => cards.get(idc)?.name ?? idc;

  const counters: Record<string, CounterMix> = {};
  const allIds = new Set([...listsByLeader.values()].flatMap((ls) => ls.flatMap((l) => l.cards.map((c) => c.id.split('_')[0]))));
  const counterCards = new Map(getCards(db, [...allIds]).map((c) => [c.id, c as CardData] as const));
  for (const [leader, lists] of listsByLeader) {
    const mix = counterMix(lists, counterCards);
    if (mix) counters[leader] = mix;
  }

  const packLeaders: PackLeader[] = draft.map((d) => {
    const dossier = buildDossier({ leader: d.leader, records: d.records, turns: d.turns, cards, players });
    const deck = decks.find((x) => x.leader === d.leader) ?? null;
    return {
      leader: d.leader,
      name: name(d.leader),
      reasons: reasons.get(d.leader) ?? [],
      sample: { source: tournaments.length ? 'tournament' : 'matches', matches: d.matches, games: dossier.games, wins: dossier.wins, decisions: dossier.decisions, failed: d.parts.filter((p) => p.failed).length },
      dossier: dossier.text,
      list: { ...d.average, source: d.source },
      matchups: d.matchups.map((m) => ({ oppLeader: m.oppLeader, name: name(m.oppLeader), games: m.games, wins: m.wins })),
      deck: deck ? { id: deck.id, hasGuide: deck.hasGuide, hasProfile: deck.hasProfile } : null,
    };
  });

  const cardOut: MetaPack['cards'] = {};
  const cited = new Set<string>([...leaders, ...packLeaders.flatMap((l) => [...l.list.cards.map((c) => c.id), ...l.matchups.map((m) => m.oppLeader)])]);
  for (const idc of cited) {
    const c = cards.get(idc);
    if (c) cardOut[idc] = { name: c.name, category: c.category, cost: c.cost, power: c.power, counter: c.counter, text: c.text, trigger: c.trigger, colors: c.colors, types: c.types };
  }

  return {
    id,
    createdAt: now.toISOString(),
    source: tournaments.length ? 'tournaments' : 'meta',
    window: { days, since },
    tournaments,
    meta,
    matchupQueue: global?.queue.key ?? null,
    leaders: packLeaders,
    counters,
    cards: cardOut,
  };
}
