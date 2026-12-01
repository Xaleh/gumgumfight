// SQL da liga por pontos (roadmap E5): a liga (período, torneios previstos e a pontuação de cada atividade),
// os torneios que contam para ela e os ajustes manuais de pontos. A classificação não fica gravada: ela é
// refeita a partir dos fatos que o servidor já guarda (ver points.ts).

import { randomBytes } from 'node:crypto';
import { dataVersion } from '../cache';
import { type DB, transaction } from '../db';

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

    -- Troféus do fim da liga (fase 2): o pódio individual e quem pontuou pelos bandos do pódio. Aparecem no perfil público.
    CREATE TABLE IF NOT EXISTS league_trophies (
      league_id   TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind        TEXT NOT NULL,                -- player | crew
      rank        INTEGER NOT NULL,             -- 1 a 3
      points      REAL NOT NULL,                -- do jogador (player) ou do bando (crew)
      crew_id     TEXT,                         -- crew: o bando; player: o bando em que estava no fim
      crew_name   TEXT,                         -- o bando como era no fim da liga (nome e emblema não mudam depois)
      crew_emblem TEXT,
      crew_color  TEXT,
      PRIMARY KEY (league_id, user_id, kind)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS league_trophies_user ON league_trophies(user_id);

    -- Avisos da liga já mandados (cada um uma vez): 'started', 'lastWeek', 'final', 'over:<conta>:<dia>', 'crew:<bando>:<dia>';
    -- 'ranks' marca que as posições já foram anotadas uma vez (a primeira volta não avisa ninguém).
    CREATE TABLE IF NOT EXISTS league_notices (
      league_id TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
      key       TEXT NOT NULL,
      sent_at   TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (league_id, key)
    ) WITHOUT ROWID;

    -- A última posição vista de cada jogador e bando (para o aviso de ultrapassagem): kind player | crew.
    CREATE TABLE IF NOT EXISTS league_ranks (
      league_id TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
      kind      TEXT NOT NULL,
      id        TEXT NOT NULL,
      rank      INTEGER NOT NULL,
      PRIMARY KEY (league_id, kind, id)
    ) WITHOUT ROWID;
  `);
  // O resultado final congelado no encerramento (JSON `LeagueFinal`); NULL = a liga não terminou (ou foi mexida depois).
  const cols = (db.prepare('PRAGMA table_info(leagues)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes('final')) db.exec('ALTER TABLE leagues ADD COLUMN final TEXT');
  // Fase 3: a liga de loja (o Organizador responsável e a loja parceira) e o torneio da semana (modelo em JSON).
  if (!cols.includes('organizer_id')) db.exec('ALTER TABLE leagues ADD COLUMN organizer_id TEXT');
  if (!cols.includes('sponsor_id')) db.exec('ALTER TABLE leagues ADD COLUMN sponsor_id TEXT');
  if (!cols.includes('weekly')) db.exec('ALTER TABLE leagues ADD COLUMN weekly TEXT');
  // Torneios criados sozinhos pelo torneio da semana (1) e marcados à mão (0).
  const lt = (db.prepare('PRAGMA table_info(league_tournaments)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!lt.includes('auto')) db.exec('ALTER TABLE league_tournaments ADD COLUMN auto INTEGER NOT NULL DEFAULT 0');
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
  clearLeagueFinal(db, id);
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
  clearLeagueFinal(db, leagueId);
  changed();
}

export function removeLeagueTournament(db: DB, leagueId: string, tournamentId: string): boolean {
  const n = Number(db.prepare('DELETE FROM league_tournaments WHERE league_id = ? AND tournament_id = ?').run(leagueId, tournamentId).changes);
  clearLeagueFinal(db, leagueId);
  changed();
  return n > 0;
}

/** O torneio faz parte de alguma liga (publicada ou não)? */
export function tournamentInLeague(db: DB, tournamentId: string): boolean {
  return Boolean(db.prepare('SELECT 1 FROM league_tournaments WHERE tournament_id = ?').get(tournamentId));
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
  clearLeagueFinal(db, leagueId);
  changed();
  return id;
}

export function removeAdjustment(db: DB, leagueId: string, id: number): boolean {
  const n = Number(db.prepare('DELETE FROM league_adjustments WHERE league_id = ? AND id = ?').run(leagueId, id).changes);
  clearLeagueFinal(db, leagueId);
  changed();
  return n > 0;
}

// ------------------------------------------------------------------ fim da liga e avisos (fase 2)

/** Uma linha do resultado congelado (a mesma forma da classificação ao vivo). */
export interface LeagueFinal<P = unknown, C = unknown> {
  /** Quando foi congelado (ISO). */
  at: string;
  players: P[];
  crews: C[];
  /** Quantos jogadores e bandos pontuaram (as listas guardam só os primeiros). */
  totals: { players: number; crews: number };
}

export function leagueFinal<P, C>(db: DB, id: string): LeagueFinal<P, C> | null {
  const r = db.prepare('SELECT final FROM leagues WHERE id = ?').get(id) as { final: string | null } | undefined;
  if (!r?.final) return null;
  try {
    return JSON.parse(r.final) as LeagueFinal<P, C>;
  } catch {
    return null;
  }
}

export interface TrophyInput {
  userId: string;
  kind: 'player' | 'crew';
  rank: number;
  points: number;
  crew: { id: string; name: string; emblem: string; color: string } | null;
}

/** Congela o resultado e grava os troféus (substitui um congelamento anterior). */
export function saveLeagueFinal(db: DB, id: string, final: LeagueFinal, trophies: TrophyInput[]) {
  transaction(db, () => {
    db.prepare('UPDATE leagues SET final = ? WHERE id = ?').run(JSON.stringify(final), id);
    db.prepare('DELETE FROM league_trophies WHERE league_id = ?').run(id);
    const put = db.prepare(
      'INSERT OR REPLACE INTO league_trophies (league_id, user_id, kind, rank, points, crew_id, crew_name, crew_emblem, crew_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (const t of trophies) put.run(id, t.userId, t.kind, t.rank, t.points, t.crew?.id ?? null, t.crew?.name ?? null, t.crew?.emblem ?? null, t.crew?.color ?? null);
  });
  changed();
}

/**
 * Desfaz o congelamento: a liga mudou depois do fim (regras, torneios, ajustes, datas). O relógio congela de novo, sem
 * repetir o aviso do resultado.
 */
export function clearLeagueFinal(db: DB, id: string) {
  db.prepare('UPDATE leagues SET final = NULL WHERE id = ?').run(id);
  db.prepare('DELETE FROM league_trophies WHERE league_id = ?').run(id);
}

export interface LeagueTrophy {
  leagueId: string;
  leagueName: string;
  endsOn: string;
  kind: 'player' | 'crew';
  rank: number;
  points: number;
  crew: { id: string; name: string; emblem: string; color: string } | null;
}

/** Troféus de uma conta, do mais recente para o mais antigo (só de ligas publicadas). */
export function trophiesOf(db: DB, userId: string): LeagueTrophy[] {
  const rows = db
    .prepare(
      `SELECT t.league_id, l.name, l.ends_on, t.kind, t.rank, t.points, t.crew_id, t.crew_name, t.crew_emblem, t.crew_color
       FROM league_trophies t JOIN leagues l ON l.id = t.league_id
       WHERE t.user_id = ? AND l.published = 1 AND l.final IS NOT NULL
       ORDER BY l.ends_on DESC, t.kind DESC, t.rank`,
    )
    .all(userId) as Array<{
    league_id: string;
    name: string;
    ends_on: string;
    kind: 'player' | 'crew';
    rank: number;
    points: number;
    crew_id: string | null;
    crew_name: string | null;
    crew_emblem: string | null;
    crew_color: string | null;
  }>;
  return rows.map((r) => ({
    leagueId: r.league_id,
    leagueName: r.name,
    endsOn: r.ends_on,
    kind: r.kind,
    rank: r.rank,
    points: r.points,
    crew: r.crew_id && r.crew_name ? { id: r.crew_id, name: r.crew_name, emblem: r.crew_emblem ?? '🏴‍☠️', color: r.crew_color ?? '#212121' } : null,
  }));
}

/** Marca o aviso como mandado; false = já tinha saído (não manda de novo). */
export function claimNotice(db: DB, leagueId: string, key: string): boolean {
  return Number(db.prepare('INSERT OR IGNORE INTO league_notices (league_id, key) VALUES (?, ?)').run(leagueId, key).changes) > 0;
}

/** As posições vistas da última vez (`kind`: player | crew). */
export function lastRanks(db: DB, leagueId: string, kind: 'player' | 'crew'): Map<string, number> {
  const rows = db.prepare('SELECT id, rank FROM league_ranks WHERE league_id = ? AND kind = ?').all(leagueId, kind) as Array<{ id: string; rank: number }>;
  return new Map(rows.map((r) => [r.id, r.rank]));
}

export function saveRanks(db: DB, leagueId: string, kind: 'player' | 'crew', ranks: Array<[string, number]>) {
  transaction(db, () => {
    db.prepare('DELETE FROM league_ranks WHERE league_id = ? AND kind = ?').run(leagueId, kind);
    const put = db.prepare('INSERT INTO league_ranks (league_id, kind, id, rank) VALUES (?, ?, ?, ?)');
    for (const [id, rank] of ranks) put.run(leagueId, kind, id, rank);
  });
}

// ------------------------------------------------------------------ liga de loja e torneio da semana (fase 3)

/**
 * O torneio da semana: o servidor cria o próximo torneio da liga sozinho (com check-in e início automático) quando
 * o anterior termina. `tournament` é o formulário do torneio como o organizador mandaria (`POST /api/tournaments`),
 * sem nome, data e check-in, que o relógio preenche.
 */
export interface WeeklyTemplate {
  enabled: boolean;
  /** Dia da semana (0 = domingo … 6 = sábado) e hora (HH:MM), no horário de Brasília. */
  weekday: number;
  time: string;
  /** Nome dos torneios: vira "<nome> #3". */
  name: string;
  tournament: Record<string, unknown>;
  /** Quem salvou o modelo (organiza os torneios quando a liga não tem organizador). */
  savedBy: string;
}

export interface LeagueShop {
  /** Conta Organizador responsável pela liga (cuida do torneio da semana e marca os torneios dela). */
  organizerId: string | null;
  /** Loja parceira (`sponsors`) no cabeçalho da liga. */
  sponsorId: string | null;
  weekly: WeeklyTemplate | null;
}

export function leagueShop(db: DB, id: string): LeagueShop {
  const r = db.prepare('SELECT organizer_id, sponsor_id, weekly FROM leagues WHERE id = ?').get(id) as
    | { organizer_id: string | null; sponsor_id: string | null; weekly: string | null }
    | undefined;
  let weekly: WeeklyTemplate | null = null;
  try {
    weekly = r?.weekly ? (JSON.parse(r.weekly) as WeeklyTemplate) : null;
  } catch {
    weekly = null;
  }
  return { organizerId: r?.organizer_id ?? null, sponsorId: r?.sponsor_id ?? null, weekly };
}

export function setLeagueShop(db: DB, id: string, shop: Pick<LeagueShop, 'organizerId' | 'sponsorId'>) {
  db.prepare('UPDATE leagues SET organizer_id = ?, sponsor_id = ? WHERE id = ?').run(shop.organizerId, shop.sponsorId, id);
  changed();
}

export function setWeekly(db: DB, id: string, weekly: WeeklyTemplate | null) {
  db.prepare('UPDATE leagues SET weekly = ? WHERE id = ?').run(weekly ? JSON.stringify(weekly) : null, id);
  changed();
}

/** Ligas em que a conta é a organizadora (para a tela dela e as permissões). */
export function leaguesOrganizedBy(db: DB, userId: string): string[] {
  return (db.prepare('SELECT id FROM leagues WHERE organizer_id = ?').all(userId) as Array<{ id: string }>).map((r) => r.id);
}

/** Torneios da liga criados pelo torneio da semana, com a situação de cada um. */
export function autoTournaments(db: DB, leagueId: string): Array<{ id: string; status: string }> {
  return db
    .prepare(
      `SELECT t.id, t.status FROM league_tournaments lt JOIN tournaments t ON t.id = lt.tournament_id
       WHERE lt.league_id = ? AND lt.auto = 1 ORDER BY lt.added_at, t.created_at`,
    )
    .all(leagueId) as Array<{ id: string; status: string }>;
}

/** Marca um torneio criado pelo torneio da semana. */
export function addAutoTournament(db: DB, leagueId: string, tournamentId: string) {
  db.prepare('INSERT OR IGNORE INTO league_tournaments (league_id, tournament_id, auto) VALUES (?, ?, 1)').run(leagueId, tournamentId);
  clearLeagueFinal(db, leagueId);
  changed();
}
