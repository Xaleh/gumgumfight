// Rotas das partidas online.
//
// Transporte: SSE (servidor → navegador) + POST (ações). Funciona atrás do Nginx /
// Nginx Proxy Manager sem configuração extra: o header X-Accel-Buffering desliga o
// buffer do proxy e um comentário a cada 20 s mantém a conexão abaixo do
// proxy_read_timeout. O EventSource reconecta sozinho.
//
// Espectadores usam outro canal (/watch), sem token: qualquer um assiste às partidas
// das filas (e às privadas, com o código). Ver as mãos exige perfil streamer ou admin, só
// vale nas partidas de torneio e nas salas privadas liberadas por quem criou, é recusado
// para quem está jogando a própria partida e mostra a mesa atrasada.
// Modo transmissão (/api/broadcast): ver online/broadcast.ts.

import { crewBadgeOf } from '../crews/store';
import { randomInt } from 'node:crypto';
import {
  type DeckGuess,
  type DeckProfile,
  isBotLevel,
  isBotPersonality,
  buildCardDef,
  type CardData,
  cardLegality,
  cleanArts,
  countsInStats,
  type DeckList,
  formatIssues,
  formatLabel,
  hasRanked,
  type PlayerId,
  playMode,
  type PlayMode,
  spoilerIssues,
  spoilerRule,
  type SpoilerRule,
  validateDeck,
} from '@gumgum/engine';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { SseMetrics } from '../monitor/sse';
import { accountOwnerKey, isTeam, seesHands, type User } from '../auth/store';
import { type DB, deleteLiveMatch, getCards, getDeck, listDecks, listLeaders, listLiveMatches, saveLiveMatch } from '../db';
import { ResponseCache } from '../cache';
import { fail } from '../errors';
import { currentSpoilerSet } from '../spoiler-set';
import type { ApiCard } from '../present';
import { type FormatId, isFormat, isPlayFormat, type PlayFormat, tierFor } from '../stats/catalog';
import { deriveMatch } from '../stats/derive';
import { ensurePlayer, matchBounties, recordMatch } from '../stats/store';
import { botDeck as sealedBotDeck, checkDeck as checkSealedDeck, getPool as getSealedPool, poolDeck, poolIdOf, recordResult as recordSealedResult } from '../sealed/store';
import { isApprentice } from '../tutorial/store';
import { actsAsJudge, getMatch, getTournament, listJudges, seesTournament } from '../tournaments/store';
import { pushText } from '../push/messages';
import { noNotifier, type Notifier } from '../push/routes';
import {
  type Broadcast,
  broadcastByKey,
  broadcastView,
  DEFAULT_SETTINGS,
  getBroadcast,
  handsDelayFor,
  newBroadcastKey,
  parseSettings,
  setBroadcastRoom,
  setBroadcastSettings,
} from './broadcast';
import { Lobby, type LobbyError, type LobbyLimits, type SeatRequest } from './lobby';
import {
  type ActResult,
  type Connection,
  MAX_SPECTATORS,
  MIN_HANDS_DELAY_MS,
  pinEngineTexts,
  type RematchDeck,
  type Room,
  type RoomData,
  type RoomEvent,
  type RoomResult,
  TIME_BANK_MS,
} from './room';

interface Deps {
  db: DB;
  /** Métricas dos canais SSE (monitoramento). */
  sse?: SseMetrics;
  viewerHash: (req: FastifyRequest) => string | null;
  user: (req: FastifyRequest) => User | null;
  present: (cards: ApiCard[]) => ApiCard[];
  /** Testes: relógio e gravação. */
  now?: () => number;
  heartbeatMs?: number;
  rateLimit?: number;
  /** Treino contra o bot do servidor (ONLINE_BOT_ROOMS). */
  botRooms?: boolean;
  /** Tetos de salas (servidor e por IP); ver `DEFAULT_LIMITS` em lobby.ts. */
  limits?: Partial<LobbyLimits>;
  botDelayMs?: number;
  /** Partida de torneio: tempo até a ausência por inatividade (TOURNAMENT_IDLE_SECONDS; ver `Room.inactiveMs`). */
  inactiveMs?: number | null;
  /** Fim de uma partida de torneio: lança o resultado no torneio. */
  onTournamentGame?: (game: { tournamentId: string; matchId: number; roomId: string; winner: string | null; statsMatchId: number | null }) => void;
  /** Chamado com o id de cada partida gravada (avisos "partida terminada" aos apps parceiros). */
  onMatch?: (matchId: number) => void;
  /** Notificações no celular (partida começou, sua vez). */
  notifier?: Notifier;
  /** Bot do Time: o perfil do deck do bot, pelo id do deck (`team/profiles.ts`). */
  botProfile?: (deckId: string | null, leader: string | null) => DeckProfile | undefined;
  /** O deck provável do Líder do oponente do bot (`stats/handguess.ts`). */
  botHandGuess?: (leader: string | null, ownerHash: string | null) => DeckGuess | null;
}

/**
 * Notificação de uma sala: a partida começou ou a vez passou para o jogador (a sala já
 * escolheu quem avisar: quem está longe do app). Tocar no aviso abre a partida (`?partida=`).
 */
export function roomNotice(notifier: Notifier, room: Room, event: RoomEvent) {
  if (event.type === 'idle') return;
  for (const i of event.seats) {
    const seat = room.data.seats[i];
    const opponent = room.data.seats[i === 0 ? 1 : 0]?.name ?? '?';
    if (!seat) continue;
    const [title, body] = event.type === 'start' ? (['matchStartTitle', 'matchStartBody'] as const) : (['turnTitle', 'turnBody'] as const);
    void notifier.notify(
      { ownerHash: seat.ownerHash, userIds: [seat.userId] },
      {
        category: 'matches',
        text: (locale) => ({ title: pushText(locale, title), body: pushText(locale, body, { opponent }) }),
        tag: `room-${room.id}`,
        url: `/?partida=${encodeURIComponent(room.id)}`,
        ttl: event.type === 'start' ? 300 : 120,
        urgency: 'high',
      },
    );
  }
}

/**
 * Partida de torneio com um jogador ausente por inatividade (`Room.idle`): ele é avisado de que pode levar a
 * derrota se demorar mais, e o Judge e o organizador são chamados para decidir (o aviso abre o lobby do torneio,
 * onde a mesa aparece no alto). Quem ficou na mesa vê o aviso na própria tela.
 */
