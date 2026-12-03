import { actingPlayer, type Action, applyAction, type CardData, chooseSimpleBotAction as chooseBotAction, createGame, type DeckList } from '@gumgum/engine';
import { generateKeyPairSync, type KeyObject, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { googleKeyStore, verifyGoogleIdToken } from '../src/auth/google';
import { safeNext } from '../src/auth/routes';
import { accountOwnerKey } from '../src/auth/store';
import { getCards, openDb } from '../src/db';
import { seed } from '../src/seed';
import { ensurePlayer } from '../src/stats/store';

const luffy = JSON.parse(readFileSync(join(__dirname, '../../../data/decks/st01-luffy.json'), 'utf8'));

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const BROWSER = { 'x-deck-owner': 'browser-0123456789abcdef' };
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const keys = async (kid: string) => (kid === 'k1' ? publicKey : null);

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
function idToken(claims: Record<string, unknown> = {}, opts: { kid?: string; key?: KeyObject } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', kid: opts.kid ?? 'k1', typ: 'JWT' });
  const body = b64({
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    sub: '1001',
    email: 'nami@example.com',
    email_verified: true,
    name: 'Nami',
    picture: 'https://example.test/nami.png',
    iat: now,
    exp: now + 3600,
    ...claims,
  });
  const sig = sign('RSA-SHA256', Buffer.from(`${head}.${body}`), opts.key ?? privateKey).toString('base64url');
  return `${head}.${body}.${sig}`;
}

function setup(clientId: string | null = CLIENT_ID, adminEmails: string[] = []) {
  const db = openDb(':memory:');
  seed(db);
  return { db, app: buildApp(db, { server: { cardImages: true, googleClientId: clientId, adminEmails }, googleKeys: keys }) };
}
const app = (clientId?: string | null) => setup(clientId).app;

type App = ReturnType<typeof app>;
async function login(a: App, claims: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  const res = await a.inject({ method: 'POST', url: '/api/auth/google', headers, payload: { credential: idToken(claims) } });
  const cookie = /gg_session=([^;]*)/.exec(String(res.headers['set-cookie']))?.[1];
  return { res, cookie: { cookie: `gg_session=${cookie}` } };
}

describe('ID token do Google', () => {
  it('aceita um token válido', async () => {
    expect(await verifyGoogleIdToken(idToken(), CLIENT_ID, keys)).toEqual({
      sub: '1001',
      email: 'nami@example.com',
      emailVerified: true,
      name: 'Nami',
      picture: 'https://example.test/nami.png',
    });
  });

  it('recusa assinatura, emissor, público, validade e chave errados', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    const bad = (t: string) => expect(verifyGoogleIdToken(t, CLIENT_ID, keys)).rejects.toThrow();
    await bad(idToken({}, { key: other }));
    await bad(idToken({ iss: 'https://evil.example' }));
    await bad(idToken({ aud: 'outro-site' }));
    await bad(idToken({ exp: Math.floor(Date.now() / 1000) - 600 }));
    await bad(idToken({}, { kid: 'k2' }));
    await bad(idToken({ sub: '' }));
    await bad('nao.e.jwt');
    const [h, p] = idToken().split('.');
    await bad(`${h}.${p}.`);
  });

  it('guarda as chaves do Google e busca de novo quando aparece um kid novo', async () => {
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1' };
    let calls = 0;
    const fakeFetch = (async () => {
      calls++;
      return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'cache-control': 'public, max-age=600' } });
    }) as typeof fetch;
    const store = googleKeyStore(fakeFetch, 'https://example.test/certs');
    expect(await store('k1')).not.toBeNull();
    expect(await store('k1')).not.toBeNull();
    expect(calls).toBe(1);
    expect(await verifyGoogleIdToken(idToken(), CLIENT_ID, store)).toMatchObject({ sub: '1001' });
  });
});

