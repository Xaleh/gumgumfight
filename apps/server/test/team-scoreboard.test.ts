// Placar do Bot do Time contra o Time (D18): o nível do bot fica na partida e o Dev vê vitórias e derrotas do
// Bot do Time contra quem é do Time, por deck do bot e por Líder de quem jogou, com a nota média.

import { type Action, actingPlayer, applyAction, type CardData, chooseSimpleBotAction, createGame, type DeckList } from '@gumgum/engine';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, setUserTeam, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import { seed } from '../src/seed';
import { wilson } from '../src/team/store';

type App = ReturnType<typeof buildApp>;

function setup(path = ':memory:') {
  const db = openDb(path);
  seed(db);
  return { db, app: buildApp(db, { server: { cardImages: true } }) };
}

let n = 0;
function login(db: DB, role: Role = 'player', team = false) {
  n++;
  const u = upsertGoogleUser(db, { sub: `placar-${n}`, email: `p${n}@example.com`, emailVerified: true, name: `P${n}`, picture: null });
  setUserRole(db, u.id, role);
  setUserTeam(db, u.id, team);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-p${n}-0123456789abcdef` } };
}

const decksCache = new Map<string, { decks: [DeckList, DeckList]; cards: CardData[] }>();
async function decksAndCards(app: App, ids: [string, string]) {
  const key = ids.join('|');
  if (!decksCache.has(key)) {
    const [a, b] = await Promise.all(ids.map(async (id) => (await app.inject(`/api/decks/${id}`)).json()));
    decksCache.set(key, { decks: [a.deck, b.deck], cards: [...a.cards, ...b.cards] });
  }
  return decksCache.get(key)!;
}

/** Grava uma partida do navegador contra o bot: o assento 0 é de quem envia, o 1 é do bot. */
async function upload(app: App, who: { headers: Record<string, string> }, opts: { seed: number; ids?: [string, string]; botLevel?: unknown }) {
  const ids = opts.ids ?? ['st01-luffy', 'st02-kid'];
  const { decks, cards } = await decksAndCards(app, ids);
  let state = createGame({ seed: opts.seed, cards, players: [{ name: 'A', deck: decks[0] }, { name: 'B', deck: decks[1] }] });
  const actions: Action[] = [];
  while (state.phase !== 'gameover' && actions.length < 3000) {
    const a = chooseSimpleBotAction(state, actingPlayer(state)!);
    actions.push(a);
    state = applyAction(state, a);
  }
  const res = await app.inject({
    method: 'POST',
    url: '/api/matches',
    headers: who.headers,
    payload: { mode: 'bot', format: 'egb', seed: opts.seed, deckIds: ids, decks, actions, ...(opts.botLevel === undefined ? {} : { botLevel: opts.botLevel }) },
  });
  expect(res.statusCode, res.body).toBe(200);
  return res.json().id as number;
}

const levelOf = (db: DB, id: number) => (db.prepare('SELECT bot_level FROM matches WHERE id = ?').get(id) as { bot_level: string | null }).bot_level;

/** O resultado de uma partida gravada, escolhido pelo teste: 'bot', 'human' ou empate. */
function setResult(db: DB, id: number, winner: 'bot' | 'human' | 'draw') {
  db.prepare("UPDATE match_seats SET won = CASE WHEN controller = ? THEN 1 ELSE 0 END WHERE match_id = ?").run(winner, id);
}

describe('nível do bot na partida', () => {
  it('o navegador envia o nível; o do Bot do Time só vale de quem é do Time', async () => {
    const { app, db } = setup();
    const member = login(db, 'player', true);
    const outsider = login(db);
    expect(levelOf(db, await upload(app, member, { seed: 11, botLevel: 'team' }))).toBe('team');
    expect(levelOf(db, await upload(app, outsider, { seed: 11, botLevel: 'team' }))).toBeNull();
    expect(levelOf(db, await upload(app, outsider, { seed: 11, botLevel: 'hard' }))).toBe('hard');
    expect(levelOf(db, await upload(app, outsider, { seed: 11, botLevel: 'chefe' }))).toBeNull();
    expect(levelOf(db, await upload(app, outsider, { seed: 11 }))).toBeNull();
  }, 60_000);

  it('a nota com o nível completa a partida gravada sem ele, e não troca o nível que ela já tem', async () => {
    const { app, db } = setup();
    const member = login(db, 'player', true);
    const plain = await upload(app, member, { seed: 11 });
    const hard = await upload(app, member, { seed: 11, botLevel: 'hard' });
    for (const matchId of [plain, hard]) {
      const res = await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: member.headers, payload: { matchId, level: 'team', rating: 3 } });
      expect(res.statusCode, res.body).toBe(201);
    }
    expect(levelOf(db, plain)).toBe('team');
    expect(levelOf(db, hard)).toBe('hard');
  }, 60_000);

  it('ao criar a coluna, as partidas antigas recebem o nível das notas e dos torneios da Sala do Tempo', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'gg-placar-')), 'db.sqlite');
    const { app, db } = setup(path);
    const member = login(db, 'player', true);
    const rated = await upload(app, member, { seed: 11 });
    const res = await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: member.headers, payload: { matchId: rated, level: 'team', rating: 4 } });
    expect(res.statusCode, res.body).toBe(201);
    const tournament = await upload(app, member, { seed: 12 });
    db.prepare("UPDATE matches SET queue = 'tournament' WHERE id = ?").run(tournament);
    const plain = await upload(app, member, { seed: 13 });
    // O banco como era antes do D18: sem a coluna.
    db.exec('DROP INDEX matches_bot_level; ALTER TABLE matches DROP COLUMN bot_level');
    await app.close();
    db.close();

    const again = openDb(path);
    expect(levelOf(again, rated)).toBe('team');
    expect(levelOf(again, tournament)).toBe('team');
    expect(levelOf(again, plain)).toBeNull();
    again.close();
  }, 60_000);
});

describe('placar do Bot do Time contra o Time', () => {
  it('só o Dev abre; conta as partidas do Bot do Time contra o Time nos últimos 30 dias, por deck e por Líder', async () => {
    const { app, db } = setup();
    const dev = login(db, 'dev');
    const member = login(db, 'player', true);
    const outsider = login(db);
    const admin = login(db, 'admin');

    const board = (who?: { headers: Record<string, string> }, query = '') => app.inject({ url: `/api/bot/scoreboard${query}`, headers: who?.headers ?? {} });
    expect((await board()).statusCode).toBe(401);
    expect((await board(outsider)).json().errorCode).toBe('teamOnly');
    expect((await board(admin)).json().errorCode).toBe('teamOnly');
    expect((await board(member)).json().errorCode).toBe('devOnly');
    expect((await board(dev, '?days=0')).json().errorCode).toBe('invalidDays');
    expect((await board(dev, '?days=400')).statusCode).toBe(400);

    // Vazio: a linha de base ainda sem partidas.
    const empty = (await board(dev)).json();
    expect(empty).toMatchObject({ days: 30, players: 0, byDeck: [], byLeader: [] });
    expect(empty.total).toMatchObject({ games: 0, winRate: null, low: null, avgRating: null });

    // Contam: o membro do Time contra o Bot do Time. O bot ganha uma, perde uma e empata uma.
    const won = await upload(app, member, { seed: 11, botLevel: 'team' });
    const lost = await upload(app, member, { seed: 12, botLevel: 'team' });
    const draw = await upload(app, member, { seed: 13, ids: ['st02-kid', 'st01-luffy'], botLevel: 'team' });
    setResult(db, won, 'bot');
    setResult(db, lost, 'human');
    setResult(db, draw, 'draw');
    // Não contam: outro nível, quem não é do Time, partida de mais de 30 dias.
    setResult(db, await upload(app, member, { seed: 14, botLevel: 'hard' }), 'bot');
    const foreign = await upload(app, outsider, { seed: 15 });
    db.prepare("UPDATE matches SET bot_level = 'team' WHERE id = ?").run(foreign);
    setResult(db, foreign, 'bot');
    const old = await upload(app, member, { seed: 16, botLevel: 'team' });
    db.prepare("UPDATE matches SET created_at = datetime('now', '-40 days') WHERE id = ?").run(old);
    setResult(db, old, 'bot');

    // A nota de cada partida é a média das notas dela; a do placar, a média das partidas com nota.
    const rate = async (who: { headers: Record<string, string> }, matchId: number, rating: number) =>
      expect((await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: who.headers, payload: { matchId, level: 'team', rating } })).statusCode).toBe(201);
    await rate(member, won, 4);
    await rate(dev, won, 2);
    await rate(member, lost, 5);

    const res = await board(dev);
    expect(res.statusCode, res.body).toBe(200);
    const b = res.json();
    const ci = wilson(1, 2)!;
    expect(b.players).toBe(1);
    expect(b.total).toEqual({ games: 3, botWins: 1, botLosses: 1, draws: 1, winRate: 0.5, low: ci.low, high: ci.high, rated: 2, avgRating: 4 });
    const kid = db.prepare("SELECT leader FROM decks WHERE id = 'st02-kid'").get() as { leader: string };
    const luffy = db.prepare("SELECT leader FROM decks WHERE id = 'st01-luffy'").get() as { leader: string };
    expect(b.byDeck).toEqual([
      expect.objectContaining({ deckId: 'st02-kid', deckName: expect.any(String), leader: kid.leader, games: 2, botWins: 1, botLosses: 1, draws: 0, rated: 2, avgRating: 4 }),
      expect.objectContaining({ deckId: 'st01-luffy', leader: luffy.leader, games: 1, botWins: 0, botLosses: 0, draws: 1, winRate: null, rated: 0, avgRating: null }),
    ]);
    expect(b.byLeader).toEqual([
      expect.objectContaining({ leader: luffy.leader, games: 2, botWins: 1, botLosses: 1 }),
      expect.objectContaining({ leader: kid.leader, games: 1, draws: 1 }),
    ]);
    expect(b.leaders[luffy.leader].name).toEqual(expect.any(String));
    expect(b.leaders[kid.leader].name).toEqual(expect.any(String));
    // Com 60 dias, a partida antiga entra.
    expect((await board(dev, '?days=60')).json().total).toMatchObject({ games: 4, botWins: 2 });
  }, 120_000);

  it('intervalo de Wilson: dentro de 0 a 1 e mais estreito com mais partidas', () => {
    expect(wilson(0, 0)).toBeNull();
    const few = wilson(5, 10)!;
    const many = wilson(50, 100)!;
    expect(few.low).toBeGreaterThan(0.18);
    expect(few.high).toBeLessThan(0.82);
    expect(many.high - many.low).toBeLessThan(few.high - few.low);
    expect(wilson(10, 10)!.high).toBe(1);
    expect(wilson(0, 10)!.low).toBe(0);
  });
});
