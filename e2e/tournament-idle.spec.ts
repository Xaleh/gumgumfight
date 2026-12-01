// Ausência por inatividade numa partida de torneio: quem não mexe em nada na própria vez fica ausente, ele e o
// oponente são avisados na mesa, a mesa aparece no alto do lobby do organizador (que faz o papel de Judge) e ele
// aplica a derrota de dentro da sala. No servidor o tempo é de 5 minutos; aqui o teste só roda com um tempo curto:
//
//   E2E_IDLE_SECONDS=6 npx playwright test -c e2e tournament-idle
//
// Sem a variável o servidor dos testes sobe com a ausência desligada (os outros testes deixam a mesa parada
// enquanto conferem outras telas) e este é pulado; a regra em si é coberta pelos testes do servidor.

import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label, t } from './support/i18n';
import { expectResult, playToFirstTurn } from './support/online';
import { createTournament, inviteUrl, seatFirstRound } from './support/tournament';

const idleSeconds = Number(process.env.E2E_IDLE_SECONDS) || 0;
/** O começo de um texto com o nome do jogador no fim (os apelidos são sorteados). */
const starts = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

test('torneio: quem fica sem mexer em nada é marcado como ausente, os dois são avisados e o organizador aplica a derrota', async ({ page: organizer, newPlayer }) => {
  test.skip(!idleSeconds, 'rode com E2E_IDLE_SECONDS=6 (o tempo de inatividade do servidor dos testes)');
  test.setTimeout(3 * 60_000);
  const wait = { timeout: idleSeconds * 1000 + 20_000 };
  const ana = await newPlayer();
  const bia = await newPlayer();
  await login(organizer, 'Org Idle', 'organizer');
  await login(ana, 'Ana Idle');
  await login(bia, 'Bia Idle');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Idle ${Date.now()}`);
  await seatFirstRound(organizer, [ana, bia], id);
  // Quem tem o turno para de mexer na tela.
  const [idle, other] = await playToFirstTurn(ana, bia);
  const mine = idle.getByRole('alert').filter({ hasText: starts(t('idle.you', { n: 1 }).slice(0, 24)) });
  await expect(mine).toBeVisible(wait);
  // O oponente é avisado de que ele está ausente e de que o Judge e o organizador foram chamados.
  const theirs = other.getByRole('status').filter({ hasText: t('idle.opponent', { name: '', n: 1 }).trim() });
  await expect(theirs).toBeVisible();

  // No lobby do organizador a mesa aparece no alto, com a entrada na sala.
  await organizer.goto(`${inviteUrl(id)}&lobby=1`);
  const banner = organizer.locator('.lobby-call.idle');
  await expect(banner).toBeVisible();

  // "Estou aqui" (qualquer toque na tela) desfaz a ausência para todos.
  await mine.getByRole('button', { name: label('idle.imHere'), exact: true }).click();
  await expect(mine).toBeHidden();
  await expect(theirs).toBeHidden();
  await expect(banner).toBeHidden();

  // Ausente de novo: o organizador entra na sala como Judge e aplica a derrota neste jogo.
  await expect(banner).toBeVisible(wait);
  await banner.getByRole('button', { name: label('lobby.enterRoom'), exact: true }).click();
  const loss = organizer.getByRole('button', { name: starts(t('judge.lossBtn', { name: '' })) });
  await expect(loss).toBeVisible();
  organizer.once('dialog', (d) => d.accept());
  await loss.click();
  await expectResult(other, 'victory', 'game.backToTournament');
  await expectResult(idle, 'defeat', 'game.backToTournament');
});