describe('login e sessão', () => {
  it('expõe o Client ID e desliga o login sem ele', async () => {
    expect((await app().inject('/api/config')).json().googleClientId).toBe(CLIENT_ID);
    const off = app(null);
    expect((await off.inject('/api/config')).json().googleClientId).toBeNull();
    expect((await login(off)).res.statusCode).toBe(503);
  });

  it('abre a sessão em cookie httpOnly e sai', async () => {
    const a = app();
    expect((await a.inject('/api/auth/me')).json()).toEqual({ user: null });
    const { res, cookie } = await login(a);
    expect(res.statusCode).toBe(200);
    expect(String(res.headers['set-cookie'])).toMatch(/HttpOnly; SameSite=Lax/);
    const me = (await a.inject({ url: '/api/auth/me', headers: cookie })).json().user;
    expect(me).toMatchObject({ name: 'Nami', email: 'nami@example.com' });

    // Segundo login da mesma conta Google: mesmo usuário, dados atualizados.
    const again = await login(a, { name: 'Nami Navegadora' });
    expect(again.res.json().user).toMatchObject({ id: me.id, name: 'Nami Navegadora' });

    expect((await a.inject({ method: 'POST', url: '/api/auth/logout', headers: cookie })).statusCode).toBe(204);
    expect((await a.inject({ url: '/api/auth/me', headers: cookie })).json()).toEqual({ user: null });
    expect((await a.inject({ url: '/api/auth/me', headers: { cookie: 'gg_session=inventado' } })).json()).toEqual({ user: null });
  });

  it('recusa token inválido', async () => {
    const a = app();
    expect((await login(a, { aud: 'outro-site' })).res.statusCode).toBe(401);
    expect((await a.inject({ method: 'POST', url: '/api/auth/google', payload: {} })).statusCode).toBe(400);
  });

  it('decks da conta valem em qualquer navegador', async () => {
    const a = app();
    const { cookie } = await login(a);
    const created = await a.inject({ method: 'POST', url: '/api/decks', headers: cookie, payload: { name: 'Conta', leader: 'ST01-001', cards: luffy.cards } });
    expect(created.statusCode).toBe(201);
    const id = created.json().id;

    // Outro navegador, mesma conta (novo login): continua dono.
    const other = await login(a, {}, { 'x-deck-owner': 'outro-navegador-0123456789' });
    const decks = (await a.inject({ url: '/api/decks', headers: other.cookie })).json();
    expect(decks.find((d: { id: string }) => d.id === id).mine).toBe(true);
    // Sem login, o deck é da comunidade.
    expect((await a.inject({ method: 'DELETE', url: `/api/decks/${id}`, headers: BROWSER })).statusCode).toBe(403);
    // Outra conta Google também não pode.
    const zoro = await login(a, { sub: '2002', name: 'Zoro' });
    expect((await a.inject({ method: 'DELETE', url: `/api/decks/${id}`, headers: zoro.cookie })).statusCode).toBe(403);
    expect((await a.inject({ method: 'DELETE', url: `/api/decks/${id}`, headers: other.cookie })).statusCode).toBe(204);
  });

  it('o login leva para a conta os decks e o perfil criados no navegador', async () => {
    const a = app();
    const deck = (
      await a.inject({ method: 'POST', url: '/api/decks', headers: BROWSER, payload: { name: 'Anônimo', leader: 'ST01-001', cards: luffy.cards } })
    ).json();
    await a.inject({ method: 'PUT', url: '/api/players/me', headers: BROWSER, payload: { name: 'Gata Ladra' } });

    const { res, cookie } = await login(a, {}, BROWSER);
    expect(res.json().claimedDecks).toBe(1);
    const decks = (await a.inject({ url: '/api/decks', headers: cookie })).json();
    expect(decks.find((d: { id: string }) => d.id === deck.id).mine).toBe(true);
    expect((await a.inject({ url: '/api/players/me', headers: cookie })).json()).toMatchObject({ name: 'Gata Ladra' });

    // Depois do login, o código do navegador sozinho não edita mais o deck.
    expect((await a.inject({ method: 'DELETE', url: `/api/decks/${deck.id}`, headers: BROWSER })).statusCode).toBe(403);
    expect((await a.inject({ url: '/api/players/me', headers: BROWSER })).json()).toBeNull();
  });

  it('se a conta já tem perfil, as partidas do navegador passam para ele', async () => {
    const { db, app: a } = setup();
    const { cookie } = await login(a);
    await a.inject({ method: 'PUT', url: '/api/players/me', headers: cookie, payload: { name: 'Nami' } });
    const before = (await a.inject({ url: '/api/players/me', headers: cookie })).json();

    // Uma partida contra o bot jogada sem login.
    const decks = [luffy, luffy] as [DeckList, DeckList];
    const cards = getCards(db, [luffy.leader, ...luffy.cards.map((c: { id: string }) => c.id)]) as CardData[];
    let state = createGame({ seed: 7, cards, players: [{ name: 'A', deck: decks[0] }, { name: 'B', deck: decks[1] }] });
    const actions: Action[] = [];
    while (state.phase !== 'gameover' && actions.length < 3000) {
      const act = chooseBotAction(state, actingPlayer(state)!);
      actions.push(act);
      state = applyAction(state, act);
    }
    const saved = await a.inject({ method: 'POST', url: '/api/matches', headers: BROWSER, payload: { mode: 'bot', format: 'egb', seed: 7, decks, actions } });
    expect(saved.statusCode).toBe(200);
    expect((await a.inject({ url: '/api/stats?mine=1', headers: BROWSER })).json().summary.games).toBe(1);

    await login(a, {}, BROWSER);
    expect((await a.inject({ url: '/api/players/me', headers: cookie })).json()).toMatchObject({ id: before.id, name: 'Nami' });
    expect((await a.inject({ url: '/api/stats?mine=1', headers: cookie })).json().summary.games).toBe(1);
    expect((db.prepare('SELECT COUNT(*) AS n FROM players').get() as { n: number }).n).toBe(1);
  });
});

