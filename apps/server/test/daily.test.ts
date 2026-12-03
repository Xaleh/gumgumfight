import { type Action, buildChallenge, type CardData, type ChallengeMove, type DeckList, type GameState, resolveMove, runChallenge } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { DAILY_CATALOG } from '../src/daily/catalog';
import { allChallenges, EXPLAIN_MAX, HINT_MAX, verifyChallenge } from '../src/daily/challenges';
import { calibrate, dayOf, type Rhythm, WEEK_LEVELS, weekRhythm } from '../src/daily/store';
import { type DB, getCards, getDeck, openDb } from '../src/db';
import { seed } from '../src/seed';

const DAY_MS = 86_400_000;
/** 12/10/2026, meio-dia em Brasília. */
const T0 = Date.UTC(2026, 9, 12, 15);

/**
 * Por padrão sem o ritmo da semana: a fila sai na ordem de base, que é o que a maioria dos testes olha. Os testes do
 * ritmo passam `weekRhythm`.
 */
function setup(rhythm: Rhythm = () => null) {
  const clock = { t: T0 };
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => clock.t, dailyRhythm: rhythm });
  return { db, app, clock };
}

/** Os desafios que a fila automática publica, na ordem do catálogo (os aposentados só saem com data fixa). */
const QUEUE = DAILY_CATALOG.filter((c) => !c.retired);
type App = ReturnType<typeof buildApp>;

