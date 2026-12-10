// Rotina do meta (docs/plano-rotina-do-meta.md): o pacote semanal (Líderes do top 8 dos torneios ou do meta
// semanal, dossiê das decisões, lista média, composição de Counter), a agenda e o endereço protegido.

import { type Action, actingPlayer, applyAction, type CardData, chooseSimpleBotAction as chooseBotAction, createGame, type DeckList } from '@gumgum/engine';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { metaPackOptions } from '../src/config';
import { openDb } from '../src/db';
import { benchLine, runBench } from '../src/meta/bench';
import { averageList, counterMix } from '../src/meta/lists';
import { buildMetaPack, pickMeta } from '../src/meta/pack';
import { GuideDrafts, parseDraft } from '../src/meta/reviews';
import { DATA_DIR } from '../src/paths';
import { duePackId, localParts, type MetaPackRunner, metaPackRunner, scheduleMetaPack } from '../src/meta/schedule';
import { getMetaPack, KEEP_PACKS, listMetaPacks, saveMetaPack } from '../src/meta/store';
import { seed } from '../src/seed';
import { finishTournament, listMatches, registerPlayer, setMatchScore, startTournament } from '../src/tournaments/store';

const TOKEN = 'senha-do-pacote-com-mais-de-24-caracteres';

/** Um gerador falso: guarda os ids pedidos e termina quando o teste manda. */
function fakeRunner() {
  const started: string[] = [];
  let running = false;
  const runner: MetaPackRunner = {
    get running() {
      return running;
    },
    start(id) {
      if (running) return false;
      running = true;
      started.push(id);
      return true;
    },
  };
  return { runner, started, finish: () => (running = false) };
}

function setup(runner: MetaPackRunner = fakeRunner().runner, guideDraftsDir?: string) {
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true, metaPack: metaPackOptions({ META_PACK_TOKEN: TOKEN }) }, metaPackRunner: runner, guideDraftsDir });
  return { db, app };
}

async function decksAndCards(app: ReturnType<typeof buildApp>, ids: [string, string]) {
  const [a, b] = await Promise.all(ids.map(async (id) => (await app.inject(`/api/decks/${id}`)).json()));
  return { decks: [a.deck, b.deck] as [DeckList, DeckList], cards: [...a.cards, ...b.cards] as CardData[] };
}

/** Joga uma partida bot x bot e devolve o replay. */
function playOut(decks: [DeckList, DeckList], cards: CardData[], s: number) {
  let state = createGame({ seed: s, cards, players: [{ name: 'A', deck: decks[0] }, { name: 'B', deck: decks[1] }] });
  const actions: Action[] = [];
  while (state.phase !== 'gameover' && actions.length < 3000) {
    const a = chooseBotAction(state, actingPlayer(state)!);
    actions.push(a);
    state = applyAction(state, a);
  }
  return { seed: s, decks, actions };
}

const card = (id: string, extra: Partial<CardData> = {}): CardData => ({ id, name: id, category: 'character', colors: ['red'], types: [], text: '', ...extra }) as CardData;

