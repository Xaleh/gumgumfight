// Chat de quem assiste (apps/server/src/online/room.ts: `spectatorSay`, e a rota /api/online/rooms/:id/spectator-chat).

import type { CardDef, LogEntry, PlayerId } from '@gumgum/engine';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import type { Lobby } from '../src/online/lobby';
import { type Connection, HANDS_DELAY_MS, SPECTATOR_CHAT_HISTORY, SPECTATOR_CHAT_MAX_LENGTH, type SpectatorMessage } from '../src/online/room';
import { seed } from '../src/seed';

function setup(now?: () => number) {
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now });
  return { db, app };
}
type App = ReturnType<typeof buildApp>;
type Who = { id: string; headers: Record<string, string> };

let n = 0;
function login(db: DB, role: Role = 'player'): Who {
  const u = upsertGoogleUser(db, { sub: `watch-${++n}`, email: `watch${n}@example.com`, emailVerified: true, name: `W${n}`, picture: null });
  setUserRole(db, u.id, role);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-watch-${n}-0123456789abcdef` } };
}
const named = async (app: App, who: Who, name: string) => {
  expect((await app.inject({ method: 'PUT', url: '/api/players/me', headers: who.headers, payload: { name } })).statusCode).toBe(200);
  return who;
};

/** Sala privada em andamento entre duas contas. */
async function match(app: App, a: Who, b: Who) {
  const created = await app.inject({ method: 'POST', url: '/api/online/rooms', headers: a.headers, payload: { deckId: 'st01-luffy', format: 'egb' } });
  expect(created.statusCode).toBe(201);
  const { roomId, code } = created.json();
  expect((await app.inject({ method: 'POST', url: '/api/online/rooms/join', headers: b.headers, payload: { code, deckId: 'st02-kid' } })).statusCode).toBe(200);
  const room = (app as unknown as { onlineLobby: Lobby }).onlineLobby.get(roomId);
  if (!room) throw new Error('sala não encontrada');
  return { roomId, room };
}

/** Conexão de teste: guarda os eventos e monta a conversa como o navegador (o que chega duas vezes entra uma vez só). */
function client(seat: PlayerId | null, more: Partial<Connection> = {}) {
  const events: Array<{ event: string; data: any }> = [];
  const conn: Connection = { seat, sentDefs: new Set<string>(), sentLog: 0, send: (event, data) => void events.push({ event, data }), ...more };
  return {
    conn,
    events,
    get chat(): SpectatorMessage[] {
      const byId = new Map<number, SpectatorMessage>();
      for (const e of events) {
        if (e.event === 'spectatorChat') byId.set(e.data.id, e.data);
        if (e.event === 'spectatorChatLog') for (const m of e.data as SpectatorMessage[]) byId.set(m.id, m);
      }
      return [...byId.values()].sort((x, y) => x.id - y.id);
    },
    get view(): { actionCount: number; defs: Record<string, CardDef>; log: LogEntry[] } | null {
      return events.filter((e) => e.event === 'state').pop()?.data.view ?? null;
    },
  };
}

const say = (app: App, roomId: string, who: Who | null, text: unknown) =>
  app.inject({ method: 'POST', url: `/api/online/rooms/${roomId}/spectator-chat`, headers: who?.headers ?? {}, payload: { text } });

afterEach(() => {
  vi.useRealTimers();
});

describe('chat de quem assiste', () => {
  it('a conta que assiste escreve; só os espectadores recebem, com o nome do perfil e o texto censurado', async () => {
    const { db, app } = setup();
    const { roomId, room } = await match(app, login(db), login(db));
    const nami = await named(app, login(db), 'Nami');
    const players = [client(0), client(1)];
    const watcher = client(null);
    for (const c of [...players, watcher]) room.attach(c.conn);

    const sent = await say(app, roomId, nami, '  Que   porra de\ntopdeck! ');
    expect(sent.statusCode).toBe(201);
    const message = sent.json();
    expect(message).toMatchObject({ userId: nami.id, name: 'Nami', crew: null, text: 'Que ***** de topdeck!' });
    expect(watcher.chat).toEqual([message]);
    // Os jogadores não recebem a conversa de quem assiste.
    for (const p of players) expect(p.events.some((e) => e.event.startsWith('spectatorChat'))).toBe(false);

    // Quem chega no meio recebe a conversa até ali; quem joga a partida (em outra aba) e a tela de transmissão, não.
    const late = client(null);
    const own = client(null, { noSpectatorChat: true });
    room.attach(late.conn);
    room.attach(own.conn);
    expect(late.chat).toEqual([message]);
    expect(own.chat).toEqual([]);
    expect((await say(app, roomId, await named(app, login(db), 'Robin'), 'boa')).statusCode).toBe(201);
    expect(late.chat.map((m) => m.name)).toEqual(['Nami', 'Robin']);
    expect(own.chat).toEqual([]);
    // Os ids crescem na ordem das mensagens.
    expect(late.chat[1].id).toBeGreaterThan(late.chat[0].id);
  });

  it('escrever pede a conta, e quem joga a partida não escreve', async () => {
    const { db, app } = setup();
    const [luffy, kid] = [login(db), login(db)];
    const { roomId } = await match(app, luffy, kid);
    const anonymous = await say(app, roomId, null, 'oi');
    expect(anonymous.statusCode).toBe(401);
    expect(anonymous.json().errorCode).toBe('loginRequired');
    for (const player of [luffy, kid]) {
      const own = await say(app, roomId, player, 'tenho o Counter');
      expect(own.statusCode).toBe(403);
      expect(own.json().errorCode).toBe('spectatorChatOwnMatch');
    }
    expect((await say(app, 'nada', login(db), 'oi')).statusCode).toBe(404);
  });

  it('o texto e o ritmo seguem as regras do chat da partida, por conta', async () => {
    let t = 1_000_000;
    const { db, app } = setup(() => t);
    const { roomId, room } = await match(app, login(db), login(db));
    const [nami, robin] = [login(db), login(db)];
    const watcher = client(null);
    room.attach(watcher.conn);
    expect((await say(app, roomId, nami, 42)).statusCode).toBe(400);
    expect((await say(app, roomId, nami, ' \n ')).statusCode).toBe(400);
    const long = await say(app, roomId, nami, 'x'.repeat(SPECTATOR_CHAT_MAX_LENGTH + 1));
    expect(long.statusCode).toBe(400);
    expect(long.json()).toMatchObject({ errorCode: 'chatMessageTooLong', errorParams: { max: SPECTATOR_CHAT_MAX_LENGTH } });
    expect((await say(app, roomId, nami, 'x'.repeat(SPECTATOR_CHAT_MAX_LENGTH))).statusCode).toBe(201);
    // Duas seguidas rápido demais: a segunda espera; outra conta tem o próprio ritmo.
    const fast = await say(app, roomId, nami, 'de novo');
    expect(fast.statusCode).toBe(429);
    expect(fast.json().errorCode).toBe('chatTooFast');
    expect((await say(app, roomId, robin, 'gg')).statusCode).toBe(201);
    t += 2_000;
    expect((await say(app, roomId, nami, 'agora sim')).statusCode).toBe(201);
    expect(watcher.chat.map((m) => m.text)).toEqual(['x'.repeat(SPECTATOR_CHAT_MAX_LENGTH), 'gg', 'agora sim']);
  });

  it('a sala guarda só as últimas mensagens para quem chega', async () => {
    let t = 1_000_000;
    const { db, app } = setup(() => t);
    const { room } = await match(app, login(db), login(db));
    const total = SPECTATOR_CHAT_HISTORY + 5;
    for (let i = 0; i < total; i++) {
      t += 10_000;
      expect(room.spectatorSay({ userId: 'u-1', name: 'Nami', crew: null }, `m${i}`).ok).toBe(true);
    }
    const watcher = client(null);
    room.attach(watcher.conn);
    expect(watcher.chat).toHaveLength(SPECTATOR_CHAT_HISTORY);
    expect(watcher.chat[0].text).toBe('m5');
    expect(watcher.chat[SPECTATOR_CHAT_HISTORY - 1].text).toBe(`m${total - 1}`);
  });

  it('na mesa atrasada a conversa chega com o atraso da mesa', async () => {
    let t = 1_000_000;
    const step = (ms: number) => {
      t += ms;
      vi.advanceTimersByTime(ms);
    };
    const { db, app } = setup(() => t);
    const { room } = await match(app, login(db), login(db));
    // Só a partir daqui: as chamadas ao app acima precisam dos temporizadores de verdade.
    vi.useFakeTimers();
    // As mãos (e a mesa atrasada de quem as vê) só existem onde são permitidas.
    room.data.queue = 'tournament';
    const live = client(null);
    const streamer = client(null, { hands: true });
    for (const c of [live, streamer]) room.attach(c.conn);

    step(10_000);
    expect(room.spectatorSay({ userId: 'u-1', name: 'Nami', crew: null }, 'que jogada').ok).toBe(true);
    expect(live.chat).toHaveLength(1);
    expect(streamer.chat).toHaveLength(0);
    // Quem chega atrasado agora também não lê o que a mesa dele ainda não mostrou.
    const joined = client(null, { hands: true });
    room.attach(joined.conn);
    expect(joined.chat).toHaveLength(0);

    step(HANDS_DELAY_MS - 1_000);
    expect(streamer.chat).toHaveLength(0);
    step(2_000);
    for (const c of [streamer, joined]) expect(c.chat.map((m) => m.text)).toEqual(['que jogada']);
    // Depois do atraso, a mensagem já faz parte da conversa de quem chega para ver as mãos.
    const after = client(null, { hands: true });
    room.attach(after.conn);
    expect(after.chat.map((m) => m.text)).toEqual(['que jogada']);
  });

  it('pelo canal /watch: a conta que joga a partida não recebe a conversa; os outros espectadores, sim', async () => {
    const { db, app } = setup();
    const luffy = login(db);
    const { roomId, room } = await match(app, luffy, login(db));
    expect(room.spectatorSay({ userId: 'u-1', name: 'Nami', crew: null }, 'oi').ok).toBe(true);
    await app.listen({ port: 0, host: '127.0.0.1' });
    const { port } = app.server.address() as { port: number };
    /** Abre o canal e lê até o primeiro `presence` (que sai depois da conversa). */
    const open = async (headers: Record<string, string>) => {
      const ctrl = new AbortController();
      const res = await fetch(`http://127.0.0.1:${port}/api/online/rooms/${roomId}/watch`, { headers: { ...headers, connection: 'close' }, signal: ctrl.signal });
      expect(res.status).toBe(200);
      const reader = res.body!.getReader();
      let text = '';
      while (!/event: presence\ndata: .*\n\n/.test(text)) text += new TextDecoder().decode((await reader.read()).value);
      ctrl.abort();
      return text;
    };
    expect(await open({})).toContain('event: spectatorChatLog');
    expect(await open({ cookie: login(db).headers.cookie })).toContain('event: spectatorChatLog');
    expect(await open({ cookie: luffy.headers.cookie })).not.toContain('event: spectatorChatLog');
    await app.close();
  });
});
