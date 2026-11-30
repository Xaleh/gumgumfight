// SQL da liga por pontos (roadmap E5): a liga (período, torneios previstos e a pontuação de cada atividade),
// os torneios que contam para ela e os ajustes manuais de pontos. A classificação não fica gravada: ela é
// refeita a partir dos fatos que o servidor já guarda (ver points.ts).

import { randomBytes } from 'node:crypto';
import { dataVersion } from '../cache';
import type { DB } from '../db';

/** Dia no fuso do jogo (AAAA-MM-DD, horário de Brasília), como no desafio do dia. */
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_OFFSET_MS = -3 * 3_600_000;
export const dayOf = (ms: number) => new Date(ms + DAY_OFFSET_MS).toISOString().slice(0, 10);
/** Primeiro instante do dia (ms), no fuso do jogo. */
export const dayStart = (day: string) => Date.parse(`${day}T00:00:00Z`) - DAY_OFFSET_MS;
export const shiftDay = (day: string, delta: number) => new Date(Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);

export const LEAGUE_ID = /^l-[0-9a-f]{10}$/;
export const LEAGUE_NAME_MAX = 60;
export const LEAGUE_DESCRIPTION_MAX = 600;
/** Duração máxima de uma liga, em dias. */
export const LEAGUE_MAX_DAYS = 366;
export const LEAGUE_MAX_TOURNAMENTS = 200;
/** Teto (em módulo) dos pontos de uma atividade e de um ajuste manual. */
export const MAX_POINTS = 1000;
export const ADJUSTMENT_REASON_MAX = 200;

/**
 * O que dá pontos. Os pontos somam: o campeão de um torneio da liga leva `tournamentJoin` + `tournamentWin`.
 *   tournamentJoin      jogou um torneio da liga (não vale para quem saiu por W.O. sem jogar)
 *   tournamentWin       campeão
 *   tournamentFinal     vice-campeão
 *   tournamentTop4      3º e 4º lugares
 *   tournamentMatchWin  cada partida (série) vencida num torneio da liga
 *   daily               resolveu o desafio do dia
 *   dailyStreak         bônus a cada 7 dias seguidos de desafio resolvido, dentro da liga
 *   rankedWin           vitória na ranqueada (com teto por dia, `rankedWinsPerDay`)
 *   firstMatch          primeira partida online do dia contra outro jogador (partida rápida, sala privada ou ranqueada)
 */
export const ACTIVITIES = ['tournamentJoin', 'tournamentWin', 'tournamentFinal', 'tournamentTop4', 'tournamentMatchWin', 'daily', 'dailyStreak', 'rankedWin', 'firstMatch'] as const;
export type Activity = (typeof ACTIVITIES)[number];
/** Dias seguidos de desafio resolvido que rendem o bônus `dailyStreak`. */
export const STREAK_DAYS = 7;

export interface LeagueRules {
  /** Pontos de cada atividade (0 = a atividade não conta nesta liga). */
  points: Record<Activity, number>;
  /** Vitórias na ranqueada que pontuam por dia (0 = sem teto). */
  rankedWinsPerDay: number;
  /** Quantos membros contam para a pontuação do bando: os N que mais pontuaram (0 = todos). */
  crewTop: number;
}

export const DEFAULT_RULES: LeagueRules = {
  points: {
    tournamentJoin: 1,
    tournamentWin: 2,
    tournamentFinal: 1,
    tournamentTop4: 0.5,
    tournamentMatchWin: 0,
    daily: 0.5,
    dailyStreak: 1,
    rankedWin: 0.25,
    firstMatch: 0.25,
  },
  rankedWinsPerDay: 4,
  crewTop: 0,
};

/** Pontos com duas casas (0,25; 0,5), sem os erros de soma de ponto flutuante. */
export const roundPoints = (n: number) => Math.round(n * 100) / 100;

const pointsValue = (v: unknown, max = MAX_POINTS): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max && roundPoints(v) === v ? v : null;