describe('lista média e composição de Counter', () => {
  const list = (weight: number, cards: Record<string, number>, rank?: number) => ({ label: `#${rank ?? '?'}`, cards: Object.entries(cards).map(([id, count]) => ({ id, count })), weight, rank, players: 32 });

  it('entram as 50 cópias de mais peso; no empate, a que a lista de melhor colocação tem', () => {
    const base = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`C-${String(i).padStart(2, '0')}`, 4])); // 44 cópias em comum
    const champion = list(6, { ...base, 'X-01': 4, 'X-02': 2 }, 1);
    const second = list(6, { ...base, 'Y-01': 4, 'Y-02': 2 }, 2);
    const noWins = list(0, { 'Z-01': 4 }, 30);
    const avg = averageList([second, champion, noWins]);
    expect(avg).toMatchObject({ lists: 2, weight: 12, best: '#1' });
    expect(avg.cards.reduce((n, c) => n + c.count, 0)).toBe(50);
    // As 44 em comum (peso 12) entram; das 12 restantes (peso 6 cada), as 6 da campeã vencem o empate.
    expect(avg.cards.find((c) => c.id === 'X-01')).toMatchObject({ count: 4, average: 2, best: 4 });
    expect(avg.cards.find((c) => c.id === 'X-02')).toMatchObject({ count: 2 });
    expect(avg.cards.some((c) => c.id.startsWith('Y-') || c.id.startsWith('Z-'))).toBe(false);
    expect(avg.out.map((c) => c.id)).toEqual(['Y-01', 'Y-02']);
    expect(averageList([noWins])).toMatchObject({ lists: 0, cards: [], best: null });
  });

  it('Counter: a fração do deck que serve de Counter e, dela, a de 2000 ou mais (Evento de [Counter] conta pelo bônus)', () => {
    const cards = new Map(
      [card('A', { counter: 1000 }), card('B', { counter: 2000 }), card('E', { category: 'event', text: '[Counter] Up to 1 of your Leader or Character cards gains +4000 power during this battle.' }), card('N')].map((c) => [c.id, c]),
    );
    const mix = counterMix([list(2, { A: 4, B: 2, E: 2, N: 2 })], cards);
    expect(mix).toEqual({ lists: 1, weight: 2, counterCard: 0.8, counterBig: 0.5, events: 0.2 });
    expect(counterMix([list(0, { A: 4 })], cards)).toBeNull();
  });

  it('meta semanal: os mais jogados e os mais vitoriosos, estes com um mínimo de partidas', () => {
    const rows = [
      { leader: 'A', games: 500, wins: 240 },
      { leader: 'B', games: 300, wins: 180 },
      { leader: 'C', games: 200, wins: 90 },
      { leader: 'D', games: 3, wins: 3 }, // 100%, mas só três partidas
    ];
    const picked = pickMeta(rows, 2);
    expect(picked.played.map((r) => r.leader)).toEqual(['A', 'B']);
    expect(picked.winning.map((r) => r.leader)).toEqual(['B', 'A']);
  });
});

