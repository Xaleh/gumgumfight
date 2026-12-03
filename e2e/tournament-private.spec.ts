// Torneio privado pela tela: fica fora da lista de quem não foi convidado, a entrada é pelo link de convite
// (com a conta), e o organizador troca o link e tira pessoas.

import type { Page } from '@playwright/test';
import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label, t } from './support/i18n';
import { createTournament, inviteUrl, register } from './support/tournament';

test('torneio privado: fora da lista, entrada pelo convite, link novo e remoção de pessoas', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(3 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  const visitor = await newPlayer();
  await login(organizer, 'Org Privado', 'organizer');
  await login(ana, 'Ana Convidada');
  await login(bia, 'Bia Convidada');

  // O organizador cria o torneio com "Torneio privado" ligado: a página mostra o selo e o painel do convite.
  await openHome(organizer);
  const name = `Treino fechado ${Date.now()}`;
  const id = await createTournament(organizer, name, { isPrivate: true });
  // O título da página do torneio com o selo "Privado" ao lado.
  const opened = async (p: Page) => {
    await expect(p.getByRole('heading', { name })).toBeVisible();
    await expect(p.locator('h2 .tour-badge.private')).toHaveText(label('tour.privateBadge'));
  };
  await opened(organizer);
  await expect(organizer.getByText(label('tour.privateLine'), { exact: true })).toBeVisible();
  const panel = organizer.locator('.tour-invite');
  await expect(panel.getByText(label('tour.inviteNoGuests'), { exact: true })).toBeVisible();
  const linkField = panel.getByLabel(label('tour.inviteLinkLabel'), { exact: true });
  const firstLink = await linkField.inputValue();
  expect(firstLink).toMatch(new RegExp(`\\?torneio=${id}&acesso=[A-Za-z0-9_-]{12}$`));
  const path = (link: string) => new URL(link).pathname + new URL(link).search;

  // Sem o convite, o torneio não existe: nem pelo endereço, nem na lista (com conta ou sem).
  for (const p of [ana, visitor]) {
    await p.goto(inviteUrl(id));
    await expect(p.getByText(label('errors.tourNotFound'), { exact: true })).toBeVisible();
    await p.goto('/?torneio');
    await expect(p.getByRole('heading', { name: label('tour.title'), exact: true })).toBeVisible();
    await expect(p.locator('.tour-card').filter({ hasText: name })).toHaveCount(0);
  }
  // Com o link de convite mas sem conta: a página pede o login para aceitar.
  await visitor.goto(path(firstLink));
  await expect(visitor.getByText(label('tour.privateSignIn'))).toBeVisible();

  // A Ana abre o link de convite logada: entra, vê o torneio e se inscreve; ele passa a aparecer na lista dela.
  await ana.goto(path(firstLink));
  await opened(ana);
  await register(ana, id, 'Kid Roxo/Vermelho (ST10)');
  await ana.goto('/?torneio');
  await expect(ana.locator('.tour-card').filter({ hasText: name })).toHaveCount(1);

  // O organizador vê quem aceitou (e que já se inscreveu) e troca o link: o antigo para de valer.
  await organizer.reload();
  await expect(panel.getByRole('heading', { name: label('tour.inviteGuests', { n: 1 }), exact: true })).toBeVisible();
  await expect(panel.locator('.tour-judge-list li')).toHaveCount(1);
  await expect(panel.locator('.tour-judge-list li')).toContainText(label('tour.inviteRegistered'));
  organizer.once('dialog', (d) => d.accept());
  await panel.getByRole('button', { name: label('tour.inviteRegenerate'), exact: true }).click();
  await expect(linkField).not.toHaveValue(firstLink);
  const secondLink = await linkField.inputValue();
  await bia.goto(path(firstLink));
  await expect(bia.getByText(label('errors.tourInviteInvalid'), { exact: true })).toBeVisible();
  await bia.goto(path(secondLink));
  await opened(bia);
  // Quem já tinha aceitado continua dentro, pelo endereço comum do torneio.
  await ana.goto(inviteUrl(id));
  await expect(ana.getByRole('button', { name: label('tour.cancelRegistration'), exact: true })).toBeVisible();

  // O organizador tira a Ana (a primeira da lista): a inscrição sai junto e o torneio some para ela.
  await organizer.reload();
  await expect(panel.locator('.tour-judge-list li')).toHaveCount(2);
  organizer.once('dialog', (d) => d.accept());
  await panel.locator('.tour-judge-list li').first().getByRole('button', { name: label('tour.inviteRemove'), exact: true }).click();
  await expect(panel.locator('.tour-judge-list li')).toHaveCount(1);
  await expect(organizer.getByRole('button', { name: t('tour.tabPlayers', { n: 0 }), exact: true })).toBeVisible();
  await ana.reload();
  await expect(ana.getByText(label('errors.tourNotFound'), { exact: true })).toBeVisible();
});
