import { describe, expect, it } from 'vitest';
import { type Box, clampOffset, fromShare, isHome, MARGIN, parseSpots, SNAP, toShare } from '../src/game/movable';

/** A área da mesa: 400 × 600, com o canto em (100, 50). */
const area: Box = { left: 100, top: 50, right: 500, bottom: 650 };
/** O balão no lugar de origem: 200 × 60, no meio da área. */
const home: Box = { left: 200, top: 320, right: 400, bottom: 380 };

describe('balão arrastável: o limite da área', () => {
  it('dentro da área o pedido vale como veio', () => {
    expect(clampOffset({ x: 40, y: -120 }, home, area)).toEqual({ x: 40, y: -120 });
    expect(clampOffset({ x: 0, y: 0 }, home, area)).toEqual({ x: 0, y: 0 });
  });

  it('para fora, o balão encosta na borda (com a folga) e não passa', () => {
    expect(clampOffset({ x: -999, y: -999 }, home, area)).toEqual({ x: area.left + MARGIN - home.left, y: area.top + MARGIN - home.top });
    expect(clampOffset({ x: 999, y: 999 }, home, area)).toEqual({ x: area.right - MARGIN - home.right, y: area.bottom - MARGIN - home.bottom });
  });

  it('cada eixo é limitado por si', () => {
    expect(clampOffset({ x: 30, y: 999 }, home, area)).toEqual({ x: 30, y: area.bottom - MARGIN - home.bottom });
  });

  it('um balão mais largo que a área não anda nesse eixo', () => {
    const wide: Box = { left: 90, top: 320, right: 510, bottom: 380 };
    expect(clampOffset({ x: 80, y: 100 }, wide, area)).toEqual({ x: 0, y: 100 });
    expect(clampOffset({ x: -80, y: 100 }, wide, area)).toEqual({ x: 0, y: 100 });
  });

  it('o lugar de origem sempre vale, mesmo encostado na borda', () => {
    // Colado na borda esquerda, sem a folga: dá para ir para a direita, e voltar até o lugar, mas não além dele.
    const edge: Box = { left: 101, top: 320, right: 301, bottom: 380 };
    expect(clampOffset({ x: 0, y: 0 }, edge, area)).toEqual({ x: 0, y: 0 });
    expect(clampOffset({ x: -50, y: 0 }, edge, area)).toEqual({ x: 0, y: 0 });
    expect(clampOffset({ x: 50, y: 0 }, edge, area)).toEqual({ x: 50, y: 0 });
  });
});

describe('balão arrastável: a posição guardada', () => {
  it('vai como fração da área e volta em px', () => {
    const share = toShare({ x: 100, y: -150 }, area);
    expect(share).toEqual({ x: 0.25, y: -0.25 });
    expect(fromShare(share, area)).toEqual({ x: 100, y: -150 });
  });

  it('numa tela menor a mesma fração dá um deslocamento menor', () => {
    const small: Box = { left: 0, top: 0, right: 200, bottom: 300 };
    expect(fromShare({ x: 0.25, y: -0.25 }, small)).toEqual({ x: 50, y: -75 });
  });

  it('uma área sem tamanho não divide por zero', () => {
    expect(toShare({ x: 10, y: 10 }, { left: 5, top: 5, right: 5, bottom: 5 })).toEqual({ x: 0, y: 0 });
  });

  it('perto do lugar de origem conta como no lugar', () => {
    expect(isHome({ x: 0, y: 0 })).toBe(true);
    expect(isHome({ x: SNAP - 4, y: 3 })).toBe(true);
    expect(isHome({ x: SNAP, y: 0 })).toBe(false);
    expect(isHome({ x: 0, y: -40 })).toBe(false);
  });

  it('lê só o que é válido do que estava guardado', () => {
    expect(parseSpots(null)).toEqual({});
    expect(parseSpots('x')).toEqual({});
    expect(parseSpots('null')).toEqual({});
    expect(parseSpots('{"band":{"x":0.2,"y":-0.3},"pill":{"x":"0.1","y":0}}')).toEqual({ band: { x: 0.2, y: -0.3 } });
    // Fração fora de uma tela inteira, ou que não é número: descartada.
    expect(parseSpots('{"band":{"x":4,"y":0},"pill":{"x":null,"y":0},"outro":{"x":0,"y":0}}')).toEqual({});
  });
});