describe('agenda do pacote', () => {
  const schedule = { weekday: 1, hour: 1, timeZone: 'America/Sao_Paulo' };

  it('a hora local decide: segunda à 01h de Brasília, por cinco horas', () => {
    // 07/12/2026 é uma segunda. 04:00 UTC = 01:00 em Brasília.
    expect(localParts(new Date('2026-12-07T04:00:00Z'), 'America/Sao_Paulo')).toEqual({ date: '2026-12-07', weekday: 1, hour: 1 });
    expect(duePackId(new Date('2026-12-07T04:00:00Z'), schedule)).toBe('2026-12-07');
    expect(duePackId(new Date('2026-12-07T03:59:00Z'), schedule)).toBeNull(); // 00:59 local
    expect(duePackId(new Date('2026-12-07T08:59:00Z'), schedule)).toBe('2026-12-07'); // 05:59
    expect(duePackId(new Date('2026-12-07T09:00:00Z'), schedule)).toBeNull(); // 06:00
    expect(duePackId(new Date('2026-12-08T04:00:00Z'), schedule)).toBeNull(); // terça
    // Segunda 02:00 UTC ainda é domingo em Brasília (23:00).
    expect(duePackId(new Date('2026-12-07T02:00:00Z'), schedule)).toBeNull();
  });

  it('gera uma vez por dia: não repete com o pacote pronto, com um em andamento, nem depois de uma falha', () => {
    const db = openDb(':memory:');
    const fake = fakeRunner();
    let now = new Date('2026-12-07T03:00:00Z');
    const s = scheduleMetaPack(db, { schedule, runner: fake.runner, now: () => now, tickMs: 3_600_000 });
    clearInterval(s.timer);
    s.tick();
    expect(fake.started).toEqual([]); // 00:00 local
    now = new Date('2026-12-07T04:10:00Z');
    s.tick();
    s.tick();
    expect(fake.started).toEqual(['2026-12-07']);
    fake.finish(); // terminou sem gravar (falhou): não tenta de novo no mesmo dia
    s.tick();
    expect(fake.started).toEqual(['2026-12-07']);
    // Na semana seguinte, com o pacote do dia já gravado (o Dev gerou à mão), a rotina não gera outro.
    now = new Date('2026-12-14T04:10:00Z');
    saveMetaPack(db, { id: '2026-12-14', createdAt: now.toISOString(), source: 'meta', window: { days: 7, since: '' }, tournaments: [], meta: null, matchupQueue: null, leaders: [], counters: {}, cards: {} });
    s.tick();
    expect(fake.started).toEqual(['2026-12-07']);
  });

  it('torneio do Standard ainda em andamento: espera encerrar, e na última hora da janela gera assim mesmo', () => {
    const db = openDb(':memory:');
    const org = upsertGoogleUser(db, { sub: 'org', email: 'org@example.com', emailVerified: true, name: 'org', picture: null });
    db.prepare("INSERT INTO tournaments (id, name, format, structure, organizer_id, status) VALUES ('t-1', 'Semanal', 'standard', 'single', ?, 'running')").run(org.id);
    const fake = fakeRunner();
    let now = new Date('2026-12-07T04:10:00Z'); // 01:10
    const s = scheduleMetaPack(db, { schedule, runner: fake.runner, now: () => now });
    clearInterval(s.timer);
    s.tick();
    expect(fake.started).toEqual([]);
    db.prepare("UPDATE tournaments SET status = 'finished' WHERE id = 't-1'").run();
    now = new Date('2026-12-07T04:40:00Z');
    s.tick();
    expect(fake.started).toEqual(['2026-12-07']);

    // Outro dia: o torneio não encerra; às 05h (última hora da janela) o pacote sai com o que há.
    db.prepare("UPDATE tournaments SET status = 'running' WHERE id = 't-1'").run();
    now = new Date('2026-12-14T06:50:00Z'); // 03:50
    fake.finish();
    s.tick();
    expect(fake.started).toEqual(['2026-12-07']);
    now = new Date('2026-12-14T08:00:00Z'); // 05:00
    s.tick();
    expect(fake.started).toEqual(['2026-12-07', '2026-12-14']);
  });

  it('o gerador não roda dois ao mesmo tempo', async () => {
    let done!: (code: number) => void;
    const logs: string[] = [];
    const runner = metaPackRunner((m) => logs.push(m), () => new Promise<number>((resolve) => (done = resolve)));
    expect(runner.start('2026-12-08')).toBe(true);
    expect(runner.running).toBe(true);
    expect(runner.start('2026-12-08')).toBe(false);
    done(0);
    await new Promise((r) => setTimeout(r, 0));
    expect(runner.running).toBe(false);
    expect(logs.at(-1)).toContain('pronto');
  });

  it('o pm2 entrega ao app as opções da rotina que estão no deploy.env, com a senha como foi escrita', () => {
    const appDir = mkdtempSync(join(tmpdir(), 'gumgum-pm2-'));
    mkdirSync(join(appDir, 'shared'));
    const token = 'a$b#c&d;e f"g\'h-0123456789-xyz';
    writeFileSync(join(appDir, 'shared', 'deploy.env'), `PORT=3310\nMETA_PACK_WEEKDAY=3\nMETA_PACK_TOKEN=${token}\n`);
    const before = process.env.GUMGUM_APP_DIR;
    process.env.GUMGUM_APP_DIR = appDir;
    try {
      const file = join(__dirname, '..', '..', '..', 'deploy', 'ecosystem.config.cjs');
      const require = createRequire(import.meta.url);
      delete require.cache[require.resolve(file)];
      const env = (require(file) as { apps: { env: Record<string, string> }[] }).apps[0].env;
      expect(env).toMatchObject({ META_PACK: '', META_PACK_WEEKDAY: '3', META_PACK_HOUR: '', META_PACK_TZ: '', META_PACK_TOKEN: token });
      expect(metaPackOptions(env)).toEqual({ enabled: true, schedule: { weekday: 3, hour: 1, timeZone: 'America/Sao_Paulo' }, token });
    } finally {
      if (before === undefined) delete process.env.GUMGUM_APP_DIR;
      else process.env.GUMGUM_APP_DIR = before;
    }
  });

  it('configuração: padrão segunda 01h de Brasília; senha curta é ignorada; META_PACK=off desliga a rotina', () => {
    expect(metaPackOptions({})).toEqual({ enabled: true, schedule: { weekday: 1, hour: 1, timeZone: 'America/Sao_Paulo' }, token: null });
    expect(metaPackOptions({ META_PACK: 'off', META_PACK_WEEKDAY: '1', META_PACK_HOUR: '3', META_PACK_TZ: 'UTC', META_PACK_TOKEN: TOKEN })).toEqual({
      enabled: false,
      schedule: { weekday: 1, hour: 3, timeZone: 'UTC' },
      token: TOKEN,
    });
    expect(metaPackOptions({ META_PACK_WEEKDAY: '9', META_PACK_HOUR: 'x', META_PACK_TZ: 'Lugar/Nenhum', META_PACK_TOKEN: 'curta' })).toEqual(metaPackOptions({}));
  });
});

