import { type Action, actingPlayer, applyAction, type CardData, chooseSimpleBotAction as chooseBotAction, createGame, type DeckList } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import { recordAttempt } from '../src/daily/store';
import { dayOf, DEFAULT_RULES, dayStart, parseRules, shiftDay } from '../src/leagues/store';
import { tournamentParticipants } from '../src/leagues/points';
import { TABLE_TTL_MS } from '../src/leagues/routes';
import { seed } from '../src/seed';
import { deriveMatch } from '../src/stats/derive';
import { recordMatch } from '../src/stats/store';
import type { TournamentMatch } from '../src/tournaments/store';

// As partidas, o fim dos torneios e os desafios resolvidos são gravados com o relógio de verdade; o relógio
// injetado (entradas e saídas dos bandos, o "hoje" da liga) anda em volta dele.
function setup() {
  let now = Date.now();
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => now });
  return { db, app, set: (ms: number) => (now = ms) };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, role: Role = 'player'): Who {
  const u = upsertGoogleUser(db, { sub: `league-${++n}`, email: `l${n}@example.com`, emailVerified: true, name: `Conta Google ${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-league-${n}-0123456789abcdef` } };
}

const call = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: Who, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, ...(payload ? { payload } : {}) });

const TODAY = dayOf(Date.now());
const HOUR = 3_600_000;

async function newLeague(app: App, admin: Who, body: object = {}) {
  const res = await call(app, 'POST', '/api/admin/leagues', admin, { name: 'Liga Grand Line', startsOn: shiftDay(TODAY, -10), endsOn: shiftDay(TODAY, 20), published: true, ...body });
  expect(res.statusCode).toBe(201);
  return res.json().id as string;
}
const league = async (app: App, id: string, who?: Who) => (await call(app, 'GET', `/api/leagues/${id}`, who)).json();
const row = (l: { standings: { players: Array<{ userId: string }> } }, who: Who) => l.standings.players.find((p) => p.userId === who.id) as
  | { rank: number; points: number; breakdown: Record<string, { count: number; points: number }>; crew: { id: string } | null }
  | undefined;

