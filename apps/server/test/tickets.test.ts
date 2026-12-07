import { createECDH, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, getUser, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import type { PushPayload } from '../src/push/routes';
import { seed } from '../src/seed';
import {
  ACCOUNT_ATTRIBUTE,
  buyUrl,
  fetchProduct,
  isPrivateAddress,
  normalizeDomain,
  parseOrder,
  parseProductRef,
  shopifyHmac,
  signAccount,
  verifyAccount,
  verifyShopifyHmac,
} from '../src/tickets/shopify';
import { REDEEM_ATTEMPTS } from '../src/tickets/routes';
import { parseEmailList } from '../src/tickets/store';

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
function idToken(sub: string, email: string) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', kid: 'k1', typ: 'JWT' });
  const body = b64({ iss: 'https://accounts.google.com', aud: CLIENT_ID, sub, email, email_verified: true, name: 'Fã', iat: now, exp: now + 3600 });
  return `${head}.${body}.${sign('RSA-SHA256', Buffer.from(`${head}.${body}`), privateKey).toString('base64url')}`;
}

const DOMAIN = 'loja.cafe.example.com.br';
const SECRET = 'segredo-dos-avisos-0123456789';
/** O produto do ingresso na loja de mentira: id 9001, variantes 7001 (esgotada) e 7002. */
const PRODUCT = { id: 9001, title: 'Ingresso  Torneio do Café', variants: [{ id: 7001, available: false }, { id: 7002, available: true }] };

/** Loja de mentira: só responde pela página `.js` do produto do ingresso. */
function fakeShop() {
  const calls: string[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    calls.push(url);
    expect(init?.redirect).toBe('manual');
    if (url === `https://${DOMAIN}/products/ingresso-torneio.js`) return Response.json(PRODUCT);
    return new Response('', { status: url.includes('/com-senha') ? 302 : 404 });
  }) as typeof fetch;
  return { fetchImpl, calls };
}

function setup(now?: () => number) {
  const db = openDb(':memory:');
  seed(db);
  const shop = fakeShop();
  const sent: Array<{ endpoint: string; payload: PushPayload }> = [];
  const app = buildApp(db, {
    server: { cardImages: true, googleClientId: CLIENT_ID },
    googleKeys: async (kid) => (kid === 'k1' ? publicKey : null),
    onlineRateLimit: 1e9,
    botDelayMs: 0,
    now,
    fetchImpl: shop.fetchImpl,
    resolveHost: async () => ['203.0.113.10'],
    pushSend: async (target, payload) => {
      sent.push({ endpoint: target.endpoint, payload });
      return 201;
    },
  });
  return { db, app, shop, sent };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; email: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, role: Role = 'player'): Who {
  const email = `t${++n}@example.com`;
  const u = upsertGoogleUser(db, { sub: `tk-${n}`, email, emailVerified: true, name: `T${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { id: u.id, email, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-tk-${n}-0123456789abcdef` } };
}

const req = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: { headers: Record<string, string> }, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, payload });

/** Aviso da loja, assinado como o Shopify assina (HMAC do corpo cru, em base64). */
function hook(app: App, storeId: string, topic: string, body: object, secret = SECRET) {
  const raw = JSON.stringify(body);
  return app.inject({
    method: 'POST',
    url: `/api/tickets/shopify/${storeId}`,
    headers: { 'content-type': 'application/json', 'x-shopify-topic': topic, 'x-shopify-hmac-sha256': shopifyHmac(secret, raw) },
    payload: raw,
  });
}

let orderSeq = 1000;
/** Pedido pago do ingresso (variante 7002), como o Shopify manda. */
function order(over: { email?: string; token?: string | null; quantity?: number; variant?: number; product?: number } = {}) {
  const id = ++orderSeq;
  return {
    id: 5_500_000_000_000 + id,
    name: `#${id}`,
    order_number: id,
    email: over.email ?? `comprador${id}@example.com`,
    financial_status: 'paid',
    note_attributes: over.token ? [{ name: ACCOUNT_ATTRIBUTE, value: over.token }] : [],
    line_items: [
      { id: 77_000_000_000 + id, product_id: over.product ?? 9001, variant_id: over.variant ?? 7002, quantity: over.quantity ?? 1, title: 'Ingresso' },
      { id: 78_000_000_000 + id, product_id: 4444, variant_id: 5555, quantity: 3, title: 'Café em grãos' },
    ],
  };
}

/** Organizador com a loja ligada e um torneio com ingresso. */
async function ticketed(app: App, db: DB, over: Record<string, unknown> = {}) {
  const org = login(db, 'organizer');
  const store = (await req(app, 'POST', '/api/ticket-stores', org, { name: 'Café com One Piece', domain: `https://${DOMAIN}/`, secret: SECRET })).json();
  const res = await req(app, 'POST', '/api/tournaments', org, {
    name: 'Torneio do Café',
    format: 'egb',
    structure: 'swiss',
    ticketed: true,
    ticketStoreId: store.id,
    ticketProduct: `https://${DOMAIN}/products/ingresso-torneio?variant=7002`,
    ...over,
  });
  expect(res.statusCode).toBe(201);
  return { org, store: store as { id: string; webhookPath: string }, t: res.json() as { id: string } };
}

/** Liga as notificações da conta (o aparelho de mentira `name`). */
async function subscribe(app: App, who: Who, name: string) {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const subscription = {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') },
  };
  expect((await req(app, 'PUT', '/api/push/subscription', who, { subscription })).statusCode).toBe(204);
}
const flush = () => new Promise((r) => setImmediate(r));

const myTicket = async (app: App, tId: string, who?: Who) => (await req(app, 'GET', `/api/tournaments/${tId}/ticket`, who)).json().myTicket;
const register = (app: App, tId: string, who: Who, deckId = 'st01-luffy') => req(app, 'POST', `/api/tournaments/${tId}/register`, who, { deckId });

