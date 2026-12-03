// Partida contra o bot no navegador: do menu ao fim de jogo.

import { readFile } from 'node:fs/promises';
import { expect, test } from './support/fixtures';
import { expectGameOver, startBotMatch } from './support/app';
import { label } from './support/i18n';

test.describe('partida contra o bot', () => {
  test('do menu ao fim, com o bot jogando pelos dois lados (Auto) @iphone', async ({ page }) => {
    // Uma partida inteira com as esperas das animações leva cerca de 2 minutos com estes dois decks. Sem fixá-los, o
    // menu equipa os dois primeiros decks prontos da lista do servidor, cuja ordem muda de máquina para máquina, e a
    // duração vai junto: no CI, com a Bonney (ST24) equipada, a partida passou do limite de 5 minutos no iPhone.
    test.setTimeout(6 * 60_000);
    await page.addInitScript(() => localStorage.setItem('gumgum.lastDecks', JSON.stringify(['st01-luffy', 'st02-kid'])));
    await startBotMatch(page);
    await page.getByRole('button', { name: label('game.auto'), exact: true }).click();
    await expectGameOver(page, 5 * 60_000);
    // O replay baixado no fim de jogo tem a partida inteira.
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: label('result.download'), exact: true }).click(),
    ]);
    const replay = JSON.parse(await readFile((await download.path())!, 'utf8')) as { format: string; actions: unknown[] };
    expect(replay.format).toBe('gumgumfight-replay');
    expect(replay.actions.length).toBeGreaterThan(20);
    // E o jogador volta ao menu.
    await page.getByRole('button', { name: label('result.exit'), exact: true }).click();
    await expect(page.getByRole('button', { name: label('menu.battle'), exact: true })).toBeVisible();
  });

  test('desistir pelo menu da mesa encerra a partida @iphone', async ({ page }) => {
    await startBotMatch(page);
    await page.getByRole('button', { name: label('game.menuLabel'), exact: true }).click();
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: label('game.concede'), exact: true }).click();
    await expectGameOver(page);
    await expect(page.getByText(label('result.defeat'), { exact: true })).toBeVisible();
  });

  test('trocar a música da partida pelo menu da mesa toca a faixa escolhida na hora', async ({ page }) => {
    // A música só é baixada quando vai tocar: o pedido do arquivo mostra qual faixa a mesa pediu.
    const adventure = page.waitForResponse(/battle-adventure[^/]*\.mp3$/);
    await startBotMatch(page);
    expect((await adventure).ok()).toBe(true);
    await page.getByRole('button', { name: label('game.menuLabel'), exact: true }).click();
    const storm = page.waitForResponse(/battle-storm[^/]*\.mp3$/);
    const pick = page.getByRole('button', { name: label('settings.trackStorm'), exact: true });
    await pick.click();
    expect((await storm).ok()).toBe(true);
    await expect(pick).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('gumgum.settings')!).battleTrack)).toBe('storm');
  });
});
