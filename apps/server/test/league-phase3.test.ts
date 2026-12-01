// Bandos e liga, fase 3 (roadmap E5): o torneio da semana criado sozinho, a liga de loja (o Organizador responsável e a
// loja parceira) e o bando verificado.

import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { crewBadgeOf } from '../src/crews/store';
import { type DB, openDb } from '../src/db';
import type { LeagueTickResult } from '../src/leagues/clock';
import { dayOf, dayStart, leagueShop, setWeekly, shiftDay } from '../src/leagues/store';
import { MIN_LEAD_MS, nextOccurrence } from '../src/leagues/weekly';
import { seed } from '../src/seed';
import { createSponsor } from '../src/support/sponsors';
import { getTournament } from '../src/tournaments/store';

// Quarta-feira, 9 de dezembro de 2026, 12:00 em Brasília.
const START = Date.parse('2026-12-09T15:00:00Z');

function setup(start = START) {
  let now = start;
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => now });
  const tick = () => (app as unknown as { leagueTick: () => LeagueTickResult }).leagueTick();
  return { db, app, tick, set: (ms: number) => (now = ms), now: () => now };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, role: Role = 'player'): Who {
  const u = upsertGoogleUser(db, { sub: `p3-${++n}`, email: `p3-${n}@example.com`, emailVerified: true, name: `Conta ${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-p3-${n}-0123456789abcdef` } };
}
const call = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: Who, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, ...(payload ? { payload } : {}) });

const TODAY = dayOf(START);
const store = (db: DB) => createSponsor(db, { name: 'Loja do Porto', url: 'https://loja.example', offer: null, placements: ['tournaments'], startsAt: null, endsAt: null, sort: 0 });

async function shopLeague(app: App, db: DB, extra: object = {}) {
  const admin = login(db, 'admin');
  const org = login(db, 'organizer');
  const res = await call(app, 'POST', '/api/admin/leagues', admin, { name: 'Liga da Loja', startsOn: shiftDay(TODAY, -2), endsOn: shiftDay(TODAY, 30), published: true, ...extra });
  const id = res.json().id as string;
  const sponsor = store(db);
  expect((await call(app, 'PUT', `/api/admin/leagues/${id}/shop`, admin, { organizerId: org.id, sponsorId: sponsor.id })).statusCode).toBe(200);
  return { admin, org, id, sponsor };
}
const WEEKLY = { enabled: true, weekday: 6, time: '15:00', name: 'Sábado da Loja', tournament: { format: 'egb', structure: 'swiss', swissBestOf: 1, maxPlayers: 32 } };

