// Rotas do apoio ao projeto: o que o modal "Apoiar" mostra, a lista de Apoiadores,
// o webhook da plataforma de apoio (Ko-fi), a consulta usada pela homologação e o
// plano dado à mão pelo admin.

import { timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  applySupporterPayment,
  getUser,
  isAdmin,
  setSupporter,
  setSupporterPublic,
  type User,
  userByVerifiedEmail,
} from '../auth/store';
import type { SupportOptions } from '../config';
import type { DB } from '../db';
import { fail, isPlayerError, type PlayerError } from '../errors';
import { type ApoiaseOptions, apoiaseAccounts, syncApoiase } from './apoiase';
import { getTournament, listPlayers } from '../tournaments/store';
import { pixPayload } from './pix';
import { isPotMonth, payoutPlan, POT_LOW_PLAYERS, POT_MIN_PLAYERS, POT_TOP4_FROM, type PotLedger, potLedger, potLedgers, potMonth, potRollover, potTournamentId } from './pot';
import {
  createSponsor,
  deleteSponsor,
  getSponsor,
  imageType,
  listSponsors,
  MAX_LOGO_BYTES,
  type Placement,
  PLACEMENTS,
  publicSponsor,
  setSponsorLogo,
  type SponsorInput,
  sponsorLogo,
  updateSponsor,
} from './sponsors';
import { isSupporterTier, POT_PER_ALMIRANTE, SUPPORTER_TIERS, type SupporterTier, TIER_INFO, tierFromPayment, tierRank } from './tiers';

interface Deps {
  db: DB;
  user: (req: FastifyRequest) => User | null;
  options: SupportOptions;
  /** Tarefas depois do login: aqui entra a consulta à Apoia.se. */
  afterLogin?: Array<(user: User) => Promise<void>>;
  /** Testes: fetch da API da Apoia.se e relógio. */
  fetchImpl?: typeof fetch;
  now?: () => number;
  /** De quantas em quantas horas reconsultar quem tem plano da Apoia.se (0 = nunca; os testes chamam `apoiaseSyncAll`). */
  syncHours?: number;
}

/**
 * APOIASE_SYNC: de quantas em quantas horas o servidor reconsulta, na Apoia.se, quem tem
 * plano de lá (padrão 6). "off" desliga. Nunca roda nos testes.
 */
export function apoiaseSyncHours(env = process.env): number {
  if (/^(off|0|false|no)$/i.test(env.APOIASE_SYNC ?? '') || env.NODE_ENV === 'test' || env.VITEST) return 0;
  const hours = Number(env.APOIASE_SYNC ?? 6);
  return Number.isFinite(hours) && hours > 0 ? hours : 6;
}

/** Espera entre uma consulta e outra na rodada periódica (não sobrecarregar a API deles). */
const SYNC_GAP_MS = 1_000;
/** Intervalo mínimo entre dois "Já apoio: verificar" da mesma conta. */
const MANUAL_SYNC_MS = 30_000;

/** Valores sugeridos do café (o primeiro, sem valor, deixa quem paga digitar). */
export const COFFEE_AMOUNTS = [null, 5, 10, 25] as const;

