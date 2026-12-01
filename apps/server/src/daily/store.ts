// Desafio do dia: a fila publicada por data e os resultados de cada dono (conta ou navegador).

import type { DB } from '../db';

export type Level = 1 | 2 | 3;
/** O que a fila precisa de um desafio. */
type Queued = { id: string; level?: Level; retired?: boolean };

/** O dia vira à meia-noite de Brasília (UTC−3, sem horário de verão). */
const DAY_OFFSET_MS = -3 * 3_600_000;
export const dayOf = (ms: number) => new Date(ms + DAY_OFFSET_MS).toISOString().slice(0, 10);
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
const shiftDay = (day: string, delta: number) => new Date(Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);
export const previousDay = (day: string) => shiftDay(day, -1);

export interface Published<T extends Queued> {
  day: string;
  number: number;
  challenge: T;
}

type ScheduleRow = { day: string; challenge_id: string; number: number };

export const nextDay = (day: string) => shiftDay(day, 1);

/**
 * Ritmo da semana: o nível do desafio de cada dia (0 = domingo). Segunda e terça abrem a semana com os fáceis, de
 * quarta a sexta vêm os médios e o fim de semana fica com os difíceis.
 */
export const WEEK_LEVELS: readonly Level[] = [3, 1, 1, 2, 2, 2, 3];
export type Rhythm = (day: string) => Level | null;
export const weekRhythm: Rhythm = (day) => WEEK_LEVELS[new Date(`${day}T00:00:00Z`).getUTCDay()];

export interface QueueMeta {
  position: number | null;
  pinnedDay: string | null;
  /** Nível corrigido pela Administração (null = o do desafio). */
  level: Level | null;
  /** Fora da fila automática (null = o padrão do desafio). */
  retired: boolean | null;
}

/** Data fixa, posição manual, nível corrigido e aposentadoria de cada desafio (`daily_queue`). */
export function queueMeta(db: DB): Map<string, QueueMeta> {
  const rows = db.prepare('SELECT challenge_id, position, pinned_day, level, retired FROM daily_queue').all() as Array<{
    challenge_id: string;
    position: number | null;
    pinned_day: string | null;
    level: number | null;
    retired: number | null;
  }>;
  return new Map(
    rows.map((r) => [
      r.challenge_id,
      { position: r.position, pinnedDay: r.pinned_day, level: r.level === 1 || r.level === 2 || r.level === 3 ? r.level : null, retired: r.retired === null ? null : r.retired === 1 },
    ]),
  );
}

/** Corrige o nível de um desafio e/ou tira (ou devolve) da fila automática. `null` volta ao padrão do desafio. */
export function setChallengeMeta(db: DB, id: string, patch: { level?: Level | null; retired?: boolean | null }) {
  db.prepare('INSERT OR IGNORE INTO daily_queue (challenge_id) VALUES (?)').run(id);
  if (patch.level !== undefined) db.prepare('UPDATE daily_queue SET level = ? WHERE challenge_id = ?').run(patch.level, id);
  if (patch.retired !== undefined) db.prepare('UPDATE daily_queue SET retired = ? WHERE challenge_id = ?').run(patch.retired === null ? null : patch.retired ? 1 : 0, id);
}

/** Datas fixas ainda por vir (a partir de `fromDay`, sem o dia já publicado): dia → desafio. */
function activePins(db: DB, fromDay: string): Map<string, string> {
  const rows = db
    .prepare(
      `SELECT q.challenge_id, q.pinned_day FROM daily_queue q
       WHERE q.pinned_day IS NOT NULL AND q.pinned_day >= ?
         AND NOT EXISTS (SELECT 1 FROM daily_schedule s WHERE s.day = q.pinned_day)`,
    )
    .all(fromDay) as Array<{ challenge_id: string; pinned_day: string }>;
  return new Map(rows.map((r) => [r.pinned_day, r.challenge_id]));
}

/**
 * Ordem da fila a partir de `fromDay`: primeiro os desafios ainda não publicados (na ordem manual da Administração;
 * sem ela, na ordem da lista: o catálogo e depois os da Administração), depois os já publicados, do que saiu há mais
 * tempo para o mais recente. Desafio com data fixa por vir fica fora (ele sai no dia dele), e os aposentados também
 * (a não ser que só sobrem eles: a fila nunca fica vazia).
 */
