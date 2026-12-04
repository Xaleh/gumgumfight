// Parte C da rotina do meta (docs/rotina-do-meta-sessao.md): os relatórios das partidas contra o Bot do Time que a
// rotina ainda não tratou, cada um com o traço da partida (a mão do bot, os DON!! e a Vida no começo de cada turno
// dele), para a sessão agendada propor as mudanças no perfil do deck. A lista dos já tratados mora no repositório
// (`data/rotina-do-meta/relatorios-tratados.json`) e entra pelo PR da rotina: o merge marca os relatórios como usados.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DB } from '../db';
import { DATA_DIR } from '../paths';
import { listReports, type ReportItem } from '../team/store';
import { matchTrace } from '../team/trace';

export const HANDLED_FILE = join(DATA_DIR, 'rotina-do-meta', 'relatorios-tratados.json');

/** Um relatório tratado pela rotina: o id, o dia do PR e o que saiu dele (uma linha). */
export interface HandledReport {
  id: number;
  date: string;
  result?: string;
}

/** Os relatórios tratados pela rotina, pelo id. Arquivo ausente ou ilegível: nenhum. */
export function readHandled(file = HANDLED_FILE): Map<number, HandledReport> {
  const out = new Map<number, HandledReport>();
  try {
    if (!existsSync(file)) return out;
    const raw = JSON.parse(readFileSync(file, 'utf8')) as { reports?: unknown };
    for (const r of Array.isArray(raw.reports) ? raw.reports : []) {
      const item = r as Partial<HandledReport> | null;
      if (item && Number.isInteger(item.id) && typeof item.date === 'string') {
        out.set(item.id!, { id: item.id!, date: item.date, ...(typeof item.result === 'string' ? { result: item.result } : {}) });
      }
    }
  } catch {
    // Arquivo quebrado: a rotina trata de novo, o que é melhor que esconder relatório.
  }
  return out;
}

/** O relatório tratado pela rotina conta como usado (o dia do PR), se o Dev ainda não marcou na tela. */
export function withHandled(reports: ReportItem[], handled: Map<number, HandledReport>): ReportItem[] {
  return reports.map((r) => (r.usedAt || !handled.has(r.id) ? r : { ...r, usedAt: handled.get(r.id)!.date }));
}

export interface RoutineReport {
  id: number;
  matchId: number;
  createdAt: string;
  botLevel: string | null;
  botDeck: string | null;
  leader: string | null;
  oppLeader: string | null;
  rating: number | null;
  marks: number;
  /** O relatório (markdown), sem o nome de quem jogou. */
  report: string;
  /** O traço do lado do bot (null se o replay não refaz). */
  trace: string | null;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A linha do oponente do relatório nos seis idiomas (`report.opponent`): o rótulo, o nome e o resto ("com o Líder (id)").
 * O nome é o que o relatório mostrou na mesa, que pode não ser o nome da conta.
 */
const OPPONENT_LINE = /^(- (?:Oponente|Opponent|Rival|Gegner|Adversaire|対戦相手)\s*[:：]\s*)(.+?)(\s+(?:com|with|con|mit|avec)\s+.+\(\S+\)|（.+）)\s*$/m;

/** O relatório sem o nome de quem jogou: a rotina escreve no repositório, e lá não entra nome de jogador. */
export function scrubName(report: string, name: string | null): string {
  const shown = OPPONENT_LINE.exec(report)?.[2]?.trim();
  let out = report.replace(OPPONENT_LINE, (_line, head: string, _name: string, tail: string) => `${head}o jogador${tail}`);
  for (const n of new Set([shown, name?.trim()])) if (n && n.length >= 2) out = out.replace(new RegExp(escapeRe(n), 'g'), 'o jogador');
  return out;
}

/** Os relatórios que a rotina ainda não tratou (nem o Dev marcou como usados), do mais antigo para o mais novo. */
export function routineReports(db: DB, handled: Map<number, HandledReport>, limit = 10): RoutineReport[] {
  const pending = listReports(db, { used: false, limit: 500 })
    .filter((r) => !handled.has(r.id))
    .reverse()
    .slice(0, limit);
  return pending.map((r) => {
    const seat = (db.prepare("SELECT seat FROM match_seats WHERE match_id = ? AND controller = 'bot'").get(r.matchId) as { seat: 0 | 1 } | undefined)?.seat;
    return {
      id: r.id,
      matchId: r.matchId,
      createdAt: r.createdAt,
      botLevel: r.botLevel,
      botDeck: r.botDeck,
      leader: r.leader,
      oppLeader: r.oppLeader,
      rating: r.rating,
      marks: r.marks,
      report: scrubName(r.report, r.userName),
      trace: seat === undefined ? null : matchTrace(db, r.matchId, seat),
    };
  });
}
