// Sandbox de regras: as saídas. Do editor e da mesa sai-se do Sandbox de vez ("Sair do Sandbox", para a tela de
// onde ele foi aberto); da mesa também se volta ao editor ("Editar a mesa"). Quem saiu não volta ao Sandbox pelo
// Voltar do navegador: a ida e a volta entre o editor e a mesa não deixam entradas a mais no histórico.

import type { Locator, Page } from '@playwright/test';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';

const home = (page: Page) => page.getByRole('button', { name: label('menu.battle'), exact: true });
const play = (page: Page) => page.getByRole('button', { name: label('sandbox.play'), exact: true });
const tableMenu = (page: Page) => page.getByRole('button', { name: label('game.menuLabel'), exact: true });
const search = (page: Page) => new URL(page.url()).search;

/** O menu ☰ da mesa (a saída que existe em qualquer tela; no desktop o painel lateral repete os botões). */
async function matchSheet(page: Page) {
  await tableMenu(page).click();
  return page.locator('.sheet').filter({ has: page.getByRole('heading', { name: label('game.matchSheet'), exact: true }) });
}

/** O meio de uma carta da mesa, depois de ela parar de se mexer e de nada estar por cima. */
async function middle(card: Locator) {
  await card.hover({ trial: true });
  const box = (await card.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Líder do lado A com 2 DON!! contra um lado B sem Vida: um ataque acaba a partida. */
const lethal = { turn: 3, active: 0, sides: [{ leader: { id: 'ST01-001', don: 2 }, donActive: 3 }, { leader: { id: 'ST02-001' }, life: 0 }] };
const link = (spec: unknown) => `/?sandbox=${Buffer.from(JSON.stringify(spec)).toString('base64url')}`;

test.describe('sair do Sandbox', () => {
  test('da mesa volta ao editor ou sai de vez, e o Voltar do navegador não devolve ao Sandbox', async ({ page }) => {
    await openHome(page);
    await page.locator('.account-btn').click();
    await page.getByRole('button', { name: label('sandbox.nav'), exact: true }).click();
    await expect(play(page)).toBeVisible();
    expect(search(page)).toBe('?tela=sandbox');

    // Editor → mesa → "Recomeçar a situação" → "Editar a mesa": o editor de novo, na mesma entrada do histórico.
    await play(page).click();
    await (await matchSheet(page)).getByRole('button', { name: label('sandbox.restart'), exact: true }).click();
    const sheet = await matchSheet(page);
    await expect(sheet.getByRole('button', { name: label('sandbox.exitArrow'), exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: label('sandbox.backToEditor'), exact: true }).click();
    await expect(play(page)).toBeVisible();
    expect(search(page)).toBe('?tela=sandbox');

    // "Sair do Sandbox" no editor é o Voltar do histórico: a home, e o Avançar abre o editor uma vez só.
    await page.getByRole('banner').getByRole('button', { name: label('sandbox.exitArrow'), exact: true }).click();
    await expect(home(page)).toBeVisible();
    expect(search(page)).toBe('');
    await page.goForward();
    await expect(play(page)).toBeVisible();

    // Da mesa, "Sair do Sandbox" pula o editor: a home, e o Voltar do navegador não abre o Sandbox de novo.
    await play(page).click();
    await (await matchSheet(page)).getByRole('button', { name: label('sandbox.exitArrow'), exact: true }).click();
    await expect(home(page)).toBeVisible();
    expect(search(page)).toBe('');
    expect(await page.evaluate(() => (history.state as { gg: number }).gg)).toBe(0);
  });

  test('aberto pelo Aprender, sai para o Aprender', async ({ page }) => {
    await openHome(page);
    await page.getByRole('navigation', { name: label('menu.footerNav') }).getByRole('button', { name: label('menu.navLearn'), exact: true }).click();
    await page.getByRole('button', { name: label('sandbox.learnLink'), exact: true }).click();
    await play(page).click();
    await (await matchSheet(page)).getByRole('button', { name: label('sandbox.exitArrow'), exact: true }).click();
    await expect(page.getByRole('heading', { name: label('tutorial.title'), exact: true })).toBeVisible();
    expect(search(page)).toBe('?tela=aprender');
    // O Voltar do navegador segue para a home (o editor e a mesa ficaram para a frente).
    await page.goBack();
    await expect(home(page)).toBeVisible();
  });

  test('o fim da situação oferece recomeçar, editar a mesa e sair do Sandbox', async ({ page }) => {
    await page.goto(link(lethal));
    await play(page).click();
    const from = await middle(page.locator('.side.bottom .leader-zone .card'));
    const to = await middle(page.locator('.side.top .leader-zone .card'));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
    await page.mouse.up();
    // O lado B responde (sem Counter na mão) e o ataque acaba a partida. O botão pulsa e a mesa vira para quem
    // responde: o clique não espera ele parar, e repete até o resumo do fim aparecer.
    const result = page.locator('.result-actions');
    await expect(async () => {
      if ((await result.count()) > 0) return;
      await page.locator('[data-hotkey~="confirm"]:not(:disabled)').first().click({ timeout: 2000, force: true });
      throw new Error('ainda sem o resumo do fim');
    }).toPass({ timeout: 30_000, intervals: [400] });
    await expect(result.getByRole('button', { name: label('sandbox.restart'), exact: true })).toBeVisible();
    await expect(result.getByRole('button', { name: label('sandbox.backToEditor'), exact: true })).toBeVisible();
    await result.getByRole('button', { name: label('sandbox.exit'), exact: true }).click();
    await expect(home(page)).toBeVisible();
    expect(search(page)).toBe('');
  });

  test('no celular, o menu ☰ da mesa tem as duas saídas @iphone', async ({ page }) => {
    await page.goto('/?tela=sandbox');
    // O título some no cabeçalho estreito: o botão diz sozinho para onde leva.
    await expect(page.getByRole('banner').getByRole('button', { name: label('sandbox.exitArrow'), exact: true })).toBeVisible();
    await play(page).click();
    const sheet = await matchSheet(page);
    await expect(sheet.getByRole('button', { name: label('sandbox.backToEditor'), exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: label('sandbox.exitArrow'), exact: true }).click();
    await expect(home(page)).toBeVisible();
    expect(search(page)).toBe('');
  });
});
