// Bandos e liga, fase 2 (roadmap E5): a mini logo na mesa (sala online, replay, Yonko, chat do lobby, kit), o relógio da
// liga (resultado congelado, troféus e avisos) e o bando ligado à liga e aos amigos.

import { createECDH, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { CREW_COLORS, CREW_EMBLEMS } from '../src/crews/store';
import { INVITE_SAME_FRIEND_MS } from '../src/crews/routes';
import { type DB, openDb } from '../src/db';
import { LAST_WEEK_DAYS, type LeagueTickResult } from '../src/leagues/clock';
import { dayOf, dayStart, shiftDay } from '../src/leagues/store';
import type { Lobby } from '../src/online/lobby';
import type { PushPayload } from '../src/push/routes';
import { matchReplay } from '../src/reports/store';
import { seed } from '../src/seed';
import type { YonkoTables } from '../src/yonko/routes';

type Sent = { endpoint: string; payload: PushPayload };

function setup(start = Date.parse('2026-12-10T15:00:00Z')) {
  let now = start;
  const db = openDb(':memory:');
  seed(db);
  const sent: Sent[] = [];
  const app = buildApp(db, {
    server: { cardImages: true },
    onlineRateLimit: 1e9,
    botDelayMs: 0,
    now: () => now,
    pushSend: async (target, payload) => {
      sent.push({ endpoint: target.endpoint, payload });
      return 201;
    },
  });
  const tick = () => (app as unknown as { leagueTick: () => LeagueTickResult }).leagueTick();
  return { db, app, sent, tick, set: (ms: number) => (now = ms), now: () => now };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, role: Role = 'player'): Who {
  const u = upsertGoogleUser(db, { sub: `p2-${++n}`, email: `p2-${n}@example.com`, emailVerified: true, name: `Conta ${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-p2-${n}-0123456789abcdef` } };
}

const call = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: Who, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, ...(payload ? { payload } : {}) });

async function subscribe(app: App, who: Who, name: string, extra: object = {}) {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const subscription = {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') },
  };
  expect((await call(app, 'PUT', '/api/push/subscription', who, { subscription, ...extra })).statusCode).toBe(204);
}
const to = (sent: Sent[], name: string) => sent.filter((s) => s.endpoint.endsWith(`/${name}`)).map((s) => s.payload);
const flush = () => new Promise((r) => setImmediate(r));

async function newCrew(app: App, who: Who, name: string) {
  const res = await call(app, 'POST', '/api/crews', who, { name, emblem: CREW_EMBLEMS[2], color: CREW_COLORS[3] });
  expect(res.statusCode).toBe(201);
  return res.json() as { id: string; code: string; members: Array<{ playerId: string }> };
}
const badgeOf = (crew: { id: string }, name: string) => ({ id: crew.id, name, emblem: CREW_EMBLEMS[2], color: CREW_COLORS[3], logo: null });

async function newLeague(app: App, admin: Who, startsOn: string, endsOn: string, extra: object = {}) {
  const res = await call(app, 'POST', '/api/admin/leagues', admin, { name: 'Liga de Dezembro', startsOn, endsOn, published: true, ...extra });
  expect(res.statusCode).toBe(201);
  return res.json().id as string;
}
const adjust = (app: App, admin: Who, id: string, target: object, points: number) =>
  call(app, 'POST', `/api/admin/leagues/${id}/adjustments`, admin, { ...target, points, reason: 'Teste da liga' });

