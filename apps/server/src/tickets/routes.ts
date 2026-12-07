// Rotas dos ingressos dos torneios: as lojas de ingressos de quem organiza, o aviso da loja (webhook do
// Shopify), o ingresso de quem vê o torneio (resgate por código) e, para o organizador, os
// ingressos vendidos e a lista de convidados. A trava da inscrição e do lobby fica em tournaments/routes.ts.

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { accountOwnerKey, emailVerified, getUser, isAdmin, type User, userByVerifiedEmail } from '../auth/store';
import { ensurePlayer } from '../stats/store';
import type { DB } from '../db';
import { fail, type PlayerError } from '../errors';
import { noNotifier, type Notifier } from '../push/routes';
import { pushText } from '../push/messages';
import { getTournament, listJudges, listPlayers, managesTournament, type Tournament, unregisterPlayer } from '../tournaments/store';
import {
  decidePix,
  getPixPayment,
  listPixPayments,
  MAX_RECEIPT_BYTES,
  parsePixKey,
  pixReceipt,
  readReceipt,
  submitPix,
} from './pix';
import { buyUrl, normalizeDomain, parseOrder, parseRefund, signAccount, verifyAccount, verifyShopifyHmac } from './shopify';
import {
  addGuests,
  canOrganize,
  claimByEmail,
  countGuests,
  createStore,
  deleteStore,
  formatCode,
  getStore,
  listGuests,
  listStores,
  listTickets,
  MAX_GUESTS,
  MAX_STORES_PER_OWNER,
  parseEmailList,
  publicStore,
  recordPaidOrder,
  redeemCode,
  removeGuest,
  reseatAfterRevoke,
  revokedEntrants,
  type Revoked,
  revokeOrder,
  revokeRefund,
  spareTickets,
  storeTournaments,
  type StoreInput,
  ticketAccess,
  touchStore,
  updateStore,
} from './store';

interface Deps {
  db: DB;
  user: (req: FastifyRequest) => User | null;
  /** Tarefas depois do login: aqui entram os ingressos comprados com o e-mail da conta. */
  afterLogin?: Array<(user: User) => Promise<void>>;
  /** Notificações no celular: o organizador e os Judges sabem do ingresso reembolsado depois do início. */
  notifier?: Notifier;
  now?: () => number;
}

/** Avisos da loja: os que mexem nos ingressos (os outros são aceitos e ignorados). */
export const TICKET_TOPICS = ['orders/paid', 'orders/cancelled', 'refunds/create'] as const;
/** Tamanho máximo de um aviso (um pedido grande passa de 100 KB). */
const WEBHOOK_BODY_LIMIT = 2 * 1024 * 1024;
/** Tentativas de resgate por código, por conta: 8 a cada 10 minutos. */
export const REDEEM_ATTEMPTS = 8;
export const REDEEM_WINDOW_MS = 10 * 60_000;

/** O que o torneio mostra a todos sobre o ingresso (null = torneio sem ingresso). */
export function publicTicket(db: DB, t: Tournament) {
  if (!t.ticketed) return null;
  const store = getStore(db, t.ticketStoreId);
  return {
    /** Nome do produto na loja (null = ainda não se sabe, ou torneio só com lista de convidados). */
    title: t.ticketTitle,
    /** Página do produto na loja. */
    url: t.ticketUrl,
    store: store?.name ?? null,
    /** Dá para comprar pelo site (loja e produto definidos). */
    online: Boolean(store && t.ticketVariantId),
    /** Ingresso pago por Pix e conferido pelo organizador (a chave só vai para quem está logado: ver myTicket). */
    pix: t.ticketPixKey ? { price: t.ticketPixPrice } : null,
  };
}

