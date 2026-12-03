// Revisão dos guias (docs/plano-rotina-do-meta.md, fase 2). O rascunho de um guia chega pelo repositório, em
// `data/decks/meta/drafts/`: `<id>.md` (o texto) e `<id>.json` (o Líder, a rodada do rascunho e os pontos a conferir).
// Enquanto está ali, só o Dev lê. O Dev responde os pontos e marca como revisado; as respostas ficam no banco
// (`guide_reviews`), e a sessão agendada as lê para escrever a lista, o perfil e publicar o guia (`<id>.md` na pasta
// dos decks do meta, sem os arquivos do rascunho).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DB } from '../db';
import { DATA_DIR } from '../paths';

export const MAX_QUESTIONS = 40;
export const MAX_ANSWER = 4000;
export const MAX_NOTES = 8000;

const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const QUESTION_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;

export interface GuideQuestion {
  id: string;
  text: string;
}

/** O arquivo `<id>.json` do rascunho. */
export interface GuideDraftFile {
  leader: string;
  name: string;
  /** A rodada do rascunho (o dia em que foi escrito): as respostas valem só para a rodada em que foram dadas. */
  round: string;
  /** O pacote do meta de onde o rascunho saiu, se saiu de um. */
  pack: string | null;
  questions: GuideQuestion[];
}

export type GuideStatus = 'draft' | 'reviewed';

export interface GuideReview extends GuideDraftFile {
  id: string;
  /** `draft`: espera a revisão do Dev. `reviewed`: o Dev marcou; espera a sessão publicar. */
  status: GuideStatus;
  answers: Record<string, string>;
  notes: string | null;
  reviewedAt: string | null;
  updatedAt: string | null;
  /** O texto do rascunho (markdown). */
  guide: string;
}

