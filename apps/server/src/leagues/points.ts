// A classificação da liga, refeita a partir dos fatos que o servidor já grava: torneios terminados
// (`tournament_matches`), desafios do dia resolvidos (`daily_results`) e partidas online (`match_seats`).
// Nada aqui vem do navegador, e nada fica gravado: mudar a pontuação de uma atividade no meio da liga
// vale para o período inteiro, e uma atividade nunca conta duas vezes.
//
// Só contas (login) pontuam. Os pontos de um jogador vão também para o bando em que ele estava na hora
// de cada atividade (`crew_members` guarda as passagens): trocar de bando não leva os pontos junto.

import { accountOwnerKey } from '../auth/store';
import { type CrewBadge, type CrewStint, badgeOf, crewBadges, crewStints, getCrew, sqlTime, timeMs } from '../crews/store';
import type { DB } from '../db';
import { hiddenProfiles } from '../profiles/store';
import { ensurePlayer } from '../stats/store';
import { standings, type TMatch } from '../tournaments/pairing';
import { getTournament, isVirtualId, listMatches, listPlayers, type Tournament, type TournamentMatch } from '../tournaments/store';
import { type Activity, ACTIVITIES, dayOf, dayStart, type League, leagueTournamentIds, listAdjustments, roundPoints, shiftDay, STREAK_DAYS } from './store';

export type EventKind = Activity | 'adjustment';

/** Uma atividade que deu pontos a um jogador. */
export interface PointEvent {
  userId: string;
  /** Quando aconteceu (ms): decide o bando que recebe os pontos. */
  at: number;
  kind: EventKind;
  points: number;
  /** Torneio da atividade. */
  tournament?: { id: string; name: string };
  /** Dia da atividade (desafio do dia, partidas). */
  day?: string;
  /** Motivo do ajuste manual. */
  reason?: string;
}

/** Vice só existe com 4 ou mais jogadores, e 3º/4º com 8 ou mais: num torneio de 3, o pódio não premia todo mundo. */
export const FINAL_MIN_PLAYERS = 4;
export const TOP4_MIN_PLAYERS = 8;

export interface LeaguePlayerRow {
  rank: number;
  userId: string;
  /** Id do perfil público (`/?perfil=`); null = o jogador escondeu o perfil. */
  playerId: string | null;
  name: string;
  /** Bando atual (a mini logo ao lado do nome). */
  crew: CrewBadge | null;
  points: number;
  breakdown: Partial<Record<EventKind, { count: number; points: number }>>;
}

export interface LeagueCrewRow {
  rank: number;
  crew: CrewBadge;
  points: number;
  /** Jogadores que pontuaram pelo bando. */
  scorers: number;
  /** Os que mais pontuaram pelo bando. */
  top: Array<{ userId: string; name: string; points: number }>;
  /** Ajustes manuais dados ao bando (já somados em `points`). */
  adjustment: number;
}

export interface LeagueTournament {
  id: string;
  name: string;
  status: Tournament['status'];
  startsAt: string | null;
  finishedAt: string | null;
  players: number;
  champion: { userId: string; name: string; crew: CrewBadge | null } | null;
  /** Já entrou na pontuação (terminado, com partidas decididas). */
  counted: boolean;
}

export interface LeagueTable {
  players: LeaguePlayerRow[];
  crews: LeagueCrewRow[];
  tournaments: LeagueTournament[];
  /** As atividades de cada jogador, da mais recente para a mais antiga (o extrato "Meus pontos"). */
  events: Map<string, PointEvent[]>;
  /**
   * Por bando: quem pontuou por ele e quanto (do que mais pontuou para o que menos). Fica no servidor: vai para o troféu
   * de quem ajudou o bando a chegar ao pódio e para a página do bando.
   */
  crewScorers: Map<string, Array<{ userId: string; points: number }>>;
}

const userOf = (ownerHash: string) => ownerHash.slice('user:'.length);

