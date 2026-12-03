import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setSupporter, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import { seed } from '../src/seed';
import type { SupporterTier } from '../src/support/tiers';
import { monthStart } from '../src/tournaments/routes';
import { getTournament } from '../src/tournaments/store';

// 2026-10-20 12:00 em Brasília.
const T0 = Date.parse('2026-10-20T15:00:00Z');

function setup() {
  const db = openDb(':memory:');
  seed(db);
  let clock = T0;
  const app = buildApp(db, { server: { cardImages: true, support: { coffeeUrl: 'https://ko-fi.com/x' } }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => clock });
  return { db, app, setClock: (ms: number) => (clock = ms) };
}
type App = ReturnType<typeof buildApp>;

let n = 0;
function login(db: DB, opts: { role?: Role; tier?: SupporterTier } = {}) {
  n++;
  const u = upsertGoogleUser(db, { sub: `st-${n}`, email: `st${n}@example.com`, emailVerified: true, name: `ST${n}`, picture: null });
  if (opts.role) setUserRole(db, u.id, opts.role);
  if (opts.tier) setSupporter(db, u.id, opts.tier, null);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-st${n}-0123456789abcdef` } };
}
const req = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: { headers: Record<string, string> }, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, payload });
const body = (name = 'Copa da Tripulação') => ({ name, format: 'egb', structure: 'swiss' });

describe('torneios: quem organiza', () => {
  it('mês civil em Brasília', () => {
    expect(monthStart(Date.parse('2026-10-20T15:00:00Z'))).toBe('2026-10-01T03:00:00.000Z');
    // 1º de novembro à 01:00 em Brasília: novembro.
    expect(monthStart(Date.parse('2026-11-01T04:00:00Z'))).toBe('2026-11-01T03:00:00.000Z');
    // 31/10 às 23:00 em Brasília (02:00 UTC de 1/11) ainda é outubro.
    expect(monthStart(Date.parse('2026-11-01T02:00:00Z'))).toBe('2026-10-01T03:00:00.000Z');
  });

  it('nenhum plano de apoio cria torneios: só o perfil Organizador e o Admin', async () => {
    const { db, app } = setup();
    for (const tier of ['grumete', 'capitao', 'almirante'] as const) {
      const fan = login(db, { tier });
      expect((await req(app, 'GET', '/api/tournaments', fan)).json()).toMatchObject({ organize: null, canCreate: false });
      const denied = await req(app, 'POST', '/api/tournaments', fan, body());
      expect(denied.statusCode).toBe(403);
      expect(denied.json().error).toMatch(/Organizador/);
    }
  });

  it('Organizador e Admin criam sem limite de torneios, de até 256 jogadores', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    expect((await req(app, 'GET', '/api/tournaments', org)).json().organize).toEqual({ kind: 'role', maxPlayers: 256 });
    for (let i = 0; i < 6; i++) expect((await req(app, 'POST', '/api/tournaments', org, body(`Copa ${i}`))).statusCode).toBe(201);
    expect((await req(app, 'POST', '/api/tournaments', org, { ...body(), maxPlayers: 200 })).json().maxPlayers).toBe(200);
  });
});

describe('prêmio anunciado e lojas patrocinadoras', () => {
  it('só admin anuncia o prêmio e escolhe a loja; ninguém mais marca o torneio do time nem a inscrição antecipada', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    const org = login(db, { role: 'organizer' });
    const almirante = login(db, { tier: 'almirante' });
    const capitao = login(db, { tier: 'capitao' });
    const player = login(db);

    const shop = (await req(app, 'POST', '/api/admin/sponsors', admin, { name: 'Loja do Porto', url: 'https://loja.example', offer: '10% no booster' })).json();
    expect((await req(app, 'POST', '/api/admin/sponsors', org, { name: 'X' })).statusCode).toBe(403);

    // Organizador comum não anuncia prêmio nem escolhe loja.
    const plain = (await req(app, 'POST', '/api/tournaments', org, { ...body('Copa comum'), prize: 'Box', sponsorId: shop.id })).json();
    expect(plain).toMatchObject({ official: false, prize: null, sponsor: null });

    expect((await req(app, 'POST', '/api/tournaments', admin, { ...body(), sponsorId: 'sp-nao-existe' })).statusCode).toBe(400);
    // Os campos do antigo torneio do time são ignorados, mesmo vindos do admin.
    const t = (
      await req(app, 'POST', '/api/tournaments', admin, {
        ...body(),
        official: true,
        priority: true,
        prize: '1 booster box, cortesia da Loja do Porto',
        sponsorId: shop.id,
      })
    ).json();
    expect(t).toMatchObject({ official: false, prize: '1 booster box, cortesia da Loja do Porto' });
    expect(t.sponsor).toMatchObject({ id: shop.id, name: 'Loja do Porto', offer: '10% no booster' });
    expect(t).not.toHaveProperty('priorityUntil');
    expect(t).not.toHaveProperty('priorityOpen');

    // Sem inscrição antecipada: qualquer conta se inscreve desde o início, com ou sem plano.
    const reg = (who: { headers: Record<string, string> }, deckId: string) => req(app, 'POST', `/api/tournaments/${t.id}/register`, who, { deckId });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, player)).json().canRegister).toBe(true);
    expect((await reg(capitao, 'st02-kid')).statusCode).toBe(200);
    expect((await reg(player, 'st03-crocodile')).statusCode).toBe(200);
    const ok = (await reg(almirante, 'st01-luffy')).json();
    // Selo do plano ao lado do nome.
    expect(ok.players.find((p: { userId: string }) => p.userId === almirante.id).supporter).toBe('almirante');

    const list = (await req(app, 'GET', '/api/tournaments')).json().tournaments;
    expect(list.find((x: { id: string }) => x.id === t.id)).toMatchObject({ official: false, private: false, sponsor: { name: 'Loja do Porto' } });

    // Outro organizador edita o próprio torneio sem perder nem ganhar prêmio; o admin troca a loja.
    const edited = (await req(app, 'PUT', `/api/tournaments/${t.id}`, admin, { ...body(), prize: null, sponsorId: null })).json();
    expect(edited).toMatchObject({ prize: null, sponsor: null });
  });

  it('o torneio do time de antes guarda o selo, e a coluna da inscrição antecipada sai do banco', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gg-official-'));
    const path = join(dir, 'gumgum.db');
    try {
      // Banco como estava antes: a coluna `priority_until` e um Torneio da Tripulação com a janela aberta.
      const old = openDb(path);
      const u = upsertGoogleUser(old, { sub: 'old-admin', email: 'old@example.com', emailVerified: true, name: 'Old', picture: null });
      old.exec('ALTER TABLE tournaments ADD COLUMN priority_until TEXT');
      old
        .prepare("INSERT INTO tournaments (id, name, format, structure, organizer_id, official, prize, priority_until) VALUES ('t-old', 'Copa antiga', 'egb', 'swiss', ?, 1, 'Box', '2099-01-01T00:00:00.000Z')")
        .run(u.id);
      old.close();

      const db = openDb(path);
      const cols = (db.prepare('PRAGMA table_info(tournaments)').all() as Array<{ name: string }>).map((c) => c.name);
      expect(cols).not.toContain('priority_until');
      expect(cols).toEqual(expect.arrayContaining(['official', 'private', 'invite_code']));
      expect(getTournament(db, 't-old')).toMatchObject({ name: 'Copa antiga', official: true, prize: 'Box', private: false, inviteCode: null, status: 'registration' });
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('lojas: cadastro, período ativo, lugares do site e logo validado pelos bytes', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    const make = (payload: object) => req(app, 'POST', '/api/admin/sponsors', admin, payload);
    expect((await make({ name: 'L' })).statusCode).toBe(400);
    expect((await make({ name: 'Loja', url: 'javascript:alert(1)' })).statusCode).toBe(400);
    const a = (await make({ name: 'Loja A', placements: ['tournaments', 'home'] })).json();
    await make({ name: 'Loja Futura', startsAt: '2099-01-01' });
    await make({ name: 'Loja Antiga', endsAt: '2020-01-01' });
    const pub = (await req(app, 'GET', '/api/sponsors')).json();
    expect(pub.sponsors.map((s: { name: string }) => s.name)).toEqual(['Loja A']);
    expect((await req(app, 'GET', '/api/sponsors?placement=home')).json().sponsors).toHaveLength(1);
    expect((await req(app, 'GET', '/api/admin/sponsors', admin)).json()).toHaveLength(3);

    const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
    const up = (image: unknown) => req(app, 'PUT', `/api/admin/sponsors/${a.id}/logo`, admin, { image });
    expect((await up(Buffer.from('<svg onload="alert(1)"/>').toString('base64'))).statusCode).toBe(400);
    const withLogo = (await up(`data:image/png;base64,${png.toString('base64')}`)).json();
    expect(withLogo.logoUrl).toMatch(new RegExp(`^/api/sponsors/${a.id}/logo\\?v=1$`));
    const logo = await req(app, 'GET', withLogo.logoUrl);
    expect(logo.headers['content-type']).toBe('image/png');
    expect(logo.headers['x-content-type-options']).toBe('nosniff');
    expect(logo.rawPayload.equals(png)).toBe(true);
    expect((await up(null)).json().logoUrl).toBeNull();
    expect((await req(app, 'DELETE', `/api/admin/sponsors/${a.id}`, admin)).statusCode).toBe(204);
    expect((await req(app, 'GET', '/api/sponsors')).json().sponsors).toHaveLength(0);
  });
});
