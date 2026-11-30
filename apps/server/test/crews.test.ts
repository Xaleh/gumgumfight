import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { CREATE_LIMIT } from '../src/crews/routes';
import { CREW_COLORS, CREW_EMBLEMS, crewBadgeOf, crewStints, isCrewCode, joinCrew, MAX_CREW_LOGO_BYTES, MAX_CREW_MEMBERS } from '../src/crews/store';
import { type DB, openDb } from '../src/db';
import { seed } from '../src/seed';

function setup() {
  let now = Date.parse('2026-11-30T15:00:00Z');
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => now });
  return { db, app, advance: (ms: number) => (now += ms), now: () => now };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, role: Role = 'player'): Who {
  const u = upsertGoogleUser(db, { sub: `crew-${++n}`, email: `c${n}@example.com`, emailVerified: true, name: `Conta Google ${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-crew-${n}-0123456789abcdef` } };
}

const call = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: Who, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, ...(payload ? { payload } : {}) });

const create = async (app: App, who: Who, body: object = {}) => call(app, 'POST', '/api/crews', who, { name: 'Bando do Chapéu', ...body });

// PNG de 1 x 1 (o servidor reconhece o tipo pelos primeiros bytes).
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Bandos: criar, entrar e sair', () => {
  it('exige login e confere o nome, o símbolo e a cor', async () => {
    const { app, db } = setup();
    const a = login(db);
    const anon = await call(app, 'POST', '/api/crews', undefined, { name: 'Bando' });
    expect(anon.statusCode).toBe(401);
    expect(anon.json().errorCode).toBe('crewLoginRequired');

    expect((await create(app, a, { name: 'ab' })).json().errorCode).toBe('crewNameInvalid');
    expect((await create(app, a, { name: 'x'.repeat(25) })).json().errorCode).toBe('crewNameInvalid');
    expect((await create(app, a, { emblem: '🦄' })).json().errorCode).toBe('crewEmblemInvalid');
    expect((await create(app, a, { color: '#ffffff' })).json().errorCode).toBe('crewEmblemInvalid');
    expect((await create(app, a, { description: 'x'.repeat(201) })).json().errorCode).toBe('crewDescriptionTooLong');

    const res = await create(app, a, { name: '  Bando   do Chapéu ', description: 'Só gente boa', emblem: CREW_EMBLEMS[3], color: CREW_COLORS[5] });
    expect(res.statusCode).toBe(201);
    const crew = res.json();
    expect(crew).toMatchObject({ name: 'Bando do Chapéu', description: 'Só gente boa', emblem: CREW_EMBLEMS[3], color: CREW_COLORS[5], logo: null, open: true, mine: true, canManage: true, captainId: a.id });
    expect(crew.id).toMatch(/^c-[0-9a-f]{10}$/);
    expect(isCrewCode(crew.code)).toBe(true);
    expect(crew.members).toHaveLength(1);
    // O nome que aparece é o nome público de jogador, nunca o da conta Google.
    expect(crew.members[0]).toMatchObject({ userId: a.id, captain: true });
    expect(crew.members[0].name).toMatch(/^Pirata /);

    // Uma conta fica em um bando por vez; o nome é único sem contar acentos nem maiúsculas.
    expect((await create(app, a, { name: 'Outro bando' })).json().errorCode).toBe('crewAlreadyIn');
    const b = login(db);
    const taken = await create(app, b, { name: 'bando do chapeu' });
    expect(taken.statusCode).toBe(409);
    expect(taken.json().errorCode).toBe('crewNameTaken');

    const list = (await call(app, 'GET', '/api/crews', a)).json();
    expect(list.mine).toBe(crew.id);
    expect(list.crews).toEqual([expect.objectContaining({ id: crew.id, name: 'Bando do Chapéu', members: 1, open: true })]);
    // A lista não leva o código de convite.
    expect(JSON.stringify(list)).not.toContain(crew.code);
    expect((await call(app, 'GET', '/api/crews?q=chapeu')).json().crews).toHaveLength(1);
    expect((await call(app, 'GET', '/api/crews?q=marinha')).json().crews).toHaveLength(0);
  });

  it('bando aberto entra pela lista; o fechado só com o convite, que só os membros veem', async () => {
    const { app, db } = setup();
    const [a, b, c] = [login(db), login(db), login(db)];
    const open = (await create(app, a)).json();
    expect((await call(app, 'POST', `/api/crews/${open.id}/join`)).statusCode).toBe(401);
    const joined = await call(app, 'POST', `/api/crews/${open.id}/join`, b);
    expect(joined.statusCode).toBe(200);
    expect(joined.json()).toMatchObject({ mine: true, canManage: false, code: open.code });
    expect(joined.json().members.map((m: { userId: string }) => m.userId)).toEqual([a.id, b.id]);
    // Quem já está no bando recebe a página de novo, sem duplicar a entrada.
    expect((await call(app, 'POST', `/api/crews/${open.id}/join`, b)).json().members).toHaveLength(2);

    const closed = (await create(app, c, { name: 'Só convidados', open: false })).json();
    const d = login(db);
    const seen = (await call(app, 'GET', `/api/crews/${closed.id}`, d)).json();
    expect(seen).toMatchObject({ open: false, mine: false, canJoin: true });
    expect(seen.code).toBeUndefined();
    expect((await call(app, 'POST', `/api/crews/${closed.id}/join`, d)).json().errorCode).toBe('crewInviteOnly');
    expect((await call(app, 'POST', `/api/crews/${closed.id}/join`, d, { code: 'ABCDEFGH' })).statusCode).toBe(403);
    // O link do convite mostra o bando antes de entrar.
    expect((await call(app, 'GET', `/api/crews/code/${closed.code.toLowerCase()}`, d)).json()).toMatchObject({ id: closed.id, name: 'Só convidados' });
    expect((await call(app, 'GET', '/api/crews/code/ZZZZZZZZ', d)).json().errorCode).toBe('crewCodeInvalid');
    expect((await call(app, 'POST', `/api/crews/${closed.id}/join`, d, { code: closed.code })).statusCode).toBe(200);
    // Quem já tem bando não entra em outro.
    expect((await call(app, 'POST', `/api/crews/${open.id}/join`, d)).json().errorCode).toBe('crewAlreadyIn');
  });

  it('bando cheio não aceita mais ninguém', async () => {
    const { app, db, now } = setup();
    const a = login(db);
    const crew = (await create(app, a)).json();
    for (let i = 1; i < MAX_CREW_MEMBERS; i++) joinCrew(db, crew.id, login(db).id, now());
    const late = login(db);
    expect((await call(app, 'GET', `/api/crews/${crew.id}`, late)).json()).toMatchObject({ canJoin: false, max: MAX_CREW_MEMBERS });
    const res = await call(app, 'POST', `/api/crews/${crew.id}/join`, late);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ errorCode: 'crewFull', errorParams: { max: MAX_CREW_MEMBERS } });
  });

  it('capitão edita, remove, passa o posto e troca o convite; os outros não', async () => {
    const { app, db } = setup();
    const [a, b, c] = [login(db), login(db), login(db)];
    const crew = (await create(app, a)).json();
    await call(app, 'POST', `/api/crews/${crew.id}/join`, b);
    await call(app, 'POST', `/api/crews/${crew.id}/join`, c);

    for (const [method, url, body] of [
      ['PUT', `/api/crews/${crew.id}`, { name: 'Tomado' }],
      ['DELETE', `/api/crews/${crew.id}/members/${c.id}`, undefined],
      ['PUT', `/api/crews/${crew.id}/captain`, { userId: b.id }],
      ['POST', `/api/crews/${crew.id}/code`, undefined],
      ['PUT', `/api/crews/${crew.id}/logo`, { image: PNG }],
      ['DELETE', `/api/crews/${crew.id}`, undefined],
    ] as const) {
      const res = await call(app, method, url, b, body);
      expect(res.statusCode, url).toBe(403);
      expect(res.json().errorCode).toBe('crewCaptainOnly');
    }

    // Editar só um campo mantém os outros.
    const edited = (await call(app, 'PUT', `/api/crews/${crew.id}`, a, { description: 'Nova descrição', open: false })).json();
    expect(edited).toMatchObject({ name: 'Bando do Chapéu', description: 'Nova descrição', open: false, emblem: crew.emblem });
    // O próprio nome não conta como "já existe".
    expect((await call(app, 'PUT', `/api/crews/${crew.id}`, a, { name: 'BANDO DO CHAPÉU' })).statusCode).toBe(200);

    const renewed = (await call(app, 'POST', `/api/crews/${crew.id}/code`, a)).json().code;
    expect(renewed).not.toBe(crew.code);
    expect((await call(app, 'GET', `/api/crews/code/${crew.code}`)).statusCode).toBe(404);

    expect((await call(app, 'DELETE', `/api/crews/${crew.id}/members/${a.id}`, a)).json().errorCode).toBe('crewCaptainStays');
    const kicked = (await call(app, 'DELETE', `/api/crews/${crew.id}/members/${c.id}`, a)).json();
    expect(kicked.members.map((m: { userId: string }) => m.userId)).toEqual([a.id, b.id]);
    expect((await call(app, 'DELETE', `/api/crews/${crew.id}/members/${c.id}`, a)).json().errorCode).toBe('crewMemberNotFound');

    const passed = (await call(app, 'PUT', `/api/crews/${crew.id}/captain`, a, { userId: b.id })).json();
    expect(passed).toMatchObject({ captainId: b.id, canManage: false });
    expect((await call(app, 'PUT', `/api/crews/${crew.id}`, a, { name: 'De volta' })).statusCode).toBe(403);

    // Admin modera qualquer bando.
    const admin = login(db, 'admin');
    expect((await call(app, 'PUT', `/api/crews/${crew.id}`, admin, { name: 'Nome moderado' })).json()).toMatchObject({ name: 'Nome moderado', canManage: true, mine: false });
    expect((await call(app, 'DELETE', `/api/crews/${crew.id}`, admin)).statusCode).toBe(204);
    expect((await call(app, 'GET', `/api/crews/${crew.id}`)).statusCode).toBe(404);
    expect(crewBadgeOf(db, a.id)).toBeNull();
  });

  it('saída: o posto passa para o membro mais antigo e o último a sair desfaz o bando', async () => {
    const { app, db, advance } = setup();
    const [a, b, c] = [login(db), login(db), login(db)];
    const crew = (await create(app, a)).json();
    advance(1000);
    await call(app, 'POST', `/api/crews/${crew.id}/join`, b);
    advance(1000);
    await call(app, 'POST', `/api/crews/${crew.id}/join`, c);

    expect((await call(app, 'POST', `/api/crews/${crew.id}/leave`, login(db))).json().errorCode).toBe('crewNotMember');
    advance(1000);
    expect((await call(app, 'POST', `/api/crews/${crew.id}/leave`, a)).json()).toEqual({ disbanded: false, captainId: b.id });
    expect((await call(app, 'GET', `/api/crews/${crew.id}`, b)).json()).toMatchObject({ captainId: b.id, canManage: true });
    // Quem saiu pode criar outro; a passagem antiga fica guardada, com fim.
    expect((await create(app, a, { name: 'Recomeço' })).statusCode).toBe(201);
    expect(crewStints(db).filter((s) => s.userId === a.id)).toEqual([
      expect.objectContaining({ crewId: crew.id, to: expect.any(Number) }),
      expect.objectContaining({ to: null }),
    ]);

    expect((await call(app, 'POST', `/api/crews/${crew.id}/leave`, c)).json()).toEqual({ disbanded: false, captainId: b.id });
    expect((await call(app, 'POST', `/api/crews/${crew.id}/leave`, b)).json()).toEqual({ disbanded: true, captainId: null });
    expect((await call(app, 'GET', `/api/crews/${crew.id}`)).statusCode).toBe(404);
    // O nome do bando desfeito fica livre.
    expect((await create(app, b, { name: 'Bando do Chapéu' })).statusCode).toBe(201);
  });

  it('limita quantos bandos uma conta cria por dia', async () => {
    const { app, db, advance } = setup();
    const a = login(db);
    for (let i = 0; i < CREATE_LIMIT; i++) {
      const crew = (await create(app, a, { name: `Bando ${i}` })).json();
      expect((await call(app, 'DELETE', `/api/crews/${crew.id}`, a)).statusCode).toBe(204);
    }
    const blocked = await create(app, a, { name: 'Mais um' });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().errorCode).toBe('crewCreateLimit');
    advance(24 * 60 * 60_000 + 1);
    expect((await create(app, a, { name: 'Mais um' })).statusCode).toBe(201);
  });
});

