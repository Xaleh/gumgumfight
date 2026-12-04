// Torneio expresso (docs/plano-secao-sala-do-tempo.md, fase 2): um torneio simulado de uma pessoa só, com os decks do
// meta na proporção do último pacote do meta, que o servidor começa e toca sozinho.

import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, setUserTeam, upsertGoogleUser } from '../src/auth/store';
import { type DB, getDeck, openDb, upsertDeck } from '../src/db';
import type { MetaPack } from '../src/meta/pack';
import { saveMetaPack } from '../src/meta/store';
import type { Lobby } from '../src/online/lobby';
import { seed } from '../src/seed';
import { EXPRESS_CHAMBER, expressField, expressPreset, packMatchups, packWeights } from '../src/tournaments/express';
import { getTournament, listVirtuals } from '../src/tournaments/store';

/** Os decks do meta dos testes: cópias de Starter Decks que valem no Standard (os do repositório pedem cartas que a semente não tem). */
const META = [
  ['meta-ace', 'st13-ace'],
  ['meta-luffy', 'st21-luffy'],
  ['meta-yamato', 'st28-yamato'],
] as const;

function metaDecks(db: DB) {
  for (const [id, from] of META) {
    const d = getDeck(db, from)!;
    upsertDeck(db, { id, name: `Meta ${from}`, leader: d.leader, cards: d.cards }, 'builtin', null, 'meta');
  }
  return Object.fromEntries(META.map(([id]) => [id, getDeck(db, id)!.leader])) as Record<(typeof META)[number][0], string>;
}

/** Um pacote do meta só com o que o torneio expresso lê. */
function pack(over: Partial<MetaPack>): MetaPack {
  return {
    id: '2026-11-30',
    createdAt: '2026-11-30T04:00:00.000Z',
    source: 'meta',
    window: { days: 7, since: '2026-11-23 04:00:00' },
    tournaments: [],
    meta: null,
    matchupQueue: null,
    leaders: [],
    counters: {},
    cards: {},
    ...over,
  };
}
const packLeader = (leader: string, matchups: Array<[string, number, number]>) =>
  ({ leader, name: leader, reasons: [], matchups: matchups.map(([oppLeader, games, wins]) => ({ oppLeader, name: oppLeader, games, wins })) }) as unknown as MetaPack['leaders'][number];

function setup(opts: { botRooms?: boolean; meta?: boolean } = {}) {
  const db = openDb(':memory:');
  seed(db);
  const leaders = opts.meta === false ? null : metaDecks(db);
  const app = buildApp(db, { server: { cardImages: true, onlineBotRooms: opts.botRooms ?? true }, onlineRateLimit: 1e9, botDelayMs: 0 });
  return { db, app, leaders: leaders! };
}
type App = ReturnType<typeof buildApp>;