describe('login por redirecionamento (sem popup)', () => {
  const NONCE = 'nonce-0123456789abcdef';
  const loginCookie = (o: Record<string, unknown>) => `gg_login=${Buffer.from(JSON.stringify(o)).toString('base64url')}`;
  const post = (a: App, form: Record<string, string>, cookie = '', proto = 'http') =>
    a.inject({
      method: 'POST',
      url: '/api/auth/google/redirect',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie, 'x-forwarded-proto': proto },
      payload: new URLSearchParams(form).toString(),
    });
  const cookies = (res: { headers: Record<string, unknown> }) => ([] as string[]).concat((res.headers['set-cookie'] as string | string[]) ?? []);
  const result = (res: { headers: Record<string, unknown> }) => {
    const c = cookies(res).find((x) => x.startsWith('gg_login_result='))!;
    return JSON.parse(decodeURIComponent(c.split(';')[0].slice('gg_login_result='.length)));
  };
  const session = (res: { headers: Record<string, unknown> }) => /gg_session=([^;]+)/.exec(cookies(res).join('\n'))?.[1];

  it('abre a sessão, traz os decks do navegador e volta para a página de onde saiu', async () => {
    const a = app();
    await a.inject({ method: 'POST', url: '/api/decks', headers: BROWSER, payload: { name: 'Anônimo', leader: 'ST01-001', cards: luffy.cards } });
    const res = await post(
      a,
      { credential: idToken({ nonce: NONCE }), g_csrf_token: 'x' },
      loginCookie({ n: NONCE, next: '/torneios/t-1?aba=lista', o: BROWSER['x-deck-owner'] }),
      'https',
    );
    expect(res.statusCode).toBe(303);
    expect(res.headers.location).toBe('/torneios/t-1?aba=lista');
    expect(result(res)).toEqual({ decks: 1 });
    expect(cookies(res).find((c) => c.startsWith('gg_session='))).toMatch(/HttpOnly; SameSite=Lax; Secure/);
    expect(cookies(res).find((c) => c.startsWith('gg_login='))).toMatch(/Max-Age=0/);
    const me = await a.inject({ url: '/api/auth/me', headers: { cookie: `gg_session=${session(res)}` } });
    expect(me.json().user).toMatchObject({ name: 'Nami', email: 'nami@example.com' });
    const decks = (await a.inject({ url: '/api/decks', headers: { cookie: `gg_session=${session(res)}` } })).json();
    expect(decks.some((d: { name: string; mine: boolean }) => d.name === 'Anônimo' && d.mine)).toBe(true);
  });

  it('aceita também o g_csrf_token do Google quando o cookie da página não chegou', async () => {
    const a = app();
    const res = await post(a, { credential: idToken(), g_csrf_token: 'csrf-1' }, 'g_csrf_token=csrf-1');
    expect(result(res)).toEqual({ decks: 0 });
    expect(res.headers.location).toBe('/');
    expect(session(res)).toBeTruthy();
  });

  it('recusa login forjado: sem nonce nem g_csrf_token que batam', async () => {
    const a = app();
    for (const [form, cookie] of [
      [{ credential: idToken({ nonce: 'outro-nonce-0123456789' }) }, loginCookie({ n: NONCE, next: '/amigos' })],
      [{ credential: idToken(), g_csrf_token: 'a' }, 'g_csrf_token=b'],
      [{ credential: idToken(), g_csrf_token: 'a' }, ''],
    ] as const) {
      const res = await post(a, form, cookie);
      expect(res.statusCode).toBe(303);
      expect(result(res)).toMatchObject({ errorCode: 'loginCsrf' });
      expect(session(res)).toBeUndefined();
    }
  });

  it('token inválido ou ausente volta com o erro, sem sessão', async () => {
    const a = app();
    const bad = await post(a, { credential: idToken({ aud: 'outro-site', nonce: NONCE }) }, loginCookie({ n: NONCE, next: '/decks' }));
    expect(bad.headers.location).toBe('/decks');
    expect(result(bad)).toMatchObject({ errorCode: 'googleTokenBadAudience' });
    expect(session(bad)).toBeUndefined();
    expect(result(await post(a, {}, loginCookie({ n: NONCE })))).toMatchObject({ errorCode: 'googleCredentialMissing' });
    expect(result(await post(app(null), { credential: idToken({ nonce: NONCE }) }, loginCookie({ n: NONCE })))).toMatchObject({ errorCode: 'googleLoginOff' });
  });

  it('só volta para páginas do próprio site', async () => {
    for (const next of ['https://evil.example/', '//evil.example', '/\\evil.example', '/api/auth/me', 'amigos', '/a\nb']) {
      expect(safeNext(next)).toBe('/');
    }
    expect(safeNext('/liga?x=1#topo')).toBe('/liga?x=1#topo');
    const res = await post(app(), { credential: idToken({ nonce: NONCE }) }, loginCookie({ n: NONCE, next: '//evil.example' }));
    expect(res.headers.location).toBe('/');
  });
});

