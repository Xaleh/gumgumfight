// O lugar do balão de decisão quando o jogador o arrasta: as contas do limite e o que fica guardado no aparelho.
// A parte que mexe na tela está em ../components/table/Movable.tsx.

/** Um retângulo na tela, em px (como o `getBoundingClientRect`). */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** O quanto o balão está fora do lugar de origem. */
export interface Offset {
  x: number;
  y: number;
}

/** Os balões que se arrastam: o da faixa central (confronto e botão de decisão) e o das perguntas ("Ver a mesa"). */
export type Spot = 'band' | 'pill';

/** Folga entre o balão e a borda da área onde ele pode ficar. */
export const MARGIN = 4;
/** Solto a menos disto do lugar de origem, o balão volta para ele. */
export const SNAP = 10;

const KEY = 'gumgum.balloonSpots';

/**
 * O deslocamento mais perto do pedido com o balão ainda inteiro dentro de `bounds`. `home` é o balão no lugar de
 * origem. O lugar de origem sempre vale (deslocamento zero), mesmo que ele próprio passe da área: sem isso um
 * balão maior que a área, ou encostado na borda, sairia do lugar sem ninguém arrastar.
 */
export function clampOffset(want: Offset, home: Box, bounds: Box, margin = MARGIN): Offset {
  const axis = (value: number, low: number, high: number) => Math.min(Math.max(high, 0), Math.max(Math.min(low, 0), value));
  return {
    x: axis(want.x, bounds.left + margin - home.left, bounds.right - margin - home.right),
    y: axis(want.y, bounds.top + margin - home.top, bounds.bottom - margin - home.bottom),
  };
}

/** O deslocamento como fração da área: é o que fica guardado, para valer também com a tela de outro tamanho. */
export function toShare(offset: Offset, bounds: Box): Offset {
  const w = bounds.right - bounds.left;
  const h = bounds.bottom - bounds.top;
  return { x: w > 0 ? offset.x / w : 0, y: h > 0 ? offset.y / h : 0 };
}

/** O deslocamento em px que a fração guardada dá nesta área (ainda sem o limite: ver `clampOffset`). */
export function fromShare(share: Offset, bounds: Box): Offset {
  return { x: share.x * (bounds.right - bounds.left), y: share.y * (bounds.bottom - bounds.top) };
}

/** Perto o bastante do lugar de origem para contar como "no lugar". */
export function isHome(offset: Offset): boolean {
  return Math.hypot(offset.x, offset.y) < SNAP;
}

/** O que veio do aparelho serve como fração? (Número de verdade e dentro de uma tela.) */
function validShare(value: unknown): value is Offset {
  if (!value || typeof value !== 'object') return false;
  const { x, y } = value as Record<string, unknown>;
  return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 1 && Math.abs(y) <= 1;
}

/** Lê o que está guardado (texto do `localStorage`): só as posições válidas. */
export function parseSpots(raw: string | null): Partial<Record<Spot, Offset>> {
  if (!raw) return {};
  try {
    const saved = JSON.parse(raw) as Record<string, unknown> | null;
    const spots: Partial<Record<Spot, Offset>> = {};
    for (const spot of ['band', 'pill'] as const) {
      const value = saved?.[spot];
      if (validShare(value)) spots[spot] = { x: value.x, y: value.y };
    }
    return spots;
  } catch {
    return {};
  }
}

/** A posição guardada do balão (fração da área), ou `null` se ele está no lugar de origem. */
export function loadSpot(spot: Spot): Offset | null {
  try {
    return parseSpots(localStorage.getItem(KEY))[spot] ?? null;
  } catch {
    return null;
  }
}

/** Guarda a posição do balão; `null` apaga (de volta ao lugar de origem). */
export function saveSpot(spot: Spot, share: Offset | null) {
  try {
    const spots = parseSpots(localStorage.getItem(KEY));
    if (share) spots[spot] = share;
    else delete spots[spot];
    if (Object.keys(spots).length) localStorage.setItem(KEY, JSON.stringify(spots));
    else localStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento (modo privado, cota): a posição vale só enquanto a mesa está aberta.
  }
}
