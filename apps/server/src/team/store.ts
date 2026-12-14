// SQL das correções do Bot do Time (`bot_feedback`): marcações de jogadas e notas das partidas.

import type { DB } from '../db';

export type FeedbackKind = 'mark' | 'rating';
export const FEEDBACK_STATUSES = ['open', 'test', 'fixed', 'dismissed'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];
export const isFeedbackStatus = (v: unknown): v is FeedbackStatus => FEEDBACK_STATUSES.includes(v as FeedbackStatus);

export interface FeedbackInput {
  matchId: number;
  userId: string;
  kind: FeedbackKind;
  botLevel: string | null;
  botSeat: number | null;
  botDeck: string | null;
  leader: string | null;
  oppLeader: string | null;
  actionIndex: number | null;
  /** Qual passo da linha do bot foi marcado (a posição `actionIndex` é a do começo da linha). */
  step?: number | null;
  turn: number | null;
  /** JSON da jogada do bot (por números de carta). */
  botAction: string | null;
  /** JSON da jogada esperada (ou texto livre). */
  expected: string | null;
  /** JSON da visão do bot na posição. */
  position: string | null;
  rating: number | null;
  comment: string | null;
}

/** Uma correção na lista (sem a posição, que é grande). */
export interface FeedbackItem {
  id: number;
  matchId: number;
  userId: string;
  userName: string | null;
  kind: FeedbackKind;
  botLevel: string | null;
  botSeat: number | null;
  botDeck: string | null;
  leader: string | null;
  oppLeader: string | null;
  actionIndex: number | null;
  turn: number | null;
  botAction: unknown;
  expected: unknown;
  rating: number | null;
  comment: string | null;
  status: FeedbackStatus;
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

type Row = {
  id: number;
  match_id: number;
  user_id: string;
  user_name: string | null;
  kind: string;
  bot_level: string | null;
  bot_seat: number | null;
  bot_deck: string | null;
  leader: string | null;
  opp_leader: string | null;
  action_index: number | null;
  turn: number | null;
  bot_action: string | null;
  expected: string | null;
  rating: number | null;
  comment: string | null;
  status: string;
  note: string | null;
  created_at: string;
  resolved_at: string | null;
};

const COLS = `f.id, f.match_id, f.user_id, u.name AS user_name, f.kind, f.bot_level, f.bot_seat, f.bot_deck, f.leader, f.opp_leader,
  f.action_index, f.turn, f.bot_action, f.expected, f.rating, f.comment, f.status, f.note, f.created_at, f.resolved_at`;

const parse = (s: string | null): unknown => {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
};

const toItem = (r: Row): FeedbackItem => ({
  id: r.id,
  matchId: r.match_id,
  userId: r.user_id,
  userName: r.user_name,
  kind: r.kind === 'rating' ? 'rating' : 'mark',
  botLevel: r.bot_level,
  botSeat: r.bot_seat,
  botDeck: r.bot_deck,
  leader: r.leader,
  oppLeader: r.opp_leader,
  actionIndex: r.action_index,
  turn: r.turn,
  botAction: parse(r.bot_action),
  expected: parse(r.expected),
  rating: r.rating,
  comment: r.comment,
  status: isFeedbackStatus(r.status) ? r.status : 'open',
  note: r.note,
  createdAt: r.created_at,
  resolvedAt: r.resolved_at,
});

export function createFeedback(db: DB, f: FeedbackInput): number {
  const r = db
    .prepare(
      `INSERT INTO bot_feedback (match_id, user_id, kind, bot_level, bot_seat, bot_deck, leader, opp_leader, action_index, step, turn,
         bot_action, expected, position, rating, comment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(f.matchId, f.userId, f.kind, f.botLevel, f.botSeat, f.botDeck, f.leader, f.oppLeader, f.actionIndex, f.step ?? null, f.turn, f.botAction, f.expected, f.position, f.rating, f.comment);
  return Number(r.lastInsertRowid);
}

/** Correções, as mais novas primeiro; `status` filtra ('all' = todas). */
export function listFeedback(db: DB, status: FeedbackStatus | 'all' = 'open', limit = 200): FeedbackItem[] {
  const where = status === 'all' ? '' : 'WHERE f.status = ?';
  const rows = db
    .prepare(`SELECT ${COLS} FROM bot_feedback f LEFT JOIN users u ON u.id = f.user_id ${where} ORDER BY f.created_at DESC, f.id DESC LIMIT ?`)
    .all(...(status === 'all' ? [limit] : [status, limit])) as Row[];
  return rows.map(toItem);
}

export function getFeedback(db: DB, id: number): (FeedbackItem & { position: unknown }) | null {
  const r = db.prepare(`SELECT ${COLS}, f.position FROM bot_feedback f LEFT JOIN users u ON u.id = f.user_id WHERE f.id = ?`).get(id) as (Row & { position: string | null }) | undefined;
  return r ? { ...toItem(r), position: parse(r.position) } : null;
}

export function setFeedbackStatus(db: DB, id: number, status: FeedbackStatus, note: string | null, by: string): boolean {
  const res = db
    .prepare(`UPDATE bot_feedback SET status = ?, note = ?, resolved_at = CASE WHEN ? = 'open' THEN NULL ELSE datetime('now') END, resolved_by = ? WHERE id = ?`)
    .run(status, note, status, by, id);
  return Number(res.changes) > 0;
}

/** Resumo por deck do bot: partidas avaliadas, nota média e marcações abertas. */
export function feedbackByDeck(db: DB): Array<{ botDeck: string | null; leader: string | null; ratings: number; avgRating: number | null; openMarks: number; marks: number }> {
  return (
    db
      .prepare(
        `SELECT bot_deck, leader,
           SUM(kind = 'rating') AS ratings, AVG(CASE WHEN kind = 'rating' THEN rating END) AS avg_rating,
           SUM(kind = 'mark' AND status = 'open') AS open_marks, SUM(kind = 'mark') AS marks
         FROM bot_feedback GROUP BY bot_deck, leader ORDER BY marks DESC`,
      )
      .all() as Array<{ bot_deck: string | null; leader: string | null; ratings: number; avg_rating: number | null; open_marks: number; marks: number }>
  ).map((r) => ({ botDeck: r.bot_deck, leader: r.leader, ratings: r.ratings, avgRating: r.avg_rating, openMarks: r.open_marks, marks: r.marks }));
}

// ------------------------------------------------------------------ relatórios das partidas

export interface ReportInput {
  matchId: number;
  userId: string;
  botLevel: string | null;
  botDeck: string | null;
  leader: string | null;
  oppLeader: string | null;
  rating: number | null;
  marks: number;
  report: string;
}

export interface ReportItem extends Omit<ReportInput, 'userId'> {
  id: number;
  userId: string;
  userName: string | null;
  usedAt: string | null;
  createdAt: string;
}

type ReportRow = {
  id: number;
  match_id: number;
  user_id: string;
  user_name: string | null;
  bot_level: string | null;
  bot_deck: string | null;
  leader: string | null;
  opp_leader: string | null;
  rating: number | null;
  marks: number;
  report: string;
  used_at: string | null;
  created_at: string;
};

const REPORT_COLS = `r.id, r.match_id, r.user_id, u.name AS user_name, r.bot_level, r.bot_deck, r.leader, r.opp_leader, r.rating, r.marks,
  r.report, r.used_at, r.created_at`;

const toReport = (r: ReportRow): ReportItem => ({
  id: r.id,
  matchId: r.match_id,
  userId: r.user_id,
  userName: r.user_name,
  botLevel: r.bot_level,
  botDeck: r.bot_deck,
  leader: r.leader,
  oppLeader: r.opp_leader,
  rating: r.rating,
  marks: r.marks,
  report: r.report,
  usedAt: r.used_at,
  createdAt: r.created_at,
});

/** Grava o relatório; um segundo envio da mesma pessoa para a mesma partida substitui o anterior. */
export function saveReport(db: DB, r: ReportInput): number {
  db.prepare('DELETE FROM bot_reports WHERE match_id = ? AND user_id = ?').run(r.matchId, r.userId);
  const res = db
    .prepare(
      `INSERT INTO bot_reports (match_id, user_id, bot_level, bot_deck, leader, opp_leader, rating, marks, report)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(r.matchId, r.userId, r.botLevel, r.botDeck, r.leader, r.oppLeader, r.rating, r.marks, r.report);
  return Number(res.lastInsertRowid);
}

/** Relatórios, os mais novos primeiro. `used`: false = só os ainda não usados. */
export function listReports(db: DB, opts: { used?: boolean; limit?: number } = {}): ReportItem[] {
  const where = opts.used === false ? 'WHERE r.used_at IS NULL' : opts.used === true ? 'WHERE r.used_at IS NOT NULL' : '';
  return (
    db.prepare(`SELECT ${REPORT_COLS} FROM bot_reports r LEFT JOIN users u ON u.id = r.user_id ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ?`).all(opts.limit ?? 200) as ReportRow[]
  ).map(toReport);
}

export function getReports(db: DB, ids: number[]): ReportItem[] {
  if (!ids.length) return [];
  return (
    db.prepare(`SELECT ${REPORT_COLS} FROM bot_reports r LEFT JOIN users u ON u.id = r.user_id WHERE r.id IN (${ids.map(() => '?').join(',')}) ORDER BY r.created_at, r.id`).all(...ids) as ReportRow[]
  ).map(toReport);
}

export function setReportUsed(db: DB, id: number, used: boolean, by: string): boolean {
  const res = used
    ? db.prepare("UPDATE bot_reports SET used_at = datetime('now'), used_by = ? WHERE id = ?").run(by, id)
    : db.prepare('UPDATE bot_reports SET used_at = NULL, used_by = NULL WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ------------------------------------------------------------------ placar do Bot do Time contra o Time (D18)

/** Uma linha do placar: as partidas do Bot do Time contra o Time num recorte. */
export interface ScoreLine {
  /** Partidas no recorte (com e sem vencedor). */
  games: number;
  botWins: number;
  botLosses: number;
  /** Partidas sem vencedor (empate). */
  draws: number;
  /** Parte das partidas com vencedor que o bot ganhou, de 0 a 1 (null sem partida decidida). */
  winRate: number | null;
  /** Intervalo de 95% da taxa (Wilson), de 0 a 1. */
  low: number | null;
  high: number | null;
  /** Partidas com nota e a nota média (1 a 5). */
  rated: number;
  avgRating: number | null;
}

export interface Scoreboard {
  days: number;
  /** Início do recorte (UTC, como o banco grava). */
  since: string;
  /** Pessoas do Time que jogaram no recorte. */
  players: number;
  total: ScoreLine;
  /** Por deck do bot, das mais jogadas para as menos. */
  byDeck: Array<ScoreLine & { deckId: string | null; deckName: string | null; leader: string }>;
  /** Por Líder de quem jogou contra o bot. */
  byLeader: Array<ScoreLine & { leader: string }>;
}

/** Intervalo de 95% de Wilson para `wins` em `n` (null sem partida). */
export function wilson(wins: number, n: number): { low: number; high: number } | null {
  if (!n) return null;
  const z = 1.96;
  const p = wins / n;
  const den = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return { low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
}

type ScoreRow = { match_id: number; bot_won: number; human_won: number; deck_id: string | null; deck_name: string | null; bot_leader: string; player_leader: string; player_id: string; rating: number | null };

function scoreLine(rows: ScoreRow[]): ScoreLine {
  const botWins = rows.filter((r) => r.bot_won).length;
  const botLosses = rows.filter((r) => r.human_won).length;
  const decided = botWins + botLosses;
  const ci = wilson(botWins, decided);
  const ratings = rows.filter((r) => r.rating !== null).map((r) => r.rating!);
  return {
    games: rows.length,
    botWins,
    botLosses,
    draws: rows.length - decided,
    winRate: decided ? botWins / decided : null,
    low: ci?.low ?? null,
    high: ci?.high ?? null,
    rated: ratings.length,
    avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
  };
}

function groupBy<K>(rows: ScoreRow[], key: (r: ScoreRow) => K): Map<K, ScoreRow[]> {
  const out = new Map<K, ScoreRow[]>();
  for (const r of rows) {
    const k = key(r);
    const list = out.get(k);
    if (list) list.push(r);
    else out.set(k, [r]);
  }
  return out;
}

/**
 * Vitórias e derrotas do Bot do Time (`matches.bot_level = 'team'`) contra quem é do Time hoje (a marca `team` ou o
 * Dev), nos últimos `days` dias: no total, por deck do bot e por Líder de quem jogou, com a nota média que o Time deu
 * às partidas (a média das notas de cada partida, 1 a 5).
 */
export function teamScoreboard(db: DB, days = 30): Scoreboard {
  const since = (db.prepare("SELECT datetime('now', ?) AS t").get(`-${days} days`) as { t: string }).t;
  const rows = db
    .prepare(
      `SELECT m.id AS match_id, b.won AS bot_won, h.won AS human_won, b.deck_id, d.name AS deck_name,
         b.leader AS bot_leader, h.leader AS player_leader, h.player_id,
         (SELECT AVG(f.rating) FROM bot_feedback f WHERE f.match_id = m.id AND f.kind = 'rating') AS rating
       FROM matches m
       JOIN match_seats b ON b.match_id = m.id AND b.controller = 'bot'
       JOIN match_seats h ON h.match_id = m.id AND h.controller = 'human'
       JOIN players p ON p.id = h.player_id
       JOIN users u ON p.owner_hash = 'user:' || u.id
       LEFT JOIN decks d ON d.id = b.deck_id
       WHERE m.bot_level = 'team' AND m.created_at >= ? AND (u.team = 1 OR u.role = 'dev')`,
    )
    .all(since) as ScoreRow[];
  const byDeck = [...groupBy(rows, (r) => `${r.deck_id ?? ''}|${r.bot_leader}`).values()].map((list) => ({
    deckId: list[0].deck_id,
    deckName: list[0].deck_name,
    leader: list[0].bot_leader,
    ...scoreLine(list),
  }));
  const byLeader = [...groupBy(rows, (r) => r.player_leader)].map(([leader, list]) => ({ leader, ...scoreLine(list) }));
  const order = (a: ScoreLine, b: ScoreLine) => b.games - a.games;
  return {
    days,
    since,
    players: new Set(rows.map((r) => r.player_id)).size,
    total: scoreLine(rows),
    byDeck: byDeck.sort(order),
    byLeader: byLeader.sort(order),
  };
}