describe('pacote do meta', () => {
  it('com torneio na semana: os Líderes do top 8, o dossiê das partidas do torneio, a lista média e o Counter', async () => {
    const { db, app } = setup();
    const { decks, cards } = await decksAndCards(app, ['st01-luffy', 'st02-kid']);
    const [ana, bia] = ['ana', 'bia'].map((n) => upsertGoogleUser(db, { sub: n, email: `${n}@example.com`, emailVerified: true, name: n, picture: null }));
    db.prepare("INSERT INTO tournaments (id, name, format, structure, organizer_id) VALUES ('t-1', 'Semanal', 'standard', 'single', ?)").run(ana.id);
    registerPlayer(db, 't-1', ana.id, 'Ana', null, decks[0]);
    registerPlayer(db, 't-1', bia.id, 'Bia', null, decks[1]);
    startTournament(db, 't-1', [ana.id, bia.id], 1, { round: 1, stage: 'elim', bestOf: 1, pairings: [{ p1: ana.id, p2: bia.id }] }, '2026-10-25T15:00:00Z');
    const series = listMatches(db, 't-1')[0];
    setMatchScore(db, 't-1', series.id, 1, [0, 1], bia.id); // Bia (ST02) vence a final
    finishTournament(db, 't-1');
    const r = playOut(decks, cards, 11);
    const cookie = { cookie: `gg_session=${createSession(db, ana.id)}` };
    const matchId = (await app.inject({ method: 'POST', url: '/api/matches', headers: cookie, payload: { mode: 'bot', format: 'egb', seed: r.seed, decks, actions: r.actions } })).json().id as number;
    db.prepare("INSERT INTO tournament_games (tournament_id, match_id, game, stats_match_id, played_at) VALUES ('t-1', ?, 1, ?, datetime('now'))").run(series.id, matchId);

    const pack = buildMetaPack(db, { id: '2026-12-08' });
    expect(pack).toMatchObject({ id: '2026-12-08', source: 'tournaments', meta: null });
    expect(pack.tournaments).toMatchObject([{ id: 't-1', name: 'Semanal', players: 2, top: [{ rank: 1, leader: 'ST02-001' }, { rank: 2, leader: 'ST01-001' }] }]);
    expect(pack.leaders.map((l) => l.leader).sort()).toEqual(['ST01-001', 'ST02-001']);
    // A Ana (ST01) tem a partida gravada: o dossiê dela tem as decisões; o da Bia, que não tem partida gravada, vem vazio.
    const luffy = pack.leaders.find((l) => l.leader === 'ST01-001')!;
    expect(luffy.reasons).toEqual(['top 8 do Semanal (#2)']);
    expect(luffy.sample).toMatchObject({ source: 'tournament', matches: 1, games: 1, failed: 0 });
    expect(luffy.sample.decisions).toBeGreaterThan(10);
    for (const section of ['#### LÍDER', '## Jogadores', '## Listas', '## Matchups na amostra', '## Mulligan', '## Curva', '## Ataques', '## Defesa do Líder', '## Escolhas']) expect(luffy.dossier).toContain(section);
    // Sem nome nem conta de jogador: só a colocação.
    expect(luffy.dossier).toContain('#2 0-1');
    expect(luffy.dossier).not.toMatch(/Ana|ana@|Bia/);
    expect(luffy.dossier).not.toContain(ana.id);
    // Nomes das cartas no lugar dos números soltos.
    expect(luffy.dossier).toMatch(/Monkey\.D\.Luffy\[ST01-001 L\]/);
    const kid = pack.leaders.find((l) => l.leader === 'ST02-001')!;
    expect(kid.sample).toMatchObject({ games: 0, decisions: 0 });
    // Lista média: só a lista com vitória pesa (a da campeã); a da Ana, sem vitória, não gera lista.
    expect(kid.list).toMatchObject({ source: 'tournaments', lists: 1, weight: 1, best: 'Semanal · #1 1-0' });
    expect(kid.list.cards.reduce((n, c) => n + c.count, 0)).toBe(50);
    expect(luffy.list).toMatchObject({ source: 'none', lists: 0 });
    expect(Object.keys(pack.counters)).toEqual(['ST02-001']);
    expect(pack.counters['ST02-001'].counterCard).toBeGreaterThan(0);
    expect(pack.cards['ST01-001']).toMatchObject({ name: 'Monkey.D.Luffy', category: 'leader' });

    // Um torneio de mais de uma semana atrás só entra nas listas, não escolhe Líder.
    db.prepare("UPDATE tournaments SET finished_at = datetime('now', '-20 days') WHERE id = 't-1'").run();
    const later = buildMetaPack(db, { id: '2026-12-08' });
    expect(later).toMatchObject({ source: 'meta', tournaments: [] });
    expect(later.counters['ST02-001']).toBeDefined();
  });

  it('sem torneio na semana: os Líderes do meta semanal (aqui, as partidas do site) e a amostra da ranqueada', async () => {
    const { db, app } = setup();
    const { decks, cards } = await decksAndCards(app, ['st01-luffy', 'st02-kid']);
    const ana = upsertGoogleUser(db, { sub: 'ana', email: 'ana@example.com', emailVerified: true, name: 'ana', picture: null });
    const cookie = { cookie: `gg_session=${createSession(db, ana.id)}` };
    for (const s of [11, 12]) {
      const r = playOut(decks, cards, s);
      await app.inject({ method: 'POST', url: '/api/matches', headers: cookie, payload: { mode: 'bot', format: 'egb', seed: r.seed, decks, actions: r.actions } });
    }
    // As partidas viram ranqueadas do Standard (o que a rotina olha): o teste não tem uma fila de verdade.
    db.exec("UPDATE matches SET queue = 'ranked', format = 'standard'; UPDATE match_seats SET queue = 'ranked', format = 'standard'");

    const pack = buildMetaPack(db, { id: '2026-12-08' });
    expect(pack).toMatchObject({ source: 'meta', tournaments: [], matchupQueue: null });
    expect(pack.meta).toMatchObject({ source: 'site', played: [{ leader: 'ST01-001', games: 2 }] });
    expect(pack.leaders).toHaveLength(1);
    const luffy = pack.leaders[0];
    expect(luffy.reasons[0]).toBe('1º mais jogado (2 partidas)');
    expect(luffy.sample).toMatchObject({ source: 'matches', matches: 2, games: 2 });
    expect(luffy.dossier).toContain('jogador 1 | jogos na amostra 2');
    expect(luffy.dossier).not.toContain('## Listas');
  });

  it('endereço: só o Dev ou a senha leem; só o Dev manda gerar; o banco guarda os últimos pacotes', async () => {
    const fake = fakeRunner();
    const { db, app } = setup(fake.runner);
    const [dev, ana] = ['dev', 'ana'].map((n) => upsertGoogleUser(db, { sub: n, email: `${n}@example.com`, emailVerified: true, name: n, picture: null }));
    setUserRole(db, dev.id, 'dev');
    const asDev = { cookie: `gg_session=${createSession(db, dev.id)}` };
    const asAna = { cookie: `gg_session=${createSession(db, ana.id)}` };
    const bearer = { 'x-meta-pack-token': TOKEN };

    expect((await app.inject({ url: '/api/meta-pack' })).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/meta-pack', headers: asAna })).statusCode).toBe(403);
    expect((await app.inject({ url: '/api/meta-pack', headers: { 'x-meta-pack-token': 'senha-errada-senha-errada-senha-errada' } })).statusCode).toBe(401);
    // `Authorization: Bearer` é dos tokens de parceiro: a senha do pacote não vale ali.
    expect((await app.inject({ url: '/api/meta-pack', headers: { authorization: `Bearer ${TOKEN}` } })).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/meta-pack/latest', headers: bearer })).statusCode).toBe(404);
    expect((await app.inject({ url: '/api/meta-pack', headers: bearer })).json()).toMatchObject({ packs: [], running: false, enabled: true, token: true, schedule: { weekday: 1, hour: 1 } });

    // Gerar: a senha não basta; o Dev dispara, e um segundo pedido com o primeiro em andamento é recusado.
    expect((await app.inject({ method: 'POST', url: '/api/meta-pack/run', headers: bearer })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url: '/api/meta-pack/run', headers: asAna })).statusCode).toBe(403);
    const run = await app.inject({ method: 'POST', url: '/api/meta-pack/run', headers: asDev });
    expect(run.statusCode).toBe(202);
    expect(fake.started).toEqual([run.json().id]);
    expect((await app.inject({ method: 'POST', url: '/api/meta-pack/run', headers: asDev })).statusCode).toBe(409);
    expect((await app.inject({ url: '/api/meta-pack', headers: asDev })).json().running).toBe(true);

    for (let i = 1; i <= KEEP_PACKS + 2; i++) saveMetaPack(db, { ...buildMetaPack(db, { id: `2026-01-${String(i).padStart(2, '0')}` }) });
    expect(listMetaPacks(db)).toHaveLength(KEEP_PACKS);
    expect(getMetaPack(db, 'latest')?.id).toBe('2026-01-14');
    expect(getMetaPack(db, '2026-01-01')).toBeNull();
    expect((await app.inject({ url: '/api/meta-pack/latest', headers: bearer })).json()).toMatchObject({ id: '2026-01-14', source: 'meta', leaders: [] });
    expect((await app.inject({ url: '/api/meta-pack/2026-01-13', headers: asDev })).json().id).toBe('2026-01-13');
    expect((await app.inject({ url: '/api/meta-pack/..%2Fx', headers: asDev })).statusCode).toBe(404);
  });
});

