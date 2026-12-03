// SQL dos bandos (roadmap E5): os times de jogadores. "Time", no projeto, já é a marca das contas da equipe
// (`users.team`, o Bot do Time), por isso o time dos jogadores se chama Bando (`crews`).
//
// Um bando tem nome, emblema (um símbolo sobre uma cor, ou uma logo enviada), um capitão e os membros. Cada
// conta está em no máximo um bando por vez. As passagens ficam guardadas com início e fim (`crew_members`):
// a liga soma para o bando os pontos que o jogador fez enquanto estava nele, então trocar de bando não leva
// os pontos junto.

import { randomBytes, randomInt } from 'node:crypto';
import type { PictureType } from '../auth/store';
import { dataVersion } from '../cache';
import { type DB, transaction } from '../db';

export const CREW_NAME_MIN = 3;
export const CREW_NAME_MAX = 24;
export const CREW_DESCRIPTION_MAX = 200;
/** Teto de membros de um bando. */
export const MAX_CREW_MEMBERS = 50;
/** Maior logo aceita (o navegador manda a imagem recortada e reduzida para 128 px). */
export const MAX_CREW_LOGO_BYTES = 128 * 1024;

/** Símbolos do emblema (emojis comuns: nada de arte de terceiros). O primeiro é o padrão. */
export const CREW_EMBLEMS = ['🏴‍☠️', '⚓', '☠️', '⚔️', '🧭', '⛵', '🌊', '🔥', '⚡', '🐉', '🦈', '🐙', '🦜', '🐺', '🦁', '🦅', '👑', '💎', '🌙', '⭐', '🍀', '🎯', '🛡️', '🍖'] as const;
/** Cores de fundo do emblema. A primeira é a padrão. */
export const CREW_COLORS = ['#c0392b', '#d35400', '#b7950b', '#1e8449', '#117a65', '#1f618d', '#2e4053', '#6c3483', '#a93279', '#7b241c', '#5d4037', '#212121'] as const;

/** Mesmo alfabeto dos códigos de sala e de amigo (sem 0/O, 1/I). */
export const CREW_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CREW_CODE_LENGTH = 8;
const CODE = new RegExp(`^[${CREW_CODE_ALPHABET}]{${CREW_CODE_LENGTH}}$`);
export const isCrewCode = (v: unknown): v is string => typeof v === 'string' && CODE.test(v.trim().toUpperCase());
export const CREW_ID = /^c-[0-9a-f]{10}$/;

/** Horário no formato do SQLite (`datetime('now')`, UTC), para comparar com as outras tabelas. */
export const sqlTime = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
/** Milissegundos de um horário do banco: o formato do SQLite (UTC, sem fuso) ou ISO. */
export const timeMs = (s: string) => Date.parse(s.includes('T') ? s : `${s.replace(' ', 'T')}Z`);