describe('perfis (player, streamer, admin)', () => {
  it('ADMIN_EMAILS vira admin ao entrar; o admin muda os perfis dos outros', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const admin = await login(a, {});
    expect(admin.res.json().user.role).toBe('admin');
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    expect(zoro.res.json().user.role).toBe('player');
    const zoroId = zoro.res.json().user.id;

    // Quem não é admin não vê nem muda perfis.
    expect((await a.inject({ url: '/api/admin/users' })).statusCode).toBe(401);
    expect((await a.inject({ url: '/api/admin/users', headers: zoro.cookie })).statusCode).toBe(403);

    const list = (await a.inject({ url: '/api/admin/users?q=zor', headers: admin.cookie })).json();
    expect(list.map((u: { email: string }) => u.email)).toEqual(['zoro@example.com']);
    const put = (id: string, role: string, headers = admin.cookie) =>
      a.inject({ method: 'PUT', url: `/api/admin/users/${id}/role`, headers, payload: { role } });
    expect((await put(zoroId, 'chef')).statusCode).toBe(400);
    expect((await put('u-nope', 'streamer')).statusCode).toBe(404);
    expect((await put(admin.res.json().user.id, 'player')).statusCode).toBe(409);
    expect((await put(zoroId, 'streamer', zoro.cookie)).statusCode).toBe(403);
    expect((await put(zoroId, 'streamer')).json().role).toBe('streamer');
    expect((await a.inject({ url: '/api/auth/me', headers: zoro.cookie })).json().user.role).toBe('streamer');
    // Admins e streamers aparecem primeiro na lista.
    const all = (await a.inject({ url: '/api/admin/users', headers: admin.cookie })).json();
    expect(all.map((u: { role: string }) => u.role)).toEqual(['admin', 'streamer']);
  });

  it('a tela de perfis mostra o apelido e busca por ele (o padrão "Pirata XXXX" também, com ou sem espaço)', async () => {
    const { app: a, db } = setup(CLIENT_ID, ['nami@example.com']);
    const admin = await login(a, {});
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const usopp = await login(a, { sub: '2003', email: 'usopp@example.com', name: 'Usopp' });
    const rename = (who: { cookie: Record<string, string> }, name: string) =>
      a.inject({ method: 'PUT', url: '/api/players/me', headers: who.cookie, payload: { name } });
    expect((await rename(zoro, 'Caçador de Piratas')).statusCode).toBe(200);
    // O apelido padrão nasce com o perfil de jogador (na primeira partida).
    const pirate = ensurePlayer(db, accountOwnerKey(usopp.res.json().user.id)).name;
    expect(pirate).toMatch(/^Pirata [0-9A-F]{4}$/);

    const search = async (q: string) =>
      (await a.inject({ url: `/api/admin/users?q=${encodeURIComponent(q)}`, headers: admin.cookie })).json() as Array<{ email: string; nickname: string | null }>;
    expect((await search('caçador')).map((u) => [u.email, u.nickname])).toEqual([['zoro@example.com', 'Caçador de Piratas']]);
    expect((await search(pirate)).map((u) => u.email)).toEqual(['usopp@example.com']);
    expect((await search(pirate.replace(' ', '').toLowerCase())).map((u) => u.email)).toEqual(['usopp@example.com']);
    // Sem perfil de jogador ainda: sem apelido.
    expect((await search('nami')).map((u) => u.nickname)).toEqual([null]);
  });

  it('Time: marca à parte do perfil e do plano, só o Dev dá e tira', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const admin = await login(a, {});
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const zoroId = zoro.res.json().user.id;
    expect(zoro.res.json().user.team).toBe(false);
    const put = (id: string, team: unknown, headers = admin.cookie) => a.inject({ method: 'PUT', url: `/api/admin/users/${id}/team`, headers, payload: { team } });
    expect((await put(zoroId, true, zoro.cookie)).statusCode).toBe(403);
    // Admin não basta: a marca é do Dev.
    expect((await put(zoroId, true)).json()).toMatchObject({ errorCode: 'devOnly' });
    expect((await a.inject({ url: '/api/auth/me', headers: zoro.cookie })).json().user.team).toBe(false);
    await a.inject({ method: 'PUT', url: `/api/admin/users/${admin.res.json().user.id}/role`, headers: admin.cookie, payload: { role: 'dev' } });
    expect((await put(zoroId, 'sim')).statusCode).toBe(400);
    expect((await put('u-nope', true)).statusCode).toBe(404);
    expect((await put(zoroId, true)).json()).toMatchObject({ id: zoroId, role: 'player', team: true });
    expect((await a.inject({ url: '/api/auth/me', headers: zoro.cookie })).json().user.team).toBe(true);
    // Mudar o perfil não tira do Time; quem é do Time vem antes dos outros jogadores na lista.
    await a.inject({ method: 'PUT', url: `/api/admin/users/${zoroId}/role`, headers: admin.cookie, payload: { role: 'streamer' } });
    const list = (await a.inject({ url: '/api/admin/users', headers: admin.cookie })).json();
    expect(list.find((u: { id: string }) => u.id === zoroId)).toMatchObject({ role: 'streamer', team: true });
    expect((await put(zoroId, false)).json().team).toBe(false);
  });

  it('Dev: o admin só muda o próprio perfil para Dev; o Dev é admin e não volta a admin ao entrar', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const nami = await login(a, {});
    const namiId = nami.res.json().user.id;
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const put = (id: string, role: string, headers = nami.cookie) =>
      a.inject({ method: 'PUT', url: `/api/admin/users/${id}/role`, headers, payload: { role } });
    // A si mesmo, só a promoção para Dev (nunca uma demoção).
    expect((await put(namiId, 'streamer')).statusCode).toBe(409);
    expect((await put(namiId, 'dev')).json().role).toBe('dev');
    expect((await put(namiId, 'admin')).statusCode).toBe(409);
    // O Dev tem os poderes do admin e ADMIN_EMAILS não o rebaixa no próximo login.
    expect((await put(zoro.res.json().user.id, 'organizer')).json().role).toBe('organizer');
    const again = await login(a, {});
    expect(again.res.json().user.role).toBe('dev');
    const all = (await a.inject({ url: '/api/admin/users', headers: again.cookie })).json();
    expect(all.map((u: { role: string }) => u.role)).toEqual(['dev', 'organizer']);
  });

  it('admin e dev renomeiam decks de outros jogadores; o player não', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const nami = await login(a, {});
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const usopp = await login(a, { sub: '3003', email: 'usopp@example.com', name: 'Usopp' });
    const deck = (await a.inject({ method: 'POST', url: '/api/decks', headers: zoro.cookie, payload: { name: 'Santoryu', leader: 'ST01-001', cards: luffy.cards } })).json();
    const rename = (name: unknown, headers: Record<string, string>, id = deck.id) =>
      a.inject({ method: 'PUT', url: `/api/decks/${id}/name`, headers, payload: { name } });

    // Outro jogador (ou um navegador sem login) não renomeia; deck pronto ninguém renomeia.
    expect((await rename('Roubado', usopp.cookie)).statusCode).toBe(403);
    expect((await rename('Roubado', BROWSER)).statusCode).toBe(403);
    expect((await rename('Luffy', nami.cookie, 'st01-luffy')).statusCode).toBe(403);
    expect((await rename('   ', nami.cookie)).statusCode).toBe(400);

    // O admin renomeia: o deck continua do Zoro, com as mesmas cartas.
    const renamed = await rename('  Zoro Santoryu  ', nami.cookie);
    expect(renamed.json()).toMatchObject({ name: 'Zoro Santoryu', mine: false, size: 50 });
    const full = (await a.inject({ url: `/api/decks/${deck.id}`, headers: zoro.cookie })).json();
    expect(full.deck).toMatchObject({ name: 'Zoro Santoryu', mine: true });
    expect(full.summary.size).toBe(50);
    // O admin continua sem poder mudar as cartas.
    expect((await a.inject({ method: 'PUT', url: `/api/decks/${deck.id}`, headers: nami.cookie, payload: { name: 'x', leader: 'ST01-001', cards: [] } })).statusCode).toBe(403);

    // O dono também usa a rota; o Dev tem o mesmo poder do admin.
    expect((await rename('Meu Zoro', zoro.cookie)).json().name).toBe('Meu Zoro');
    await a.inject({ method: 'PUT', url: `/api/admin/users/${nami.res.json().user.id}/role`, headers: nami.cookie, payload: { role: 'dev' } });
    expect((await rename('Zoro (Dev)', nami.cookie)).json().name).toBe('Zoro (Dev)');
  });

  it('admin e dev apagam decks de outros jogadores; o player não; deck pronto ninguém apaga', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const nami = await login(a, {});
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const usopp = await login(a, { sub: '3003', email: 'usopp@example.com', name: 'Usopp' });
    const create = async (name: string) =>
      (await a.inject({ method: 'POST', url: '/api/decks', headers: zoro.cookie, payload: { name, leader: 'ST01-001', cards: luffy.cards } })).json().id as string;
    const del = (id: string, headers: Record<string, string>) => a.inject({ method: 'DELETE', url: `/api/decks/${id}`, headers });
    const exists = async (id: string) => (await a.inject({ url: `/api/decks/${id}` })).statusCode === 200;

    const first = await create('Cópia 1');
    expect((await del(first, usopp.cookie)).statusCode).toBe(403);
    expect((await del(first, BROWSER)).statusCode).toBe(403);
    expect((await del('st01-luffy', nami.cookie)).statusCode).toBe(403);
    expect(await exists(first)).toBe(true);

    // O admin apaga o deck do Zoro.
    expect((await del(first, nami.cookie)).statusCode).toBe(204);
    expect(await exists(first)).toBe(false);

    // O Dev também.
    const second = await create('Cópia 2');
    await a.inject({ method: 'PUT', url: `/api/admin/users/${nami.res.json().user.id}/role`, headers: nami.cookie, payload: { role: 'dev' } });
    expect((await del(second, nami.cookie)).statusCode).toBe(204);
    expect(await exists(second)).toBe(false);
  });

  it('e-mail não verificado pelo Google não vira admin', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const r = await login(a, { email_verified: false });
    expect(r.res.json().user.role).toBe('player');
  });
});