const browser = (id: string) => ({ headers: { 'x-deck-owner': `daily-browser-${id}-0123456789abcdef` } });
let n = 0;
function login(db: DB, role: Role) {
  const u = upsertGoogleUser(db, { sub: `dsub-${++n}`, email: `d${n}@example.com`, emailVerified: true, name: `D${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `dbrowser-${n}-0123456789abcdef` } };
}

const today = (app: App, who = browser('a')) => app.inject({ method: 'GET', url: '/api/daily', headers: who.headers });
/** Fixa o desafio `id` no dia do relógio (ainda não publicado): é ele que sai hoje, seja qual for a fila. */
async function pinToday(app: App, db: DB, clock: { t: number }, id: string) {
  const r = await app.inject({ method: 'PUT', url: `/api/admin/daily/challenges/${id}/pin`, headers: login(db, 'admin').headers, payload: { day: dayOf(clock.t) } });
  expect(r.statusCode, r.body).toBe(200);
}
const play = (app: App, day: string, actions: Action[], who = browser('a')) =>
  app.inject({ method: 'POST', url: '/api/daily/play', headers: who.headers, payload: { day, actions } });

/** Joga as jogadas escritas pela API, como o navegador faz: cada jogada sobre a visão que o servidor devolveu. */
async function playLine(app: App, day: string, view: GameState, moves: ChallengeMove[], who = browser('a')) {
  const actions: Action[] = [];
  let last: { status: string; view: GameState; result: { attempts: number; solved: boolean }; streak: { current: number; best: number }; error?: unknown } | null = null;
  for (const m of moves) {
    actions.push(...resolveMove(last?.view ?? view, m));
    const r = await play(app, day, actions, who);
    expect(r.statusCode).toBe(200);
    last = r.json();
    expect(last!.error).toBeUndefined();
    if (last!.status !== 'playing') break;
  }
  return last!;
}

describe('desafio do dia: fila', () => {
  it('sem ritmo, cada dia publica o próximo da fila; depois de todos, recomeça pelo publicado há mais tempo', async () => {
    const { app, clock } = setup();
    for (const [i, c] of QUEUE.entries()) {
      clock.t = T0 + i * DAY_MS;
      const g = (await today(app, browser(`fila-${i}`))).json();
      expect(g.number).toBe(i + 1);
      expect(g.challenge.id).toBe(c.id);
    }
    clock.t = T0 + QUEUE.length * DAY_MS;
    const again = (await today(app)).json();
    expect(again.challenge.id).toBe(QUEUE[0].id);
    expect(again.number).toBe(QUEUE.length + 1);
  });

  it('a solução de cada desafio do catálogo resolve e a linha errada falha, pela API (como o navegador joga)', async () => {
    const { db, app, clock } = setup();
    // Cada um sai com data fixa, um por dia: os aposentados também são conferidos.
    for (const [i, c] of DAILY_CATALOG.entries()) {
      clock.t = T0 + i * DAY_MS;
      await pinToday(app, db, clock, c.id);
      const g = (await today(app, browser(`ok-${i}`))).json();
      expect(g.challenge.id).toBe(c.id);
      const done = await playLine(app, g.day, g.view, c.solution, browser(`ok-${i}`));
      expect(done.status, c.id).toBe('solved');
      const bad = await playLine(app, g.day, g.view, c.wrong, browser(`erro-${i}`));
      expect(bad.status, c.id).toBe('failed');
      expect(bad.result, c.id).toEqual({ attempts: 1, solved: false, hinted: false });
    }
  }, 120_000);

  it('o dia publicado não muda, e o dia vira à meia-noite de Brasília', async () => {
    const { app, clock } = setup();
    const a = (await today(app)).json();
    clock.t = T0 + 3 * 3_600_000; // 15h em Brasília
    expect((await today(app)).json()).toMatchObject({ day: a.day, number: 1 });
    expect(dayOf(Date.UTC(2026, 9, 13, 2, 59))).toBe('2026-10-12');
    expect(dayOf(Date.UTC(2026, 9, 13, 3, 0))).toBe('2026-10-13');
  });
});

describe('desafio do dia: tentativas e sequência', () => {
  it('conta as tentativas até resolver; depois o resultado não muda', async () => {
    const { app } = setup();
    const g = (await today(app)).json();
    const c = QUEUE[0];
    expect(g.result).toEqual({ attempts: 0, solved: false, hinted: false });
    await playLine(app, g.day, g.view, c.wrong);
    await playLine(app, g.day, g.view, c.wrong);
    const ok = await playLine(app, g.day, g.view, c.solution);
    expect(ok.result).toEqual({ attempts: 3, solved: true, hinted: false });
    expect(ok.streak).toMatchObject({ current: 1, best: 1 });
    await playLine(app, g.day, g.view, c.wrong);
    const after = (await today(app)).json();
    expect(after.result).toEqual({ attempts: 3, solved: true, hinted: false });
    expect(after.stats).toEqual({ opened: 1, players: 1, solvers: 1, avgAttempts: 3 });
    // Tentativa ainda em andamento não conta.
    const other = browser('b');
    await play(app, g.day, resolveMove(g.view, c.solution[0]), other);
    expect((await today(app, other)).json().result).toEqual({ attempts: 0, solved: false, hinted: false });
  });

  it('dias seguidos formam a sequência; pular um dia zera', async () => {
    const { app, clock } = setup();
    const solveToday = async () => {
      const g = (await today(app)).json();
      const c = DAILY_CATALOG.find((x) => x.id === g.challenge.id)!;
      return playLine(app, g.day, g.view, c.solution);
    };
    await solveToday();
    clock.t += DAY_MS;
    expect((await solveToday()).streak).toMatchObject({ current: 2, best: 2 });
    // Ontem resolvido e hoje ainda não: a sequência continua valendo.
    clock.t += DAY_MS;
    expect((await today(app)).json().streak).toMatchObject({ current: 2, best: 2 });
    // Pulou um dia: zera, e o recorde fica.
    clock.t += DAY_MS;
    const g = (await today(app)).json();
    expect(g.streak).toMatchObject({ current: 0, best: 2, solved: 2 });
    expect(g.history.map((h: { solved: boolean }) => h.solved)).toEqual([false, false, true, true]);
  });

  it('o desafio de ontem ainda aceita jogadas; o de antes de ontem, não', async () => {
    const { app, clock } = setup();
    const g = (await today(app)).json();
    clock.t += DAY_MS;
    const c = QUEUE[0];
    expect((await playLine(app, g.day, g.view, c.solution)).status).toBe('solved');
    clock.t += DAY_MS;
    expect((await play(app, g.day, [])).statusCode).toBe(409);
  });
});

describe('desafio do dia: segurança', () => {
  it('a resposta não leva a solução nem as cartas escondidas do oponente', async () => {
    const { db, app, clock } = setup();
    await pinToday(app, db, clock, 'isca');
    const r = await today(app);
    const text = r.body;
    expect(text).not.toMatch(/solution|wrong/);
    // A Vida do oponente no "isca" é Doflamingo (ST03-009): escondida.
    expect(text).not.toContain('ST03-009');
    const g = r.json();
    expect(Object.keys(g.view.cards).some((uid: string) => uid.includes('ST0'))).toBe(false);
    expect(g.view.players[1].life.every((u: string) => g.view.cards[u].cardId === '?')).toBe(true);
  });

  it('com a mão revelada no enunciado, o jogador vê a mão do oponente', async () => {
    const { db, app, clock } = setup();
    await pinToday(app, db, clock, 'reforco');
    const g = (await today(app)).json();
    expect(g.challenge).toMatchObject({ id: 'reforco', revealHand: true });
    expect(g.view.players[1].hand.map((u: string) => g.view.cards[u].cardId).sort()).toEqual(['ST03-006', 'ST03-011']);
    expect(g.view.players[1].life.every((u: string) => g.view.cards[u].cardId === '?')).toBe(true);
  });

  it('recusa jogada do oponente, uid inventado, dono ausente e corpo malformado', async () => {
    const { app } = setup();
    const g = (await today(app)).json();
    const r1 = (await play(app, g.day, [{ type: 'endTurn', player: 1 }])).json();
    expect(r1).toMatchObject({ status: 'playing', applied: 0 });
    expect(r1.error).toBeDefined();
    const r2 = (await play(app, g.day, [{ type: 'attack', player: 0, attacker: 'p0-1', target: 'p1-1' }])).json();
    expect(r2.error).toBeDefined();
    expect((await app.inject({ method: 'POST', url: '/api/daily/play', payload: { day: g.day, actions: [] } })).statusCode).toBe(400);
    expect((await play(app, g.day, 'x' as unknown as Action[])).statusCode).toBe(400);
    expect((await play(app, '2020-01-01', [])).statusCode).toBe(409);
  });

  it('a fila na Administração é só para admin', async () => {
    const { db, app } = setup();
    await today(app);
    expect((await app.inject({ method: 'GET', url: '/api/admin/daily' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/api/admin/daily', headers: login(db, 'player').headers })).statusCode).toBe(403);
    const r = (await app.inject({ method: 'GET', url: '/api/admin/daily', headers: login(db, 'admin').headers })).json();
    expect(r.published).toHaveLength(1);
    expect(r.queue[0]).toMatchObject({ id: QUEUE[1].id, day: dayOf(T0 + DAY_MS) });
    expect(JSON.stringify(r)).not.toMatch(/solution/);
  });
});

// ------------------------------------------------------------------ editor de desafios (Administração)

/** Desafio do editor: a mesa do "isca" com os decks prontos, e as jogadas em ações reais (como o editor grava). */
function editorChallenge(db: DB) {
  const isca = DAILY_CATALOG.find((c) => c.id === 'isca')!;
  const { solution, wrong, id: _id, retired: _retired, ...spec } = isca;
  const decks = isca.decks.map((d) => getDeck(db, d)!) as unknown as [DeckList, DeckList];
  const cards = getCards(db, [...new Set(decks.flatMap((d) => [d.leader, ...d.cards.map((c) => c.id)]))]) as CardData[];
  const start = buildChallenge({ seed: spec.seed, cards, players: [{ name: 'a', deck: decks[0] }, { name: 'b', deck: decks[1] }] }, isca);
  const record = (moves: ChallengeMove[]) => {
    const acc: Action[] = [];
    for (const m of moves) {
      const run = runChallenge(start, isca, acc);
      if (run.status !== 'playing') break;
      acc.push(...resolveMove(run.state, m));
    }
    return acc;
  };
  return { spec, solution: record(solution), wrong: record(wrong), cards, decks };
}

const admin = (app: App, db: DB, method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object, role: Role = 'admin') =>
  app.inject({ method, url, headers: login(db, role).headers, payload });

describe('desafio do dia: editor da Administração', () => {
  it('só admin lista e salva', async () => {
    const { db, app } = setup();
    expect((await app.inject({ method: 'GET', url: '/api/admin/daily/challenges' })).statusCode).toBe(401);
    expect((await admin(app, db, 'GET', '/api/admin/daily/challenges', undefined, 'player')).statusCode).toBe(403);
    expect((await admin(app, db, 'POST', '/api/admin/daily/challenges', {}, 'organizer')).statusCode).toBe(403);
  });

  it('salva o desafio conferido, com as listas congeladas, e ele entra na fila depois do catálogo', async () => {
    const { db, app, clock } = setup();
    const c = editorChallenge(db);
    const r = await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: c.spec, solution: c.solution, wrong: c.wrong, note: '  cópia do isca  ' });
    expect(r.statusCode).toBe(201);
    const { id, next } = r.json();
    expect(id).toMatch(/^a-[0-9a-f]{10}$/);
    expect(next).toBe(QUEUE.length);
    const row = db.prepare('SELECT spec, note FROM daily_challenges WHERE id = ?').get(id) as { spec: string; note: string };
    expect(row.note).toBe('cópia do isca');
    expect(JSON.parse(row.spec).lists.map((l: DeckList) => l.leader)).toEqual(['ST01-001', 'ST03-001']);

    const list = (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().challenges;
    expect(list).toHaveLength(DAILY_CATALOG.length + 1);
    expect(list.at(-1)).toMatchObject({ id, source: 'admin', goal: 'lethal', days: [], next: QUEUE.length, retired: false, stats: null });
    expect(list.at(-1).leaders.map((l: { name: string }) => l.name)).toEqual(['Monkey.D.Luffy', 'Crocodile']);
    expect(JSON.stringify(list)).not.toMatch(/solution|wrong/);

    // Saem os do catálogo; depois, mudar o deck pronto não muda o desafio: ele joga com a lista congelada.
    for (let d = 0; d < QUEUE.length; d++) {
      clock.t = T0 + d * DAY_MS;
      await today(app);
    }
    db.prepare("UPDATE decks SET cards = '[]' WHERE id = 'st01-luffy'").run();
    clock.t = T0 + QUEUE.length * DAY_MS;
    const res = await today(app);
    expect(res.statusCode, res.body).toBe(200);
    const g = res.json();
    expect(g.challenge.id).toBe(id);
    const done = await playLine(app, g.day, g.view, DAILY_CATALOG.find((c) => c.id === 'isca')!.solution);
    expect(done.status).toBe('solved');
  });

  it('recusa solução que não resolve, linha errada que resolve, mesa impossível e campos inválidos', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    const post = (body: object) => admin(app, db, 'POST', '/api/admin/daily/challenges', body);
    const code = async (body: object) => {
      const r = await post(body);
      expect(r.statusCode).toBe(400);
      return r.json().errorCode;
    };
    expect(await code({ spec: c.spec, solution: c.wrong })).toBe('challengeNotSolved');
    expect(await code({ spec: c.spec, solution: c.solution, wrong: c.solution })).toBe('challengeWrongSolves');
    expect(await code({ spec: { ...c.spec, decks: ['st01-luffy', 'nao-existe'] }, solution: c.solution })).toBe('challengeDeck');
    const board = { ...c.spec, scenario: { ...c.spec.scenario, sides: [{ hand: ['OP01-001'] }, {}] } };
    expect(await code({ spec: board, solution: c.solution })).toBe('challengeBoard');
    expect(await code({ spec: { ...c.spec, goal: 'draw' }, solution: c.solution })).toBe('challengeInvalid');
    expect(await code({ spec: { ...c.spec, goal: 'survive' }, solution: c.solution })).toBe('challengeInvalid');
    const many = { ...c.spec, scenario: { ...c.spec.scenario, sides: [{ characters: Array(6).fill('ST01-003') }, {}] } };
    expect((await post({ spec: many, solution: c.solution })).json()).toMatchObject({ errorCode: 'challengeInvalid', errorParams: { field: 'Personagens do lado 1' } });
    expect(await code({ spec: c.spec, solution: 'x' })).toBe('challengeInvalid');
    expect(db.prepare('SELECT COUNT(*) AS n FROM daily_challenges').get()).toEqual({ n: 0 });
  });

  it('carta ⚙ na mesa só passa com a confirmação', () => {
    const { db } = setup();
    const c = editorChallenge(db);
    const cards = c.cards.map((x) => (x.id === 'ST01-003' ? { ...x, text: '[Activate: Main] Dance a little and sing a song.' } : x));
    const deps = { deck: (id: string) => getDeck(db, id), cards: () => cards };
    expect(verifyChallenge({ spec: c.spec, solution: c.solution }, deps)).toEqual({ code: 'challengeManualCards', cards: ['ST01-003'] });
    expect(verifyChallenge({ spec: c.spec, solution: c.solution, allowManual: true }, deps)).toHaveProperty('solution');
  });

  it('apaga o que ainda não saiu; o que já saiu e o do catálogo, não', async () => {
    const { db, app, clock } = setup();
    const c = editorChallenge(db);
    const save = async () => (await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: c.spec, solution: c.solution })).json().id as string;
    const a = await save();
    expect((await admin(app, db, 'DELETE', `/api/admin/daily/challenges/${a}`)).statusCode).toBe(204);
    expect((await admin(app, db, 'DELETE', `/api/admin/daily/challenges/${a}`)).statusCode).toBe(404);
    expect((await admin(app, db, 'DELETE', `/api/admin/daily/challenges/${DAILY_CATALOG[0].id}`)).statusCode).toBe(404);
    const b = await save();
    for (let d = 0; d <= QUEUE.length; d++) {
      clock.t = T0 + d * DAY_MS;
      await today(app);
    }
    expect((await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().challenges.at(-1)).toMatchObject({ id: b, days: [dayOf(T0 + QUEUE.length * DAY_MS)] });
    expect((await admin(app, db, 'DELETE', `/api/admin/daily/challenges/${b}`)).statusCode).toBe(409);
  });
});

// ------------------------------------------------------------------ fila arrumada na Administração (fase 2)

const ids = QUEUE.map((c) => c.id);
const put = (app: App, db: DB, url: string, payload: object) => app.inject({ method: 'PUT', url, headers: login(db, 'admin').headers, payload });
/** Publica os dias `from`..`to` (inclusive) e devolve o id do desafio de cada um. */
async function publishDays(app: App, clock: { t: number }, from: number, to: number) {
  const out: string[] = [];
  for (let d = from; d <= to; d++) {
    clock.t = T0 + d * DAY_MS;
    out.push((await today(app, browser(`dia-${d}`))).json().challenge.id);
  }
  return out;
}

describe('desafio do dia: fila com datas fixas e ordem manual', () => {
  it('a data fixa tira o desafio da fila e ele sai no dia marcado', async () => {
    const { db, app, clock } = setup();
    expect(await publishDays(app, clock, 0, 0)).toEqual([ids[0]]);
    // 12/10 é hoje; fixa o 4º do catálogo em 14/10.
    const pin = await put(app, db, `/api/admin/daily/challenges/${ids[3]}/pin`, { day: '2026-10-14' });
    expect(pin.statusCode).toBe(200);
    const list = (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json();
    expect(list.pinned).toEqual([{ day: '2026-10-14', challengeId: ids[3] }]);
    expect(list.queue.slice(0, 2)).toEqual([ids[1], ids[2]]);
    expect(list.challenges.find((c: { id: string }) => c.id === ids[3])).toMatchObject({ pinnedDay: '2026-10-14', next: -1 });
    expect(await publishDays(app, clock, 1, 4)).toEqual([ids[1], ids[3], ids[2], ids[4]]);
  });

  it('recusa data passada, dia já publicado, dia ocupado, data inválida e desafio desconhecido; e solta a data', async () => {
    const { db, app, clock } = setup();
    await publishDays(app, clock, 0, 0);
    const code = async (id: string, day: unknown) => {
      const r = await put(app, db, `/api/admin/daily/challenges/${id}/pin`, { day });
      return [r.statusCode, r.json().errorCode];
    };
    expect(await code(ids[1], '2026-10-11')).toEqual([400, 'pinPast']);
    expect(await code(ids[1], '2026-10-12')).toEqual([409, 'pinPublished']);
    expect(await code(ids[1], '13/10/2026')).toEqual([400, 'badDay']);
    expect(await code('nao-existe', '2026-10-20')).toEqual([404, 'challengeNotFound']);
    expect((await put(app, db, `/api/admin/daily/challenges/${ids[1]}/pin`, { day: '2026-10-20' })).statusCode).toBe(200);
    expect(await code(ids[2], '2026-10-20')).toEqual([409, 'pinTaken']);
    // Soltar a data devolve o desafio à fila.
    expect((await put(app, db, `/api/admin/daily/challenges/${ids[1]}/pin`, { day: null })).statusCode).toBe(200);
    expect((await admin(app, db, 'GET', '/api/admin/daily/challenges')).json()).toMatchObject({ pinned: [], queue: expect.arrayContaining([ids[1]]) });
    expect(await publishDays(app, clock, 1, 1)).toEqual([ids[1]]);
  });

  it('data fixa que passou sem ninguém abrir deixa de valer', async () => {
    const { db, app, clock } = setup();
    await publishDays(app, clock, 0, 0);
    await put(app, db, `/api/admin/daily/challenges/${ids[5]}/pin`, { day: '2026-10-13' });
    // Ninguém abriu em 13/10; em 14/10 o desafio volta para a fila no lugar dele.
    clock.t = T0 + 2 * DAY_MS;
    expect((await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().pinned).toEqual([]);
    expect(await publishDays(app, clock, 2, 6)).toEqual([ids[1], ids[2], ids[3], ids[4], ids[5]]);
  });

  it('a ordem manual muda quem sai primeiro; ordem inválida é recusada', async () => {
    const { db, app, clock } = setup();
    const r = await put(app, db, '/api/admin/daily/queue', { order: [ids[5], ids[4]] });
    expect(r.statusCode).toBe(200);
    expect(r.json().queue.slice(0, 3)).toEqual([ids[5], ids[4], ids[0]]);
    expect((await put(app, db, '/api/admin/daily/queue', { order: [ids[0], ids[0]] })).statusCode).toBe(400);
    expect((await put(app, db, '/api/admin/daily/queue', { order: ['nao-existe'] })).statusCode).toBe(400);
    expect((await put(app, db, '/api/admin/daily/queue', { order: 'x' })).statusCode).toBe(400);
    expect(await publishDays(app, clock, 0, 2)).toEqual([ids[5], ids[4], ids[0]]);
  });

  it('só admin mexe na fila', async () => {
    const { db, app } = setup();
    const player = login(db, 'player').headers;
    expect((await app.inject({ method: 'PUT', url: '/api/admin/daily/queue', headers: player, payload: { order: [] } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PUT', url: `/api/admin/daily/challenges/${ids[0]}/pin`, headers: player, payload: { day: null } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: `/api/admin/daily/challenges/${ids[0]}`, headers: player })).statusCode).toBe(403);
  });
});

describe('desafio do dia: números por dia', () => {
  it('conta quem abriu (o cartão da home não conta), quem tentou, quem resolveu e a média de tentativas', async () => {
    const { db, app } = setup();
    const g = (await today(app, browser('n1'))).json();
    await app.inject({ method: 'GET', url: '/api/daily?brief=1', headers: browser('so-cartao').headers });
    await today(app, browser('n2'));
    await today(app, browser('n3'));
    const c = QUEUE[0];
    await playLine(app, g.day, g.view, c.wrong, browser('n1'));
    await playLine(app, g.day, g.view, c.solution, browser('n1'));
    await playLine(app, g.day, g.view, c.solution, browser('n2'));
    await playLine(app, g.day, g.view, c.wrong, browser('n3'));
    // Quem consulta agora também abriu.
    expect((await today(app, browser('n4'))).json().stats).toEqual({ opened: 4, players: 3, solvers: 2, avgAttempts: 1.5 });
    const pub = (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().published;
    expect(pub).toEqual([{ day: g.day, challenge_id: c.id, number: 1, opened: 4, players: 3, solvers: 2, avgAttempts: 1.5 }]);
  });
});

describe('desafio do dia: editar e duplicar', () => {
  it('lê o desafio inteiro, edita enquanto não saiu e recusa depois', async () => {
    const { db, app, clock } = setup();
    const c = editorChallenge(db);
    const id = (await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: c.spec, solution: c.solution, wrong: c.wrong, note: 'v1' })).json().id;
    const d = (await admin(app, db, 'GET', `/api/admin/daily/challenges/${id}`)).json();
    expect(d).toMatchObject({ id, source: 'admin', note: 'v1', published: false, solution: c.solution, wrong: c.wrong });
    expect(d.spec).toEqual(c.spec);
    expect(d.spec.lists).toBeUndefined();
    // Edita: mais difícil e com outra nota; a solução continua valendo.
    const edit = await put(app, db, `/api/admin/daily/challenges/${id}`, { spec: { ...c.spec, level: 3 }, solution: c.solution, note: 'v2' });
    expect(edit.statusCode).toBe(200);
    const after = (await admin(app, db, 'GET', `/api/admin/daily/challenges/${id}`)).json();
    expect(after).toMatchObject({ note: 'v2', wrong: null, spec: { level: 3 } });
    // A edição é conferida de novo.
    expect((await put(app, db, `/api/admin/daily/challenges/${id}`, { spec: c.spec, solution: c.wrong })).json().errorCode).toBe('challengeNotSolved');
    // Saiu: não edita mais.
    await put(app, db, `/api/admin/daily/challenges/${id}/pin`, { day: '2026-10-12' });
    clock.t = T0;
    expect((await today(app)).json().challenge.id).toBe(id);
    expect((await put(app, db, `/api/admin/daily/challenges/${id}`, { spec: c.spec, solution: c.solution })).statusCode).toBe(409);
    expect((await admin(app, db, 'GET', `/api/admin/daily/challenges/${id}`)).json().published).toBe(true);
  });

  it('do catálogo: lê a mesa (para duplicar), sem solução, e não edita', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    const d = (await admin(app, db, 'GET', '/api/admin/daily/challenges/isca')).json();
    expect(d).toMatchObject({ source: 'catalog', solution: null, wrong: null });
    expect(d.spec).toEqual(c.spec);
    expect((await put(app, db, '/api/admin/daily/challenges/isca', { spec: c.spec, solution: c.solution })).statusCode).toBe(404);
    // Um desafio com textos leva a dica e a explicação para a cópia.
    const full = (await admin(app, db, 'GET', '/api/admin/daily/challenges/sino')).json();
    expect(full.spec).toMatchObject({ revealLife: true, hint: { 'pt-BR': expect.any(String) }, explain: { ja: expect.any(String) } });
    expect((await admin(app, db, 'GET', '/api/admin/daily/challenges/nao-existe')).statusCode).toBe(404);
  });
});

describe('desafio do dia: defensor configurável e enunciado (fase 3)', () => {
  it('o enunciado leva a defesa e o texto livre; o desafio do Evento de Counter sai na vez dele', async () => {
    const { db, app, clock } = setup();
    await pinToday(app, db, clock, 'isca');
    const first = (await today(app)).json();
    expect(first.challenge).toMatchObject({ id: 'isca', defense: { eventCounters: false, triggers: false } });
    clock.t = T0 + DAY_MS;
    await pinToday(app, db, clock, 'mellow');
    const g = (await today(app, browser('dia-1'))).json();
    expect(g.challenge).toMatchObject({ id: 'mellow', defense: { eventCounters: true, triggers: false }, revealHand: true });
    // A mão aberta mostra o Love-Love Mellow.
    expect(g.view.players[1].hand.map((u: string) => g.view.cards[u].cardId)).toEqual(['ST03-017']);
  });

  it('o editor salva a defesa e o enunciado por idioma; no "sobreviva" a defesa cai; idioma ou texto inválido é recusado', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    const intro = { 'pt-BR': '  Gaste o Counter do oponente primeiro.  ', en: 'Burn their Counter first.', es: '   ' };
    const r = await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: { ...c.spec, defense: { eventCounters: true, triggers: true }, intro }, solution: c.solution });
    expect(r.statusCode).toBe(201);
    const d = (await admin(app, db, 'GET', `/api/admin/daily/challenges/${r.json().id}`)).json();
    expect(d.spec.defense).toEqual({ eventCounters: true, triggers: true });
    expect(d.spec.intro).toEqual({ 'pt-BR': 'Gaste o Counter do oponente primeiro.', en: 'Burn their Counter first.' });
    // Defesa desligada não é guardada.
    const off = await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: { ...c.spec, defense: { eventCounters: false } }, solution: c.solution });
    expect((await admin(app, db, 'GET', `/api/admin/daily/challenges/${off.json().id}`)).json().spec.defense).toBeUndefined();
    const bad = async (spec: object) => (await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec, solution: c.solution })).json();
    expect(await bad({ ...c.spec, intro: { xx: 'oi' } })).toMatchObject({ errorCode: 'challengeInvalid', errorParams: { field: 'enunciado' } });
    expect(await bad({ ...c.spec, intro: { 'pt-BR': 'x'.repeat(401) } })).toMatchObject({ errorCode: 'challengeInvalid' });
    expect(await bad({ ...c.spec, defense: { triggers: 'sim' } })).toMatchObject({ errorCode: 'challengeInvalid', errorParams: { field: 'defesa do oponente' } });
  });

  it('a defesa conta na conferência: com o Evento ligado, a mesma solução pode deixar de valer', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    // "isca" sem cartas na mão do oponente: ligar a defesa não muda nada e a solução continua valendo.
    const ok = await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: { ...c.spec, defense: { eventCounters: true } }, solution: c.solution });
    expect(ok.statusCode).toBe(201);
    // Com o Love-Love Mellow na mão e 2 DON!!, a solução do "isca" deixa de resolver.
    const sides = [c.spec.scenario.sides[0], { ...c.spec.scenario.sides[1], hand: ['ST03-017'], donActive: 2, donRested: 4 }];
    const spec = { ...c.spec, scenario: { ...c.spec.scenario, sides }, defense: { eventCounters: true } };
    expect((await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec, solution: c.solution })).json().errorCode).toBe('challengeNotSolved');
  });
});

// ------------------------------------------------------------------ nível dos desafios: ritmo, dica, explicação e números

const LOCALES = ['pt-BR', 'en', 'es', 'fr', 'de', 'ja'];

describe('desafio do dia: catálogo graduado', () => {
  it('a fila tem pelo menos 30 desafios, com os três níveis e os dois objetivos, e ids sem repetição', () => {
    expect(new Set(DAILY_CATALOG.map((c) => c.id)).size).toBe(DAILY_CATALOG.length);
    expect(QUEUE.length).toBeGreaterThanOrEqual(30);
    for (const level of [1, 2, 3]) expect(QUEUE.filter((c) => (c.level ?? 1) === level).length, `nível ${level}`).toBeGreaterThanOrEqual(8);
    for (const goal of ['lethal', 'survive']) expect(QUEUE.filter((c) => c.goal === goal).length, goal).toBeGreaterThanOrEqual(8);
  });

  it('todo desafio da fila tem a explicação nos seis idiomas; médios e difíceis têm também a dica', () => {
    const { db } = setup();
    const all = new Map(allChallenges(db).map((c) => [c.id, c]));
    for (const c of QUEUE) {
      const full = all.get(c.id)!;
      for (const lang of LOCALES) {
        expect(full.explain?.[lang]?.length ?? 0, `${c.id}: explicação em ${lang}`).toBeGreaterThan(40);
        expect(full.explain![lang]!.length, `${c.id}: explicação em ${lang}`).toBeLessThanOrEqual(EXPLAIN_MAX);
        if ((c.level ?? 1) >= 2) expect(full.hint?.[lang]?.length ?? 0, `${c.id}: dica em ${lang}`).toBeGreaterThan(15);
        if (full.hint) expect(full.hint[lang]!.length, `${c.id}: dica em ${lang}`).toBeLessThanOrEqual(HINT_MAX);
      }
    }
  });
});

describe('desafio do dia: ritmo da semana', () => {
  it('o dia da semana escolhe o nível, sem repetir desafio enquanto houver um novo daquele nível', async () => {
    const { app, clock } = setup(weekRhythm);
    const level = new Map(QUEUE.map((c) => [c.id, c.level ?? 1]));
    const seen = new Map<number, Set<string>>([[1, new Set()], [2, new Set()], [3, new Set()]]);
    // 12/10/2026 é uma segunda-feira: duas semanas inteiras.
    for (let d = 0; d < 14; d++) {
      clock.t = T0 + d * DAY_MS;
      const g = (await today(app, browser(`ritmo-${d}`))).json();
      const want = WEEK_LEVELS[new Date(`${g.day}T00:00:00Z`).getUTCDay()];
      expect(g.challenge.level, g.day).toBe(want);
      expect(level.get(g.challenge.id)).toBe(want);
      expect(seen.get(want)!.has(g.challenge.id), `${g.challenge.id} repetido`).toBe(false);
      seen.get(want)!.add(g.challenge.id);
    }
    expect([seen.get(1)!.size, seen.get(2)!.size, seen.get(3)!.size]).toEqual([4, 6, 4]);
  });

  it('a previsão da Administração bate com o que sai, com as datas fixas no lugar', async () => {
    const { db, app, clock } = setup(weekRhythm);
    const hard = QUEUE.filter((c) => c.level === 3).at(-1)!;
    // Um difícil fixado numa quarta-feira (dia de médio) sai nesse dia mesmo.
    await put(app, db, `/api/admin/daily/challenges/${hard.id}/pin`, { day: '2026-10-14' });
    const list = (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json();
    expect(list.weekLevels).toEqual(WEEK_LEVELS);
    const plan = list.upcoming.slice(0, 10) as Array<{ day: string; id: string; pinned: boolean }>;
    expect(plan[2]).toEqual({ day: '2026-10-14', id: hard.id, pinned: true });
    expect(await publishDays(app, clock, 0, 9)).toEqual(plan.map((x) => x.id));
  });
});

describe('desafio do dia: dica e explicação', () => {
  const texts = {
    hint: { 'pt-BR': 'Olhe para o bloqueador dele.', en: 'Look at their blocker.' },
    explain: { 'pt-BR': 'O Karoo com 2 DON!! atrai o bloqueio; os outros dois acertam.', en: 'Karoo with 2 DON!! draws the block.' },
  };
  /** Um desafio da Administração com dica e explicação, fixado em hoje. */
  async function withTexts(extra: object = texts) {
    const ctx = setup();
    const c = editorChallenge(ctx.db);
    const r = await admin(ctx.app, ctx.db, 'POST', '/api/admin/daily/challenges', { spec: { ...c.spec, ...extra }, solution: c.solution, wrong: c.wrong });
    expect(r.statusCode, r.body).toBe(201);
    await pinToday(ctx.app, ctx.db, ctx.clock, r.json().id);
    return { ...ctx, isca: DAILY_CATALOG.find((x) => x.id === 'isca')! };
  }
  const hint = (app: App, day: string, who = browser('a')) => app.inject({ method: 'POST', url: '/api/daily/hint', headers: who.headers, payload: { day } });

  it('antes de resolver, nem a dica nem a explicação saem do servidor', async () => {
    const { app, isca } = await withTexts();
    const r = await today(app);
    expect(r.body).not.toContain('bloqueador');
    expect(r.body).not.toContain('atrai');
    const g = r.json();
    expect(g).toMatchObject({ hint: null, explain: null, challenge: { hasHint: true } });
    const bad = await playLine(app, g.day, g.view, isca.wrong);
    expect(bad).toMatchObject({ status: 'failed', hint: null, explain: null });
    // O cartão da home nunca leva os textos.
    const brief = (await app.inject({ method: 'GET', url: '/api/daily?brief=1', headers: browser('a').headers })).json();
    expect(brief).not.toHaveProperty('explain');
  });

  it('a dica só depois de uma tentativa terminada; fica marcada no resultado e volta nas consultas seguintes', async () => {
    const { app, isca } = await withTexts();
    const g = (await today(app)).json();
    expect((await hint(app, g.day)).json().errorCode).toBe('hintTooEarly');
    await playLine(app, g.day, g.view, isca.wrong);
    const h = await hint(app, g.day);
    expect(h.statusCode).toBe(200);
    expect(h.json()).toMatchObject({ hint: texts.hint, result: { attempts: 1, solved: false, hinted: true } });
    expect((await today(app)).json()).toMatchObject({ hint: texts.hint, explain: null, result: { hinted: true } });
    const done = await playLine(app, g.day, g.view, isca.solution);
    expect(done).toMatchObject({ status: 'solved', explain: texts.explain, hint: texts.hint, result: { attempts: 2, solved: true, hinted: true } });
    expect((await today(app)).json()).toMatchObject({ explain: texts.explain });
    // Quem resolveu sem pedir vê a dica junto da explicação, mas o resultado não fica marcado.
    const other = browser('b');
    const g2 = (await today(app, other)).json();
    const clean = await playLine(app, g2.day, g2.view, isca.solution, other);
    expect(clean).toMatchObject({ result: { attempts: 1, solved: true, hinted: false }, explain: texts.explain });
    expect((await hint(app, g.day, other)).json().result.hinted).toBe(false);
  });

  it('desafio sem dica, dia vencido e navegador sem dono são recusados', async () => {
    const { app, clock } = await withTexts({ explain: texts.explain });
    const g = (await today(app)).json();
    expect(g.challenge.hasHint).toBe(false);
    expect((await hint(app, g.day)).json().errorCode).toBe('noHint');
    expect((await app.inject({ method: 'POST', url: '/api/daily/hint', payload: { day: g.day } })).statusCode).toBe(400);
    clock.t += 2 * DAY_MS;
    expect((await hint(app, g.day)).statusCode).toBe(409);
  });

  it('o editor guarda a dica e a explicação por idioma e recusa texto longo demais ou idioma desconhecido', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    const post = (spec: object) => admin(app, db, 'POST', '/api/admin/daily/challenges', { spec, solution: c.solution });
    const ok = await post({ ...c.spec, hint: { 'pt-BR': ' Dica. ', es: '  ' }, explain: texts.explain });
    const d = (await admin(app, db, 'GET', `/api/admin/daily/challenges/${ok.json().id}`)).json();
    expect(d.spec.hint).toEqual({ 'pt-BR': 'Dica.' });
    expect(d.spec.explain).toEqual(texts.explain);
    expect((await post({ ...c.spec, hint: { 'pt-BR': 'x'.repeat(HINT_MAX + 1) } })).json()).toMatchObject({ errorCode: 'challengeInvalid', errorParams: { field: 'dica' } });
    expect((await post({ ...c.spec, explain: { xx: 'oi' } })).json()).toMatchObject({ errorCode: 'challengeInvalid', errorParams: { field: 'explicação' } });
  });
});

describe('desafio do dia: recalibrar (nível corrigido e fora da fila)', () => {
  const meta = (app: App, db: DB, id: string, payload: object, role: Role = 'admin') =>
    app.inject({ method: 'PUT', url: `/api/admin/daily/challenges/${id}/meta`, headers: login(db, role).headers, payload });
  const row = async (app: App, db: DB, id: string) => (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().challenges.find((c: { id: string }) => c.id === id);

  it('o nível corrigido vale para o jogador e para o ritmo; null volta ao nível do desafio', async () => {
    const { db, app, clock } = setup(weekRhythm);
    const easy = QUEUE.find((c) => (c.level ?? 1) === 1)!;
    const r = await meta(app, db, easy.id, { level: 3 });
    expect(r.json()).toEqual({ id: easy.id, level: 3, baseLevel: 1, retired: false });
    expect(await row(app, db, easy.id)).toMatchObject({ level: 3, baseLevel: 1 });
    // Segunda-feira é dia de fácil: o corrigido para difícil não sai.
    expect((await today(app)).json().challenge.id).not.toBe(easy.id);
    // Fixado, sai com o nível corrigido à vista.
    clock.t = T0 + DAY_MS;
    await pinToday(app, db, clock, easy.id);
    expect((await today(app)).json().challenge).toMatchObject({ id: easy.id, level: 3 });
    expect((await meta(app, db, easy.id, { level: null })).json()).toMatchObject({ level: 1, baseLevel: 1 });
  });

  it('tirado da fila não sai sozinho (só com data fixa) e pode voltar; os aposentados do catálogo também', async () => {
    const { db, app, clock } = setup();
    expect((await meta(app, db, ids[0], { retired: true })).json()).toMatchObject({ retired: true });
    const list = (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json();
    expect(list.queue).not.toContain(ids[0]);
    expect(list.upcoming.map((u: { id: string }) => u.id)).not.toContain(ids[0]);
    expect(await row(app, db, ids[0])).toMatchObject({ retired: true, next: -1 });
    expect(await publishDays(app, clock, 0, 1)).toEqual([ids[1], ids[2]]);
    expect((await meta(app, db, ids[0], { retired: false })).json()).toMatchObject({ retired: false });
    expect(await publishDays(app, clock, 2, 2)).toEqual([ids[0]]);
    const old = DAILY_CATALOG.find((c) => c.retired);
    if (old) {
      expect(await row(app, db, old.id)).toMatchObject({ retired: true });
      await meta(app, db, old.id, { retired: false });
      expect((await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().queue).toContain(old.id);
      // null devolve ao padrão do catálogo.
      expect((await meta(app, db, old.id, { retired: null })).json()).toMatchObject({ retired: true });
    }
  });

  it('só admin; desafio desconhecido e valores inválidos são recusados', async () => {
    const { db, app } = setup();
    expect((await meta(app, db, ids[0], { level: 2 }, 'player')).statusCode).toBe(403);
    expect((await meta(app, db, 'nao-existe', { level: 2 })).statusCode).toBe(404);
    for (const bad of [{ level: 4 }, { retired: 'sim' }, {}]) expect((await meta(app, db, ids[0], bad)).json().errorCode).toBe('badMeta');
  });
});

describe('desafio do dia: taxa de acerto por desafio', () => {
  it('soma os dias em que o desafio saiu: jogaram, resolveram, de primeira, dica e média', async () => {
    const { db, app, clock } = setup();
    const c = QUEUE[0];
    // Dois dias com o mesmo desafio (fixado de novo no segundo).
    for (const [d, who] of [[0, 'p'], [1, 'q']] as const) {
      clock.t = T0 + d * DAY_MS;
      if (d) await pinToday(app, db, clock, c.id);
      const g = (await today(app, browser(`${who}1`))).json();
      expect(g.challenge.id).toBe(c.id);
      await playLine(app, g.day, g.view, c.solution, browser(`${who}1`));
      await today(app, browser(`${who}2`));
      await playLine(app, g.day, g.view, c.wrong, browser(`${who}2`));
      await playLine(app, g.day, g.view, c.solution, browser(`${who}2`));
      await today(app, browser(`${who}3`));
    }
    const row = (await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().challenges.find((x: { id: string }) => x.id === c.id);
    expect(row.stats).toEqual({ days: 2, opened: 6, players: 4, solvers: 4, firstTry: 2, hinted: 0, avgAttempts: 1.5, measured: null, verdict: null });
    expect((await admin(app, db, 'GET', '/api/admin/daily/challenges')).json().statsMinPlayers).toBe(10);
  });

  it('com gente suficiente, os números dizem o nível e apontam o que ninguém erra ou ninguém resolve', () => {
    expect(calibrate({ players: 9, solvers: 9, firstTry: 9 })).toEqual({ measured: null, verdict: null });
    expect(calibrate({ players: 20, solvers: 20, firstTry: 19 })).toEqual({ measured: 1, verdict: 'tooEasy' });
    expect(calibrate({ players: 20, solvers: 18, firstTry: 12 })).toEqual({ measured: 1, verdict: null });
    expect(calibrate({ players: 20, solvers: 15, firstTry: 8 })).toEqual({ measured: 2, verdict: null });
    expect(calibrate({ players: 20, solvers: 10, firstTry: 4 })).toEqual({ measured: 3, verdict: null });
    expect(calibrate({ players: 20, solvers: 3, firstTry: 1 })).toEqual({ measured: 3, verdict: 'tooHard' });
  });
});

describe('desafio do dia: medida do analisador', () => {
  it('a Administração mede a mesa do editor: decisões, armadilhas, acaso, soluções e o nível', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    const r = await admin(app, db, 'POST', '/api/admin/daily/measure', { spec: c.spec });
    expect(r.statusCode, r.body).toBe(200);
    const m = r.json();
    expect(m).toMatchObject({ complete: true, solvable: true, steps: 4, level: 1 });
    expect(m.luck).toBeGreaterThan(0.05);
    expect(m.plans).toBeGreaterThanOrEqual(1);
    // A linha que resolve não sai do servidor nem para o admin: quem monta grava a própria.
    expect(m).not.toHaveProperty('solution');
    // Sem solução possível: o analisador diz.
    const sides = [{ ...c.spec.scenario.sides[0], donActive: 0 }, c.spec.scenario.sides[1]];
    const none = (await admin(app, db, 'POST', '/api/admin/daily/measure', { spec: { ...c.spec, scenario: { ...c.spec.scenario, sides } } })).json();
    expect(none).toMatchObject({ complete: true, solvable: false, level: null });
  });

  it('só admin; desafio inválido é recusado como no salvar', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    expect((await admin(app, db, 'POST', '/api/admin/daily/measure', { spec: c.spec }, 'player')).statusCode).toBe(403);
    expect((await admin(app, db, 'POST', '/api/admin/daily/measure', { spec: { ...c.spec, goal: 'x' } })).json().errorCode).toBe('challengeInvalid');
    expect((await admin(app, db, 'POST', '/api/admin/daily/measure', { spec: { ...c.spec, decks: ['st01-luffy', 'nada'] } })).json().errorCode).toBe('challengeDeck');
  });
});

describe('desafio do dia: Vida aberta no enunciado', () => {
  it('o jogador vê a Vida do oponente, e a carta continua à vista depois de ir para a mão dele', async () => {
    const { db, app, clock } = setup();
    const c = editorChallenge(db);
    const r = await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: { ...c.spec, revealLife: true }, solution: c.solution });
    expect(r.statusCode, r.body).toBe(201);
    expect((await admin(app, db, 'GET', `/api/admin/daily/challenges/${r.json().id}`)).json().spec.revealLife).toBe(true);
    await pinToday(app, db, clock, r.json().id);
    const g = (await today(app)).json();
    expect(g.challenge.revealLife).toBe(true);
    const cardOf = (view: GameState, uid: string) => view.cards[uid].cardId;
    // A Vida do "isca" é o Doflamingo (ST03-009): agora de frente, como parte do enunciado.
    expect(g.view.players[1].life.map((u: string) => cardOf(g.view, u))).toEqual(['ST03-009']);
    expect(g.view.players[1].lifeFaceUp).toEqual(g.view.players[1].life);
    // A sua Vida continua de verso.
    expect(g.view.players[0].life.every((u: string) => cardOf(g.view, u) === '?')).toBe(true);
    // Um golpe no Líder: a carta sai da Vida, vai para a mão dele e segue à vista.
    const isca = DAILY_CATALOG.find((x) => x.id === 'isca')!;
    const hit = await playLine(app, g.day, g.view, isca.solution.slice(0, 3));
    expect(hit.status).toBe('playing');
    expect(hit.view.players[1].life).toHaveLength(0);
    expect(hit.view.players[1].hand.map((u: string) => cardOf(hit.view, u))).toEqual(['ST03-009']);
  });

  it('sem a opção, o enunciado diz que a Vida está fechada; valor inválido é recusado', async () => {
    const { db, app } = setup();
    const c = editorChallenge(db);
    expect((await today(app)).json().challenge.revealLife).toBe(false);
    const bad = await admin(app, db, 'POST', '/api/admin/daily/challenges', { spec: { ...c.spec, revealLife: 'sim' }, solution: c.solution });
    expect(bad.json()).toMatchObject({ errorCode: 'challengeInvalid', errorParams: { field: 'Vida revelada' } });
  });
});

describe('desafio do dia: conferência na hora de publicar', () => {
  it('desafio que não resolve com as cartas do servidor é pulado; sai o seguinte da fila', async () => {
    const { db, app } = setup();
    // Sem as cartas do deck do Luffy vermelho, nenhum desafio que o usa monta a mesa.
    db.prepare("UPDATE decks SET cards = '[]' WHERE id = 'st01-luffy'").run();
    const sound = QUEUE.find((c) => !c.decks.includes('st01-luffy'))!;
    expect(sound.id).not.toBe(QUEUE[0].id);
    const g = (await today(app)).json();
    expect(g.challenge.id).toBe(sound.id);
    expect((await playLine(app, g.day, g.view, sound.solution)).status).toBe('solved');
  });

  it('depois de publicado, o dia não é conferido de novo (o desafio do dia não muda no meio do dia)', async () => {
    const { db, app } = setup();
    const first = (await today(app)).json();
    db.prepare("UPDATE decks SET cards = '[]' WHERE id = 'st01-luffy'").run();
    expect((await app.inject({ method: 'GET', url: '/api/daily?brief=1', headers: browser('z').headers })).json().challenge.id).toBe(first.challenge.id);
  });
});