describe('fase 3: o torneio da semana', () => {
  it('o próximo dia e hora do modelo, em Brasília, dentro do período da liga', () => {
    const league = { startsOn: '2026-12-01', endsOn: '2026-12-31' };
    // Sábado 12/12 às 15:00 de Brasília = 18:00 UTC.
    expect(new Date(nextOccurrence({ weekday: 6, time: '15:00' }, league, START)!).toISOString()).toBe('2026-12-12T18:00:00.000Z');
    // Já passou da hora no próprio dia: a semana seguinte.
    expect(new Date(nextOccurrence({ weekday: 3, time: '11:00' }, league, START)!).toISOString()).toBe('2026-12-16T14:00:00.000Z');
    expect(new Date(nextOccurrence({ weekday: 3, time: '13:00' }, league, START)!).toISOString()).toBe('2026-12-09T16:00:00.000Z');
    // Liga que ainda não começou: a partir do primeiro dia dela.
    expect(new Date(nextOccurrence({ weekday: 6, time: '15:00' }, { startsOn: '2026-12-20', endsOn: '2026-12-31' }, START)!).toISOString()).toBe('2026-12-26T18:00:00.000Z');
    // Não cabe mais no período.
    expect(nextOccurrence({ weekday: 6, time: '15:00' }, { startsOn: '2026-12-01', endsOn: '2026-12-11' }, START)).toBeNull();
    expect(nextOccurrence({ weekday: 6, time: '25:00' }, league, START)).toBeNull();
  });

  it('o Organizador da liga salva o modelo e o relógio cria um torneio de cada vez, com check-in e início automático', async () => {
    const { app, db, tick, set } = setup();
    const { admin, org, id, sponsor } = await shopLeague(app, db, { tournamentsPlanned: 2 });
    const player = login(db);

    // Validação do modelo: dia, hora, nome e as regras do torneio (as mesmas da criação de um torneio).
    const bad = async (body: object) => (await call(app, 'PUT', `/api/leagues/${id}/weekly`, org, { ...WEEKLY, ...body })).json().errorCode;
    expect(await bad({ weekday: 7 })).toBe('weeklyWeekdayInvalid');
    expect(await bad({ time: '9h' })).toBe('weeklyTimeInvalid');
    expect(await bad({ name: 'x' })).toBe('weeklyNameInvalid');
    expect(await bad({ tournament: { format: 'xyz', structure: 'swiss' } })).toBe('invalidFormat');
    expect((await call(app, 'PUT', `/api/leagues/${id}/weekly`, player, WEEKLY)).statusCode).toBe(403);

    // Salvar já cria o primeiro (sem esperar o relógio).
    const saved = await call(app, 'PUT', `/api/leagues/${id}/weekly`, org, { ...WEEKLY, tournament: { ...WEEKLY.tournament, name: 'ignorado', startsAt: '2030-01-01', checkIn: false } });
    expect(saved.statusCode).toBe(200);
    let league = (await call(app, 'GET', `/api/leagues/${id}`, player)).json();
    expect(league.tournaments).toHaveLength(1);
    const first = getTournament(db, league.tournaments[0].id)!;
    expect(first).toMatchObject({
      name: 'Sábado da Loja #1',
      startsAt: '2026-12-12T18:00:00.000Z',
      checkIn: true,
      autoStart: true,
      format: 'egb',
      maxPlayers: 32,
      organizerId: org.id,
      sponsorId: sponsor.id,
      status: 'registration',
    });
    expect(league.weekly).toMatchObject({ enabled: true, weekday: 6, time: '15:00', name: 'Sábado da Loja', format: 'egb', open: first.id, nextAt: null });
    expect(league.sponsor).toMatchObject({ id: sponsor.id, name: 'Loja do Porto' });
    expect(league.organizer).toMatchObject({ userId: org.id });
    expect(league.canOrganize).toBe(false);
    expect(league.weeklyTemplate).toBeUndefined();
    expect((await call(app, 'GET', `/api/leagues/${id}`, org)).json()).toMatchObject({ canOrganize: true, canManage: false, weeklyTemplate: { name: 'Sábado da Loja' } });

    // Um de cada vez: enquanto o primeiro não termina, nada novo.
    expect(tick()!.created).toEqual([]);
    db.prepare("UPDATE tournaments SET status = 'finished', finished_at = datetime('now') WHERE id = ?").run(first.id);
    set(Date.parse('2026-12-12T22:00:00Z'));
    const second = tick()!.created;
    expect(second).toEqual([{ league: id, tournament: expect.any(String), startsAt: '2026-12-19T18:00:00.000Z' }]);
    expect(getTournament(db, second[0].tournament)!.name).toBe('Sábado da Loja #2');

    // A liga previu 2 torneios: depois do segundo, o relógio para.
    db.prepare("UPDATE tournaments SET status = 'finished' WHERE id = ?").run(second[0].tournament);
    set(Date.parse('2026-12-19T22:00:00Z'));
    expect(tick()!.created).toEqual([]);
    league = (await call(app, 'GET', `/api/leagues/${id}`, admin)).json();
    expect(league.weekly.nextAt).not.toBeNull();
    expect(league.tournaments).toHaveLength(2);

    // Desligar o modelo.
    expect((await call(app, 'DELETE', `/api/leagues/${id}/weekly`, org)).statusCode).toBe(204);
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json().weekly).toBeNull();
  });

  it('não cria fora do período, a menos de 1 h do horário, em rascunho, nem sem quem organize', async () => {
    const { app, db, tick, set } = setup();
    const { admin, org, id } = await shopLeague(app, db, { endsOn: shiftDay(TODAY, 2) });
    await call(app, 'PUT', `/api/leagues/${id}/weekly`, org, WEEKLY);
    // O sábado já não cabe (a liga acaba na sexta).
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json().tournaments).toEqual([]);

    await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, { endsOn: shiftDay(TODAY, 30) });
    // A menos de 1 h do sábado às 15:00: vai para o sábado seguinte.
    set(dayStart('2026-12-12') + 15 * 3_600_000 - MIN_LEAD_MS / 2);
    expect(tick()!.created[0].startsAt).toBe('2026-12-19T18:00:00.000Z');

    // Rascunho: nada.
    const draft = (await call(app, 'POST', '/api/admin/leagues', admin, { name: 'Rascunho', startsOn: TODAY, endsOn: shiftDay(TODAY, 30), published: false })).json().id;
    await call(app, 'PUT', `/api/leagues/${draft}/weekly`, admin, WEEKLY);
    expect((await call(app, 'GET', `/api/leagues/${draft}`, admin)).json().tournaments).toEqual([]);

    // O responsável perdeu o perfil Organizador e quem salvou também: ninguém organiza, o relógio não cria.
    const other = (await call(app, 'POST', '/api/admin/leagues', admin, { name: 'Sem dono', startsOn: TODAY, endsOn: shiftDay(TODAY, 30), published: true })).json().id;
    const org2 = login(db, 'organizer');
    await call(app, 'PUT', `/api/admin/leagues/${other}/shop`, admin, { organizerId: org2.id });
    setUserRole(db, org2.id, 'player');
    expect((await call(app, 'PUT', `/api/leagues/${other}/weekly`, org2, WEEKLY)).statusCode).toBe(403);
  });
  it('relógio do modelo: 17min30s por padrão, só as opções de hoje, e um modelo salvo antes delas continua valendo', async () => {
    const { app, db, tick } = setup();
    const { org, id } = await shopLeague(app, db);
    const put = (clockMin?: number) => call(app, 'PUT', `/api/leagues/${id}/weekly`, org, { ...WEEKLY, tournament: { ...WEEKLY.tournament, clockMin } });
    expect((await put(25)).json().errorCode).toBe('invalidClockMin');
    expect((await put()).statusCode).toBe(200);
    const first = (await call(app, 'GET', `/api/leagues/${id}`, org)).json().tournaments[0].id;
    expect(getTournament(db, first)!.clockMin).toBe(17.5);
    expect((await call(app, 'DELETE', `/api/tournaments/${first}`, org)).statusCode).toBe(204);

    // Modelo salvo quando a escolha ia de 5 a 60 minutos: o relógio cria com o tempo dele, e salvar de novo o mantém.
    setWeekly(db, id, { ...leagueShop(db, id).weekly!, tournament: { ...WEEKLY.tournament, clockMin: 30 } });
    const created = tick()!.created;
    expect(created).toHaveLength(1);
    expect(getTournament(db, created[0].tournament)!.clockMin).toBe(30);
    expect((await put(30)).statusCode).toBe(200);
    expect((await put(25)).json().errorCode).toBe('invalidClockMin');
    expect((await put(19)).statusCode).toBe(200);
  });
});

