// Operação do torneio pelo organizador (que faz o papel de Judge) e o fim da partida para os jogadores:
// o filtro do lobby, a sala com um só jogador (o W.O. dado lá de dentro fecha a sala e mostra a vitória a
// quem esperava) e, numa partida jogada, a volta à sala para ver como a mesa terminou.

import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label, t } from './support/i18n';
import { concede, expectResult, playToFirstTurn } from './support/online';
import { createTournament, inviteUrl, register, seatFirstRound } from './support/tournament';

test('lobby do organizador: filtra as mesas, entra na sala com um só jogador e dá o W.O.; quem esperava vê que venceu @iphone', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(3 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  await login(organizer, 'Org Ops', 'organizer');
  await login(ana, 'Ana Presente');
  await login(bia, 'Bia Ausente');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Ops ${Date.now()}`);
  await register(ana, id, 'Kid Roxo/Vermelho (ST10)');
  await register(bia, id, 'Luffy Roxo/Vermelho (ST10)');
  // O organizador começa e abre a rodada sem esperar o "Estou pronto"; só a Ana entra na sala.
  await organizer.goto(inviteUrl(id));
  organizer.once('dialog', (d) => d.accept());
  await organizer.getByRole('button', { name: label('tour.start'), exact: true }).click();
  const begin = organizer.getByRole('button', { name: label('tour.beginRound', { ready: 0, tables: 1 }), exact: true });
  await expect(begin).toBeVisible({ timeout: 20_000 });
  organizer.once('dialog', (d) => d.accept());
  await begin.click();
  await ana.goto(inviteUrl(id));
  await ana.getByRole('button', { name: label('tour.playMatch'), exact: true }).click({ timeout: 20_000 });
  await expect(ana.getByText(label('online.waitingOpponent'))).toBeVisible();

  // O lobby do organizador: a busca acha a mesa pelo nome e pelo e-mail da conta (que não aparecem na tela: a
  // mesa mostra só os apelidos), e o filtro pela situação.
  await organizer.goto(`${inviteUrl(id)}&lobby=1`);
  const tables = organizer.locator('.lobby-card.table');
  await expect(tables).toHaveCount(1);
  const search = organizer.getByRole('searchbox', { name: label('ops.filterPlaceholder'), exact: true });
  await search.fill('ninguém aqui');
  await expect(organizer.getByText(label('ops.filterNone'), { exact: true })).toBeVisible();
  await expect(tables).toHaveCount(0);
  await search.fill('bia aus');
  await expect(tables).toHaveCount(1);
  await search.fill('e2e-bia-ausente@e2e');
  await expect(tables).toHaveCount(1);
  await search.fill('');
  const status = organizer.getByRole('combobox', { name: label('ops.filterStatus'), exact: true });
  await status.selectOption('playing');
  await expect(tables).toHaveCount(0);
  await status.selectOption('missing');
  await expect(tables).toHaveCount(1);
  // Com um ausente, o cabeçalho oferece o W.O. a todos de uma vez (aqui o organizador prefere entrar na sala).
  await expect(organizer.getByRole('button', { name: label('ops.noShowAll', { n: 1 }), exact: true })).toBeVisible();

  // Dentro da sala em espera: quem está nela e o W.O. a quem não apareceu, com a confirmação.
  await tables.getByRole('button', { name: label('tour.watchAsJudge'), exact: true }).click();
  const starts = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
  await expect(organizer.getByText(starts(t('judgeWait.inRoom', { name: '' })))).toBeVisible();
  await organizer.getByRole('button', { name: starts(t('ops.walkoverTo', { name: '' })) }).click();
  const confirm = organizer.getByRole('group', { name: label('ops.decide'), exact: true });
  await expect(confirm.getByRole('checkbox')).toBeChecked();
  // Nada foi lançado ainda: a Ana segue esperando.
  await expect(ana.getByText(label('online.waitingOpponent'))).toBeVisible();
  await confirm.getByRole('button', { name: label('ops.confirmResult'), exact: true }).click();

  // A sala fecha sozinha: a Ana vê o fim da partida com a vitória, e o organizador, que a partida acabou.
  await expect(ana.getByRole('heading', { name: new RegExp(t('ended.wonTitle').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toBeVisible();
  await expect(ana.getByText(label('ended.won.noshow'), { exact: true })).toBeVisible();
  await expect(organizer.getByRole('heading', { name: label('ended.overTitle'), exact: true })).toBeVisible();
  await ana.getByRole('button', { name: label('game.backToTournament'), exact: true }).click();
  await expect(ana.locator('.tour-my-result')).toContainText(label('tour.resultWin'), { timeout: 20_000 });
  // A primeira ausência só dá a derrota: a Bia continua no torneio.
  await bia.goto(inviteUrl(id));
  await expect(bia.locator('.tour-my-result')).toContainText(label('tour.resultLoss'), { timeout: 20_000 });
});

test('fim da partida de torneio: os jogadores voltam à sala pelo lobby e veem como a mesa terminou', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(3 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  await login(organizer, 'Org Final', 'organizer');
  await login(ana, 'Ana Final');
  await login(bia, 'Bia Final');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Final ${Date.now()}`);
  await seatFirstRound(organizer, [ana, bia], id);
  const [winner, loser] = await playToFirstTurn(ana, bia);
  await concede(loser);
  await expectResult(winner, 'victory', 'game.backToTournament');
  // Do resumo do fim, de volta à mesa: a mão do oponente de frente, a Vida e a próxima carta de cada deck também,
  // e as cartas abrem ampliadas no toque. O botão de sempre (o de "Encerrar turno") reabre o resumo.
  const openFinal = async (page: typeof winner) => {
    await page.getByRole('button', { name: label('result.backToTable'), exact: true }).click();
    await expect(page.getByText(label('result.victory'), { exact: true })).toBeHidden();
    await expect(page.getByText(label('result.defeat'), { exact: true })).toBeHidden();
    // O oponente: as 5 cartas da mão (quem começou comprou a sexta no próprio lado), todas de frente.
    const oppHand = page.locator('.hand.top');
    expect(await oppHand.locator('.card').count()).toBeGreaterThanOrEqual(5);
    await expect(oppHand.locator('.card.back')).toHaveCount(0);
    // A Vida inteira e a próxima carta dos dois decks, também de frente.
    expect(await page.locator('.life-card.face-up').count()).toBeGreaterThanOrEqual(8);
    await expect(page.locator('.life-card:not(.face-up)')).toHaveCount(0);
    await expect(page.locator('[data-anchor^="deck-"] .card:not(.back)')).toHaveCount(2);
    // A carta da mão do oponente abre ampliada.
    await oppHand.locator('.card').first().click();
    await expect(page.locator('.zoom')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.zoom')).toBeHidden();
    await page.locator('button.end-turn').click();
    await expect(page.getByRole('button', { name: label('result.backToTable'), exact: true })).toBeVisible();
  };
  await openFinal(winner);

  // Quem já saiu da sala volta a ela pelo lobby do torneio.
  await loser.getByRole('button', { name: label('game.backToTournament'), exact: true }).click();
  await loser.goto(`${inviteUrl(id)}&lobby=1`);
  await loser.getByRole('button', { name: label('ops.finalRoom'), exact: true }).click({ timeout: 20_000 });
  await expectResult(loser, 'defeat', 'game.backToTournament');
  await openFinal(loser);
});
