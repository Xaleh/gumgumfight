import type { Action, CardDef, GameState, LogEntry, PlayerId } from '@gumgum/engine';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, type CoachEntry, errorMessage, type OnlineRoomInfo, type OnlineSeat, type SpectatorMessage, type SseReopen, type WatchTarget } from '../api';
import { t } from '../i18n';

/** Mensagem de erro de uma resposta do servidor: o `errorCode` traduzido, se o dicionário o conhece; senão o `error` que veio. */
function serverError(body: Record<string, unknown> | null | undefined): string | undefined {
  // errorMessage traduz `errors.<errorCode>` com os `errorParams` (e o `{issue}` do formato).
  return errorMessage(body as Parameters<typeof errorMessage>[0], '') || undefined;
}

/** Texto de um erro de chamada à API (com `errorCode` nos dados da resposta, quando houver). */
function errorText(e: unknown): string {
  if (e instanceof ApiError) return serverError(e.data) ?? e.message;
  return e instanceof Error ? e.message : String(e);
}

/** O que o servidor manda no evento "state" (online/room.ts: snapshot). */
interface Snapshot {
  room: OnlineRoomInfo;
  view: Omit<GameState, 'defs' | 'log'> | null;
  defs: Record<string, CardDef>;
  log: { from: number; entries: LogEntry[] };
  lastAction: Action | null;
}

export type Connection = 'connecting' | 'open' | 'lost' | 'gone';

/**
 * Por que a sala de torneio em espera fechou: a partida foi decidida sem jogo. `winner`: a conta que venceu
 * (null = derrota dos dois); `reason`: W.O. por ausência, resultado lançado pelo Judge ou pelo organizador,
 * ou o oponente saiu do torneio.
 */
export interface RoomEnded {
  winner: string | null;
  reason: 'noshow' | 'judge' | 'drop';
}

/** `awayMs` de cada assento (como veio do servidor) → o instante local em que ele saiu (null = conectado). */
function awayFrom(ms: Array<number | null | undefined>): [number | null, number | null] {
  const now = performance.now();
  return [0, 1].map((i) => (typeof ms[i] === 'number' ? now - (ms[i] as number) : null)) as [number | null, number | null];
}

export interface DiceThrow {
  seat: PlayerId;
  vx: number;
  vy: number;
}

export interface Emote {
  seat: PlayerId;
  emote: string;
  key: number;
}

/** Mensagem do chat da partida (já censurada pelo servidor). */
export interface ChatMessage {
  seat: PlayerId;
  text: string;
  key: number;
  /** Date.now() de quando chegou. */
  at: number;
}

const WATCH_MUTE = 'gumgum.watchChatOff';

function savedWatchMute(): boolean {
  try {
    return localStorage.getItem(WATCH_MUTE) === '1';
  } catch {
    return false;
  }
}

function saveWatchMute(on: boolean) {
  try {
    localStorage.setItem(WATCH_MUTE, on ? '1' : '0');
  } catch {
    /* vale só nesta partida */
  }
}

/** Intervalo mínimo entre dois sinais de vida do jogador (partida de torneio; ver `imHere`). */
const ACTIVITY_EVERY_MS = 20_000;

/** Quantas mensagens do chat ficam no histórico do painel. */
const CHAT_HISTORY = 50;

/** Quantas mensagens do chat de quem assiste ficam na conversa deste navegador. */
export const SPECTATOR_CHAT_KEEP = 100;

/**
 * Junta mensagens à conversa de quem assiste: cada uma entra uma vez só (ao reconectar a sala manda a conversa
 * de novo, e a própria mensagem chega pela resposta do envio e pelo canal), na ordem em que foram escritas.
 */
export function mergeSpectatorChat(list: SpectatorMessage[], more: SpectatorMessage[]): SpectatorMessage[] {
  const byId = new Map(list.map((m) => [m.id, m]));
  for (const m of more) if (!byId.has(m.id)) byId.set(m.id, m);
  if (byId.size === list.length) return list;
  return [...byId.values()].sort((a, b) => a.id - b.id).slice(-SPECTATOR_CHAT_KEEP);
}

/** Revanche: a sala nova (espectadores recebem só o id e seguem assistindo). */
export interface RematchTarget {
  roomId: string;
  token?: string;
}

