// Seção "Sala do Tempo" (roadmap D14, fases 1 e 2): quem tem a marca Time entra pelo menu e encontra o saguão com as
// portas (treino, torneio simulado, torneio expresso, guias e relatórios); o guia de um deck abre com a lista e os
// capítulos; o torneio simulado é aberto daqui; o torneio expresso é jogado do começo ao fim. A Oficina é só do Dev, e
// quem não é do Time (nem o admin) não tem a entrada. Na Oficina fica o placar do Bot do Time contra o Time (D18).

import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { login } from './support/accounts';
import { openHome, openTimeRoom, openTimeRoomDoor } from './support/app';
import { label } from './support/i18n';
import { addMetaDecks, META_DECKS, removeMetaDecks } from './support/metaDecks';
import { concede, endTurn, expectResult } from './support/online';

/** Da mesa do torneio expresso aberta até a derrota: passa pelo sorteio e pela mão inicial, desiste e volta para a seção. */
async function loseExpressGame(page: Page) {
  // A mesa está livre quando a pergunta da mão inicial já apareceu e sumiu (ou o turno já é do jogador).
  let asked = false;
  await expect(async () => {
    for (const key of ['dice.skip', 'dice.playFirst', 'game.playFirst', 'game.keepHand'] as const) {
      const button = page.getByRole('button', { name: label(key), exact: true });
      if (!(await button.isVisible())) continue;
      if (key === 'game.keepHand') asked = true;
      await button.click({ timeout: 2_000 }).catch(() => {});
    }
    const myTurn = await endTurn(page).isEnabled().catch(() => false);
    const mulligan = await page.getByRole('button', { name: label('game.keepHand'), exact: true }).isVisible();
    expect(myTurn || (asked && !mulligan && (await page.locator('.dice-backdrop').count()) === 0), 'a mão inicial mantida').toBe(true);
  }).toPass({ timeout: 60_000 });
  await concede(page);
  await expectResult(page, 'defeat', 'game.backToTournament');
  await page.getByRole('button', { name: label('game.backToTournament'), exact: true }).click();
}

