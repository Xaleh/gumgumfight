// Chat de quem assiste: dois jogadores numa partida da fila e dois espectadores (uma conta e um navegador
// sem login) conversando pela aba "Chat" do painel lateral. Os jogadores não veem a conversa.

import type { Page } from '@playwright/test';
import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';
import { joinQueue, playToFirstTurn } from './support/online';

/** Abre "Assistir partidas" e entra na única partida em andamento. */
async function watchMatch(page: Page) {
  await page.goto('/?tela=assistir');
  await page.locator('.watch-room').first().click();
  await expect(page.getByRole('button', { name: label('spectatorChat.title'), exact: true })).toBeVisible();
}

const chatTab = (page: Page) => page.getByRole('tab', { name: new RegExp(`^${label('spectatorChat.tab')}`) });
const chatInput = (page: Page) => page.getByRole('textbox', { name: label('spectatorChat.messageLabel'), exact: true });

test.describe('chat de quem assiste', () => {
  test('espectadores conversam na aba Chat do painel; os jogadores não veem', async ({ page, newPlayer }) => {
    const [playerB, nami, visitor] = [await newPlayer(), await newPlayer(), await newPlayer()];
    await openHome(page);
    await openHome(playerB);
    await joinQueue(page, 'casual');
    await joinQueue(playerB, 'casual');
    await playToFirstTurn(page, playerB);

    await login(nami, 'Nami E2E');
    await watchMatch(nami);
    await watchMatch(visitor);

    // O botão do canto abre o painel na aba do chat; quem tem conta escreve.
    await nami.getByRole('button', { name: label('spectatorChat.title'), exact: true }).click();
    await expect(chatTab(nami)).toHaveAttribute('aria-selected', 'true');
    await expect(nami.getByText(label('spectatorChat.empty'))).toBeVisible();
    await chatInput(nami).fill('Que virada!');
    await chatInput(nami).press('Enter');
    const namiLog = nami.locator('.spectator-chat .lobby-chat-msg');
    await expect(namiLog).toHaveCount(1);
    await expect(namiLog.first()).toContainText('Que virada!');
    await expect(chatInput(nami)).toHaveValue('');

    // O outro espectador, com o painel fechado, vê a conta no botão; ao abrir, a mensagem e o convite para entrar.
    const visitorButton = visitor.getByRole('button', { name: label('spectatorChat.title'), exact: true });
    await expect(visitorButton.locator('.corner-badge')).toHaveText('1');
    await visitorButton.click();
    await expect(visitor.locator('.spectator-chat .lobby-chat-msg')).toContainText('Que virada!');
    await expect(visitor.getByText(label('lobbyChat.loginHint'))).toBeVisible();
    await expect(chatInput(visitor)).toHaveCount(0);
    await expect(visitorButton.locator('.corner-badge')).toHaveCount(0);

    // Em outra aba do painel, a mensagem nova aparece contada na aba do chat.
    await visitor.getByRole('tab', { name: label('game.log'), exact: true }).click();
    // O servidor pede um intervalo entre duas mensagens da mesma conta.
    await nami.waitForTimeout(1600);
    await chatInput(nami).fill('gg');
    await chatInput(nami).press('Enter');
    await expect(namiLog).toHaveCount(2);
    await expect(chatTab(visitor).locator('.dk-count')).toHaveText('1');

    // Quem chega depois recebe a conversa até ali.
    const late = await newPlayer();
    await watchMatch(late);
    await late.getByRole('button', { name: label('spectatorChat.title'), exact: true }).click();
    await expect(late.locator('.spectator-chat .lobby-chat-msg')).toHaveCount(2);

    // Na mesa de quem joga não há o chat dos espectadores (só o chat da partida).
    for (const p of [page, playerB]) {
      await expect(p.getByRole('button', { name: label('spectatorChat.title'), exact: true })).toHaveCount(0);
      await expect(p.getByText('Que virada!')).toHaveCount(0);
    }
  });

  test('no celular o chat de quem assiste abre numa folha @iphone', async ({ page, newPlayer }, testInfo) => {
    test.skip(testInfo.project.name !== 'iphone', 'a folha é da tela estreita');
    const [playerB, nami] = [await newPlayer(), await newPlayer()];
    await openHome(page);
    await openHome(playerB);
    await joinQueue(page, 'casual');
    await joinQueue(playerB, 'casual');
    await playToFirstTurn(page, playerB);

    await login(nami, 'Nami E2E');
    await watchMatch(nami);
    await nami.getByRole('button', { name: label('spectatorChat.title'), exact: true }).click();
    const sheet = nami.locator('.sheet');
    await expect(sheet.getByRole('heading', { name: label('spectatorChat.title'), exact: true })).toBeVisible();
    await chatInput(nami).fill('boa sorte aos dois');
    await chatInput(nami).press('Enter');
    await expect(sheet.locator('.lobby-chat-msg')).toContainText('boa sorte aos dois');
  });
});