/** Torneio de eliminação simples decidido à mão: o primeiro de cada mesa vence. Devolve o campeão e o vice. */
async function playTournament(app: App, org: Who, players: Who[], name = 'Copa') {
  const t = (await call(app, 'POST', '/api/tournaments', org, { name, format: 'egb', structure: 'single' })).json();
  const decks = ['st01-luffy', 'st02-kid', 'st03-crocodile', 'st04-kaido'];
  for (const [i, p] of players.entries()) expect((await call(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: decks[i % decks.length] })).statusCode).toBe(200);
  let view = (await call(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
  for (let guard = 0; view.status === 'running' && guard < 10; guard++) {
    for (const m of view.rounds[view.rounds.length - 1].matches.filter((x: { p2: unknown; result: unknown }) => x.p2 && !x.result)) {
      await call(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p1' });
    }
    view = (await call(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
  }
  expect(view.status).toBe('finished');
  return { id: t.id as string, champion: view.standings[0].userId as string, runnerUp: view.standings[1].userId as string };
}

let played: { seed: number; decks: [DeckList, DeckList]; actions: Action[]; cards: CardData[]; winner: number } | null = null;
/** Uma partida jogada até o fim pelos bots (a mesma serve para todas as gravações). */
async function playout(app: App) {
  if (played) return played;
  const [a, b] = await Promise.all(['st01-luffy', 'st02-kid'].map(async (id) => (await app.inject(`/api/decks/${id}`)).json()));
  const decks = [a.deck, b.deck] as [DeckList, DeckList];
  const cards = [...a.cards, ...b.cards] as CardData[];
  let state = createGame({ seed: 7, cards, players: [{ name: 'A', deck: decks[0] }, { name: 'B', deck: decks[1] }] });
  const actions: Action[] = [];
  while (state.phase !== 'gameover' && actions.length < 3000) {
    const act = chooseBotAction(state, actingPlayer(state)!);
    actions.push(act);
    state = applyAction(state, act);
  }
  const winner = deriveMatch({ seed: 7, decks, actions }, cards).winner!;
  return (played = { seed: 7, decks, actions, cards, winner });
}

/** Grava uma partida online entre duas contas, vencida por `winner`. */
async function record(db: DB, app: App, winner: Who, loser: Who, queue: 'ranked' | 'casual' | 'tournament' = 'ranked') {
  const p = await playout(app);
  const seat = (who: Who) => ({ controller: 'human' as const, ownerHash: `user:${who.id}`, deckId: null });
  const seats = (p.winner === 0 ? [seat(winner), seat(loser)] : [seat(loser), seat(winner)]) as [ReturnType<typeof seat>, ReturnType<typeof seat>];
  const replay = { seed: p.seed, decks: p.decks, actions: p.actions };
  return recordMatch(db, { mode: 'online', format: 'standard', queue, replay, seats }, deriveMatch(replay, p.cards));
}

describe('Liga: criação e configuração (só admin)', () => {
  it('só admins criam, editam e apagam; o rascunho fica escondido', async () => {
    const { app, db } = setup();
    const admin = login(db, 'admin');
    const org = login(db, 'organizer');
    const player = login(db);
    const body = { name: 'Liga de Verão', startsOn: '2026-12-01', endsOn: '2026-12-31' };
    expect((await call(app, 'POST', '/api/admin/leagues', undefined, body)).statusCode).toBe(401);
    for (const who of [player, org]) {
      const res = await call(app, 'POST', '/api/admin/leagues', who, body);
      expect(res.statusCode).toBe(403);
      expect(res.json().errorCode).toBe('leagueAdminOnly');
    }

    const bad = async (extra: object) => (await call(app, 'POST', '/api/admin/leagues', admin, { ...body, ...extra })).json().errorCode;
    expect(await bad({ name: 'x' })).toBe('leagueNameInvalid');
    expect(await bad({ endsOn: '2026-11-30' })).toBe('leagueDatesInvalid');
    expect(await bad({ startsOn: '2026-02-30' })).toBe('leagueDatesInvalid');
    expect(await bad({ endsOn: '2028-12-31' })).toBe('leagueTooLong');
    expect(await bad({ tournamentsPlanned: 0 })).toBe('leagueTournamentsInvalid');
    expect(await bad({ rules: { points: { daily: -1 } } })).toBe('leagueRulesInvalid');
    expect(await bad({ rules: { points: { daily: 0.333 } } })).toBe('leagueRulesInvalid');
    expect(await bad({ rules: { crewTop: 1.5 } })).toBe('leagueRulesInvalid');

    const created = await call(app, 'POST', '/api/admin/leagues', admin, { ...body, tournamentsPlanned: 8, rules: { points: { tournamentWin: 3, daily: 0.75 }, crewTop: 5 } });
    expect(created.statusCode).toBe(201);
    const id = created.json().id;
    // Rascunho: só admins o veem.
    expect((await call(app, 'GET', `/api/leagues/${id}`, player)).statusCode).toBe(404);
    expect((await call(app, 'GET', '/api/leagues', player)).json()).toMatchObject({ leagues: [], canManage: false });
    const draft = await league(app, id, admin);
    expect(draft).toMatchObject({ name: 'Liga de Verão', status: 'draft', published: false, tournamentsPlanned: 8, canManage: true });
    // O que não veio no formulário fica com a pontuação padrão.
    expect(draft.rules).toEqual({ ...DEFAULT_RULES, crewTop: 5, points: { ...DEFAULT_RULES.points, tournamentWin: 3, daily: 0.75 } });

    expect((await call(app, 'PUT', `/api/admin/leagues/${id}`, player, { published: true })).statusCode).toBe(403);
    expect((await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, { published: true, rules: { rankedWinsPerDay: 2 } })).statusCode).toBe(200);
    const open = await league(app, id, player);
    expect(open.rules).toMatchObject({ rankedWinsPerDay: 2, crewTop: 5, points: { tournamentWin: 3 } });
    expect(open.canManage).toBe(false);
    expect(open.adjustments).toBeUndefined();
    expect((await call(app, 'GET', '/api/leagues')).json().leagues).toEqual([expect.objectContaining({ id, name: 'Liga de Verão' })]);

    expect((await call(app, 'DELETE', `/api/admin/leagues/${id}`, org)).statusCode).toBe(403);
    expect((await call(app, 'DELETE', `/api/admin/leagues/${id}`, admin)).statusCode).toBe(204);
    expect((await call(app, 'GET', `/api/leagues/${id}`, admin)).statusCode).toBe(404);
  });

  it('a situação segue as datas, no horário de Brasília', async () => {
    const { app, db, set } = setup();
    const admin = login(db, 'admin');
    const id = await newLeague(app, admin, { startsOn: '2026-12-01', endsOn: '2026-12-07' });
    const status = async () => (await league(app, id)).status;
    set(dayStart('2026-12-01') - 1);
    expect(await status()).toBe('upcoming');
    set(dayStart('2026-12-01'));
    expect(await status()).toBe('running');
    set(dayStart('2026-12-08') - 1);
    expect(await status()).toBe('running');
    set(dayStart('2026-12-08'));
    expect(await status()).toBe('finished');
  });

  it('regras: valores fora da faixa são recusados', () => {
    expect(parseRules(undefined)).toEqual(DEFAULT_RULES);
    expect(parseRules({ points: { daily: 2 } })?.points).toMatchObject({ daily: 2, tournamentJoin: 1 });
    expect(parseRules({ points: { daily: '2' } })).toBeNull();
    expect(parseRules({ points: { daily: 1001 } })).toBeNull();
    expect(parseRules({ rankedWinsPerDay: -1 })).toBeNull();
    expect(parseRules('x')).toBeNull();
  });
});

describe('Liga: pontuação', () => {
  it('torneio da liga: participar, vencer e ser vice somam; quem levou W.O. sem jogar não participou', async () => {
    const { app, db } = setup();
    const admin = login(db, 'admin');
    const ps = [login(db), login(db), login(db), login(db)];
    const id = await newLeague(app, admin, { tournamentsPlanned: 4 });
    const t = await playTournament(app, admin, ps);

    // O torneio só conta depois de marcado na liga.
    expect((await league(app, id)).standings.players).toEqual([]);
    const candidates = (await call(app, 'GET', `/api/admin/leagues/${id}/tournaments`, admin)).json().tournaments;
    expect(candidates.map((c: { id: string }) => c.id)).toContain(t.id);
    expect((await call(app, 'POST', `/api/admin/leagues/${id}/tournaments`, ps[0], { tournamentId: t.id })).statusCode).toBe(403);
    expect((await call(app, 'POST', `/api/admin/leagues/${id}/tournaments`, admin, { tournamentId: 't-0000000000' })).statusCode).toBe(404);
    expect((await call(app, 'POST', `/api/admin/leagues/${id}/tournaments`, admin, { tournamentId: t.id })).statusCode).toBe(201);
    expect((await call(app, 'GET', `/api/admin/leagues/${id}/tournaments`, admin)).json().tournaments).toEqual([]);

    const l = await league(app, id, ps[0]);
    expect(l).toMatchObject({ tournamentsPlanned: 4, tournamentsDone: 1, tournamentsLinked: 1, players: 4 });
    expect(l.tournaments).toEqual([expect.objectContaining({ id: t.id, counted: true, players: 4, champion: expect.objectContaining({ userId: t.champion }) })]);
    const champion = l.standings.players[0];
    // Padrão: participar 1, vencer 2, vice 1 (os pontos somam).
    expect(champion).toMatchObject({ userId: t.champion, rank: 1, points: 3, breakdown: { tournamentJoin: { count: 1, points: 1 }, tournamentWin: { count: 1, points: 2 } } });
    expect(l.standings.players[1]).toMatchObject({ userId: t.runnerUp, rank: 2, points: 2, breakdown: { tournamentFinal: { count: 1, points: 1 } } });
    // Os dois eliminados na semifinal: só a participação (3º e 4º pontuam a partir de 8 jogadores), empatados.
    expect(l.standings.players.slice(2).map((p: { rank: number; points: number }) => [p.rank, p.points])).toEqual([
      [3, 1],
      [3, 1],
    ]);
    expect(champion.name).toMatch(/^Pirata /);
    expect(champion.playerId).toMatch(/^p-[0-9a-f]{12}$/);
    // Perfil escondido: o jogador segue na classificação, sem o link do perfil.
    await call(app, 'PUT', '/api/players/me/profile', ps.find((p) => p.id === t.champion)!, { visible: false });
    await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, {});
    expect((await league(app, id)).standings.players[0]).toMatchObject({ userId: t.champion, playerId: null });
    // A página do torneio mostra a liga.
    expect((await call(app, 'GET', `/api/tournaments/${t.id}`)).json().leagues).toEqual([{ id, name: 'Liga Grand Line' }]);

    // Mudar a pontuação no meio da liga vale para o período inteiro.
    await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, { rules: { points: { tournamentJoin: 2, tournamentMatchWin: 0.5 } } });
    const again = await league(app, id);
    // Campeão: 2 (participar) + 2 (vencer) + 2 vitórias x 0,5.
    expect(again.standings.players[0]).toMatchObject({ userId: t.champion, points: 5, breakdown: { tournamentMatchWin: { count: 2, points: 1 } } });

    expect((await call(app, 'DELETE', `/api/admin/leagues/${id}/tournaments/${t.id}`, admin)).statusCode).toBe(204);
    expect((await league(app, id)).standings.players).toEqual([]);
    expect((await call(app, 'GET', `/api/tournaments/${t.id}`)).json().leagues).toEqual([]);
  });

  it('participação: a derrota por W.O. não conta, a vitória por W.O. conta', () => {
    const m = (p1: string, p2: string | null, result: TournamentMatch['result'], reportedBy: string | null = null) =>
      ({ id: 1, round: 1, stage: 'swiss', table: 1, p1, p2, result, bestOf: 1, wins: [0, 0], nextFirst: null, roomId: null, matchId: null, reportedBy, entered: [null, null], ready: [false, false] }) as TournamentMatch;
    expect([...tournamentParticipants([m('a', 'b', 'p1', 'noshow'), m('c', 'd', 'none', 'noshow'), m('e', null, 'bye'), m('f', 'g', null), m('v:1', 'h', 'p2')])].sort()).toEqual(['a', 'e', 'h']);
    // Quem levou W.O. numa rodada mas jogou outra participou.
    expect([...tournamentParticipants([m('a', 'b', 'p2'), m('a', 'c', 'p2', 'noshow')])].sort()).toEqual(['a', 'b', 'c']);
  });

  it('desafio do dia: pontos por dia resolvido e bônus a cada 7 dias seguidos, só dentro da liga', async () => {
    const { app, db } = setup();
    const admin = login(db, 'admin');
    const [a, b] = [login(db), login(db)];
    const id = await newLeague(app, admin, { startsOn: shiftDay(TODAY, -8), endsOn: TODAY });
    recordAttempt(db, `user:${a.id}`, TODAY, true);
    recordAttempt(db, `user:${b.id}`, TODAY, false);
    // Sem login o resultado fica no navegador: não pontua.
    recordAttempt(db, 'f'.repeat(64), TODAY, true);
    let l = await league(app, id, a);
    expect(l.standings.players).toHaveLength(1);
    expect(row(l, a)).toMatchObject({ points: 0.5, breakdown: { daily: { count: 1, points: 0.5 } } });
    expect(l.me.events).toEqual([expect.objectContaining({ kind: 'daily', points: 0.5, day: TODAY })]);

    // Mais 8 dias para trás: 9 seguidos, dos quais 8 estão na liga (o de antes do início não conta).
    const put = db.prepare('INSERT INTO daily_results (owner_hash, day, attempts, solved_at) VALUES (?, ?, 1, ?)');
    for (let d = 1; d <= 9; d++) put.run(`user:${a.id}`, shiftDay(TODAY, -d), new Date(dayStart(shiftDay(TODAY, -d)) + HOUR).toISOString());
    await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, {});
    l = await league(app, id, a);
    // 9 dias na liga x 0,5 + um bônus de 1 pelos 7 seguidos.
    expect(row(l, a)).toMatchObject({ points: 5.5, breakdown: { daily: { count: 9, points: 4.5 }, dailyStreak: { count: 1, points: 1 } } });
  });

  it('partidas online: vitória na ranqueada (com teto por dia) e a primeira partida do dia', async () => {
    const { app, db } = setup();
    const admin = login(db, 'admin');
    const [a, b, c] = [login(db), login(db), login(db)];
    const id = await newLeague(app, admin);
    for (let i = 0; i < 6; i++) await record(db, app, a, b, 'ranked');
    // Partida rápida e sala privada são gravadas como "casual"; a de torneio pontua pelo torneio, não por aqui.
    await record(db, app, c, a, 'casual');
    await record(db, app, c, login(db), 'tournament');
    const l = await league(app, id);
    // a: 4 vitórias contam (teto) x 0,25 + a primeira partida do dia.
    expect(row(l, a)).toMatchObject({ points: 1.25, breakdown: { rankedWin: { count: 4, points: 1 }, firstMatch: { count: 1, points: 0.25 } } });
    expect(row(l, b)).toMatchObject({ points: 0.25, breakdown: { firstMatch: { count: 1 } } });
    expect(row(l, c)).toMatchObject({ points: 0.25 });
    expect(row(l, c)!.breakdown.rankedWin).toBeUndefined();

    // Sem teto e com a atividade "primeira partida" desligada.
    await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, { rules: { rankedWinsPerDay: 0, points: { firstMatch: 0 } } });
    const open = await league(app, id);
    expect(row(open, a)).toMatchObject({ points: 1.5, breakdown: { rankedWin: { count: 6 } } });
    expect(row(open, b)).toBeUndefined();

    // Fora do período da liga, nada conta.
    const past = await newLeague(app, admin, { name: 'Liga passada', startsOn: shiftDay(TODAY, -30), endsOn: shiftDay(TODAY, -2) });
    expect((await league(app, past)).standings.players).toEqual([]);
  });

  it('ajuste manual: bônus e desconto para jogador (pelo perfil) ou bando, com motivo', async () => {
    const { app, db } = setup();
    const admin = login(db, 'admin');
    const [a, b] = [login(db), login(db)];
    const id = await newLeague(app, admin);
    const crew = (await call(app, 'POST', '/api/crews', b, { name: 'Bando B' })).json();
    const url = `/api/admin/leagues/${id}/adjustments`;
    expect((await call(app, 'POST', url, a, { userId: a.id, points: 5, reason: 'Quero pontos' })).statusCode).toBe(403);
    expect((await call(app, 'POST', url, admin, { userId: a.id, points: 0, reason: 'Nada' })).json().errorCode).toBe('leagueAdjustmentPoints');
    expect((await call(app, 'POST', url, admin, { userId: a.id, points: 1.005, reason: 'Casas demais' })).json().errorCode).toBe('leagueAdjustmentPoints');
    expect((await call(app, 'POST', url, admin, { userId: a.id, points: 2 })).json().errorCode).toBe('leagueAdjustmentReason');
    expect((await call(app, 'POST', url, admin, { userId: 'u-000000000000', points: 2, reason: 'Ninguém' })).json().errorCode).toBe('leagueAdjustmentTarget');

    expect((await call(app, 'POST', url, admin, { userId: a.id, points: 2, reason: 'Torneio presencial na loja' })).statusCode).toBe(201);
    const playerId = crew.members[0].playerId;
    expect((await call(app, 'POST', url, admin, { playerId, points: -0.5, reason: 'Atraso' })).statusCode).toBe(201);
    expect((await call(app, 'POST', url, admin, { crewId: crew.id, points: 3, reason: 'Bando com mais gente no evento' })).statusCode).toBe(201);

    const l = await league(app, id, a);
    expect(row(l, a)).toMatchObject({ rank: 1, points: 2, breakdown: { adjustment: { count: 1, points: 2 } } });
    expect(row(l, b)).toMatchObject({ rank: 2, points: -0.5 });
    // O jogador vê o motivo no extrato.
    expect(l.me.events).toEqual([expect.objectContaining({ kind: 'adjustment', points: 2, reason: 'Torneio presencial na loja' })]);
    // Bando: o desconto do membro (dado enquanto ele estava no bando) + o bônus do bando.
    expect(l.standings.crews).toEqual([expect.objectContaining({ rank: 1, points: 2.5, adjustment: 3, scorers: 1, crew: expect.objectContaining({ id: crew.id }) })]);

    const seen = await league(app, id, admin);
    expect(seen.adjustments).toHaveLength(3);
    expect(seen.adjustments[2]).toMatchObject({ crewId: crew.id, target: 'Bando B', points: 3 });
    expect((await call(app, 'DELETE', `${url}/${seen.adjustments[0].id}`, admin)).statusCode).toBe(204);
    expect(row(await league(app, id), a)).toBeUndefined();
  });
});

