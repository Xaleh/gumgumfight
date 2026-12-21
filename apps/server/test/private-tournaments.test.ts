import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setSupporter, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import type { Lobby } from '../src/online/lobby';
import { seed } from '../src/seed';
import type { SupporterTier } from '../src/support/tiers';
import { buildMeta } from '../src/tournaments/meta';
import { listFinished, listOpen } from '../src/tournaments/store';

function setup() {
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0 });
  return { db, app };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, opts: { role?: Role; tier?: SupporterTier } = {}): Who {
  n++;
  const u = upsertGoogleUser(db, { sub: `pv-${n}`, email: `pv${n}@example.com`, emailVerified: true, name: `PV${n}`, picture: null });
  if (opts.role) setUserRole(db, u.id, opts.role);
  if (opts.tier) setSupporter(db, u.id, opts.tier, null);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-pv${n}-0123456789abcdef` } };
}
const req = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: Who, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, payload });
const body = (extra: object = {}) => ({ name: 'Treino fechado', format: 'egb', structure: 'swiss', private: true, ...extra });
const ids = async (app: App, who?: Who) => ((await req(app, 'GET', '/api/tournaments', who)).json().tournaments as Array<{ id: string }>).map((t) => t.id);
const accept = (app: App, id: string, who: Who | undefined, code: unknown) => req(app, 'POST', `/api/tournaments/${id}/invite/accept`, who, { code });
const register = (app: App, id: string, who: Who, deckId: string) => req(app, 'POST', `/api/tournaments/${id}/register`, who, { deckId });

describe('torneio privado', () => {
  it('fica fora da lista e responde 404 em todas as rotas para quem não tem o convite', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    const admin = login(db, { role: 'admin' });
    const outsider = login(db);
    const created = await req(app, 'POST', '/api/tournaments', org, body());
    expect(created.statusCode).toBe(201);
    const t = created.json();
    expect(t).toMatchObject({ private: true, canManage: true });
    expect(t.invite.code).toMatch(/^[A-Za-z0-9_-]{12}$/);
    expect(t.invite.guests).toEqual([]);
    const pub = (await req(app, 'POST', '/api/tournaments', org, body({ name: 'Copa aberta', private: false }))).json();
    expect(pub).toMatchObject({ private: false, invite: null });

    // A lista: o organizador e quem administra o site veem; os outros, só o público.
    expect(await ids(app, org)).toEqual(expect.arrayContaining([t.id, pub.id]));
    expect(await ids(app, admin)).toContain(t.id);
    expect(await ids(app, outsider)).toEqual([pub.id]);
    expect(await ids(app)).toEqual([pub.id]);
    // O painel do meta (próximos torneios) também não o mostra.
    expect(listOpen(db, { limit: 50 }).map((x) => x.id)).toEqual([pub.id]);

    // Toda rota do torneio, as dos ingressos inclusive, responde como se ele não existisse.
    const routes: Array<['GET' | 'POST' | 'PUT' | 'DELETE', string]> = [
      ['GET', ''],
      ['GET', '/lobby'],
      ['GET', '/chat'],
      ['POST', '/chat'],
      ['GET', '/recap'],
      ['GET', '/incidents'],
      ['GET', '/ticket'],
      ['POST', '/ticket/redeem'],
      ['GET', '/prizes/1/image'],
      ['POST', '/register'],
      ['DELETE', '/register'],
      ['POST', '/checkin'],
      ['PUT', ''],
      ['DELETE', ''],
      ['POST', '/start'],
      ['POST', '/invite/regenerate'],
      ['PUT', '/bracket'],
      ['DELETE', '/bracket'],
      ['DELETE', `/invites/${outsider.id}`],
      ['GET', '/matches/1/call'],
      ['GET', '/matches/1/plays'],
    ];
    for (const who of [outsider, undefined]) {
      for (const [method, path] of routes) {
        const res = await req(app, method, `/api/tournaments/${t.id}${path}`, who, method === 'GET' || method === 'DELETE' ? undefined : {});
        expect([method, path, res.statusCode]).toEqual([method, path, 404]);
        expect(res.json().errorCode).toBe('tourNotFound');
      }
    }
    // No público, as mesmas rotas de leitura respondem.
    expect((await req(app, 'GET', `/api/tournaments/${pub.id}`)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${pub.id}/lobby`)).statusCode).toBe(200);
  });

  it('convite: aceitar pelo link dá acesso e inscrição; link novo invalida o antigo; o organizador remove pessoas', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    const [a, b, c] = [login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, body())).json();
    const code = t.invite.code as string;

    // Aceitar pede a conta e o código certo; errar responde como torneio inexistente.
    expect((await accept(app, t.id, undefined, code)).statusCode).toBe(401);
    for (const wrong of ['', 'errado', `${code}x`, null, 42]) {
      const res = await accept(app, t.id, a, wrong);
      expect(res.statusCode).toBe(404);
      expect(res.json().errorCode).toBe('tourInviteInvalid');
    }
    expect((await accept(app, 't-naoexiste', a, code)).statusCode).toBe(404);
    expect(await ids(app, a)).toEqual([]);

    const joined = await accept(app, t.id, a, code);
    expect(joined.statusCode).toBe(200);
    // O convidado vê o torneio, mas não o código nem a lista de convidados.
    expect(joined.json()).toMatchObject({ id: t.id, private: true, canManage: false, canRegister: true, invite: null });
    expect(await ids(app, a)).toEqual([t.id]);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json()).toMatchObject({ private: true, invite: null });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, a)).statusCode).toBe(200);
    // Aceitar de novo não duplica nada.
    expect((await accept(app, t.id, a, code)).statusCode).toBe(200);
    expect((await register(app, t.id, a, 'st01-luffy')).statusCode).toBe(200);
    // Quem não aceitou o convite não se inscreve.
    expect((await register(app, t.id, b, 'st02-kid')).statusCode).toBe(404);

    let view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.invite.guests).toEqual([{ userId: a.id, name: expect.any(String), acceptedAt: expect.any(String), registered: true }]);

    // Só quem gerencia troca o link e remove pessoas.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/invite/regenerate`, a)).statusCode).toBe(403);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/invites/${a.id}`, a)).statusCode).toBe(403);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/invite/regenerate`, org)).json();
    const fresh = view.invite.code as string;
    expect(fresh).not.toBe(code);
    // O link antigo para de valer; quem já tinha aceitado continua dentro.
    expect((await accept(app, t.id, b, code)).statusCode).toBe(404);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).statusCode).toBe(200);
    expect((await accept(app, t.id, b, fresh)).statusCode).toBe(200);
    expect((await accept(app, t.id, c, fresh)).statusCode).toBe(200);

    // Remover: a inscrição sai junto e a pessoa deixa de ver o torneio.
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/invites/${org.id}`, org)).statusCode).toBe(404);
    view = (await req(app, 'DELETE', `/api/tournaments/${t.id}/invites/${a.id}`, org)).json();
    expect(view.players).toEqual([]);
    expect(view.invite.guests.map((g: { userId: string }) => g.userId)).toEqual([b.id, c.id]);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).statusCode).toBe(404);
    expect(await ids(app, a)).toEqual([]);
    // O link que ela tinha (o antigo) já não vale.
    expect((await accept(app, t.id, a, code)).statusCode).toBe(404);
  });

  it('em andamento: mesas fora de "Assistir", espectador só com convite, partidas fora das estatísticas, do perfil e do meta', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    const [a, b, guest, outsider] = [login(db), login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, body())).json();
    for (const who of [a, b, guest]) expect((await accept(app, t.id, who, t.invite.code)).statusCode).toBe(200);
    expect((await register(app, t.id, a, 'st01-luffy')).statusCode).toBe(200);
    expect((await register(app, t.id, b, 'st02-kid')).statusCode).toBe(200);
    const started = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = started.rounds[0].matches[0];
    const play = (who: Who) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/play`, who);
    const first = (await play(a)).json();
    const second = (await play(b)).json();
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    const room = lobby.get(first.roomId)!;
    expect(room.status).toBe('playing');
    expect(room.data.tournament).toMatchObject({ id: t.id, private: true });

    // A mesa não aparece em "Assistir", nem para quem tem o convite (ele assiste pela página do torneio).
    for (const who of [undefined, outsider, guest, org]) expect((await req(app, 'GET', '/api/online/live', who)).json().rooms).toEqual([]);
    // Pelo id da sala, só quem vê o torneio.
    for (const who of [undefined, outsider]) {
      expect((await req(app, 'GET', `/api/online/rooms/${room.id}`, who)).statusCode).toBe(404);
      expect((await req(app, 'GET', `/api/online/rooms/${room.id}/watch`, who)).statusCode).toBe(404);
      expect((await req(app, 'GET', `/api/online/rooms/${room.id}/decks`, who)).statusCode).toBe(404);
      expect((await req(app, 'POST', `/api/online/rooms/${room.id}/spectator-chat`, who, { text: 'oi' })).statusCode).toBe(404);
    }
    expect((await req(app, 'GET', `/api/online/rooms/${room.id}`, guest)).statusCode).toBe(200);
    expect((await req(app, 'POST', `/api/online/rooms/${room.id}/spectator-chat`, guest, { text: 'boa partida' })).statusCode).toBe(201);
    // Quem transmite sem convite não assiste à mesa, nem pedindo as mãos.
    const streamer = login(db, { role: 'streamer' });
    expect((await req(app, 'GET', `/api/online/rooms/${room.id}/watch?hands=1`, streamer)).statusCode).toBe(404);
    expect((await req(app, 'GET', `/api/online/rooms/${room.id}/decks`, streamer)).statusCode).toBe(404);

    // Com o torneio em andamento, quem está jogando não sai pela lista de convidados (sai pela desistência).
    const playing = await req(app, 'DELETE', `/api/tournaments/${t.id}/invites/${a.id}`, org);
    expect(playing.statusCode).toBe(409);
    expect(playing.json().errorCode).toBe('tourInvitePlaying');
    // Quem só assistia sai na hora.
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/invites/${guest.id}`, org)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/online/rooms/${room.id}`, guest)).statusCode).toBe(404);

    // A partida termina: gravada (com o replay, para o organizador), mas fora das estatísticas.
    await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t: second.token, seq: 0, action: { type: 'concede', player: room.seatOf(second.token)! } } });
    expect(db.prepare("SELECT queue, listed FROM match_seats WHERE queue = 'tournament'").all()).toEqual([
      { queue: 'tournament', listed: 0 },
      { queue: 'tournament', listed: 0 },
    ]);
    const done = await req(app, 'POST', `/api/tournaments/${t.id}/finish`, org);
    expect(done.json().status).toBe('finished');

    // Encerrado: continua fora do meta e do perfil público dos jogadores.
    expect(listFinished(db).map((x) => x.id)).toEqual([]);
    const meta = buildMeta(db, { now: Date.now(), present: (cards) => cards });
    expect(meta).toMatchObject({ totals: { events: 0, players: 0, matches: 0 }, latest: null, recent: [], upcoming: [], players: [] });
    const playerId = (db.prepare('SELECT id FROM players WHERE owner_hash = ?').get(`user:${a.id}`) as { id: string }).id;
    const profile = async () => (await req(app, 'GET', `/api/profiles/${playerId}`, outsider)).json();
    expect(await profile()).toMatchObject({ record: { games: 0, wins: 0 }, matches: [] });
    // (É o torneio ser privado que esconde a partida: num público encerrado ela apareceria no perfil.)
    db.prepare('UPDATE tournaments SET private = 0 WHERE id = ?').run(t.id);
    expect((await profile()).record).toEqual({ games: 1, wins: 1 });
    db.prepare('UPDATE tournaments SET private = 1 WHERE id = ?').run(t.id);
    // Depois do fim o torneio segue fechado para quem não tem o convite.
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, outsider)).statusCode).toBe(404);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json().status).toBe('finished');
  });

  it('plano de apoio não cria torneio privado; editar para privado mantém os inscritos; ligas só aceitam públicos', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    const cap = login(db, { tier: 'capitao' });
    const player = login(db);

    // A cota de torneios dos apoiadores acabou: nem o privado o Capitão cria.
    expect((await req(app, 'POST', '/api/tournaments', cap, body())).statusCode).toBe(403);
    expect((await req(app, 'GET', '/api/tournaments', cap)).json().organize).toBeNull();

    // Público com inscritos que vira privado: quem já estava inscrito continua vendo e entra na lista de convidados.
    const open = (await req(app, 'POST', '/api/tournaments', admin, body({ name: 'Copa', private: false }))).json();
    expect((await register(app, open.id, player, 'st01-luffy')).statusCode).toBe(200);
    const closed = (await req(app, 'PUT', `/api/tournaments/${open.id}`, admin, body({ name: 'Copa' }))).json();
    expect(closed.private).toBe(true);
    expect(closed.invite.guests.map((g: { userId: string }) => g.userId)).toEqual([player.id]);
    expect((await req(app, 'GET', `/api/tournaments/${open.id}`, player)).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${open.id}`)).statusCode).toBe(404);
    // De volta a público: o código fica guardado para a próxima vez.
    const reopened = (await req(app, 'PUT', `/api/tournaments/${open.id}`, admin, body({ name: 'Copa', private: false }))).json();
    expect(reopened).toMatchObject({ private: false, invite: null });
    expect((await req(app, 'GET', `/api/tournaments/${open.id}`)).statusCode).toBe(200);

    // Ligas (públicas): o privado não entra, e o torneio de liga não fica privado.
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const league = (await req(app, 'POST', '/api/admin/leagues', admin, { name: 'Liga Grand Line', startsOn: day(-10), endsOn: day(20), published: false })).json();
    const secret = (await req(app, 'POST', '/api/tournaments', admin, body({ name: 'Secreto' }))).json();
    const candidates = (await req(app, 'GET', `/api/admin/leagues/${league.id}/tournaments`, admin)).json().tournaments.map((x: { id: string }) => x.id);
    expect(candidates).toContain(open.id);
    expect(candidates).not.toContain(secret.id);
    const refused = await req(app, 'POST', `/api/admin/leagues/${league.id}/tournaments`, admin, { tournamentId: secret.id });
    expect(refused.statusCode).toBe(400);
    expect(refused.json().errorCode).toBe('leaguePrivateTournament');
    expect((await req(app, 'POST', `/api/admin/leagues/${league.id}/tournaments`, admin, { tournamentId: open.id })).statusCode).toBe(201);
    const locked = await req(app, 'PUT', `/api/tournaments/${open.id}`, admin, body({ name: 'Copa' }));
    expect(locked.statusCode).toBe(409);
    expect(locked.json().errorCode).toBe('tourPrivateInLeague');
  });

  it('chave montada pelo organizador: na eliminação simples privada, ele dita quem enfrenta quem na primeira rodada, a ordem das mesas e os byes', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    const [a, b, c, d, outsider] = [login(db), login(db), login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, body({ structure: 'single' }))).json();
    const url = `/api/tournaments/${t.id}`;
    const save = (who: Who, slots: unknown) => req(app, 'PUT', `${url}/bracket`, who, { slots });
    const view = async (who: Who) => (await req(app, 'GET', url, who)).json();
    for (const who of [a, b, c, d]) expect((await accept(app, t.id, who, t.invite.code)).statusCode).toBe(200);
    for (const [who, deck] of [[a, 'st01-luffy'], [b, 'st02-kid'], [c, 'st03-crocodile']] as const) expect((await register(app, t.id, who, deck)).statusCode).toBe(200);

    // Sem chave montada, o início sorteia; o organizador recebe só o ponto de partida do editor, e os jogadores, nada.
    let mine = await view(org);
    expect(mine).toMatchObject({ manualBracket: false, bracket: { manual: false, changed: false } });
    expect(mine.bracket.slots).toHaveLength(4);
    expect([...mine.bracket.slots].filter(Boolean).sort()).toEqual([a.id, b.id, c.id].sort());
    expect(await view(a)).toMatchObject({ manualBracket: false, bracket: null });

    // Só quem gerencia monta; a chave tem de ter todos os inscritos, uma vez cada, sem mesa vazia e do tamanho certo.
    expect((await save(a, [a.id, null, b.id, c.id])).statusCode).toBe(403);
    expect((await save(org, 'x')).statusCode).toBe(400);
    for (const bad of [[a.id, b.id], [a.id, b.id, null, null], [a.id, a.id, b.id, c.id], [a.id, b.id, c.id, outsider.id], [a.id, null, b.id, null]]) {
      const res = await save(org, bad);
      expect([bad, res.statusCode]).toEqual([bad, 409]);
      expect(res.json().errorCode).toBe('bracketOutOfDate');
    }
    // A fica de bye na mesa 1; B enfrenta C na mesa 2.
    mine = (await save(org, [null, a.id, b.id, c.id])).json();
    expect(mine).toMatchObject({ manualBracket: true, bracket: { manual: true, changed: false, slots: [a.id, null, b.id, c.id] } });
    // Antes do início, os jogadores não sabem da chave (o organizador ainda pode mudar).
    expect(await view(a)).toMatchObject({ manualBracket: false, bracket: null });

    // Quem se inscreve depois entra sem sorteio (na vaga do bye, aqui) e o organizador é avisado de que a chave mudou.
    expect((await register(app, t.id, d, 'st04-kaido')).statusCode).toBe(200);
    mine = await view(org);
    expect(mine.bracket).toEqual({ manual: true, changed: true, sides: false, slots: [a.id, d.id, b.id, c.id] });
    // Ele remonta: A x C na mesa 1 e D x B na mesa 2 (os vencedores das duas fazem a final).
    mine = (await save(org, [a.id, c.id, d.id, b.id])).json();
    expect(mine.bracket).toEqual({ manual: true, changed: false, sides: false, slots: [a.id, c.id, d.id, b.id] });

    // O início usa a chave montada, sem sorteio; a ordem dos jogadores é a das mesas.
    const started = (await req(app, 'POST', `${url}/start`, org, { begin: true })).json();
    expect(started).toMatchObject({ status: 'running', manualBracket: true, bracket: null });
    expect(started.rounds[0].matches.map((m: { table: number; p1: { userId: string }; p2: { userId: string } | null }) => [m.table, m.p1.userId, m.p2?.userId ?? null])).toEqual([
      [1, a.id, c.id],
      [2, d.id, b.id],
    ]);
    // Cada jogador fica com o número de cabeça de chave da vaga dele (1 x 4 na mesa 1, 2 x 3 na mesa 2).
    expect(started.players.map((p: { userId: string; seed: number }) => [p.userId, p.seed])).toEqual([[a.id, 1], [d.id, 2], [b.id, 3], [c.id, 4]]);
    // Com o torneio em andamento todos veem que a chave foi montada, e ela não muda mais.
    expect(await view(a)).toMatchObject({ manualBracket: true, bracket: null });
    for (const res of [await save(org, [a.id, b.id, c.id, d.id]), await req(app, 'DELETE', `${url}/bracket`, org)]) {
      expect(res.statusCode).toBe(409);
      expect(res.json().errorCode).toBe('tourStarted');
    }
    // A final sai dos vencedores das duas mesas.
    for (const m of started.rounds[0].matches) await req(app, 'PUT', `${url}/matches/${m.id}/result`, org, { result: 'p1' });
    const final = (await req(app, 'POST', `${url}/next`, org, { begin: true })).json().rounds[1].matches;
    expect(final.map((m: { p1: { userId: string }; p2: { userId: string } }) => [m.p1.userId, m.p2.userId])).toEqual([[a.id, d.id]]);
  });

  it('chave montada em duas chaves: cada lado com a sua numeração; o cabeça de chave mais alto escolhe quem começa, e números iguais vão ao sorteio', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    const [a, b, c, d] = [login(db), login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, body({ structure: 'single', seedChoice: true, thirdPlace: true }))).json();
    expect(t).toMatchObject({ seedChoice: true, thirdPlace: true, bracketSides: false });
    const url = `/api/tournaments/${t.id}`;
    for (const [who, deck] of [[a, 'st01-luffy'], [b, 'st02-kid'], [c, 'st03-crocodile'], [d, 'st04-kaido']] as const) {
      await accept(app, t.id, who, t.invite.code);
      expect((await register(app, t.id, who, deck)).statusCode).toBe(200);
    }
    // Salvar sem dizer não muda a opção; "duas chaves" fica gravado com a chave e some com ela.
    const save = (payload: object) => req(app, 'PUT', `${url}/bracket`, org, payload);
    const slots = [a.id, b.id, c.id, d.id];
    expect((await save({ slots })).json().bracket).toMatchObject({ manual: true, sides: false });
    expect((await save({ slots, sides: true })).json().bracket).toMatchObject({ manual: true, sides: true });
    expect((await save({ slots })).json().bracket).toMatchObject({ manual: true, sides: true });
    expect((await req(app, 'DELETE', `${url}/bracket`, org)).json().bracket).toMatchObject({ manual: false, sides: false });
    expect((await save({ slots })).json().bracket).toMatchObject({ manual: true, sides: false });
    await save({ slots, sides: true });

    // Mesa 1: A (1º da chave 1) x B (2º); mesa 2: C (1º da chave 2) x D (2º).
    let view = (await req(app, 'POST', `${url}/start`, org, { begin: true })).json();
    expect(view).toMatchObject({ bracketSides: true, elimSeeds: { [a.id]: 1, [b.id]: 2, [c.id]: 1, [d.id]: 2 } });
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    const enter = async (m: { id: number }, p1: Who, p2: Who) => {
      const [x, y] = [(await req(app, 'POST', `${url}/matches/${m.id}/play`, p1)).json(), (await req(app, 'POST', `${url}/matches/${m.id}/play`, p2)).json()];
      const room = lobby.get(x.roomId)!;
      return { room, tokens: [x.token, y.token], seats: [room.seatOf(x.token)!, room.seatOf(y.token)!] };
    };
    // Na mesa 2 quem escolhe é C, mesmo entrando na sala depois de D.
    const semi = await enter(view.rounds[0].matches[1], d, c);
    expect(semi.room.data.firstChooser).toBe(semi.seats[1]);
    expect(semi.room.state).toMatchObject({ noRoll: true, pending: { kind: 'chooseFirst', player: semi.seats[1] } });

    // D desiste do jogo: C vai à final.
    await app.inject({ method: 'POST', url: `/api/online/rooms/${semi.room.id}/action`, payload: { t: semi.tokens[0], seq: semi.room.state!.actionCount, action: { type: 'concede', player: semi.seats[0] } } });

    // Final entre os dois 1º (A e C): números iguais, vale o sorteio. No 3º lugar, B x D, também.
    await req(app, 'PUT', `${url}/matches/${view.rounds[0].matches[0].id}/result`, org, { result: 'p1' });
    view = (await req(app, 'POST', `${url}/next`, org, { begin: true })).json();
    expect(view.rounds[1].matches.map((m: { p1: { userId: string }; p2: { userId: string }; third?: boolean }) => [m.p1.userId, m.p2.userId, Boolean(m.third)])).toEqual([
      [a.id, c.id, false],
      [b.id, d.id, true],
    ]);
    const final = await enter(view.rounds[1].matches[0], a, c);
    expect(final.room.data.firstChooser).toBeUndefined();
    expect(final.room.state!.noRoll).toBeUndefined();
    expect(final.room.state!.pending?.kind).toBe('chooseFirst');
  });

  it('chave montada: byes ditados, volta ao sorteio, saída de inscrito e só no privado em eliminação simples', async () => {
    const { db, app } = setup();
    const org = login(db, { role: 'organizer' });
    const [a, b, c] = [login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, body({ structure: 'single' }))).json();
    const url = `/api/tournaments/${t.id}`;
    for (const [who, deck] of [[a, 'st01-luffy'], [b, 'st02-kid'], [c, 'st03-crocodile']] as const) {
      await accept(app, t.id, who, t.invite.code);
      expect((await register(app, t.id, who, deck)).statusCode).toBe(200);
    }
    const save = (slots: unknown, at = url) => req(app, 'PUT', `${at}/bracket`, org, { slots });

    // Voltar ao sorteio apaga a chave montada.
    expect((await save([b.id, c.id, a.id, null])).json().bracket).toMatchObject({ manual: true, slots: [b.id, c.id, a.id, null] });
    expect((await req(app, 'DELETE', `${url}/bracket`, org)).json()).toMatchObject({ manualBracket: false, bracket: { manual: false } });

    // Um inscrito sai depois da chave salva: a vaga dele vira bye (aqui, com 2 jogadores, a chave encolhe e os dois se enfrentam).
    await save([b.id, c.id, a.id, null]);
    expect((await req(app, 'DELETE', `${url}/register`, c)).statusCode).toBe(200);
    expect((await req(app, 'GET', url, org)).json().bracket).toEqual({ manual: true, changed: true, sides: false, slots: [b.id, a.id] });
    expect((await register(app, t.id, c, 'st03-crocodile')).statusCode).toBe(200);

    // C fica de bye na mesa 1; o início respeita o bye e a mesa 2.
    await save([c.id, null, b.id, a.id]);
    const started = (await req(app, 'POST', `${url}/start`, org, {})).json();
    expect(started.rounds[0].matches.map((m: { p1: { userId: string }; p2: { userId: string } | null; result: string | null }) => [m.p1.userId, m.p2?.userId ?? null, m.result])).toEqual([
      [c.id, null, 'bye'],
      [b.id, a.id, null],
    ]);

    // Fora do torneio privado em eliminação simples, a chave é sempre sorteada.
    for (const extra of [{ structure: 'single', private: false }, { structure: 'swiss' }]) {
      const other = (await req(app, 'POST', '/api/tournaments', org, body({ name: 'Outro', ...extra }))).json();
      expect(other).toMatchObject({ manualBracket: false, bracket: null });
      const res = await save([a.id, b.id], `/api/tournaments/${other.id}`);
      expect(res.statusCode).toBe(409);
      expect(res.json().errorCode).toBe('bracketUnavailable');
    }
    // Editar para suíço (ou para público) desfaz a chave montada.
    const again = (await req(app, 'POST', '/api/tournaments', org, body({ name: 'De novo', structure: 'single' }))).json();
    for (const [who, deck] of [[a, 'st01-luffy'], [b, 'st02-kid']] as const) {
      await accept(app, again.id, who, again.invite.code);
      await register(app, again.id, who, deck);
    }
    expect((await save([b.id, a.id], `/api/tournaments/${again.id}`)).json().manualBracket).toBe(true);
    await req(app, 'PUT', `/api/tournaments/${again.id}`, org, body({ name: 'De novo', structure: 'swiss' }));
    const back = (await req(app, 'PUT', `/api/tournaments/${again.id}`, org, body({ name: 'De novo', structure: 'single' }))).json();
    expect(back).toMatchObject({ manualBracket: false, bracket: { manual: false } });
  });
});