/** O ingresso de quem pede, no torneio com ingresso (null = torneio sem ingresso). */
export function myTicket(db: DB, t: Tournament, u: User | null) {
  if (!t.ticketed) return null;
  const store = getStore(db, t.ticketStoreId);
  const access = u ? ticketAccess(db, t, u.id) : { guest: false, pix: false, organizer: false, ticket: null, has: false };
  const pay = u ? getPixPayment(db, t.id, u.id) : null;
  return {
    /** Pode se inscrever e abrir o lobby: tem ingresso ou está na lista de convidados. */
    has: access.has,
    guest: access.guest,
    /** É quem criou o torneio: joga sem ingresso. */
    organizer: access.organizer,
    /** Códigos dos ingressos que a conta comprou a mais, para repassar. */
    spare: u ? spareTickets(db, t, u.id).map((k) => formatCode(k.code)) : [],
    /** Link de compra que já leva a conta (null = sem login, ou torneio sem loja). */
    buyUrl: u && store && t.ticketVariantId ? buyUrl(store.domain, t.ticketVariantId, signAccount(store.linkKey, u.id)) : null,
    /** Torneio com ingresso por Pix, para quem está logado: a chave que recebe (null = o ingresso não é por Pix). */
    pixKey: u && t.ticketPixKey ? t.ticketPixKey : null,
    /** O pagamento por Pix de quem pede (também depois de o torneio deixar de ser por Pix: o aprovado continua valendo). */
    pix: pay ? { status: pay.status, prizeKey: pay.prizeKey, note: pay.note, sentAt: pay.sentAt, decidedAt: pay.decidedAt } : null,
  };
}

/** Lê o formulário de uma loja. O segredo vazio não mexe no que já está gravado. */
function parseStore(b: { name?: unknown; domain?: unknown; secret?: unknown } | undefined): StoreInput | PlayerError {
  if (!b || typeof b !== 'object') return fail('invalidBody', 'Corpo inválido.');
  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (name.length < 2) return fail('ticketStoreNameRequired', 'Dê um nome à loja.');
  const domain = normalizeDomain(b.domain);
  if (!domain) return fail('ticketStoreDomainInvalid', 'Informe o endereço da loja (ex.: sualoja.com.br ou sualoja.myshopify.com).');
  const secret = typeof b.secret === 'string' ? b.secret.trim() : '';
  if (secret && (secret.length < 8 || secret.length > 200)) return fail('ticketStoreSecretInvalid', 'O segredo dos avisos não parece certo: copie-o da página de webhooks do Shopify.');
  return { name, domain, ...(secret ? { secret } : {}) };
}