describe('fase 3: liga de loja', () => {
  it('só admin define o responsável (com o perfil Organizador) e a loja; o responsável não mexe nas regras', async () => {
    const { app, db } = setup();
    const { admin, org, id } = await shopLeague(app, db);
    const player = login(db);
    expect((await call(app, 'PUT', `/api/admin/leagues/${id}/shop`, org, { organizerId: org.id })).statusCode).toBe(403);
    expect((await call(app, 'PUT', `/api/admin/leagues/${id}/shop`, admin, { organizerId: player.id })).json().errorCode).toBe('leagueOrganizerRole');
    expect((await call(app, 'PUT', `/api/admin/leagues/${id}/shop`, admin, { sponsorId: 'sp-nope' })).statusCode).toBe(404);
    // O responsável não cria nem edita a liga, nem dá ajustes.
    expect((await call(app, 'PUT', `/api/admin/leagues/${id}`, org, { name: 'Minha' })).statusCode).toBe(403);
    expect((await call(app, 'POST', `/api/admin/leagues/${id}/adjustments`, org, { userId: org.id, points: 5, reason: 'eu' })).statusCode).toBe(403);
    // Tirar a loja e o responsável.
    expect((await call(app, 'PUT', `/api/admin/leagues/${id}/shop`, admin, { organizerId: null, sponsorId: null })).statusCode).toBe(200);
    expect((await call(app, 'GET', `/api/leagues/${id}`)).json()).toMatchObject({ sponsor: null, organizer: null });
  });

  it('o responsável marca e tira só os torneios que ele organiza', async () => {
    const { app, db } = setup();
    const { admin, org, id } = await shopLeague(app, db);
    const mine = (await call(app, 'POST', '/api/tournaments', org, { name: 'Copa da Loja', format: 'egb', structure: 'swiss' })).json();
    const theirs = (await call(app, 'POST', '/api/tournaments', admin, { name: 'Copa do Admin', format: 'egb', structure: 'swiss' })).json();
    const candidates = (await call(app, 'GET', `/api/admin/leagues/${id}/tournaments`, org)).json().tournaments.map((t: { id: string }) => t.id);
    expect(candidates).toEqual([mine.id]);
    expect((await call(app, 'POST', `/api/admin/leagues/${id}/tournaments`, org, { tournamentId: theirs.id })).json().errorCode).toBe('leagueOwnTournamentsOnly');
    expect((await call(app, 'POST', `/api/admin/leagues/${id}/tournaments`, org, { tournamentId: mine.id })).statusCode).toBe(201);
    await call(app, 'POST', `/api/admin/leagues/${id}/tournaments`, admin, { tournamentId: theirs.id });
    expect((await call(app, 'DELETE', `/api/admin/leagues/${id}/tournaments/${theirs.id}`, org)).statusCode).toBe(403);
    expect((await call(app, 'DELETE', `/api/admin/leagues/${id}/tournaments/${mine.id}`, org)).statusCode).toBe(204);
  });
});

