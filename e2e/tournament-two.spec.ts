// Dois torneios ao mesmo tempo: a mesma conta joga a mesa de um torneio numa aba e a de outro torneio em outra aba
// (ou em outro aparelho). A tela inicial mostra um atalho para cada torneio, e o fim de uma mesa não mexe na outra.

import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';
import { concede, endTurn, expectResult, playToFirstTurn } from './support/online';
import { createTournament, seatFirstRound } from './support/tournament';

test('dois torneios ao mesmo tempo: uma mesa em cada aba, um atalho por torneio na tela inicial', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(5 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  const cris = await newPlayer();
  await login(organizer, 'Org Dois', 'organizer');
  await login(ana, 'Ana Dupla');
  await login(bia, 'Bia Um');
  await login(cris, 'Cris Dois');

  // Primeiro torneio: Ana x Bia, com a partida em andamento na aba da Ana.
  await openHome(organizer);
  const stamp = Date.now();
  const first = await createTournament(organizer, `Copa Um ${stamp}`);
  await seatFirstRound(organizer, [ana, bia], first);
  await playToFirstTurn(ana, bia);

  // Segundo torneio: a Ana se inscreve e entra na mesa por outra aba, com a primeira partida ainda em andamento.
  await openHome(organizer);
  const second = await createTournament(organizer, `Copa Dois ${stamp}`);
  const tab = await ana.context().newPage();
  await seatFirstRound(organizer, [tab, cris], second);
  await playToFirstTurn(tab, cris);

  // A primeira mesa continua aberta na primeira aba.
  await expect(endTurn(ana)).toBeVisible();
  await expect(endTurn(bia)).toBeVisible();

  // Tela inicial (numa terceira aba): um atalho por torneio, cada um de volta à própria mesa, sem a faixa genérica.
  const home = await ana.context().newPage();
  await openHome(home);
  const shortcuts = home.locator('.home-banner.tournament');
  await expect(shortcuts).toHaveCount(2);
  await expect(shortcuts.filter({ hasText: `Copa Um ${stamp}` }).getByRole('button', { name: label('home.backToGame'), exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(shortcuts.filter({ hasText: `Copa Dois ${stamp}` }).getByRole('button', { name: label('home.backToGame'), exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(home.getByRole('button', { name: label('menu.backToMatch'), exact: true })).toHaveCount(0);
  // O atalho leva à mesa do torneio dele.
  await shortcuts.filter({ hasText: `Copa Dois ${stamp}` }).getByRole('button', { name: label('home.backToGame'), exact: true }).click();
  await expect(endTurn(home)).toBeVisible({ timeout: 20_000 });
  await home.close();

  // A primeira mesa acaba (a Bia desiste): a Ana vence nela e a segunda segue em jogo, até a Cris desistir.
  await concede(bia);
  await expectResult(ana, 'victory', 'game.backToTournament');
  await expect(endTurn(tab)).toBeVisible();
  await expect(endTurn(cris)).toBeVisible();
  await concede(cris);
  await expectResult(tab, 'victory', 'game.backToTournament');
});
