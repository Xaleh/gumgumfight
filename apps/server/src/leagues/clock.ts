// Relógio da liga (roadmap E5, fase 2): roda de tempos em tempos (como o dos torneios) e cuida do que acontece sem
// ninguém pedir.
//
// - Liga em andamento: o aviso "a liga começou" (a todos que querem avisos da liga, uma vez, só nos primeiros dias),
//   o de "última semana" (a 7 dias do fim) e as ultrapassagens: quem estava entre os 10 primeiros e caiu de posição
//   recebe "você foi ultrapassado", e os membros de um bando que subiu para o pódio recebem "seu bando subiu". Cada
//   pessoa e cada bando, no máximo um aviso desses por dia e liga.
// - Liga encerrada: congela o resultado (`leagues.final`), grava os troféus do pódio (`league_trophies`) e avisa cada
//   jogador que pontuou da posição final. Se o admin mexer na liga depois, o resultado é refeito sem repetir o aviso.
//
// - Torneio da semana (fase 3, weekly.ts): cria o próximo torneio da liga sozinho quando o anterior termina.
//
// Nada aqui decide pontos: tudo sai de `computeLeague` (points.ts).

import type { DB } from '../db';
import { type PushKey, pushText } from '../push/messages';
import type { Notifier } from '../push/routes';
import { computeLeague, type LeagueCrewRow, type LeaguePlayerRow, type LeagueTable } from './points';
import {
  claimNotice,
  dayOf,
  type League,
  leagueFinal,
  leagueStatus,
  lastRanks,
  listLeagues,
  saveLeagueFinal,
  saveRanks,
  type TrophyInput,
} from './store';
import { crewMembers } from '../crews/store';
import { weeklyTick, type WeeklyResult } from './weekly';

/** Linhas de cada classificação guardadas no resultado congelado (a página mostra as 100 primeiras). */
export const FINAL_ROWS = 100;
/** O aviso de ultrapassagem só vale para quem estava entre os primeiros. */
export const OVERTAKE_TOP = 10;
/** O aviso de que a liga começou só sai nos primeiros dias (uma liga antiga que o servidor descobre não é anunciada). */
export const START_NOTICE_DAYS = 2;
/** O aviso de última semana: quantos dias antes do fim. */
export const LAST_WEEK_DAYS = 7;
/** Só ligas mais longas que isto ganham o aviso de última semana (numa de 10 dias ele chegaria logo depois do começo). */
const LAST_WEEK_MIN_DAYS = 14;
/** Pódio: as posições que ganham troféu. */
export const PODIUM = 3;

const days = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const leagueUrl = (id: string) => `/?liga=${encodeURIComponent(id)}`;
/** Pontos no idioma do aviso (0,5 · 0.5). */
const pts = (n: number, locale: string) => n.toLocaleString(locale, { maximumFractionDigits: 2 });

export interface LeagueTickResult {
  /** Ligas cujo resultado foi congelado nesta volta. */
  frozen: string[];
  /** Avisos mandados (chave do texto, para os testes e o log). */
  notices: Array<{ league: string; kind: 'started' | 'lastWeek' | 'overtaken' | 'crewUp' | 'final'; to: string | 'everyone' }>;
  /** Torneios da semana criados nesta volta (fase 3). */
  created: WeeklyResult['created'];
}

/** O resultado congelado e os troféus a partir da classificação final. */
export function freezeLeague(db: DB, league: League, table: LeagueTable, at: number) {
  const trophies: TrophyInput[] = [];
  for (const p of table.players) {
    if (p.rank > PODIUM) break;
    trophies.push({ userId: p.userId, kind: 'player', rank: p.rank, points: p.points, crew: p.crew ? { id: p.crew.id, name: p.crew.name, emblem: p.crew.emblem, color: p.crew.color } : null });
  }
  for (const c of table.crews) {
    if (c.rank === null || c.rank > PODIUM) break;
    // O troféu do bando vai para quem pontuou por ele na liga (estando ou não no bando hoje).
    for (const s of table.crewScorers.get(c.crew.id) ?? []) {
      if (s.points <= 0) continue;
      trophies.push({ userId: s.userId, kind: 'crew', rank: c.rank, points: c.points, crew: { id: c.crew.id, name: c.crew.name, emblem: c.crew.emblem, color: c.crew.color } });
    }
  }
  saveLeagueFinal(
    db,
    league.id,
    {
      at: new Date(at).toISOString(),
      players: table.players.slice(0, FINAL_ROWS),
      crews: table.crews.slice(0, FINAL_ROWS),
      totals: { players: table.players.length, crews: table.crews.length },
    },
    trophies,
  );
}

/**
 * O resultado de uma liga encerrada, congelando-o se ainda não foi (o relógio faz isso a cada volta; a página também,
 * para quem abre a liga antes da próxima volta). Devolve se congelou agora.
 */
export function ensureFinal(db: DB, league: League, now: number): boolean {
  if (leagueStatus(league, dayOf(now)) !== 'finished' || leagueFinal(db, league.id)) return false;
  freezeLeague(db, league, computeLeague(db, league), now);
  return true;
}