export function queueOrder<T extends Queued>(db: DB, all: T[], fromDay = '0000-00-00'): T[] {
  const active = all.filter((c) => !c.retired);
  const catalog = active.length ? active : all;
  const last = new Map(
    (db.prepare('SELECT challenge_id, MAX(day) AS day FROM daily_schedule GROUP BY challenge_id').all() as Array<{ challenge_id: string; day: string }>).map(
      (r) => [r.challenge_id, r.day],
    ),
  );
  const pinned = new Set(activePins(db, fromDay).values());
  const meta = queueMeta(db);
  const pos = (c: T, i: number) => [meta.get(c.id)?.position ?? Number.MAX_SAFE_INTEGER, i] as const;
  const open = catalog.map((c, i) => ({ c, i })).filter(({ c }) => !pinned.has(c.id));
  const fresh = open
    .filter(({ c }) => !last.has(c.id))
    .sort((a, b) => {
      const [pa, ia] = pos(a.c, a.i);
      const [pb, ib] = pos(b.c, b.i);
      return pa - pb || ia - ib;
    })
    .map(({ c }) => c);
  const used = open
    .filter(({ c }) => last.has(c.id))
    .map(({ c }) => c)
    .sort((a, b) => last.get(a.id)!.localeCompare(last.get(b.id)!));
  return [...fresh, ...used];
}

/**
 * O desafio do dia dentro da fila: o primeiro do nível que o ritmo pede. Sem nenhum desse nível (ou sem ritmo), o
 * primeiro da fila. Assim um desafio novo espera o dia do nível dele, e os dias da semana mantêm a graduação.
 */
export function pickForLevel<T extends Queued>(order: T[], level: Level | null): T | undefined {
  return (level && order.find((c) => (c.level ?? 1) === level)) || order[0];
}

/**
 * Os próximos dias da fila, a partir de `fromDay`: o desafio previsto para cada dia ainda não publicado, com as datas
 * fixas no lugar delas. É a mesma conta de `publish`, repetida dia a dia (cada desafio que sai vai para o fim).
 */
export function forecast<T extends Queued>(db: DB, catalog: T[], fromDay: string, days: number, rhythm: Rhythm = weekRhythm): Array<{ day: string; challenge: T; pinned: boolean }> {
  const pins = activePins(db, fromDay);
  const order = queueOrder(db, catalog, fromDay);
  const out: Array<{ day: string; challenge: T; pinned: boolean }> = [];
  let day = fromDay;
  for (let guard = 0; out.length < days && guard < days + 400; guard++, day = shiftDay(day, 1)) {
    if (db.prepare('SELECT 1 FROM daily_schedule WHERE day = ?').get(day)) continue;
    const pinnedId = pins.get(day);
    const pinned = pinnedId ? catalog.find((c) => c.id === pinnedId) : undefined;
    const next = pinned ?? pickForLevel(order, rhythm(day));
    if (!next) break;
    const at = order.indexOf(next);
    if (at >= 0) order.splice(at, 1);
    order.push(next);
    out.push({ day, challenge: next, pinned: Boolean(pinned) });
  }
  return out;
}

/** Desafios com data fixa por vir, na ordem das datas. */
export function pinnedQueue(db: DB, fromDay: string): Array<{ day: string; challengeId: string }> {
  return [...activePins(db, fromDay).entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, challengeId]) => ({ day, challengeId }));
}

/** O desafio publicado no dia (null = nenhum). */
export function publishedOn<T extends Queued>(db: DB, day: string, catalog: T[]): Published<T> | null {
  const r = db.prepare('SELECT day, challenge_id, number FROM daily_schedule WHERE day = ?').get(day) as ScheduleRow | undefined;
  const challenge = r && catalog.find((c) => c.id === r.challenge_id);
  return r && challenge ? { day: r.day, number: r.number, challenge } : null;
}

/** O desafio que sairia em `day` (ainda não publicado): o da data fixa ou o da fila no nível do dia. */
export function nextChallenge<T extends Queued>(db: DB, day: string, catalog: T[], rhythm: Rhythm = weekRhythm): T | undefined {
  const pinnedId = activePins(db, day).get(day);
  return (pinnedId && catalog.find((c) => c.id === pinnedId)) || pickForLevel(queueOrder(db, catalog, day), rhythm(day));
}

/**
 * Publica o desafio do dia, se ainda não foi publicado: o que tem a data fixa deste dia ou, sem ele, o próximo da
 * fila no nível que o ritmo da semana pede. Depois de publicado, o dia não muda.
 */
export function publish<T extends Queued>(db: DB, day: string, catalog: T[], rhythm: Rhythm = weekRhythm): Published<T> {
  const existing = publishedOn(db, day, catalog);
  if (existing) return existing;
  const next = nextChallenge(db, day, catalog, rhythm);
  if (!next) throw new Error('catálogo do desafio do dia vazio');
  const number = ((db.prepare('SELECT MAX(number) AS n FROM daily_schedule').get() as { n: number | null }).n ?? 0) + 1;
  db.prepare('INSERT OR IGNORE INTO daily_schedule (day, challenge_id, number) VALUES (?, ?, ?)').run(day, next.id, number);
  return publishedOn(db, day, catalog)!;
}

