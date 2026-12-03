// Rotina do meta (roadmap D13, fase 2): na tela "Bot do Time", o Dev vê o bloco "Rotina do meta", abre o rascunho de
// um guia, responde os pontos a conferir e marca como revisado. Quem não é Dev (nem o admin) não vê o bloco, e o Time
// não vê o guia enquanto ele é rascunho.

import { expect, test } from './support/fixtures';
import { login } from './support/accounts';
import { openHome } from './support/app';
import type { Page } from '@playwright/test';
import { label } from './support/i18n';

/** Menu → "Bot do Time": no celular, pela gaveta ☰; no desktop, pelo menu da conta. */
async function openTeamBot(page: Page, isMobile: boolean) {
  await openHome(page);
  if (isMobile) await page.getByRole('button', { name: label('topbar.openMenu'), exact: true }).click();
  else await page.locator('.account-btn').click();
  await page.getByRole('button', { name: label('menu.navTeamBot'), exact: true }).first().click();
}

test.describe('Rotina do meta', () => {
  test('o Dev responde os pontos do rascunho e marca como revisado; o admin não vê o bloco @iphone', async ({ page, newPlayer, isMobile }) => {
    await login(page, 'Dev do Meta', 'dev');
    await openTeamBot(page, isMobile);
    await expect(page.getByRole('heading', { name: label('teambot.routine'), exact: true })).toBeVisible();
    await expect(page.getByText(label('teambot.packNone'), { exact: true })).toBeVisible();

    // O guia do Xebec está em data/decks/meta/drafts: aparece para revisar, com os seis pontos.
    const draft = page.locator('.meta-draft').filter({ hasText: 'Rocks.D.Xebec' });
    await expect(draft.getByText(label('teambot.draftStatus.draft'), { exact: true })).toBeVisible();
    await draft.getByRole('button', { name: label('teambot.draftOpen'), exact: true }).click();
    await expect(draft.locator('.meta-draft-guide')).toContainText('Rocks.D.Xebec Azul (OP17): guia do deck');
    const answers = draft.getByPlaceholder(label('teambot.draftAnswer'));
    await expect(answers).toHaveCount(6);
    await answers.nth(0).fill('Ir em segundo, menos contra o Law.');
    await draft.getByPlaceholder(label('teambot.draftNotesPlaceholder')).fill('Trocar a lista de referência.');
    await draft.getByRole('button', { name: label('teambot.draftMark'), exact: true }).click();
    await expect(draft.getByText(label('teambot.draftStatus.reviewed'), { exact: true })).toBeVisible();

    // Ficou gravado: ao voltar à tela, o guia continua revisado, com a resposta.
    await openTeamBot(page, isMobile);
    const again = page.locator('.meta-draft').filter({ hasText: 'Rocks.D.Xebec' });
    await expect(again.getByText(label('teambot.draftStatus.reviewed'), { exact: true })).toBeVisible();
    await again.getByRole('button', { name: label('teambot.draftOpen'), exact: true }).click();
    await expect(again.getByPlaceholder(label('teambot.draftAnswer')).nth(0)).toHaveValue('Ir em segundo, menos contra o Law.');
    // E o Dev pode voltar atrás.
    await again.getByRole('button', { name: label('teambot.draftUnmark'), exact: true }).click();
    await expect(again.getByText(label('teambot.draftStatus.draft'), { exact: true })).toBeVisible();

    // O admin entra na tela do Bot do Time, mas a rotina e os rascunhos são só do Dev; o deck aparece sem guia.
    const admin = await newPlayer();
    await login(admin, 'Admin do Time', 'admin');
    await openTeamBot(admin, isMobile);
    await expect(admin.getByRole('heading', { name: label('teambot.decks'), exact: true })).toBeVisible();
    await expect(admin.locator('.teambot-decks tbody tr').first()).toBeVisible();
    await expect(admin.getByRole('heading', { name: label('teambot.routine'), exact: true })).toHaveCount(0);
    await expect(admin.locator('.meta-draft')).toHaveCount(0);
  });
});
