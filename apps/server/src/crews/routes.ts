// Bandos: os times de jogadores (roadmap E5). Só com login: o bando liga contas Google.
//
// Qualquer conta cria um bando e vira a capitã dele. Os outros entram pela lista (bando aberto) ou pelo
// convite (`/?bando=CÓDIGO`); cada conta fica em um bando por vez. A capitã edita o nome, o emblema e a
// logo, remove membros, passa o posto e desfaz o bando; admins também (moderação). Ao lado do nome de quem
// está num bando aparece a mini logo dele (`crewBadgeOf`, usada pelas rotas de torneio, amigos, perfil e liga).
//
// O que é público: o nome, o emblema, a logo, a descrição e os membros (com o nome público de jogador, nunca
// o da conta Google). O código de convite só chega aos membros.
//
//   GET    /api/crews                      lista (com `q`) e o meu bando
//   POST   /api/crews                      cria { name, description, emblem, color, open }
//   GET    /api/crews/code/:code           o bando de um convite (para a tela de entrada)
//   GET    /api/crews/:id                  a página do bando
//   PUT    /api/crews/:id                  edita (capitã ou admin)
//   DELETE /api/crews/:id                  desfaz (capitã ou admin)
//   PUT    /api/crews/:id/logo             { image } data URL; DELETE volta para o emblema
//   GET    /api/crews/:id/logo             a logo (pública)
//   POST   /api/crews/:id/join             entra { code? } (o código só é exigido no bando fechado)
//   POST   /api/crews/:id/leave            sai
//   DELETE /api/crews/:id/members/:userId  remove um membro (capitã ou admin)
//   PUT    /api/crews/:id/captain          passa o posto { userId }
//   POST   /api/crews/:id/code             troca o código de convite
//   POST   /api/crews/:id/invite           { userId } chama um amigo para o bando (push com o link do convite)
//   PUT    /api/crews/:id/verified         { verified, storeId? } selo de bando de loja ou clube (só admin)

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { readImage } from '../auth/routes';
import { accountOwnerKey, isAdmin, type User } from '../auth/store';
import type { DB } from '../db';
import { fail } from '../errors';
import { areFriends } from '../friends/store';
import { censor, hasProfanity } from '../online/profanity';
import { pushText } from '../push/messages';
import { noNotifier, type Notifier } from '../push/routes';
import { hiddenProfiles } from '../profiles/store';
import { tierFor } from '../stats/catalog';
import { getSponsor, publicSponsor } from '../support/sponsors';
import { ensurePlayer } from '../stats/store';
import {
  badgeOf,
  countMembers,
  type Crew,
  CREW_COLORS,
  CREW_DESCRIPTION_MAX,
  CREW_EMBLEMS,
  CREW_ID,
  CREW_NAME_MAX,
  CREW_NAME_MIN,
  crewByCode,
  type CrewInput,
  crewMembers,
  crewOf,
  createCrew,
  disbandCrew,
  getCrew,
  getCrewLogo,
  isCrewCode,
  joinCrew,
  leaveCrew,
  listCrews,
  MAX_CREW_LOGO_BYTES,
  MAX_CREW_MEMBERS,
  nameTaken,
  renewCrewCode,
  setCaptain,
  setCrewLogo,
  setCrewVerified,
  updateCrew,
} from './store';

/** Bandos criados por conta numa janela (quem desfaz e cria de novo não ocupa os nomes à vontade). */
export const CREATE_LIMIT = 3;
export const CREATE_WINDOW_MS = 24 * 60 * 60_000;
/** Convites de amigos para o bando: por conta numa janela, e o mesmo amigo de novo só depois de um tempo. */
export const INVITE_LIMIT = 20;
export const INVITE_WINDOW_MS = 60 * 60_000;
export const INVITE_SAME_FRIEND_MS = 6 * 60 * 60_000;

