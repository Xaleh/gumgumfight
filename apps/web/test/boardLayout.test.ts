import { describe, expect, it } from 'vitest';
import { BOARD_STYLES, DEFAULT_STYLE, hasSidePanel, measureUpright, parseStyle, UPRIGHT, uprightModel } from '../src/game/boardLayout';

describe('layout da mesa: os quatro modelos', () => {
  it('a mesa padrão é a clássica, e ela não é uma mesa em pé', () => {
    expect(DEFAULT_STYLE).toBe('classic');
    expect(BOARD_STYLES).toEqual(['classic', 'upright', 'leader', 'side']);
    expect(uprightModel('classic')).toBeNull();
  });

  it('os três modelos da mesa em pé: mão embaixo, Líder à frente e mão na lateral', () => {
    expect(uprightModel('upright')).toEqual({ hand: 'bottom', leaderFront: false });
    expect(uprightModel('leader')).toEqual({ hand: 'bottom', leaderFront: true });
    expect(uprightModel('side')).toEqual({ hand: 'corner', leaderFront: false });
  });

  it('com as mãos nos cantos não há painel lateral: o hover e o histórico ficam ao lado da mesa', () => {
    expect(hasSidePanel('classic')).toBe(true);
    expect(hasSidePanel('upright')).toBe(true);
    expect(hasSidePanel('leader')).toBe(true);
    expect(hasSidePanel('side')).toBe(false);
  });
});

describe('layout da mesa: leitura do que foi salvo', () => {
  it('um modelo salvo vale; sem nada salvo (ou lixo), o padrão', () => {
    for (const style of BOARD_STYLES) expect(parseStyle(style)).toBe(style);
    expect(parseStyle(undefined)).toBe('classic');
    expect(parseStyle('wide')).toBe('classic');
    expect(parseStyle(3)).toBe('classic');
  });

  it('a mesa montada bloco a bloco (`custom`) vira o modelo mais parecido', () => {
    expect(parseStyle('custom', { hand: { position: 'bottom' } })).toBe('upright');
    expect(parseStyle('custom', { hand: { position: 'corner-left' } })).toBe('side');
    expect(parseStyle('custom', { hand: { position: 'corner-right' } })).toBe('side');
    // sem os blocos salvos (ou com lixo), o que era o padrão daquela mesa: a mão no canto
    expect(parseStyle('custom')).toBe('side');
    expect(parseStyle('custom', 'x')).toBe('side');
    expect(parseStyle('custom', null)).toBe('side');
  });

  it('os blocos antigos sem o estilo `custom` não mudam nada: fica o padrão', () => {
    expect(parseStyle(undefined, { hand: { position: 'bottom' } })).toBe('classic');
  });
});

describe('layout da mesa: medidas da mesa em pé', () => {
  const bottom = measureUpright({ hand: 'bottom', leaderFront: false });
  const corner = measureUpright({ hand: 'corner', leaderFront: false });

  it('a mão embaixo da mesa gasta altura (o leque e a ponta da mão do oponente) e não tem laterais', () => {
    expect(bottom.rows).toBeCloseTo(2 * UPRIGHT.halfH + UPRIGHT.oppPeek + UPRIGHT.handShown);
    expect(bottom.cols).toBe(UPRIGHT.boardW);
    expect(bottom.side).toBe(0);
  });

  it('as mãos nos cantos gastam largura (uma lateral de cada lado) e só a altura da mesa', () => {
    expect(corner.rows).toBeCloseTo(2 * UPRIGHT.halfH);
    expect(corner.cols).toBeCloseTo(UPRIGHT.boardW + 2 * UPRIGHT.side);
    expect(corner.side).toBe(UPRIGHT.side);
    expect(corner.rows).toBeLessThan(bottom.rows);
  });

  it('trocar o Líder de fileira com os Personagens não muda o tamanho da mesa', () => {
    expect(measureUpright({ hand: 'bottom', leaderFront: true })).toEqual(bottom);
  });

  it('a altura de cada metade bate com as fileiras do CSS', () => {
    // folgas de cima e de baixo, Personagens, fileira do Líder (1,12 carta) e de DON!! (0,95), com duas folgas entre elas
    const half = 2 * 0.14 + UPRIGHT.ratio + 0.1 + 1.12 * UPRIGHT.ratio + 0.1 + 0.95;
    expect(UPRIGHT.halfH).toBeCloseTo(half, 2);
  });
});
