// Bot do Time: as correções do Time sobre as jogadas do bot (marcações com a posição exata e a nota da partida).

import { type Action, actingPlayer, applyAction, type CardData, chooseSimpleBotAction as chooseBotAction, createGame, type DeckList } from '@gumgum/engine';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, setUserTeam, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import { positionAt } from '../src/decisions/extract';
import { DATA_DIR } from '../src/paths';
import { seed } from '../src/seed';

function setup() {
  const db = openDb(':memory:');
  seed(db);
  return { db, app: buildApp(db, { server: { cardImages: true } }) };
}
type App = ReturnType<typeof buildApp>;

let n = 0;
function login(db: DB, role: Role = 'player', team = false) {
  n++;
  const u = upsertGoogleUser(db, { sub: `team-${n}`, email: `t${n}@example.com`, emailVerified: true, name: `T${n}`, picture: null });
  setUserRole(db, u.id, role);
  setUserTeam(db, u.id, team);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-t${n}-0123456789abcdef` } };
}

async function decksAndCards(app: App, ids: [string, string]) {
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
  return { seed: s, decks, actions, winner: state.winner, turns: state.turn };
}

/** Grava uma partida contra o bot (o assento 0 é de quem envia; o 1, do bot). */
async function recordBotMatch(app: App, who: { headers: Record<string, string> }, s = 11) {
  const { decks, cards } = await decksAndCards(app, ['st01-luffy', 'st02-kid']);
  const r = playOut(decks, cards, s);
  const res = await app.inject({
    method: 'POST',
    url: '/api/matches',
    headers: who.headers,
    payload: { mode: 'bot', format: 'egb', seed: r.seed, deckIds: ['st01-luffy', 'st02-kid'], decks, actions: r.actions },
  });
  expect(res.statusCode, res.body).toBe(200);
  return { matchId: res.json().id as number, actions: r.actions };
}

describe('Bot do Time: correções', () => {
  it('só o Time envia; a marcação guarda a visão do bot na jogada e a nota vai de 1 a 5', async () => {
    const { db, app } = setup();
    const fan = login(db);
    const member = login(db, 'player', true);
    const { matchId, actions } = await recordBotMatch(app, member);
    const post = (who: { headers: Record<string, string> }, payload: object) => app.inject({ method: 'POST', url: '/api/bot/feedback', headers: who.headers, payload });

    expect((await app.inject({ method: 'POST', url: '/api/bot/feedback', payload: { matchId, rating: 3 } })).statusCode).toBe(401);
    expect((await post(fan, { matchId, rating: 3 })).statusCode).toBe(403);
    expect((await post(member, { matchId })).statusCode).toBe(400);
    expect((await post(member, { matchId, rating: 9 })).statusCode).toBe(400);
    expect((await post(member, { matchId: 999, rating: 3 })).statusCode).toBe(404);
    expect((await post(member, { matchId, level: 'chefe', rating: 3 })).statusCode).toBe(400);

    // A jogada marcada precisa ser do bot (assento 1).
    const human = actions.findIndex((a) => a.player === 0 && a.type !== 'mulligan');
    expect((await post(member, { matchId, marks: [{ index: human }] })).json().errorCode).toBe('markNotBotAction');
    const bot = actions.findIndex((a, i) => i > 10 && a.player === 1 && (a.type === 'attack' || a.type === 'playCard'));
    expect(bot).toBeGreaterThan(0);
    const sent = await post(member, {
      matchId,
      level: 'team',
      rating: 4,
      comment: 'Jogou bem, mas deixou o Zoro virado.',
      marks: [{ index: bot, expected: { type: 'endTurn' }, comment: 'Devia ter guardado o DON!!' }],
    });
    expect(sent.statusCode, sent.body).toBe(201);
    expect(sent.json().ids).toHaveLength(2);

    // A lista (sem a posição) e o item inteiro (com a visão do bot).
    const list = (await app.inject({ url: '/api/bot/feedback', headers: member.headers })).json().items;
    expect(list).toHaveLength(2);
    const mark = list.find((f: { kind: string }) => f.kind === 'mark');
    expect(mark).toMatchObject({ matchId, kind: 'mark', botLevel: 'team', botSeat: 1, botDeck: 'st02-kid', actionIndex: bot, expected: { type: 'endTurn' }, status: 'open', userName: 'T2' });
    expect(mark.botAction.type).toBe(actions[bot].type);
    expect(mark.position).toBeUndefined();
    const full = (await app.inject({ url: `/api/bot/feedback/${mark.id}`, headers: member.headers })).json();
    expect(full.position.turn).toBe(mark.turn);
    // A visão é a do bot: a mão do humano está escondida.
    expect(full.position.players[0].hand.every((u: string) => full.position.cards[u].cardId === '?')).toBe(true);
    expect(full.position.players[1].hand.some((u: string) => full.position.cards[u].cardId !== '?')).toBe(true);
    const pos = positionAt(db, matchId, bot)!;
    expect(pos.action).toEqual(actions[bot]);
    expect(list.find((f: { kind: string }) => f.kind === 'rating')).toMatchObject({ rating: 4, comment: 'Jogou bem, mas deixou o Zoro virado.' });

    const summary = (await app.inject({ url: '/api/bot/feedback/summary', headers: member.headers })).json().decks;
    expect(summary).toEqual([{ botDeck: 'st02-kid', leader: 'ST02-001', ratings: 1, avgRating: 4, openMarks: 1, marks: 1 }]);

    // Só o admin trata; o Time lê a caixa.
    expect((await app.inject({ method: 'PUT', url: `/api/bot/feedback/${mark.id}`, headers: member.headers, payload: { status: 'test' } })).statusCode).toBe(403);
    const admin = login(db, 'dev');
    expect((await app.inject({ method: 'PUT', url: `/api/bot/feedback/${mark.id}`, headers: admin.headers, payload: { status: 'nope' } })).statusCode).toBe(400);
    const done = (await app.inject({ method: 'PUT', url: `/api/bot/feedback/${mark.id}`, headers: admin.headers, payload: { status: 'test', note: 'virou o teste "guarda DON!!"' } })).json();
    expect(done).toMatchObject({ status: 'test', note: 'virou o teste "guarda DON!!"' });
    expect(done.resolvedAt).toBeTruthy();
    expect((await app.inject({ url: '/api/bot/feedback', headers: member.headers })).json().items).toHaveLength(1);
    expect((await app.inject({ url: '/api/bot/feedback?status=all', headers: admin.headers })).json().items).toHaveLength(2);
  });

  it('recusa partidas que não são contra o bot', async () => {
    const { db, app } = setup();
    const member = login(db, 'player', true);
    const { decks, cards } = await decksAndCards(app, ['st01-luffy', 'st02-kid']);
    const r = playOut(decks, cards, 3);
    const demo = await app.inject({ method: 'POST', url: '/api/matches', headers: member.headers, payload: { mode: 'demo', format: 'egb', seed: r.seed, decks, actions: r.actions } });
    const res = await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: member.headers, payload: { matchId: demo.json().id, rating: 2 } });
    expect(res.json().errorCode).toBe('notBotMatch');
  });
});

describe('Bot do Time: decks do meta, guia e perfil', () => {
  it('lista os decks de data/decks/meta com o estado do guia e do perfil; só o Time lê', async () => {
    const { db, app } = setup();
    const fan = login(db);
    const member = login(db, 'player', true);
    expect((await app.inject({ url: '/api/bot/profiles', headers: fan.headers })).statusCode).toBe(403);
    const list = (await app.inject({ url: '/api/bot/profiles', headers: member.headers })).json().decks;
    const xebec = list.find((d: { id: string }) => d.id === 'op17-xebec');
    // Xebec Azul: o guia revisado está publicado, com o perfil escrito dele (joga em segundo; a mão fica com uma jogada do começo).
    expect(xebec).toMatchObject({ leader: 'OP17-039', hasGuide: true, hasProfile: true, archetype: 'control', profileError: null });
    const full = (await app.inject({ url: '/api/bot/profiles/op17-xebec', headers: member.headers })).json();
    expect(full.profile).toMatchObject({ id: 'op17-xebec', archetype: 'control', goFirst: false, mulligan: { keep: ['OP17-045', 'OP17-052', 'OP17-054'], needKeep: true }, hold: { 'OP17-118': { untilDon: 10 } } });
    expect(full.guide).toMatch(/^# Rocks.D.Xebec/);
    expect((await app.inject({ url: '/api/bot/profiles/op14-law', headers: member.headers })).json().guide).toMatch(/^# Trafalgar Law/);
    expect((await app.inject({ url: '/api/bot/profiles/nope', headers: member.headers })).statusCode).toBe(404);
    // Shanks Verde: o perfil de controle da partida #903 é válido.
    expect(list.find((d: { id: string }) => d.id === 'op17-green-shanks')).toMatchObject({ leader: 'OP17-020', hasGuide: true, hasProfile: true, archetype: 'control', profileError: null });
    // Law Vermelho: o perfil escrito do guia revisado (começa quando ganha a escolha; só a Bonney de 5 ou um buscador dela segura a mão).
    expect(list.find((d: { id: string }) => d.id === 'op14-law')).toMatchObject({ leader: 'OP14-001', hasGuide: true, hasProfile: true, archetype: 'aggro', profileError: null });
    const law = (await app.inject({ url: '/api/bot/profiles/op14-law', headers: member.headers })).json();
    expect(law.profile).toMatchObject({ goFirst: true, mulligan: { keep: ['EB05-001', 'OP14-013', 'OP14-019'], needKeep: true }, hold: { 'EB05-001': { untilDon: 5 } } });
    expect(law.guide).toMatch(/^# Trafalgar Law/);
    // Os Líderes dos confrontos vêm junto (nome e cores), para o guia visual: os do perfil, os da tabela do guia e o do
    // próprio deck (o espelho). Cartas do guia que não são Líder e Líderes que o banco não conhece ficam de fora.
    expect(Object.keys(law.profile.matchups)).toContain('ST10-002');
    expect(law.leaders['ST10-002']).toMatchObject({ name: 'Monkey.D.Luffy', colors: expect.arrayContaining(['red']) });
    expect(law.profile.matchups['ST30-001']).toBeUndefined();
    expect(law.leaders['ST30-001']).toMatchObject({ colors: expect.any(Array) });
    expect(law.leaders['OP14-015']).toBeUndefined();
    expect(Object.keys(law.leaders).every((id) => id in law.profile.matchups || law.guide.includes(id))).toBe(true);
    // E as cartas citadas pelo número no texto, para o nome de cada uma abrir a carta no guia.
    expect(law.cards.map((c: { id: string }) => c.id)).toContain('ST30-001');
    expect(law.cards.every((c: { id: string; name: string }) => law.guide.includes(c.id) && c.name)).toBe(true);
    // Um deck de jogador com o mesmo Líder recebe o perfil do deck do meta (`?leader=`); sem Líder conhecido, 404.
    const borrowed = (await app.inject({ url: '/api/bot/profiles/u-2f2fa9ed?leader=OP17-020', headers: member.headers })).json();
    expect(borrowed).toMatchObject({ id: 'op17-green-shanks', profile: { id: 'op17-green-shanks', hold: { 'OP17-022': { untilDon: 10 } } } });
    expect((await app.inject({ url: '/api/bot/profiles/u-2f2fa9ed?leader=ST01-001', headers: member.headers })).statusCode).toBe(404);
  });

  it('o bot joga o deck de um jogador com o perfil do deck do meta de mesmo Líder', async () => {
    const { MetaProfiles } = await import('../src/team/profiles');
    const profiles = new MetaProfiles();
    expect(profiles.profileFor('op17-xebec', 'OP17-039')?.id).toBe('op17-xebec');
    expect(profiles.profileFor('u-2f2fa9ed', 'OP17-020')?.id).toBe('op17-green-shanks');
    expect(profiles.profileFor('u-2f2fa9ed', 'ST01-001')).toBeNull();
    expect(profiles.profileFor(null, null)).toBeNull();
  });

  it('o carregador relê o perfil quando o arquivo muda e recusa um perfil inválido', async () => {
    const { mkdtempSync, writeFileSync, utimesSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { tmpdir } = await import('node:os');
    const { MetaProfiles } = await import('../src/team/profiles');
    const dir = mkdtempSync(join(tmpdir(), 'gg-meta-'));
    writeFileSync(join(dir, 'x-deck.json'), JSON.stringify({ id: 'x-deck', name: 'X', leader: 'ST01-001', cards: [] }));
    const profiles = new MetaProfiles(dir);
    expect(profiles.list()).toMatchObject([{ id: 'x-deck', hasGuide: false, hasProfile: false, profileError: null }]);
    expect(profiles.profile('x-deck')).toBeNull();
    writeFileSync(join(dir, 'x-deck.profile.json'), JSON.stringify({ id: 'x-deck', leader: 'ST01-001', archetype: 'tempo' }));
    expect(profiles.list()[0]).toMatchObject({ hasProfile: false, profileError: expect.stringMatching(/archetype/) });
    const p = join(dir, 'x-deck.profile.json');
    writeFileSync(p, JSON.stringify({ id: 'x-deck', leader: 'ST01-001', archetype: 'aggro', summary: 'bate' }));
    utimesSync(p, new Date(Date.now() + 5000), new Date(Date.now() + 5000));
    expect(profiles.list()[0]).toMatchObject({ hasProfile: true, archetype: 'aggro', summary: 'bate' });
    writeFileSync(join(dir, 'x-deck.md'), '# guia');
    expect(profiles.guide('x-deck')).toBe('# guia');
    expect(profiles.guide('../x-deck')).toBeNull();
  });
});

describe('Bot do Time: editor de guia e perfil, e o agente fora da partida', () => {
  const fakeComplete = (answers: string[]) => {
    const calls: Array<{ system: string; user: string }> = [];
    const complete = async (system: string, user: string) => {
      calls.push({ system, user });
      return answers.shift() ?? '';
    };
    return { complete, calls };
  };

  it('só o Dev salva guia e perfil no banco (por cima dos arquivos), e o perfil é conferido', async () => {
    const { db, app } = setup();
    const member = login(db, 'player', true);
    const admin = login(db, 'dev');
    const put = (who: { headers: Record<string, string> }, payload: object) => app.inject({ method: 'PUT', url: '/api/bot/profiles/op17-xebec', headers: who.headers, payload });
    expect((await put(member, { guide: 'x' })).statusCode).toBe(403);
    // Admin sem a marca Time nem lê os decks do meta; com a marca, lê mas não edita.
    expect((await app.inject({ url: '/api/bot/profiles', headers: login(db, 'admin').headers })).json().errorCode).toBe('teamOnly');
    const teamAdmin = login(db, 'admin', true);
    expect((await app.inject({ url: '/api/bot/profiles', headers: teamAdmin.headers })).statusCode).toBe(200);
    expect((await put(teamAdmin, { guide: 'x' })).json().errorCode).toBe('devOnly');
    expect((await put(admin, {})).statusCode).toBe(400);
    expect((await put(admin, { profile: { id: 'op17-xebec', leader: 'OP17-039', archetype: 'tempo' } })).json().errorCode).toBe('invalidProfile');
    expect((await put(admin, { profile: { id: 'outro', leader: 'OP17-039', archetype: 'aggro' } })).json().errorCode).toBe('invalidProfile');
    const saved = (await put(admin, { guide: '# Guia novo', profile: JSON.stringify({ id: 'op17-xebec', leader: 'OP17-039', archetype: 'aggro', summary: 'bate' }) })).json();
    expect(saved).toMatchObject({ id: 'op17-xebec', hasGuide: true, hasProfile: true, archetype: 'aggro', overridden: true, guide: '# Guia novo' });
    expect(saved.profile.summary).toBe('bate');
    // O arquivo continua como estava; o banco é o que vale no servidor.
    expect(JSON.parse(readFileSync(join(DATA_DIR, 'decks', 'meta', 'op17-xebec.profile.json'), 'utf8')).archetype).toBe('control');
    const got = (await app.inject({ url: '/api/bot/profiles/op17-xebec', headers: member.headers })).json();
    expect(got.profile.archetype).toBe('aggro');
    // Voltar ao arquivo: null nos dois.
    const back = (await put(admin, { guide: null, profile: null })).json();
    expect(back).toMatchObject({ archetype: 'control', overridden: false });
    expect(back.guide).toMatch(/^# Rocks.D.Xebec/);
  });

  it('sem a chave, o agente está desligado (503); com ela, o guia vira um rascunho de perfil e a partida é revisada', async () => {
    const off = setup();
    const admin0 = login(off.db, 'dev');
    expect((await off.app.inject({ url: '/api/bot/agent', headers: admin0.headers })).json()).toEqual({ enabled: false });
    expect((await off.app.inject({ method: 'POST', url: '/api/bot/profiles/op17-xebec/generate', headers: admin0.headers, payload: {} })).statusCode).toBe(503);

    const db = openDb(':memory:');
    seed(db);
    const { complete, calls } = fakeComplete([
      'texto solto { "profile": { "leader": "OP17-039", "archetype": "cheio" } }',
      '```json\n{ "profile": { "id": "ignorado", "leader": "OP17-039", "archetype": "control", "roles": { "OP17-118": "finisher" }, "hold": { "OP17-118": { "untilDon": 10 } } }, "why": { "archetype": "o guia fala em mão como recurso" } }\n```',
      '- Turno 3: Fez: baixou o Newgate. Guia: Buckin primeiro. Conceito: travar o atacante antes de desenvolver.',
    ]);
    const app = buildApp(db, { server: { cardImages: true }, agentComplete: complete });
    const admin = login(db, 'dev');
    const member = login(db, 'player', true);
    expect((await app.inject({ url: '/api/bot/agent', headers: member.headers })).json()).toEqual({ enabled: true });
    expect((await app.inject({ method: 'POST', url: '/api/bot/profiles/op17-xebec/generate', headers: member.headers, payload: {} })).statusCode).toBe(403);
    // O agente parte do guia que vale no servidor: aqui, o que o admin salvou pela tela, por cima do publicado.
    expect((await app.inject({ method: 'PUT', url: '/api/bot/profiles/op17-xebec', headers: admin.headers, payload: { guide: '# Rocks.D.Xebec (OP17-039)\n\nA mão é o recurso do deck.' } })).statusCode).toBe(200);
    // A primeira resposta é inválida: o agente tenta de novo com o motivo; a segunda vale (o id é o do deck).
    const gen = await app.inject({ method: 'POST', url: '/api/bot/profiles/op17-xebec/generate', headers: admin.headers, payload: {} });
    expect(gen.statusCode, gen.body).toBe(200);
    expect(gen.json().profile).toMatchObject({ id: 'op17-xebec', archetype: 'control', hold: { 'OP17-118': { untilDon: 10 } } });
    expect(gen.json().why.archetype).toMatch(/mão/);
    expect(calls).toHaveLength(2);
    expect(calls[0].user).toContain('GUIA:');
    expect(calls[0].user).toContain('OP17-039');
    expect(calls[1].user).toMatch(/recusada: perfil inválido: archetype/);
    // Revisão de uma partida contra o bot: o traço vai turno a turno com os nomes das cartas.
    const { matchId } = await recordBotMatch(app, member);
    const review = await app.inject({ method: 'POST', url: `/api/bot/matches/${matchId}/review`, headers: admin.headers, payload: { deckId: 'op17-xebec' } });
    expect(review.statusCode, review.body).toBe(200);
    expect(review.json()).toMatchObject({ deckId: 'op17-xebec' });
    expect(review.json().review).toMatch(/Turno 3/);
    expect(calls[2].user).toMatch(/TURNO \d+ \(bot\)/);
    expect(calls[2].user).toMatch(/ataca|baixa|encerra o turno/);
    // Sem guia para o deck do bot (ST02): 400.
    expect((await app.inject({ method: 'POST', url: `/api/bot/matches/${matchId}/review`, headers: admin.headers, payload: {} })).json().errorCode).toBe('noGuide');
  });
});

describe('Bot do Time: traço de uma partida a partir do arquivo de replay (sem a chave)', () => {
  it('o replay baixado vira o mesmo traço da partida gravada', async () => {
    const { db, app } = setup();
    const member = login(db, 'player', true);
    const { matchId } = await recordBotMatch(app, member);
    const { fileTrace, matchTrace } = await import('../src/team/trace');
    const { matchReplay } = await import('../src/reports/store');
    const file = matchReplay(db, matchId)!;
    const fromDb = matchTrace(db, matchId, 1)!;
    const fromFile = fileTrace(db, file as never, 1)!;
    expect(fromFile).toBe(fromDb);
    expect(fromFile).toMatch(/TURNO \d+ \(bot\)/);
    expect(fromFile).toMatch(/FIM: o bot (venceu|perdeu)/);
    expect(fileTrace(db, { ...(file as object), decks: [] } as never, 1)).toBeNull();
  });
});

describe('Bot do Time: relatório da partida e pacote para o Claude', () => {
  it('o relatório vai junto das marcações; a lista e o pacote (relatório + guia + perfil + replay) saem para o Time', async () => {
    const { db, app } = setup();
    const fan = login(db);
    const member = login(db, 'player', true);
    const admin = login(db, 'dev');
    const { matchId, actions } = await recordBotMatch(app, member);
    const bot = actions.findIndex((a, i) => i > 10 && a.player === 1 && (a.type === 'attack' || a.type === 'playCard'));
    const report = '# Bot do Time: relatório da partida\n\n## Jogadas erradas (1)\n\n### 1. Turno 4\n- Jogada errada: ataca o Líder';
    const sent = await app.inject({
      method: 'POST',
      url: '/api/bot/feedback',
      headers: member.headers,
      payload: { matchId, level: 'team', marks: [{ index: bot, step: 2, comment: 'cedo demais' }], report },
    });
    expect(sent.statusCode, sent.body).toBe(201);
    expect(sent.json().reportId).toBeGreaterThan(0);
    // O passo marcado fica gravado na marcação.
    expect((db.prepare('SELECT step FROM bot_feedback WHERE kind = ?').get('mark') as { step: number }).step).toBe(2);
    // Passo inválido: recusado.
    expect((await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: member.headers, payload: { matchId, marks: [{ index: bot, step: -1 }] } })).statusCode).toBe(400);
    // Só o relatório (sem nota nem marcação) também vale; um segundo envio da mesma pessoa substitui o primeiro.
    const again = await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: member.headers, payload: { matchId, report: `${report}\n\n## Comentário geral\nok` } });
    expect(again.statusCode, again.body).toBe(201);

    expect((await app.inject({ url: '/api/bot/reports', headers: fan.headers })).statusCode).toBe(403);
    const list = (await app.inject({ url: '/api/bot/reports', headers: member.headers })).json().reports;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ matchId, userId: member.id, botDeck: 'st02-kid', leader: 'ST02-001', oppLeader: 'ST01-001', marks: 0, usedAt: null });
    expect(list[0].report).toMatch(/Comentário geral/);

    // O pacote: o relatório (com os títulos um nível abaixo), o guia e o perfil do deck do bot, e o replay.
    const pkg = (await app.inject({ url: `/api/bot/reports/package?ids=${list[0].id}`, headers: member.headers })).json();
    expect(pkg.filename).toBe(`bot-do-time-st02-kid-partida-${matchId}.md`);
    expect(pkg.content).toMatch(/^# Pacote do Bot do Time/);
    expect(pkg.content).toContain('## Bot do Time: relatório da partida');
    expect(pkg.content).toContain('## Deck do bot: st02-kid');
    expect(pkg.content).toContain('(este deck ainda não tem guia)');
    expect(pkg.content).toContain(`### Partida #${matchId}`);
    expect(pkg.content).toContain('"format":"gumgumfight-replay"');
    expect((await app.inject({ url: '/api/bot/reports/package?ids=999', headers: member.headers })).statusCode).toBe(404);

    // Marcar como usado: só admin; o filtro esconde os usados.
    expect((await app.inject({ method: 'PUT', url: `/api/bot/reports/${list[0].id}`, headers: member.headers, payload: { used: true } })).statusCode).toBe(403);
    const used = (await app.inject({ method: 'PUT', url: `/api/bot/reports/${list[0].id}`, headers: admin.headers, payload: { used: true } })).json();
    expect(used.usedAt).toBeTruthy();
    expect((await app.inject({ url: '/api/bot/reports?used=0', headers: member.headers })).json().reports).toHaveLength(0);
    expect((await app.inject({ url: '/api/bot/reports?used=1', headers: member.headers })).json().reports).toHaveLength(1);
  });

  it('o pacote de um deck do meta traz o guia e o perfil, e vários relatórios saem juntos', async () => {
    const { buildPackage, packageName } = await import('../src/team/package');
    const base = { userId: 'u', userName: 'T', botLevel: 'team', leader: 'OP17-039', oppLeader: 'ST01-001', rating: null, marks: 1, usedAt: null, createdAt: '' };
    const reports = [
      { ...base, id: 1, matchId: 10, botDeck: 'op17-xebec', report: '# Relatório A\n## Jogadas erradas (1)' },
      { ...base, id: 2, matchId: 11, botDeck: 'op17-xebec', report: '# Relatório B' },
    ];
    const content = buildPackage(
      reports,
      () => ({ guide: '# Guia do Xebec\n\n## Plano\ntexto com ```crases```', profile: { id: 'op17-xebec', leader: 'OP17-039', archetype: 'control' } }),
      (id) => ({ format: 'gumgumfight-replay', id }),
    );
    expect(packageName(reports)).toBe('bot-do-time-op17-xebec-2-partidas.md');
    expect(content).toContain('## Relatório A');
    expect(content).toContain('### Jogadas erradas (1)');
    // O guia vai uma vez só, com os títulos abaixo de "### Guia".
    expect(content.match(/^### Guia/gm)).toHaveLength(1);
    expect(content).toContain('#### Guia do Xebec');
    expect(content).toContain('##### Plano');
    expect(content).toContain('"archetype": "control"');
    // O bloco do perfil não fecha antes da hora mesmo com crases no conteúdo.
    expect(content).toContain('### Partida #11');
  });
});