interface Deps {
  db: DB;
  user: (req: FastifyRequest) => User | null;
  now?: () => number;
  /** O convite para o bando sai por notificação (categoria dos amigos). */
  notifier?: Notifier;
}

export function registerCrewRoutes(app: FastifyInstance, { db, user, now = () => Date.now(), notifier = noNotifier }: Deps) {
  /** Criações recentes por conta (em memória). */
  const created = new Map<string, number[]>();
  /** Convites recentes por conta, e o último convite de A para B (`A>B`), em memória. */
  const invites = new Map<string, number[]>();
  const lastInvite = new Map<string, number>();

  const needUser = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const me = user(req);
    if (!me) void reply.code(401).send(fail('crewLoginRequired', 'Entre com a conta Google para criar ou entrar num bando.'));
    return me;
  };
  const notFound = fail('crewNotFound', 'Bando não encontrado.');
  /** Bando ativo pelo id (um desfeito responde como inexistente). */
  const active = (id: string): Crew | null => {
    const crew = CREW_ID.test(id) ? getCrew(db, id) : null;
    return crew && !crew.disbandedAt ? crew : null;
  };
  /** O bando e a conta que o gerencia (capitã ou admin), ou a resposta de erro já enviada. */
  const managed = (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply): { crew: Crew; me: User } | null => {
    const me = needUser(req, reply);
    if (!me) return null;
    const crew = active(req.params.id);
    if (!crew) {
      void reply.code(404).send(notFound);
      return null;
    }
    if (crew.captainId !== me.id && !isAdmin(me.role)) {
      void reply.code(403).send(fail('crewCaptainOnly', 'Só o capitão do bando pode fazer isso.'));
      return null;
    }
    return { crew, me };
  };

  /** Lê e confere os dados do formulário; devolve o erro pronto quando algo não vale. */
  const readInput = (body: Record<string, unknown> | undefined, base: CrewInput | null, exceptId: string | null): CrewInput | { code: number; body: ReturnType<typeof fail> } => {
    const b = body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : (base?.name ?? '');
    if (name.length < CREW_NAME_MIN || name.length > CREW_NAME_MAX || hasProfanity(name)) {
      return { code: 400, body: fail('crewNameInvalid', `O nome do bando precisa de ${CREW_NAME_MIN} a ${CREW_NAME_MAX} letras, sem palavrões.`, { min: CREW_NAME_MIN, max: CREW_NAME_MAX }) };
    }
    if (nameTaken(db, name, exceptId)) return { code: 409, body: fail('crewNameTaken', 'Já existe um bando com esse nome.') };
    const rawDescription = typeof b.description === 'string' ? b.description.trim().replace(/\s+/g, ' ') : b.description === null ? '' : (base?.description ?? '');
    if (rawDescription.length > CREW_DESCRIPTION_MAX) {
      return { code: 400, body: fail('crewDescriptionTooLong', `A descrição do bando tem no máximo ${CREW_DESCRIPTION_MAX} letras.`, { max: CREW_DESCRIPTION_MAX }) };
    }
    const emblem = b.emblem === undefined ? (base?.emblem ?? CREW_EMBLEMS[0]) : b.emblem;
    const color = b.color === undefined ? (base?.color ?? CREW_COLORS[0]) : b.color;
    if (!(CREW_EMBLEMS as readonly unknown[]).includes(emblem) || !(CREW_COLORS as readonly unknown[]).includes(color)) {
      return { code: 400, body: fail('crewEmblemInvalid', 'Escolha um símbolo e uma cor da lista.') };
    }
    return {
      name,
      description: rawDescription ? censor(rawDescription) : null,
      emblem: emblem as string,
      color: color as string,
      open: typeof b.open === 'boolean' ? b.open : (base?.open ?? true),
    };
  };

  const summary = (c: Crew & { members: number }) => ({ ...badgeOf(c), description: c.description, open: c.open, members: c.members });
  /** A loja parceira de um bando verificado, como o site mostra as lojas (null = nenhuma ou fora do ar). */
  const storeOf = (c: Crew) => {
    const s = c.verified && c.storeId ? getSponsor(db, c.storeId) : null;
    return s ? publicSponsor(s) : null;
  };

  /** A página do bando como quem pede a vê. */
  const detail = (crew: Crew, me: User | null) => {
    const hidden = hiddenProfiles(db);
    const members = crewMembers(db, crew.id).map((m) => {
      const p = ensurePlayer(db, accountOwnerKey(m.userId));
      // Quem escondeu o perfil aparece no bando, mas sem o link do perfil.
      return { userId: m.userId, playerId: hidden.has(p.id) ? null : p.id, name: p.name, bounty: p.bounty, tier: tierFor(p.bounty).id, captain: m.userId === crew.captainId, joinedAt: m.joinedAt };
    });
    const mine = Boolean(me && members.some((m) => m.userId === me.id));
    return {
      ...badgeOf(crew),
      description: crew.description,
      open: crew.open,
      store: storeOf(crew),
      createdAt: crew.createdAt,
      captainId: crew.captainId,
      members,
      max: MAX_CREW_MEMBERS,
      mine,
      /** Capitã ou admin: edita, remove membros e desfaz. */
      canManage: Boolean(me && (crew.captainId === me.id || isAdmin(me.role))),
      /** Posso entrar agora: logado, sem bando e com lugar (no bando fechado, com o convite). */
      canJoin: Boolean(me && !mine && !crewOf(db, me.id) && members.length < MAX_CREW_MEMBERS),
      /** Convite: só para quem é do bando. */
      ...(mine ? { code: crew.code } : {}),
    };
  };

  app.get<{ Querystring: { q?: string } }>('/api/crews', async (req) => {
    const me = user(req);
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, CREW_NAME_MAX) : '';
    return {
      crews: listCrews(db, q).map(summary),
      mine: me ? (crewOf(db, me.id)?.id ?? null) : null,
      emblems: CREW_EMBLEMS,
      colors: CREW_COLORS,
      limits: { nameMin: CREW_NAME_MIN, nameMax: CREW_NAME_MAX, descriptionMax: CREW_DESCRIPTION_MAX, members: MAX_CREW_MEMBERS },
    };
  });

  app.post<{ Body: Record<string, unknown> }>('/api/crews', async (req, reply) => {
    const me = needUser(req, reply);
    if (!me) return reply;
    if (crewOf(db, me.id)) return reply.code(409).send(fail('crewAlreadyIn', 'Você já está num bando. Saia dele antes de criar ou entrar em outro.'));
    const at = now();
    const recent = (created.get(me.id) ?? []).filter((t) => at - t < CREATE_WINDOW_MS);
    if (recent.length >= CREATE_LIMIT) return reply.code(429).send(fail('crewCreateLimit', 'Você criou bandos demais em pouco tempo. Tente de novo amanhã.'));
    const input = readInput(req.body, null, null);
    if ('code' in input) return reply.code(input.code).send(input.body);
    const crew = createCrew(db, me.id, input, at);
    created.set(me.id, [...recent, at]);
    return reply.code(201).send(detail(crew, me));
  });

  app.get<{ Params: { code: string } }>('/api/crews/code/:code', async (req, reply) => {
    const crew = isCrewCode(req.params.code) ? crewByCode(db, req.params.code) : null;
    if (!crew) return reply.code(404).send(fail('crewCodeInvalid', 'Convite inválido ou trocado pelo capitão.'));
    return detail(crew, user(req));
  });

  app.get<{ Params: { id: string } }>('/api/crews/:id', async (req, reply) => {
    const crew = active(req.params.id);
    return crew ? detail(crew, user(req)) : reply.code(404).send(notFound);
  });

  app.put<{ Params: { id: string }; Body: Record<string, unknown> }>('/api/crews/:id', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    const input = readInput(req.body, m.crew, m.crew.id);
    if ('code' in input) return reply.code(input.code).send(input.body);
    updateCrew(db, m.crew.id, input);
    return detail(getCrew(db, m.crew.id)!, m.me);
  });

  app.delete<{ Params: { id: string } }>('/api/crews/:id', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    disbandCrew(db, m.crew.id, now());
    return reply.code(204).send();
  });

  app.put<{ Params: { id: string }; Body: { image?: unknown } }>('/api/crews/:id/logo', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    const image = readImage(req.body?.image, MAX_CREW_LOGO_BYTES);
    if ('code' in image) return reply.code(image.code).send(image.body);
    setCrewLogo(db, m.crew.id, image);
    return detail(getCrew(db, m.crew.id)!, m.me);
  });

  app.delete<{ Params: { id: string } }>('/api/crews/:id/logo', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    setCrewLogo(db, m.crew.id, null);
    return detail(getCrew(db, m.crew.id)!, m.me);
  });

  /** A logo é pública (acompanha o nome dos membros em toda parte). */
  app.get<{ Params: { id: string } }>('/api/crews/:id/logo', async (req, reply) => {
    const logo = CREW_ID.test(req.params.id) ? getCrewLogo(db, req.params.id) : null;
    if (!logo) return reply.code(404).send(fail('notFound', 'Não encontrado'));
    // O endereço muda a cada troca (?v=), então a imagem pode ficar no cache do navegador.
    return reply
      .header('content-type', logo.type)
      .header('cache-control', 'public, max-age=31536000, immutable')
      .header('x-content-type-options', 'nosniff')
      .send(Buffer.from(logo.data));
  });

  app.post<{ Params: { id: string }; Body: { code?: unknown } }>('/api/crews/:id/join', async (req, reply) => {
    const me = needUser(req, reply);
    if (!me) return reply;
    const crew = active(req.params.id);
    if (!crew) return reply.code(404).send(notFound);
    const mine = crewOf(db, me.id);
    if (mine?.id === crew.id) return detail(crew, me);
    if (mine) return reply.code(409).send(fail('crewAlreadyIn', 'Você já está num bando. Saia dele antes de criar ou entrar em outro.'));
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!crew.open && code !== crew.code) return reply.code(403).send(fail('crewInviteOnly', 'Este bando só aceita quem tem o convite do capitão.'));
    if (countMembers(db, crew.id) >= MAX_CREW_MEMBERS) return reply.code(409).send(fail('crewFull', `O bando já tem ${MAX_CREW_MEMBERS} membros.`, { max: MAX_CREW_MEMBERS }));
    joinCrew(db, crew.id, me.id, now());
    return detail(crew, me);
  });

  app.post<{ Params: { id: string } }>('/api/crews/:id/leave', async (req, reply) => {
    const me = needUser(req, reply);
    if (!me) return reply;
    const crew = active(req.params.id);
    if (!crew || crewOf(db, me.id)?.id !== crew.id) return reply.code(404).send(fail('crewNotMember', 'Você não está neste bando.'));
    return leaveCrew(db, crew, me.id, now());
  });

  app.delete<{ Params: { id: string; userId: string } }>('/api/crews/:id/members/:userId', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    const { userId } = req.params;
    if (crewOf(db, userId)?.id !== m.crew.id) return reply.code(404).send(fail('crewMemberNotFound', 'Essa pessoa não está no bando.'));
    // A capitã não se remove por aqui: ela sai (e o posto passa) ou desfaz o bando.
    if (userId === m.crew.captainId) return reply.code(409).send(fail('crewCaptainStays', 'O capitão não pode ser removido: passe o posto antes.'));
    leaveCrew(db, m.crew, userId, now());
    return detail(getCrew(db, m.crew.id)!, m.me);
  });

  app.put<{ Params: { id: string }; Body: { userId?: unknown } }>('/api/crews/:id/captain', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    const userId = typeof req.body?.userId === 'string' ? req.body.userId : '';
    if (crewOf(db, userId)?.id !== m.crew.id) return reply.code(404).send(fail('crewMemberNotFound', 'Essa pessoa não está no bando.'));
    setCaptain(db, m.crew.id, userId);
    return detail(getCrew(db, m.crew.id)!, m.me);
  });

  app.post<{ Params: { id: string } }>('/api/crews/:id/code', async (req, reply) => {
    const m = managed(req, reply);
    if (!m) return reply;
    return { code: renewCrewCode(db, m.crew.id) };
  });

  /**
   * Chama um amigo para o bando: qualquer membro pode (o código de convite já está à vista de todos eles). O amigo
   * recebe a notificação com o link do convite, que entra mesmo num bando fechado. Só amigos aceitos, e só quem ainda
   * não está neste bando.
   */
  app.post<{ Params: { id: string }; Body: { userId?: unknown } }>('/api/crews/:id/invite', async (req, reply) => {
    const me = needUser(req, reply);
    if (!me) return reply;
    const crew = active(req.params.id);
    if (!crew) return reply.code(404).send(notFound);
    if (crewOf(db, me.id)?.id !== crew.id) return reply.code(403).send(fail('crewNotMember', 'Você não está neste bando.'));
    const friendId = typeof req.body?.userId === 'string' ? req.body.userId : '';
    if (!areFriends(db, me.id, friendId)) return reply.code(403).send(fail('notFriends', 'Vocês não são amigos.'));
    if (crewOf(db, friendId)?.id === crew.id) return reply.code(409).send(fail('crewInviteAlreadyIn', 'Essa pessoa já está no bando.'));
    const at = now();
    const pair = `${me.id}>${friendId}`;
    const recent = (invites.get(me.id) ?? []).filter((t) => at - t < INVITE_WINDOW_MS);
    if (recent.length >= INVITE_LIMIT || at - (lastInvite.get(pair) ?? -Infinity) < INVITE_SAME_FRIEND_MS) {
      return reply.code(429).send(fail('crewInviteTooSoon', 'Você já chamou essa pessoa há pouco. Tente de novo mais tarde.'));
    }
    invites.set(me.id, [...recent, at]);
    lastInvite.set(pair, at);
    const name = ensurePlayer(db, accountOwnerKey(me.id)).name;
    void notifier.notify(
      { userIds: [friendId] },
      {
        category: 'friends',
        text: (locale) => ({ title: pushText(locale, 'crewInviteTitle'), body: pushText(locale, 'crewInviteBody', { name, crew: crew.name }) }),
        tag: `crew-invite-${crew.id}`,
        url: `/?bando=${crew.code}`,
        ttl: 86_400,
        urgency: 'normal',
      },
    );
    return { ok: true };
  });

  /** Selo de bando verificado de loja ou clube (só admin), com a loja parceira dele (opcional). */
  app.put<{ Params: { id: string }; Body: { verified?: unknown; storeId?: unknown } }>('/api/crews/:id/verified', async (req, reply) => {
    const me = needUser(req, reply);
    if (!me) return reply;
    if (!isAdmin(me.role)) return reply.code(403).send(fail('crewVerifyAdminOnly', 'Só administradores dão o selo de bando verificado.'));
    const crew = active(req.params.id);
    if (!crew) return reply.code(404).send(notFound);
    const verified = req.body?.verified === true;
    const storeId = typeof req.body?.storeId === 'string' && req.body.storeId ? req.body.storeId : null;
    if (storeId && !getSponsor(db, storeId)) return reply.code(404).send(fail('sponsorNotFound', 'Loja não encontrada.'));
    setCrewVerified(db, crew.id, verified, storeId);
    return detail(getCrew(db, crew.id)!, me);
  });
}
