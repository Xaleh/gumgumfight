// O endereço acompanha a tela aberta (screenRoute.ts), e o Voltar do navegador volta de tela em vez de
// sair do site. Numa partida em jogo, o Voltar do navegador não tira o jogador da mesa.

import type { Page } from '@playwright/test';
import { login } from './support/accounts';
import { openHome, startBotMatch } from './support/app';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';
import { createTournament, inviteUrl } from './support/tournament';

const home = (page: Page) => page.getByRole('button', { name: label('menu.battle'), exact: true });
const tournamentPage = (page: Page) => page.getByRole('button', { name: label('tour.start'), exact: true });
const tournamentList = (page: Page) => page.getByRole('button', { name: label('tour.create'), exact: true });
const search = (page: Page) => new URL(page.url()).search;

test.describe('endereço e Voltar do navegador', () => {
  test('torneio: o endereço fica, recarregar mantém a tela, e o Voltar volta de tela', async ({ page }) => {
    await login(page, 'Org Navegação', 'organizer');
    await openHome(page);
    // Menu → Torneios (`?torneio`) → criar → a página do torneio (`?torneio=<id>`).
    const id = await createTournament(page, `Torneio Navegação ${Date.now()}`);
    expect(search(page)).toBe(`?torneio=${id}`);

    // Recarregar não leva para a home.
    await page.reload();
    await expect(tournamentPage(page)).toBeVisible();
    expect(search(page)).toBe(`?torneio=${id}`);

    // Voltar: a lista de torneios, depois a home; Avançar refaz o caminho.
    await page.goBack();
    await expect(tournamentList(page)).toBeVisible();
    expect(search(page)).toBe('?torneio');
    await page.goBack();
    await expect(home(page)).toBeVisible();
    expect(search(page)).toBe('');
    await page.goForward();
    await expect(tournamentList(page)).toBeVisible();
    await page.goForward();
    await expect(tournamentPage(page)).toBeVisible();
    expect(search(page)).toBe(`?torneio=${id}`);

    // Pelo link: o Voltar da própria tela leva à lista, e o Voltar do navegador, de novo ao torneio.
    await page.goto(inviteUrl(id));
    await expect(tournamentPage(page)).toBeVisible();
    await page.getByRole('banner').getByRole('button').first().click();
    await expect(tournamentList(page)).toBeVisible();
    expect(search(page)).toBe('?torneio');
    await page.goBack();
    await expect(tournamentPage(page)).toBeVisible();
    expect(search(page)).toBe(`?torneio=${id}`);
  });

  test('o Voltar da tela e o do navegador andam juntos @iphone', async ({ page }) => {
    await openHome(page);
    await page.getByRole('navigation', { name: label('menu.footerNav') }).getByRole('button', { name: label('menu.navStats'), exact: true }).click();
    await expect(home(page)).toBeHidden();
    expect(search(page)).toBe('?tela=estatisticas');
    // O Voltar da tela é o Voltar do histórico: o Avançar do navegador abre de novo a seção.
    await page.getByRole('banner').getByRole('button').first().click();
    await expect(home(page)).toBeVisible();
    expect(search(page)).toBe('');
    await page.goForward();
    await expect(home(page)).toBeHidden();
    expect(search(page)).toBe('?tela=estatisticas');
    await page.goBack();
    await expect(home(page)).toBeVisible();
  });

  test('numa partida em jogo, o Voltar do navegador não sai da mesa', async ({ page }) => {
    await startBotMatch(page);
    const menu = page.getByRole('button', { name: label('game.menuLabel'), exact: true });
    await expect(menu).toBeVisible();
    await page.goBack();
    await expect(menu).toBeVisible();
    await expect(home(page)).toBeHidden();
  });
});