describe('Rotina do meta, parte C: os relatórios do Time para a sessão agendada', () => {
  const TOKEN = 'senha-do-pacote-de-teste-0123456789';
  it('a senha do pacote lê os relatórios não tratados, com o traço do bot e sem o nome; o tratado pela rotina conta como usado', async () => {
    const db = openDb(':memory:');
    seed(db);
    const handledFile = join(mkdtempSync(join(tmpdir(), 'gg-handled-')), 'relatorios-tratados.json');
    const { metaPackOptions } = await import('../src/config');
    const app = buildApp(db, { server: { cardImages: true, metaPack: metaPackOptions({ META_PACK_TOKEN: TOKEN }) }, reportsHandledFile: handledFile });
    const member = login(db, 'player', true);
    const dev = login(db, 'dev');
    const send = async (s: number, name: string) => {
      const { matchId } = await recordBotMatch(app, member, s);
      const report = `# Bot do Time: relatório da partida\n\n- Oponente: ${name} com Monkey.D.Luffy (ST01-001)\n\n## Comentário geral\n\nO ${name} achou o bot lento.`;
      const res = await app.inject({ method: 'POST', url: '/api/bot/feedback', headers: member.headers, payload: { matchId, rating: 2, report } });
      expect(res.statusCode, res.body).toBe(201);
      return { matchId, id: res.json().reportId as number };
    };
    const a = await send(11, 'Zé Treinador');
    const b = await send(12, 'Zé Treinador');
    const token = { 'x-meta-pack-token': TOKEN };

    expect((await app.inject({ url: '/api/meta-reports' })).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/meta-reports', headers: member.headers })).statusCode).toBe(403);
    const first = (await app.inject({ url: '/api/meta-reports', headers: token })).json().reports;
    // Do mais antigo para o mais novo, com o traço do lado do bot e sem o nome de quem jogou (nem o da conta).
    expect(first.map((r: { id: number }) => r.id)).toEqual([a.id, b.id]);
    expect(first[0]).toMatchObject({ matchId: a.matchId, botDeck: 'st02-kid', leader: 'ST02-001', oppLeader: 'ST01-001', rating: 2 });
    expect(first[0].trace).toMatch(/TURNO \d+ \(bot\)/);
    expect(first[0].report).toContain('- Oponente: o jogador com Monkey.D.Luffy (ST01-001)');
    expect(first[0].report).not.toMatch(/Zé Treinador|T\d+ /);
    expect((await app.inject({ url: '/api/meta-reports', headers: dev.headers })).statusCode).toBe(200);

    // O PR da rotina põe o relatório A na lista dos tratados: ele sai da fila e aparece como usado em Relatórios.
    writeFileSync(handledFile, JSON.stringify({ reports: [{ id: a.id, date: '2026-12-05', result: 'perfil ajustado' }] }));
    expect((await app.inject({ url: '/api/meta-reports', headers: token })).json().reports.map((r: { id: number }) => r.id)).toEqual([b.id]);
    const list = (await app.inject({ url: '/api/bot/reports', headers: member.headers })).json().reports;
    expect(list.find((r: { id: number }) => r.id === a.id).usedAt).toBe('2026-12-05');
    expect((await app.inject({ url: '/api/bot/reports?used=0', headers: member.headers })).json().reports.map((r: { id: number }) => r.id)).toEqual([b.id]);
    // O Dev marcando na tela também tira da fila; arquivo quebrado não esconde nada.
    expect((await app.inject({ method: 'PUT', url: `/api/bot/reports/${b.id}`, headers: dev.headers, payload: { used: true } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/meta-reports', headers: token })).json().reports).toEqual([]);
    writeFileSync(handledFile, '{ quebrado');
    expect((await app.inject({ url: '/api/meta-reports', headers: token })).json().reports.map((r: { id: number }) => r.id)).toEqual([a.id]);
  });

  it('a lista dos tratados do repositório é válida', async () => {
    const { readHandled } = await import('../src/meta/botReports');
    const raw = JSON.parse(readFileSync(join(DATA_DIR, 'rotina-do-meta', 'relatorios-tratados.json'), 'utf8'));
    expect(Array.isArray(raw.reports)).toBe(true);
    expect(readHandled(join(DATA_DIR, 'rotina-do-meta', 'relatorios-tratados.json')).size).toBe(raw.reports.length);
  });

  it('tira o nome da linha do oponente nos seis idiomas', async () => {
    const { scrubName } = await import('../src/meta/botReports');
    expect(scrubName('- Opponent: Ana Maria with Luffy (ST01-001)\nAna Maria said hi', null)).toBe('- Opponent: o jogador with Luffy (ST01-001)\no jogador said hi');
    expect(scrubName('- 対戦相手：ケン（ルフィ、ST01-001）', null)).toBe('- 対戦相手：o jogador（ルフィ、ST01-001）');
    expect(scrubName('- Adversaire : Léa avec Luffy (ST01-001)', 'Léa B')).toBe('- Adversaire : o jogador avec Luffy (ST01-001)');
    expect(scrubName('sem linha do oponente', 'Bo')).toBe('sem linha do oponente');
  });
});