/** Comparação de tokens em tempo constante. */
export function sameToken(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** O apoio está configurado (pelo menos um jeito de apoiar): o item "Apoiar" aparece no site. */
export const supportEnabled = (o: SupportOptions | undefined) => Boolean(o && ((o.pixKey && o.pixName && o.pixCity) || o.coffeeUrl || o.monthlyUrl));

/** Plano de quem está ativo agora, por plano (contagem). */
function activeCounts(db: DB): Record<SupporterTier, number> {
  const rows = db
    .prepare(
      `SELECT supporter_tier AS tier, COUNT(*) AS n FROM users
       WHERE supporter_tier IS NOT NULL AND (supporter_until IS NULL OR supporter_until > ?)
       GROUP BY supporter_tier`,
    )
    .all(new Date().toISOString()) as Array<{ tier: string; n: number }>;
  const out = Object.fromEntries(SUPPORTER_TIERS.map((t) => [t, 0])) as Record<SupporterTier, number>;
  for (const r of rows) if (isSupporterTier(r.tier)) out[r.tier] = Number(r.n);
  return out;
}

/** Data "AAAA-MM-DD" (fim do dia, horário de Brasília; `startOfDay` = início) ou ISO completo. */
function parseUntil(v: unknown, startOfDay = false): string | null | 'invalid' {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string') return 'invalid';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T${startOfDay ? '00:00:00' : '23:59:59'}-03:00`) : new Date(v);
  return Number.isNaN(d.getTime()) ? 'invalid' : d.toISOString();
}

type SponsorBody = { name?: unknown; url?: unknown; offer?: unknown; placements?: unknown; startsAt?: unknown; endsAt?: unknown; sort?: unknown };

function parseSponsor(b: SponsorBody | undefined): SponsorInput | PlayerError {
  if (!b || typeof b !== 'object') return fail('invalidBody', 'Corpo inválido.');
  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (name.length < 2) return fail('sponsorNameRequired', 'Dê o nome da loja.');
  const url = typeof b.url === 'string' && b.url.trim() ? b.url.trim().slice(0, 300) : null;
  if (url && !/^https?:\/\/[^\s]+$/i.test(url)) return fail('sponsorUrlInvalid', 'O link precisa começar com http:// ou https://.');
  const offer = typeof b.offer === 'string' && b.offer.trim() ? b.offer.trim().replace(/\s+/g, ' ').slice(0, 160) : null;
  const placements = Array.isArray(b.placements) ? PLACEMENTS.filter((p) => (b.placements as unknown[]).includes(p)) : (['tournaments'] as Placement[]);
  if (!placements.length) return fail('sponsorPlacementRequired', 'Escolha onde a loja aparece.');
  const startsAt = parseUntil(b.startsAt, true);
  const endsAt = parseUntil(b.endsAt);
  if (startsAt === 'invalid' || endsAt === 'invalid') return fail('invalidDate', 'Data inválida.');
  if (startsAt && endsAt && endsAt <= startsAt) return fail('sponsorEndBeforeStart', 'O fim precisa ser depois do início.');
  const sort = Number.isInteger(Number(b.sort)) ? Math.max(-999, Math.min(999, Number(b.sort))) : 0;
  return { name, url, offer, placements, startsAt, endsAt, sort };
}

export function registerSupportRoutes(app: FastifyInstance, { db, user, options, afterLogin, fetchImpl, now = Date.now, syncHours = 0 }: Deps) {
  // O Ko-fi manda o webhook como formulário (campo `data` com o JSON); o OAuth dos parceiros usa o mesmo parser.
  if (!app.hasContentTypeParser('application/x-www-form-urlencoded')) {
    app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 64 * 1024 }, (_req, body, done) => {
      done(null, Object.fromEntries(new URLSearchParams(String(body))));
    });
  }

  const pix = (() => {
    const { pixKey, pixName, pixCity } = options;
    if (!pixKey || !pixName || !pixCity) return null;
    try {
      return {
        key: pixKey,
        name: pixName,
        city: pixCity,
        codes: COFFEE_AMOUNTS.map((amount) => ({ amount, code: pixPayload({ key: pixKey, name: pixName, city: pixCity, amount, message: 'GumGum Fight' }) })),
      };
    } catch (e) {
      app.log.error(e, 'Pix do apoio: chave, nome ou cidade inválidos');
      return null;
    }
  })();

  // ---------------------------------------------------------------- Apoia.se

  const apoiase: ApoiaseOptions | null =
    options.apoiaseKey && options.apoiaseSecret
      ? { apiKey: options.apoiaseKey, apiSecret: options.apoiaseSecret, apiUrl: options.apoiaseUrl ?? 'https://api.apoia.se', fetchImpl }
      : null;

  if (apoiase) {
    // No login: quem apoia na Apoia.se com o e-mail da conta já entra com o plano.
    afterLogin?.push(async (u) => {
      await syncApoiase(db, u.id, apoiase, now());
    });

    /** Rodada periódica: renova o plano de quem continua pagando (quem parou, vence sozinho no dia 10). */
    let running = false;
    const syncAll = async () => {
      if (running) return { checked: 0, applied: 0 };
      running = true;
      let checked = 0;
      let applied = 0;
      try {
        for (const id of apoiaseAccounts(db, now())) {
          try {
            if ((await syncApoiase(db, id, apoiase, now())).applied) applied++;
            checked++;
          } catch (e) {
            app.log.warn({ err: e }, 'Apoia.se: consulta falhou');
          }
          if (syncHours > 0) await new Promise((r) => setTimeout(r, SYNC_GAP_MS));
        }
      } finally {
        running = false;
      }
      if (checked) app.log.info(`Apoia.se: ${checked} apoio(s) conferido(s), ${applied} plano(s) atualizado(s)`);
      return { checked, applied };
    };
    app.decorate('apoiaseSyncAll', syncAll);
    if (syncHours > 0) {
      const timer = setInterval(() => void syncAll(), syncHours * 3_600_000);
      timer.unref?.();
      app.addHook('onClose', async () => clearInterval(timer));
    }
  }

  const lastManual = new Map<string, number>();
  /** "Já apoio na Apoia.se: verificar": consulta agora o apoio da conta logada. */
  app.post('/api/support/apoiase/sync', async (req, reply) => {
    const u = user(req);
    if (!u) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    if (!apoiase) return reply.code(404).send(fail('notFound', 'Não encontrado'));
    const last = lastManual.get(u.id) ?? 0;
    if (now() - last < MANUAL_SYNC_MS) {
      return reply.code(429).send(fail('apoiaseTooSoon', 'Espere alguns segundos para verificar de novo.'));
    }
    lastManual.set(u.id, now());
    try {
      const r = await syncApoiase(db, u.id, apoiase, now());
      if (!r.status) return reply.code(409).send(fail('apoiaseUnverifiedEmail', 'O Google não confirmou o e-mail desta conta.'));
      return {
        isBacker: r.status.isBacker,
        isPaidThisMonth: r.status.isPaidThisMonth,
        tier: r.user?.supporterTier ?? null,
        until: r.user?.supporterUntil ?? null,
      };
    } catch (e) {
      req.log.warn({ err: e }, 'Apoia.se: consulta falhou');
      return reply.code(502).send(fail('apoiaseUnavailable', 'Não deu para consultar a Apoia.se agora. Tente de novo mais tarde.'));
    }
  });

  /** Tudo o que o modal "Apoiar o projeto" mostra. */
  app.get('/api/support', async (req) => {
    const counts = activeCounts(db);
    const u = user(req);
    return {
      enabled: supportEnabled(options),
      pix,
      coffeeUrl: options.coffeeUrl ?? null,
      monthlyUrl: options.monthlyUrl ?? null,
      contactUrl: options.contactUrl ?? null,
      /** O plano mensal vem da Apoia.se pelo e-mail da conta (o modal mostra "Já apoio: verificar"). */
      apoiase: Boolean(apoiase),
      goal: options.goalBrl ?? null,
      /** Soma mensal dos planos ativos (estimativa do que já está coberto). */
      covered: SUPPORTER_TIERS.reduce((sum, t) => sum + counts[t] * TIER_INFO[t].price, 0),
      supporters: SUPPORTER_TIERS.reduce((sum, t) => sum + counts[t], 0),
      tiers: SUPPORTER_TIERS.map((t) => TIER_INFO[t]),
      me: u ? { tier: u.supporterTier, until: u.supporterUntil, source: u.supporterSource, public: u.supporterPublic } : null,
    };
  });

  /** Lista pública de Apoiadores: só quem aceitou aparecer, com o nome público (do perfil), Almirantes primeiro. */
  app.get('/api/support/supporters', async () => {
    const rows = db
      .prepare(
        `SELECT u.supporter_tier AS tier, p.name AS name FROM users u
         JOIN players p ON p.owner_hash = 'user:' || u.id
         WHERE u.supporter_public = 1 AND u.supporter_tier IS NOT NULL AND (u.supporter_until IS NULL OR u.supporter_until > ?)
         ORDER BY p.name COLLATE NOCASE`,
      )
      .all(new Date().toISOString()) as Array<{ tier: string; name: string }>;
    return rows
      .filter((r) => isSupporterTier(r.tier))
      .map((r) => ({ name: r.name, tier: r.tier as SupporterTier }))
      .sort((a, b) => tierRank(b.tier) - tierRank(a.tier));
  });

  /** Aparecer (ou não) na lista de Apoiadores. */
  app.put<{ Body: { public?: unknown } }>('/api/support/me', async (req, reply) => {
    const u = user(req);
    if (!u) return reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    if (typeof req.body?.public !== 'boolean') return reply.code(400).send(fail('invalidBody', 'Corpo inválido.'));
    setSupporterPublic(db, u.id, req.body.public);
    return { public: req.body.public };
  });

  /**
   * Webhook do Ko-fi: cada pagamento chega aqui. Assinatura mensal com plano
   * reconhecido liga o plano na conta do mesmo e-mail (confirmado pelo Google) por
   * 35 dias; se a conta ainda não existe, o plano é aplicado no primeiro login.
   * O Ko-fi não avisa cancelamentos: o plano vence sozinho quando o pagamento para.
   */
  app.post<{ Body: { data?: unknown } }>('/api/support/kofi', async (req, reply) => {
    if (!options.kofiToken) return reply.code(404).send({ error: 'Não encontrado' });
    let data: Record<string, unknown>;
    try {
      data = typeof req.body?.data === 'string' ? JSON.parse(req.body.data) : (req.body?.data as Record<string, unknown>);
    } catch {
      return reply.code(400).send({ error: 'Dados inválidos.' });
    }
    if (!data || typeof data !== 'object') return reply.code(400).send({ error: 'Dados inválidos.' });
    if (!sameToken(String(data.verification_token ?? ''), options.kofiToken)) return reply.code(401).send({ error: 'Token inválido.' });
    const id = String(data.kofi_transaction_id ?? data.message_id ?? '').slice(0, 100);
    if (!id) return reply.code(400).send({ error: 'Transação sem id.' });
    const email = typeof data.email === 'string' && data.email.includes('@') ? data.email.trim().toLowerCase().slice(0, 200) : null;
    const kind = String(data.type ?? 'Donation').slice(0, 30);
    const amount = Number(data.amount);
    const currency = String(data.currency ?? '').slice(0, 8);
    const paidAt = Number.isNaN(Date.parse(String(data.timestamp))) ? new Date().toISOString() : new Date(String(data.timestamp)).toISOString();
    const subscription = data.is_subscription_payment === true || data.is_subscription_payment === 'true' || kind === 'Subscription';
    const tier = subscription ? tierFromPayment(typeof data.tier_name === 'string' ? data.tier_name : null, amount, currency) : null;

    const inserted = db
      .prepare('INSERT OR IGNORE INTO supporter_payments (id, email, kind, tier, amount, currency, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, email, kind, tier, Number.isFinite(amount) ? amount : 0, currency, paidAt);
    // Reenvio da mesma transação: já foi tratada.
    if (Number(inserted.changes) === 0) return { ok: true, duplicate: true };
    const account = email ? userByVerifiedEmail(db, email) : null;
    if (account) db.prepare('UPDATE supporter_payments SET user_id = ? WHERE id = ?').run(account.id, id);
    const applied = Boolean(account && tier && applySupporterPayment(db, account.id, tier, paidAt));
    req.log.info({ kind, tier, applied, matched: Boolean(account) }, 'apoio: pagamento recebido do Ko-fi');
    return { ok: true, tier, applied };
  });

  // ---------------------------------------------------------------- lojas patrocinadoras

  /** Lojas ativas (de um lugar do site, se pedido) e o contato para quem quer patrocinar. */
  app.get<{ Querystring: { placement?: string } }>('/api/sponsors', async (req) => {
    const placement = PLACEMENTS.find((p) => p === req.query.placement);
    return {
      sponsors: listSponsors(db)
        .filter((sp) => sp.active && (!placement || sp.placements.includes(placement)))
        .map(publicSponsor),
      contactUrl: options.contactUrl ?? null,
    };
  });

  app.get<{ Params: { id: string } }>('/api/sponsors/:id/logo', async (req, reply) => {
    const logo = sponsorLogo(db, req.params.id);
    if (!logo) return reply.code(404).send({ error: 'Sem logo.' });
    // A URL muda a cada novo logo (?v=), então pode ficar em cache por bastante tempo.
    return reply
      .header('content-type', logo.type)
      .header('cache-control', 'public, max-age=86400')
      .header('x-content-type-options', 'nosniff')
      .header('content-security-policy', "default-src 'none'")
      .send(logo.data);
  });

  // ---------------------------------------------------------------- admin

  const admin = (req: FastifyRequest, reply: FastifyReply): User | null => {
    const u = user(req);
    if (!u) void reply.code(401).send(fail('loginRequired', 'Entre com a conta Google.'));
    else if (!isAdmin(u.role)) void reply.code(403).send(fail('adminOnly', 'Só administradores podem fazer isso.'));
    else return u;
    return null;
  };

  /** Plano dado à mão (Pix mensal, parceria, cortesia). `tier` null tira o plano; `until` vazio = sem prazo. */
  app.put<{ Params: { id: string }; Body: { tier?: unknown; until?: unknown } }>('/api/admin/users/:id/supporter', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const tier = req.body?.tier ?? null;
    if (tier !== null && !isSupporterTier(tier)) return reply.code(400).send(fail('supporterInvalidTier', 'Plano inválido.'));
    const until = parseUntil(req.body?.until);
    if (until === 'invalid') return reply.code(400).send(fail('invalidDate', 'Data inválida.'));
    if (!setSupporter(db, req.params.id, tier, until)) return reply.code(404).send(fail('accountNotFound', 'Conta não encontrada.'));
    const u = getUser(db, req.params.id)!;
    return { id: u.id, supporterTier: u.supporterTier, supporterUntil: u.supporterUntil, supporterSource: u.supporterSource };
  });

  app.get('/api/admin/sponsors', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    return listSponsors(db).map((sp) => ({ ...sp, ...publicSponsor(sp) }));
  });

  app.post<{ Body: SponsorBody }>('/api/admin/sponsors', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const input = parseSponsor(req.body);
    if (isPlayerError(input)) return reply.code(400).send(input);
    const sp = createSponsor(db, input);
    return reply.code(201).send({ ...sp, ...publicSponsor(sp) });
  });

  app.put<{ Params: { id: string }; Body: SponsorBody }>('/api/admin/sponsors/:id', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const input = parseSponsor(req.body);
    if (isPlayerError(input)) return reply.code(400).send(input);
    const sp = updateSponsor(db, req.params.id, input);
    return sp ? { ...sp, ...publicSponsor(sp) } : reply.code(404).send(fail('sponsorNotFound', 'Loja não encontrada.'));
  });

  app.delete<{ Params: { id: string } }>('/api/admin/sponsors/:id', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    return deleteSponsor(db, req.params.id) ? reply.code(204).send() : reply.code(404).send(fail('sponsorNotFound', 'Loja não encontrada.'));
  });

  /** Logo da loja: imagem PNG, JPEG ou WebP em base64 (ou data URL); null apaga. */
  app.put<{ Params: { id: string }; Body: { image?: unknown } }>('/api/admin/sponsors/:id/logo', { bodyLimit: 600 * 1024 }, async (req, reply) => {
    if (!admin(req, reply)) return reply;
    if (!getSponsor(db, req.params.id)) return reply.code(404).send(fail('sponsorNotFound', 'Loja não encontrada.'));
    const raw = req.body?.image;
    if (raw === null) {
      setSponsorLogo(db, req.params.id, null, null);
    } else {
      if (typeof raw !== 'string') return reply.code(400).send(fail('sponsorLogoType', 'Use uma imagem PNG, JPEG ou WebP.'));
      const data = Buffer.from(raw.replace(/^data:[^,]*,/, ''), 'base64');
      if (data.length > MAX_LOGO_BYTES) {
        const kb = Math.round(MAX_LOGO_BYTES / 1024);
        return reply.code(400).send(fail('sponsorLogoSize', `O logo pode ter até ${kb} KB.`, { kb }));
      }
      const type = imageType(data);
      if (!type) return reply.code(400).send(fail('sponsorLogoType', 'Use uma imagem PNG, JPEG ou WebP.'));
      setSponsorLogo(db, req.params.id, data, type);
    }
    const sp = getSponsor(db, req.params.id)!;
    return { ...sp, ...publicSponsor(sp) };
  });

  /** Últimos pagamentos recebidos (conferência do admin). */
  app.get('/api/admin/support/payments', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    return db
      .prepare(
        `SELECT sp.id, sp.email, sp.kind, sp.tier, sp.amount, sp.currency, sp.paid_at AS paidAt, sp.user_id AS userId, u.name AS userName
         FROM supporter_payments sp LEFT JOIN users u ON u.id = sp.user_id ORDER BY sp.paid_at DESC LIMIT 100`,
      )
      .all();
  });

  // ------------------------------------------------------------------ pote do torneio mensal dos Almirantes

  /** O torneio do mês, o que dá para pagar e os prêmios já pagos (nomes públicos), para o modal e para o admin. */
  const potMonthView = (month: string) => {
    const ledger = potLedger(db, month);
    const tid = potTournamentId(db, month);
    const t = tid ? getTournament(db, tid) : null;
    const players = t ? listPlayers(db, t.id) : [];
    const rollover = potRollover(db, month);
    const plan = payoutPlan(ledger.available, players.length, rollover.forced);
    const payouts = (db.prepare('SELECT place, user_id AS userId, name, amount, paid_at AS paidAt FROM pot_payouts WHERE month = ? ORDER BY place').all(month) as Array<{
      place: number;
      userId: string | null;
      name: string;
      amount: number;
      paidAt: string;
    }>);
    return {
      ledger,
      tournament: t ? { id: t.id, name: t.name, status: t.status, players: players.length } : null,
      /** Meses que o pote já acumulou e se este é o mês do pagamento obrigatório. */
      rollover,
      /** Reais de cada colocação (1º, 2º…) com os inscritos de agora; vazio = o pote acumula. */
      plan,
      payouts,
      candidates: players.map((p) => ({ userId: p.userId, name: p.name })),
    };
  };

  /** Pote público: as regras, o mês atual e os últimos meses (o que entrou, quanto foi pago, quanto acumulou). */
  app.get('/api/support/pot', async () => {
    const month = potMonth(now());
    const view = potMonthView(month);
    const months: PotLedger[] = potLedgers(db, month).slice(-6).reverse();
    return {
      rules: { perSupport: POT_PER_ALMIRANTE, minPlayers: POT_MIN_PLAYERS, lowPlayers: POT_LOW_PLAYERS, top4From: POT_TOP4_FROM },
      month,
      ledger: view.ledger,
      tournament: view.tournament,
      rollover: view.rollover,
      plan: view.plan,
      payouts: view.payouts.map(({ place, name, amount, paidAt }) => ({ place, name, amount, paidAt })),
      months,
    };
  });

  app.get<{ Params: { month: string } }>('/api/admin/support/pot/:month', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    if (!isPotMonth(req.params.month)) return reply.code(400).send(fail('invalidMonth', 'Mês inválido (use AAAA-MM).'));
    return potMonthView(req.params.month);
  });

  /** Liga o torneio ao pote do mês (a inscrição passa a ser só de Almirantes); `tournamentId: null` desliga. */
  app.put<{ Params: { month: string }; Body: { tournamentId?: unknown } }>('/api/admin/support/pot/:month/tournament', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const { month } = req.params;
    if (!isPotMonth(month)) return reply.code(400).send(fail('invalidMonth', 'Mês inválido (use AAAA-MM).'));
    const id = req.body?.tournamentId;
    if (id === null) {
      if (db.prepare('SELECT 1 FROM pot_payouts WHERE month = ?').get(month)) {
        return reply.code(409).send(fail('potHasPayouts', 'Este mês já tem prêmios pagos: o torneio não pode mais mudar.'));
      }
      db.prepare('DELETE FROM pot_tournaments WHERE month = ?').run(month);
      return potMonthView(month);
    }
    if (typeof id !== 'string' || !getTournament(db, id)) return reply.code(404).send(fail('tourNotFound', 'Torneio não encontrado.'));
    const taken = db.prepare('SELECT month FROM pot_tournaments WHERE tournament_id = ? AND month <> ?').get(id, month);
    if (taken) return reply.code(409).send(fail('potTournamentTaken', 'Este torneio já está ligado ao pote de outro mês.'));
    if (db.prepare('SELECT 1 FROM pot_payouts WHERE month = ?').get(month)) {
      return reply.code(409).send(fail('potHasPayouts', 'Este mês já tem prêmios pagos: o torneio não pode mais mudar.'));
    }
    db.prepare('INSERT INTO pot_tournaments (month, tournament_id) VALUES (?, ?) ON CONFLICT(month) DO UPDATE SET tournament_id = excluded.tournament_id').run(month, id);
    return potMonthView(month);
  });

  /** Registra o prêmio pago (Pix) a quem ficou numa colocação; o valor sai do plano do pote, não do pedido. */
  app.post<{ Params: { month: string }; Body: { place?: unknown; userId?: unknown } }>('/api/admin/support/pot/:month/payouts', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    const { month } = req.params;
    if (!isPotMonth(month)) return reply.code(400).send(fail('invalidMonth', 'Mês inválido (use AAAA-MM).'));
    const view = potMonthView(month);
    const t = view.tournament;
    if (!t) return reply.code(409).send(fail('potNoTournament', 'Ligue um torneio a este mês antes de registrar prêmios.'));
    if (t.status !== 'finished') return reply.code(409).send(fail('potTournamentNotFinished', 'O torneio ainda não terminou.'));
    const place = req.body?.place;
    if (!Number.isInteger(place) || (place as number) < 1) return reply.code(400).send(fail('potInvalidPlace', 'Colocação inválida.'));
    const amount = view.plan[(place as number) - 1];
    if (amount === undefined) {
      return reply.code(409).send(fail('potNoPrize', 'Com os inscritos deste torneio, essa colocação não é premiada (ou o pote acumula).'));
    }
    const winner = view.candidates.find((c) => c.userId === req.body?.userId);
    if (!winner) return reply.code(400).send(fail('potNotRegistered', 'Essa conta não está inscrita no torneio.'));
    if (view.payouts.some((p) => p.place === place || p.userId === winner.userId)) {
      return reply.code(409).send(fail('potAlreadyPaid', 'Essa colocação ou essa conta já recebeu o prêmio deste mês.'));
    }
    // Premiação do 1º ao último lugar vem do mesmo pote: a soma do que já foi pago não pode passar do disponível.
    if (view.ledger.paidOut + amount > view.ledger.available + 0.001) {
      return reply.code(409).send(fail('potExceeded', 'O valor passa do pote disponível.'));
    }
    db.prepare('INSERT INTO pot_payouts (month, place, user_id, name, amount, paid_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      month,
      place as number,
      winner.userId,
      winner.name,
      amount,
      new Date(now()).toISOString(),
    );
    return potMonthView(month);
  });

  /** Desfaz um pagamento registrado por engano. */
  app.delete<{ Params: { month: string; place: string } }>('/api/admin/support/pot/:month/payouts/:place', async (req, reply) => {
    if (!admin(req, reply)) return reply;
    if (!isPotMonth(req.params.month)) return reply.code(400).send(fail('invalidMonth', 'Mês inválido (use AAAA-MM).'));
    db.prepare('DELETE FROM pot_payouts WHERE month = ? AND place = ?').run(req.params.month, Number(req.params.place));
    return potMonthView(req.params.month);
  });
}