test.describe('Sala do Tempo', () => {
  test('o Time entra na seção, lê um guia, vê o treino e abre o formulário do torneio simulado @iphone', async ({ page, isMobile }) => {
    await login(page, 'Treino do Time', undefined, { team: true });
    await openTimeRoom(page, isMobile);
    for (const door of ['train', 'events', 'express', 'guides', 'reports']) await expect(page.locator(`.tr-door[data-door="${door}"]`)).toBeVisible();
    await expect(page.locator('.tr-door[data-door="workshop"]')).toHaveCount(0);

    // Guias: os decks do meta em cartões; o do Law tem guia pronto e abre como um artigo: a versão curta, o índice,
    // a lista e os capítulos, com o plano de turnos numerado e os destaques.
    await openTimeRoomDoor(page, 'guides');
    const law = page.locator('.tr-guide-tile').filter({ hasText: 'Trafalgar Law' });
    await expect(law.getByText(label('timeroom.guides.ready'), { exact: true })).toBeVisible();
    await law.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Trafalgar Law Vermelho (OP14)' })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('timeroom.guide.short'), exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: label('timeroom.guide.index'), exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('timeroom.guide.list', { n: 50 }), exact: true })).toBeVisible();
    const plan = page.locator('.tr-sec').filter({ has: page.getByRole('heading', { level: 3, name: 'Plano de turnos para treinar', exact: true }) });
    await expect(plan.locator('.md-steps > li')).toHaveCount(6);
    await expect(page.locator('.md-callout').first()).toBeVisible();
    // Matchups: a tabela de confrontos vira cartões na cor do lado (verde favorável, vermelho desfavorável), e o
    // "como jogar" é um trilho de cartões lado a lado: o cartão escolhido abre o banner do Líder e o texto contra ele.
    await expect(page.locator('.tr-mu-tile.v-good').first()).toBeVisible();
    await expect(page.locator('.tr-mu-tile.v-bad').first()).toContainText('%');
    const xebec = page.locator('.tr-mu-card').filter({ hasText: 'Xebec' });
    await expect(xebec.locator('.leader-art')).toBeVisible();
    await expect(page.getByText(label('timeroom.guide.pickLeader'), { exact: true })).toBeVisible();
    await expect(page.locator('.tr-mu-open')).toHaveCount(0);
    await xebec.click();
    await expect(xebec).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.tr-mu-banner').getByRole('heading', { name: 'Xebec', exact: true })).toBeVisible();
    await expect(page.locator('.tr-mu-how-text')).not.toBeEmpty();
    // Os cartões ficam numa linha só, que rola de lado sem alargar a página.
    expect(await page.locator('.tr-mu-rail').evaluate((el) => new Set([...el.children].map((c) => (c as HTMLElement).offsetTop)).size)).toBe(1);
    // Escolher de novo o mesmo cartão fecha o banner.
    await xebec.click();
    await expect(page.locator('.tr-mu-open')).toHaveCount(0);
    await xebec.click();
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

  test('torneio expresso: o Time escolhe as rodadas, joga uma mesa atrás da outra e vê o resultado @iphone', async ({ page, isMobile }, testInfo) => {
    // Uma conta por projeto e por tentativa: cada conta só tem um torneio expresso em andamento.
    await login(page, `Expresso ${testInfo.project.name} ${testInfo.retry}`, undefined, { team: true });
    await openTimeRoom(page, isMobile);
    await openTimeRoomDoor(page, 'express');
    await expect(page.getByRole('heading', { name: label('timeroom.door.express'), exact: true })).toBeVisible();
    // Sem deck do meta jogável (os do repositório pedem cartas que este banco não tem), o torneio não abre.
    await expect(page.getByText(label('timeroom.express.noDecks'), { exact: true })).toBeVisible();
    const start = page.getByRole('button', { name: label('timeroom.express.start'), exact: true });
    await expect(start).toBeDisabled();

    addMetaDecks();
    try {
      await page.reload();
      await openTimeRoomDoor(page, 'express');
      // O campo: os três decks do meta, em partes iguais enquanto não há pacote do meta.
      for (const deck of META_DECKS) await expect(page.locator('.tr-share').filter({ hasText: deck })).toBeVisible();
      await expect(page.getByText(label('timeroom.express.basisNoPack'), { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

      // Duas rodadas (quatro jogadores): o torneio já abre com a primeira mesa pronta.
      await page.getByRole('group', { name: label('timeroom.express.rounds'), exact: true }).getByRole('button', { name: '2', exact: true }).click();
      await start.click();
      const run = page.getByTestId('express-run');
      await expect(run.getByText(label('tour.roundOfTotalShort', { n: 1, total: 2 }), { exact: true })).toBeVisible();
      await expect(run.locator('.tr-step.now')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

      // Rodada 1: joga contra o Bot do Time, perde, e a volta da mesa já mostra a rodada 2.
      await run.getByRole('button', { name: label('timeroom.express.play', { n: 1 }), exact: true }).click();
      await loseExpressGame(page);
      await expect(run.getByText(label('tour.roundOfTotalShort', { n: 2, total: 2 }), { exact: true })).toBeVisible();
      await expect(run.locator('.tr-step.loss')).toHaveCount(1);

      // Rodada 2 (a última): ao voltar, o torneio terminou; o resultado fica em destaque e entra no histórico.
      await run.getByRole('button', { name: label('timeroom.express.play', { n: 2 }), exact: true }).click();
      await loseExpressGame(page);
      const result = page.getByTestId('express-result');
      await expect(result.getByText(label('timeroom.express.ended'), { exact: true })).toBeVisible();
      await expect(result.locator('.tr-run-score')).toHaveText('0–2');
      await expect(page.locator('.tr-run-row')).toHaveCount(1);
      await expect(start).toBeEnabled();
    } finally {
      removeMetaDecks();
    }
  });

  test('a Oficina é só do Dev; jogador e admin sem a marca Time não têm a entrada', async ({ page, newPlayer, isMobile }) => {
    await login(page, 'Dev da Sala', 'dev');
    await openTimeRoom(page, isMobile);
    await openTimeRoomDoor(page, 'workshop');
    await expect(page.getByRole('heading', { name: label('teambot.routine'), exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: label('teambot.decks'), exact: true })).toBeVisible();
    // O placar do Bot do Time contra o Time (D18): a tabela ou, sem partida do Time nos 30 dias, o aviso.
    const score = page.locator('.team-scoreboard');
    await expect(score.getByRole('heading', { name: label('teambot.score'), exact: true })).toBeVisible();
    await expect(score.getByText(label('teambot.scoreEmpty', { n: 30 }), { exact: true }).or(score.locator('.team-score-table').first())).toBeVisible();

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