export function migrateCrews(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS crews (
      id           TEXT PRIMARY KEY,              -- 'c-' + 10 hex
      name         TEXT NOT NULL,
      name_key     TEXT NOT NULL,                 -- nome sem acentos e em minúsculas (único entre os ativos)
      description  TEXT,
      emblem       TEXT NOT NULL,                 -- símbolo do emblema (CREW_EMBLEMS)
      color        TEXT NOT NULL,                 -- cor de fundo do emblema (CREW_COLORS)
      logo         BLOB,                          -- logo enviada (PNG, JPEG ou WebP); NULL = vale o emblema
      logo_type    TEXT,
      logo_at      INTEGER,                       -- versão da logo (ms): entra no endereço
      open         INTEGER NOT NULL DEFAULT 1,    -- 1 = qualquer conta entra pela lista; 0 = só pelo convite
      code         TEXT NOT NULL UNIQUE,          -- código de convite (8 letras)
      captain_id   TEXT NOT NULL REFERENCES users(id),
      created_at   TEXT NOT NULL,
      disbanded_at TEXT                           -- NULL = ativo
    );
    CREATE UNIQUE INDEX IF NOT EXISTS crews_name ON crews(name_key) WHERE disbanded_at IS NULL;


    -- Passagens pelos bandos: uma linha por entrada, fechada na saída (left_at). Uma conta só tem uma aberta.
    CREATE TABLE IF NOT EXISTS crew_members (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      crew_id   TEXT NOT NULL REFERENCES crews(id) ON DELETE CASCADE,
      user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TEXT NOT NULL,
      left_at   TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS crew_members_active ON crew_members(user_id) WHERE left_at IS NULL;
    CREATE INDEX IF NOT EXISTS crew_members_crew ON crew_members(crew_id, left_at);
    CREATE INDEX IF NOT EXISTS crew_members_user ON crew_members(user_id);
  `);
  // Fase 3: bando verificado de loja ou clube (selo dado pelo admin), com a loja parceira dele (opcional).
  const cols = (db.prepare('PRAGMA table_info(crews)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes('verified')) db.exec('ALTER TABLE crews ADD COLUMN verified INTEGER NOT NULL DEFAULT 0');
  if (!cols.includes('store_id')) db.exec('ALTER TABLE crews ADD COLUMN store_id TEXT');
}

export interface Crew {
  id: string;
  name: string;
  description: string | null;
  emblem: string;
  color: string;
  /** Endereço da logo enviada (null = vale o emblema). */
  logo: string | null;
  open: boolean;
  code: string;
  captainId: string;
  createdAt: string;
  disbandedAt: string | null;
  /** Bando verificado de loja ou clube (selo dado pelo admin). */
  verified: boolean;
  /** A loja parceira do bando verificado (`sponsors`), se houver. */
  storeId: string | null;
}

/** O que acompanha o nome de um jogador: o bastante para desenhar a mini logo e abrir a página do bando. */
export interface CrewBadge {
  id: string;
  name: string;
  emblem: string;
  color: string;
  logo: string | null;
  /** Bando verificado de loja ou clube (só aparece quando é). */
  verified?: true;
}

type CrewRow = {
  id: string;
  name: string;
  description: string | null;
  emblem: string;
  color: string;
  logo_at: number | null;
  open: number;
  code: string;
  captain_id: string;
  created_at: string;
  disbanded_at: string | null;
  verified: number;
  store_id: string | null;
};

const CREW_COLS = 'id, name, description, emblem, color, logo_at, open, code, captain_id, created_at, disbanded_at, verified, store_id';

export const crewLogoUrl = (id: string, version: number) => `/api/crews/${encodeURIComponent(id)}/logo?v=${version}`;

const toCrew = (r: CrewRow): Crew => ({
  id: r.id,
  name: r.name,
  description: r.description,
  emblem: r.emblem,
  color: r.color,
  logo: r.logo_at ? crewLogoUrl(r.id, r.logo_at) : null,
  open: Boolean(r.open),
  code: r.code,
  captainId: r.captain_id,
  createdAt: r.created_at,
  disbandedAt: r.disbanded_at,
  verified: Boolean(r.verified),
  storeId: r.store_id,
});

export const badgeOf = (c: Pick<Crew, 'id' | 'name' | 'emblem' | 'color' | 'logo'> & { verified?: boolean }): CrewBadge => ({
  id: c.id,
  name: c.name,
  emblem: c.emblem,
  color: c.color,
  logo: c.logo,
  ...(c.verified ? { verified: true as const } : {}),
});

/** Chave do nome para a unicidade: sem acentos, minúsculas e um espaço só. */
export const crewNameKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// ------------------------------------------------------------------ mini logos ao lado dos nomes

/** Muda a cada gravação nos bandos: as mini logos em memória valem enquanto ela não muda. */
let crewVersion = 0;
export const crewsVersion = () => crewVersion;
const badgeCache = new WeakMap<DB, { version: number; byUser: Map<string, CrewBadge> }>();

function changed() {
  crewVersion++;
  // As respostas em cache (torneio, liga) trazem a mini logo ao lado dos nomes.
  dataVersion.bump();
}

/** O bando atual de cada conta (só quem está em um). Fica em memória até a próxima gravação nos bandos. */
export function crewBadges(db: DB): Map<string, CrewBadge> {
  const hit = badgeCache.get(db);
  if (hit && hit.version === crewVersion) return hit.byUser;
  const rows = db
    .prepare(
      `SELECT m.user_id, c.id, c.name, c.emblem, c.color, c.logo_at, c.verified FROM crew_members m JOIN crews c ON c.id = m.crew_id
       WHERE m.left_at IS NULL AND c.disbanded_at IS NULL`,
    )
    .all() as Array<{ user_id: string; id: string; name: string; emblem: string; color: string; logo_at: number | null; verified: number }>;
  const byUser = new Map(
    rows.map(
      (r) => [r.user_id, badgeOf({ id: r.id, name: r.name, emblem: r.emblem, color: r.color, logo: r.logo_at ? crewLogoUrl(r.id, r.logo_at) : null, verified: Boolean(r.verified) })] as const,
    ),
  );
  badgeCache.set(db, { version: crewVersion, byUser });
  return byUser;
}

/** A mini logo do bando da conta (null = sem bando). */
export const crewBadgeOf = (db: DB, userId: string | null | undefined): CrewBadge | null => (userId ? (crewBadges(db).get(userId) ?? null) : null);

/** A mini logo pelo dono do perfil de jogador (`user:<id>`); o navegador sem login não tem bando. */
export const crewBadgeOfOwner = (db: DB, ownerHash: string | null | undefined): CrewBadge | null =>
  ownerHash?.startsWith('user:') ? crewBadgeOf(db, ownerHash.slice(5)) : null;

// ------------------------------------------------------------------ leitura

export function getCrew(db: DB, id: string): Crew | null {
  const r = db.prepare(`SELECT ${CREW_COLS} FROM crews WHERE id = ?`).get(id) as CrewRow | undefined;
  return r ? toCrew(r) : null;
}

export function crewByCode(db: DB, code: string): Crew | null {
  const r = db.prepare(`SELECT ${CREW_COLS} FROM crews WHERE code = ? AND disbanded_at IS NULL`).get(code.trim().toUpperCase()) as CrewRow | undefined;
  return r ? toCrew(r) : null;
}

export const nameTaken = (db: DB, name: string, exceptId: string | null = null) =>
  Boolean(db.prepare('SELECT 1 FROM crews WHERE name_key = ? AND disbanded_at IS NULL AND id IS NOT ?').get(crewNameKey(name), exceptId));

/** Bandos ativos, dos maiores para os menores; `q` filtra pelo nome. */
export function listCrews(db: DB, q = '', limit = 100): Array<Crew & { members: number }> {
  const key = crewNameKey(q).replace(/[\\%_]/g, (c) => `\\${c}`);
  const rows = db
    .prepare(
      `SELECT ${CREW_COLS.split(', ')
        .map((c) => `c.${c}`)
        .join(', ')}, COUNT(m.id) AS members
       FROM crews c LEFT JOIN crew_members m ON m.crew_id = c.id AND m.left_at IS NULL
       WHERE c.disbanded_at IS NULL AND c.name_key LIKE ? ESCAPE '\\'
       GROUP BY c.id ORDER BY members DESC, c.created_at LIMIT ?`,
    )
    .all(`%${key}%`, limit) as Array<CrewRow & { members: number }>;
  return rows.map((r) => ({ ...toCrew(r), members: Number(r.members) }));
}

export interface CrewMember {
  userId: string;
  joinedAt: string;
}

/** Membros atuais, do mais antigo para o mais novo. */
export function crewMembers(db: DB, crewId: string): CrewMember[] {
  return (
    db.prepare('SELECT user_id, joined_at FROM crew_members WHERE crew_id = ? AND left_at IS NULL ORDER BY joined_at, id').all(crewId) as Array<{
      user_id: string;
      joined_at: string;
    }>
  ).map((r) => ({ userId: r.user_id, joinedAt: r.joined_at }));
}

export const countMembers = (db: DB, crewId: string) =>
  Number((db.prepare('SELECT COUNT(*) AS n FROM crew_members WHERE crew_id = ? AND left_at IS NULL').get(crewId) as { n: number }).n);

/** O bando em que a conta está agora (null = nenhum). */
export function crewOf(db: DB, userId: string): Crew | null {
  const r = db
    .prepare(
      `SELECT ${CREW_COLS.split(', ')
        .map((c) => `c.${c}`)
        .join(', ')}
       FROM crew_members m JOIN crews c ON c.id = m.crew_id WHERE m.user_id = ? AND m.left_at IS NULL AND c.disbanded_at IS NULL`,
    )
    .get(userId) as CrewRow | undefined;
  return r ? toCrew(r) : null;
}

export interface CrewStint {
  crewId: string;
  userId: string;
  /** Início e fim da passagem em ms (`to` null = ainda no bando). */
  from: number;
  to: number | null;
}

/**
 * Todas as passagens por bandos ainda ativos (a liga atribui os pontos de cada jogador ao bando da época).
 * Com `includeDisbanded`, entram também as dos bandos já desfeitos (para saber quem era do mesmo bando na época).
 */
export function crewStints(db: DB, opts: { includeDisbanded?: boolean } = {}): CrewStint[] {
  return (
    db
      .prepare(
        `SELECT m.crew_id, m.user_id, m.joined_at, m.left_at FROM crew_members m JOIN crews c ON c.id = m.crew_id
         ${opts.includeDisbanded ? '' : 'WHERE c.disbanded_at IS NULL'} ORDER BY m.joined_at, m.id`,
      )
      .all() as Array<{ crew_id: string; user_id: string; joined_at: string; left_at: string | null }>
  ).map((r) => ({ crewId: r.crew_id, userId: r.user_id, from: timeMs(r.joined_at), to: r.left_at ? timeMs(r.left_at) : null }));
}

// ------------------------------------------------------------------ gravação

export interface CrewInput {
  name: string;
  description: string | null;
  emblem: string;
  color: string;
  open: boolean;
}

function newCode(db: DB): string {
  for (;;) {
    const code = Array.from({ length: CREW_CODE_LENGTH }, () => CREW_CODE_ALPHABET[randomInt(CREW_CODE_ALPHABET.length)]).join('');
    if (!db.prepare('SELECT 1 FROM crews WHERE code = ?').get(code)) return code;
  }
}

/** Cria o bando com a conta como capitã e primeiro membro. */
export function createCrew(db: DB, captainId: string, input: CrewInput, at: number): Crew {
  const id = `c-${randomBytes(5).toString('hex')}`;
  transaction(db, () => {
    db.prepare(
      'INSERT INTO crews (id, name, name_key, description, emblem, color, open, code, captain_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(id, input.name, crewNameKey(input.name), input.description, input.emblem, input.color, input.open ? 1 : 0, newCode(db), captainId, sqlTime(at));
    db.prepare('INSERT INTO crew_members (crew_id, user_id, joined_at) VALUES (?, ?, ?)').run(id, captainId, sqlTime(at));
  });
  changed();
  return getCrew(db, id)!;
}

export function updateCrew(db: DB, id: string, input: CrewInput) {
  db.prepare('UPDATE crews SET name = ?, name_key = ?, description = ?, emblem = ?, color = ?, open = ? WHERE id = ?').run(
    input.name,
    crewNameKey(input.name),
    input.description,
    input.emblem,
    input.color,
    input.open ? 1 : 0,
    id,
  );
  changed();
}

/** Troca o código de convite (o link antigo deixa de valer). */
export function renewCrewCode(db: DB, id: string): string {
  const code = newCode(db);
  db.prepare('UPDATE crews SET code = ? WHERE id = ?').run(code, id);
  return code;
}

/** Grava a logo enviada (`logo` = null volta para o emblema). */
export function setCrewLogo(db: DB, id: string, logo: { data: Uint8Array; type: PictureType } | null) {
  const last = (db.prepare('SELECT logo_at AS v FROM crews WHERE id = ?').get(id) as { v: number | null } | undefined)?.v ?? 0;
  if (logo) {
    // A versão sempre cresce, mesmo com duas trocas no mesmo milissegundo.
    db.prepare('UPDATE crews SET logo = ?, logo_type = ?, logo_at = ? WHERE id = ?').run(logo.data, logo.type, Math.max(Date.now(), last + 1), id);
  } else db.prepare('UPDATE crews SET logo = NULL, logo_type = NULL, logo_at = NULL WHERE id = ?').run(id);
  changed();
}

export function getCrewLogo(db: DB, id: string): { data: Uint8Array; type: string } | null {
  const r = db.prepare('SELECT logo AS data, logo_type AS type FROM crews WHERE id = ? AND logo IS NOT NULL AND disbanded_at IS NULL').get(id) as
    | { data: Uint8Array; type: string }
    | undefined;
  return r ?? null;
}

/** Põe a conta no bando (quem chama já conferiu que ela está sem bando e que há lugar). */
export function joinCrew(db: DB, crewId: string, userId: string, at: number) {
  db.prepare('INSERT INTO crew_members (crew_id, user_id, joined_at) VALUES (?, ?, ?)').run(crewId, userId, sqlTime(at));
  changed();
}

export function setCaptain(db: DB, crewId: string, userId: string) {
  db.prepare('UPDATE crews SET captain_id = ? WHERE id = ?').run(userId, crewId);
  changed();
}

/**
 * Tira a conta do bando (saída ou remoção). Se era a capitã, o membro mais antigo assume; se era a última, o
 * bando é desfeito. Devolve o que aconteceu com o bando.
 */
export function leaveCrew(db: DB, crew: Crew, userId: string, at: number): { disbanded: boolean; captainId: string | null } {
  const out = transaction(db, () => {
    db.prepare('UPDATE crew_members SET left_at = ? WHERE crew_id = ? AND user_id = ? AND left_at IS NULL').run(sqlTime(at), crew.id, userId);
    const left = crewMembers(db, crew.id);
    if (!left.length) {
      db.prepare('UPDATE crews SET disbanded_at = ? WHERE id = ?').run(sqlTime(at), crew.id);
      return { disbanded: true, captainId: null };
    }
    if (crew.captainId !== userId) return { disbanded: false, captainId: crew.captainId };
    db.prepare('UPDATE crews SET captain_id = ? WHERE id = ?').run(left[0].userId, crew.id);
    return { disbanded: false, captainId: left[0].userId };
  });
  changed();
  return out;
}

/** Desfaz o bando: todos saem e o nome fica livre. As passagens continuam guardadas. */
export function disbandCrew(db: DB, id: string, at: number) {
  transaction(db, () => {
    db.prepare('UPDATE crew_members SET left_at = ? WHERE crew_id = ? AND left_at IS NULL').run(sqlTime(at), id);
    db.prepare('UPDATE crews SET disbanded_at = ? WHERE id = ?').run(sqlTime(at), id);
  });
  changed();
}

/** Dá (ou tira) o selo de bando verificado de loja ou clube; `storeId`: a loja parceira dele (opcional). */
export function setCrewVerified(db: DB, id: string, verified: boolean, storeId: string | null) {
  db.prepare('UPDATE crews SET verified = ?, store_id = ? WHERE id = ?').run(verified ? 1 : 0, verified ? storeId : null, id);
  changed();
}