describe('Liga: pontuação por bando', () => {
  it('o bando recebe os pontos feitos enquanto o jogador estava nele; trocar de bando não leva os pontos', async () => {
    const { app, db, set } = setup();
    const real = Date.now();
    const admin = login(db, 'admin');
    const [a, b, c, d] = [login(db), login(db), login(db), login(db)];
    const id = await newLeague(app, admin);

    // a e b entram no Bando 1 uma hora antes das partidas; c fica sem bando por enquanto.
    set(real - HOUR);
    const one = (await call(app, 'POST', '/api/crews', a, { name: 'Bando 1' })).json();
    await call(app, 'POST', `/api/crews/${one.id}/join`, b);
    for (let i = 0; i < 2; i++) await record(db, app, a, c);
    await record(db, app, b, d);

    // Depois das partidas: c cria o Bando 2 (os pontos de antes não vão para ele) e b troca de bando.
    set(real + HOUR);
    const two = (await call(app, 'POST', '/api/crews', c, { name: 'Bando 2' })).json();
    await call(app, 'POST', `/api/crews/${one.id}/leave`, b);
    await call(app, 'POST', `/api/crews/${two.id}/join`, b);

    const l = await league(app, id, b);
    // a: 2 vitórias + primeira partida = 0,75; b: 1 vitória + primeira partida = 0,5; c e d: só a primeira partida.
    expect(row(l, a)).toMatchObject({ points: 0.75, crew: { id: one.id } });
    // A mini logo é a do bando atual; os pontos ficaram no bando da época.
    expect(row(l, b)).toMatchObject({ points: 0.5, crew: { id: two.id } });
    expect(l.standings.crews).toEqual([
      expect.objectContaining({ rank: 1, points: 1.25, scorers: 2, crew: expect.objectContaining({ id: one.id, name: 'Bando 1' }), top: [expect.objectContaining({ userId: a.id, points: 0.75 }), expect.objectContaining({ userId: b.id, points: 0.5 })] }),
    ]);
    // O bando de quem pede aparece mesmo sem pontos.
    expect(l.me.crew).toMatchObject({ rank: null, points: 0, crew: { id: two.id } });
    expect(l.me.row).toMatchObject({ points: 0.5 });

    // Só os N que mais pontuaram contam para o bando.
    await call(app, 'PUT', `/api/admin/leagues/${id}`, admin, { rules: { crewTop: 1 } });
    expect((await league(app, id)).standings.crews[0]).toMatchObject({ points: 0.75, scorers: 2 });

    // Bando desfeito sai da classificação; os pontos dos jogadores ficam.
    await call(app, 'DELETE', `/api/crews/${one.id}`, a);
    const after = await league(app, id);
    expect(after.standings.crews).toEqual([]);
    expect(row(after, a)).toMatchObject({ points: 0.75, crew: null });
  });

  it('vitória na ranqueada contra alguém do mesmo bando não pontua nem gasta o teto do dia', async () => {
    const { app, db, set } = setup();
    const real = Date.now();
    const admin = login(db, 'admin');
    const [a, b, c, d] = [login(db), login(db), login(db), login(db)];
    const id = await newLeague(app, admin);

    // a e b no Bando 1 antes das partidas; c no Bando 2; d sem bando.
    set(real - HOUR);
    const one = (await call(app, 'POST', '/api/crews', a, { name: 'Bando 1' })).json();
    await call(app, 'POST', `/api/crews/${one.id}/join`, b);
    await call(app, 'POST', '/api/crews', c, { name: 'Bando 2' });
    // a ganha 4 vezes do colega de bando (o teto do dia) e depois de c e de d.
    for (let i = 0; i < 4; i++) await record(db, app, a, b);
    await record(db, app, a, c);
    await record(db, app, a, d);
    // Na partida casual a vitória já não conta; a primeira partida do dia contra o colega segue valendo.
    await record(db, app, b, a, 'casual');

    let l = await league(app, id);
    // a: só as 2 vitórias contra outros bandos/sem bando + a primeira partida = 0,75.
    expect(row(l, a)).toMatchObject({ points: 0.75, breakdown: { rankedWin: { count: 2, points: 0.5 }, firstMatch: { count: 1 } } });
    expect(row(l, b)).toMatchObject({ points: 0.25, breakdown: { firstMatch: { count: 1 } } });

    // Sair do bando ou desfazê-lo depois não libera os pontos: vale o bando da hora da partida.
    set(real + HOUR);
    await call(app, 'DELETE', `/api/crews/${one.id}`, a);
    l = await league(app, id);
    expect(row(l, a)!.breakdown.rankedWin).toMatchObject({ count: 2 });

    // Quem só entrou no bando depois da partida não trava nada.
    const [e, f] = [login(db), login(db)];
    set(real - HOUR);
    await record(db, app, e, f);
    set(real + 2 * HOUR);
    const three = (await call(app, 'POST', '/api/crews', e, { name: 'Bando 3' })).json();
    await call(app, 'POST', `/api/crews/${three.id}/join`, f);
    l = await league(app, id);
    expect(row(l, e)!.breakdown.rankedWin).toMatchObject({ count: 1 });
  });

  it('a classificação fica em memória por alguns segundos e refaz quando a liga ou um bando muda', async () => {
    const { app, db, set } = setup();
    const start = Date.now();
    const admin = login(db, 'admin');
    const [a, b] = [login(db), login(db)];
    const id = await newLeague(app, admin);
    expect((await league(app, id)).standings.players).toEqual([]);
    await record(db, app, a, b);
    // Uma partida nova aparece quando o prazo da memória vence.
    expect((await league(app, id)).standings.players).toEqual([]);
    set(start + TABLE_TTL_MS + 1);
    expect((await league(app, id)).standings.players).toHaveLength(2);
    // O resumo da lista usa a mesma classificação.
    expect((await call(app, 'GET', '/api/leagues', a)).json().leagues[0]).toMatchObject({ id, status: 'running', players: 2, me: { rank: 1, points: 0.5 }, leader: { points: 0.5 } });
  });
});
