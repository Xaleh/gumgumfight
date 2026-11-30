// Rotas de login (Google) e a sessão em cookie.

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { DB } from '../db';
import { fail } from '../errors';
import { areFriends } from '../friends/store';
import { tierFor } from '../stats/catalog';
import { findPlayer } from '../stats/store';
import { type GoogleKeys, LoginError, verifyGoogleIdToken } from './google';
import {
  accountOwnerKey,
  claimBrowserData,
  createSession,
  deleteSession,
  getCustomPicture,
  getPlaymatLogo,
  getUser,
  isAdmin,
  isRole,
  listUsers,
  type PictureType,
  pictureType,
  seesHands,
  SESSION_DAYS,
  sessionUser,
  setCustomPicture,
  setPlaymatLogo,
  setUserRole,
  setUserTeam,
  upsertGoogleUser,
  type User,
} from './store';

const COOKIE = 'gg_session';

interface Deps {
  db: DB;
  /** Client ID do OAuth do Google; sem ele, o login fica desligado. */
  clientId: string | null;
  keys: GoogleKeys;
  /** Hash do código do navegador (header x-deck-owner), para levar os dados dele para a conta. */
  browserHash: (req: FastifyRequest) => string | null;
  /** E-mails que viram admin ao entrar (ADMIN_EMAILS). */
  adminEmails?: string[];
  /**
   * Tarefas rodadas depois de cada login, antes da resposta (ex.: consultar o apoio na
   * Apoia.se). Um erro numa delas não impede o login.
   */
  afterLogin?: Array<(user: User) => Promise<void>>;
}

function readCookie(req: FastifyRequest, name: string): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function setSessionCookie(req: FastifyRequest, reply: FastifyReply, token: string, maxAge: number) {
  // Secure só em HTTPS (atrás do Nginx, req.protocol vem do X-Forwarded-Proto); em
  // http://localhost o navegador recusaria o cookie.
  const attrs = [`${COOKIE}=${token}`, 'Path=/', `Max-Age=${maxAge}`, 'HttpOnly', 'SameSite=Lax'];
  if (req.protocol === 'https') attrs.push('Secure');
  reply.header('set-cookie', attrs.join('; '));
}

const publicUser = (u: User) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  picture: u.picture,
  customPicture: u.customPicture,
  playmatLogo: u.playmatLogo,
  role: u.role,
  supporter: u.supporterTier ? { tier: u.supporterTier, until: u.supporterUntil, source: u.supporterSource, public: u.supporterPublic } : null,
  team: u.team,
});

/** Maior foto aceita (o navegador já manda a imagem reduzida, com poucas dezenas de KB). */
export const MAX_PICTURE_BYTES = 256 * 1024;
/** Maior logo do playmat aceita (o navegador manda a imagem reduzida, com fundo transparente). */
export const MAX_PLAYMAT_LOGO_BYTES = 512 * 1024;

/**
 * Imagem enviada como data URL (JPEG, PNG ou WebP; o tipo vem dos primeiros bytes, não do que o
 * navegador diz), ou a resposta de erro (400 imagem inválida, 413 grande demais).
 */
export function readImage(image: unknown, maxBytes: number): { data: Buffer; type: PictureType } | { code: 400 | 413; body: ReturnType<typeof fail> } {
  const invalid = { code: 400 as const, body: fail('pictureInvalid', 'Imagem inválida. Use JPG, PNG ou WebP.') };
  const m = typeof image === 'string' ? /^data:image\/[a-z+.-]+;base64,([A-Za-z0-9+/]+={0,2})$/.exec(image) : null;
  if (!m) return invalid;
  if (m[1].length > Math.ceil(maxBytes / 3) * 4) return { code: 413, body: fail('pictureTooBig', 'Imagem grande demais.') };
  const data = Buffer.from(m[1], 'base64');
  const type = pictureType(data);
  return type ? { data, type } : invalid;
}