let n = 0;
function login(db: DB, role: Role = 'player', team = false) {
  const u = upsertGoogleUser(db, { sub: `ex-${++n}`, email: `ex${n}@example.com`, emailVerified: true, name: `E${n}`, picture: null });
  setUserRole(db, u.id, role);
  setUserTeam(db, u.id, team);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-ex-${n}-0123456789abcdef` } };
}
type Who = { id: string; headers: Record<string, string> };
const req = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: Who, payload?: object) => app.inject({ method, url, headers: who?.headers ?? {}, payload });
const lobbyOf = (app: App) => (app as unknown as { onlineLobby: Lobby }).onlineLobby;

type View = {
  id: string;
  status: string;
  round: number;
  roundStartedAt: string | null;
  me: { matchId: number | null; dropped: boolean } | null;
  rounds: Array<{ matches: Array<{ id: number; result: string | null; p1: { userId: string; virtual?: boolean }; p2: { userId: string; virtual?: boolean } | null }> }>;
};
const view = async (app: App, id: string, who: Who) => (await req(app, 'GET', `/api/tournaments/${id}`, who)).json() as View;

/** Joga a mesa do jogador na rodada atual: abre a sala contra o Bot do Time e desiste do jogo (derrota). */
async function loseTable(app: App, id: string, who: Who) {
  const v = await view(app, id, who);
  const matchId = v.me!.matchId!;
  const play = await req(app, 'POST', `/api/tournaments/${id}/matches/${matchId}/play`, who);
  expect(play.statusCode, play.body).toBe(200);
  const { roomId, token } = play.json();
  const room = lobbyOf(app).get(roomId)!;
  expect(room.data.botLevel).toBe('team');
  await app.inject({ method: 'POST', url: `/api/online/rooms/${roomId}/action`, payload: { t: token, seq: 0, action: { type: 'concede', player: room.seatOf(token) } } });
  return { roomId, matchId };
}

describe('Torneio expresso: o campo', () => {
  it('sem pacote do meta, partes iguais; com pacote, a primeira medida que diz algo, e quem falta fica com metade do menor', () => {
    expect(packWeights(null, ['A', 'B'])).toEqual({ basis: 'even', weights: new Map([['A', 1], ['B', 1]]) });
    expect(packWeights(pack({}), ['A', 'B']).basis).toBe('even');

    // Meta global: as partidas do Líder são a soma dos confrontos dele.
    const global = pack({ matchupQueue: 'weekly', leaders: [packLeader('A', [['B', 300, 180], ['C', 100, 40]]), packLeader('B', [['A', 100, 40]])] });
    const g = packWeights(global, ['A', 'B', 'C']);
    expect(g.basis).toBe('global');
    expect([...g.weights]).toEqual([['A', 400], ['B', 100], ['C', 50]]);
    // Os confrontos viram a matriz das mesas estatísticas (só entre os Líderes do campo e com partidas suficientes).
    expect(packMatchups(global, ['A', 'B'])).toEqual({ A: { B: 0.6 }, B: { A: 0.4 } });
    expect(packMatchups(pack({ leaders: [packLeader('A', [['B', 10, 9]])] }), ['A', 'B'])).toEqual({});

    // Sem o meta global: o meta semanal do pacote; sem ele, as aparições no top 8 dos torneios da semana.
    const weekly = pack({ meta: { source: 'site', played: [{ leader: 'A', games: 30, wins: 10 }], winning: [{ leader: 'B', games: 12, wins: 9 }] } });
    expect(packWeights(weekly, ['A', 'B'])).toEqual({ basis: 'meta', weights: new Map([['A', 30], ['B', 12]]) });
    const top = { id: 't', name: 'Semanal', finishedAt: null, players: 16, top: [{ rank: 1, leader: 'A', wins: 4, losses: 0 }, { rank: 2, leader: 'A', wins: 3, losses: 1 }, { rank: 3, leader: 'B', wins: 3, losses: 1 }] };
    expect(packWeights(pack({ source: 'tournaments', tournaments: [top] }), ['A', 'B', 'C'])).toEqual({ basis: 'tournaments', weights: new Map([['A', 2], ['B', 1], ['C', 0.5]]) });
    // Nenhum dos Líderes aparece no pacote: partes iguais.
    expect(packWeights(weekly, ['X', 'Y']).basis).toBe('even');
  });

  it('só os decks do meta que valem no Standard entram, na proporção do pacote; dois decks do mesmo Líder dividem a fatia', () => {
    const { db, leaders } = setup();
    const at = new Date();
    // Os decks do meta do repositório (OP14, OP17) pedem cartas que a semente não tem: ficam de fora.
    const even = expressField(db, null, at);
    expect(even).toMatchObject({ format: 'standard', spoilers: false, basis: 'even', pack: null });
    expect(even.decks.map((d) => d.deckId)).toEqual(['meta-ace', 'meta-luffy', 'meta-yamato']);
    for (const d of even.decks) expect(d.share).toBeCloseTo(1 / 3);

    const p = pack({
      matchupQueue: 'weekly',
      leaders: [packLeader(leaders['meta-ace'], [[leaders['meta-luffy'], 600, 330]]), packLeader(leaders['meta-luffy'], [[leaders['meta-ace'], 300, 135]])],
    });
    const field = expressField(db, p, at);
    expect(field).toMatchObject({ basis: 'global', pack: { id: '2026-11-30' } });
    // 600, 300 e (metade do menor) 150.
    expect(field.decks.map((d) => [d.deckId, Number(d.share.toFixed(4))])).toEqual([['meta-ace', 0.5714], ['meta-luffy', 0.2857], ['meta-yamato', 0.1429]]);
    expect(field.decks.reduce((s, d) => s + d.share, 0)).toBeCloseTo(1);
    expect(field.matchups[leaders['meta-ace']][leaders['meta-luffy']]).toBeCloseTo(0.55);

    // O evento: 2^rodadas jogadores, suíço sem top cut, cada Líder com o deck do meta dele e nenhuma fatia de "outros".
    const preset = expressPreset(field, 4, 'Expresso');
    expect(preset).toMatchObject({ id: EXPRESS_CHAMBER, players: 16, rounds: 4, topCut: null, format: 'standard' });
    expect(preset.leaders.map((l) => l.deck)).toEqual(['meta-ace', 'meta-luffy', 'meta-yamato']);

    const ace = getDeck(db, 'meta-ace')!;
    upsertDeck(db, { id: 'meta-ace-2', name: 'Meta Ace 2', leader: ace.leader, cards: ace.cards }, 'builtin', null, 'meta');
    const split = expressField(db, p, at);
    expect(split.decks.map((d) => [d.deckId, Number(d.share.toFixed(4))])).toEqual([['meta-ace', 0.2857], ['meta-ace-2', 0.2857], ['meta-luffy', 0.2857], ['meta-yamato', 0.1429]]);
  });
});

describe('Torneio expresso: rotas', () => {
  it('só o Time vê e abre; sem deck do meta jogável ou sem o bot do servidor, não abre', async () => {
    const { db, app } = setup();
    const fan = login(db);
    const team = login(db, 'player', true);
    expect((await req(app, 'GET', '/api/tournaments/express')).statusCode).toBe(401);
    expect((await req(app, 'GET', '/api/tournaments/express', fan)).statusCode).toBe(403);
    expect((await req(app, 'GET', '/api/tournaments/express', login(db, 'admin'))).statusCode).toBe(403);
    expect((await req(app, 'POST', '/api/tournaments/express', fan, { deckId: 'st21-luffy', rounds: 3 })).statusCode).toBe(403);
    const info = (await req(app, 'GET', '/api/tournaments/express', team)).json();
    expect(info).toMatchObject({ botRooms: true, minRounds: 2, maxRounds: 7, runs: [] });
    expect(info.field).toMatchObject({ format: 'standard', spoilers: false, basis: 'even', pack: null });
    expect(info.field.decks).toHaveLength(3);

    for (const rounds of [1, 8, 2.5, 'x', undefined]) {
      expect((await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st21-luffy', rounds })).json()).toMatchObject({ errorCode: 'invalidExpressRounds' });
    }
    // O deck do jogador precisa valer no Standard (o ST01 rotacionou).
    expect((await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st01-luffy', rounds: 3 })).json()).toMatchObject({ errorCode: 'deckNotAllowedInFormat' });
    expect((await req(app, 'POST', '/api/tournaments/express', team, { rounds: 3 })).json()).toMatchObject({ errorCode: 'chooseDeck' });

    const bare = setup({ meta: false });
    const alone = login(bare.db, 'player', true);
    expect((await req(bare.app, 'GET', '/api/tournaments/express', alone)).json().field.decks).toEqual([]);
    const refused = await req(bare.app, 'POST', '/api/tournaments/express', alone, { deckId: 'st21-luffy', rounds: 3 });
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ errorCode: 'expressNoDecks' });

    const off = setup({ botRooms: false });
    const member = login(off.db, 'player', true);
    expect((await req(off.app, 'GET', '/api/tournaments/express', member)).json().botRooms).toBe(false);
    expect((await req(off.app, 'POST', '/api/tournaments/express', member, { deckId: 'st21-luffy', rounds: 3 })).json()).toMatchObject({ errorCode: 'chamberNeedsBotRooms' });
  });

  it('abre já começado, com os virtuais nos decks do meta na proporção do pacote; fica fora das listas; um por vez', async () => {
    const { db, app, leaders } = setup();
    const team = login(db, 'player', true);
    const other = login(db, 'player', true);
    saveMetaPack(
      db,
      pack({ matchupQueue: 'weekly', leaders: [packLeader(leaders['meta-ace'], [[leaders['meta-luffy'], 600, 330]]), packLeader(leaders['meta-luffy'], [[leaders['meta-ace'], 300, 135]])] }),
    );
    const created = await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st21-luffy', rounds: 4, name: 'Expresso de teste' });
    expect(created.statusCode, created.body).toBe(201);
    const t = created.json();
    expect(t).toMatchObject({ name: 'Expresso de teste', status: 'running', round: 1, structure: 'swiss', topCut: null, swissRounds: 4, totalRounds: 4, standingsTotal: 16, canManage: true });
    expect(t.roundStartedAt).toBeTruthy();
    expect(t.chamber).toMatchObject({ express: true, size: 16, virtuals: 15, presetMissing: false, otherDecks: expect.any(Number) });
    expect(t.me).toMatchObject({ deckName: 'Luffy Vermelho (ST21)', dropped: false });
    expect(t.me.matchId).toBeTruthy();
    // Os 15 virtuais jogam só os decks do meta: 600, 300 e 150 de peso viram 9, 4 e 2 (maior resto).
    const virtuals = listVirtuals(db, t.id);
    const count = (deckId: string) => virtuals.filter((v) => v.deckId === deckId).length;
    expect([count('meta-ace'), count('meta-luffy'), count('meta-yamato')]).toEqual([9, 4, 2]);
    expect(t.chamber.leaders.map((l: { deckId: string; count: number }) => [l.deckId, l.count])).toEqual([['meta-ace', 9], ['meta-luffy', 4], ['meta-yamato', 2]]);
    expect(t.chamber.others).toEqual([]);
    // A rodada 1 já tem as 7 mesas só de virtuais decididas e a do jogador à espera.
    expect(t.rounds[0]).toMatchObject({ tables: 8, virtualTables: 7 });
    expect(t.rounds[0].matches).toHaveLength(1);

    // Não aparece na lista de torneios nem na de torneios simulados; quem abriu vê na lista dele, os outros não.
    expect((await req(app, 'GET', '/api/tournaments', team)).json().tournaments).toEqual([]);
    expect((await req(app, 'GET', '/api/tournaments?chamber=1', team)).json().tournaments).toEqual([]);
    const mine = (await req(app, 'GET', '/api/tournaments/express', team)).json();
    expect(mine.field).toMatchObject({ basis: 'global', pack: '2026-11-30' });
    expect(mine.runs).toHaveLength(1);
    expect(mine.runs[0]).toMatchObject({ id: t.id, status: 'running', round: 1, rounds: 4, players: 16, wins: 0, losses: 0, dropped: false, deckName: 'Luffy Vermelho (ST21)' });
    expect((await req(app, 'GET', '/api/tournaments/express', other)).json().runs).toEqual([]);

    // Um por vez, e ninguém mais entra nele.
    const again = await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st21-luffy', rounds: 2 });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toMatchObject({ errorCode: 'expressRunning', errorParams: { id: t.id } });
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/register`, other, { deckId: 'st21-luffy' })).statusCode).toBe(409);
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}`, team, { name: 'Outro', format: 'standard', structure: 'swiss' })).statusCode).toBe(409);
    // Outra conta do Time abre o dela.
    expect((await req(app, 'POST', '/api/tournaments/express', other, { deckId: 'st21-luffy', rounds: 2 })).statusCode).toBe(201);
  });

  it('a rodada seguinte sai sozinha quando a mesa do jogador termina, até o torneio encerrar', async () => {
    const { db, app } = setup();
    const team = login(db, 'player', true);
    const t = (await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st21-luffy', rounds: 2 })).json();
    expect(t).toMatchObject({ status: 'running', round: 1, standingsTotal: 4 });

    // Rodada 1: o jogador desiste do jogo contra o Bot do Time. A derrota entra no placar e a rodada 2 já sai iniciada.
    const first = await loseTable(app, t.id, team);
    let v = await view(app, t.id, team);
    expect(v).toMatchObject({ status: 'running', round: 2 });
    expect(v.roundStartedAt).toBeTruthy();
    expect(v.me!.matchId).not.toBe(first.matchId);
    expect(v.rounds[0].matches[0].result).toBeTruthy();
    expect(v.rounds[1].matches).toHaveLength(1);
    expect(db.prepare('SELECT COUNT(*) AS n FROM tournament_games WHERE tournament_id = ?').get(t.id)).toEqual({ n: 1 });
    let runs = (await req(app, 'GET', '/api/tournaments/express', team)).json().runs;
    expect(runs[0]).toMatchObject({ status: 'running', round: 2, wins: 0, losses: 1 });

    // Rodada 2 (a última): o fim do jogo encerra o torneio, sem ninguém apertar nada.
    await loseTable(app, t.id, team);
    v = await view(app, t.id, team);
    expect(v.status).toBe('finished');
    expect(getTournament(db, t.id)!.status).toBe('finished');
    runs = (await req(app, 'GET', '/api/tournaments/express', team)).json().runs;
    expect(runs[0]).toMatchObject({ status: 'finished', wins: 0, losses: 2, rank: expect.any(Number), dropped: false });
    expect(runs[0].finishedAt).toBeTruthy();

    // Encerrado, dá para abrir outro; o anterior fica no histórico.
    const next = await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st21-luffy', rounds: 3 });
    expect(next.statusCode, next.body).toBe(201);
    runs = (await req(app, 'GET', '/api/tournaments/express', team)).json().runs;
    expect(runs.map((r: { status: string }) => r.status)).toEqual(['running', 'finished']);
  }, 60_000);

  it('abandonar encerra o evento na hora; o resultado lançado à mão avança no passo do relógio', async () => {
    const { db, app } = setup();
    const team = login(db, 'player', true);
    const t = (await req(app, 'POST', '/api/tournaments/express', team, { deckId: 'st21-luffy', rounds: 3 })).json();
    // Quem abriu lança a própria vitória à mão: a rodada fica completa e o relógio dos torneios gera e inicia a seguinte.
    const m = t.rounds[0].matches[0];
    const result = m.p1.userId === team.id ? 'p1' : 'p2';
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, team, { result })).statusCode).toBe(200);
    expect((await view(app, t.id, team)).round).toBe(1);
    (app as unknown as { tournamentTick: () => unknown }).tournamentTick();
    let v = await view(app, t.id, team);
    expect(v).toMatchObject({ status: 'running', round: 2 });
    expect(v.roundStartedAt).toBeTruthy();

    // O jogador sai: as rodadas que faltam são só mesas estatísticas, e o torneio encerra na resposta.
    const left = await req(app, 'DELETE', `/api/tournaments/${t.id}/register`, team);
    expect(left.statusCode, left.body).toBe(200);
    expect(left.json()).toMatchObject({ status: 'finished' });
    v = await view(app, t.id, team);
    expect(v.me).toMatchObject({ dropped: true });
    const run = (await req(app, 'GET', '/api/tournaments/express', team)).json().runs[0];
    expect(run).toMatchObject({ status: 'finished', wins: 1, losses: 1, dropped: true });
    // Todas as rodadas saíram.
    expect((db.prepare('SELECT MAX(round) AS r FROM tournament_matches WHERE tournament_id = ?').get(t.id) as { r: number }).r).toBe(3);
  });
});