describe('foto da conta', () => {
  // PNG 1×1 de verdade (os primeiros bytes decidem o tipo).
  const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  const png = `data:image/png;base64,${PNG}`;

  it('troca a foto, sobrevive a um novo login e volta para a do Google', async () => {
    const a = app();
    const nami = await login(a);
    const put = (image: unknown, headers = nami.cookie) => a.inject({ method: 'PUT', url: '/api/auth/me/picture', headers, payload: { image } });

    expect((await a.inject({ method: 'PUT', url: '/api/auth/me/picture', payload: { image: png } })).statusCode).toBe(401);
    expect((await put('https://example.test/x.png')).json().errorCode).toBe('pictureInvalid');
    // Data URL que diz ser imagem mas não é (o tipo vem dos bytes).
    expect((await put(`data:image/png;base64,${Buffer.from('<svg onload=alert(1)>').toString('base64')}`)).json().errorCode).toBe('pictureInvalid');
    expect((await put(`data:image/jpeg;base64,${Buffer.alloc(300 * 1024, 0xff).toString('base64')}`)).statusCode).toBe(413);

    const saved = await put(png);
    expect(saved.statusCode).toBe(200);
    const user = saved.json().user;
    expect(user.customPicture).toBe(true);
    expect(user.picture).toMatch(new RegExp(`^/api/users/${user.id}/picture\\?v=\\d+$`));

    const img = await a.inject({ url: user.picture, headers: nami.cookie });
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.rawPayload.equals(Buffer.from(PNG, 'base64'))).toBe(true);
    // Sem sessão ou de outra conta (sem ser admin), a foto não aparece.
    expect((await a.inject({ url: user.picture })).statusCode).toBe(404);
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    expect((await a.inject({ url: user.picture, headers: zoro.cookie })).statusCode).toBe(404);

    // Entrar de novo atualiza a foto do Google, mas a enviada continua valendo.
    const again = await login(a, { picture: 'https://example.test/nami-2.png' });
    expect(again.res.json().user).toMatchObject({ picture: user.picture, customPicture: true });

    // Trocar de novo muda o endereço (o navegador não reaproveita a imagem velha).
    expect((await put(png, again.cookie)).json().user.picture).not.toBe(user.picture);

    const removed = await a.inject({ method: 'DELETE', url: '/api/auth/me/picture', headers: again.cookie });
    expect(removed.json().user).toMatchObject({ picture: 'https://example.test/nami-2.png', customPicture: false });
    expect((await a.inject({ url: user.picture, headers: again.cookie })).statusCode).toBe(404);
  });

  it('o admin vê a foto enviada na tela de perfis', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const admin = await login(a);
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const pic = (await a.inject({ method: 'PUT', url: '/api/auth/me/picture', headers: zoro.cookie, payload: { image: png } })).json().user.picture;
    const list = (await a.inject({ url: '/api/admin/users?q=zor', headers: admin.cookie })).json();
    expect(list[0]).toMatchObject({ picture: pic, customPicture: true });
    expect((await a.inject({ url: pic, headers: admin.cookie })).statusCode).toBe(200);
  });

  it('logo do playmat: só quem transmite (Streamer, Organizador, Admin) envia, só ele (e o admin) vê, e some com o perfil', async () => {
    const { app: a } = setup(CLIENT_ID, ['nami@example.com']);
    const admin = await login(a);
    const zoro = await login(a, { sub: '2002', email: 'zoro@example.com', name: 'Zoro' });
    const zoroId = zoro.res.json().user.id as string;
    const url = '/api/auth/me/playmat-logo';
    const put = (image: unknown, headers: Record<string, string> = zoro.cookie) => a.inject({ method: 'PUT', url, headers, payload: { image } });
    const role = (r: string) => a.inject({ method: 'PUT', url: `/api/admin/users/${zoroId}/role`, headers: admin.cookie, payload: { role: r } });
    const me = async () => (await a.inject({ url: '/api/auth/me', headers: zoro.cookie })).json().user;

    // Sem sessão e com perfil Player: não envia nem tira.
    expect((await a.inject({ method: 'PUT', url, payload: { image: png } })).statusCode).toBe(401);
    expect((await put(png)).json().errorCode).toBe('playmatLogoForbidden');
    expect((await a.inject({ method: 'DELETE', url, headers: zoro.cookie })).statusCode).toBe(403);
    expect(zoro.res.json().user.playmatLogo).toBeNull();

    await role('streamer');
    expect((await put('https://example.test/x.png')).json().errorCode).toBe('pictureInvalid');
    expect((await put(`data:image/png;base64,${Buffer.from('<svg onload=alert(1)>').toString('base64')}`)).json().errorCode).toBe('pictureInvalid');
    expect((await put(`data:image/png;base64,${Buffer.alloc(600 * 1024, 0xff).toString('base64')}`)).statusCode).toBe(413);

    const saved = await put(png);
    expect(saved.statusCode).toBe(200);
    const logo = saved.json().user.playmatLogo as string;
    expect(logo).toMatch(new RegExp(`^/api/users/${zoroId}/playmat-logo\\?v=\\d+$`));
    // A foto da conta não muda com a logo.
    expect(saved.json().user.customPicture).toBe(false);

    const img = await a.inject({ url: logo, headers: zoro.cookie });
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.rawPayload.equals(Buffer.from(PNG, 'base64'))).toBe(true);
    // Só o dono e o admin: sem sessão ou de outra conta, a logo não aparece.
    expect((await a.inject({ url: logo })).statusCode).toBe(404);
    const usopp = await login(a, { sub: '3003', email: 'usopp@example.com', name: 'Usopp' });
    expect((await a.inject({ url: logo, headers: usopp.cookie })).statusCode).toBe(404);
    expect((await a.inject({ url: logo, headers: admin.cookie })).statusCode).toBe(200);

    // Trocar muda o endereço (o navegador não reaproveita a imagem velha).
    const second = (await put(png)).json().user.playmatLogo as string;
    expect(second).not.toBe(logo);

    // Perdeu o perfil: a logo deixa de valer; com o perfil de volta, ela volta.
    await role('player');
    expect((await me()).playmatLogo).toBeNull();
    expect((await a.inject({ url: second, headers: zoro.cookie })).statusCode).toBe(404);
    await role('streamer');
    expect((await me()).playmatLogo).toBe(second);

    const removed = await a.inject({ method: 'DELETE', url, headers: zoro.cookie });
    expect(removed.json().user.playmatLogo).toBeNull();
    expect((await a.inject({ url: second, headers: zoro.cookie })).statusCode).toBe(404);

    // O admin também transmite: pode ter a própria logo.
    expect((await put(png, admin.cookie)).json().user.playmatLogo).toMatch(/\/playmat-logo\?v=\d+$/);
    // O Organizador tem as permissões do Streamer: a logo que o Zoro tirou não volta, mas ele pode enviar outra.
    await role('organizer');
    expect((await me()).playmatLogo).toBeNull();
    expect((await put(png)).json().user.playmatLogo).toMatch(new RegExp(`^/api/users/${zoroId}/playmat-logo\\?v=\\d+$`));
  });
});
