// Liga por pontos (roadmap E5). Só admins criam e configuram a liga: o período, quantos torneios ela terá,
// quais torneios contam e quantos pontos vale cada atividade. A classificação (de jogadores e de bandos) é
// refeita no servidor a partir dos fatos gravados (points.ts); o navegador só a lê.
//
//   GET    /api/leagues                                   ligas publicadas (admins veem os rascunhos)
//   GET    /api/leagues/:id                               regras, torneios, classificações e "meus pontos"
//   POST   /api/admin/leagues                             cria { name, description, startsOn, endsOn, tournamentsPlanned, rules, published }
//   PUT    /api/admin/leagues/:id                         edita (os mesmos campos; o que falta fica como está)
//   DELETE /api/admin/leagues/:id                         apaga
//   GET    /api/admin/leagues/:id/tournaments             torneios que podem entrar na liga
//   POST   /api/admin/leagues/:id/tournaments             { tournamentId } passa a contar
//   DELETE /api/admin/leagues/:id/tournaments/:tid        deixa de contar
//   POST   /api/admin/leagues/:id/adjustments             { userId | playerId | crewId, points, reason } bônus ou desconto
//   DELETE /api/admin/leagues/:id/adjustments/:adjId      desfaz o ajuste

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { accountOwnerKey, createsTournaments, getUser, isAdmin, type User } from '../auth/store';
import { CREW_ID, crewBadgeOf, crewMembers, crewOf, crewsVersion, getCrew, sqlTime } from '../crews/store';
import type { DB } from '../db';
import { noNotifier, type Notifier } from '../push/routes';
import { fail } from '../errors';
import { hiddenProfiles, playerById } from '../profiles/store';
import { ensurePlayer } from '../stats/store';
import { getTournament, listTournaments } from '../tournaments/store';
import { ensureFinal, leagueTick } from './clock';
import { MIN_LEAD_MS, nextOccurrence, parseWeekly, savedClockMin } from './weekly';
import { getSponsor, publicSponsor } from '../support/sponsors';
import { isPlayerError } from '../errors';
import { computeLeague, FINAL_MIN_PLAYERS, type LeagueCrewRow, type LeaguePlayerRow, type LeagueTable, TOP4_MIN_PLAYERS } from './points';
import {
  ACTIVITIES,
  addAdjustment,
  addLeagueTournament,
  ADJUSTMENT_REASON_MAX,
  createLeague,
  DAY,
  dayOf,
  DEFAULT_RULES,
  deleteLeague,
  getLeague,
  type League,
  LEAGUE_DESCRIPTION_MAX,
  LEAGUE_ID,
  LEAGUE_MAX_DAYS,
  LEAGUE_MAX_TOURNAMENTS,
  LEAGUE_NAME_MAX,
  type LeagueInput,
  leaguesVersion,
  autoTournaments,
  leagueFinal,
  leagueShop,
  leagueStatus,
  leagueTournamentIds,
  listAdjustments,
  listLeagues,
  MAX_POINTS,
  parseRules,
  removeAdjustment,
  removeLeagueTournament,
  roundPoints,
  setLeagueShop,
  setWeekly,
  STREAK_DAYS,
  updateLeague,
} from './store';

/** A classificação fica pronta em memória por este tempo (ou até mudar uma liga ou um bando). */
export const TABLE_TTL_MS = 15_000;
/** Liga encerrada: quase nada muda mais (só um torneio marcado que ainda termine), então a tabela dura mais. */
export const FINISHED_TTL_MS = 10 * 60_000;
/** Linhas da classificação de jogadores e de bandos que a página recebe. */
const TOP_ROWS = 100;
/** Atividades no extrato "Meus pontos". */
const MY_EVENTS = 80;

interface Deps {
  db: DB;
  user: (req: FastifyRequest) => User | null;
  now?: () => number;
  /** Avisos da liga (começo, última semana, ultrapassagens, resultado). */
  notifier?: Notifier;
  /** Intervalo do relógio da liga (0 = não liga; os testes chamam `leagueTick` à mão). */
  tickMs?: number;
}

