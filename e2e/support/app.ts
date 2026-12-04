// Passos comuns dos fluxos: abrir o app e chegar às telas pelo caminho de um jogador.

import { expect, type Page } from '@playwright/test';
import { label } from './i18n';

/** Abre o app no menu inicial, como na primeira visita (cada teste tem um navegador limpo). */
export async function openHome(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('button', { name: label('menu.battle'), exact: true })).toBeVisible();
}

/**
 * Menu → partida contra o bot no nível fácil, com o jogador começando (sem o sorteio), até a mão
 * inicial ser mantida. Devolve com a partida no primeiro turno do jogador.
 */
export async function startBotMatch(page: Page) {
  await openHome(page);
  // O card "Contra o bot" abre a janela com as opções (oponente, cartas, quem começa, nível e estilo).
  await page.getByRole('button', { name: label('menu.battle'), exact: true }).click();
  const options = page.getByRole('dialog', { name: label('menu.vsBot') });
  await options.getByRole('button', { name: label('menu.botEasy'), exact: true }).click();
  await options.getByRole('button', { name: label('menu.you'), exact: true }).click();
  await options.getByRole('button', { name: label('menu.battle'), exact: true }).click();
  await expect(options).toBeHidden();
  // Confirmação do deck equipado.
  const confirm = page.getByRole('dialog');
  await expect(confirm.getByRole('heading', { name: label('deckConfirm.title') })).toBeVisible();
  await confirm.getByRole('button', { name: label('menu.battle'), exact: true }).click();
  // Mulligan.
  await page.getByRole('button', { name: label('game.keepHand'), exact: true }).click();
  await expect(page.getByRole('button', { name: label('game.keepHand'), exact: true })).toBeHidden();
}

/** A tela de fim de partida (vitória ou derrota) com os botões de sempre. */
export async function expectGameOver(page: Page, timeout?: number) {
  await expect(page.getByRole('button', { name: label('result.rematch'), exact: true })).toBeVisible({ timeout });
  await expect(page.getByText(new RegExp(`^(${label('result.victory')}|${label('result.defeat')})$`))).toBeVisible();
  await expect(page.getByRole('button', { name: label('result.exit'), exact: true })).toBeVisible();
}

/** Menu → seção "Sala do Tempo" (só o Time e o Dev têm a entrada): no celular, pela gaveta ☰; no desktop, pelo menu da conta. */
export async function openTimeRoom(page: Page, isMobile: boolean) {
  await openHome(page);
  if (isMobile) await page.getByRole('button', { name: label('topbar.openMenu'), exact: true }).click();
  else await page.locator('.account-btn').click();
  await page.getByRole('button', { name: label('menu.navTeamBot'), exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: label('timeroom.title'), exact: true })).toBeVisible();
}

/** Abre uma porta do saguão da "Sala do Tempo" (`train`, `events`, `express`, `guides`, `reports` ou `workshop`). */
export async function openTimeRoomDoor(page: Page, door: 'train' | 'events' | 'express' | 'guides' | 'reports' | 'workshop') {
  await page.locator(`.tr-door[data-door="${door}"]`).click();
  await expect(page.locator('.tr-panel').first()).toBeVisible();
}
