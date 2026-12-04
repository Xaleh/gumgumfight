// Rotina do meta (roadmap D13, fase 2): na Oficina da seção "Sala do Tempo", o Dev vê o bloco "Rotina do meta", abre o
// rascunho de um guia, responde os pontos a conferir e marca como revisado. Quem não é Dev não tem a Oficina, e o Time
// não vê o rascunho: continua com o guia publicado do deck.

import { expect, test } from './support/fixtures';
import { login } from './support/accounts';
import { openTimeRoom, openTimeRoomDoor } from './support/app';
import type { Page } from '@playwright/test';
import { label } from './support/i18n';

/** Menu → "Sala do Tempo" → Oficina (só o Dev). */
async function openWorkshop(page: Page, isMobile: boolean) {
  await openTimeRoom(page, isMobile);
  await openTimeRoomDoor(page, 'workshop');
}

test.describe('Rotina do meta', () => {
  test('o Dev responde os pontos do rascunho e marca como revisado; o Time não tem a Oficina @iphone', async ({ page, newPlayer, isMobile }) => {
    await login(page, 'Dev do Meta', 'dev');
    await openWorkshop(page, isMobile);
    await expect(page.getByRole('heading', { name: label('teambot.routine'), exact: true })).toBeVisible();
    await expect(page.getByText(label('teambot.packNone'), { exact: true })).toBeVisible();

    // O rascunho do teste (e2e/serve.ts: uma versão nova do guia do Xebec) aparece para revisar, com os seis pontos.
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
    await openWorkshop(page, isMobile);
    const again = page.locator('.meta-draft').filter({ hasText: 'Rocks.D.Xebec' });
    await expect(again.getByText(label('teambot.draftStatus.reviewed'), { exact: true })).toBeVisible();
    await again.getByRole('button', { name: label('teambot.draftOpen'), exact: true }).click();
    await expect(again.getByPlaceholder(label('teambot.draftAnswer')).nth(0)).toHaveValue('Ir em segundo, menos contra o Law.');
    // E o Dev pode voltar atrás.
    await again.getByRole('button', { name: label('teambot.draftUnmark'), exact: true }).click();
    await expect(again.getByText(label('teambot.draftStatus.draft'), { exact: true })).toBeVisible();

    // Quem é do Time entra na seção, mas a Oficina (a rotina e os rascunhos) é só do Dev; o deck aparece com o guia publicado.
    const member = await newPlayer();
    await login(member, 'Membro do Time', undefined, { team: true });
    await openTimeRoom(member, isMobile);
    await expect(member.locator('.tr-door[data-door="workshop"]')).toHaveCount(0);
    await openTimeRoomDoor(member, 'guides');
    const tile = member.locator('.tr-guide-tile').filter({ hasText: 'Rocks.D.Xebec' });
    await expect(tile.getByText(label('timeroom.guides.ready'), { exact: true })).toBeVisible();
    await expect(member.getByRole('heading', { name: label('teambot.routine'), exact: true })).toHaveCount(0);
    await expect(member.locator('.meta-draft')).toHaveCount(0);
  });
});