/** O relógio da liga passa a cada 10 min: os avisos não precisam de mais que isso, e cada volta refaz as classificações. */
export const LEAGUE_TICK_MS = 10 * 60_000;

export function registerLeagueRoutes(app: FastifyInstance, { db, user, now = () => Date.now(), notifier = noNotifier, tickMs = LEAGUE_TICK_MS }: Deps) {
  const tick = () => {
    try {
      return leagueTick(db, now(), notifier);
    } catch (err) {
      app.log.error(err, 'relógio da liga');
      return null;
    }
  };
  if (tickMs > 0) {
    const timer = setInterval(tick, tickMs);
    timer.unref?.();
    app.addHook('onClose', async () => clearInterval(timer));
  }
  // Exposto para os testes.
  app.decorate('leagueTick', tick);

  const tables = new Map<string, { key: string; at: number; table: LeagueTable }>();
  const tableOf = (league: League): LeagueTable => {
    const key = `${leaguesVersion()}:${crewsVersion()}`;
    const at = now();
    const hit = tables.get(league.id);
    const ttl = leagueStatus(league, dayOf(at)) === 'finished' ? FINISHED_TTL_MS : TABLE_TTL_MS;
    if (hit && hit.key === key && at - hit.at < ttl && at >= hit.at) return hit.table;
    const table = computeLeague(db, league);
    tables.set(league.id, { key, at, table });
    return table;
  };
  /**
   * As classificações que a página mostra: as congeladas no fim da liga (o pódio não muda mais) ou, antes disso, as de
   * agora. `final`: o resultado já está congelado.
   */
  const standingsOf = (league: League): { players: LeaguePlayerRow[]; crews: LeagueCrewRow[]; totals: { players: number; crews: number }; final: boolean } => {
    // Liga que acabou e o relógio ainda não congelou: congela agora (o aviso do resultado continua com o relógio).
    if (league.published) ensureFinal(db, league, now());
    const frozen = leagueFinal<LeaguePlayerRow, LeagueCrewRow>(db, league.id);
    if (frozen) return { players: frozen.players, crews: frozen.crews, totals: frozen.totals, final: true };
    const table = tableOf(league);
    return { players: table.players, crews: table.crews, totals: { players: table.players.length, crews: table.crews.length }, final: false };
  };

  const today = () => dayOf(now());

  /** O torneio da semana como a página mostra: o dia, a hora, o nome, o formato e quando sai o próximo. */
  const weeklyView = (league: League) => {
    const w = leagueShop(db, league.id).weekly;
    if (!w) return null;
    const open = autoTournaments(db, league.id).find((t) => t.status !== 'finished');
    const nextAt = w.enabled && !open ? nextOccurrence(w, league, now() + MIN_LEAD_MS) : null;
    return {
      enabled: w.enabled,
      weekday: w.weekday,
      time: w.time,
      name: w.name,
      format: typeof w.tournament.format === 'string' ? w.tournament.format : null,
      structure: typeof w.tournament.structure === 'string' ? w.tournament.structure : null,
      /** O torneio da semana aberto agora (inscrições ou em andamento). */
      open: open?.id ?? null,
      /** Quando sai o próximo, se nenhum estiver aberto (ISO; null = não cabe mais no período ou está desligado). */
      nextAt: nextAt === null ? null : new Date(nextAt).toISOString(),
    };
  };
  const notFound = fail('leagueNotFound', 'Liga não encontrada.');
  /** A liga como quem pede pode vê-la (o rascunho só existe para admins). */
  const visible = (id: string, me: User | null): League | null => {
    const league = LEAGUE_ID.test(id) ? getLeague(db, id) : null;
    return league && (league.published || isAdmin(me?.role)) ? league : null;
  };
  const admin = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const u = user(req);
    if (!u) {
      void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
      return null;
    }
    if (!isAdmin(u.role)) {
      void reply.code(403).send(fail('leagueAdminOnly', 'Só administradores criam e configuram a liga.'));
      return null;
    }
    return u;
  };
  /** A liga de uma rota de admin, ou a resposta de erro já enviada. */
  const managed = (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply): { league: League; me: User } | null => {
    const me = admin(req, reply);
    if (!me) return null;
    const league = LEAGUE_ID.test(req.params.id) ? getLeague(db, req.params.id) : null;
    if (!league) {
      void reply.code(404).send(notFound);
      return null;
    }
    return { league, me };
  };

  /**
   * A liga de uma rota que o Organizador responsável também usa (o torneio da semana e os torneios da liga): admin, ou a
   * conta Organizador que o admin pôs na liga (enquanto tiver o perfil). `admin` diz qual dos dois.
   */
  const organizing = (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply): { league: League; me: User; admin: boolean } | null => {
    const me = user(req);
    if (!me) {
      void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
      return null;
    }
    const league = LEAGUE_ID.test(req.params.id) ? getLeague(db, req.params.id) : null;
    if (!league) {
      void reply.code(404).send(notFound);
      return null;
    }
    if (isAdmin(me.role)) return { league, me, admin: true };
    if (leagueShop(db, league.id).organizerId === me.id && createsTournaments(me.role)) return { league, me, admin: false };
    void reply.code(403).send(fail('leagueOrganizerOnly', 'Só administradores e o Organizador da liga fazem isso.'));
    return null;
  };
  const canOrganize = (league: League, me: User | null) =>
    Boolean(me && (isAdmin(me.role) || (leagueShop(db, league.id).organizerId === me.id && createsTournaments(me.role))));

  const validDay = (v: unknown): v is string => typeof v === 'string' && DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

  const readInput = (body: Record<string, unknown> | undefined, base: League | null): LeagueInput | ReturnType<typeof fail> => {
    const b = body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : (base?.name ?? '');
    if (name.length < 3 || name.length > LEAGUE_NAME_MAX) return fail('leagueNameInvalid', `O nome da liga precisa de 3 a ${LEAGUE_NAME_MAX} letras.`, { max: LEAGUE_NAME_MAX });
    const description = typeof b.description === 'string' ? b.description.trim() : b.description === null ? '' : (base?.description ?? '');
    if (description.length > LEAGUE_DESCRIPTION_MAX) return fail('leagueDescriptionTooLong', `A descrição tem no máximo ${LEAGUE_DESCRIPTION_MAX} letras.`, { max: LEAGUE_DESCRIPTION_MAX });
    const startsOn = b.startsOn === undefined ? base?.startsOn : b.startsOn;
    const endsOn = b.endsOn === undefined ? base?.endsOn : b.endsOn;
    if (!validDay(startsOn) || !validDay(endsOn) || endsOn < startsOn) return fail('leagueDatesInvalid', 'Confira as datas: a liga precisa de um início e de um fim, e o fim não pode vir antes do início.');
    const days = (Date.parse(`${endsOn}T00:00:00Z`) - Date.parse(`${startsOn}T00:00:00Z`)) / 86_400_000 + 1;
    if (days > LEAGUE_MAX_DAYS) return fail('leagueTooLong', `A liga dura no máximo ${LEAGUE_MAX_DAYS} dias.`, { max: LEAGUE_MAX_DAYS });
    const planned = b.tournamentsPlanned === undefined ? (base?.tournamentsPlanned ?? null) : b.tournamentsPlanned;
    if (planned !== null && !(typeof planned === 'number' && Number.isInteger(planned) && planned >= 1 && planned <= LEAGUE_MAX_TOURNAMENTS)) {
      return fail('leagueTournamentsInvalid', `O número de torneios vai de 1 a ${LEAGUE_MAX_TOURNAMENTS} (ou fica em branco).`, { max: LEAGUE_MAX_TOURNAMENTS });
    }
    const rules = parseRules(b.rules, base?.rules ?? DEFAULT_RULES);
    if (!rules) return fail('leagueRulesInvalid', `Confira a pontuação: cada atividade vale de 0 a ${MAX_POINTS} pontos, com até duas casas decimais.`, { max: MAX_POINTS });
    return {
      name,
      description: description || null,
      startsOn,
      endsOn,
      tournamentsPlanned: planned as number | null,
      rules,
      published: typeof b.published === 'boolean' ? b.published : (base?.published ?? false),
    };
  };

  /** O cartão da liga (lista e cabeçalho da página). */
  const summary = (league: League, me: User | null) => {
    const table = tableOf(league);
    const ranks = standingsOf(league);
    const mine = me ? (ranks.players.find((p) => p.userId === me.id) ?? table.players.find((p) => p.userId === me.id)) : undefined;
    const done = table.tournaments.filter((t) => t.counted).length;
    return {
      id: league.id,
      name: league.name,
      description: league.description,
      startsOn: league.startsOn,
      endsOn: league.endsOn,
      status: leagueStatus(league, today()),
      tournamentsPlanned: league.tournamentsPlanned,
      /** Torneios da liga já terminados e os marcados (terminados ou não). */
      tournamentsDone: done,
      tournamentsLinked: table.tournaments.length,
      players: ranks.totals.players,
      crews: ranks.totals.crews,
      leader: ranks.players[0] ? { name: ranks.players[0].name, crew: ranks.players[0].crew, points: ranks.players[0].points } : null,
      leaderCrew: ranks.crews[0] ? { crew: ranks.crews[0].crew, points: ranks.crews[0].points } : null,
      /** O resultado está congelado (a liga acabou): a classificação e o pódio não mudam mais. */
      final: ranks.final,
      me: mine ? { rank: mine.rank, points: mine.points } : null,
    };
  };

  app.get('/api/leagues', async (req) => {
    const me = user(req);
    const canManage = isAdmin(me?.role);
    const order = { running: 0, upcoming: 1, draft: 2, finished: 3 } as const;
    const day = today();
    const leagues = listLeagues(db)
      .filter((l) => l.published || canManage)
      .sort((a, b) => order[leagueStatus(a, day)] - order[leagueStatus(b, day)])
      .slice(0, 30)
      .map((l) => summary(l, me));
    return { leagues, canManage, defaults: DEFAULT_RULES, activities: ACTIVITIES };
  });

  app.get<{ Params: { id: string } }>('/api/leagues/:id', async (req, reply) => {
    const me = user(req);
    const league = visible(req.params.id, me);
    if (!league) return reply.code(404).send(notFound);
    const table = tableOf(league);
    const ranks = standingsOf(league);
    const canManage = isAdmin(me?.role);
    const myRow = me ? (ranks.players.find((p) => p.userId === me.id) ?? table.players.find((p) => p.userId === me.id)) : undefined;
    const myCrew = me ? crewOf(db, me.id) : null;
    const nameOf = (userId: string) => ensurePlayer(db, accountOwnerKey(userId)).name;
    return {
      ...summary(league, me),
      rules: league.rules,
      activities: ACTIVITIES,
      /** Detalhes fixos das regras, para a tela explicar como se pontua. */
      limits: { streakDays: STREAK_DAYS, finalMinPlayers: FINAL_MIN_PLAYERS, top4MinPlayers: TOP4_MIN_PLAYERS },
      tournaments: table.tournaments,
      /** Liga de loja: a loja parceira do cabeçalho e o Organizador responsável. */
      sponsor: (() => {
        const id = leagueShop(db, league.id).sponsorId;
        const s = id ? getSponsor(db, id) : null;
        return s ? publicSponsor(s) : null;
      })(),
      organizer: (() => {
        const id = leagueShop(db, league.id).organizerId;
        return id ? { userId: id, name: nameOf(id) } : null;
      })(),
      weekly: weeklyView(league),
      /** Admin ou o Organizador da liga: cuida do torneio da semana e dos torneios da liga. */
      canOrganize: canOrganize(league, me),
      /** O modelo inteiro do torneio da semana, para o formulário de quem cuida dele. */
      ...(canOrganize(league, me) ? { weeklyTemplate: leagueShop(db, league.id).weekly } : {}),
      standings: { players: ranks.players.slice(0, TOP_ROWS), crews: ranks.crews.slice(0, TOP_ROWS) },
      me: me
        ? {
            userId: me.id,
            row: myRow ?? null,
            crew: myCrew ? (ranks.crews.find((c) => c.crew.id === myCrew.id) ?? { rank: null, crew: crewBadgeOf(db, me.id), points: 0, scorers: 0, top: [], adjustment: 0 }) : null,
            /** O extrato: as atividades que deram pontos, da mais recente para a mais antiga. */
            events: (table.events.get(me.id) ?? []).slice(0, MY_EVENTS).map(({ userId: _u, at, ...e }) => ({ ...e, at: new Date(at).toISOString() })),
          }
        : null,
      canManage,
      ...(canManage
        ? {
            published: league.published,
            adjustments: listAdjustments(db, league.id).map((a) => ({
              id: a.id,
              userId: a.userId,
              crewId: a.crewId,
              target: a.userId ? nameOf(a.userId) : (getCrew(db, a.crewId!)?.name ?? '?'),
              points: a.points,
              reason: a.reason,
              createdAt: a.createdAt,
            })),
          }
        : {}),
    };
  });

  /**
   * O bando nas ligas em andamento (a página do bando): a posição, os pontos e quanto cada um trouxe. Quem pontuou e
   * saiu do bando continua na lista (os pontos ficam com o bando), marcado como ex-membro.
   */
  app.get<{ Params: { crewId: string } }>('/api/crews/:crewId/league', async (req, reply) => {
    const crew = CREW_ID.test(req.params.crewId) ? getCrew(db, req.params.crewId) : null;
    if (!crew || crew.disbandedAt) return reply.code(404).send(fail('crewNotFound', 'Bando não encontrado.'));
    const day = today();
    const members = new Set(crewMembers(db, crew.id).map((m) => m.userId));
    const hidden = hiddenProfiles(db);
    const leagues = listLeagues(db)
      .filter((l) => l.published && leagueStatus(l, day) === 'running')
      .map((l) => {
        const table = tableOf(l);
        const row = table.crews.find((c) => c.crew.id === crew.id);
        const scorers = (table.crewScorers.get(crew.id) ?? []).map((s) => {
          const p = ensurePlayer(db, accountOwnerKey(s.userId));
          return { userId: s.userId, playerId: hidden.has(p.id) ? null : p.id, name: p.name, points: s.points, member: members.has(s.userId) };
        });
        return {
          id: l.id,
          name: l.name,
          endsOn: l.endsOn,
          rank: row?.rank ?? null,
          points: row?.points ?? 0,
          crews: table.crews.length,
          adjustment: row?.adjustment ?? 0,
          crewTop: l.rules.crewTop,
          scorers,
        };
      });
    return { leagues };
  });

  // ---------------------------------------------------------------- administração

  app.post<{ Body: Record<string, unknown> }>('/api/admin/leagues', async (req, reply) => {
    const me = admin(req, reply);
    if (!me) return reply;
    const input = readInput(req.body, null);
    if ('error' in input) return reply.code(400).send(input);
    const league = createLeague(db, input, me.id);
    return reply.code(201).send({ id: league.id });
  });

  app.put<{ Params: { id: string }; Body: Record<string, unknown> }>('/api/admin/leagues/:id', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    const input = readInput(req.body, m.league);
    if ('error' in input) return reply.code(400).send(input);
    updateLeague(db, m.league.id, input);
    return { id: m.league.id };
  });

  app.delete<{ Params: { id: string } }>('/api/admin/leagues/:id', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    deleteLeague(db, m.league.id);
    tables.delete(m.league.id);
    return reply.code(204).send();
  });

  /** Torneios que ainda podem entrar na liga (os mais recentes; a Sala do Tempo não conta). */
  app.get<{ Params: { id: string } }>('/api/admin/leagues/:id/tournaments', async (req, reply) => {
    const m = organizing(req, reply);
    if (!m) return reply;
    const linked = new Set(leagueTournamentIds(db, m.league.id));
    return {
      tournaments: listTournaments(db, 200)
        // O Organizador da liga só marca os torneios que ele mesmo organiza. Os privados não entram em liga.
        .filter((t) => !t.chamber && !t.private && !linked.has(t.id) && (m.admin || t.organizerId === m.me.id))
        .slice(0, 60)
        .map((t) => ({ id: t.id, name: t.name, status: t.status, startsAt: t.startsAt, finishedAt: t.finishedAt, players: t.players, official: t.official })),
    };
  });

  app.post<{ Params: { id: string }; Body: { tournamentId?: unknown } }>('/api/admin/leagues/:id/tournaments', async (req, reply) => {
    const m = organizing(req, reply);
    if (!m) return reply;
    const t = typeof req.body?.tournamentId === 'string' ? getTournament(db, req.body.tournamentId) : null;
    if (!t) return reply.code(404).send(fail('notFound', 'Torneio não encontrado'));
    if (!m.admin && t.organizerId !== m.me.id) return reply.code(403).send(fail('leagueOwnTournamentsOnly', 'O Organizador da liga só marca os torneios que ele organiza.'));
    if (t.chamber) return reply.code(400).send(fail('leagueChamberTournament', 'A Sala do Tempo é um evento simulado: não conta para a liga.'));
    // A liga é pública (página, classificação e a lista dos torneios): um torneio privado vazaria por ela.
    if (t.private) return reply.code(400).send(fail('leaguePrivateTournament', 'Um torneio privado não entra em liga: deixe-o público antes.'));
    if (leagueTournamentIds(db, m.league.id).length >= LEAGUE_MAX_TOURNAMENTS) {
      return reply.code(409).send(fail('leagueTournamentsFull', `A liga já tem ${LEAGUE_MAX_TOURNAMENTS} torneios.`, { max: LEAGUE_MAX_TOURNAMENTS }));
    }
    addLeagueTournament(db, m.league.id, t.id);
    return reply.code(201).send({ id: m.league.id });
  });

  app.delete<{ Params: { id: string; tid: string } }>('/api/admin/leagues/:id/tournaments/:tid', async (req, reply) => {
    const m = organizing(req, reply);
    if (!m) return reply;
    if (!m.admin && getTournament(db, req.params.tid)?.organizerId !== m.me.id) {
      return reply.code(403).send(fail('leagueOwnTournamentsOnly', 'O Organizador da liga só marca os torneios que ele organiza.'));
    }
    if (!removeLeagueTournament(db, m.league.id, req.params.tid)) return reply.code(404).send(fail('notFound', 'Torneio não encontrado'));
    return reply.code(204).send();
  });

  /** Liga de loja (só admin): a conta Organizador responsável e a loja parceira do cabeçalho (null = nenhuma). */
  app.put<{ Params: { id: string }; Body: { organizerId?: unknown; sponsorId?: unknown } }>('/api/admin/leagues/:id/shop', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    const organizerId = typeof req.body?.organizerId === 'string' && req.body.organizerId ? req.body.organizerId : null;
    const sponsorId = typeof req.body?.sponsorId === 'string' && req.body.sponsorId ? req.body.sponsorId : null;
    if (organizerId && !createsTournaments(getUser(db, organizerId)?.role)) {
      return reply.code(400).send(fail('leagueOrganizerRole', 'O responsável pela liga precisa ter o perfil Organizador.'));
    }
    if (sponsorId && !getSponsor(db, sponsorId)) return reply.code(404).send(fail('sponsorNotFound', 'Loja não encontrada.'));
    setLeagueShop(db, m.league.id, { organizerId, sponsorId });
    return { id: m.league.id };
  });

  /**
   * O torneio da semana (admin ou o Organizador da liga): o modelo `{ enabled, weekday, time, name, tournament }`. O
   * relógio cria o próximo torneio sozinho. Devolve quando seria o próximo.
   */
  app.put<{ Params: { id: string }; Body: unknown }>('/api/leagues/:id/weekly', async (req, reply) => {
    const m = organizing(req, reply);
    if (!m) return reply;
    // O relógio já gravado no modelo continua valendo (mesmo de antes das opções de hoje).
    const weekly = parseWeekly(req.body, m.me.id, savedClockMin(leagueShop(db, m.league.id).weekly));
    if (isPlayerError(weekly)) return reply.code(400).send(weekly);
    setWeekly(db, m.league.id, weekly);
    // Sem esperar a próxima volta do relógio: o primeiro torneio já sai, se couber.
    tick();
    return { id: m.league.id, nextAt: weeklyView(m.league)?.nextAt ?? null };
  });

  app.delete<{ Params: { id: string } }>('/api/leagues/:id/weekly', async (req, reply) => {
    const m = organizing(req, reply);
    if (!m) return reply;
    setWeekly(db, m.league.id, null);
    return reply.code(204).send();
  });

  app.post<{ Params: { id: string }; Body: { userId?: unknown; playerId?: unknown; crewId?: unknown; points?: unknown; reason?: unknown } }>(
    '/api/admin/leagues/:id/adjustments',
    async (req, reply) => {
      const m = managed(req, reply);
      if (!m) return reply;
      const b = req.body ?? {};
      const points = b.points;
      if (typeof points !== 'number' || !Number.isFinite(points) || points === 0 || Math.abs(points) > MAX_POINTS || roundPoints(points) !== points) {
        return reply.code(400).send(fail('leagueAdjustmentPoints', `O ajuste vai de -${MAX_POINTS} a ${MAX_POINTS} pontos (menos zero), com até duas casas decimais.`, { max: MAX_POINTS }));
      }
      const reason = typeof b.reason === 'string' ? b.reason.trim().replace(/\s+/g, ' ') : '';
      if (reason.length < 3 || reason.length > ADJUSTMENT_REASON_MAX) {
        return reply.code(400).send(fail('leagueAdjustmentReason', `Diga o motivo do ajuste (de 3 a ${ADJUSTMENT_REASON_MAX} letras): ele aparece para o jogador.`, { max: ADJUSTMENT_REASON_MAX }));
      }
      let target: { userId: string } | { crewId: string } | null = null;
      if (typeof b.crewId === 'string') {
        const crew = CREW_ID.test(b.crewId) ? getCrew(db, b.crewId) : null;
        if (crew && !crew.disbandedAt) target = { crewId: crew.id };
      } else if (typeof b.userId === 'string') {
        if (getUser(db, b.userId)) target = { userId: b.userId };
      } else if (typeof b.playerId === 'string') {
        // Pelo id do perfil público (o do link `/?perfil=`): só perfis de conta pontuam.
        const owner = playerById(db, b.playerId.trim().toLowerCase())?.ownerHash;
        if (owner?.startsWith('user:')) target = { userId: owner.slice(5) };
      }
      if (!target) return reply.code(404).send(fail('leagueAdjustmentTarget', 'Jogador ou bando não encontrado.'));
      const id = addAdjustment(db, m.league.id, target, points, reason, m.me.id, sqlTime(now()));
      return reply.code(201).send({ id });
    },
  );

  app.delete<{ Params: { id: string; adjId: string } }>('/api/admin/leagues/:id/adjustments/:adjId', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    if (!removeAdjustment(db, m.league.id, Number(req.params.adjId))) return reply.code(404).send(fail('notFound', 'Não encontrado'));
    return reply.code(204).send();
  });
}
