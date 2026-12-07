import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearPendingTour, type PendingTour, pendingTour, setPendingDeck, setPendingTour } from '../src/tourPending';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  };
}

const NOW = Date.parse('2026-11-30T12:00:00Z');
const tour = (over: Partial<PendingTour> = {}): PendingTour => ({
  id: 't1',
  name: 'Copa do East Blue',
  format: 'standard',
  spoilers: 'none',
  spoilerSet: null,
  startsAt: '2026-12-05T20:00:00Z',
  at: NOW,
  ...over,
});

describe('inscrição pendente em torneio', () => {
  // O relógio fica em NOW: `setPendingDeck` lê a pendência com a hora de verdade, e depois de 05/12/2026 (o início
  // do torneio de teste) ela já teria vencido.
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.stubGlobal('localStorage', memoryStorage());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('guarda o torneio e, depois, o deck montado para ele', () => {
    setPendingTour(tour());
    expect(pendingTour(NOW)?.id).toBe('t1');
    setPendingDeck('t1', 'deck-9');
    expect(pendingTour(NOW)?.deckId).toBe('deck-9');
  });

  it('não troca o deck de outro torneio', () => {
    setPendingTour(tour());
    setPendingDeck('outro', 'deck-9');
    expect(pendingTour(NOW)?.deckId).toBeUndefined();
  });

  it('some quando o torneio começa', () => {
    setPendingTour(tour({ startsAt: '2026-11-30T11:00:00Z' }));
    expect(pendingTour(NOW)).toBeNull();
    expect(localStorage.getItem('gumgum.tourPending')).toBeNull();
  });

  it('sem início marcado, vale por uma semana', () => {
    setPendingTour(tour({ startsAt: null }));
    expect(pendingTour(NOW + 6 * 86_400_000)).not.toBeNull();
    expect(pendingTour(NOW + 8 * 86_400_000)).toBeNull();
  });

  it('esquecer de um torneio não apaga a pendência de outro', () => {
    setPendingTour(tour());
    clearPendingTour('outro');
    expect(pendingTour(NOW)).not.toBeNull();
    clearPendingTour('t1');
    expect(pendingTour(NOW)).toBeNull();
  });

  it('ignora lixo guardado e funciona sem armazenamento', () => {
    localStorage.setItem('gumgum.tourPending', '{"id":1}');
    expect(pendingTour(NOW)).toBeNull();
    vi.stubGlobal('localStorage', undefined);
    expect(() => setPendingTour(tour())).not.toThrow();
    expect(pendingTour(NOW)).toBeNull();
  });
});