describe('ingressos: o que é do Shopify', () => {
  it('assinatura do aviso: HMAC do corpo cru, em base64', () => {
    const raw = '{"id":1}';
    expect(verifyShopifyHmac('s3gredo', raw, shopifyHmac('s3gredo', raw))).toBe(true);
    expect(verifyShopifyHmac('s3gredo', '{"id":2}', shopifyHmac('s3gredo', raw))).toBe(false);
    expect(verifyShopifyHmac('outro', raw, shopifyHmac('s3gredo', raw))).toBe(false);
    expect(verifyShopifyHmac('s3gredo', raw, undefined)).toBe(false);
    expect(verifyShopifyHmac('', raw, shopifyHmac('', raw))).toBe(false);
  });

  it('código da conta no link de compra: só vale o assinado pelo servidor', () => {
    const token = signAccount('chave', 'u-abc123');
    expect(verifyAccount('chave', token)).toBe('u-abc123');
    expect(verifyAccount('outra-chave', token)).toBeNull();
    expect(verifyAccount('chave', token.replace('u-abc123', 'u-vitima'))).toBeNull();
    expect(verifyAccount('chave', 'u-abc123')).toBeNull();
    expect(buyUrl('loja.com', '7002', token)).toBe(`https://loja.com/cart/7002:1?attributes[gumgumfight]=${token}`);
  });

  it('pedido: e-mail, código da conta e linhas', () => {
    const o = parseOrder({ ...order({ email: ' Fulano@Example.com ', token: 'u-1.sig', quantity: 2 }), name: '#1042' })!;
    expect(o).toMatchObject({ orderName: '#1042', email: 'fulano@example.com', accountToken: 'u-1.sig' });
    expect(o.lines[0]).toMatchObject({ productId: '9001', variantId: '7002', quantity: 2 });
    expect(parseOrder({ name: 'sem id' })).toBeNull();
    // Quantidade absurda numa linha: fica no teto.
    expect(parseOrder({ id: 1, line_items: [{ id: 2, product_id: 3, variant_id: 4, quantity: 5000 }] })!.lines[0].quantity).toBe(20);
  });

  it('endereço da loja e link do produto', () => {
    expect(normalizeDomain('https://Loja.Cafe.com.br/products/x')).toBe('loja.cafe.com.br');
    expect(normalizeDomain('cafe.myshopify.com')).toBe('cafe.myshopify.com');
    for (const bad of ['localhost', '127.0.0.1', 'intranet', 'servidor.local', 'db.internal', '', 'a b.com', 'http://[::1]/']) expect(normalizeDomain(bad)).toBeNull();
    expect(parseProductRef('https://www.loja.com/collections/eventos/products/Ingresso-Torneio?variant=7002', 'loja.com')).toEqual({
      kind: 'page',
      handle: 'ingresso-torneio',
      variantId: '7002',
      url: 'https://loja.com/products/ingresso-torneio',
    });
    expect(parseProductRef('loja.com/products/ingresso', 'loja.com')).toMatchObject({ kind: 'page', handle: 'ingresso', variantId: null });
    expect(parseProductRef('44556677889900', 'loja.com')).toEqual({ kind: 'variant', variantId: '44556677889900' });
    expect(parseProductRef('https://outra.com/products/ingresso', 'loja.com')).toBe('otherStore');
    expect(parseProductRef('https://loja.com/pages/sobre', 'loja.com')).toBe('invalid');
    expect(parseProductRef('ingresso', 'loja.com')).toBe('invalid');
  });

  it('consulta do produto: só domínio público, sem seguir redirecionamento', async () => {
    const shop = fakeShop();
    const ref = { kind: 'page', handle: 'ingresso-torneio', variantId: null, url: '' } as const;
    const pub = async () => ['203.0.113.10'];
    // Sem variante no link: a primeira disponível. O nome sai sem espaços dobrados.
    expect(await fetchProduct(DOMAIN, ref, { fetchImpl: shop.fetchImpl, resolveHost: pub })).toEqual({ productId: '9001', title: 'Ingresso Torneio do Café', variantId: '7002' });
    expect(await fetchProduct(DOMAIN, { ...ref, variantId: '7001' }, { fetchImpl: shop.fetchImpl, resolveHost: pub })).toMatchObject({ variantId: '7001' });
    expect(await fetchProduct(DOMAIN, { ...ref, handle: 'nao-existe' }, { fetchImpl: shop.fetchImpl, resolveHost: pub })).toBeNull();
    expect(await fetchProduct(DOMAIN, { ...ref, handle: 'com-senha' }, { fetchImpl: shop.fetchImpl, resolveHost: pub })).toBeNull();
    // Domínio que aponta para a rede interna: nem consulta.
    const before = shop.calls.length;
    for (const ip of ['127.0.0.1', '10.0.0.5', '192.168.1.1', '169.254.169.254', '::1', 'fd00::1']) {
      expect(await fetchProduct(DOMAIN, ref, { fetchImpl: shop.fetchImpl, resolveHost: async () => ['203.0.113.10', ip] })).toBeNull();
    }
    expect(await fetchProduct(DOMAIN, ref, { fetchImpl: shop.fetchImpl, resolveHost: async () => [] })).toBeNull();
    expect(shop.calls.length).toBe(before);
    expect(['8.8.8.8', '203.0.113.10', '2606:4700::1111'].map(isPrivateAddress)).toEqual([false, false, false]);
    expect(['172.16.0.1', '100.64.0.1', '0.0.0.0', '::ffff:10.0.0.1', 'fe80::1', 'nada'].map(isPrivateAddress)).toEqual([true, true, true, true, true, true]);
  });

  it('lista de convidados colada', () => {
    expect(parseEmailList('A@x.com, b@x.com;\n c@x.com  a@x.com <d@x.com> nada sem@ponto')).toEqual(['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com']);
  });
});