/** Ordem manual: os ids na ordem pedida (os outros ficam sem posição, depois deles). */
export function setQueueOrder(db: DB, ids: string[]) {
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE daily_queue SET position = NULL').run();
    const put = db.prepare(
      'INSERT INTO daily_queue (challenge_id, position) VALUES (?, ?) ON CONFLICT(challenge_id) DO UPDATE SET position = excluded.position',
    );
    ids.forEach((id, i) => put.run(id, i));
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/**
 * Fixa (ou solta, com `day` null) a data de um desafio. Só vale para um dia ainda não publicado, de hoje em diante, e
 * um desafio por dia.
 */
export function pinChallenge(db: DB, id: string, day: string | null, today: string): 'ok' | 'past' | 'published' | 'taken' {
  if (day !== null) {
    if (day < today) return 'past';
    if (db.prepare('SELECT 1 FROM daily_schedule WHERE day = ?').get(day)) return 'published';
    const other = db.prepare('SELECT challenge_id FROM daily_queue WHERE pinned_day = ?').get(day) as { challenge_id: string } | undefined;
    if (other && other.challenge_id !== id) return 'taken';
  }
  db.prepare(
    'INSERT INTO daily_queue (challenge_id, pinned_day) VALUES (?, ?) ON CONFLICT(challenge_id) DO UPDATE SET pinned_day = excluded.pinned_day',
  ).run(id, day);
  return 'ok';
}

export function recentSchedule(db: DB, limit: number): ScheduleRow[] {
  return db.prepare('SELECT day, challenge_id, number FROM daily_schedule ORDER BY day DESC LIMIT ?').all(limit) as ScheduleRow[];
}

// ------------------------------------------------------------------ resultados

export interface DailyResult {
  attempts: number;
  solved: boolean;
  /** Pediu a dica antes de resolver. */
  hinted: boolean;
}

export function resultOf(db: DB, owner: string, day: string): DailyResult {
  const r = db.prepare('SELECT attempts, solved_at, hinted FROM daily_results WHERE owner_hash = ? AND day = ?').get(owner, day) as
    | { attempts: number; solved_at: string | null; hinted: number }
    | undefined;
  return { attempts: r?.attempts ?? 0, solved: Boolean(r?.solved_at), hinted: Boolean(r?.hinted) };
}

/** Marca que o dono viu a dica do dia (depois de resolver não muda mais nada). */
export function recordHint(db: DB, owner: string, day: string): DailyResult {
  db.prepare('UPDATE daily_results SET hinted = 1 WHERE owner_hash = ? AND day = ? AND solved_at IS NULL').run(owner, day);
  return resultOf(db, owner, day);
}

/** Quem abriu a mesa do desafio do dia (sem tentativa ainda): entra nos números do dia como "abriu". */
export function recordOpen(db: DB, owner: string, day: string) {
  db.prepare('INSERT OR IGNORE INTO daily_results (owner_hash, day, attempts) VALUES (?, ?, 0)').run(owner, day);
}

/** Conta uma tentativa terminada. Depois de resolver, o resultado do dia não muda mais. */
export function recordAttempt(db: DB, owner: string, day: string, solved: boolean): DailyResult {
  db.prepare(
    `INSERT INTO daily_results (owner_hash, day, attempts, solved_at) VALUES (?, ?, 1, ?)
     ON CONFLICT(owner_hash, day) DO UPDATE SET
       attempts = CASE WHEN daily_results.solved_at IS NULL THEN daily_results.attempts + 1 ELSE daily_results.attempts END,
       solved_at = COALESCE(daily_results.solved_at, excluded.solved_at),
       updated_at = datetime('now')`,
  ).run(owner, day, solved ? new Date().toISOString() : null);
  return resultOf(db, owner, day);
}

export interface Streak {
  /** Dias seguidos resolvidos até hoje (ou até ontem, enquanto o de hoje não foi resolvido). */
  current: number;
  best: number;
  /** Dias resolvidos no total. */
  solved: number;
}

/** Sequência de dias seguidos resolvidos (`today` no fuso do desafio). */
export function streakOf(db: DB, owner: string, today: string): Streak {
  const days = (db.prepare('SELECT day FROM daily_results WHERE owner_hash = ? AND solved_at IS NOT NULL ORDER BY day').all(owner) as Array<{ day: string }>).map(
    (r) => r.day,
  );
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev !== null && shiftDay(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  const set = new Set(days);
  let current = 0;
  for (let d = set.has(today) ? today : previousDay(today); set.has(d); d = previousDay(d)) current++;
  return { current, best, solved: days.length };
}

/** Os últimos `n` dias publicados até `today`, com o resultado do dono em cada um. */
export function historyOf(db: DB, owner: string | null, today: string, n: number) {
  const rows = db
    .prepare(
      `SELECT s.day, s.number, r.attempts, r.solved_at FROM daily_schedule s
       LEFT JOIN daily_results r ON r.day = s.day AND r.owner_hash = ?
       WHERE s.day <= ? ORDER BY s.day DESC LIMIT ?`,
    )
    .all(owner ?? '', today, n) as Array<{ day: string; number: number; attempts: number | null; solved_at: string | null }>;
  return rows.map((r) => ({ day: r.day, number: r.number, attempts: r.attempts ?? 0, solved: Boolean(r.solved_at) }));
}

export interface DayStats {
  /** Donos que abriram a mesa do desafio. */
  opened: number;
  /** Donos com pelo menos uma tentativa terminada. */
  players: number;
  solvers: number;
  /** Média de tentativas de quem resolveu (null = ninguém resolveu). */
  avgAttempts: number | null;
}

/** Números do dia: quantos abriram, tentaram e resolveram, e a média de tentativas de quem resolveu. */
export function dayStats(db: DB, day: string): DayStats {
  const r = db
    .prepare(
      `SELECT COUNT(*) AS opened, SUM(attempts > 0) AS players, SUM(solved_at IS NOT NULL) AS solvers,
              AVG(CASE WHEN solved_at IS NOT NULL THEN attempts END) AS avg
       FROM daily_results WHERE day = ?`,
    )
    .get(day) as { opened: number; players: number | null; solvers: number | null; avg: number | null };
  return { opened: r.opened, players: r.players ?? 0, solvers: r.solvers ?? 0, avgAttempts: r.avg === null ? null : Math.round(r.avg * 10) / 10 };
}

export interface ChallengeStats {
  /** Dias em que o desafio saiu. */
  days: number;
  opened: number;
  players: number;
  solvers: number;
  /** Resolveram na primeira tentativa. */
  firstTry: number;
  /** Pediram a dica. */
  hinted: number;
  avgAttempts: number | null;
  /** Nível que os números indicam (null = gente de menos para dizer). */
  measured: Level | null;
  /** 'tooEasy' = quase ninguém erra; 'tooHard' = quase ninguém resolve. */
  verdict: 'tooEasy' | 'tooHard' | null;
}

/** Jogadores (com tentativa terminada) a partir dos quais os números de um desafio dizem alguma coisa. */
export const STATS_MIN_PLAYERS = 10;

/**
 * O que os números de quem jogou dizem do nível. A régua é a parte dos jogadores que resolve na primeira tentativa:
 * 60% ou mais é Fácil, menos de 25% é Difícil, o meio é Médio. Nas pontas: 90% de primeira = ninguém erra; 15% ou
 * menos resolvendo (em qualquer tentativa) = ninguém resolve.
 */
export function calibrate(s: Pick<ChallengeStats, 'players' | 'solvers' | 'firstTry'>): Pick<ChallengeStats, 'measured' | 'verdict'> {
  if (s.players < STATS_MIN_PLAYERS) return { measured: null, verdict: null };
  const first = s.firstTry / s.players;
  const solved = s.solvers / s.players;
  return {
    measured: first >= 0.6 ? 1 : first < 0.25 ? 3 : 2,
    verdict: first >= 0.9 ? 'tooEasy' : solved <= 0.15 ? 'tooHard' : null,
  };
}

/** Números de cada desafio, somando todos os dias em que ele saiu. */
export function challengeStats(db: DB): Map<string, ChallengeStats> {
  const rows = db
    .prepare(
      `SELECT s.challenge_id AS id, COUNT(DISTINCT s.day) AS days, COUNT(r.owner_hash) AS opened, SUM(r.attempts > 0) AS players,
              SUM(r.solved_at IS NOT NULL) AS solvers, SUM(r.solved_at IS NOT NULL AND r.attempts = 1) AS firstTry,
              SUM(r.hinted) AS hinted, AVG(CASE WHEN r.solved_at IS NOT NULL THEN r.attempts END) AS avg
       FROM daily_schedule s LEFT JOIN daily_results r ON r.day = s.day GROUP BY s.challenge_id`,
    )
    .all() as Array<{ id: string; days: number; opened: number; players: number | null; solvers: number | null; firstTry: number | null; hinted: number | null; avg: number | null }>;
  return new Map(
    rows.map((r) => {
      const base = { days: r.days, opened: r.opened, players: r.players ?? 0, solvers: r.solvers ?? 0, firstTry: r.firstTry ?? 0, hinted: r.hinted ?? 0 };
      return [r.id, { ...base, avgAttempts: r.avg === null ? null : Math.round(r.avg * 10) / 10, ...calibrate(base) }];
    }),
  );
}
