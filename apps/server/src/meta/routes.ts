// Pacote do meta pela rede (docs/plano-rotina-do-meta.md).
//
//   GET  /api/meta-pack            os pacotes guardados, a agenda e se há uma geração em andamento
//   GET  /api/meta-pack/:id        um pacote inteiro (`latest`: o mais novo)
//   POST /api/meta-pack/run        gera o pacote de hoje agora (só o perfil Dev)
//
// Quem lê: o perfil Dev (com a conta) ou quem manda a senha do pacote no header `X-Meta-Pack-Token` (o valor de
// META_PACK_TOKEN), que é como a sessão agendada baixa o pacote. A senha só lê; gerar é do Dev. O header é próprio
// porque `Authorization: Bearer` é dos tokens de parceiro (partners/tokens.ts), que não leem estas rotas.

import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { isDev, type User } from '../auth/store';
import type { MetaPackOptions } from '../config';
import type { DB } from '../db';
import { fail } from '../errors';
import { localParts, type MetaPackRunner } from './schedule';
import { getMetaPack, listMetaPacks } from './store';

interface Deps {
  db: DB;
  user: (req: FastifyRequest) => User | null;
  options: MetaPackOptions;
  runner: MetaPackRunner;
  now?: () => number;
}

/** O header da senha do pacote. */
export const TOKEN_HEADER = 'x-meta-pack-token';

const digest = (s: string) => createHash('sha256').update(s).digest();

export function registerMetaPackRoutes(app: FastifyInstance, { db, user, options, runner, now = Date.now }: Deps) {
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

  app.post('/api/meta-pack/run', async (req, reply) => {
    const me = user(req);
    if (!me) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    if (!isDev(me.role)) return reply.code(403).send(fail('devOnly', 'Só para o perfil Dev.'));
    const id = localParts(new Date(now()), options.schedule.timeZone).date;
    if (!runner.start(id)) return reply.code(409).send(fail('packRunning', 'Já há um pacote sendo gerado.'));
    return reply.code(202).send({ id });
  });
}