describe('fase 3: bando verificado', () => {
  it('só admin dá o selo, com a loja parceira; o selo acompanha a mini logo', async () => {
    const { app, db } = setup();
    const admin = login(db, 'admin');
    const cap = login(db);
    const crew = (await call(app, 'POST', '/api/crews', cap, { name: 'Bando da Loja' })).json();
    const sponsor = store(db);
    expect((await call(app, 'PUT', `/api/crews/${crew.id}/verified`, cap, { verified: true })).json().errorCode).toBe('crewVerifyAdminOnly');
    expect((await call(app, 'PUT', `/api/crews/${crew.id}/verified`, admin, { verified: true, storeId: 'sp-nope' })).statusCode).toBe(404);
    const verified = (await call(app, 'PUT', `/api/crews/${crew.id}/verified`, admin, { verified: true, storeId: sponsor.id })).json();
    expect(verified).toMatchObject({ verified: true, store: { id: sponsor.id, name: 'Loja do Porto' } });
    expect(crewBadgeOf(db, cap.id)).toMatchObject({ id: crew.id, verified: true });
    expect((await call(app, 'GET', '/api/crews')).json().crews[0]).toMatchObject({ id: crew.id, verified: true });
    // Tirar o selo tira a loja.
    const off = (await call(app, 'PUT', `/api/crews/${crew.id}/verified`, admin, { verified: false, storeId: sponsor.id })).json();
    expect(off).toMatchObject({ store: null });
    expect(off.verified).toBeUndefined();
    expect(crewBadgeOf(db, cap.id)!.verified).toBeUndefined();
  });
});