describe('revisão dos guias', () => {
  const draft = (round = '2026-12-08') => ({
    leader: 'OP14-001',
    name: 'Law (OP14)',
    round,
    pack: '2026-12-08',
    questions: [
      { id: 'mulligan', text: 'O que segura a mão?' },
      { id: 'lista', text: 'A Roger entra?' },
    ],
  });

  it('o arquivo do rascunho é conferido', () => {
    expect(parseDraft(draft())).toEqual(draft());
    expect(parseDraft({ ...draft(), pack: undefined })).toMatchObject({ pack: null });
    expect(parseDraft(null)).toBe('não é um objeto');
    expect(parseDraft({ ...draft(), round: '' })).toBe('sem `round`');
    expect(parseDraft({ ...draft(), questions: [{ id: 'Com Espaço', text: 'x' }] })).toMatch(/ponto sem/);
    expect(parseDraft({ ...draft(), questions: [...draft().questions, { id: 'lista', text: 'de novo' }] })).toBe('ponto repetido: lista');
  });

  it('os rascunhos do repositório são válidos; o do Xebec foi publicado e saiu da pasta', () => {
    const db = openDb(':memory:');
    const drafts = new GuideDrafts(db).list();
    // O guia do Xebec foi revisado e publicado (data/decks/meta/op17-xebec.md): os dois arquivos do rascunho saíram.
    expect(drafts.find((g) => g.id === 'op17-xebec')).toBeUndefined();
    const dir = join(DATA_DIR, 'decks', 'meta', 'drafts');
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
    // Todo par de arquivos da pasta é um rascunho válido, sem respostas e com 3 a 8 pontos a conferir.
    expect(drafts.map((g) => `${g.id}.json`)).toEqual(files.sort());
    for (const g of drafts) {
      expect(g).toMatchObject({ status: 'draft', answers: {}, notes: null });
      expect(g.questions.length).toBeGreaterThanOrEqual(3);
      expect(g.questions.length).toBeLessThanOrEqual(8);
      expect(g.guide).toMatch(/^# /);
    }
  });

  it('cada rascunho traz os líderes que cita (o dele e os da tabela), para a revisão no guia mostrar a arte', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gg-drafts-'));
    writeFileSync(join(dir, 'op14-law.json'), JSON.stringify(draft()));
    writeFileSync(join(dir, 'op14-law.md'), '# Law\n\n## Matchups\n\n| Oponente | % |\n| --- | --- |\n| Uta (ST30-001) | 55% |\n\nO OP14-015 é personagem.');
    const { db, app } = setup(undefined, dir);
    const dev = upsertGoogleUser(db, { sub: 'dev', email: 'dev@example.com', emailVerified: true, name: 'dev', picture: null });
    setUserRole(db, dev.id, 'dev');
    const asDev = { cookie: `gg_session=${createSession(db, dev.id)}` };
    const [guide] = (await app.inject({ url: '/api/meta-guides', headers: { 'x-meta-pack-token': TOKEN } })).json().guides;
    expect(guide.leaders['ST30-001']).toMatchObject({ name: expect.any(String), colors: expect.any(Array) });
    expect(guide.leaders['OP14-015']).toBeUndefined();
    // As cartas citadas pelo número vêm junto, para o nome delas abrir a carta no texto.
    expect(guide.cards.map((c: { id: string }) => c.id)).toContain('ST30-001');
    // A resposta do PUT também traz os líderes: a tela troca o rascunho pelo salvo sem perder a arte.
    expect((await app.inject({ method: 'PUT', url: '/api/meta-guides/op14-law', headers: asDev, payload: { notes: 'x' } })).json().leaders).toHaveProperty('ST30-001');
  });

  it('só o Dev responde e marca como revisado; a senha do pacote lê; rascunho novo zera as respostas', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gg-drafts-'));
    writeFileSync(join(dir, 'op14-law.json'), JSON.stringify(draft()));
    writeFileSync(join(dir, 'op14-law.md'), '# Law\n\nRascunho.');
    writeFileSync(join(dir, 'quebrado.json'), '{ "leader": 1 }');
    writeFileSync(join(dir, 'quebrado.md'), '# x');
    writeFileSync(join(dir, 'sem-texto.json'), JSON.stringify(draft()));
    const { db, app } = setup(undefined, dir);
    const [dev, admin] = ['dev', 'adm'].map((n) => upsertGoogleUser(db, { sub: n, email: `${n}@example.com`, emailVerified: true, name: n, picture: null }));
    setUserRole(db, dev.id, 'dev');
    setUserRole(db, admin.id, 'admin');
    const asDev = { cookie: `gg_session=${createSession(db, dev.id)}` };
    const asAdmin = { cookie: `gg_session=${createSession(db, admin.id)}` };
    const token = { 'x-meta-pack-token': TOKEN };
    const put = (headers: Record<string, string>, payload: object, id = 'op14-law') => app.inject({ method: 'PUT', url: `/api/meta-guides/${id}`, headers, payload });

    expect((await app.inject({ url: '/api/meta-guides' })).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/meta-guides', headers: asAdmin })).statusCode).toBe(403);
    const list = (await app.inject({ url: '/api/meta-guides', headers: token })).json().guides;
    expect(list).toHaveLength(1); // o quebrado e o sem texto ficam de fora
    expect(list[0]).toMatchObject({ id: 'op14-law', leader: 'OP14-001', round: '2026-12-08', status: 'draft', answers: {}, notes: null, reviewedAt: null, guide: '# Law\n\nRascunho.' });

    // Só o Dev escreve (a senha só lê; o admin não é Dev).
    expect((await put(token, { reviewed: true })).statusCode).toBe(401);
    expect((await put(asAdmin, { reviewed: true })).statusCode).toBe(403);
    expect((await put(asDev, {})).json().errorCode).toBe('nothingToSave');
    expect((await put(asDev, { answers: { outro: 'x' } })).json()).toMatchObject({ errorCode: 'invalidReview', errorParams: { reason: 'ponto desconhecido: outro' } });
    expect((await put(asDev, { answers: 'x' })).statusCode).toBe(400);
    expect((await put(asDev, { reviewed: 'sim' })).statusCode).toBe(400);
    expect((await put(asDev, { reviewed: true }, 'nao-existe')).statusCode).toBe(404);

    const saved = (await put(asDev, { answers: { mulligan: '  Bonney de 5 ou buscador.  ' }, notes: 'Olhar o espelho.' })).json();
    expect(saved).toMatchObject({ status: 'draft', answers: { mulligan: 'Bonney de 5 ou buscador.' }, notes: 'Olhar o espelho.', reviewedAt: null });
    expect((await app.inject({ url: '/api/meta-guides?status=reviewed', headers: token })).json().guides).toEqual([]);

    const reviewed = (await put(asDev, { answers: { lista: 'Entra uma cópia.' }, reviewed: true })).json();
    expect(reviewed).toMatchObject({ status: 'reviewed', answers: { mulligan: 'Bonney de 5 ou buscador.', lista: 'Entra uma cópia.' } });
    expect(reviewed.reviewedAt).toBeTruthy();
    // A sessão agendada lê os revisados com a senha.
    expect((await app.inject({ url: '/api/meta-guides?status=reviewed', headers: token })).json().guides).toMatchObject([{ id: 'op14-law', status: 'reviewed', notes: 'Olhar o espelho.' }]);
    expect((await app.inject({ url: '/api/meta-guides?status=draft', headers: asDev })).json().guides).toEqual([]);

    // Resposta apagada sai; mexer numa resposta não desfaz a marca; o Dev pode desmarcar.
    const edited = (await put(asDev, { answers: { lista: '' }, notes: null })).json();
    expect(edited).toMatchObject({ status: 'reviewed', answers: { mulligan: 'Bonney de 5 ou buscador.' }, notes: null, reviewedAt: reviewed.reviewedAt });
    expect((await put(asDev, { reviewed: false })).json()).toMatchObject({ status: 'draft', reviewedAt: null, answers: { mulligan: 'Bonney de 5 ou buscador.' } });

    // Chega um rascunho novo do mesmo deck (outra rodada): as respostas antigas não valem para ele.
    await put(asDev, { reviewed: true });
    writeFileSync(join(dir, 'op14-law.json'), JSON.stringify(draft('2026-12-15')));
    expect((await app.inject({ url: '/api/meta-guides', headers: asDev })).json().guides).toMatchObject([{ round: '2026-12-15', status: 'draft', answers: {}, notes: null, reviewedAt: null }]);
    expect((await put(asDev, { answers: { lista: 'Agora sai.' } })).json()).toMatchObject({ round: '2026-12-15', status: 'draft', answers: { lista: 'Agora sai.' } });
  });
});

describe('medição no auto-jogo', () => {
  it('cada semente é jogada com cada lado começando, e a mesma série dá o mesmo resultado', async () => {
    const { app } = setup();
    const { decks, cards } = await decksAndCards(app, ['st01-luffy', 'st02-kid']);
    const run = () => runBench({ cards, deckA: decks[0], deckB: decks[1], games: 4, ms: 5, seed: 7, level: 'easy' });
    const r = run();
    expect(r).toMatchObject({ games: 4, firstA: 2, unfinished: 0 });
    expect(r.winsA + r.winsB).toBe(4);
    expect(r.mulliganChoicesA).toBe(4);
    expect(run()).toEqual(r);
    expect(benchLine(r)).toMatch(new RegExp(`^A ${r.winsA} x ${r.winsB} B em 4 partidas \\| A começando ${r.firstAWins}/2, em segundo ${r.winsA - r.firstAWins}/2 \\| mulligan de A ${r.mulligansA}/4`));
  });
});
