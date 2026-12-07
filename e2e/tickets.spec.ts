// Torneio com ingresso pela tela: o organizador cadastra a loja de ingressos e cria o torneio; quem não tem
// ingresso vê o painel de compra (sem inscrição nem lobby); a loja avisa o pedido pago (o aviso do Shopify,
// assinado, é mandado pelo teste), o ingresso cai na conta, e o segundo ingresso do pedido passa por código.

import { createHmac } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';
import { inviteUrl, register } from './support/tournament';

const SECRET = 'segredo-e2e-dos-webhooks';
/** Número da variante do ingresso: informado direto, a loja de mentira não é consultada. */
const VARIANT = '44556677889900';

/** Aviso da loja, assinado como o Shopify assina (HMAC do corpo cru, em base64). */
function shopifyHook(request: APIRequestContext, url: string, topic: string, body: object) {
  const raw = JSON.stringify(body);
  return request.post(url, {
    headers: { 'content-type': 'application/json', 'x-shopify-topic': topic, 'x-shopify-hmac-sha256': createHmac('sha256', SECRET).update(raw).digest('base64') },
    data: Buffer.from(raw),
  });
}

test('torneio com ingresso: loja do organizador, compra confirmada pelo aviso e ingresso repassado por código @iphone', async ({ page: organizer, newPlayer }, testInfo) => {
  test.setTimeout(3 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  // Um organizador por projeto (desktop e iphone dividem o banco): cada um começa sem loja cadastrada.
  await login(organizer, `Org Ingresso ${testInfo.project.name}`, 'organizer');
  await login(ana, 'Ana Ingresso');
  await login(bia, 'Bia Ingresso');

  // O organizador abre o formulário, marca o ingresso e cadastra a loja ali mesmo.
  await openHome(organizer);
  const name = `Torneio com ingresso ${Date.now()}`;
  await organizer.getByRole('button', { name: label('menu.navTournaments'), exact: true }).first().click();
  await organizer.getByRole('button', { name: label('tour.create'), exact: true }).click();
  await organizer.getByLabel(label('tour.name'), { exact: true }).fill(name);
  await organizer.getByLabel(label('tix.formCheck'), { exact: true }).check();
  // O torneio com ingresso começa pelo Pix: aqui é o da loja.
  await expect(organizer.getByLabel(label('tix.formMode'), { exact: true })).toHaveValue('pix');
  await organizer.getByLabel(label('tix.formMode'), { exact: true }).selectOption('store');
  await organizer.getByRole('button', { name: label('tix.formManageStores'), exact: true }).click();
  const stores = organizer.locator('.tix-stores');
  await stores.getByLabel(label('tix.storeName'), { exact: true }).fill('Loja E2E');
  await stores.getByLabel(label('tix.storeDomain'), { exact: true }).fill('https://loja-e2e.example.com.br/');
  await stores.getByRole('button', { name: label('tix.storeCreate'), exact: true }).click();
  // Com a loja criada aparece o passo a passo, com o endereço do aviso; o segredo vem do Shopify.
  const hookUrl = await stores.locator('.tix-url code').innerText();
  expect(hookUrl).toContain('/api/tickets/shopify/');
  await stores.getByLabel(label('tix.storeSecret'), { exact: true }).fill(SECRET);
  await stores.getByRole('button', { name: label('common.save'), exact: true }).click();
  await expect(stores.getByText(label('tix.storeWaiting'), { exact: true })).toBeVisible();
  // A "notificação de teste" do Shopify (um aviso qualquer, assinado) marca a loja como ligada.
  expect((await shopifyHook(organizer.request, hookUrl, 'shop/update', { id: 1 })).status()).toBe(200);
  expect((await organizer.request.post(hookUrl, { data: { id: 1 } })).status()).toBe(401);
  await stores.getByRole('button', { name: label('tix.storesClose'), exact: true }).click();
  // A loja recém-cadastrada já fica escolhida; o produto é o do ingresso.
  await expect(organizer.getByLabel(label('tix.formStore'), { exact: true })).not.toHaveValue('');
  await organizer.getByLabel(label('tix.formProduct'), { exact: true }).fill(VARIANT);
  await organizer.getByRole('button', { name: label('tour.createSubmit'), exact: true }).click();
  await expect(organizer.getByRole('button', { name: label('tour.start'), exact: true })).toBeVisible();
  const { tournaments } = (await (await organizer.request.get('/api/tournaments')).json()) as { tournaments: Array<{ id: string; name: string }> };
  const id = tournaments.find((t) => t.name === name)!.id;

  // Sem ingresso: o painel de compra no lugar da inscrição, e o lobby fechado.
  await ana.goto(inviteUrl(id));
  const buy = ana.getByRole('link', { name: label('tix.buy'), exact: true });
  await expect(buy).toBeVisible();
  const href = (await buy.getAttribute('href'))!;
  expect(href).toContain(`https://loja-e2e.example.com.br/cart/${VARIANT}:1?attributes[gumgumfight]=`);
  await expect(ana.getByRole('button', { name: label('tour.openLobby'), exact: true })).toBeDisabled();
  await expect(ana.getByText(label('tix.line'), { exact: true })).toBeVisible();
  await expect(ana.getByRole('button', { name: label('tour.register'), exact: true })).toHaveCount(0);

  // A Ana compra dois ingressos pelo link (que leva a conta dela): a loja avisa o pedido pago.
  const paid = await shopifyHook(ana.request, hookUrl, 'orders/paid', {
    id: 5_500_000_000_001,
    name: '#1042',
    email: 'outro-email@example.com',
    note_attributes: [{ name: 'gumgumfight', value: new URL(href).searchParams.get('attributes[gumgumfight]') }],
    line_items: [{ id: 77_000_000_001, product_id: 9001, variant_id: Number(VARIANT), quantity: 2 }],
  });
  expect(await paid.json()).toEqual({ ok: true, tickets: 2 });
  // A página confirma sozinha: um ingresso é dela, o outro fica com um código para repassar.
  await expect(ana.getByText(label('tix.confirmed'), { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(ana.getByText(label('tix.spareTitle', { n: 1 }), { exact: true })).toBeVisible();
  const code = await ana.locator('.tix-codes code').innerText();
  await expect(ana.getByRole('button', { name: label('tour.openLobby'), exact: true })).toBeEnabled();
  await register(ana, id, 'Kid Roxo/Vermelho (ST10)');

  // A Bia usa o código que a Ana passou e se inscreve.
  await bia.goto(inviteUrl(id));
  await bia.getByRole('button', { name: label('tix.codeToggle'), exact: true }).click();
  await bia.getByLabel(label('tix.codeLabel'), { exact: true }).fill('AAAA-BBBB');
  await bia.getByRole('button', { name: label('tix.codeSubmit'), exact: true }).click();
  await expect(bia.getByText(label('errors.ticketCodeInvalid'), { exact: true })).toBeVisible();
  await bia.getByLabel(label('tix.codeLabel'), { exact: true }).fill(code.toLowerCase());
  await bia.getByRole('button', { name: label('tix.codeSubmit'), exact: true }).click();
  await expect(bia.getByText(label('tix.confirmed'), { exact: true })).toBeVisible();
  await register(bia, id, 'Luffy Roxo/Vermelho (ST10)');

  // O organizador vê os dois ingressos usados nas inscrições e põe um convidado na lista.
  await organizer.goto(inviteUrl(id));
  await expect(organizer.getByText(label('tix.adminCounts', { sold: 2, used: 2, held: 0, spare: 0, revoked: 0 }), { exact: true })).toBeVisible();
  const admin = organizer.locator('.tix-admin');
  await admin.getByRole('textbox', { name: label('tix.guestsPlaceholder'), exact: true }).fill('cortesia@example.com');
  await admin.getByRole('button', { name: label('tix.guestsAdd'), exact: true }).click();
  await expect(admin.getByText('cortesia@example.com', { exact: true })).toBeVisible();
  await expect(admin.getByText(label('tix.guestsCount', { n: 1 }), { exact: true })).toBeVisible();
});

/** PNG de 1 × 1 (o "print" do comprovante). */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('torneio com ingresso por Pix: comprovante e chave do jogador, o organizador recusa, depois aprova @iphone', async ({ page: organizer, newPlayer }, testInfo) => {
  test.setTimeout(3 * 60_000);
  const caio = await newPlayer();
  await login(organizer, `Org Pix ${testInfo.project.name}`, 'organizer');
  await login(caio, 'Caio Pix');

  // O organizador cria o torneio com ingresso por Pix: a chave que recebe e o valor.
  await openHome(organizer);
  const name = `Torneio do Pix ${Date.now()}`;
  await organizer.getByRole('button', { name: label('menu.navTournaments'), exact: true }).first().click();
  await organizer.getByRole('button', { name: label('tour.create'), exact: true }).click();
  await organizer.getByLabel(label('tour.name'), { exact: true }).fill(name);
  await organizer.getByLabel(label('tix.formCheck'), { exact: true }).check();
  await organizer.getByLabel(label('tix.formPixKey'), { exact: true }).fill('pix@organizador.example.com');
  await organizer.getByLabel(label('tix.formPixPrice'), { exact: true }).fill('25,50');
  await organizer.getByRole('button', { name: label('tour.createSubmit'), exact: true }).click();
  await expect(organizer.getByRole('button', { name: label('tour.start'), exact: true })).toBeVisible();
  const { tournaments } = (await (await organizer.request.get('/api/tournaments')).json()) as { tournaments: Array<{ id: string; name: string }> };
  const id = tournaments.find((t) => t.name === name)!.id;
  // O organizador joga o próprio torneio sem ingresso: nada de comprovante.
  await expect(organizer.getByText(label('tix.confirmedOrganizer'), { exact: true })).toBeVisible();
  await register(organizer, id, 'Luffy Roxo/Vermelho (ST10)');

  // O Caio vê a chave e o valor, sem inscrição nem lobby, e manda o comprovante com a chave dele.
  await caio.goto(inviteUrl(id));
  const pay = caio.locator('.tix-pix');
  await expect(pay.getByText('pix@organizador.example.com', { exact: true })).toBeVisible();
  await expect(pay.getByText(/25,50/)).toBeVisible();
  await expect(caio.getByRole('button', { name: label('tour.register'), exact: true })).toHaveCount(0);
  await expect(caio.getByRole('button', { name: label('tour.openLobby'), exact: true })).toBeDisabled();
  const send = pay.getByRole('button', { name: label('tix.pixSend'), exact: true });
  await expect(send).toBeDisabled();
  await pay.locator('input[type=file]').setInputFiles({ name: 'comprovante.png', mimeType: 'image/png', buffer: PNG });
  await expect(pay.getByText('comprovante.png', { exact: true })).toBeVisible();
  await pay.getByLabel(label('tix.pixMyKeyLabel'), { exact: true }).fill('caio@example.com');
  await send.click();
  await expect(pay.locator('.tix-status.wait')).toBeVisible();

  // O organizador vê o pagamento, abre o comprovante e recusa com o motivo.
  await organizer.goto(inviteUrl(id));
  const admin = organizer.locator('.tix-pix-admin');
  // O pagamento chega antes da inscrição: o Caio aparece com o apelido do perfil e a chave que informou.
  const item = admin.locator('.tix-pix-item', { hasText: 'caio@example.com' });
  await expect(item.getByText(label('tix.pixStatePending'), { exact: true })).toBeVisible();
  await expect(item.getByText('caio@example.com', { exact: true })).toBeVisible();
  const receipt = await organizer.request.get((await item.getByRole('link', { name: label('tix.pixReceiptOpen'), exact: true }).getAttribute('href'))!);
  expect(receipt.headers()['content-type']).toBe('image/jpeg');
  organizer.once('dialog', (d) => void d.accept('valor errado'));
  await item.getByRole('button', { name: label('tix.pixReject'), exact: true }).click();
  await expect(item.getByText(label('tix.pixStateRejected'), { exact: true })).toBeVisible();

  // O Caio vê o motivo (a página confere sozinha) e manda outro comprovante.
  await expect(pay.getByText(label('tix.pixRejectedNote', { note: 'valor errado' }), { exact: true })).toBeVisible({ timeout: 30_000 });
  await pay.locator('input[type=file]').setInputFiles({ name: 'comprovante-2.png', mimeType: 'image/png', buffer: PNG });
  await pay.getByRole('button', { name: label('tix.pixSend'), exact: true }).click();
  await expect(pay.locator('.tix-status.wait')).toBeVisible();

  // Aprovado: a inscrição abre para o Caio.
  await organizer.reload();
  await item.getByRole('button', { name: label('tix.pixApprove'), exact: true }).click();
  await expect(item.getByText(label('tix.pixStateApproved'), { exact: true })).toBeVisible();
  await expect(pay.getByText(label('tix.pixApproved'), { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(caio.getByRole('button', { name: label('tour.openLobby'), exact: true })).toBeEnabled();
  await register(caio, id, 'Kid Roxo/Vermelho (ST10)');
});