describe('fase 2: a mini logo do bando na mesa', () => {
  it('sala online: o resumo da sala traz o bando de cada lado e o replay guarda o da época', async () => {
    const { app, db } = setup();
    const [a, b] = [login(db), login(db)];
    const crew = await newCrew(app, a, 'Bando da Mesa');
    const created = await call(app, 'POST', '/api/online/rooms', a, { deckId: 'st01-luffy', format: 'egb' });
    const { roomId, code, token } = created.json();
    await call(app, 'POST', '/api/online/rooms/join', b, { code, deckId: 'st02-kid' });
    const room = (app as unknown as { onlineLobby: Lobby }).onlineLobby.get(roomId)!;
    expect(room.info(0).players.map((p: { crew: unknown }) => p.crew)).toEqual([badgeOf(crew, 'Bando da Mesa'), null]);

    await call(app, 'POST', `/api/online/rooms/${roomId}/action`, undefined, { t: token, seq: 0, action: { type: 'concede', player: 0 } });
    expect(room.replay()!.crews).toEqual([badgeOf(crew, 'Bando da Mesa'), null]);
    const matchId = Number((db.prepare('SELECT MAX(id) AS id FROM matches').get() as { id: number }).id);
    // Trocar de bando depois não muda o replay gravado.
    await call(app, 'PUT', `/api/crews/${crew.id}`, a, { name: 'Outro Nome' });
    expect((matchReplay(db, matchId) as { crews: unknown[] }).crews).toEqual([badgeOf(crew, 'Bando da Mesa'), null]);
  });

  it('Yonko: o lugar da sala de espera traz o bando de quem senta', async () => {
    const { app, db } = setup();
    const a = login(db);
    const crew = await newCrew(app, a, 'Bando do Yonko');
    const created = (await call(app, 'POST', '/api/yonko/tables', a, { deckId: 'st01-luffy' })).json();
    const table = (app as unknown as { yonkoTables: YonkoTables }).yonkoTables.get(created.id)!;
    expect(table.info(created.token).seats[0]).toMatchObject({ crew: badgeOf(crew, 'Bando do Yonko') });
  });

  it('chat do lobby e kit de divulgação: o bando de quem escreveu e o do campeão', async () => {
    const { app, db } = setup();
    const org = login(db, 'organizer');
    const [a, b] = [login(db), login(db)];
    const crew = await newCrew(app, a, 'Bando Campeão');
    const t = (await call(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'single' })).json();
    await call(app, 'POST', `/api/tournaments/${t.id}/register`, a, { deckId: 'st01-luffy' });
    await call(app, 'POST', `/api/tournaments/${t.id}/register`, b, { deckId: 'st02-kid' });
    const chat = await call(app, 'POST', `/api/tournaments/${t.id}/chat`, a, { text: 'bora' });
    expect(chat.json().messages[0]).toMatchObject({ userId: a.id, crew: badgeOf(crew, 'Bando Campeão') });

    let view = (await call(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    await call(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: m.p1.userId === a.id ? 'p1' : 'p2' });
    view = (await call(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.status).toBe('finished');
    const kit = (await call(app, 'GET', `/api/tournaments/${t.id}/recap`, org)).json();
    expect(kit.champion).toMatchObject({ userId: a.id, crew: badgeOf(crew, 'Bando Campeão') });
  });
});

describe('fase 2: o relógio da liga', () => {
  it('no fim, congela o resultado, dá os troféus do pódio e avisa cada um da posição final (uma vez)', async () => {
    const { app, db, sent, tick, set } = setup();
    const admin = login(db, 'admin');
    const [a, b, c] = [login(db), login(db), login(db)];
    for (const [who, name] of [[a, 'a'], [b, 'b'], [c, 'c']] as const) await subscribe(app, who, name);
    const crew = await newCrew(app, a, 'Bando do Pódio');
    await call(app, 'POST', `/api/crews/${crew.id}/join`, b);
    const today = dayOf(Date.parse('2026-12-10T15:00:00Z'));
    const id = await newLeague(app, admin, shiftDay(today, -10), today);
    await adjust(app, admin, id, { userId: a.id }, 5);
    await adjust(app, admin, id, { userId: b.id }, 3);
    await adjust(app, admin, id, { userId: c.id }, 1);

    // Ainda em andamento: nada congelado.
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json()).toMatchObject({ status: 'running', final: false });
    tick();
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json().final).toBe(false);

    // O dia vira: a liga acaba. Quem abre a página antes do relógio já vê o resultado congelado; o aviso sai com o relógio.
    set(dayStart(shiftDay(today, 1)) + 60_000);
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json()).toMatchObject({ status: 'finished', final: true });
    const r = tick()!;
    expect(r.frozen).toEqual([]);
    expect(r.notices.filter((x) => x.kind === 'final').map((x) => x.to).sort()).toEqual([a.id, b.id, c.id].sort());
    await flush();
    expect(to(sent, 'a').pop()).toMatchObject({ title: 'A liga terminou', body: 'Liga de Dezembro: você ficou em 1º lugar, com 5 pts.', url: `/?liga=${id}` });
    expect(to(sent, 'c').pop()!.body).toBe('Liga de Dezembro: você ficou em 3º lugar, com 1 pts.');

    const league = (await call(app, 'GET', `/api/leagues/${id}`, a)).json();
    expect(league).toMatchObject({ status: 'finished', final: true, me: { row: { rank: 1, points: 5 } } });
    expect(league.standings.players.map((p: { userId: string }) => p.userId)).toEqual([a.id, b.id, c.id]);
    expect(league.standings.crews[0]).toMatchObject({ rank: 1, points: 8, crew: { id: crew.id } });

    // Troféus no perfil: o pódio individual e quem pontuou pelo bando do pódio.
    const profileOf = async (who: Who) => (await call(app, 'GET', `/api/profiles/${(await call(app, 'GET', '/api/players/me', who)).json().id}`)).json();
    const trophiesA = (await profileOf(a)).trophies;
    expect(trophiesA).toEqual([
      expect.objectContaining({ leagueId: id, leagueName: 'Liga de Dezembro', kind: 'player', rank: 1, points: 5 }),
      expect.objectContaining({ leagueId: id, kind: 'crew', rank: 1, points: 8, crew: expect.objectContaining({ id: crew.id, name: 'Bando do Pódio' }) }),
    ]);
    expect((await profileOf(c)).trophies).toEqual([expect.objectContaining({ kind: 'player', rank: 3 })]);

    // Congelado, o resultado não muda com o tempo: só quando o admin mexe na liga, e o aviso não se repete.
    expect(tick()!.frozen).toEqual([]);
    await adjust(app, admin, id, { userId: c.id }, 10);
    const again = tick()!;
    expect(again.frozen).toEqual([id]);
    expect(again.notices).toEqual([]);
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json().standings.players[0]).toMatchObject({ userId: c.id, points: 11 });
    expect((await profileOf(c)).trophies).toEqual([expect.objectContaining({ kind: 'player', rank: 1 })]);
  });

  it('começo e última semana: para todos que querem avisos da liga, uma vez cada', async () => {
    const start = Date.parse('2026-12-01T15:00:00Z');
    const { app, db, sent, tick, set } = setup(start);
    const admin = login(db, 'admin');
    const [a, b] = [login(db), login(db)];
    await subscribe(app, a, 'a');
    await subscribe(app, b, 'b', { league: false });
    const day = dayOf(start);
    const id = await newLeague(app, admin, day, shiftDay(day, 29));
    // Liga curta (10 dias): não tem aviso de última semana.
    const short = await newLeague(app, admin, shiftDay(day, -2), shiftDay(day, 7), { name: 'Liga Curta' });

    // As duas começaram há no máximo 2 dias: cada uma tem o seu aviso.
    const first = tick()!;
    expect(first.notices).toEqual([
      { league: id, kind: 'started', to: 'everyone' },
      { league: short, kind: 'started', to: 'everyone' },
    ]);
    await flush();
    expect(to(sent, 'a').map((p) => p.url).sort()).toEqual([`/?liga=${id}`, `/?liga=${short}`].sort());
    expect(to(sent, 'a')[0].title).toBe('A liga começou!');
    // Quem desligou os avisos da liga não recebe.
    expect(to(sent, 'b')).toEqual([]);
    expect(tick()!.notices).toEqual([]);

    // A 7 dias do fim (contando o último dia).
    set(dayStart(shiftDay(day, 29 - LAST_WEEK_DAYS + 1)) + 1000);
    // Só a liga longa: a curta (10 dias) já acabou e, de todo jeito, não tem aviso de última semana.
    expect(tick()!.notices.filter((x) => x.kind === 'lastWeek')).toEqual([{ league: id, kind: 'lastWeek', to: 'everyone' }]);
    expect(tick()!.notices).toEqual([]);
  });

  it('ultrapassagem: quem estava entre os 10 primeiros e caiu recebe um aviso por dia; o bando que sobe ao pódio também', async () => {
    const { app, db, tick } = setup();
    const admin = login(db, 'admin');
    const [a, b, c] = [login(db), login(db), login(db)];
    const today = dayOf(Date.parse('2026-12-10T15:00:00Z'));
    const id = await newLeague(app, admin, shiftDay(today, -3), shiftDay(today, 3));
    const crew = await newCrew(app, c, 'Bando que Sobe');
    await adjust(app, admin, id, { userId: a.id }, 5);
    await adjust(app, admin, id, { userId: b.id }, 3);
    // Primeira volta: só anota as posições (o "começou" saiu nesta volta).
    expect(tick()!.notices.filter((x) => x.kind !== 'started')).toEqual([]);

    // c passa os dois de uma vez: a e b caem, e o bando de c chega ao pódio.
    await adjust(app, admin, id, { userId: c.id }, 10);
    const r = tick()!;
    expect(r.notices.filter((x) => x.kind === 'overtaken').map((x) => x.to).sort()).toEqual([a.id, b.id].sort());
    expect(r.notices.filter((x) => x.kind === 'crewUp')).toEqual([{ league: id, kind: 'crewUp', to: c.id }]);

    // b passa a: a cai de novo, mas já teve o aviso hoje.
    await adjust(app, admin, id, { userId: b.id }, 3);
    expect(tick()!.notices).toEqual([]);
    expect(crew.id).toBeTruthy();
  });
});