/** Desafios do dia resolvidos no período, e o bônus a cada `STREAK_DAYS` dias seguidos. */
export function dailyEvents(db: DB, league: League): PointEvent[] {
  const { daily, dailyStreak } = league.rules.points;
  if (!daily && !dailyStreak) return [];
  const rows = db
    .prepare(
      `SELECT owner_hash, day, solved_at FROM daily_results
       WHERE solved_at IS NOT NULL AND day >= ? AND day <= ? AND owner_hash LIKE 'user:%' ORDER BY owner_hash, day`,
    )
    .all(league.startsOn, league.endsOn) as Array<{ owner_hash: string; day: string; solved_at: string }>;
  const out: PointEvent[] = [];
  let owner = '';
  let prev = '';
  let run = 0;
  for (const r of rows) {
    run = r.owner_hash === owner && shiftDay(prev, 1) === r.day ? run + 1 : 1;
    owner = r.owner_hash;
    prev = r.day;
    const solved = timeMs(r.solved_at);
    const at = Number.isFinite(solved) ? solved : dayStart(r.day);
    const userId = userOf(r.owner_hash);
    if (daily) out.push({ userId, at, kind: 'daily', points: daily, day: r.day });
    if (dailyStreak && run % STREAK_DAYS === 0) out.push({ userId, at, kind: 'dailyStreak', points: dailyStreak, day: r.day });
  }
  return out;
}

/**
 * Partidas online do período contra outro jogador: a primeira do dia e as vitórias na ranqueada (até o teto do dia).
 * A fila `casual` das estatísticas junta a partida rápida e a sala privada; a partida de torneio pontua pelo torneio.
 *
 * Vitória na ranqueada contra alguém do mesmo bando (na hora da partida) não pontua nem gasta o teto do dia: senão
 * daria para combinar com o colega de bando de entregar a partida só para somar na liga. Vale também para bandos
 * que já foram desfeitos, para que desfazer o bando depois não libere os pontos.
 */
export function matchEvents(db: DB, league: League): PointEvent[] {
  const { rankedWin, firstMatch } = league.rules.points;
  if (!rankedWin && !firstMatch) return [];
  const from = sqlTime(dayStart(league.startsOn));
  const to = sqlTime(dayStart(shiftDay(league.endsOn, 1)));
  const rows = db
    .prepare(
      `SELECT p.owner_hash, op.owner_hash AS opp_owner_hash, s.played_at, s.queue, s.won FROM match_seats s
       JOIN players p ON p.id = s.player_id
       JOIN match_seats o ON o.match_id = s.match_id AND o.seat = 1 - s.seat
       LEFT JOIN players op ON op.id = o.player_id
       WHERE s.played_at >= ? AND s.played_at < ? AND s.controller = 'human' AND s.opp_controller = 'human'
         AND s.queue IN ('ranked', 'casual') AND p.owner_hash LIKE 'user:%' AND o.player_id IS NOT s.player_id
       ORDER BY s.played_at, s.match_id`,
    )
    .all(from, to) as Array<{ owner_hash: string; opp_owner_hash: string | null; played_at: string; queue: string; won: number }>;
  const cap = league.rules.rankedWinsPerDay;
  const stints = rankedWin ? stintsByUser(crewStints(db, { includeDisbanded: true })) : new Map<string, CrewStint[]>();
  const sameCrew = (a: string, b: string | null, at: number) => {
    if (!b?.startsWith('user:')) return false;
    const crew = crewAt(stints.get(a), at);
    return crew !== null && crew === crewAt(stints.get(userOf(b)), at);
  };
  const first = new Set<string>();
  const wins = new Map<string, number>();
  const out: PointEvent[] = [];
  for (const r of rows) {
    const at = timeMs(r.played_at);
    const day = dayOf(at);
    const userId = userOf(r.owner_hash);
    const key = `${userId}|${day}`;
    if (firstMatch && !first.has(key)) {
      first.add(key);
      out.push({ userId, at, kind: 'firstMatch', points: firstMatch, day });
    }
    if (rankedWin && r.queue === 'ranked' && r.won && !sameCrew(userId, r.opp_owner_hash, at)) {
      const n = (wins.get(key) ?? 0) + 1;
      wins.set(key, n);
      if (!cap || n <= cap) out.push({ userId, at, kind: 'rankedWin', points: rankedWin, day });
    }
  }
  return out;
}

const winnerOf = (m: TMatch): string | null => (m.result === 'p1' ? m.p1 : m.result === 'p2' ? m.p2 : null);

/**
 * Quem jogou o torneio: tem pelo menos uma partida decidida que não foi a derrota por W.O. (quem se inscreveu
 * e não apareceu não participou).
 */