export function migrateGuideReviews(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS guide_reviews (
      deck_id     TEXT PRIMARY KEY,         -- o id do rascunho (o do deck do meta)
      round       TEXT NOT NULL,            -- a rodada do rascunho a que as respostas pertencem
      answers     TEXT NOT NULL,            -- JSON { [id do ponto]: resposta }
      notes       TEXT,                     -- observações gerais do Dev
      reviewed_at TEXT,                     -- marcado como revisado (NULL = ainda não)
      reviewed_by TEXT,
      updated_at  TEXT NOT NULL
    );
  `);
}

/** Data do banco (`datetime('now')`: UTC, sem fuso) em ISO. */
const iso = (s: string | null | undefined): string | null => (s ? `${s.replace(' ', 'T')}Z` : null);

const text = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);

/** Confere o `<id>.json` de um rascunho. Devolve o arquivo conferido ou o motivo da recusa. */
export function parseDraft(raw: unknown): GuideDraftFile | string {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return 'não é um objeto';
  const r = raw as Record<string, unknown>;
  const leader = text(r.leader, 20);
  const name = text(r.name, 80);
  const round = text(r.round, 40);
  if (!leader) return 'sem `leader`';
  if (!name) return 'sem `name`';
  if (!round) return 'sem `round`';
  if (r.pack !== undefined && r.pack !== null && !text(r.pack, 40)) return '`pack` inválido';
  if (!Array.isArray(r.questions)) return '`questions` não é uma lista';
  if (r.questions.length > MAX_QUESTIONS) return `mais de ${MAX_QUESTIONS} pontos`;
  const questions: GuideQuestion[] = [];
  for (const q of r.questions as unknown[]) {
    const o = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
    const id = typeof o.id === 'string' && QUESTION_ID.test(o.id) ? o.id : null;
    const body = text(o.text, 2000);
    if (!id || !body) return 'ponto sem `id` ou `text` válidos';
    if (questions.some((x) => x.id === id)) return `ponto repetido: ${id}`;
    questions.push({ id, text: body });
  }
  return { leader, name, round, pack: text(r.pack, 40), questions };
}

type Row = { deck_id: string; round: string; answers: string; notes: string | null; reviewed_at: string | null; updated_at: string };

export interface ReviewPatch {
  answers?: Record<string, string>;
  notes?: string | null;
  reviewed?: boolean;
}

/** Os rascunhos da pasta, com o que o Dev já respondeu. */
export class GuideDrafts {
  constructor(
    private db: DB,
    private dir = join(DATA_DIR, 'decks', 'meta', 'drafts'),
  ) {}

  private row(id: string): Row | null {
    return (this.db.prepare('SELECT deck_id, round, answers, notes, reviewed_at, updated_at FROM guide_reviews WHERE deck_id = ?').get(id) as Row | undefined) ?? null;
  }

  private read(id: string): (GuideDraftFile & { guide: string }) | null {
    if (!SAFE_ID.test(id)) return null;
    const meta = join(this.dir, `${id}.json`);
    const guide = join(this.dir, `${id}.md`);
    if (!existsSync(meta) || !existsSync(guide)) return null;
    try {
      const file = parseDraft(JSON.parse(readFileSync(meta, 'utf8')));
      return typeof file === 'string' ? null : { ...file, guide: readFileSync(guide, 'utf8') };
    } catch {
      return null;
    }
  }

  get(id: string): GuideReview | null {
    const file = this.read(id);
    if (!file) return null;
    // Respostas de outra rodada (um rascunho anterior do mesmo deck) não valem para este.
    const row = this.row(id);
    const mine = row && row.round === file.round ? row : null;
    let answers: Record<string, string> = {};
    try {
      const parsed = mine ? (JSON.parse(mine.answers) as Record<string, unknown>) : {};
      answers = Object.fromEntries(file.questions.flatMap((q) => (typeof parsed[q.id] === 'string' ? [[q.id, parsed[q.id] as string]] : [])));
    } catch {
      answers = {};
    }
    return { id, ...file, status: mine?.reviewed_at ? 'reviewed' : 'draft', answers, notes: mine?.notes ?? null, reviewedAt: iso(mine?.reviewed_at), updatedAt: iso(mine?.updated_at) };
  }

  /** Todos os rascunhos válidos, por id. Um arquivo inválido (ou sem o par) fica de fora. */
  list(): GuideReview[] {
    if (!existsSync(this.dir)) return [];
    return readdirSync(this.dir)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .flatMap((f) => {
        const r = this.get(f.replace(/\.json$/, ''));
        return r ? [r] : [];
      });
  }

  /**
   * Grava as respostas, as observações e/ou a marca de revisado. Devolve a revisão atualizada, `null` se o rascunho
   * não existe, ou o motivo da recusa (texto).
   */
  save(id: string, patch: ReviewPatch, by: string | null): GuideReview | null | string {
    const cur = this.get(id);
    if (!cur) return null;
    const answers = { ...cur.answers };
    if (patch.answers !== undefined) {
      for (const [k, v] of Object.entries(patch.answers)) {
        if (!cur.questions.some((q) => q.id === k)) return `ponto desconhecido: ${k}`;
        if (typeof v !== 'string' || v.length > MAX_ANSWER) return `resposta inválida: ${k}`;
        if (v.trim()) answers[k] = v.trim();
        else delete answers[k];
      }
    }
    let notes = cur.notes;
    if (patch.notes !== undefined) {
      if (patch.notes !== null && (typeof patch.notes !== 'string' || patch.notes.length > MAX_NOTES)) return 'observações inválidas';
      notes = patch.notes?.trim() ? patch.notes.trim() : null;
    }
    const reviewed = patch.reviewed === undefined ? cur.status === 'reviewed' : patch.reviewed;
    const keep = reviewed && cur.status === 'reviewed';
    this.db
      .prepare(
        `INSERT INTO guide_reviews (deck_id, round, answers, notes, reviewed_at, reviewed_by, updated_at)
         VALUES (?, ?, ?, ?, CASE WHEN ? THEN datetime('now') ELSE NULL END, ?, datetime('now'))
         ON CONFLICT(deck_id) DO UPDATE SET round = excluded.round, answers = excluded.answers, notes = excluded.notes,
           reviewed_at = CASE WHEN ? THEN guide_reviews.reviewed_at ELSE excluded.reviewed_at END,
           reviewed_by = CASE WHEN ? THEN guide_reviews.reviewed_by ELSE excluded.reviewed_by END,
           updated_at = excluded.updated_at`,
      )
      .run(id, cur.round, JSON.stringify(answers), notes, reviewed ? 1 : 0, reviewed ? by : null, keep ? 1 : 0, keep ? 1 : 0);
    return this.get(id);
  }
}
