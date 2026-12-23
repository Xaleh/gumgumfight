// Chave montada pelo organizador pela tela: no torneio privado em eliminação simples, ele troca os jogadores de
// lugar na chave da primeira rodada (quem enfrenta quem e quem fica de bye), salva, e o torneio começa com ela.

import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label, t } from './support/i18n';
import { createTournament, inviteUrl, register } from './support/tournament';

test('torneio privado em eliminação simples: o organizador monta a chave da primeira rodada no lugar do sorteio @iphone', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(3 * 60_000);
  const players = [await newPlayer(), await newPlayer(), await newPlayer()];
  await login(organizer, 'Org Chave', 'organizer');
  for (const [i, p] of players.entries()) await login(p, `Jogador Chave ${i + 1}`);

  await openHome(organizer);
  const id = await createTournament(organizer, `Chave montada ${Date.now()}`, { isPrivate: true, single: true });
  const panel = organizer.locator('.tour-bracket');
  const build = panel.getByRole('button', { name: label('bracket.build'), exact: true });
  // Sem chave montada, a primeira rodada é sorteada; com menos de 2 inscritos não há o que montar.
  await expect(panel.getByText(label('bracket.statusDraw'), { exact: true })).toBeVisible();
  await expect(build).toBeDisabled();

  // Os três entram pelo link de convite e se inscrevem.
  const link = new URL(await organizer.locator('.tour-invite').getByLabel(label('tour.inviteLinkLabel'), { exact: true }).inputValue());
  for (const [i, p] of players.entries()) {
    await p.goto(link.pathname + link.search);
    // O convite é aceito ao abrir o link: só então o torneio existe para a conta.
    await expect(p.getByText(label('tour.privateLine'), { exact: true })).toBeVisible();
    await register(p, id, i % 2 ? 'Luffy Roxo/Vermelho (ST10)' : 'Kid Roxo/Vermelho (ST10)');
  }

  // O editor abre com os inscritos de agora: 3 jogadores numa chave de 4 vagas (2 mesas), com um bye.
  await organizer.reload();
  await build.click();
  // A chave aparece em árvore: as vagas da primeira fase são botões, e a final já mostra quem vem de cada mesa.
  const slots = panel.locator('button.bt-row');
  const names = slots.locator('.bt-name');
  await expect(slots).toHaveCount(4);
  const bye = label('tour.bye');
  const start = await names.allTextContents();
  expect(start.filter((s) => s === bye)).toHaveLength(1);
  expect(start[1]).toBe(bye);
  const final = panel.locator('.bt-final .bt-name');
  await expect(final).toHaveText([start[0], label('bracket.winnerOf', { n: 2 })]);
  // Cada vaga tem o número do cabeça de chave dela (1 x 4 e 2 x 3); o bye não tem.
  await expect(slots.locator('.bt-seed')).toHaveText(['1', '2', '3']);

  // Dois toques trocam duas vagas: o jogador da mesa 1 (que estava de bye) troca com o segundo da mesa 2.
  await slots.nth(0).click();
  await expect(slots.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await slots.nth(3).click();
  await expect(names).toHaveText([start[3], bye, start[2], start[0]]);
  await expect(final).toHaveText([start[3], label('bracket.winnerOf', { n: 2 })]);
  // O bye também troca de lugar: vai para a mesa 2, e quem estava lá passa a jogar na mesa 1.
  await slots.nth(1).click();
  await slots.nth(2).click();
  const set = [start[3], start[2], bye, start[0]];
  await expect(names).toHaveText(set);
  await expect(final).toHaveText([label('bracket.winnerOf', { n: 1 }), start[0]]);
  // "Duas chaves": cada lado passa a ter a sua numeração (1 x 2 de cada lado).
  await panel.getByRole('checkbox', { name: label('bracket.sidesOption') }).check();
  await expect(slots.locator('.bt-seed')).toHaveText(['1', '2', '2']);

  // Salvar: a chave fica montada (sem sorteio) e continua lá ao reabrir a página.
  await panel.getByRole('button', { name: label('bracket.save'), exact: true }).click();
  await expect(panel.getByText(label('bracket.statusManual'), { exact: true })).toBeVisible();
  await organizer.reload();
  // (Gravada, a mesa de um jogador só mostra o jogador antes do bye.)
  const saved = [start[3], start[2], start[0], bye];
  await expect(panel.locator('.bt-col .bt-name')).toHaveText(saved);
  await expect(panel.locator('.bt-col .bt-seed')).toHaveText(['1', '2', '1']);
  await expect(panel.getByRole('button', { name: label('bracket.reset'), exact: true })).toBeVisible();

  // O início avisa que vale a chave montada, e a primeira rodada sai com as mesas como o organizador deixou.
  organizer.once('dialog', (d) => {
    expect(d.message()).toBe(t('bracket.confirmStart', { n: 3 }));
    void d.accept();
  });
  await organizer.getByRole('button', { name: label('tour.start'), exact: true }).click();
  const tables = organizer.locator('.tour-match');
  await expect(tables).toHaveCount(2);
  await expect(tables.nth(0).locator('.tour-player')).toHaveText([saved[0], saved[1]]);
  await expect(tables.nth(1).locator('.tour-player')).toHaveText([saved[2]]);
  await expect(tables.nth(1).locator('.tour-vs')).toContainText(bye);
  await expect(panel).toHaveCount(0);
  // A chave em árvore fica acima da lista: a final já mostra quem passou de bye e de que mesa vem o outro.
  await expect(organizer.locator('.tour-tree .bt-final .bt-name')).toHaveText([label('bracket.winnerOf', { n: 1 }), saved[2]]);
  // Todos veem que a chave foi montada pelo organizador.
  await players[0].goto(inviteUrl(id));
  for (const p of [organizer, players[0]]) await expect(p.getByText(label('bracket.manualNote'), { exact: true })).toBeVisible();
});
