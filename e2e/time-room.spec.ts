// Seção "Sala do Tempo" (roadmap D14, fase 1): quem tem a marca Time entra pelo menu e encontra o saguão com as portas
// (treino, torneio simulado, guias e relatórios); o guia de um deck abre com a lista e os capítulos; o torneio simulado
// é aberto daqui. A Oficina é só do Dev, e quem não é do Time (nem o admin) não tem a entrada.

import { expect, test } from './support/fixtures';
import { login } from './support/accounts';
import { openHome, openTimeRoom, openTimeRoomDoor } from './support/app';
import { label } from './support/i18n';

test.describe('Sala do Tempo', () => {
  test('o Time entra na seção, lê um guia, vê o treino e abre o formulário do torneio simulado @iphone', async ({ page, isMobile }) => {
    await login(page, 'Treino do Time', undefined, { team: true });
    await openTimeRoom(page, isMobile);
    for (const door of ['train', 'events', 'guides', 'reports']) await expect(page.locator(`.tr-door[data-door="${door}"]`)).toBeVisible();
    await expect(page.locator('.tr-door[data-door="workshop"]')).toHaveCount(0);

    // Guias: os decks do meta em cartões; o do Law tem guia pronto e abre com o resumo, a lista e os capítulos.
    await openTimeRoomDoor(page, 'guides');
    const law = page.locator('.tr-guide-tile').filter({ hasText: 'Trafalgar Law' });
    await expect(law.getByText(label('timeroom.guides.ready'), { exact: true })).toBeVisible();
    await law.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Trafalgar Law Vermelho (OP14)' })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('timeroom.guide.quick'), exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('timeroom.guide.list', { n: 50 }), exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('timeroom.guide.chapters'), exact: true })).toBeVisible();
    await expect(page.locator('.tr-chapter').first()).toBeVisible();
    // A página não passa da largura da tela (tabelas e índice do guia cabem no celular).
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

    // "Treinar contra este deck" leva ao treino com o deck já escolhido como adversário.
    await page.getByRole('button', { name: label('timeroom.guide.train'), exact: true }).click();
    await expect(page.getByRole('heading', { name: label('timeroom.train.title'), exact: true })).toBeVisible();
    const opponents = page.getByRole('group', { name: label('timeroom.train.opponent'), exact: true });
    await expect(opponents.locator('.tr-opp.on')).toContainText('Trafalgar Law');
    await expect(page.getByRole('button', { name: label('timeroom.train.start'), exact: true })).toBeVisible();
    await page.locator('.tr-back').click();

    // Torneio simulado: a lista das salas mora aqui, e o formulário abre e volta para ela.
    await openTimeRoomDoor(page, 'events');
    await expect(page.getByText(label('timeroom.events.empty'), { exact: true })).toBeVisible();
    await page.getByRole('button', { name: label('timeroom.events.new'), exact: true }).click();
    await expect(page.getByRole('heading', { name: label('chamber.newTitle'), exact: true })).toBeVisible();
    await page.getByRole('button', { name: label('common.cancel'), exact: true }).click();
    await expect(page.getByRole('button', { name: label('timeroom.events.new'), exact: true })).toBeVisible();

    // Relatórios: a área abre para o Time, sem os botões do Dev.
    await page.locator('.tr-back').click();
    await openTimeRoomDoor(page, 'reports');
    await expect(page.getByRole('heading', { name: label('teambot.reports'), exact: true })).toBeVisible();
  });

  test('a Oficina é só do Dev; jogador e admin sem a marca Time não têm a entrada', async ({ page, newPlayer, isMobile }) => {
    await login(page, 'Dev da Sala', 'dev');
    await openTimeRoom(page, isMobile);
    await openTimeRoomDoor(page, 'workshop');
    await expect(page.getByRole('heading', { name: label('teambot.routine'), exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('teambot.decks'), exact: true })).toBeVisible();

    for (const [name, role] of [
      ['Jogador de Fora', undefined],
      ['Admin sem Marca', 'admin'],
    ] as const) {
      const other = await newPlayer();
      await login(other, name, role);
      await openHome(other);
      await other.locator('.account-btn').click();
      await expect(other.getByRole('button', { name: label('menu.navTeamBot'), exact: true })).toHaveCount(0);
      // Nem pelo endereço: a tela cai no menu.
      await other.goto('/?tela=time');
      await expect(other.getByRole('button', { name: label('menu.battle'), exact: true })).toBeVisible();
      await expect(other.locator('.timeroom')).toHaveCount(0);
    }
  });
});
