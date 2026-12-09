// Passos do torneio pela tela: o organizador cria e conduz, os jogadores entram pelo link de convite.

import { expect, type Page } from '@playwright/test';
import { label } from './i18n';

/** O link de convite do torneio (o mesmo que "Copiar convite" põe na área de transferência). */
export const inviteUrl = (id: string) => `/?torneio=${encodeURIComponent(id)}`;

/**
 * Abre o lobby do torneio (o link do aviso de chamado de Judge) com o chat à vista: na tela larga ele
 * é a coluna ao lado; na estreita, a barra de baixo, que este passo abre. Devolve o painel do chat.
 */
export async function openLobbyChat(page: Page, id: string) {
  await page.goto(`${inviteUrl(id)}&lobby=1`);
  const chat = page.getByRole('complementary', { name: label('lobbyChat.title'), exact: true });
  await expect(chat).toBeVisible();
  const bar = chat.getByRole('button', { name: label('lobbyChat.title') });
  if (await bar.isVisible()) await bar.click();
  await expect(chat.locator('.lobby-chat-log')).toBeVisible();
  return chat;
}

/**
 * Menu → Torneios → Criar torneio (suíço, Standard, sem data: o organizador começa à mão). `bestOf3`: as partidas
 * do suíço em melhor de 3. `isPrivate`: liga "Torneio privado" (só entra quem abre o link de convite). `single`:
 * eliminação simples no lugar do suíço. Devolve o id.
 */
export async function createTournament(page: Page, name: string, { bestOf3 = false, isPrivate = false, single = false } = {}): Promise<string> {
  await page.getByRole('button', { name: label('menu.navTournaments'), exact: true }).first().click();
  await page.getByRole('button', { name: label('tour.create'), exact: true }).click();
  await page.getByLabel(label('tour.name'), { exact: true }).fill(name);
  if (single) {
    await page
      .getByRole('group', { name: label('tour.structure'), exact: true })
      .getByRole('button')
      .filter({ hasText: label('labels.structure.single') })
      .click();
  }
  if (isPrivate) await page.getByRole('switch', { name: label('tour.privateOption'), exact: true }).check();
  // No torneio privado em eliminação simples, o formulário avisa que a chave pode ser montada à mão.
  if (single && isPrivate) await expect(page.getByText(label('bracket.formHint'), { exact: true })).toBeVisible();
  if (bestOf3) {
    await page
      .getByRole('group', { name: label('tour.swissMatches'), exact: true })
      .getByRole('button')
      .filter({ hasText: label('tour.bestOf', { n: 3 }) })
      .click();
  }
  // O relógio de cada jogador por jogo vem com o padrão de 17min30s.
  await expect(page.getByLabel(label('tour.clockLabel'), { exact: true })).toHaveValue('17.5');
  await page.getByRole('button', { name: label('tour.createSubmit'), exact: true }).click();
  await expect(page.getByRole('button', { name: label('tour.start'), exact: true })).toBeVisible();
  // A página do torneio aberta fica no endereço (`/?torneio=<id>`, o mesmo link do convite).
  await expect(page).toHaveURL(/\?torneio=[^&]+$/);
  const id = new URL(page.url()).searchParams.get('torneio');
  expect(id, `torneio "${name}" no endereço`).toBeTruthy();
  return id!;
}

/** Pelo link de convite: escolhe o deck pronto `deck` (o nome no seletor) e se inscreve. */
export async function register(page: Page, id: string, deck: string) {
  await page.goto(inviteUrl(id));
  await page.getByRole('button', { name: label('tour.step.deck', { format: 'Standard' }), exact: true }).click();
  const picker = page.getByRole('dialog', { name: label('decks.choose'), exact: true });
  // Dois cliques num deck: escolhe e fecha o seletor.
  await picker.getByRole('button', { name: deck }).dblclick();
  await expect(picker).toBeHidden();
  await page.getByRole('button', { name: label('tour.register'), exact: true }).click();
  await expect(page.getByRole('button', { name: label('tour.cancelRegistration'), exact: true })).toBeVisible();
}

/**
 * Do torneio criado à mesa: os dois se inscrevem (decks prontos diferentes), o organizador começa o torneio, os dois
 * marcam "Estou pronto", o organizador abre a rodada e cada um entra na sala da própria mesa. `bestOf3`: o torneio
 * foi criado em melhor de 3 (o botão de entrar diz o jogo).
 */
export async function seatFirstRound(organizer: Page, [a, b]: [Page, Page], id: string, { bestOf3 = false } = {}) {
  await register(a, id, 'Kid Roxo/Vermelho (ST10)');
  await register(b, id, 'Luffy Roxo/Vermelho (ST10)');
  // O organizador fecha as inscrições e começa (a confirmação do navegador é aceita).
  await organizer.goto(inviteUrl(id));
  await expect(organizer.getByRole('button', { name: label('tour.tabPlayers', { n: 2 }), exact: true })).toBeVisible();
  organizer.once('dialog', (d) => d.accept());
  await organizer.getByRole('button', { name: label('tour.start'), exact: true }).click();
  // Os dois marcam "Estou pronto" e o organizador abre a rodada com a mesa pronta.
  await markReady(a, id);
  await markReady(b, id);
  const begin = organizer.getByRole('button', { name: label('tour.beginRound', { ready: 1, tables: 1 }), exact: true });
  await expect(begin).toBeVisible({ timeout: 20_000 });
  organizer.once('dialog', (d) => d.accept());
  await begin.click();
  // Numa série, o botão diz qual jogo começa.
  const play = bestOf3 ? label('tour.playGameN', { n: 1 }) : label('tour.playMatch');
  for (const p of [a, b]) await p.getByRole('button', { name: play, exact: true }).click({ timeout: 20_000 });
}

/**
 * Do menu à mesa da única partida ao vivo, assistindo: "Assistir partidas" → a partida da lista. (O botão "Assistir"
 * do bloco "ao vivo" da tela inicial abre a mesa direto, mas só aparece depois que a lista chega: a lista é o caminho certo.)
 */
export async function openLiveMatch(page: Page) {
  await page.getByRole('button', { name: label('menu.watchMatches'), exact: true }).click();
  await page.locator('.watch-room').first().click();
  await expect(page.locator('.hand-fan.watch')).toHaveCount(2);
}

/** Quem assiste a uma mesa de torneio (Judge ou organizador) entra como Judge pelo menu ☰ da mesa. */
export async function enterAsJudge(page: Page) {
  await page.getByRole('button', { name: label('game.menuLabel'), exact: true }).click();
  await page.getByRole('button', { name: label('tour.watchAsJudge'), exact: true }).click();
}

/** O jogador abre o torneio pelo convite e marca "Estou pronto" para a rodada. */
export async function markReady(page: Page, id: string) {
  await page.goto(inviteUrl(id));
  await page.getByRole('button', { name: label('tour.readyBtn'), exact: true }).click();
  await expect(page.getByRole('button', { name: label('tour.readyOn'), exact: true })).toBeVisible();
}