/** Uma volta do relógio em todas as ligas publicadas. */
export function leagueTick(db: DB, now: number, notifier: Notifier): LeagueTickResult {
  // O torneio da semana de cada liga que precisa do próximo (antes dos avisos: o torneio novo já conta para a liga).
  const out: LeagueTickResult = { frozen: [], notices: [], created: weeklyTick(db, now).created };
  const today = dayOf(now);
  const send = (league: League, kind: LeagueTickResult['notices'][number]['kind'], who: { everyone: true } | { userIds: string[] }, keys: { title: PushKey; body: PushKey }, params: (locale: string) => Record<string, string | number>, tag: string) => {
    out.notices.push(...('everyone' in who ? [{ league: league.id, kind, to: 'everyone' as const }] : who.userIds.map((to) => ({ league: league.id, kind, to }))));
    void notifier.notify(who, {
      category: 'league',
      text: (locale) => ({ title: pushText(locale, keys.title), body: pushText(locale, keys.body, { league: league.name, ...params(locale) }) }),
      tag,
      url: leagueUrl(league.id),
      ttl: 86_400,
      urgency: 'normal',
    });
  };

  for (const league of listLeagues(db)) {
    if (!league.published) continue;
    const status = leagueStatus(league, today);
    if (status === 'finished') {
      if (ensureFinal(db, league, now)) out.frozen.push(league.id);
      // O resultado de cada um sai uma vez (os que estão no resultado congelado), mesmo que o admin mexa na liga e o
      // resultado seja refeito, ou que a página tenha congelado antes do relógio passar.
      const final = leagueFinal<LeaguePlayerRow, LeagueCrewRow>(db, league.id);
      if (final && claimNotice(db, league.id, 'final')) {
        for (const p of final.players) {
          send(league, 'final', { userIds: [p.userId] }, { title: 'leagueFinalTitle', body: 'leagueFinalBody' }, (l) => ({ rank: p.rank, points: pts(p.points, l) }), `league-final-${league.id}`);
        }
      }
      continue;
    }
    if (status !== 'running') continue;

    if (days(league.startsOn, today) <= START_NOTICE_DAYS && claimNotice(db, league.id, 'started')) {
      send(league, 'started', { everyone: true }, { title: 'leagueStartedTitle', body: 'leagueStartedBody' }, () => ({}), `league-${league.id}`);
    }
    const left = days(today, league.endsOn) + 1;
    if (left <= LAST_WEEK_DAYS && days(league.startsOn, league.endsOn) + 1 >= LAST_WEEK_MIN_DAYS && claimNotice(db, league.id, 'lastWeek')) {
      send(league, 'lastWeek', { everyone: true }, { title: 'leagueLastWeekTitle', body: 'leagueLastWeekBody' }, () => ({}), `league-${league.id}`);
    }

    const table = computeLeague(db, league);
    // Primeira volta da liga em andamento: só anota as posições (sem ela, não há de onde ter caído nem subido).
    const first = claimNotice(db, league.id, 'ranks');
    overtakes(db, league, table.players, today, first, (p) =>
      send(league, 'overtaken', { userIds: [p.userId] }, { title: 'leagueOvertakenTitle', body: 'leagueOvertakenBody' }, (l) => ({ rank: p.rank, points: pts(p.points, l) }), `league-rank-${league.id}`),
    );
    crewsUp(db, league, table.crews, today, first, (c, members) =>
      send(league, 'crewUp', { userIds: members }, { title: 'leagueCrewUpTitle', body: 'leagueCrewUpBody' }, () => ({ crew: c.crew.name, rank: c.rank! }), `league-crew-${league.id}`),
    );
  }
  return out;
}

/** Quem estava entre os primeiros e caiu de posição desde a última volta (no máximo um aviso por pessoa e dia). */
function overtakes(db: DB, league: League, players: LeaguePlayerRow[], today: string, first: boolean, notify: (p: LeaguePlayerRow) => void) {
  const before = lastRanks(db, league.id, 'player');
  if (!first) {
    for (const p of players) {
      const was = before.get(p.userId);
      if (was === undefined || was > OVERTAKE_TOP || p.rank <= was) continue;
      if (claimNotice(db, league.id, `over:${p.userId}:${today}`)) notify(p);
    }
  }
  saveRanks(db, league.id, 'player', players.map((p) => [p.userId, p.rank]));
}

/** Bandos que subiram e chegaram ao pódio desde a última volta: avisa os membros de agora (um aviso por bando e dia). */
function crewsUp(db: DB, league: League, crews: LeagueCrewRow[], today: string, first: boolean, notify: (c: LeagueCrewRow, members: string[]) => void) {
  const before = lastRanks(db, league.id, 'crew');
  if (!first) {
    for (const c of crews) {
      if (c.rank === null || c.rank > PODIUM) continue;
      const was = before.get(c.crew.id);
      if (was !== undefined && c.rank >= was) continue;
      if (!claimNotice(db, league.id, `crew:${c.crew.id}:${today}`)) continue;
      const members = crewMembers(db, c.crew.id).map((m) => m.userId);
      if (members.length) notify(c, members);
    }
  }
  saveRanks(
    db,
    league.id,
    'crew',
    crews.filter((c) => c.rank !== null).map((c) => [c.crew.id, c.rank!]),
  );
}