/** Confere as regras vindas do formulário (o que falta vem de `base`); null = algum valor não vale. */
export function parseRules(raw: unknown, base: LeagueRules = DEFAULT_RULES): LeagueRules | null {
  if (raw === undefined || raw === null) return base;
  if (typeof raw !== 'object') return null;
  const r = raw as { points?: Record<string, unknown>; rankedWinsPerDay?: unknown; crewTop?: unknown };
  const points = { ...base.points };
  if (r.points !== undefined) {
    if (!r.points || typeof r.points !== 'object') return null;
    for (const a of ACTIVITIES) {
      if (r.points[a] === undefined) continue;
      const v = pointsValue(r.points[a]);
      if (v === null) return null;
      points[a] = v;
    }
  }
  const int = (v: unknown, keep: number, max: number) => (v === undefined ? keep : typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null);
  const rankedWinsPerDay = int(r.rankedWinsPerDay, base.rankedWinsPerDay, 100);
  const crewTop = int(r.crewTop, base.crewTop, 100);
  if (rankedWinsPerDay === null || crewTop === null) return null;
  return { points, rankedWinsPerDay, crewTop };
}

export function migrateLeagues(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS leagues (
      id                  TEXT PRIMARY KEY,           -- 'l-' + 10 hex
      name                TEXT NOT NULL,
      description         TEXT,
      starts_on           TEXT NOT NULL,              -- AAAA-MM-DD (horário de Brasília), inclusive
      ends_on             TEXT NOT NULL,              -- AAAA-MM-DD, inclusive
      tournaments_planned INTEGER,                    -- quantos torneios a liga terá (NULL = sem número)
      rules               TEXT NOT NULL,              -- JSON LeagueRules: pontos de cada atividade e tetos
      published           INTEGER NOT NULL DEFAULT 0, -- 0 = rascunho (só admins veem)
      created_by          TEXT NOT NULL,
      created_at          TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Torneios que contam para a liga (marcados pelo admin).
    CREATE TABLE IF NOT EXISTS league_tournaments (
      league_id     TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      added_at      TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (league_id, tournament_id)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS league_tournaments_t ON league_tournaments(tournament_id);

    -- Ajustes manuais (bônus ou desconto) para um jogador ou para um bando.
    CREATE TABLE IF NOT EXISTS league_adjustments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      league_id  TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
      user_id    TEXT,                                -- jogador (users.id) ou...
      crew_id    TEXT,                                -- ...bando (crews.id): um dos dois
      points     REAL NOT NULL,
      reason     TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      CHECK ((user_id IS NULL) <> (crew_id IS NULL))
    );
    CREATE INDEX IF NOT EXISTS league_adjustments_league ON league_adjustments(league_id);

    -- A liga lê as partidas do período.
    CREATE INDEX IF NOT EXISTS seats_played ON match_seats(played_at);
  `);
}

export interface League {
  id: string;
  name: string;
  description: string | null;
  startsOn: string;
  endsOn: string;
  tournamentsPlanned: number | null;
  rules: LeagueRules;
  published: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type LeagueStatus = 'draft' | 'upcoming' | 'running' | 'finished';

export const leagueStatus = (l: Pick<League, 'published' | 'startsOn' | 'endsOn'>, today: string): LeagueStatus =>
  !l.published ? 'draft' : today < l.startsOn ? 'upcoming' : today > l.endsOn ? 'finished' : 'running';

type LeagueRow = {
  id: string;
  name: string;
  description: string | null;
  starts_on: string;
  ends_on: string;
  tournaments_planned: number | null;
  rules: string;
  published: number;
  created_by: string;
  created_at: string;
  updated_at: string;
};

const toLeague = (r: LeagueRow): League => {
  let rules: LeagueRules | null = null;
  try {
    rules = parseRules(JSON.parse(r.rules));
  } catch {
    /* regras ilegíveis: valem as padrão */
  }
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    tournamentsPlanned: r.tournaments_planned,
    rules: rules ?? DEFAULT_RULES,
    published: Boolean(r.published),
    createdBy: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
};

export interface LeagueInput {
  name: string;
  description: string | null;
  startsOn: string;
  endsOn: string;
  tournamentsPlanned: number | null;
  rules: LeagueRules;
  published: boolean;
}

/** Muda a cada gravação nas ligas (a classificação em memória vale enquanto ela não muda). */
let leagueVersion = 0;
export const leaguesVersion = () => leagueVersion;
function changed() {
  leagueVersion++;
  // A página do torneio mostra a liga a que ele pertence.
  dataVersion.bump();
}

export function createLeague(db: DB, input: LeagueInput, createdBy: string): League {
  const id = `l-${randomBytes(5).toString('hex')}`;
  db.prepare('INSERT INTO leagues (id, name, description, starts_on, ends_on, tournaments_planned, rules, published, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id,
    input.name,
    input.description,
    input.startsOn,
    input.endsOn,
    input.tournamentsPlanned,
    JSON.stringify(input.rules),
    input.published ? 1 : 0,
    createdBy,
  );
  changed();
  return getLeague(db, id)!;
}

export function updateLeague(db: DB, id: string, input: LeagueInput) {
  db.prepare(
    "UPDATE leagues SET name = ?, description = ?, starts_on = ?, ends_on = ?, tournaments_planned = ?, rules = ?, published = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(input.name, input.description, input.startsOn, input.endsOn, input.tournamentsPlanned, JSON.stringify(input.rules), input.published ? 1 : 0, id);
  changed();
}

export function deleteLeague(db: DB, id: string): boolean {
  const n = Number(db.prepare('DELETE FROM leagues WHERE id = ?').run(id).changes);
  changed();
  return n > 0;
}

export function getLeague(db: DB, id: string): League | null {
  const r = db.prepare('SELECT * FROM leagues WHERE id = ?').get(id) as LeagueRow | undefined;
  return r ? toLeague(r) : null;
}

/** As ligas, da que começa mais tarde para a mais antiga. */
export function listLeagues(db: DB): League[] {
  return (db.prepare('SELECT * FROM leagues ORDER BY starts_on DESC, created_at DESC').all() as LeagueRow[]).map(toLeague);
}

export function leagueTournamentIds(db: DB, leagueId: string): string[] {
  return (db.prepare('SELECT tournament_id FROM league_tournaments WHERE league_id = ? ORDER BY added_at, tournament_id').all(leagueId) as Array<{ tournament_id: string }>).map(
    (r) => r.tournament_id,
  );
}

export function addLeagueTournament(db: DB, leagueId: string, tournamentId: string) {
  db.prepare('INSERT OR IGNORE INTO league_tournaments (league_id, tournament_id) VALUES (?, ?)').run(leagueId, tournamentId);
  changed();
}

export function removeLeagueTournament(db: DB, leagueId: string, tournamentId: string): boolean {
  const n = Number(db.prepare('DELETE FROM league_tournaments WHERE league_id = ? AND tournament_id = ?').run(leagueId, tournamentId).changes);
  changed();
  return n > 0;
}

/** As ligas publicadas de que o torneio faz parte. */
export function leaguesOfTournament(db: DB, tournamentId: string): Array<{ id: string; name: string }> {
  return db
    .prepare('SELECT l.id, l.name FROM league_tournaments lt JOIN leagues l ON l.id = lt.league_id WHERE lt.tournament_id = ? AND l.published = 1 ORDER BY l.starts_on')
    .all(tournamentId) as Array<{ id: string; name: string }>;
}

export interface LeagueAdjustment {
  id: number;
  userId: string | null;
  crewId: string | null;
  points: number;
  reason: string;
  createdBy: string;
  createdAt: string;
}

type AdjustmentRow = { id: number; user_id: string | null; crew_id: string | null; points: number; reason: string; created_by: string; created_at: string };

export function listAdjustments(db: DB, leagueId: string): LeagueAdjustment[] {
  return (db.prepare('SELECT id, user_id, crew_id, points, reason, created_by, created_at FROM league_adjustments WHERE league_id = ? ORDER BY id').all(leagueId) as AdjustmentRow[]).map(
    (r) => ({ id: r.id, userId: r.user_id, crewId: r.crew_id, points: r.points, reason: r.reason, createdBy: r.created_by, createdAt: r.created_at }),
  );
}

export function addAdjustment(db: DB, leagueId: string, target: { userId: string } | { crewId: string }, points: number, reason: string, createdBy: string, at: string): number {
  const id = Number(
    db
      .prepare('INSERT INTO league_adjustments (league_id, user_id, crew_id, points, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(leagueId, 'userId' in target ? target.userId : null, 'crewId' in target ? target.crewId : null, points, reason, createdBy, at).lastInsertRowid,
  );
  changed();
  return id;
}

export function removeAdjustment(db: DB, leagueId: string, id: number): boolean {
  const n = Number(db.prepare('DELETE FROM league_adjustments WHERE league_id = ? AND id = ?').run(leagueId, id).changes);
  changed();
  return n > 0;
}
