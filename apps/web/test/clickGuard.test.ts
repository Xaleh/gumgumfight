import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLICK_HOLD_MS, clickGuard } from '../src/game/clickGuard';

describe('o clique que sobra de um gesto da mesa', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sem gesto que tenha agido, o clique vale', () => {
    const guard = clickGuard();
    guard.press();
    guard.release();
    expect(guard.swallow()).toBe(false);
  });

  it('o clique que chega logo depois de soltar um arrasto é engolido, e só ele', () => {
    const guard = clickGuard();
    guard.press();
    guard.arm();
    guard.release();
    expect(guard.swallow()).toBe(true);
    expect(guard.swallow()).toBe(false);
  });

  it('o toque longo arma antes de o dedo subir, e o clique dele é engolido', () => {
    const guard = clickGuard();
    guard.press();
    vi.advanceTimersByTime(420);
    guard.arm();
    vi.advanceTimersByTime(300);
    guard.release();
    expect(guard.swallow()).toBe(true);
  });

  it('o clique do arrasto não veio: o do próximo toque vale, mesmo dentro da espera', () => {
    // A mesa foi redesenhada entre o soltar e o clique (o ataque abre a janela da pergunta): o navegador não
    // dispara o clique do arrasto, e o jogador (ou o teste) aperta "Ver a mesa" em seguida.
    const guard = clickGuard();
    guard.press();
    guard.arm();
    guard.release();
    vi.advanceTimersByTime(CLICK_HOLD_MS - 30);
    guard.press();
    expect(guard.swallow()).toBe(false);
  });

  it('o próximo toque também cancela a espera: ela não desarma o gesto seguinte', () => {
    const guard = clickGuard();
    guard.press();
    guard.arm();
    guard.release();
    vi.advanceTimersByTime(CLICK_HOLD_MS - 10);
    // O segundo arrasto começa e solta antes de a espera do primeiro vencer.
    guard.press();
    guard.arm();
    vi.advanceTimersByTime(20);
    expect(guard.swallow()).toBe(true);
  });

  it('sem outro toque (um atalho do teclado), a espera libera o clique', () => {
    const guard = clickGuard();
    guard.press();
    guard.arm();
    guard.release();
    vi.advanceTimersByTime(CLICK_HOLD_MS - 1);
    // Ainda dentro da espera, um clique sem toque novo é tido como o do gesto.
    expect(guard.swallow()).toBe(true);
    guard.arm();
    guard.release();
    vi.advanceTimersByTime(CLICK_HOLD_MS);
    expect(guard.swallow()).toBe(false);
  });

  it('soltar de novo recomeça a espera', () => {
    const guard = clickGuard();
    guard.arm();
    guard.release();
    vi.advanceTimersByTime(CLICK_HOLD_MS - 10);
    guard.arm();
    guard.release();
    vi.advanceTimersByTime(CLICK_HOLD_MS - 10);
    expect(guard.swallow()).toBe(true);
  });

  it('com a mesa fechada, nada fica armado', () => {
    const guard = clickGuard();
    guard.arm();
    guard.release();
    guard.dispose();
    expect(guard.swallow()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