export function idleNotice(db: DB, notifier: Notifier, room: Room, seat: PlayerId) {
  const tour = room.data.tournament;
  const t = tour ? getTournament(db, tour.id) : null;
  const m = t && getMatch(db, t.id, tour!.matchId);
  const idle = room.data.seats[seat];
  const other = room.data.seats[seat === 0 ? 1 : 0];
  if (!t || !m || !idle || !other || room.inactiveMs === null) return;
  const minutes = Math.round(room.inactiveMs / 60_000);
  const send = (userIds: string[], body: (locale: string) => string, url: string) =>
    void notifier.notify(
      { userIds },
      { category: 'tournaments', text: (locale) => ({ title: t.name, body: body(locale) }), tag: `tour-${t.id}`, url, ttl: 600, urgency: 'high' },
    );
  if (idle.userId) send([idle.userId], (locale) => pushText(locale, 'idlePlayerBody', { minutes, opponent: other.name }), `/?partida=${encodeURIComponent(room.id)}`);
  const judges = [...new Set([t.organizerId, ...listJudges(db, t.id).map((j) => j.userId)])];
  send(
    judges,
    (locale) => pushText(locale, 'judgeIdleBody', { table: m.table, a: room.data.seats[0]?.name ?? '?', b: room.data.seats[1]?.name ?? '?', away: idle.name, minutes }),
    `/?torneio=${encodeURIComponent(t.id)}&lobby=1`,
  );
}

const isError = (v: unknown): v is LobbyError => typeof v === 'object' && v !== null && 'error' in v;

/** Corpo da resposta de uma ação recusada pela sala (sem o status, que vai no código HTTP). */
const refused = (r: Extract<ActResult, { ok: false }>) => ({
  error: r.error,
  ...(r.errorCode ? { errorCode: r.errorCode } : {}),
  ...(r.errorParams ? { errorParams: r.errorParams } : {}),
});

/** O que mais, além do formato, o deck precisa cumprir. */
export interface DeckRules {
  /** Sem cartas com efeito manual (ranqueada). */
  noManual?: boolean;
  /**
   * Cartas de spoiler (ainda não lançadas) aceitas: `none` na ranqueada e nos torneios, salas
   * privadas e treinos sem spoilers; `next` (só a próxima coleção) com spoilers fora do Livre.
   * Padrão: todas (fila casual e Livre).
   */
  spoilers?: SpoilerRule;
  /** Com `next`, a coleção aceita (a gravada na sala ou no torneio); sem ela, a próxima de agora. */
  spoilerSet?: string | null;
  /** Data em que o deck precisa valer (banimentos com data); padrão: agora. */
  at?: Date;
}

/** Regras de quem senta numa sala: as de spoilers e, no Selado, a coleção dos boosters. */
type SeatRules = Pick<DeckRules, 'spoilers' | 'spoilerSet'> & { sealedSet?: string; sealedPod?: string };

/** Regras da ranqueada: só cartas lançadas e nenhum efeito manual. */
export const RANKED_RULES: DeckRules = { noManual: true, spoilers: 'none' };

/**
 * Deck pronto para jogar no formato (e nas regras extras de `rules`): usado pelas
 * salas online e pela inscrição nos torneios.
 */
export function playableDeck(db: DB, deckId: unknown, format: PlayFormat, rules: DeckRules = {}): DeckList | LobbyError {
  const deck = typeof deckId === 'string' && deckId ? getDeck(db, deckId) : null;
  if (!deck) return { code: 400, ...fail('chooseDeck', 'Escolha um deck.') };
  const cards = new Map(getCards(db, [deck.leader, ...deck.cards.map((c) => c.id)]).map((c) => [c.id, c as CardData]));
  const report = validateDeck(deck, cards);
  if (!report.valid) return { code: 400, ...fail('deckInvalid', 'Esse deck não é válido para jogar.') };
  const banned = formatIssues(deck, format, rules.at, cards);
  if (banned.length) {
    // `issue` em português; `issueCode` + `issueParams` para o cliente traduzir o motivo (chave `rules.…`).
    const { message: issue, code: issueCode, params: issueParams } = banned[0];
    return {
      code: 400,
      ...fail('deckNotAllowedInFormat', `Esse deck não é permitido no formato ${formatLabel(format)}. ${issue}`, {
        format: formatLabel(format),
        issue,
        issueCode,
        issueParams,
      }),
    };
  }
  const nextSet = rules.spoilers === 'next' ? (rules.spoilerSet ?? currentSpoilerSet(db)) : null;
  const spoilers = rules.spoilers ? spoilerIssues(deck, cards, rules.spoilers, nextSet) : [];
  if (spoilers.length) {
    const { message: issue, params } = spoilers[0];
    if (rules.spoilers === 'next') {
      return {
        code: 400,
        ...fail('deckHasOtherSetSpoilers', `Esse deck tem cartas de spoiler de outra coleção, não da próxima a ser lançada. ${issue}`, params),
      };
    }
    return { code: 400, ...fail('deckHasSpoilers', `Esse deck tem cartas que ainda não foram lançadas. ${issue}`, params) };
  }
  // Inclui cartas com script que ainda tenham alguma parte resolvida à mão.
  const manual = new Set([...report.unscripted, ...[...cards.values()].filter((c) => buildCardDef(c).manual).map((c) => c.id)]);
  if (rules.noManual && manual.size) {
    return {
      code: 400,
      ...fail(
        'rankedNoManualCards',
        `Na ranqueada o modo manual não é permitido: este deck tem ${manual.size} carta(s) com efeito ainda não automatizado (⚙).`,
        { n: manual.size },
      ),
    };
  }
  const arts = cleanArts(deck, cards);
  return { id: deck.id, name: deck.name, leader: deck.leader, cards: deck.cards, ...(arts ? { arts } : {}) };
}