export function tournamentParticipants(matches: TournamentMatch[]): Set<string> {
  const out = new Set<string>();
  for (const m of matches) {
    if (!m.result) continue;
    const noShow = m.reportedBy === 'noshow';
    const winner = winnerOf(m);
    for (const id of [m.p1, m.p2]) {
      if (!id || isVirtualId(id)) continue;
      if (noShow && id !== winner) continue;
      out.add(id);
    }
  }
  return out;
}

/** Os torneios da liga: o que cada um rendeu (só os terminados) e o resumo para a página. */
export function tournamentEvents(db: DB, league: League): { events: PointEvent[]; tournaments: Array<Omit<LeagueTournament, 'champion'> & { championId: string | null; championName: string | null }> } {
  const P = league.rules.points;
  const events: PointEvent[] = [];
  const tournaments: Array<Omit<LeagueTournament, 'champion'> & { championId: string | null; championName: string | null }> = [];
  for (const id of leagueTournamentIds(db, league.id)) {
    const t = getTournament(db, id);
    // A Sala do Tempo é um evento simulado contra jogadores virtuais: não conta.
    if (!t || t.chamber) continue;
    const players = listPlayers(db, id);
    const matches = t.status === 'registration' ? [] : listMatches(db, id);
    const counted = t.status === 'finished' && matches.some((m) => m.result);
    let championId: string | null = null;
    if (counted) {
      const ref = { id: t.id, name: t.name };
      const at = timeMs(t.finishedAt ?? t.createdAt);
      const add = (userId: string, kind: Activity) => {
        if (P[kind]) events.push({ userId, at, kind, points: P[kind], tournament: ref });
      };
      const played = tournamentParticipants(matches);
      for (const userId of played) add(userId, 'tournamentJoin');
      for (const s of standings(players, matches)) {
        if (s.rank > 4) break;
        if (!played.has(s.userId)) continue;
        if (s.rank === 1) {
          championId = s.userId;
          add(s.userId, 'tournamentWin');
        } else if (s.rank === 2 && played.size >= FINAL_MIN_PLAYERS) add(s.userId, 'tournamentFinal');
        else if (s.rank >= 3 && played.size >= TOP4_MIN_PLAYERS) add(s.userId, 'tournamentTop4');
      }
      for (const m of matches) {
        const w = winnerOf(m);
        if (w && m.p2 && !isVirtualId(w)) add(w, 'tournamentMatchWin');
      }
    }
    tournaments.push({
      id: t.id,
      name: t.name,
      status: t.status,
      startsAt: t.startsAt,
      finishedAt: t.finishedAt,
      players: players.length,
      championId,
      championName: championId ? (players.find((p) => p.userId === championId)?.name ?? null) : null,
      counted,
    });
  }
  return { events, tournaments };
}

/** O bando em que a conta estava no instante `at` (null = nenhum). */
function crewAt(stints: CrewStint[] | undefined, at: number): string | null {
  if (!stints) return null;
  for (const s of stints) if (s.from <= at && (s.to === null || at < s.to)) return s.crewId;
  return null;
}

/** As passagens por bandos agrupadas por conta. */
function stintsByUser(list: CrewStint[]): Map<string, CrewStint[]> {
  const out = new Map<string, CrewStint[]>();
  for (const s of list) {
    const mine = out.get(s.userId);
    if (mine) mine.push(s);
    else out.set(s.userId, [s]);
  }
  return out;
}

/** Posições com empate: quem tem os mesmos pontos divide a posição (1, 1, 3). */
function ranked<T extends { points: number }>(rows: T[]): Array<T & { rank: number }> {
  let rank = 0;
  return rows.map((r, i) => {
    if (i === 0 || r.points !== rows[i - 1].points) rank = i + 1;
    return { ...r, rank };
  });
}

