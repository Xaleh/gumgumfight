// Detalhamento do deck (plano Capitão): taxa de vitória por carta e contra cada Líder.
import { type Action, actingPlayer, applyAction, type CardData, chooseSimpleBotAction as chooseBotAction, createGame, type DeckList } from '@gumgum/engine';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, setSupporter, upsertGoogleUser } from '../src/auth/store';
import type { ServerOptions } from '../src/config';
import { type DB, openDb } from '../src/db';
import { seed } from '../src/seed';

const luffy = JSON.parse(readFileSync(join(__dirname, '../../../data/decks/st01-luffy.json'), 'utf8')) as DeckList;
const ALICE = { 'x-deck-owner': 'alice-0123456789abcdef' };

function setup(server: Partial<ServerOptions> = {}) {
  const db = openDb(':memory:');
  seed(db);
  return { db, app: buildApp(db, { server: { cardImages: false, ...server } }) };
}
type App = ReturnType<typeof setup>['app'];

function playOut(decks: [DeckList, DeckList], cards: CardData[], s: number) {
  let state = createGame({ seed: s, cards, players: [{ name: 'A', deck: decks[0] }, { name: 'B', deck: decks[1] }] });
  const actions: Action[] = [];
  while (state.phase !== 'gameover' && actions.length < 3000) {
    const a = chooseBotAction(state, actingPlayer(state)!);
    actions.push(a);
    state = applyAction(state, a);
  }
  return { seed: s, actions, winner: state.winner };
}

/** Joga com o deck salvo `id` contra `opp` e grava a partida; devolve se o deck venceu. */
async function play(app: App, id: string, opp: string, s: number) {
  const [a, b] = await Promise.all([id, opp].map(async (d) => (await app.inject(`/api/decks/${d}`)).json()));
  const decks = [a.deck, b.deck] as [DeckList, DeckList];
  const r = playOut(decks, [...a.cards, ...b.cards], s);
  const res = await app.inject({
    method: 'POST',
    url: '/api/matches',
    headers: ALICE,
    payload: { mode: 'bot', format: 'egb', seed: r.seed, deckIds: [id, opp], decks, actions: r.actions },
  });
  expect(res.statusCode).toBe(200);
  return r.winner === 0;
}

function account(db: DB, tier: 'grumete' | 'capitao' | null) {
  const u = upsertGoogleUser(db, { sub: `dd-${tier}`, email: `dd-${tier}@example.com`, emailVerified: true, name: `DD ${tier}`, picture: null });
  if (tier) setSupporter(db, u.id, tier, null);
  return { cookie: `gg_session=${createSession(db, u.id)}` };
}

describe('detalhamento do deck', () => {
  it('taxa de vitória por carta e contra cada Líder, com as partidas do deck salvo', async () => {
    const { app } = setup();
    const id = (await app.inject({ method: 'POST', url: '/api/decks', headers: ALICE, payload: { name: 'Meu Luffy', leader: luffy.leader, cards: luffy.cards } })).json().id;
    let wins = 0;
    for (const [s, opp] of [
      [1, 'st02-kid'],
      [2, 'st02-kid'],
      [3, 'st03-crocodile'],
    ] as const) {
      if (await play(app, id, opp, s)) wins++;
    }
    const res = await app.inject({ url: `/api/decks/${id}/details`, headers: ALICE });
    expect(res.statusCode).toBe(200);
    const d = res.json();
    expect(d).toMatchObject({ deckId: id, games: 3, wins });
    // Contra cada Líder: o Kid duas vezes, o Crocodile uma.
    expect(d.leaders.map((l: { leader: string; games: number }) => [l.leader, l.games])).toEqual([
      ['ST02-001', 2],
      ['ST03-001', 1],
    ]);
    expect(d.leaders.reduce((n: number, l: { wins: number }) => n + l.wins, 0)).toBe(wins);
    // Por carta: só as cartas da lista, cada uma nas 3 partidas; comprada e jogada nunca passam disso.
    const listed = new Set(luffy.cards.map((c) => c.id));
    expect(d.cards.length).toBeGreaterThan(0);
    for (const c of d.cards) {
      expect(listed.has(c.id)).toBe(true);
      expect(c).toMatchObject({ games: 3, wins });
      expect(c.drawn).toBeLessThanOrEqual(c.games);
      expect(c.played).toBeLessThanOrEqual(c.drawn);
      expect(c.drawnWins).toBeLessThanOrEqual(c.drawn);
    }
    expect(d.cards.some((c: { drawn: number }) => c.drawn > 0)).toBe(true);

    expect((await app.inject({ url: '/api/decks/nao-existe/details' })).statusCode).toBe(404);
  });

  it('com o apoio ligado, é do plano Capitão para cima', async () => {
    const { db, app } = setup({ support: { coffeeUrl: 'https://ko-fi.com/x' } });
    const id = (await app.inject({ method: 'POST', url: '/api/decks', headers: ALICE, payload: { name: 'Meu Luffy', leader: luffy.leader, cards: luffy.cards } })).json().id;
    const get = (headers: Record<string, string>) => app.inject({ url: `/api/decks/${id}/details`, headers });
    const anon = await get(ALICE);
    expect(anon.statusCode).toBe(403);
    expect(anon.json().errorCode).toBe('deckDetailsNeedsPlan');
    expect((await get(account(db, 'grumete'))).statusCode).toBe(403);
    expect((await get(account(db, 'capitao'))).json()).toMatchObject({ deckId: id, games: 0, cards: [], leaders: [] });
  });
});
