// Rotina do meta (roadmap D13, fase 2; D15): na Oficina da seção "Sala do Tempo", o Dev vê o bloco "Rotina do meta", abre o
// rascunho de um guia no guia visual, responde cada ponto no capítulo dele e marca como revisado. Quem não é Dev não tem a Oficina, e o Time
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
    // "Revisar no guia" abre o rascunho com a cara do guia: o ponto do mulligan fica no capítulo Mulligan, os outros no fim.
    const draft = page.locator('.meta-draft').filter({ hasText: 'Rocks.D.Xebec' });
    await expect(draft.getByText(label('teambot.draftStatus.draft'), { exact: true })).toBeVisible();
    await draft.getByRole('button', { name: label('timeroom.review.open'), exact: true }).click();
    const review = page.locator('.tr-review');
    await expect(review.getByRole('heading', { name: 'Rocks.D.Xebec Azul (OP17)', exact: true })).toBeVisible();
    const mulligan = review.locator('.tr-chapter').filter({ has: page.getByRole('heading', { name: 'Mulligan' }) });
    await expect(mulligan.locator('.tr-review-q')).toHaveCount(1);
    await expect(mulligan.locator('.tr-review-q')).toContainText('Ponto a conferir: mulligan?');
    // A carta citada no texto vira um nome marcado: no computador, o ponteiro em cima mostra a carta; o toque (ou o
    // clique) abre a carta grande, que fecha com Esc.
    const mention = mulligan.locator('.card-mention[data-card="ST01-013"]').first();
    await expect(mention).toHaveText('Roronoa Zoro');
    if (!isMobile) {
      await mention.hover();
      await expect(page.locator('.card-hover')).toBeVisible();
    }
    await mention.click();
    await expect(page.locator('.dk-zoom')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.dk-zoom')).toHaveCount(0);
    const answers = review.getByPlaceholder(label('teambot.draftAnswer'));
    await expect(answers).toHaveCount(6);
    await review.getByRole('textbox', { name: 'Ponto a conferir: quem-comeca?' }).fill('Ir em segundo, menos contra o Law.');
    await expect(review.locator('.tr-review-bar')).toContainText(label('timeroom.review.progress', { n: 1, total: 6 }));
    await review.getByPlaceholder(label('teambot.draftNotesPlaceholder')).fill('Trocar a lista de referência.');
    await review.getByRole('button', { name: label('teambot.draftMark'), exact: true }).click();
    await expect(review.getByText(label('teambot.draftStatus.reviewed'), { exact: true })).toBeVisible();
    await review.getByRole('button', { name: label('timeroom.back'), exact: true }).first().click();
    await expect(draft.getByText(label('teambot.draftStatus.reviewed'), { exact: true })).toBeVisible();

    // Ficou gravado: ao voltar à tela, o guia continua revisado, com a resposta.
    await openWorkshop(page, isMobile);
    const again = page.locator('.meta-draft').filter({ hasText: 'Rocks.D.Xebec' });
    await expect(again.getByText(label('teambot.draftStatus.reviewed'), { exact: true })).toBeVisible();
    await again.getByRole('button', { name: label('timeroom.review.open'), exact: true }).click();
    await expect(page.locator('.tr-review').getByRole('textbox', { name: 'Ponto a conferir: quem-comeca?' })).toHaveValue('Ir em segundo, menos contra o Law.');
    await page.locator('.tr-review').getByRole('button', { name: label('timeroom.back'), exact: true }).first().click();
    // E o Dev pode voltar atrás, direto no cartão.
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