/** Monta a classificação de jogadores e de bandos a partir das atividades. */
export function computeLeague(db: DB, league: League): LeagueTable {
  const t = tournamentEvents(db, league);
  const adjustments = listAdjustments(db, league.id);
  const all: PointEvent[] = [
    ...t.events,
    ...dailyEvents(db, league),
    ...matchEvents(db, league),
    ...adjustments.filter((a) => a.userId).map((a): PointEvent => ({ userId: a.userId!, at: timeMs(a.createdAt), kind: 'adjustment', points: a.points, reason: a.reason })),
  ];

  const badges = crewBadges(db);
  const hidden = hiddenProfiles(db);
  const names = new Map<string, { playerId: string | null; name: string }>();
  const person = (userId: string) => {
    let p = names.get(userId);
    if (!p) {
      const found = ensurePlayer(db, accountOwnerKey(userId));
      names.set(userId, (p = { playerId: hidden.has(found.id) ? null : found.id, name: found.name }));
    }
    return p;
  };

  const stints = stintsByUser(crewStints(db));

  const byUser = new Map<string, { points: number; breakdown: LeaguePlayerRow['breakdown']; events: PointEvent[] }>();
  /** Pontos de cada jogador pelo bando da época: bando → conta → pontos. */
  const byCrew = new Map<string, Map<string, number>>();
  for (const e of all) {
    let u = byUser.get(e.userId);
    if (!u) byUser.set(e.userId, (u = { points: 0, breakdown: {}, events: [] }));
    u.points += e.points;
    const b = (u.breakdown[e.kind] ??= { count: 0, points: 0 });
    b.count++;
    b.points += e.points;
    u.events.push(e);
    const crewId = crewAt(stints.get(e.userId), e.at);
    if (crewId) {
      let c = byCrew.get(crewId);
      if (!c) byCrew.set(crewId, (c = new Map()));
      c.set(e.userId, (c.get(e.userId) ?? 0) + e.points);
    }
  }

  const tournamentPoints = (b: LeaguePlayerRow['breakdown']) =>
    ACTIVITIES.filter((a) => a.startsWith('tournament')).reduce((n, a) => n + (b[a]?.points ?? 0), 0);
  const players = ranked(
    [...byUser]
      .map(([userId, u]) => {
        for (const k of Object.keys(u.breakdown) as EventKind[]) u.breakdown[k]!.points = roundPoints(u.breakdown[k]!.points);
        return { userId, ...person(userId), crew: badges.get(userId) ?? null, points: roundPoints(u.points), breakdown: u.breakdown };
      })
      .sort(
        (a, b) =>
          b.points - a.points ||
          (b.breakdown.tournamentWin?.count ?? 0) - (a.breakdown.tournamentWin?.count ?? 0) ||
          tournamentPoints(b.breakdown) - tournamentPoints(a.breakdown) ||
          a.name.localeCompare(b.name),
      ),
  );

  const crewBonus = new Map<string, number>();
  for (const a of adjustments) if (a.crewId) crewBonus.set(a.crewId, (crewBonus.get(a.crewId) ?? 0) + a.points);
  const top = league.rules.crewTop;
  const crewRows: Array<Omit<LeagueCrewRow, 'rank'>> = [];
  const crewScorers = new Map<string, Array<{ userId: string; points: number }>>();
  for (const crewId of new Set([...byCrew.keys(), ...crewBonus.keys()])) {
    const crew = getCrew(db, crewId);
    if (!crew || crew.disbandedAt) continue;
    const scorers = [...(byCrew.get(crewId) ?? [])].map(([userId, points]) => ({ userId, points: roundPoints(points) })).sort((a, b) => b.points - a.points);
    const counted = top ? scorers.slice(0, top) : scorers;
    crewScorers.set(crewId, scorers);
    const adjustment = roundPoints(crewBonus.get(crewId) ?? 0);
    crewRows.push({
      crew: badgeOf(crew),
      points: roundPoints(counted.reduce((n, s) => n + s.points, 0) + adjustment),
      scorers: scorers.length,
      top: scorers.slice(0, 3).map((s) => ({ ...s, name: person(s.userId).name })),
      adjustment,
    });
  }
  const crews = ranked(crewRows.sort((a, b) => b.points - a.points || b.scorers - a.scorers || a.crew.name.localeCompare(b.crew.name)));

  const events = new Map<string, PointEvent[]>();
  for (const [userId, u] of byUser) events.set(userId, u.events.sort((a, b) => b.at - a.at));

  return {
    players,
    crews,
    tournaments: t.tournaments.map(({ championId, championName, ...rest }) => ({
      ...rest,
      champion: championId ? { userId: championId, name: championName ?? person(championId).name, crew: badges.get(championId) ?? null } : null,
    })),
    events,
    crewScorers,
  };
}
