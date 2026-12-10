// Pacote do meta pela rede (docs/plano-rotina-do-meta.md).
//
//   GET  /api/meta-pack            os pacotes guardados, a agenda e se há uma geração em andamento
//   GET  /api/meta-pack/:id        um pacote inteiro (`latest`: o mais novo)
//   POST /api/meta-pack/run        gera o pacote de hoje agora (só o perfil Dev)
//   GET  /api/meta-guides          os rascunhos de guia à espera de revisão ou de publicação (`?status=draft|reviewed`)
//   PUT  /api/meta-guides/:id      respostas, observações e a marca de revisado (só o perfil Dev)
//   GET  /api/meta-reports         os relatórios do Bot do Time que a rotina ainda não tratou, com o traço da partida
//
// Quem lê: o perfil Dev (com a conta) ou quem manda a senha do pacote no header `X-Meta-Pack-Token` (o valor de
// META_PACK_TOKEN), que é como a sessão agendada baixa o pacote. A senha só lê; gerar é do Dev. O header é próprio
// porque `Authorization: Bearer` é dos tokens de parceiro (partners/tokens.ts), que não leem estas rotas.

import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { isDev, type User } from '../auth/store';
import type { MetaPackOptions } from '../config';
import { type DB, getCards } from '../db';
import { fail } from '../errors';
import type { ApiCard } from '../present';
import { type HandledReport, routineReports } from './botReports';
import type { GuideDrafts, GuideReview, ReviewPatch } from './reviews';
import { localParts, type MetaPackRunner } from './schedule';
import { getMetaPack, listMetaPacks } from './store';

interface Deps {
  db: DB;
  user: (req: FastifyRequest) => User | null;
  options: MetaPackOptions;
  runner: MetaPackRunner;
  drafts: GuideDrafts;
  /** Os relatórios que a rotina já tratou (`data/rotina-do-meta/relatorios-tratados.json`). */
  handledReports: () => Map<number, HandledReport>;
  /** CARD_IMAGES=off: as imagens das cartas não saem do servidor. */
  cardImages?: boolean;
  /** As cartas como a API as entrega (texto em português, imagens conforme CARD_IMAGES). */
  present?: (cards: ApiCard[]) => ApiCard[];
  now?: () => number;
}

/** O header da senha do pacote. */
export const TOKEN_HEADER = 'x-meta-pack-token';

const digest = (s: string) => createHash('sha256').update(s).digest();

export function registerMetaPackRoutes(app: FastifyInstance, { db, user, options, runner, drafts, handledReports, cardImages = true, present = (cards) => cards, now = Date.now }: Deps) {
  /**
   * O rascunho com os Líderes que ele cita (o do deck e os da tabela de confrontos): nome, cores e imagem, para a
   * revisão no guia visual mostrar a arte de cada um.
   */
  const withLeaders = (g: GuideReview) => {
    const ids = [...new Set([g.leader, ...[...g.guide.matchAll(/\b[A-Z]{1,4}\d{2}-\d{3}\b/g)].map((m) => m[0])])];
    const found = getCards(db, ids);
    const leaders = Object.fromEntries(
      found.filter((c) => c.category === 'leader').map((c) => [c.id, { name: c.name, colors: c.colors, ...(cardImages && c.imageUrl ? { imageUrl: c.imageUrl } : {}) }]),
    );
    // As cartas citadas pelo número (a lista de referência do rascunho): a revisão mostra a carta ao passar o mouse.
    return { ...g, leaders, cards: present(found) };
  };
  const hasToken = (req: FastifyRequest): boolean => {
    const header = req.headers[TOKEN_HEADER];
    const sent = typeof header === 'string' ? header.trim() : '';
    return Boolean(options.token && sent && timingSafeEqual(digest(sent), digest(options.token)));
  };
  /** Dev com a conta, ou a senha do pacote. Responde o erro e devolve false para os outros. */
  const reader = (req: FastifyRequest, reply: FastifyReply): boolean => {
    if (hasToken(req)) return true;
    const me = user(req);
    if (me && isDev(me.role)) return true;
    if (me) void reply.code(403).send(fail('devOnly', 'Só para o perfil Dev.'));
    else void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    return false;
  };

  app.get('/api/meta-pack', async (req, reply) => {
    if (!reader(req, reply)) return reply;
    return { packs: listMetaPacks(db), running: runner.running, enabled: options.enabled, schedule: options.schedule, token: Boolean(options.token) };
  });

  app.get<{ Params: { id: string } }>('/api/meta-pack/:id', async (req, reply) => {
    if (!reader(req, reply)) return reply;
    const id = req.params.id;
    const pack = id === 'latest' || /^\d{4}-\d{2}-\d{2}$/.test(id) ? getMetaPack(db, id) : null;
    if (!pack) return reply.code(404).send(fail('packNotFound', 'Pacote não encontrado.'));
    return pack;
  });

  /** O Dev com a conta, ou responde 401/403. */
  const dev = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const me = user(req);
    if (me && isDev(me.role)) return me;
    if (me) void reply.code(403).send(fail('devOnly', 'Só para o perfil Dev.'));
    else void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    return null;
  };

  app.post('/api/meta-pack/run', async (req, reply) => {
    if (!dev(req, reply)) return reply;
    const id = localParts(new Date(now()), options.schedule.timeZone).date;
    if (!runner.start(id)) return reply.code(409).send(fail('packRunning', 'Já há um pacote sendo gerado.'));
    return reply.code(202).send({ id });
  });

  // Rascunhos de guia: o Dev revisa na tela; a sessão agendada lê os revisados com a senha do pacote.
  app.get<{ Querystring: { status?: string } }>('/api/meta-guides', async (req, reply) => {
    if (!reader(req, reply)) return reply;
    const status = req.query.status;
    const all = drafts.list();
    return { guides: (status === 'draft' || status === 'reviewed' ? all.filter((g) => g.status === status) : all).map(withLeaders) };
  });

  app.put<{ Params: { id: string }; Body: { answers?: unknown; notes?: unknown; reviewed?: unknown } }>('/api/meta-guides/:id', async (req, reply) => {
    const me = dev(req, reply);
    if (!me) return reply;
    const body = req.body ?? {};
    const patch: ReviewPatch = {};
    if (body.answers !== undefined) {
      if (!body.answers || typeof body.answers !== 'object' || Array.isArray(body.answers)) return reply.code(400).send(fail('invalidReview', 'Respostas inválidas.'));
      patch.answers = body.answers as Record<string, string>;
    }
    if (body.notes !== undefined) patch.notes = body.notes as string | null;
    if (body.reviewed !== undefined) {
      if (typeof body.reviewed !== 'boolean') return reply.code(400).send(fail('invalidReview', 'Respostas inválidas.'));
      patch.reviewed = body.reviewed;
    }
    if (patch.answers === undefined && patch.notes === undefined && patch.reviewed === undefined) return reply.code(400).send(fail('nothingToSave', 'Nada para salvar.'));
    const saved = drafts.save(req.params.id, patch, me.id);
    if (saved === null) return reply.code(404).send(fail('guideNotFound', 'Rascunho não encontrado.'));
    if (typeof saved === 'string') return reply.code(400).send(fail('invalidReview', `Respostas inválidas: ${saved}`, { reason: saved }));
    return withLeaders(saved);
  });

  // Parte C da rotina: os relatórios do Time que ainda esperam (nem tratados pela rotina, nem marcados pelo Dev).
  app.get('/api/meta-reports', async (req, reply) => {
    if (!reader(req, reply)) return reply;
    return { reports: routineReports(db, handledReports()) };
  });
}