export function registerAuth(app: FastifyInstance, { db, clientId, keys, browserHash, adminEmails = [], afterLogin = [] }: Deps) {
  const cache = new WeakMap<FastifyRequest, User | null>();
  /**
   * Usuário logado nesta requisição: a conta do token de parceiro (`Authorization: Bearer`,
   * ver partners/tokens.ts) ou a do cookie de sessão válido; null sem nenhum dos dois.
   */
  const viewer = (req: FastifyRequest): User | null => {
    if (req.apiAuth) return req.apiAuth.user;
    if (cache.has(req)) return cache.get(req)!;
    const token = readCookie(req, COOKIE);
    const user = token && token.length <= 128 ? sessionUser(db, token) : null;
    cache.set(req, user);
    return user;
  };

  /**
   * Com token de parceiro: só o id da conta (sempre Player) e o perfil público de jogador;
   * nunca e-mail, nome ou foto do Google.
   */
  app.get('/api/auth/me', { config: { scope: 'profile' } }, async (req) => {
    const u = viewer(req);
    if (req.apiAuth && u) {
      const p = findPlayer(db, accountOwnerKey(u.id));
      return { user: { id: u.id, role: 'player' }, player: p ? { id: p.id, name: p.name, bounty: p.bounty, tier: tierFor(p.bounty).id } : null };
    }
    return { user: u ? publicUser(u) : null };
  });

  /**
   * Recebe o ID token entregue pelo botão do Google, confere e abre a sessão.
   * Os decks e o perfil criados neste navegador antes do login passam para a conta.
   */
  app.post<{ Body: { credential?: unknown } }>('/api/auth/google', async (req, reply) => {
    if (!clientId) return reply.code(503).send(fail('googleLoginOff', 'Login com Google não configurado neste servidor.'));
    const credential = req.body?.credential;
    if (typeof credential !== 'string' || credential.length > 4096) {
      return reply.code(400).send(fail('googleCredentialMissing', 'Credencial do Google ausente.'));
    }
    let identity;
    try {
      identity = await verifyGoogleIdToken(credential, clientId, keys);
    } catch (e) {
      req.log.warn({ err: e }, 'login com Google recusado');
      // Erro inesperado (ex.: rede): vai o texto dele, sem chave de tradução.
      if (e instanceof LoginError) return reply.code(401).send(fail(e.errorCode, e.message, e.errorParams));
      return reply.code(401).send(e instanceof Error ? { error: e.message } : fail('loginInvalid', 'Login inválido.'));
    }
    const user = upsertGoogleUser(db, identity, adminEmails);
    const browser = browserHash(req);
    const claimed = browser ? claimBrowserData(db, browser, user.id) : { decks: 0 };
    const old = readCookie(req, COOKIE);
    if (old) deleteSession(db, old);
    setSessionCookie(req, reply, createSession(db, user.id), SESSION_DAYS * 86_400);
    for (const task of afterLogin) {
      try {
        await task(user);
      } catch (e) {
        req.log.warn({ err: e }, 'tarefa depois do login falhou');
      }
    }
    return { user: publicUser(getUser(db, user.id) ?? user), claimedDecks: claimed.decks };
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const token = readCookie(req, COOKIE);
    if (token) deleteSession(db, token);
    setSessionCookie(req, reply, '', 0);
    return reply.code(204).send();
  });

  // ---------------------------------------------------------------- foto da conta

  /**
   * Troca a foto da conta. `image`: data URL (JPEG, PNG ou WebP) que o navegador já
   * recortou e reduziu; a foto do Google deixa de aparecer até o usuário removê-la.
   */
  app.put<{ Body: { image?: unknown } }>('/api/auth/me/picture', async (req, reply) => {
    const u = viewer(req);
    if (!u) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    const image = readImage(req.body?.image, MAX_PICTURE_BYTES);
    if ('code' in image) return reply.code(image.code).send(image.body);
    setCustomPicture(db, u.id, image);
    return { user: publicUser(getUser(db, u.id)!) };
  });

  /** Remove a foto enviada: volta a valer a foto do Google. */
  app.delete('/api/auth/me/picture', async (req, reply) => {
    const u = viewer(req);
    if (!u) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    setCustomPicture(db, u.id, null);
    return { user: publicUser(getUser(db, u.id)!) };
  });

  /**
   * A foto enviada: o próprio usuário, os amigos aceitos dele (a folha de amigos) e os admins (tela de perfis) a
   * veem. A foto do Google nunca passa por aqui nem vai para os amigos.
   */
  app.get<{ Params: { id: string } }>('/api/users/:id/picture', async (req, reply) => {
    const u = viewer(req);
    const allowed = u && (u.id === req.params.id || isAdmin(u.role) || areFriends(db, u.id, req.params.id));
    const pic = allowed ? getCustomPicture(db, req.params.id) : null;
    if (!pic) return reply.code(404).send(fail('notFound', 'Não encontrado'));
    // O endereço muda a cada troca (?v=), então a imagem pode ficar no cache do navegador.
    return reply
      .header('content-type', pic.type)
      .header('cache-control', 'private, max-age=31536000, immutable')
      .header('x-content-type-options', 'nosniff')
      .send(Buffer.from(pic.data));
  });

  // ---------------------------------------------------------------- logo do playmat (quem transmite)

  /** Conta que transmite (Streamer, Organizador, Admin ou Dev), ou responde 401/403. */
  const broadcaster = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const u = viewer(req);
    if (!u) {
      void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
      return null;
    }
    if (!seesHands(u.role)) {
      void reply.code(403).send(fail('playmatLogoForbidden', 'A logo no playmat é só para os perfis Streamer, Organizador e Admin.'));
      return null;
    }
    return u;
  };

  /**
   * Põe a logo de quem transmite no centro do playmat da mesa lateral, no lugar da logo padrão. Vale só
   * para a tela desta conta: os outros espectadores continuam vendo a padrão. `image`: data URL (PNG,
   * WebP ou JPEG) que o navegador já reduziu.
   */
  app.put<{ Body: { image?: unknown } }>('/api/auth/me/playmat-logo', async (req, reply) => {
    const u = broadcaster(req, reply);
    if (!u) return reply;
    const image = readImage(req.body?.image, MAX_PLAYMAT_LOGO_BYTES);
    if ('code' in image) return reply.code(image.code).send(image.body);
    setPlaymatLogo(db, u.id, image);
    return { user: publicUser(getUser(db, u.id)!) };
  });

  /** Tira a logo enviada: o playmat volta a mostrar a padrão. */
  app.delete('/api/auth/me/playmat-logo', async (req, reply) => {
    const u = broadcaster(req, reply);
    if (!u) return reply;
    setPlaymatLogo(db, u.id, null);
    return { user: publicUser(getUser(db, u.id)!) };
  });

  /** A logo enviada; só o dono (enquanto tem o perfil que transmite) e os admins a veem. */
  app.get<{ Params: { id: string } }>('/api/users/:id/playmat-logo', async (req, reply) => {
    const u = viewer(req);
    const logo = u && ((u.id === req.params.id && seesHands(u.role)) || isAdmin(u.role)) ? getPlaymatLogo(db, req.params.id) : null;
    if (!logo) return reply.code(404).send(fail('notFound', 'Não encontrado'));
    // O endereço muda a cada troca (?v=), então a imagem pode ficar no cache do navegador.
    return reply
      .header('content-type', logo.type)
      .header('cache-control', 'private, max-age=31536000, immutable')
      .header('x-content-type-options', 'nosniff')
      .send(Buffer.from(logo.data));
  });

  // ---------------------------------------------------------------- perfis (só admin)

  /** Admin logado, ou responde 401/403. */
  const admin = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const u = viewer(req);
    if (!u) {
      void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
      return null;
    }
    if (!isAdmin(u.role)) {
      void reply.code(403).send(fail('adminOnlyRoles', 'Só administradores podem mudar perfis.'));
      return null;
    }
    return u;
  };

  app.get<{ Querystring: { q?: string } }>('/api/admin/users', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    return listUsers(db, q);
  });

  app.put<{ Params: { id: string }; Body: { role?: unknown } }>('/api/admin/users/:id/role', async (req, reply) => {
    const me = admin(req, reply);
    if (!me) return reply;
    const role = req.body?.role;
    if (!isRole(role)) return reply.code(400).send(fail('invalidRole', 'Perfil inválido.'));
    // Evita que o último admin se tranque para fora: a si mesmo, só a promoção para Dev.
    if (req.params.id === me.id && role !== 'dev') {
      return reply.code(409).send(fail('selfRoleOnlyDev', 'Você só pode mudar o seu próprio perfil para Dev.'));
    }
    if (!setUserRole(db, req.params.id, role)) return reply.code(404).send(fail('accountNotFound', 'Conta não encontrada.'));
    return publicUser(getUser(db, req.params.id)!);
  });

  /** Time do bot: entra ou sai (só admin). Marca à parte do perfil e do plano de apoio. */
  app.put<{ Params: { id: string }; Body: { team?: unknown } }>('/api/admin/users/:id/team', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const team = req.body?.team;
    if (typeof team !== 'boolean') return reply.code(400).send(fail('invalidTeam', 'Informe se a conta entra ou sai do Time.'));
    if (!setUserTeam(db, req.params.id, team)) return reply.code(404).send(fail('accountNotFound', 'Conta não encontrada.'));
    return publicUser(getUser(db, req.params.id)!);
  });

  return { viewer };
}