describe('fase 2: o bando na liga e os convites', () => {
  it('a página do bando mostra a posição nas ligas em andamento e quanto cada um trouxe', async () => {
    const { app, db, set, now } = setup();
    const admin = login(db, 'admin');
    const [a, b] = [login(db), login(db)];
    const crew = await newCrew(app, a, 'Bando da Liga');
    await call(app, 'POST', `/api/crews/${crew.id}/join`, b);
    const today = dayOf(now());
    const id = await newLeague(app, admin, shiftDay(today, -3), shiftDay(today, 3));
    // Sem nada ainda: a liga aparece, sem posição.
    expect((await call(app, 'GET', `/api/crews/${crew.id}/league`)).json().leagues).toEqual([expect.objectContaining({ id, rank: null, points: 0, scorers: [] })]);
    await adjust(app, admin, id, { userId: a.id }, 2);
    await adjust(app, admin, id, { userId: b.id }, 1);
    // b sai do bando: os pontos dele ficam, marcado como ex-membro.
    set(now() + 60_000);
    await call(app, 'POST', `/api/crews/${crew.id}/leave`, b);
    const leagues = (await call(app, 'GET', `/api/crews/${crew.id}/league`)).json().leagues;
    expect(leagues).toEqual([
      expect.objectContaining({
        id,
        rank: 1,
        points: 3,
        crews: 1,
        scorers: [expect.objectContaining({ userId: a.id, points: 2, member: true }), expect.objectContaining({ userId: b.id, points: 1, member: false })],
      }),
    ]);
    // Liga encerrada não aparece; bando inexistente responde 404.
    expect((await call(app, 'GET', '/api/crews/c-0000000000/league')).statusCode).toBe(404);
  });

  it('um membro chama um amigo: notificação com o convite, só para amigos, sem repetir em seguida', async () => {
    const { app, db, sent, set, now } = setup();
    const [a, b, c] = [login(db), login(db), login(db)];
    await subscribe(app, b, 'b');
    const crew = await newCrew(app, a, 'Bando dos Amigos');
    const invite = (who: Who, userId: string) => call(app, 'POST', `/api/crews/${crew.id}/invite`, who, { userId });

    // Ainda não são amigos.
    expect((await invite(a, b.id)).json().errorCode).toBe('notFriends');
    const codeB = (await call(app, 'GET', '/api/friends', b)).json().code;
    await call(app, 'POST', '/api/friends/requests', a, { code: codeB });
    await call(app, 'POST', `/api/friends/${a.id}/accept`, b);
    // Quem não é do bando não chama ninguém para ele.
    expect((await invite(c, b.id)).json().errorCode).toBe('crewNotMember');

    expect((await invite(a, b.id)).statusCode).toBe(200);
    await flush();
    expect(to(sent, 'b').pop()).toMatchObject({ title: 'Convite para um bando', url: `/?bando=${crew.code}` });
    expect(to(sent, 'b').pop()?.body ?? to(sent, 'b')[0].body).toContain('Bando dos Amigos');
    expect((await invite(a, b.id)).json().errorCode).toBe('crewInviteTooSoon');
    set(now() + INVITE_SAME_FRIEND_MS + 1);
    expect((await invite(a, b.id)).statusCode).toBe(200);

    // Quem já está no bando não é chamado de novo.
    await call(app, 'POST', `/api/crews/${crew.id}/join`, b);
    expect((await invite(a, b.id)).json().errorCode).toBe('crewInviteAlreadyIn');
  });
});