/** Grava a partida terminada nas estatísticas (refeita pelo motor, como as do navegador). */
function finishMatch(db: DB, room: Room, onTournamentGame: Deps['onTournamentGame'], onMatch?: Deps['onMatch']): RoomResult {
  const replay = {
    seed: 0,
    seed128: room.data.seed128!,
    chooseFirst: room.data.chooseFirst,
    firstPlayer: room.data.firstPlayer,
    ...(room.legacySetup ? { legacySetup: true } : {}),
    decks: [room.data.seats[0].deck, room.data.seats[1].deck] as [typeof room.data.seats[0]['deck'], typeof room.data.seats[0]['deck']],
    actions: room.data.actions,
    // Para rever a partida depois (auditoria): a versão do motor e quem jogou.
    version: room.data.replayVersion ?? 8,
    names: room.data.seats.map((s) => s.name),
    // O bando de cada lado no fim da partida: o replay mostra a mini logo da época, mesmo que a pessoa troque de bando.
    crews: room.data.seats.map((s) => (!s.bot && s.userId ? crewBadgeOf(db, s.userId) : null)),
    deckIds: room.data.seats.map((s) => s.deckId),
    // Os textos para o motor do começo da partida: quem refaz o replay depois joga com as mesmas cartas.
    engineTexts: room.data.engineTexts ?? {},
  };
  const ids = [...new Set(replay.decks.flatMap((d) => [d.leader, ...d.cards.map((c) => c.id)]))];
  const cards = getCards(db, ids) as CardData[];
  // Com os textos para o motor do começo da partida (os mesmos com que a sala foi jogada).
  const facts = deriveMatch(replay, pinEngineTexts(cards, room.data.engineTexts));
  const seat = (p: PlayerId) => {
    const s = room.data.seats[p];
    return s.bot
      ? { controller: 'bot' as const, ownerHash: null, deckId: s.deckId }
      : { controller: 'human' as const, ownerHash: s.ownerHash, deckId: s.deckId };
  };
  // Treino contra o bot entra nas estatísticas como as partidas contra o bot do navegador.
  const mode = room.data.queue === 'bot' ? 'bot' : 'online';
  const queue = room.ranked ? 'ranked' : room.data.queue === 'tournament' ? 'tournament' : 'casual';
  const t = room.data.tournament;
  // Salas de torneio abertas antes do campo `spoilers`: vale a escolha do torneio.
  const spoilerMode = room.data.spoilers ?? (t ? Boolean(getTournament(db, t.id)?.spoilers) : false);
  // As partidas de um torneio privado ficam fora das estatísticas (como as do Livre e as com spoilers).
  const listed = !t?.private && countsInStats(room.data.format, { spoilerMode, spoilerCards: cards.some((c) => c.spoiler) });
  const matchId = recordMatch(db, { mode, format: room.data.format, queue, listed, replay, seats: [seat(0), seat(1)] }, facts);
  onMatch?.(matchId);
  // Selado: o placar de cada deck conta as partidas entre pessoas (salas privadas), não os treinos.
  const sealedWinner = room.state?.winner ?? null;
  if (room.data.format === 'sealed' && room.data.queue === 'private' && sealedWinner !== null) {
    for (const p of [0, 1] as const) {
      const poolId = room.data.seats[p].bot ? null : poolIdOf(room.data.seats[p].deckId);
      if (poolId) recordSealedResult(db, poolId, sealedWinner === p);
    }
  }
  if (t) {
    const winner = room.state?.winner ?? null;
    // Sala do Tempo: o assento do bot joga por um jogador virtual do torneio, que é quem ganha ou perde a série.
    const idOf = (p: PlayerId) => (room.data.seats[p].bot ? (t.virtualId ?? null) : room.data.seats[p].userId);
    onTournamentGame?.({
      tournamentId: t.id,
      matchId: t.matchId,
      roomId: room.id,
      winner: winner === null ? null : idOf(winner),
      statsMatchId: matchId,
    });
  }

  return { matchId, bounty: matchBounties(db, matchId) };
}

