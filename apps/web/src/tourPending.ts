// Inscrição pendente num torneio: o jogador quis se inscrever, mas ainda não tinha um deck que vale no
// formato. Em vez de barrar, o app leva ele para montar o deck e guarda aqui o torneio (neste navegador),
// para o construtor mostrar para que é o deck, a página do torneio já voltar com ele escolhido e o menu
// lembrar a inscrição que ficou pela metade. Sem React, para poder testar.

import type { SpoilerRule } from '@gumgum/engine';
import type { PlayFormat } from './api';

export interface PendingTour {
  id: string;
  name: string;
  format: PlayFormat;
  /** Regra de spoilers do torneio (`spoilerRule`) e a coleção aceita, para conferir o deck salvo. */
  spoilers: SpoilerRule;
  spoilerSet: string | null;
  /** Início marcado: depois dele a pendência já não serve (o torneio começou). */
  startsAt: string | null;
  /** Deck salvo no construtor que vale no torneio: a página do torneio volta com ele escolhido. */
  deckId?: string;
  /** Quando a pendência foi criada (ms). */
  at: number;
}

const KEY = 'gumgum.tourPending';
/** Sem início marcado, a pendência some sozinha depois de uma semana. */
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function valid(p: unknown): p is PendingTour {
  if (!p || typeof p !== 'object') return false;
  const o = p as Record<string, unknown>;
  return typeof o.id === 'string' && typeof o.name === 'string' && typeof o.format === 'string' && typeof o.at === 'number';
}

/** A pendência guardada, se ainda serve (o torneio não começou e não é velha demais). */
export function pendingTour(now = Date.now()): PendingTour | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as unknown;
    if (!valid(p)) return null;
    const starts = p.startsAt ? Date.parse(p.startsAt) : NaN;
    if (!Number.isNaN(starts) ? starts <= now : now - p.at > MAX_AGE) {
      clearPendingTour();
      return null;
    }
    return { ...p, spoilers: p.spoilers ?? 'all', spoilerSet: p.spoilerSet ?? null, startsAt: p.startsAt ?? null };
  } catch {
    return null;
  }
}

export function setPendingTour(p: PendingTour) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* sem armazenamento: o fluxo segue, só não fica lembrado */
  }
}

/** Guarda o deck salvo no construtor na pendência do torneio `id` (se ainda for ela). */
export function setPendingDeck(id: string, deckId: string) {
  const p = pendingTour();
  if (p && p.id === id) setPendingTour({ ...p, deckId });
}

/** Esquece a pendência (de um torneio só, quando `id` é dado). */
export function clearPendingTour(id?: string) {
  try {
    if (id !== undefined) {
      const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { id?: unknown } | null;
      if (!p || p.id !== id) return;
    }
    localStorage.removeItem(KEY);
  } catch {
    /* sem armazenamento */
  }
}
