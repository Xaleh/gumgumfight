// Layout da mesa no desktop: os três modelos da mesa em pé cabem na tela (nenhuma zona sai dela nem da
// própria metade), o modelo se troca pelo menu da partida e os gestos de quem joga continuam valendo nela.

import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { startBotMatch } from './support/app';
import { label } from './support/i18n';

const MODELS = [
  { style: 'upright', mat: '.up-mat.hand-bottom:not(.leader-front)' },
  { style: 'leader', mat: '.up-mat.hand-bottom.leader-front' },
  { style: 'side', mat: '.up-mat.hand-corner' },
] as const;

const useStyle = (page: Page, boardStyle: string) =>
  page.addInitScript((s) => {
    localStorage.setItem('gumgum.settings', JSON.stringify({ boardStyle: s, animations: 'off' }));
    // Os padrões de dez/2026 já aplicados: senão o primeiro carregamento volta a mesa para a clássica.
    localStorage.setItem('gumgum.playerDefaults', '2026-12');
  }, boardStyle);

/** O que saiu do lugar: zonas fora da tela, zonas fora da própria metade e metades uma por cima da outra. */
function leaks(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const box = (el: Element) => el.getBoundingClientRect();
    const name = (el: Element) => el.className.toString().trim().split(/\s+/).slice(0, 3).join('.');
    const inside = (r: DOMRect, o: { left: number; top: number; right: number; bottom: number }) =>
      r.left >= o.left - 2 && r.top >= o.top - 2 && r.right <= o.right + 2 && r.bottom <= o.bottom + 2;
    const screen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (const el of document.querySelectorAll('.up-half, .up-center, .up-mat .banner, .up-side, .up-mat .corner, .side-panel')) {
      if (!inside(box(el), screen)) out.push(`fora da tela: ${name(el)}`);
    }
    const halves = Array.from(document.querySelectorAll('.up-half'));
    for (const half of halves) {
      const zones = '.up-life, .up-field, .up-stats, .up-base, .up-deck, .up-don, .up-trash, .leader-zone, .stage-zone, .pile, .don-deck, .slot';
      for (const el of half.querySelectorAll(zones)) {
        if (!inside(box(el), box(half))) out.push(`fora da metade: ${name(el)}`);
      }
    }
    if (halves.length === 2 && box(halves[0]).bottom > box(halves[1]).top) out.push('as metades se sobrepõem');
    return out;
  });
}

async function point(target: Locator) {
  await target.hover({ trial: true });
  const box = (await target.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.describe('layout da mesa (desktop)', () => {
  for (const { style, mat } of MODELS) {
    test(`a mesa em pé "${style}" cabe na tela, sem zona fora do lugar`, async ({ page }) => {
      await useStyle(page, style);
      await startBotMatch(page);
      await expect(page.locator(mat)).toBeVisible();
      await expect(page.locator('.up-half')).toHaveCount(2);
      expect(await leaks(page)).toEqual([]);
      // A mão de quem joga está na tela (embaixo da mesa, só a parte de cima das cartas; no canto, inteiras).
      const hand = (await page.locator('.hand.bottom .hand-card').first().boundingBox())!;
      const view = page.viewportSize()!;
      expect(hand.y).toBeLessThan(view.height - 40);
      if (style === 'side') expect(hand.y + hand.height).toBeLessThanOrEqual(view.height + 2);
      // Numa janela menor a conta se refaz e a mesa continua cabendo.
      await page.setViewportSize({ width: 1024, height: 640 });
      await expect.poll(() => leaks(page)).toEqual([]);
    });
  }

  test('o menu da partida troca o modelo, e arrastar um DON!! até o Líder continua anexando', async ({ page }) => {
    await startBotMatch(page);
    // Sem nada salvo, a mesa padrão.
    await expect(page.locator('.mat')).toBeVisible();
    await expect(page.locator('.up-mat')).toHaveCount(0);
    await page.getByRole('button', { name: label('game.menuLabel'), exact: true }).click();
    await page.getByRole('button', { name: label('game.layoutBtn'), exact: true }).click();
    const sheet = page.getByRole('dialog', { name: label('layout.title') });
    // Quatro modelos, o padrão marcado.
    await expect(sheet.getByRole('radio')).toHaveCount(4);
    await expect(sheet.getByRole('radio', { name: new RegExp(`^${label('layout.model.classic')}`) })).toBeChecked();
    await sheet.getByRole('radio', { name: new RegExp(`^${label('layout.model.upright')}`) }).click();
    await sheet.getByRole('button', { name: label('common.save'), exact: true }).click();
    await sheet.getByRole('button', { name: label('common.close'), exact: true }).click();
    await expect(page.locator('.up-mat.hand-bottom')).toBeVisible();
    expect(await leaks(page)).toEqual([]);

    const leader = page.locator('.up-half.bottom .leader-zone .card');
    const don = page.locator('.don-row.bottom .don-card[data-don]');
    await expect(don).toHaveCount(1);
    const from = await point(don.first());
    const to = await point(leader);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
    await page.mouse.up();
    await expect(page.locator('.up-half.bottom .leader-zone .attached-don')).toBeVisible();
    await expect(don).toHaveCount(0);
  });
});
