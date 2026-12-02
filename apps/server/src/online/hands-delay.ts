// Atraso das mãos: quem tem o perfil para ver as mãos dos dois jogadores (streamer, organizador,
// admin) escolhe com quanto atraso a mesa chega para ele (tela "Assistir"), porque a partida
// costuma estar numa live com a tela compartilhada. O mínimo é da sala (`Room.minHandsDelay`):
// MIN_HANDS_DELAY_MS, ou nenhum no torneio em que o organizador liberou as mãos ao vivo.

import type { DB } from '../db';
import { HANDS_DELAY_MS, MAX_DELAY_MS, type Room } from './room';

/** Atraso de quem nunca escolheu (s). */
export const DEFAULT_HANDS_DELAY_S = HANDS_DELAY_MS / 1000;

/** Atraso escolhido pela conta, em segundos (0 a MAX_DELAY_MS). */
export function getHandsDelayS(db: DB, userId: string): number {
  const r = db.prepare('SELECT hands_delay_s FROM users WHERE id = ?').get(userId) as { hands_delay_s: number | null } | undefined;
  return r?.hands_delay_s ?? DEFAULT_HANDS_DELAY_S;
}

/** Atraso válido a partir do corpo do pedido (null = não é um número). */
export function parseHandsDelayS(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(MAX_DELAY_MS / 1000, Math.max(0, v))) : null;
}

export function setHandsDelayS(db: DB, userId: string, delayS: number): number {
  db.prepare('UPDATE users SET hands_delay_s = ? WHERE id = ?').run(delayS, userId);
  return getHandsDelayS(db, userId);
}

/** Atraso da mesa de quem vê as mãos nesta sala (ms): o escolhido, nunca abaixo do mínimo da sala. */
export function handsDelayFor(db: DB, userId: string, room: Pick<Room, 'minHandsDelay'>): number {
  return Math.max(room.minHandsDelay, getHandsDelayS(db, userId) * 1000);
}