/**
 * Partida online: o estado vem do servidor (só a visão deste jogador) pelo canal
 * SSE; as ações vão por POST, uma de cada vez, na ordem em que foram feitas.
 * Com um `WatchTarget` (sem token), a conexão é de espectador: só recebe a visão pública
 * (ou com as mãos, para streamer e admin) e não age.
 */
export function useOnlineGame(target: OnlineSeat | WatchTarget) {
  const seat = { roomId: target.roomId, token: 'token' in target ? target.token : '' };
  const watching = !('token' in target);
  const hands = 'hands' in target && target.hands;
  /** Judge do torneio: vê as duas mãos ao vivo e tem o painel de Judge. */
  const judge = 'judge' in target && Boolean(target.judge);
  const [state, setState] = useState<GameState | null>(null);
  const [room, setRoom] = useState<OnlineRoomInfo | null>(null);
  /** performance.now() de quando o relógio da sala chegou. */
  const [clockAt, setClockAt] = useState(0);
  /**
   * Desde quando cada jogador está sem conexão com a sala, no relógio deste navegador (performance.now());
   * null = conectado. O servidor manda há quanto tempo ele está fora (`awayMs`) no estado e no aviso de presença.
   */
  const [awaySince, setAwaySince] = useState<[number | null, number | null]>([null, null]);
  const [conn, setConn] = useState<Connection>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [emotes, setEmotes] = useState<Emote[]>([]);
  /** Histórico do chat desta conexão (o servidor não guarda nada). */
  const [chat, setChat] = useState<ChatMessage[]>([]);
  /** Última mensagem de texto de cada assento ainda em balão (some sozinha). */
  const [chatBubbles, setChatBubbles] = useState<ChatMessage[]>([]);
  /** Bot do Time: as explicações das jogadas do bot (painel do treinador), na ordem das jogadas. */
  const [coach, setCoach] = useState<CoachEntry[]>([]);
  /** Espectador: a conversa de quem assiste (a sala manda as últimas mensagens a quem chega e as novas quando saem). */
  const [spectatorChat, setSpectatorChat] = useState<SpectatorMessage[]>([]);
  /**
   * A última mensagem que já estava na conversa quando este navegador chegou (0 = ainda não veio, ou não havia):
   * o que veio antes não conta como mensagem nova.
   */
  const [spectatorChatFrom, setSpectatorChatFrom] = useState(0);
  const spectatorChatBegun = useRef(false);
  /**
   * Jogador: silenciar o oponente só nesta partida (a configuração geral fica em Configurações).
   * Espectador: silenciar o chat dos dois jogadores só para si (lembrado neste navegador).
   */
  const [muted, setMutedState] = useState(() => watching && savedWatchMute());
  const setMuted = useCallback(
    (on: boolean) => {
      setMutedState(on);
      if (watching) saveWatchMute(on);
    },
    [watching],
  );
  /** Lançamentos do dado do sorteio de cada assento (para ver o dado do oponente rolar). */
  const [diceThrows, setDiceThrows] = useState<[DiceThrow | null, DiceThrow | null]>([null, null]);
  const [rematch, setRematch] = useState<RematchTarget | null>(null);
  /** O servidor recusou mostrar as mãos (ex.: a conta joga esta partida): o espectador volta para a visão pública. */
  const [handsRefused, setHandsRefused] = useState(false);
  /** A sala em espera fechou porque a partida de torneio foi decidida sem jogo (W.O., resultado lançado). */
  const [ended, setEnded] = useState<RoomEnded | null>(null);
  /** Ações vistas desde que a conexão abriu (para o resumo do fim de jogo). */
  const [actions, setActions] = useState<Action[]>([]);
  const defs = useRef<Record<string, CardDef>>({});
  const log = useRef<LogEntry[]>([]);
  const seq = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let lastMessage = Date.now();
    setHandsRefused(false);
    const seen = () => {
      lastMessage = Date.now();
    };
    // `reopen`: o canal anterior caiu e este o repõe (o servidor conta como reconexão, e não como volta à mesa).
    const connect = (reopen?: SseReopen) => {
      if (stopped) return;
      es?.close();
      seen();
      es = new EventSource(watching ? api.online.watchUrl(seat.roomId, hands, judge, reopen) : api.online.eventsUrl(seat.roomId, seat.token, reopen));
      es.onopen = () => {
        seen();
        setConn('open');
        // A sala não guarda isto no banco: repete a cada conexão (servidor reiniciado, reconexão).
        if (!watching) void api.online.focus(seat.roomId, seat.token, document.visibilityState === 'visible');
      };
      es.addEventListener('ping', seen);
      es.addEventListener('state', (e) => {
        seen();
        const s = JSON.parse((e as MessageEvent).data) as Snapshot;
        // Conexão nova: o servidor manda tudo de novo (log a partir do 0).
        defs.current = { ...defs.current, ...s.defs };
        log.current = [...log.current.slice(0, s.log.from), ...s.log.entries];
        setRoom(s.room);
        setClockAt(performance.now());
        setAwaySince(awayFrom(s.room.players.map((p) => p.awayMs)));
        if (s.view) {
          if (s.lastAction && s.view.actionCount > seq.current) setActions((a) => [...a, s.lastAction!]);
          // A mesa voltou para trás (o servidor refez a partida): as ações vistas até aqui não valem mais.
          else if (s.view.actionCount < seq.current) setActions([]);
          seq.current = s.view.actionCount;
          finished.current = s.view.phase === 'gameover';
          setState({ ...(s.view as GameState), defs: defs.current, log: log.current });
        }
      });
      es.addEventListener('presence', (e) => {
        const { connected, away, spectators } = JSON.parse((e as MessageEvent).data) as { connected: boolean[]; away?: Array<number | null>; spectators?: number };
        // Servidor antigo (sem `away`): quem está fora conta a partir de agora.
        setAwaySince((cur) => (away ? awayFrom(away) : (connected.slice(0, 2).map((on, i) => (on ? null : (cur[i] ?? performance.now()))) as [number | null, number | null])));
        setRoom((r) =>
          r
            ? { ...r, spectators: spectators ?? r.spectators, players: r.players.map((p, i) => ({ ...p, connected: connected[i] ?? false })) }
            : r,
        );
      });
      es.addEventListener('emote', (e) => {
        const m = JSON.parse((e as MessageEvent).data) as { seat: PlayerId; emote: string };
        const key = Date.now() + Math.random();
        setEmotes((list) => [...list.slice(-3), { ...m, key }]);
        setTimeout(() => setEmotes((list) => list.filter((x) => x.key !== key)), 3500);
      });
      es.addEventListener('chat', (e) => {
        const m = JSON.parse((e as MessageEvent).data) as { seat: PlayerId; text: string };
        const key = Date.now() + Math.random();
        const msg: ChatMessage = { ...m, key, at: Date.now() };
        setChat((list) => [...list.slice(-(CHAT_HISTORY - 1)), msg]);
        setChatBubbles((list) => [...list.filter((x) => x.seat !== m.seat), msg]);
        setTimeout(() => setChatBubbles((list) => list.filter((x) => x.key !== key)), 5000);
      });
      // Chat de quem assiste: `spectatorChatLog` traz a conversa até ali, a cada conexão; `spectatorChat`, cada mensagem nova.
      es.addEventListener('spectatorChatLog', (e) => {
        const log = JSON.parse((e as MessageEvent).data) as SpectatorMessage[];
        if (!spectatorChatBegun.current && log.length) setSpectatorChatFrom(log[log.length - 1].id);
        spectatorChatBegun.current = true;
        setSpectatorChat((list) => mergeSpectatorChat(list, log));
      });
      es.addEventListener('spectatorChat', (e) => {
        spectatorChatBegun.current = true;
        const m = JSON.parse((e as MessageEvent).data) as SpectatorMessage;
        setSpectatorChat((list) => mergeSpectatorChat(list, [m]));
      });
      es.addEventListener('dice', (e) => {
        const t = JSON.parse((e as MessageEvent).data) as DiceThrow;
        if (t.seat === 0 || t.seat === 1) setDiceThrows((cur) => (cur[t.seat] ? cur : (cur.map((x, i) => (i === t.seat ? t : x)) as typeof cur)));
      });
      es.addEventListener('rematch', (e) => setRematch(JSON.parse((e as MessageEvent).data) as RematchTarget));
      // Bot do Time: a explicação de cada jogada do bot (só chega para quem é do Time).
      es.addEventListener('coach', (e) => {
        const entry = JSON.parse((e as MessageEvent).data) as CoachEntry;
        setCoach((list) => (list.some((x) => x.index === entry.index) ? list : [...list, entry]));
      });
      es.addEventListener('closed', (e) => {
        stopped = true;
        es?.close();
        try {
          const data = JSON.parse((e as MessageEvent).data || '{}') as { ended?: RoomEnded };
          if (data.ended) setEnded(data.ended);
        } catch {
          /* servidor antigo: sem o motivo */
        }
        setConn('gone');
      });
      es.onerror = () => {
        if (!es || es.readyState !== EventSource.CLOSED) {
          // O navegador tenta de novo sozinho.
          setConn('lost');
          return;
        }
        // Resposta com erro (servidor reiniciando ou sala apagada): confere se a sala ainda existe.
        setConn(finished.current ? 'gone' : 'lost');
        if (finished.current) return;
        retry = setTimeout(async () => {
          try {
            if (watching) {
              await api.online.room(seat.roomId);
              // A sala existe: o canal pode ter sido recusado (sem permissão para ver as mãos, lotado).
              const ctrl = new AbortController();
              const res = await fetch(api.online.watchUrl(seat.roomId, hands, judge), { signal: ctrl.signal });
              const refused = res.ok ? null : ((await res.json().catch(() => null)) as { error?: string; errorCode?: string } | null);
              ctrl.abort();
              if (refused && (res.status === 403 || res.status === 429)) {
                stopped = true;
                setError(serverError(refused) ?? t('ability.watchFailed'));
                // Sem permissão só para as mãos: a partida continua visível sem elas.
                if (hands && res.status === 403) setHandsRefused(true);
                else setConn('gone');
                return;
              }
              connect('retry');
              return;
            }
            const active = await api.online.active();
            if (active.some((r) => r.roomId === seat.roomId)) connect('retry');
            else setConn('gone');
          } catch (e) {
            // Espectador: a sala sumiu (404) ou o canal foi recusado (ex.: sem permissão para ver as mãos).
            if (watching && e instanceof ApiError && e.status === 404) setConn('gone');
            else connect('retry');
          }
        }, 3000);
      };
    };
    connect();
    // O servidor manda um "ping" a cada 20 s: canal mudo há muito tempo está morto (proxy segurou a conexão).
    const watchdog = setInterval(() => {
      if (stopped || finished.current || Date.now() - lastMessage < 50_000) return;
      setConn('lost');
      connect('watchdog');
    }, 10_000);
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(watchdog);
      es?.close();
    };
  }, [seat.roomId, seat.token, watching, hands, judge]);

  // App fora da tela (outro app, tela bloqueada): a sala passa a avisar a vez por notificação.
  useEffect(() => {
    if (watching) return;
    const report = () => void api.online.focus(seat.roomId, seat.token, document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', report);
    return () => document.removeEventListener('visibilitychange', report);
  }, [seat.roomId, seat.token, watching]);

  // Partida de torneio: tocar na tela (ou no teclado) é sinal de vida. Quem não dá sinal na própria vez por
  // `inactiveMs` fica ausente por inatividade; o aviso vai no máximo a cada ACTIVITY_EVERY_MS, e só de quem a
  // mesa espera (ou de quem já está ausente, na hora, para desfazer a ausência).
  const roomRef = useRef<OnlineRoomInfo | null>(null);
  roomRef.current = room;
  const lastPing = useRef(0);
  const imHere = useCallback(() => {
    lastPing.current = Date.now();
    void api.online.activity(seat.roomId, seat.token);
  }, [seat.roomId, seat.token]);
  useEffect(() => {
    if (watching) return;
    const onInput = () => {
      const r = roomRef.current;
      if (!r || r.status !== 'playing' || r.you === null || !r.tournament?.inactiveMs) return;
      const idle = r.idle?.seat === r.you;
      if (!idle && (r.clock.running !== r.you || Date.now() - lastPing.current < ACTIVITY_EVERY_MS)) return;
      imHere();
    };
    document.addEventListener('pointerdown', onInput, true);
    document.addEventListener('keydown', onInput, true);
    return () => {
      document.removeEventListener('pointerdown', onInput, true);
      document.removeEventListener('keydown', onInput, true);
    };
  }, [watching, imHere]);

  // Ações em fila: cada POST leva a versão da mesa em que a ação foi feita.
  const queue = useRef<Action[]>([]);
  const busy = useRef(false);
  const pump = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    while (queue.current.length) {
      const action = queue.current.shift()!;
      try {
        const r = await api.online.act(seat.roomId, seat.token, seq.current, action);
        seq.current = Math.max(seq.current, r.actionCount);
        setError(null);
      } catch (e) {
        queue.current = [];
        setError(errorText(e));
      }
    }
    busy.current = false;
  }, [seat.roomId, seat.token]);

  const dispatch = useCallback(
    (action: Action) => {
      queue.current.push(action);
      void pump();
    },
    [pump],
  );

  const sendEmote = useCallback(
    (emote: string) => api.online.emote(seat.roomId, seat.token, emote).catch((e) => setError(errorText(e))),
    [seat.roomId, seat.token],
  );
  const sendChat = useCallback(
    (text: string) => api.online.chat(seat.roomId, seat.token, text).catch((e) => setError(errorText(e))),
    [seat.roomId, seat.token],
  );
  /** Espectador: manda uma mensagem no chat de quem assiste. Falha com o motivo já no idioma da interface. */
  const sendSpectatorChat = useCallback(
    async (text: string) => {
      try {
        const sent = await api.online.spectatorChat(seat.roomId, text);
        spectatorChatBegun.current = true;
        // Na mesa atrasada o canal só entrega a mensagem depois do atraso: quem escreveu já a vê.
        setSpectatorChat((list) => mergeSpectatorChat(list, [sent]));
      } catch (e) {
        throw new Error(errorText(e));
      }
    },
    [seat.roomId],
  );
  const sendDice = useCallback(
    (vx: number, vy: number) => {
      if (!watching) void api.online.dice(seat.roomId, seat.token, vx, vy).catch(() => undefined);
    },
    [seat.roomId, seat.token, watching],
  );
  const askRematch = useCallback(
    (deckId?: string) => api.online.rematch(seat.roomId, seat.token, deckId).catch((e) => setError(errorText(e))),
    [seat.roomId, seat.token],
  );
  const leave = useCallback(() => api.online.leave(seat.roomId, seat.token).catch(() => undefined), [seat.roomId, seat.token]);
  /** O deck de quem joga (painel de decklist da mesa); quem assiste não tem token. */
  const loadMyDeck = useCallback(() => api.online.myDeck(seat.roomId, seat.token), [seat.roomId, seat.token]);
  const downloadReplay = useCallback(async () => {
    try {
      const replay = await api.online.replay(seat.roomId);
      const blob = new Blob([JSON.stringify(replay)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `gumgumfight-online-${seat.roomId}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setError(errorText(e));
    }
  }, [seat.roomId, seat.token]);

  return {
    watching,
    hands,
    judge,
    state,
    room,
    clockAt,
    awaySince,
    conn,
    error,
    setError,
    dispatch,
    emotes,
    sendEmote,
    chat,
    chatBubbles,
    sendChat,
    muted,
    setMuted,
    diceThrows,
    sendDice,
    rematch,
    askRematch,
    leave,
    loadMyDeck,
    downloadReplay,
    actions,
    handsRefused,
    coach,
    ended,
    imHere,
    spectatorChat,
    spectatorChatFrom,
    sendSpectatorChat,
  };
}

export type OnlineGame = ReturnType<typeof useOnlineGame>;

/** Tempo restante de cada jogador agora (o relógio do jogador da vez continua correndo no navegador). */
export function remainingNow(room: OnlineRoomInfo, clockAt: number, now = performance.now()): [number, number] {
  const r = [...room.clock.remaining] as [number, number];
  if (room.clock.running !== null && room.status === 'playing' && !room.clock.paused) {
    // O servidor não cobra a animação da última jogada (`clock.hold`): o relógio fica parado até ela acabar.
    r[room.clock.running] = Math.max(0, r[room.clock.running] - Math.max(0, now - clockAt - (room.clock.hold ?? 0)));
  }
  return r;
}

export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