export function registerTicketRoutes(app: FastifyInstance, { db, user, afterLogin, notifier = noNotifier, now = Date.now }: Deps) {
  const nowIso = () => new Date(now()).toISOString();

  // Quem comprou antes de ter conta (ou com o e-mail que acabou de confirmar) recebe os ingressos no login.
  afterLogin?.push(async (u) => {
    if (u.email && emailVerified(db, u.id)) claimByEmail(db, u.id, u.email);
  });

  const account = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const u = user(req);
    if (!u) void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    return u;
  };

  // ------------------------------------------------------------------ lojas de ingressos

  const storeOut = (id: string) => {
    const s = getStore(db, id)!;
    return { ...publicStore(s), webhookPath: `/api/tickets/shopify/${s.id}`, tournaments: storeTournaments(db, s.id) };
  };
  /** A loja da conta logada (ou de qualquer um, para quem administra), ou responde 401/403/404. */
  const ownStore = (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const me = account(req, reply);
    if (!me) return null;
    const s = getStore(db, req.params.id);
    if (!s || (s.ownerId !== me.id && !isAdmin(me.role))) {
      void reply.code(404).send(fail('ticketStoreNotFound', 'Loja de ingressos não encontrada.'));
      return null;
    }
    return s;
  };

  /** As lojas de ingressos de quem organiza, com o caminho do aviso de cada uma e os avisos a criar na loja. */
  app.get('/api/ticket-stores', async (req, reply) => {
    const me = account(req, reply);
    if (!me) return reply;
    return { stores: listStores(db, me.id).map((s) => storeOut(s.id)), canCreate: canOrganize(me), topics: TICKET_TOPICS };
  });

  app.post<{ Body: { name?: unknown; domain?: unknown; secret?: unknown } }>('/api/ticket-stores', async (req, reply) => {
    const me = account(req, reply);
    if (!me) return reply;
    if (!canOrganize(me)) return reply.code(403).send(fail('ticketStoreForbidden', 'Só quem organiza torneios cadastra lojas de ingressos.'));
    if (listStores(db, me.id).length >= MAX_STORES_PER_OWNER) {
      return reply.code(409).send(fail('ticketStoreLimit', `Cada organizador tem até ${MAX_STORES_PER_OWNER} lojas de ingressos.`, { max: MAX_STORES_PER_OWNER }));
    }
    const input = parseStore(req.body);
    if ('error' in input) return reply.code(400).send(input);
    const s = createStore(db, me.id, input);
    app.log.info(`ingressos: loja ${s.id} criada por ${me.id} (${s.domain})`);
    return reply.code(201).send(storeOut(s.id));
  });

  app.put<{ Params: { id: string }; Body: { name?: unknown; domain?: unknown; secret?: unknown } }>('/api/ticket-stores/:id', async (req, reply) => {
    const s = ownStore(req, reply);
    if (!s) return reply;
    const input = parseStore(req.body);
    if ('error' in input) return reply.code(400).send(input);
    updateStore(db, s.id, input);
    return storeOut(s.id);
  });

  app.delete<{ Params: { id: string } }>('/api/ticket-stores/:id', async (req, reply) => {
    const s = ownStore(req, reply);
    if (!s) return reply;
    const n = storeTournaments(db, s.id);
    if (n) return reply.code(409).send(fail('ticketStoreInUse', `Esta loja é a dos ingressos de ${n} torneio(s): tire-a deles antes de apagar.`, { n }));
    deleteStore(db, s.id);
    return reply.code(204).send();
  });

  // ------------------------------------------------------------------ aviso da loja (webhook do Shopify)

  /**
   * Ingressos que deixaram de valer (a conta não tem outro jeito de entrar). Antes do início, a inscrição feita com
   * eles cai. Depois, o jogador continua na chave (tirá-lo mexe nos pareamentos): ele aparece marcado para o
   * organizador e os Judges, que recebem um aviso para decidir.
   */
  const afterRevoke = (revoked: Revoked[]) => {
    for (const r of revoked) {
      if (!r.holderId || !r.tournamentId) continue;
      const t = getTournament(db, r.tournamentId);
      if (!t) continue;
      if (t.status === 'registration') {
        if (!reseatAfterRevoke(db, t, r.holderId) && unregisterPlayer(db, t.id, r.holderId)) {
          app.log.info(`torneio ${t.id}: inscrição de ${r.holderId} cancelada (ingresso reembolsado ou pedido cancelado)`);
        }
      } else if (t.status === 'running' && revokedEntrants(db, t).includes(r.holderId)) {
        const name = listPlayers(db, t.id).find((p) => p.userId === r.holderId)?.name ?? '?';
        app.log.info(`torneio ${t.id}: ingresso de ${r.holderId} reembolsado depois do início; o organizador decide`);
        const to = [...new Set([t.organizerId, ...listJudges(db, t.id).map((j) => j.userId)])];
        void notifier.notify(
          { userIds: to },
          {
            category: 'tournaments',
            text: (locale) => ({ title: t.name, body: pushText(locale, 'ticketRevokedBody', { name }) }),
            tag: `tour-${t.id}-ticket`,
            url: `/?torneio=${encodeURIComponent(t.id)}`,
            ttl: 6 * 3_600,
            urgency: 'high',
          },
        );
      }
    }
  };

  // O corpo chega cru (a assinatura é do texto exato que a loja mandou), só nesta rota.
  void app.register(async (scope) => {
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser('*', { parseAs: 'buffer', bodyLimit: WEBHOOK_BODY_LIMIT }, (_req, body, done) => done(null, body));

    /**
     * Aviso da loja. Assinatura errada: 401. Com a assinatura certa a resposta é sempre 200 (senão o Shopify
     * reenvia por horas): pedido pago vira ingresso, pedido cancelado e reembolso tiram o ingresso, e o resto
     * (inclusive a "notificação de teste" do Shopify) só marca que a loja está ligada.
     */
    scope.post<{ Params: { storeId: string } }>('/api/tickets/shopify/:storeId', async (req, reply) => {
      const store = getStore(db, req.params.storeId);
      if (!store?.secret) return reply.code(404).send({ error: 'Não encontrado' });
      const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!verifyShopifyHmac(store.secret, raw, req.headers['x-shopify-hmac-sha256'])) return reply.code(401).send({ error: 'Assinatura inválida.' });
      const topic = String(req.headers['x-shopify-topic'] ?? '').toLowerCase();
      const at = nowIso();
      touchStore(db, store.id, topic || '?', at);
      let body: unknown;
      try {
        body = JSON.parse(raw.toString('utf8'));
      } catch {
        return { ok: true, ignored: 'json' };
      }
      if (topic === 'orders/paid') {
        const order = parseOrder(body);
        if (!order) return { ok: true, ignored: 'order' };
        // De quem é: a conta do código levado pelo link de compra; sem ele, a conta com o e-mail do pedido.
        const linked = verifyAccount(store.linkKey, order.accountToken);
        const buyer = (linked && getUser(db, linked)?.id) || (order.email ? userByVerifiedEmail(db, order.email)?.id : null) || null;
        const created = recordPaidOrder(db, store.id, order, buyer, at);
        req.log.info({ store: store.id, order: order.orderName, created, matched: Boolean(buyer), linked: Boolean(linked) }, 'ingressos: pedido pago');
        return { ok: true, tickets: created };
      }
      if (topic === 'orders/cancelled') {
        const order = parseOrder(body);
        if (!order) return { ok: true, ignored: 'order' };
        const revoked = revokeOrder(db, store.id, order.orderId, at);
        afterRevoke(revoked);
        req.log.info({ store: store.id, order: order.orderName, revoked: revoked.length }, 'ingressos: pedido cancelado');
        return { ok: true, revoked: revoked.length };
      }
      if (topic === 'refunds/create') {
        const refund = parseRefund(body);
        if (!refund) return { ok: true, ignored: 'refund' };
        const revoked = revokeRefund(db, store.id, refund, at);
        afterRevoke(revoked);
        req.log.info({ store: store.id, order: refund.orderId, revoked: revoked.length }, 'ingressos: reembolso');
        return { ok: true, revoked: revoked.length };
      }
      return { ok: true, ignored: 'topic' };
    });
  });

  // ------------------------------------------------------------------ o ingresso de quem vê o torneio

  /** Tentativas de resgate por conta (em memória: o limite só segura quem tenta adivinhar pedidos e códigos). */
  const attempts = new Map<string, number[]>();
  const tooMany = (userId: string): boolean => {
    const since = now() - REDEEM_WINDOW_MS;
    const recent = (attempts.get(userId) ?? []).filter((at) => at > since);
    if (recent.length >= REDEEM_ATTEMPTS) {
      attempts.set(userId, recent);
      return true;
    }
    recent.push(now());
    attempts.set(userId, recent);
    if (attempts.size > 5_000) for (const [k, v] of attempts) if (!v.some((at) => at > since)) attempts.delete(k);
    return false;
  };

  /** O torneio com ingresso e a conta logada, ou responde 401/404/409. */
  const ticketed = (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply): { t: Tournament; me: User } | null => {
    const me = account(req, reply);
    if (!me) return null;
    const t = getTournament(db, req.params.id);
    if (!t) void reply.code(404).send(fail('tourNotFound', 'Torneio não encontrado.'));
    else if (!t.ticketed) void reply.code(409).send(fail('ticketNotRequired', 'Este torneio não exige ingresso.'));
    else return { t, me };
    return null;
  };

  /** O ingresso de quem pede (a página consulta enquanto espera a compra ser confirmada pela loja). */
  app.get<{ Params: { id: string } }>('/api/tournaments/:id/ticket', async (req, reply) => {
    const t = getTournament(db, req.params.id);
    if (!t) return reply.code(404).send(fail('tourNotFound', 'Torneio não encontrado.'));
    return { ticket: publicTicket(db, t), myTicket: myTicket(db, t, user(req)) };
  });

  /** "Tenho um código": o ingresso que alguém comprou a mais e repassou. */
  app.post<{ Params: { id: string }; Body: { code?: unknown } }>('/api/tournaments/:id/ticket/redeem', async (req, reply) => {
    const found = ticketed(req, reply);
    if (!found) return reply;
    const { t, me } = found;
    if (tooMany(me.id)) return reply.code(429).send(fail('ticketTooManyAttempts', 'Muitas tentativas. Espere alguns minutos e tente de novo.'));
    const r = redeemCode(db, t, me.id, typeof req.body?.code === 'string' ? req.body.code : '');
    if (r === 'have') return reply.code(409).send(fail('ticketAlreadyHave', 'Você já tem ingresso para este torneio: passe o código para outra pessoa.'));
    if (r === 'invalid') return reply.code(404).send(fail('ticketCodeInvalid', 'Código inválido ou já usado.'));
    return { ticket: publicTicket(db, t), myTicket: myTicket(db, t, me) };
  });

  /**
   * Ingresso por Pix: o jogador manda o comprovante e a chave Pix dele (para receber um prêmio). Sem pagamento, ou com o
   * recusado, o comprovante é obrigatório; esperando o organizador, troca o comprovante ou só a chave; aprovado, só a chave.
   */
  app.post<{ Params: { id: string }; Body: { receipt?: unknown; prizeKey?: unknown } }>(
    '/api/tournaments/:id/ticket/pix',
    { bodyLimit: Math.ceil(MAX_RECEIPT_BYTES / 3) * 4 + 64 * 1024 },
    async (req, reply) => {
      const found = ticketed(req, reply);
      if (!found) return reply;
      const { t, me } = found;
      const before = getPixPayment(db, t.id, me.id);
      // O torneio que deixou de ser por Pix (ou acabou) só deixa trocar a chave de quem já pagou.
      if ((!t.ticketPixKey || t.status === 'finished') && !before) return reply.code(409).send(fail('pixNotAccepted', 'Este torneio não recebe pagamento por Pix.'));
      const prizeKey = parsePixKey(req.body?.prizeKey);
      if (!prizeKey) return reply.code(400).send(fail('pixPrizeKeyRequired', 'Informe a sua chave Pix, para receber o prêmio se você for premiado.'));
      const raw = req.body?.receipt;
      let receipt = null;
      if (raw !== undefined && raw !== null && raw !== '' && before?.status !== 'approved') {
        if (!t.ticketPixKey || t.status === 'finished') return reply.code(409).send(fail('pixNotAccepted', 'Este torneio não recebe pagamento por Pix.'));
        const r = readReceipt(raw);
        if ('error' in r) {
          const { code, ...body } = r;
          return reply.code(code).send(body);
        }
        receipt = r;
      }
      if (submitPix(db, t.id, me.id, prizeKey, receipt, nowIso()) === 'receiptRequired') {
        return reply.code(400).send(fail('pixReceiptRequired', 'Anexe o comprovante do Pix.'));
      }
      if (receipt) {
        // O pagamento chega antes da inscrição: o organizador vê o apelido público do perfil (criado agora, se faltar).
        const name = ensurePlayer(db, accountOwnerKey(me.id)).name;
        app.log.info(`torneio ${t.id}: comprovante de Pix enviado por ${me.id}`);
        void notifier.notify(
          { userIds: [t.organizerId] },
          {
            category: 'tournaments',
            text: (locale) => ({ title: t.name, body: pushText(locale, 'pixReceiptBody', { name }) }),
            tag: `tour-${t.id}-pix`,
            url: `/?torneio=${encodeURIComponent(t.id)}`,
            ttl: 24 * 3_600,
          },
        );
      }
      return { ticket: publicTicket(db, t), myTicket: myTicket(db, t, me) };
    },
  );

  // ------------------------------------------------------------------ organizador: vendidos e convidados

  const managed = (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply): { t: Tournament; me: User } | null => {
    const me = account(req, reply);
    if (!me) return null;
    const t = getTournament(db, req.params.id);
    if (!t) void reply.code(404).send(fail('tourNotFound', 'Torneio não encontrado.'));
    else if (!managesTournament(t, me)) void reply.code(403).send(fail('tourManageForbidden', 'Só o organizador do torneio (ou um admin) pode fazer isso.'));
    else return { t, me };
    return null;
  };

  const adminView = (t: Tournament) => {
    const tickets = listTickets(db, t);
    const count = (state: string) => tickets.filter((k) => k.state === state).length;
    const store = getStore(db, t.ticketStoreId);
    return {
      store: store ? { id: store.id, name: store.name, hasSecret: store.hasSecret, lastEventAt: store.lastEventAt } : null,
      /** Vendidos (sem os reembolsados), já usados numa inscrição daqui, com dono e ainda sem dono. */
      counts: { sold: tickets.filter((k) => k.state !== 'revoked').length, used: count('used'), held: count('held'), spare: count('spare'), revoked: count('revoked') },
      tickets: tickets.map((k) => ({ ...k, code: k.code ? formatCode(k.code) : null })),
      /** Ingresso por Pix: a chave que recebe, o valor (centavos) e os pagamentos, com o comprovante e a chave de cada jogador. */
      pix: t.ticketPixKey ? { key: t.ticketPixKey, price: t.ticketPixPrice } : null,
      pixPayments: listPixPayments(db, t.id).map((p) => ({
        userId: p.userId,
        name: p.name,
        status: p.status,
        prizeKey: p.prizeKey,
        note: p.note,
        sentAt: p.sentAt,
        decidedAt: p.decidedAt,
        registered: p.registered,
        receiptUrl: p.hasReceipt ? `/api/tournaments/${encodeURIComponent(t.id)}/pix/${encodeURIComponent(p.userId)}/receipt` : null,
        receiptPdf: p.receiptType === 'application/pdf',
      })),
      guests: listGuests(db, t.id),
      maxGuests: MAX_GUESTS,
      /** Inscritos com o ingresso reembolsado depois do início: continuam na chave até o organizador decidir. */
      revokedPlayers: (() => {
        const ids = new Set(revokedEntrants(db, t));
        return listPlayers(db, t.id)
          .filter((p) => ids.has(p.userId))
          .map((p) => ({ userId: p.userId, name: p.name, dropped: p.dropped }));
      })(),
    };
  };

  /** Para quem gerencia: os ingressos do produto do torneio e a lista de convidados. */
  app.get<{ Params: { id: string } }>('/api/tournaments/:id/tickets', async (req, reply) => {
    const found = managed(req, reply);
    return found ? adminView(found.t) : reply;
  });

  /** Põe e-mails na lista de convidados (texto colado: um por linha, ou separados por vírgula). */
  app.put<{ Params: { id: string }; Body: { emails?: unknown } }>('/api/tournaments/:id/guests', async (req, reply) => {
    const found = managed(req, reply);
    if (!found) return reply;
    const { t, me } = found;
    const emails = parseEmailList(req.body?.emails);
    if (!emails.length) return reply.code(400).send(fail('guestEmailsRequired', 'Informe pelo menos um e-mail válido.'));
    if (countGuests(db, t.id) + emails.length > MAX_GUESTS) return reply.code(409).send(fail('guestLimit', `A lista de convidados tem até ${MAX_GUESTS} e-mails.`, { max: MAX_GUESTS }));
    const added = addGuests(db, t.id, emails, me.id, nowIso());
    app.log.info(`torneio ${t.id}: ${added} convidado(s) incluído(s) por ${me.id}`);
    return adminView(t);
  });

  // ------------------------------------------------------------------ organizador: pagamentos por Pix

  /**
   * O comprovante de um pagamento, só para quem gerencia. A foto abre no navegador (numa página isolada: nada do que
   * vem nela roda no site); o PDF é baixado.
   */
  app.get<{ Params: { id: string; userId: string } }>('/api/tournaments/:id/pix/:userId/receipt', async (req, reply) => {
    const found = managed(req, reply);
    if (!found) return reply;
    const r = pixReceipt(db, found.t.id, req.params.userId);
    if (!r) return reply.code(404).send(fail('pixNotFound', 'Pagamento não encontrado.'));
    const pdf = r.type === 'application/pdf';
    return reply
      .header('Content-Type', r.type)
      .header('Cache-Control', 'private, no-store')
      .header('X-Content-Type-Options', 'nosniff')
      .header('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
      .header('Content-Disposition', `${pdf ? 'attachment' : 'inline'}; filename="comprovante-pix.${pdf ? 'pdf' : r.type.split('/')[1]}"`)
      .send(Buffer.from(r.data));
  });

  /**
   * Aprova o pagamento (a conta pode se inscrever e abrir o lobby) ou o recusa, com o motivo (o jogador manda outro
   * comprovante). Recusar o já aprovado só antes do início: a inscrição feita com ele cai. Depois do início, o
   * organizador tira o jogador do torneio, se for o caso.
   */
  app.post<{ Params: { id: string; userId: string }; Body: { approve?: unknown; note?: unknown } }>(
    '/api/tournaments/:id/pix/:userId',
    async (req, reply) => {
      const found = managed(req, reply);
      if (!found) return reply;
      const { t, me } = found;
      const userId = req.params.userId;
      const cur = getPixPayment(db, t.id, userId);
      if (!cur) return reply.code(404).send(fail('pixNotFound', 'Pagamento não encontrado.'));
      const approve = req.body?.approve === true;
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().replace(/\s+/g, ' ').slice(0, 300) || null : null;
      if (!approve && cur.status === 'approved' && t.status !== 'registration') {
        return reply.code(409).send(fail('pixApprovedStarted', 'O torneio já começou: tire o jogador do torneio, se for o caso.'));
      }
      decidePix(db, t.id, userId, approve ? 'approved' : 'rejected', note, me.id, nowIso());
      app.log.info(`torneio ${t.id}: pagamento por Pix de ${userId} ${approve ? 'aprovado' : 'recusado'} por ${me.id}`);
      // Recusado depois de aprovado, antes do início: sem outro jeito de entrar, a inscrição cai.
      if (!approve && cur.status === 'approved' && !ticketAccess(db, t, userId).has && unregisterPlayer(db, t.id, userId)) {
        app.log.info(`torneio ${t.id}: inscrição de ${userId} cancelada (pagamento por Pix recusado)`);
      }
      if (cur.status !== (approve ? 'approved' : 'rejected') || !approve) {
        void notifier.notify(
          { userIds: [userId] },
          {
            category: 'tournaments',
            text: (locale) => ({
              title: t.name,
              body: approve ? pushText(locale, 'pixApprovedBody') : pushText(locale, note ? 'pixRejectedNoteBody' : 'pixRejectedBody', { note: note ?? '' }),
            }),
            tag: `tour-${t.id}-pix`,
            url: `/?torneio=${encodeURIComponent(t.id)}`,
            ttl: 24 * 3_600,
          },
        );
      }
      return adminView(getTournament(db, t.id)!);
    },
  );

  /** Tira um e-mail da lista de convidados (quem já se inscreveu continua inscrito: o organizador o tira à mão). */
  app.delete<{ Params: { id: string }; Querystring: { email?: string } }>('/api/tournaments/:id/guests', async (req, reply) => {
    const found = managed(req, reply);
    if (!found) return reply;
    if (!removeGuest(db, found.t.id, String(req.query.email ?? ''))) return reply.code(404).send(fail('guestNotFound', 'Esse e-mail não está na lista.'));
    return adminView(found.t);
  });
}
