// Seção "Cartas": o catálogo de todas as cartas, só para consultar (CardGallery.tsx). Abre pelo menu,
// tem endereço próprio, a busca do construtor filtra a grade e tocar numa carta abre ela ampliada.

import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';

test('Cartas: abre pelo menu, busca e amplia uma carta @iphone', async ({ page }) => {
  await openHome(page);
  await page.getByRole('navigation', { name: label('menu.footerNav') }).getByRole('button', { name: label('cards.nav'), exact: true }).click();
  expect(new URL(page.url()).search).toBe('?tela=cartas');

  // Todas as cartas, Líderes incluídos; a busca do construtor estreita a grade.
  const grid = page.locator('.cards-page .card-grid .grid-cell');
  await expect(grid.first()).toBeVisible();
  await page.getByRole('textbox', { name: label('deck.searchPlaceholder') }).fill('OP01-001');
  await expect(grid).toHaveCount(1);
  await expect(grid.first()).toContainText('OP01-001');

  // Tocar abre a carta ampliada, com o texto; Esc fecha.
  await grid.first().locator('.card').click();
  const zoom = page.getByRole('dialog');
  await expect(zoom).toBeVisible();
  await expect(zoom).toContainText('OP01-001');
  await page.keyboard.press('Escape');
  await expect(zoom).toBeHidden();

  // Recarregar fica na seção; o Voltar da tela leva à home.
  await page.reload();
  await expect(grid.first()).toBeVisible();
  await page.getByRole('banner').getByRole('button').first().click();
  await expect(page.getByRole('button', { name: label('menu.battle'), exact: true })).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
});