export function registerOnlineRoutes(app: FastifyInstance, deps: Deps) {
  const { db, viewerHash, user, present } = deps;
  const lobby = new Lobby({
    cards: (ids) => present(getCards(db, ids)),
    finish: (room) => finishMatch(db, room, deps.onTournamentGame, deps.onMatch),
    save: (data) => saveLiveMatch(db, data.id, data),
    remove: (id) => deleteLiveMatch(db, id),
    now: deps.now,
    rateLimit: deps.rateLimit,
    botDelayMs: deps.botDelayMs,
    inactiveMs: deps.inactiveMs,
    limits: deps.limits,
    log: (msg) => app.log.warn(msg),
    onRoomEvent: (room, event) => {
      if (event.type !== 'idle') return roomNotice(deps.notifier ?? noNotifier, room, event);
      app.log.info(`torneio ${room.data.tournament?.id}: partida ${room.data.tournament?.matchId}: ${room.data.seats[event.seats[0]]?.userId} ausente por inatividade`);
      idleNotice(db, deps.notifier ?? noNotifier, room, event.seats[0]);
    },
    botProfile: deps.botProfile,
    botHandGuess: deps.botHandGuess,
    crewOf: (userId) => crewBadgeOf(db, userId),
  });
  const botRooms = deps.botRooms ?? true;
  lobby.restore(
    listLiveMatches(db).flatMap((r) => {
      try {
        return [JSON.parse(r.data) as RoomData];
      } catch {
        deleteLiveMatch(db, r.id);
        return [];
      }
    }),
  );
  lobby.startSweeper();
  app.addHook('onClose', async () => lobby.dispose());

  /** Perfil e deck de quem pede uma partida, ou o motivo de não poder jogar. */
  const seatFor = (
    req: FastifyRequest,
    body: { deckId?: unknown } | undefined,
    ranked: boolean,
    format: PlayFormat,
    spoilers: SeatRules = {},
  ): SeatRequest | LobbyError => {
    const ownerHash = viewerHash(req);
    if (!ownerHash) return { code: 400, ...fail('noOwner', 'Navegador sem código de dono (header x-deck-owner).') };
    const account = user(req);
    if (ranked && !account) return { code: 401, ...fail('rankedLoginRequired', 'A ranqueada é só para quem entrou com a conta Google.') };
    // No Selado, `deckId` é a coleção aberta do jogador: o deck sai dela e é conferido contra ela.
    const deck = format === 'sealed' ? sealedDeckFor(body?.deckId, ownerHash, spoilers.sealedSet, spoilers.sealedPod) : deckFor(body?.deckId, format, ranked, spoilers);
    if (isError(deck)) return deck;
    const profile = ensurePlayer(db, ownerHash);
    return {
      ownerHash,
      userId: account?.id ?? null,
      name: profile.name,
      bounty: profile.bounty,
      tier: tierFor(profile.bounty).id,
      apprentice: isApprentice(db, ownerHash),
      deckId: deck.id!,
      deck,
    };
  };

  /**
   * Deck do Selado de quem senta: a coleção aberta é dele, é da coleção da sala (`set`) e o deck
   * fecha 40 só com cartas que saíram.
   */
  /** A coleção da sala para as mensagens: no Pack Rush, as coleções da chave ("OP01 + OP05"). */
  const setName = (set: string) => set.split('+').join(' + ');
  const sealedDeckFor = (poolRef: unknown, ownerHash: string, set?: string, pod?: string): DeckList | LobbyError => {
    const id = poolIdOf(poolRef);
    const pool = id ? getSealedPool(db, id) : null;
    if (!pool || pool.ownerHash !== ownerHash) {
      // Quem chega pelo convite com um deck construído: a sala é de Selado, e o deck sai dos boosters dessa coleção.
      return set
        ? { code: 400, ...fail('sealedRoomNeedsDeck', `Esta sala é de Selado ${setName(set)}. Abra o Selado, monte um deck dessa coleção e entre com o código por lá.`, { set: setName(set) }) }
        : { code: 400, ...fail('sealedPoolNotFound', 'Deck do Selado não encontrado.') };
    }
    // Deck de Draft só enfrenta deck do mesmo pod; deck de Selado não entra em sala de Draft, nem o contrário.
    // Vem antes da coleção: numa sala de Draft (ou de Draft Cubo), o que importa é o pod.
    if (set && (pool.podId ?? null) !== (pod ?? null)) {
      return pod
        ? { code: 400, ...fail('sealedRoomIsDraft', 'Esta sala é de um Draft: só entra quem draftou no mesmo pod.') }
        : { code: 400, ...fail('sealedRoomNotDraft', 'Esta sala é de Selado: um deck de Draft não entra.') };
    }
    if (set && pool.set !== set) return { code: 400, ...fail('sealedSetMismatch', `Esta sala é de Selado ${setName(set)}: use um deck aberto dessa coleção.`, { set: setName(set) }) };
    const deck = poolDeck(pool);
    if (!deck || !checkSealedDeck(db, pool, deck).valid) {
      return { code: 400, ...fail('sealedDeckIncomplete', 'Termine de montar o deck do Selado (40 cartas) antes de jogar.') };
    }
    return deck;
  };

  /** Deck pronto para jogar no formato (na ranqueada, também sem cartas manuais nem spoilers). */
  const deckFor = (deckId: unknown, format: PlayFormat, ranked: boolean, spoilers: Pick<DeckRules, 'spoilers' | 'spoilerSet'> = {}) =>
    playableDeck(db, deckId, format, ranked ? RANKED_RULES : spoilers);
  /** Formato oficial das filas. */
  const formatOf = (v: unknown): FormatId => (isFormat(v) ? v : 'standard');
  /**
   * Regras de cartas da sala privada ou do treino contra o bot (inclui o Livre). Sem `spoilers`
   * (apps de antes da escolha), aceita spoilers, como antes. Com spoilers fora do Livre, grava a
   * coleção aceita: a próxima a ser lançada agora.
   */
  const modeOf = (b: { format?: unknown; spoilers?: unknown; deckId?: unknown } | undefined): PlayMode => {
    // Selado: a coleção da sala é a do deck de quem cria (quem entra precisa de um deck da mesma).
    if (b?.format === 'sealed') {
      const id = poolIdOf(b.deckId);
      const pool = id ? getSealedPool(db, id) : null;
      return { ...playMode('sealed', true), ...(pool ? { sealedSet: pool.set } : {}), ...(pool?.podId ? { sealedPod: pool.podId } : {}) };
    }
    const mode = playMode(isPlayFormat(b?.format) ? b.format : 'standard', b?.spoilers !== false);
    const set = spoilerRule(mode) === 'next' ? currentSpoilerSet(db) : null;
    return set ? { ...mode, spoilerSet: set } : mode;
  };
  /** Regra de spoilers da sala para o deck de quem senta. */
  const seatRules = (mode: PlayMode): SeatRules => ({ spoilers: spoilerRule(mode), spoilerSet: mode.spoilerSet, ...(mode.sealedSet ? { sealedSet: mode.sealedSet } : {}), ...(mode.sealedPod ? { sealedPod: mode.sealedPod } : {}) });

  /** Sala + assento a partir do token (query `t` ou corpo). */
  const seatIn = (id: string, token: unknown): { room: Room; seat: PlayerId } | null => {
    const room = lobby.get(id);
    const seat = room?.seatOf(token) ?? null;
    return room && seat !== null ? { room, seat } : null;
  };

  app.get('/api/online/config', async () => ({ timeBankMs: TIME_BANK_MS, botRooms }));

  /**
   * Contadores do menu (conectados, partidas por modo, filas). Quem está com o menu
   * aberto consulta a cada ~10 s, e essa consulta é o sinal que o conta em "conectados".
   */
  app.get('/api/online/stats', async (req) => {
    const owner = viewerHash(req);
    if (owner) lobby.touch(owner);
    return lobby.stats();
  });

  app.get('/api/online/active', async (req) => {
    const owner = viewerHash(req);
    return owner ? lobby.activeFor(owner) : [];
  });

  type RoomBody = { deckId?: unknown; format?: unknown; spoilers?: unknown; code?: unknown; showHands?: unknown };
  app.post<{ Body: RoomBody }>('/api/online/rooms', async (req, reply) => {
    const mode = modeOf(req.body);
    const seat = seatFor(req, req.body, false, mode.format, seatRules(mode));
    if (isError(seat)) return reply.code(seat.code).send(seat);
    const limit = lobby.admit(req.ip);
    if (limit) return reply.code(limit.code).send(limit);
    const r = lobby.createPrivate(seat, mode, req.body?.showHands === true);
    if (isError(r)) return reply.code(r.code).send(r);
    lobby.tagIp(r.room.id, req.ip);
    return reply.code(201).send({ roomId: r.room.id, code: r.room.data.code, token: r.token });
  });

  app.post<{ Body: RoomBody }>('/api/online/rooms/join', async (req, reply) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    if (!/^[A-Za-z0-9]{6}$/.test(code.trim())) return reply.code(400).send(fail('invalidRoomCode', 'Código de sala inválido.'));
    const mode = lobby.privateMode(code);
    if (!mode) return reply.code(404).send(fail('roomNotFound', 'Sala não encontrada ou já começou.'));
    const seat = seatFor(req, req.body, false, mode.format, seatRules(mode));
    if (isError(seat)) return reply.code(seat.code).send(seat);
    const limit = lobby.admit(req.ip);
    if (limit) return reply.code(limit.code).send(limit);
    const r = lobby.joinPrivate(code, seat);
    if (isError(r)) return reply.code(r.code).send(r);
    lobby.tagIp(r.room.id, req.ip);
    return { roomId: r.room.id, token: r.token };
  });

  /** Líderes permitidos no formato, para escolher o oponente na fila casual. */
  const formatLeaders = (format: FormatId) => listLeaders(db).filter((c) => cardLegality(c.id, format, undefined, c) === 'legal');

  /**
   * Líderes que dá para escolher na fila casual do formato, com quantos jogadores
   * daquele Líder estão na fila agora (`queue`).
   */
  app.get<{ Querystring: { format?: string } }>('/api/online/leaders', async (req) => {
    const format = formatOf(req.query.format);
    const waiting = lobby.casualLeaders(format);
    return present(formatLeaders(format)).map((c) => ({
      id: c.id,
      name: c.name,
      imageUrl: c.imageUrl ?? null,
      colors: c.colors,
      queue: waiting[c.id] ?? 0,
    }));
  });

  /**
   * Entra na fila. Na casual, `leader` (opcional) é o Líder do oponente desejado:
   * no primeiro minuto só forma par com ele; depois, com qualquer um.
   */
  app.post<{ Body: RoomBody & { queue?: unknown; leader?: unknown } }>('/api/online/queue', async (req, reply) => {
    const queue = req.body?.queue === 'ranked' ? 'ranked' : 'casual';
    const format = formatOf(req.body?.format);
    const leader = queue === 'casual' && typeof req.body?.leader === 'string' && req.body.leader ? req.body.leader : null;
    const pick = leader ? getCards(db, [leader])[0] : null;
    if (queue === 'ranked' && !hasRanked(format)) {
      return reply.code(400).send(fail('rankedNotInFormat', `O ${formatLabel(format)} não tem fila ranqueada.`, { format: formatLabel(format) }));
    }
    if (leader && (pick?.category !== 'leader' || cardLegality(leader, format, undefined, pick) !== 'legal')) {
      return reply.code(400).send(fail('invalidLeaderPick', 'Esse Líder não pode ser escolhido neste formato.', { format: formatLabel(format) }));
    }
    const seat = seatFor(req, req.body, queue === 'ranked', format);
    if (isError(seat)) return reply.code(seat.code).send(seat);
    const limit = lobby.admit(req.ip);
    if (limit) return reply.code(limit.code).send(limit);
    const r = lobby.enqueue(seat, format, queue, req.ip, leader);
    if (isError(r)) return reply.code(r.code).send(r);
    return reply.code(201).send(r);
  });

  app.get<{ Params: { ticket: string } }>('/api/online/queue/:ticket', async (req, reply) => {
    const r = lobby.poll(req.params.ticket);
    return r ?? reply.code(404).send(fail('notInQueue', 'Você não está mais na fila.'));
  });

  app.delete<{ Params: { ticket: string } }>('/api/online/queue/:ticket', async (req, reply) => {
    lobby.cancel(req.params.ticket);
    return reply.code(204).send();
  });

  /**
   * Treino contra o bot transmitido: o servidor joga pelo bot e a partida aparece em
   * "Assistir". Só com login (sem conta, o treino roda no navegador).
   * `botDeckId` ausente ou "random": um deck pronto sorteado entre os permitidos no formato.
   * `first`: 0 = o jogador começa, 1 = o bot começa; ausente ou "random" = sorteio.
   * `level`: nível do bot (ausente = `hard`); `team` (o Bot do Time) só para quem é do Time.
   * `personality`: estilo do bot (`balanced`, `aggressive`, `control`, `cautious`; ausente = equilibrado). O Bot do Time ignora.
   */
  app.post<{ Body: RoomBody & { botDeckId?: unknown; first?: unknown; level?: unknown; personality?: unknown } }>('/api/online/bot', async (req, reply) => {
    if (!botRooms) return reply.code(404).send(fail('botRoomsOff', 'O treino online contra o bot está desligado neste servidor.'));
    const u = user(req);
    if (!u) return reply.code(401).send(fail('botRoomLoginRequired', 'Para transmitir o treino contra o bot, entre com a conta Google.'));
    const level = req.body?.level === undefined ? 'hard' : req.body.level;
    if (!isBotLevel(level) || level === 'easy') return reply.code(400).send(fail('invalidBotLevel', 'Nível do bot inválido.'));
    if (level === 'team' && !isTeam(u)) return reply.code(403).send(fail('teamOnly', 'O Bot do Time é só para quem faz parte do Time.'));
    const personality = req.body?.personality === undefined ? 'balanced' : req.body.personality;
    if (!isBotPersonality(personality)) return reply.code(400).send(fail('invalidBotPersonality', 'Estilo do bot inválido.'));
    const mode = modeOf(req.body);
    const { format } = mode;
    const seat = seatFor(req, req.body, false, format, seatRules(mode));
    if (isError(seat)) return reply.code(seat.code).send(seat);
    const limit = lobby.admit(req.ip, 'bot');
    if (limit) return reply.code(limit.code).send(limit);
    let botDeckId = req.body?.botDeckId;
    if (format === 'sealed') {
      // O bot abre os próprios boosters da mesma coleção e monta sozinho.
      const deck = mode.sealedSet ? sealedBotDeck(db, mode.sealedSet, mode.sealedPod ?? null) : null;
      if (!deck) return reply.code(400).send(fail('sealedSetUnavailable', 'Essa coleção não está disponível no Selado.', { set: mode.sealedSet ?? '' }));
      const bot: SeatRequest = { ownerHash: 'bot', userId: null, name: 'Bot', bounty: 0, tier: tierFor(0).id, deckId: deck.id!, deck };
      const first = req.body?.first;
      const r = lobby.createBotRoom(seat, bot, mode, first === 0 || first === 1 ? first : undefined, level, undefined, personality);
      if (isError(r)) return reply.code(r.code).send(r);
      lobby.tagIp(r.room.id, req.ip);
      return reply.code(201).send({ roomId: r.room.id, token: r.token });
    }
    if (typeof botDeckId !== 'string' || !botDeckId || botDeckId === 'random') {
      // Os decks prontos do All Blue só entram no sorteio do próprio formato.
      const builtin = listDecks(db).filter(
        (d) => d.kind === 'builtin' && (format === 'allblue' || d.group !== 'allblue') && !isError(deckFor(d.id, format, false, seatRules(mode))),
      );
      // O Bot do Time sorteia entre os decks do meta, quando há algum permitido nas regras.
      const meta = level === 'team' ? builtin.filter((d) => d.group === 'meta') : [];
      const pool = meta.length ? meta : builtin;
      if (!pool.length) return reply.code(400).send(fail('noBuiltinDeckInFormat', `Nenhum deck pronto é permitido no ${formatLabel(format)}.`, { format: formatLabel(format) }));
      botDeckId = pool[randomInt(pool.length)].id;
    }
    const botDeck = deckFor(botDeckId, format, false, seatRules(mode));
    if (isError(botDeck)) {
      // Mesmo motivo do deck do jogador, com o prefixo "Deck do bot" (chave própria: botChooseDeck, botDeckInvalid…).
      const errorCode = `bot${botDeck.errorCode[0].toUpperCase()}${botDeck.errorCode.slice(1)}`;
      return reply.code(botDeck.code).send(fail(errorCode, `Deck do bot: ${botDeck.error}`, botDeck.errorParams));
    }
    const bot: SeatRequest = { ownerHash: 'bot', userId: null, name: 'Bot', bounty: 0, tier: tierFor(0).id, deckId: botDeck.id!, deck: botDeck };
    const first = req.body?.first;
    const r = lobby.createBotRoom(seat, bot, mode, first === 0 || first === 1 ? first : undefined, level, undefined, personality);
    if (isError(r)) return reply.code(r.code).send(r);
    lobby.tagIp(r.room.id, req.ip);
    return reply.code(201).send({ roomId: r.room.id, token: r.token });
  });

  /** Abre o canal SSE de uma conexão (jogador ou espectador) com a sala. */
  const stream = (
    req: FastifyRequest,
    reply: FastifyReply,
    room: Room,
    init: Pick<Connection, 'seat' | 'hands' | 'as' | 'delay' | 'judge' | 'coach' | 'noSpectatorChat'>,
  ) => {
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    });
    res.write('retry: 2000\n\n');
    // Métricas: o lugar (sala + token) ou o espectador (sala + IP) conta como reconexão se voltar logo.
    const metric = deps.sse?.track('online', `${room.id}:${init.seat === null ? `w:${req.ip}` : (req.query as { t?: string }).t}`);
    const conn: Connection = {
      ...init,
      sentDefs: new Set(),
      sentLog: 0,
      send: (event, data) => conn.sendJson!(event, JSON.stringify(data)),
      sendJson: (event, json) => {
        if (!res.writableEnded) res.write(`event: ${event}\ndata: ${json}\n\n`);
      },
      end: () => {
        metric?.serverEnd();
        res.end();
      },
    };
    // Evento (e não comentário) para o navegador perceber um canal parado e reconectar.
    const heartbeat = setInterval(() => conn.send('ping', {}), deps.heartbeatMs ?? 20_000);
    room.attach(conn);
    const close = () => {
      clearInterval(heartbeat);
      room.detach(conn);
      metric?.close();
    };
    req.raw.on('close', close);
    res.on('error', close);
    res.on('close', () => metric?.close());
  };

  /** Canal da partida (SSE): estado, presença, emotes, chat e avisos. */
  app.get<{ Params: { id: string }; Querystring: { t?: string } }>('/api/online/rooms/:id/events', (req, reply) => {
    const found = seatIn(req.params.id, req.query.t);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    // Bot do Time: quem é do Time recebe a explicação de cada jogada do bot (painel do treinador).
    const coach = found.room.data.queue === 'bot' && found.room.data.botLevel === 'team' && isTeam(user(req));
    stream(req, reply, found.room, { seat: found.seat, ...(coach ? { coach: true } : {}) });
  });

  // ---------------------------------------------------------------- espectadores

  /** Sala que pode ser assistida (as de treino contra o bot somem quando o treino está desligado). */
  const watchable = (id: string): Room | null => {
    const room = lobby.get(id);
    if (!room || (room.data.queue === 'bot' && !botRooms)) return null;
    return room;
  };
  /** A conta pode assistir à sala? As mesas de um torneio privado, só quem vê o torneio (ver `seesTournament`). */
  const mayWatch = (room: Room, account: User | null): boolean => {
    const tour = room.data.tournament;
    if (!tour?.private) return true;
    const t = getTournament(db, tour.id);
    return Boolean(t && seesTournament(db, t, account));
  };

  /**
   * Cache com ETag da lista "Assistir" (a tela consulta a cada 5 s e a página inicial a cada 15 s): a lista é
   * montada no máximo uma vez por TTL, e só quando uma sala entra, sai, começa, termina ou muda de
   * espectadores (`lobby.version`); o navegador recebe 304 sem corpo quando nada mudou.
   */
  const liveCache = new ResponseCache(lobby.version, undefined, deps.now);
  const LIVE_TTL_MS = 2000;

  /**
   * Partidas em andamento para assistir. `hands`: quem pede pode ligar "Ver mãos".
   * `mine`: quem pede joga a partida (nela, as mãos nunca aparecem).
   */
  app.get('/api/online/live', async (req, reply) => {
    const account = user(req);
    const hands = seesHands(account?.role);
    // Quem joga uma das partidas listadas (quase ninguém) tem a própria entrada no cache; o resto compartilha uma.
    const mine = lobby.playing(viewerHash(req), account?.id ?? null, { bots: botRooms });
    return liveCache.send(req, reply, `live:${hands ? 1 : 0}:${mine.join(',')}`, LIVE_TTL_MS, () => ({
      rooms: lobby.live({ bots: botRooms }).map((r) => ({ ...r, mine: mine.includes(r.id) })),
      hands,
    }));
  });

  /** Sala privada pelo código, para assistir. */
  app.get<{ Params: { code: string } }>('/api/online/watch/:code', async (req, reply) => {
    const room = /^[A-Za-z0-9]{6}$/.test(req.params.code) ? lobby.byCode(req.params.code) : null;
    if (!room) return reply.code(404).send(fail('noMatchWithCode', 'Nenhuma partida em andamento com esse código.'));
    return { ...lobby.summary(room), mine: room.isPlayer(viewerHash(req), user(req)?.id ?? null) };
  });

  /** Resumo de uma sala (o espectador confere se ela ainda existe antes de reconectar). */
  app.get<{ Params: { id: string } }>('/api/online/rooms/:id', async (req, reply) => {
    const room = watchable(req.params.id);
    return room && mayWatch(room, user(req)) ? lobby.summary(room) : reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
  });

  /**
   * Decks dos dois jogadores (lista completa e as cartas), para o painel de decklist de quem transmite.
   * A mesma regra de "Ver mãos": só Streamer/Admin, só nas salas que liberam as mãos (torneio e privada
   * liberada) e nunca na própria partida.
   */
  app.get<{ Params: { id: string } }>('/api/online/rooms/:id/decks', async (req, reply) => {
    const room = watchable(req.params.id);
    const account = user(req);
    if (!room || room.status === 'waiting' || !mayWatch(room, account)) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    if (!seesHands(account?.role)) return reply.code(403).send(fail('handsForbidden', 'Ver as mãos é só para streamers, organizadores e administradores.'));
    if (!room.handsAllowed) {
      return reply.code(403).send(fail('handsTournamentOnly', 'As mãos dos jogadores só aparecem nas partidas de torneio e nas salas privadas que liberaram as mãos.'));
    }
    if (room.isPlayer(accountOwnerKey(account!.id), account!.id)) {
      return reply.code(403).send(fail('handsOwnMatch', 'Você está jogando esta partida: não dá para assisti-la vendo as mãos.'));
    }
    const players = room.data.seats.map((s) => ({
      name: s.name,
      bot: Boolean(s.bot),
      deck: { name: s.deck.name, leader: s.deck.leader, cards: s.deck.cards, ...(s.deck.arts ? { arts: s.deck.arts } : {}) },
    }));
    const ids = [...new Set(players.flatMap((p) => [p.deck.leader, ...p.deck.cards.map((c) => c.id)]))];
    return { players, cards: present(getCards(db, ids)) };
  });

  /** Deck de quem joga (painel de decklist da mesa no desktop): só o do próprio assento, pelo token. */
  app.get<{ Params: { id: string }; Querystring: { t?: string } }>('/api/online/rooms/:id/my-deck', async (req, reply) => {
    const found = seatIn(req.params.id, req.query.t);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    const s = found.room.data.seats[found.seat];
    const deck = { name: s.deck.name, leader: s.deck.leader, cards: s.deck.cards, ...(s.deck.arts ? { arts: s.deck.arts } : {}) };
    const ids = [...new Set([deck.leader, ...deck.cards.map((c) => c.id)])];
    return { deckId: s.deckId, players: [{ name: s.name, bot: Boolean(s.bot), deck }], cards: present(getCards(db, ids)) };
  });

  /**
   * Canal do espectador (SSE). `hands=1`: vê as mãos dos dois jogadores (streamer ou admin, só em
   * partida de torneio ou sala privada liberada), na mesa atrasada (o atraso escolhido nas opções da transmissão, nunca abaixo do mínimo). `k`:
   * tela de transmissão; a chave faz as vezes do login e as opções do streamer decidem o que
   * a conexão vê (`broadcastView`). `judge=1`: o Judge do torneio (ou o organizador) entra em
   * qualquer sala do torneio, mesmo em espera, e vê as duas mãos ao vivo, sem atraso.
   */
  app.get<{ Params: { id: string }; Querystring: { hands?: string; k?: string; judge?: string } }>('/api/online/rooms/:id/watch', (req, reply) => {
    const room = watchable(req.params.id);
    const judge = req.query.judge === '1';
    if (!room || (room.status === 'waiting' && !judge)) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    let view: Pick<Connection, 'hands' | 'as' | 'delay' | 'judge'> = {};
    if (judge) {
      const account = user(req);
      if (!account) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
      const t = room.data.tournament ? getTournament(db, room.data.tournament.id) : null;
      if (!t || !actsAsJudge(db, t, account)) return reply.code(403).send(fail('judgeForbidden', 'Só o Judge ou o organizador deste torneio entra na sala como Judge.'));
      app.log.info(`torneio ${t.id}: ${account.id} entrou como Judge na sala ${room.id}`);
      view = { judge: true };
    } else if (req.query.k !== undefined) {
      const found = broadcastByKey(db, String(req.query.k));
      if (!found || !seesHands(found.user.role)) return reply.code(403).send(fail('broadcastNotFound', 'Link de transmissão inválido. Copie o link de novo no app.'));
      // Torneio privado: a tela de transmissão vale pela conta de quem transmite.
      if (!mayWatch(room, found.user)) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
      view = broadcastView(found.broadcast, room, found.user);
    } else if (!mayWatch(room, user(req))) {
      return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    } else if (req.query.hands === '1') {
      const account = user(req);
      if (!seesHands(account?.role)) return reply.code(403).send(fail('handsForbidden', 'Ver as mãos é só para streamers, organizadores e administradores.'));
      if (!room.handsAllowed) {
        return reply.code(403).send(fail('handsTournamentOnly', 'As mãos dos jogadores só aparecem nas partidas de torneio e nas salas privadas que liberaram as mãos.'));
      }
      if (room.isPlayer(accountOwnerKey(account!.id), account!.id)) {
        return reply.code(403).send(fail('handsOwnMatch', 'Você está jogando esta partida: não dá para assisti-la vendo as mãos.'));
      }
      view = { hands: true, delay: handsDelayFor(db, account!.id, room) };
    }
    if (room.spectators >= MAX_SPECTATORS) return reply.code(429).send(fail('tooManySpectators', 'Esta partida já tem espectadores demais.'));
    // O chat de quem assiste não vai para a tela de transmissão (que não o mostra) nem para quem joga esta partida.
    const noSpectatorChat = req.query.k !== undefined || room.isPlayer(viewerHash(req), user(req)?.id ?? null);
    stream(req, reply, room, { seat: null, ...view, ...(noSpectatorChat ? { noSpectatorChat } : {}) });
  });

  /**
   * Chat de quem assiste (a aba "Chat" do painel do espectador): uma conversa só entre os espectadores da
   * partida. Ler é de qualquer espectador (as mensagens chegam pelo canal `/watch`); escrever pede a conta,
   * que dá o nome à mensagem. Quem joga a partida não escreve nem lê: ver `Room.spectatorSay`.
   */
  app.post<{ Params: { id: string }; Body: { text?: unknown } }>('/api/online/rooms/:id/spectator-chat', async (req, reply) => {
    const room = watchable(req.params.id);
    const account = user(req);
    if (!room || room.status === 'waiting' || !mayWatch(room, account)) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    if (!account) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    const owner = accountOwnerKey(account.id);
    if (room.isPlayer(owner, account.id)) {
      return reply.code(403).send(fail('spectatorChatOwnMatch', 'Você está jogando esta partida: o chat de quem assiste é só dos espectadores.'));
    }
    // O nome é o do perfil público (o mesmo que aparece na mesa quando a conta joga).
    const r = room.spectatorSay({ userId: account.id, name: ensurePlayer(db, owner).name, crew: crewBadgeOf(db, account.id) }, req.body?.text);
    return r.ok ? reply.code(201).send(r.message) : reply.code(r.code).send(refused(r));
  });

  // ---------------------------------------------------------------- modo transmissão

  /** Conta que pode transmitir (a que vê as mãos: streamer, organizer, admin ou dev), ou responde 401/403. */
  const broadcaster = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const account = user(req);
    if (!account) {
      void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
      return null;
    }
    if (!seesHands(account.role)) {
      void reply.code(403).send(fail('broadcastForbidden', 'O modo transmissão é só para os perfis Streamer, Organizador e Admin.'));
      return null;
    }
    return account;
  };
  /** Transmissão da conta para o app (sem a versão, que é da tela de transmissão). */
  const mine = (b: Broadcast | null) => {
    const { rev: _, ...rest } = b ?? { key: null, roomId: null, rev: 0, ...DEFAULT_SETTINGS };
    return { ...rest, minHandsDelayS: MIN_HANDS_DELAY_MS / 1000 };
  };
  const noKey = (reply: FastifyReply) => reply.code(409).send(fail('broadcastNoKey', 'Crie o link da transmissão antes (Assistir partidas → Modo transmissão).'));

  /** Transmissão da conta: a chave do link do OBS (null antes de gerar), a partida escolhida e as opções. */
  app.get('/api/broadcast', async (req, reply) => {
    const account = broadcaster(req, reply);
    if (!account) return reply;
    return mine(getBroadcast(db, account.id));
  });

  /** Gera o link da transmissão (ou um novo: o antigo para de funcionar no OBS). */
  app.post('/api/broadcast/key', async (req, reply) => {
    const account = broadcaster(req, reply);
    if (!account) return reply;
    return mine(newBroadcastKey(db, account.id));
  });

  /** Escolhe a partida que vai para a transmissão (`roomId` null tira a partida da tela); vale a própria partida. */
  app.put<{ Body: { roomId?: unknown } }>('/api/broadcast/room', async (req, reply) => {
    const account = broadcaster(req, reply);
    if (!account) return reply;
    if (!getBroadcast(db, account.id)) return noKey(reply);
    const roomId = req.body?.roomId;
    if (roomId === null) return mine(setBroadcastRoom(db, account.id, null));
    const room = typeof roomId === 'string' ? watchable(roomId) : null;
    if (!room || room.status === 'waiting' || !mayWatch(room, account)) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    return mine(setBroadcastRoom(db, account.id, room.id));
  });

  /** Opções da transmissão (`{ delayS, handsPlayers, handsOwn, delayTournaments, chat }`; campos ausentes ficam). */
  app.put<{ Body: Record<string, unknown> }>('/api/broadcast/settings', async (req, reply) => {
    const account = broadcaster(req, reply);
    if (!account) return reply;
    const current = getBroadcast(db, account.id);
    if (!current) return noKey(reply);
    return mine(setBroadcastSettings(db, account.id, parseSettings(req.body, current)));
  });

  /**
   * O que a tela de transmissão (fonte do OBS) mostra agora: a partida escolhida no app, se o chat
   * aparece e a versão (`rev`, que muda a cada troca: a tela reconecta). Sem login: a chave é o
   * segredo. Some (404) se o link foi trocado ou a conta perdeu o perfil.
   */
  app.get<{ Params: { key: string } }>('/api/broadcast/:key', async (req, reply) => {
    const found = broadcastByKey(db, req.params.key);
    if (!found || !seesHands(found.user.role)) return reply.code(404).send(fail('broadcastNotFound', 'Link de transmissão inválido. Copie o link de novo no app.'));
    const { roomId, chat, rev } = found.broadcast;
    return { roomId, chat, rev };
  });

  type SeatBody = { t?: unknown; seq?: unknown; action?: unknown; emote?: unknown; text?: unknown; vx?: unknown; vy?: unknown; visible?: unknown };
  const withSeat = (req: FastifyRequest<{ Params: { id: string }; Body: SeatBody }>) => seatIn(req.params.id, req.body?.t);

  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/action', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    const r = found.room.act(found.seat, req.body?.seq, req.body?.action);
    return r.ok ? r : reply.code(r.code).send(refused(r));
  });

  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/dice', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    const r = found.room.throwDice(found.seat, req.body?.vx, req.body?.vy);
    return r.ok ? reply.code(204).send() : reply.code(r.code).send(refused(r));
  });

  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/emote', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    const r = found.room.emote(found.seat, req.body?.emote);
    return r.ok ? reply.code(204).send() : reply.code(r.code).send(refused(r));
  });

  /**
   * O app do jogador saiu da tela ou voltou (`visible`): com ele fora da tela, a vez que
   * chega vira notificação no celular (ver `Room.turnNotice`).
   */
  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/focus', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    found.room.setVisible(found.seat, req.body?.visible !== false);
    return reply.code(204).send();
  });

  /**
   * Sinal de vida do jogador (o navegador manda quando ele toca na tela, no máximo a cada poucos segundos): numa
   * partida de torneio, quem não dá sinal na própria vez fica ausente por inatividade (`Room.idle`).
   */
  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/activity', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    found.room.touch(found.seat);
    return reply.code(204).send();
  });

  /** Chat da partida (texto livre, censurado no servidor; só quem tem assento manda). */
  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/chat', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    const r = found.room.chat(found.seat, req.body?.text);
    return r.ok ? reply.code(204).send() : reply.code(r.code).send(refused(r));
  });

  /** Revanche; com `deckId`, troca o deck de quem pede (conferido nas regras da sala). */
  app.post<{ Params: { id: string }; Body: SeatBody & { deckId?: unknown } }>('/api/online/rooms/:id/rematch', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(404).send(fail('matchNotFound', 'Partida não encontrada.'));
    let deck: RematchDeck | undefined;
    if (req.body?.deckId !== undefined) {
      const { format, spoilers, spoilerSet, sealedSet, sealedPod } = found.room.data;
      const list =
        format === 'sealed'
          ? sealedDeckFor(req.body.deckId, found.room.data.seats[found.seat].ownerHash, sealedSet, sealedPod)
          : deckFor(req.body.deckId, format, false, seatRules({ ...playMode(format, spoilers !== false), ...(spoilerSet ? { spoilerSet } : {}) }));
      if (isError(list)) return reply.code(list.code).send(list);
      deck = { deckId: list.id!, deck: list };
    }
    const err = lobby.rematch(found.room, found.seat, deck);
    return err ? reply.code(err.code).send(err) : reply.code(204).send();
  });

  app.post<{ Params: { id: string }; Body: SeatBody }>('/api/online/rooms/:id/leave', async (req, reply) => {
    const found = withSeat(req);
    if (!found) return reply.code(204).send();
    const err = lobby.leave(found.room, found.seat);
    return err ? reply.code(err.code).send(err) : reply.code(204).send();
  });

  /**
   * Replay completo, para baixar depois do fim (antes disso revelaria as cartas
   * escondidas). Jogadores e espectadores: depois do fim, tudo já é público. Numa
   * partida de torneio, não: o replay (com as duas listas) fica na página do torneio,
   * para quem audita e, quando o torneio termina, para os dois jogadores.
   */
  app.get<{ Params: { id: string } }>('/api/online/rooms/:id/replay', async (req, reply) => {
    const room = lobby.get(req.params.id);
    if (room?.sealed) {
      return reply.code(403).send(fail('replayTournament', 'Numa partida de torneio o replay fica na página do torneio: para o organizador e os Judges, e para os jogadores quando o torneio termina.'));
    }
    const replay = room?.replay();
    return replay ?? reply.code(404).send(fail('replayAfterEnd', 'Replay disponível só depois do fim da partida.'));
  });

  return lobby;
}