describe('Bandos: logo e mini logo ao lado do nome', () => {
  it('a logo enviada é pública e some quando o capitão a tira', async () => {
    const { app, db } = setup();
    const a = login(db);
    const crew = (await create(app, a)).json();
    expect((await call(app, 'PUT', `/api/crews/${crew.id}/logo`, a, { image: 'data:image/png;base64,AAAA' })).json().errorCode).toBe('pictureInvalid');
    const big = `data:image/png;base64,${'A'.repeat(Math.ceil(MAX_CREW_LOGO_BYTES / 3) * 4 + 4)}`;
    expect((await call(app, 'PUT', `/api/crews/${crew.id}/logo`, a, { image: big })).statusCode).toBe(413);

    const withLogo = (await call(app, 'PUT', `/api/crews/${crew.id}/logo`, a, { image: PNG })).json();
    expect(withLogo.logo).toMatch(new RegExp(`^/api/crews/${crew.id}/logo\\?v=\\d+$`));
    // Sem login: a logo acompanha o nome dos membros em telas públicas.
    const img = await app.inject({ url: withLogo.logo });
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.headers['x-content-type-options']).toBe('nosniff');
    expect(crewBadgeOf(db, a.id)).toMatchObject({ id: crew.id, logo: withLogo.logo });

    // Trocar a logo muda o endereço (a imagem fica no cache do navegador).
    const again = (await call(app, 'PUT', `/api/crews/${crew.id}/logo`, a, { image: PNG })).json();
    expect(again.logo).not.toBe(withLogo.logo);
    expect((await call(app, 'DELETE', `/api/crews/${crew.id}/logo`, a)).json().logo).toBeNull();
    expect((await app.inject({ url: withLogo.logo })).statusCode).toBe(404);
  });

  it('a mini logo aparece no perfil público, na lista de amigos e no torneio', async () => {
    const { app, db } = setup();
    const [a, b] = [login(db), login(db)];
    const org = login(db, 'organizer');
    const crew = (await create(app, a, { emblem: CREW_EMBLEMS[1], color: CREW_COLORS[2] })).json();
    const badge = { id: crew.id, name: 'Bando do Chapéu', emblem: CREW_EMBLEMS[1], color: CREW_COLORS[2], logo: null };

    const playerId = crew.members[0].playerId;
    expect((await call(app, 'GET', `/api/profiles/${playerId}`)).json().crew).toEqual(badge);
    // Quem esconde o perfil continua no bando, mas a lista não entrega o id do perfil escondido.
    await call(app, 'PUT', '/api/players/me/profile', a, { visible: false });
    expect((await call(app, 'GET', `/api/crews/${crew.id}`, b)).json().members[0]).toMatchObject({ userId: a.id, playerId: null });
    await call(app, 'PUT', '/api/players/me/profile', a, { visible: true });

    const codeB = (await call(app, 'GET', '/api/friends', b)).json().code;
    await call(app, 'POST', '/api/friends/requests', a, { code: codeB });
    await call(app, 'POST', `/api/friends/${a.id}/accept`, b);
    expect((await call(app, 'GET', '/api/friends', b)).json().friends[0]).toMatchObject({ id: a.id, crew: badge });
    expect((await call(app, 'GET', '/api/friends', a)).json().friends[0]).toMatchObject({ id: b.id, crew: null });

    const t = (await call(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'single' })).json();
    await call(app, 'POST', `/api/tournaments/${t.id}/register`, a, { deckId: 'st01-luffy' });
    await call(app, 'POST', `/api/tournaments/${t.id}/register`, b, { deckId: 'st02-kid' });
    const players = (await call(app, 'GET', `/api/tournaments/${t.id}`)).json().players;
    expect(players.find((p: { userId: string }) => p.userId === a.id).crew).toEqual(badge);
    expect(players.find((p: { userId: string }) => p.userId === b.id).crew).toBeNull();

    const view = (await call(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const match = view.rounds[0].matches[0];
    expect([match.p1, match.p2].find((p: { userId: string }) => p.userId === a.id).crew).toEqual(badge);
    expect(view.standings.find((s: { userId: string }) => s.userId === a.id).crew).toEqual(badge);

    // Entrar num bando muda a página do torneio na hora (ela fica em cache enquanto nada muda).
    await call(app, 'POST', `/api/crews/${crew.id}/join`, b);
    const after = (await call(app, 'GET', `/api/tournaments/${t.id}`)).json().players;
    expect(after.find((p: { userId: string }) => p.userId === b.id).crew).toEqual(badge);
  });
});
