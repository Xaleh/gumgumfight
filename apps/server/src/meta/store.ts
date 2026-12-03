// Pacotes do meta (docs/plano-rotina-do-meta.md): o resultado da rotina semanal fica no banco (a pasta `data/` é
// trocada a cada deploy), um por dia de execução, e os mais antigos saem.

import type { DB } from '../db';
import type { MetaPack } from './pack';

/** Pacotes guardados (um por semana: cerca de três meses). */
export const KEEP_PACKS = 12;

export function migrateMetaPacks(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta_packs (
      id         TEXT PRIMARY KEY,          -- dia local da execução (AAAA-MM-DD)
      created_at TEXT NOT NULL,
      source     TEXT NOT NULL,             -- tournaments | meta
      leaders    INTEGER NOT NULL,
      body       TEXT NOT NULL              -- JSON (MetaPack)
    );
  `);
}

export interface MetaPackInfo {
  id: string;
  createdAt: string;
  source: MetaPack['source'];
  leaders: number;
}

type Row = { id: string; created_at: string; source: string; leaders: number };
const info = (r: Row): MetaPackInfo => ({ id: r.id, createdAt: r.created_at, source: r.source as MetaPack['source'], leaders: r.leaders });

/** Grava (ou troca) o pacote do dia e apaga os que passaram do limite. */
export function saveMetaPack(db: DB, pack: MetaPack) {
  db.prepare('INSERT OR REPLACE INTO meta_packs (id, created_at, source, leaders, body) VALUES (?, ?, ?, ?, ?)').run(pack.id, pack.createdAt, pack.source, pack.leaders.length, JSON.stringify(pack));
  db.prepare('DELETE FROM meta_packs WHERE id NOT IN (SELECT id FROM meta_packs ORDER BY id DESC LIMIT ?)').run(KEEP_PACKS);
}

/** Os pacotes guardados, do mais novo para o mais antigo (sem o corpo). */
export function listMetaPacks(db: DB): MetaPackInfo[] {
  return (db.prepare('SELECT id, created_at, source, leaders FROM meta_packs ORDER BY id DESC').all() as unknown as Row[]).map(info);
}

export function hasMetaPack(db: DB, id: string): boolean {
  return Boolean(db.prepare('SELECT 1 FROM meta_packs WHERE id = ?').get(id));
}

/** Um pacote pelo id (`latest`: o mais novo). null se não existe. */
export function getMetaPack(db: DB, id: string): MetaPack | null {
  const row = (id === 'latest' ? db.prepare('SELECT body FROM meta_packs ORDER BY id DESC LIMIT 1').get() : db.prepare('SELECT body FROM meta_packs WHERE id = ?').get(id)) as { body: string } | undefined;
  return row ? (JSON.parse(row.body) as MetaPack) : null;
}