describe('ingressos: lojas dos organizadores', () => {
  it('só quem organiza cadastra; o segredo nunca volta; cada um vê as suas', async () => {
    const { db, app } = setup();
    const player = login(db);
    const org = login(db, 'organizer');
    const other = login(db, 'organizer');
    const body = { name: 'Café com One Piece', domain: DOMAIN };
    expect((await req(app, 'POST', '/api/ticket-stores', undefined, body)).statusCode).toBe(401);
    expect((await req(app, 'POST', '/api/ticket-stores', player, body)).statusCode).toBe(403);
    expect((await req(app, 'POST', '/api/ticket-stores', org, { ...body, domain: 'localhost' })).json().errorCode).toBe('ticketStoreDomainInvalid');
    expect((await req(app, 'POST', '/api/ticket-stores', org, { ...body, name: ' ' })).json().errorCode).toBe('ticketStoreNameRequired');
    const created = await req(app, 'POST', '/api/ticket-stores', org, body);
    expect(created.statusCode).toBe(201);
    const store = created.json();
    expect(store).toMatchObject({ name: 'Café com One Piece', domain: DOMAIN, hasSecret: false, lastEventAt: null, tournaments: 0 });
    expect(store.webhookPath).toBe(`/api/tickets/shopify/${store.id}`);
    expect(JSON.stringify(store)).not.toMatch(/secret"|linkKey|link_key/);

    // Sem o segredo, a loja ainda não recebe avisos.
    expect((await hook(app, store.id, 'orders/paid', order())).statusCode).toBe(404);
    const saved = (await req(app, 'PUT', `/api/ticket-stores/${store.id}`, org, { ...body, secret: SECRET })).json();
    expect(saved.hasSecret).toBe(true);
    expect(JSON.stringify(saved)).not.toContain(SECRET);
    // Salvar de novo sem o segredo não o apaga.
    expect((await req(app, 'PUT', `/api/ticket-stores/${store.id}`, org, { ...body, name: 'Café' })).json()).toMatchObject({ name: 'Café', hasSecret: true });

    expect((await req(app, 'GET', '/api/ticket-stores', org)).json()).toMatchObject({ canCreate: true, stores: [{ id: store.id }] });
    expect((await req(app, 'GET', '/api/ticket-stores', other)).json().stores).toEqual([]);
    expect((await req(app, 'GET', '/api/ticket-stores', player)).json().canCreate).toBe(false);
    expect((await req(app, 'PUT', `/api/ticket-stores/${store.id}`, other, body)).statusCode).toBe(404);
    expect((await req(app, 'DELETE', `/api/ticket-stores/${store.id}`, other)).statusCode).toBe(404);
    expect((await req(app, 'DELETE', `/api/ticket-stores/${store.id}`, org)).statusCode).toBe(204);
  });

  it('aviso da loja: assinatura conferida; a notificação de teste marca a loja como ligada', async () => {
    const { db, app } = setup();
    const { org, store } = await ticketed(app, db);
    expect((await hook(app, 'loja-que-nao-existe', 'orders/paid', order())).statusCode).toBe(404);
    expect((await hook(app, store.id, 'orders/paid', order(), 'segredo-errado-0123')).statusCode).toBe(401);
    const noSig = await app.inject({ method: 'POST', url: store.webhookPath, headers: { 'content-type': 'application/json' }, payload: '{}' });
    expect(noSig.statusCode).toBe(401);
    expect((await req(app, 'GET', '/api/ticket-stores', org)).json().stores[0].lastEventAt).toBeNull();
    // "Enviar notificação de teste" do Shopify: um aviso qualquer, com a assinatura certa.
    expect((await hook(app, store.id, 'products/update', { id: 1 })).json()).toEqual({ ok: true, ignored: 'topic' });
    expect((await req(app, 'GET', '/api/ticket-stores', org)).json().stores[0]).toMatchObject({ lastTopic: 'products/update', tournaments: 1 });
    expect((await req(app, 'GET', '/api/ticket-stores', org)).json().stores[0].lastEventAt).toBeTruthy();
    // A loja em uso não é apagada.
    expect((await req(app, 'DELETE', `/api/ticket-stores/${store.id}`, org)).json().errorCode).toBe('ticketStoreInUse');
    // O que a loja vende e não é ingresso não é guardado.
    expect((await hook(app, store.id, 'orders/paid', order({ product: 1234, variant: 5678 }))).json()).toEqual({ ok: true, tickets: 0 });
    expect(db.prepare('SELECT COUNT(*) AS n FROM tickets').get()).toEqual({ n: 0 });
  });
});

describe('ingressos: torneio com ingresso', () => {
  it('o formulário: o link do produto é consultado na loja; a loja tem de ser de quem salva', async () => {
    const { db, app, shop } = setup();
    const { org, store, t } = await ticketed(app, db);
    const seen = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(seen.ticket).toEqual({ title: 'Ingresso Torneio do Café', url: `https://${DOMAIN}/products/ingresso-torneio`, store: 'Café com One Piece', online: true, pix: null });
    expect(seen).toMatchObject({ ticketStoreId: store.id, ticketProduct: `https://${DOMAIN}/products/ingresso-torneio` });
    // Para quem não gerencia, a loja não aparece no formulário (o id dela é o endereço do aviso).
    const player = login(db);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, player)).json()).toMatchObject({ ticketStoreId: null, ticketProduct: null, ticket: { online: true } });
    expect((await req(app, 'GET', '/api/tournaments', player)).json().tournaments[0].ticketed).toBe(true);

    const base = { name: 'Torneio do Café', format: 'egb', structure: 'swiss', ticketed: true, ticketStoreId: store.id };
    const put = (body: object, who = org) => req(app, 'PUT', `/api/tournaments/${t.id}`, who, body);
    // Salvar sem mexer no produto não consulta a loja de novo.
    const calls = shop.calls.length;
    expect((await put({ ...base, ticketProduct: `https://${DOMAIN}/products/ingresso-torneio` })).statusCode).toBe(200);
    expect(shop.calls.length).toBe(calls);
    expect((await put({ ...base, ticketProduct: '' })).json().errorCode).toBe('ticketProductRequired');
    expect((await put({ ...base, ticketProduct: 'https://outra-loja.com/products/ingresso-torneio' })).json().errorCode).toBe('ticketProductOtherStore');
    expect((await put({ ...base, ticketProduct: `https://${DOMAIN}/products/nao-existe` })).json().errorCode).toBe('ticketProductNotFound');
    expect((await put({ ...base, ticketProduct: 'isto não é um link' })).json().errorCode).toBe('ticketProductInvalid');
    // Número da variante: vale sem consultar a loja (para a loja com senha, por exemplo).
    expect((await put({ ...base, ticketProduct: '44556677889900' })).json()).toMatchObject({ ticket: { title: null, url: null, online: true }, ticketProduct: '44556677889900' });
    // Loja de outro organizador não serve.
    const other = login(db, 'organizer');
    const theirs = (await req(app, 'POST', '/api/ticket-stores', other, { name: 'Outra', domain: 'outra-loja.com' })).json();
    expect((await put({ ...base, ticketStoreId: theirs.id, ticketProduct: '44556677889900' })).json().errorCode).toBe('ticketStoreNotFound');
    // O admin que edita o torneio de outro mantém a loja que já estava.
    const admin = login(db, 'admin');
    expect((await put({ ...base, ticketProduct: '44556677889900', name: 'Torneio do Café II' }, admin)).json()).toMatchObject({ name: 'Torneio do Café II', ticketStoreId: store.id });
    // Com ingresso e sem loja: só a lista de convidados. Sem ingresso: volta a ser aberto.
    expect((await put({ ...base, ticketStoreId: null })).json()).toMatchObject({ ticket: { online: false, store: null }, ticketStoreId: null });
    expect((await put({ ...base, ticketed: false })).json()).toMatchObject({ ticket: null, myTicket: null, lobbyAllowed: true });
  });

  it('compra pelo link do site: o ingresso cai na conta e libera a inscrição', async () => {
    const { db, app } = setup();
    const { store, t } = await ticketed(app, db);
    const zoro = login(db);
    expect((await register(app, t.id, zoro)).json().errorCode).toBe('ticketRequired');
    expect(await myTicket(app, t.id)).toEqual({ has: false, guest: false, spare: [], buyUrl: null, pixKey: null, pix: null, organizer: false });
    const mine = await myTicket(app, t.id, zoro);
    expect(mine).toMatchObject({ has: false, guest: false, spare: [] });
    // O link abre o checkout da loja com a variante do ingresso e leva a conta de quem compra.
    const url = new URL(mine.buyUrl);
    expect(`${url.origin}${url.pathname}`).toBe(`https://${DOMAIN}/cart/7002:1`);
    const token = url.searchParams.get(`attributes[${ACCOUNT_ATTRIBUTE}]`)!;
    expect(token.startsWith(`${zoro.id}.`)).toBe(true);

    // O pedido é pago com outro e-mail: vale o código da conta.
    const paid = order({ email: 'outro-email@example.com', token });
    expect((await hook(app, store.id, 'orders/paid', paid)).json()).toEqual({ ok: true, tickets: 1 });
    // O Shopify reenvia o aviso: nada dobra.
    expect((await hook(app, store.id, 'orders/paid', paid)).json()).toEqual({ ok: true, tickets: 0 });
    expect(await myTicket(app, t.id, zoro)).toMatchObject({ has: true, guest: false, spare: [] });

    const detail = (await req(app, 'GET', `/api/tournaments/${t.id}`, zoro)).json();
    expect(detail).toMatchObject({ myTicket: { has: true }, lobbyAllowed: true });
    const ok = await register(app, t.id, zoro);
    expect(ok.statusCode).toBe(200);
    expect(ok.json().me.deckId).toBe('st01-luffy');
    // Trocar de deck não pede outro ingresso.
    expect((await register(app, t.id, zoro, 'st02-kid')).json().me.deckId).toBe('st02-kid');
    expect(db.prepare('SELECT tournament_id FROM tickets').get()).toEqual({ tournament_id: t.id });
    // Cancelar a inscrição antes do início solta o ingresso.
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/register`, zoro)).statusCode).toBe(200);
    expect(db.prepare('SELECT tournament_id FROM tickets').get()).toEqual({ tournament_id: null });
    expect((await register(app, t.id, zoro)).statusCode).toBe(200);

    // Código forjado para a conta de outro: não vale, e o e-mail do pedido não é de ninguém.
    const sanji = login(db);
    await hook(app, store.id, 'orders/paid', order({ email: 'ninguem@example.com', token: `${sanji.id}.assinaturaInventada000` }));
    expect((await myTicket(app, t.id, sanji)).has).toBe(false);
    // Para quem não gerencia nem é Judge, o torneio sai da parte comum: tem de dar o mesmo que o montado só para a conta.
    const full = (app as unknown as { tournamentDetail: (id: string, u: unknown) => unknown }).tournamentDetail;
    for (const who of [zoro, sanji]) {
      expect((await req(app, 'GET', `/api/tournaments/${t.id}`, who)).json()).toEqual(JSON.parse(JSON.stringify(full(t.id, getUser(db, who.id)))));
    }
  });

  it('compra direto na loja: vale o e-mail do pedido, na hora ou no login seguinte', async () => {
    const { db, app } = setup();
    const { store, t } = await ticketed(app, db);
    const nami = login(db);
    await hook(app, store.id, 'orders/paid', order({ email: nami.email.toUpperCase() }));
    expect((await myTicket(app, t.id, nami)).has).toBe(true);

    // Quem ainda não tem conta: o ingresso espera pelo e-mail e entra no primeiro login.
    await hook(app, store.id, 'orders/paid', order({ email: 'usopp@example.com' }));
    const res = await app.inject({ method: 'POST', url: '/api/auth/google', payload: { credential: idToken('g-usopp', 'Usopp@Example.com') } });
    expect(res.statusCode).toBe(200);
    const cookie = String(res.headers['set-cookie']).split(';')[0];
    const usopp = { id: res.json().user.id, email: 'usopp@example.com', headers: { cookie, 'x-deck-owner': 'browser-usopp-0123456789abcdef' } };
    expect((await myTicket(app, t.id, usopp)).has).toBe(true);
    expect((await register(app, t.id, usopp)).statusCode).toBe(200);
  });

  it('dois ingressos no pedido: quem compra fica com um e repassa o código do outro', async () => {
    const { db, app } = setup();
    const { store, t } = await ticketed(app, db);
    const [luffy, chopper, robin] = [login(db), login(db), login(db)];
    await hook(app, store.id, 'orders/paid', order({ email: luffy.email, quantity: 2 }));
    const mine = await myTicket(app, t.id, luffy);
    expect(mine.has).toBe(true);
    expect(mine.spare).toHaveLength(1);
    const code = mine.spare[0] as string;
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

    const redeem = (who: Who, c: string) => req(app, 'POST', `/api/tournaments/${t.id}/ticket/redeem`, who, { code: c });
    expect((await redeem(chopper, 'AAAA-BBBB')).json().errorCode).toBe('ticketCodeInvalid');
    // Quem já tem ingresso não gasta o código: ele é para outra pessoa.
    expect((await redeem(luffy, code)).json().errorCode).toBe('ticketAlreadyHave');
    // Digitado em minúsculas e sem o hífen também vale.
    const ok = await redeem(chopper, code.toLowerCase().replace('-', ' '));
    expect(ok.statusCode).toBe(200);
    expect(ok.json().myTicket).toMatchObject({ has: true, spare: [] });
    expect((await myTicket(app, t.id, luffy)).spare).toEqual([]);
    expect((await redeem(robin, code)).json().errorCode).toBe('ticketCodeInvalid');
    expect((await register(app, t.id, chopper)).statusCode).toBe(200);
    expect((await register(app, t.id, luffy, 'st02-kid')).statusCode).toBe(200);
    expect((await register(app, t.id, robin, 'st03-crocodile')).json().errorCode).toBe('ticketRequired');

    // Outra compra de quem já tem um ingresso livre: os novos ficam todos para repassar.
    const franky = login(db);
    await hook(app, store.id, 'orders/paid', order({ email: franky.email }));
    await hook(app, store.id, 'orders/paid', order({ email: franky.email }));
    expect(await myTicket(app, t.id, franky)).toMatchObject({ has: true, spare: [expect.any(String)] });
  });

  it('comprou com outro e-mail: o organizador vê o código do ingresso sem dono e o passa; não há resgate pelo pedido', async () => {
    let clock = Date.parse('2026-12-01T12:00:00Z');
    const { db, app } = setup(() => clock);
    const { org, store, t } = await ticketed(app, db);
    const [brook, jinbe] = [login(db), login(db)];
    // A compra foi feita com um e-mail que não é de nenhuma conta: o ingresso fica sem dono.
    await hook(app, store.id, 'orders/paid', order({ email: 'email-da-compra@example.com' }));
    expect((await myTicket(app, t.id, brook)).has).toBe(false);
    // O número do pedido e o e-mail de compra de alguém não abrem o ingresso: a rota não existe mais.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/ticket/claim`, brook, { order: '#1', email: 'email-da-compra@example.com' })).statusCode).toBe(404);
    // O organizador confere o pedido na lista dos vendidos e passa o código para a pessoa.
    const view = (await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json();
    expect(view.counts).toMatchObject({ sold: 1, spare: 1 });
    expect(view.tickets[0]).toMatchObject({ state: 'spare', email: 'email-da-compra@example.com', code: expect.stringMatching(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/) });
    const redeem = (who: Who, code: string, tId = t.id) => req(app, 'POST', `/api/tournaments/${tId}/ticket/redeem`, who, { code });
    expect((await redeem(brook, view.tickets[0].code)).json().myTicket.has).toBe(true);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json().tickets[0]).toMatchObject({ state: 'held', code: null });

    // Quem fica chutando códigos é barrado por alguns minutos (o limite é por conta).
    let last = 0;
    // As 8 primeiras erradas respondem 404; a 9ª já é barrada.
    for (let i = 0; i <= REDEEM_ATTEMPTS; i++) last = (await redeem(jinbe, `AAAA-BBB${i + 2}`)).statusCode;
    expect(last).toBe(429);
    clock += 11 * 60_000;
    expect((await redeem(jinbe, 'AAAA-BBBB')).statusCode).toBe(404);

    // Torneio sem ingresso não tem o que resgatar.
    const open = (await req(app, 'POST', '/api/tournaments', login(db, 'organizer'), { name: 'Aberto', format: 'egb', structure: 'swiss' })).json();
    expect((await redeem(brook, 'AAAA-BBBB', open.id)).json().errorCode).toBe('ticketNotRequired');
    expect((await req(app, 'GET', `/api/tournaments/${open.id}/ticket`, brook)).json()).toEqual({ ticket: null, myTicket: null });
  });

  it('reembolso e cancelamento: o ingresso deixa de valer e a inscrição cai antes do início', async () => {
    const { db, app, sent } = setup();
    const { org, store, t } = await ticketed(app, db);
    await subscribe(app, org, 'org-phone');
    const [a, b, c, d] = [login(db), login(db), login(db), login(db)];
    const orders = [a, b, c, d].map((who) => order({ email: who.email }));
    for (const o of orders) await hook(app, store.id, 'orders/paid', o);
    const decks = ['st01-luffy', 'st02-kid', 'st03-crocodile', 'st04-kaido'];
    for (const [i, who] of [a, b, c, d].entries()) expect((await register(app, t.id, who, decks[i])).statusCode).toBe(200);
    const registered = async () => (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().players.map((p: { userId: string }) => p.userId);

    // Reembolso da linha do ingresso de A: a inscrição cai.
    const refund = (o: ReturnType<typeof order>, quantity = 1) => ({ id: 1, order_id: o.id, refund_line_items: [{ line_item_id: o.line_items[0].id, quantity }] });
    expect((await hook(app, store.id, 'refunds/create', refund(orders[0]))).json()).toEqual({ ok: true, revoked: 1 });
    expect(await registered()).not.toContain(a.id);
    expect(await myTicket(app, t.id, a)).toMatchObject({ has: false });
    expect((await register(app, t.id, a)).json().errorCode).toBe('ticketRequired');
    // Reembolso de outro item do pedido (o café) não mexe no ingresso.
    await hook(app, store.id, 'refunds/create', { id: 2, order_id: orders[1].id, refund_line_items: [{ line_item_id: orders[1].line_items[1].id, quantity: 3 }] });
    expect(await registered()).toContain(b.id);
    // Pedido cancelado: todos os ingressos dele caem.
    expect((await hook(app, store.id, 'orders/cancelled', orders[1])).json()).toEqual({ ok: true, revoked: 1 });
    expect(await registered()).not.toContain(b.id);

    // Antes do início, ninguém é avisado: a inscrição caiu sozinha.
    await flush();
    expect(sent).toEqual([]);

    // Depois do início, o reembolso tira o ingresso mas não mexe na chave: o organizador decide.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).statusCode).toBe(200);
    sent.length = 0;
    await hook(app, store.id, 'refunds/create', refund(orders[2]));
    expect(await registered()).toContain(c.id);
    const admin = (await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json();
    expect(admin.counts).toEqual({ sold: 1, used: 1, held: 0, spare: 0, revoked: 3 });
    expect(admin.tickets.map((k: { state: string }) => k.state).sort()).toEqual(['revoked', 'revoked', 'revoked', 'used']);
    // O jogador fica marcado para o organizador (e só para ele e os Judges), que recebe um aviso no celular.
    const cName = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().players.find((p: { userId: string }) => p.userId === c.id).name;
    expect(admin.revokedPlayers).toEqual([{ userId: c.id, name: cName, dropped: false }]);
    const flags = async (who: Who) =>
      Object.fromEntries((await req(app, 'GET', `/api/tournaments/${t.id}`, who)).json().players.map((p: { userId: string; ticketRevoked: boolean }) => [p.userId, p.ticketRevoked]));
    expect(await flags(org)).toEqual({ [c.id]: true, [d.id]: false });
    expect(await flags(d)).toEqual({ [c.id]: false, [d.id]: false });
    await flush();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ endpoint: expect.stringMatching(/org-phone$/), payload: { title: 'Torneio do Café', url: `/?torneio=${t.id}` } });
    expect(sent[0].payload.body).toContain(cName);
    // Tirado pelo organizador, sai da lista dos que esperam a decisão.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/players/${c.id}/drop`, org)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json().revokedPlayers).toEqual([{ userId: c.id, name: cName, dropped: true }]);
  });

  it('reembolso de uma unidade de duas: cai a que ainda não tem dono', async () => {
    const { db, app } = setup();
    const { store, t } = await ticketed(app, db);
    const kid = login(db);
    const paid = order({ email: kid.email, quantity: 2 });
    await hook(app, store.id, 'orders/paid', paid);
    expect((await register(app, t.id, kid)).statusCode).toBe(200);
    await hook(app, store.id, 'refunds/create', { id: 9, order_id: paid.id, refund_line_items: [{ line_item_id: paid.line_items[0].id, quantity: 1 }] });
    expect(await myTicket(app, t.id, kid)).toMatchObject({ has: true, spare: [] });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, kid)).json().me).not.toBeNull();
  });

  it('um ingresso vale uma inscrição: o mesmo produto em dois torneios não dá duas entradas', async () => {
    const { db, app } = setup();
    const { org, store, t } = await ticketed(app, db);
    const second = (
      await req(app, 'POST', '/api/tournaments', org, {
        name: 'Torneio do Café 2',
        format: 'egb',
        structure: 'swiss',
        ticketed: true,
        ticketStoreId: store.id,
        ticketProduct: `https://${DOMAIN}/products/ingresso-torneio`,
      })
    ).json();
    const law = login(db);
    await hook(app, store.id, 'orders/paid', order({ email: law.email }));
    expect((await myTicket(app, second.id, law)).has).toBe(true);
    expect((await register(app, t.id, law)).statusCode).toBe(200);
    expect((await myTicket(app, second.id, law)).has).toBe(false);
    expect((await register(app, second.id, law)).json().errorCode).toBe('ticketRequired');
    // Apagar o primeiro torneio antes de começar devolve o ingresso.
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}`, org)).statusCode).toBe(204);
    expect((await register(app, second.id, law)).statusCode).toBe(200);
  });

  it('lobby e chat: só quem tem ingresso, os inscritos, os Judges e o organizador', async () => {
    const { db, app } = setup();
    const { org, store, t } = await ticketed(app, db);
    const [holder, outsider, judge] = [login(db), login(db), login(db)];
    await hook(app, store.id, 'orders/paid', order({ email: holder.email }));
    const lobby = (who?: Who) => req(app, 'GET', `/api/tournaments/${t.id}/lobby`, who);
    const chat = (who?: Who) => req(app, 'GET', `/api/tournaments/${t.id}/chat`, who);
    expect((await lobby()).statusCode).toBe(401);
    expect((await chat()).statusCode).toBe(401);
    expect((await lobby(outsider)).json().errorCode).toBe('ticketLobbyOnly');
    expect((await chat(outsider)).json().errorCode).toBe('ticketLobbyOnly');
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/chat`, outsider, { text: 'oi' })).statusCode).toBe(403);
    for (const who of [holder, org]) {
      expect((await lobby(who)).statusCode).toBe(200);
      expect((await chat(who)).statusCode).toBe(200);
    }
    // A página do torneio continua aberta, e diz a cada um se o lobby abre.
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`)).json()).toMatchObject({ lobbyAllowed: false, myTicket: { has: false, buyUrl: null } });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, outsider)).json().lobbyAllowed).toBe(false);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, holder)).json().lobbyAllowed).toBe(true);
    // O Judge escolhido pelo organizador entra sem ingresso.
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin Juíza' });
    expect((await lobby(judge)).statusCode).toBe(403);
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin Juíza' })).statusCode).toBe(200);
    expect((await lobby(judge)).statusCode).toBe(200);
    expect((await chat(judge)).statusCode).toBe(200);
    // Quem se inscreveu continua no lobby mesmo depois de o ingresso ser usado; quem escreve são os inscritos.
    expect((await register(app, t.id, holder)).statusCode).toBe(200);
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/chat`, holder, { text: 'cheguei' })).statusCode).toBe(201);
    expect((await lobby(holder)).statusCode).toBe(200);

    // Torneio sem ingresso: o lobby segue aberto a qualquer pessoa.
    const open = (await req(app, 'POST', '/api/tournaments', org, { name: 'Aberto', format: 'egb', structure: 'swiss' })).json();
    expect((await req(app, 'GET', `/api/tournaments/${open.id}/lobby`)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${open.id}/chat`)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${open.id}`)).json()).toMatchObject({ ticket: null, myTicket: null, lobbyAllowed: true });
  });

  it('lista de convidados: entra sem ingresso (e vale sozinha, no torneio com ingresso e sem loja)', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Fechado', format: 'egb', structure: 'swiss', ticketed: true })).json();
    expect(t.ticket).toEqual({ title: null, url: null, store: null, online: false, pix: null });
    const [guest, other] = [login(db), login(db)];
    const guests = (who: Who, emails: string) => req(app, 'PUT', `/api/tournaments/${t.id}/guests`, who, { emails });
    expect((await guests(other, guest.email)).statusCode).toBe(403);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, other)).statusCode).toBe(403);
    expect((await guests(org, 'nada aqui')).json().errorCode).toBe('guestEmailsRequired');
    const added = await guests(org, `${guest.email.toUpperCase()}\nstreamer@example.com, ${guest.email}`);
    expect(added.statusCode).toBe(200);
    expect(added.json().guests.map((g: { email: string }) => g.email)).toEqual([guest.email, 'streamer@example.com']);
    expect(added.json()).toMatchObject({ store: null, counts: { sold: 0 }, tickets: [] });

    expect(await myTicket(app, t.id, guest)).toEqual({ has: true, guest: true, spare: [], buyUrl: null, pixKey: null, pix: null, organizer: false });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, guest)).statusCode).toBe(200);
    expect((await register(app, t.id, other)).json().errorCode).toBe('ticketRequired');
    expect((await register(app, t.id, guest)).statusCode).toBe(200);

    const removed = await req(app, 'DELETE', `/api/tournaments/${t.id}/guests?email=${encodeURIComponent('streamer@example.com')}`, org);
    expect(removed.json().guests).toHaveLength(1);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/guests?email=x@y.z`, org)).statusCode).toBe(404);
  });

  it('convidado com ingresso: a inscrição não gasta o ingresso', async () => {
    const { db, app } = setup();
    const { org, store, t } = await ticketed(app, db);
    const vip = login(db);
    await hook(app, store.id, 'orders/paid', order({ email: vip.email }));
    await req(app, 'PUT', `/api/tournaments/${t.id}/guests`, org, { emails: vip.email });
    expect((await register(app, t.id, vip)).statusCode).toBe(200);
    expect(db.prepare('SELECT tournament_id FROM tickets').get()).toEqual({ tournament_id: null });
    const view = (await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json();
    expect(view.counts).toMatchObject({ sold: 1, used: 0, held: 1 });
    expect(view.tickets[0]).toMatchObject({ state: 'held', code: null, email: vip.email });
    expect(view.store).toMatchObject({ id: store.id, hasSecret: true });
  });
});

describe('ingressos: pagamento por Pix', () => {
  /** PNG mínimo (só a assinatura e um pedaço), como data URL. */
  const PNG = `data:image/png;base64,${Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), randomBytes(64)]).toString('base64')}`;
  const PDF = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n%comprovante\n').toString('base64')}`;

  async function pixTour(app: App, db: DB, over: Record<string, unknown> = {}) {
    const org = login(db, 'organizer');
    const res = await req(app, 'POST', '/api/tournaments', org, {
      name: 'Torneio do Pix',
      format: 'egb',
      structure: 'swiss',
      ticketed: true,
      ticketPixKey: '  pix@organizador.example.com ',
      ticketPixPrice: '25,50',
      ...over,
    });
    expect(res.statusCode).toBe(201);
    return { org, t: res.json() as { id: string } };
  }
  const sendPix = (app: App, tId: string, who: Who, body: object) => req(app, 'POST', `/api/tournaments/${tId}/ticket/pix`, who, body);
  const decide = (app: App, tId: string, who: Who, userId: string, body: object) => req(app, 'POST', `/api/tournaments/${tId}/pix/${userId}`, who, body);

  it('o formulário: a chave Pix e o valor; quem gerencia vê, os outros só o valor (a chave, logados)', async () => {
    const { db, app } = setup();
    const { org, t } = await pixTour(app, db);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json()).toMatchObject({
      ticket: { online: false, store: null, pix: { price: 2550 } },
      ticketPixKey: 'pix@organizador.example.com',
      ticketPixPrice: 2550,
    });
    const player = login(db);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, player)).json()).toMatchObject({ ticketPixKey: null, myTicket: { has: false, pixKey: 'pix@organizador.example.com', pix: null } });
    expect(await myTicket(app, t.id)).toMatchObject({ pixKey: null });

    const put = (body: object) => req(app, 'PUT', `/api/tournaments/${t.id}`, org, { name: 'Torneio do Pix', format: 'egb', structure: 'swiss', ticketed: true, ...body });
    expect((await put({ ticketPixKey: 'ab\ncd' })).json().errorCode).toBe('ticketPixKeyInvalid');
    expect((await put({ ticketPixKey: 'chave-ok', ticketPixPrice: 'vinte' })).json().errorCode).toBe('ticketPixPriceInvalid');
    expect((await put({ ticketPixKey: 'chave-ok', ticketPixPrice: '-3' })).json().errorCode).toBe('ticketPixPriceInvalid');
    expect((await put({ ticketPixKey: 'chave-ok', ticketPixPrice: 'R$ 1.234,00' })).json()).toMatchObject({ ticketPixPrice: 123400 });
    expect((await put({ ticketPixKey: 'chave-ok', ticketPixPrice: '' })).json()).toMatchObject({ ticketPixPrice: null, ticket: { pix: { price: null } } });
    expect((await put({ ticketPixKey: '' })).json().errorCode).toBe('ticketPixKeyInvalid');
    // Sem o Pix (null): volta a ser só a lista de convidados.
    expect((await put({ ticketPixKey: null })).json()).toMatchObject({ ticketPixKey: null, ticket: { pix: null } });
  });

  it('comprovante e chave do jogador: o organizador vê, aprova e o acesso é liberado', async () => {
    const { db, app, sent } = setup();
    const { org, t } = await pixTour(app, db);
    await subscribe(app, org, 'org');
    const zoro = login(db);
    await subscribe(app, zoro, 'zoro');
    expect((await register(app, t.id, zoro)).json().errorCode).toBe('ticketRequired');

    expect((await sendPix(app, t.id, zoro, { receipt: PNG })).json().errorCode).toBe('pixPrizeKeyRequired');
    expect((await sendPix(app, t.id, zoro, { prizeKey: '123.456.789-00' })).json().errorCode).toBe('pixReceiptRequired');
    expect((await sendPix(app, t.id, zoro, { prizeKey: '123.456.789-00', receipt: 'data:text/html;base64,PGgxPm9pPC9oMT4=' })).json().errorCode).toBe('pixReceiptInvalid');
    const sentRes = await sendPix(app, t.id, zoro, { prizeKey: '123.456.789-00', receipt: PNG });
    expect(sentRes.statusCode).toBe(200);
    expect(sentRes.json().myTicket).toMatchObject({ has: false, pix: { status: 'pending', prizeKey: '123.456.789-00', note: null } });
    await flush();
    expect(sent.filter((s) => s.endpoint.endsWith('/org'))).toHaveLength(1);
    // Esperando: ainda não entra.
    expect((await register(app, t.id, zoro)).json().errorCode).toBe('ticketRequired');

    // O organizador vê o pagamento e o comprovante; os outros não.
    const view = (await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json();
    expect(view.pix).toEqual({ key: 'pix@organizador.example.com', price: 2550 });
    expect(view.pixPayments).toEqual([
      expect.objectContaining({ userId: zoro.id, status: 'pending', prizeKey: '123.456.789-00', registered: false, receiptPdf: false, receiptUrl: `/api/tournaments/${t.id}/pix/${zoro.id}/receipt` }),
    ]);
    const img = await req(app, 'GET', view.pixPayments[0].receiptUrl, org);
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(String(img.headers['content-security-policy'])).toContain('sandbox');
    expect(img.rawPayload.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    expect((await req(app, 'GET', view.pixPayments[0].receiptUrl, zoro)).statusCode).toBe(403);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, zoro)).statusCode).toBe(403);
    expect((await decide(app, t.id, zoro, zoro.id, { approve: true })).statusCode).toBe(403);

    const ok = await decide(app, t.id, org, zoro.id, { approve: true });
    expect(ok.json().pixPayments[0]).toMatchObject({ status: 'approved' });
    await flush();
    expect(sent.filter((s) => s.endpoint.endsWith('/zoro'))).toHaveLength(1);
    expect(await myTicket(app, t.id, zoro)).toMatchObject({ has: true, pix: { status: 'approved' } });
    expect((await register(app, t.id, zoro)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json().pixPayments[0]).toMatchObject({ registered: true });

    // Aprovado: o comprovante não muda mais; a chave sim.
    const again = await sendPix(app, t.id, zoro, { prizeKey: 'zoro@example.com', receipt: PDF });
    expect(again.json().myTicket).toMatchObject({ has: true, pix: { status: 'approved', prizeKey: 'zoro@example.com' } });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json().pixPayments[0]).toMatchObject({ receiptPdf: false, prizeKey: 'zoro@example.com' });
  });

  it('recusa com motivo: o jogador manda outro; recusar o aprovado antes do início tira a inscrição', async () => {
    const { db, app } = setup();
    const { org, t } = await pixTour(app, db);
    const nami = login(db);
    await sendPix(app, t.id, nami, { prizeKey: '+55 11 99999-0000', receipt: PNG });
    const no = await decide(app, t.id, org, nami.id, { approve: false, note: '  valor   errado ' });
    expect(no.json().pixPayments[0]).toMatchObject({ status: 'rejected', note: 'valor errado' });
    expect(await myTicket(app, t.id, nami)).toMatchObject({ has: false, pix: { status: 'rejected', note: 'valor errado' } });
    // Recusado: só a chave não basta, precisa de outro comprovante.
    expect((await sendPix(app, t.id, nami, { prizeKey: '+55 11 99999-0000' })).json().errorCode).toBe('pixReceiptRequired');
    const pdf = await sendPix(app, t.id, nami, { prizeKey: '+55 11 99999-0000', receipt: PDF });
    expect(pdf.json().myTicket).toMatchObject({ pix: { status: 'pending', note: null } });
    const file = await req(app, 'GET', `/api/tournaments/${t.id}/pix/${nami.id}/receipt`, org);
    expect(file.headers['content-type']).toBe('application/pdf');
    expect(String(file.headers['content-disposition'])).toMatch(/^attachment/);

    await decide(app, t.id, org, nami.id, { approve: true });
    expect((await register(app, t.id, nami)).statusCode).toBe(200);
    await decide(app, t.id, org, nami.id, { approve: false });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, nami)).json().me).toBeNull();

    // Depois do início, o aprovado não é desfeito por aqui.
    await decide(app, t.id, org, nami.id, { approve: true });
    expect((await register(app, t.id, nami)).statusCode).toBe(200);
    const luffy = login(db);
    await sendPix(app, t.id, luffy, { prizeKey: 'luffy-chave', receipt: PNG });
    await decide(app, t.id, org, luffy.id, { approve: true });
    expect((await register(app, t.id, luffy)).statusCode).toBe(200);
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/start`, org)).statusCode).toBe(200);
    expect((await decide(app, t.id, org, nami.id, { approve: false })).json().errorCode).toBe('pixApprovedStarted');
  });

  it('o organizador se inscreve no próprio torneio sem ingresso; outro organizador ou o admin, não', async () => {
    const { db, app } = setup();
    const { org, t } = await pixTour(app, db);
    expect(await myTicket(app, t.id, org)).toMatchObject({ has: true, organizer: true, pix: null });
    expect((await register(app, t.id, org)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/tickets`, org)).json().pixPayments).toEqual([]);
    // Só quem criou o torneio: o admin que o gerencia e outro organizador pagam como todo mundo.
    for (const who of [login(db, 'admin'), login(db, 'organizer')]) {
      expect(await myTicket(app, t.id, who)).toMatchObject({ has: false, organizer: false });
      expect((await register(app, t.id, who)).json().errorCode).toBe('ticketRequired');
    }

    // No torneio da loja, o organizador também entra sem gastar ingresso.
    const shop = await ticketed(app, db);
    expect((await register(app, shop.t.id, shop.org)).statusCode).toBe(200);
    expect(db.prepare('SELECT COUNT(*) AS n FROM tickets').get()).toEqual({ n: 0 });
  });

  it('torneio sem Pix não recebe comprovante', async () => {
    const { db, app } = setup();
    const { t } = await pixTour(app, db, { ticketPixKey: null });
    const usopp = login(db);
    expect((await sendPix(app, t.id, usopp, { prizeKey: 'usopp-chave', receipt: PNG })).json().errorCode).toBe('pixNotAccepted');
  });
});
