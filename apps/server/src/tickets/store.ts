// Ingressos dos torneios: as lojas de ingressos dos organizadores, os ingressos que chegam pelos
// avisos da loja (ver shopify.ts) e a lista de convidados de cada torneio.
//
// Um torneio "com ingresso" (`ticketed`) só aceita a inscrição, e só abre o lobby, para quem tem um
// ingresso válido do produto do torneio ou está na lista de convidados.
//
// Cada unidade comprada é um ingresso, com um código próprio:
// - `buyerId`: a conta de quem comprou. Vem do código da conta levado pelo link de compra do site, do
//   e-mail do pedido (igual ao e-mail confirmado de uma conta, na hora do aviso ou no login seguinte).
//   Quem comprou com outro e-mail recebe do organizador o código do ingresso (ele o vê na lista dos
//   vendidos, como "sem dono"). Não há resgate pelo número do pedido: o número é sequencial e o e-mail
//   de compra de alguém não é segredo, então outra pessoa poderia levar o ingresso.
// - `holderId`: a conta que joga com o ingresso. Quem compra fica com um; os outros do mesmo pedido
//   ficam sem dono, e o comprador repassa o código de cada um ("Tenho um código").
// - `tournamentId`: o torneio em que o ingresso foi usado (a inscrição o prende; cancelar a inscrição
//   antes do início o solta). Um ingresso vale uma inscrição: o mesmo produto em dois torneios não dá
//   duas entradas.
// - `revokedAt`: reembolso ou pedido cancelado.
//
// Só entram no banco as linhas do pedido cujo produto é o ingresso de algum torneio da loja: o resto
// do que a loja vende não é guardado.

import { randomBytes, randomInt } from 'node:crypto';
import { createsTournaments, type User } from '../auth/store';
import { dataVersion } from '../cache';
import { type DB, transaction } from '../db';
import type { Tournament } from '../tournaments/store';
import { pixApproved } from './pix';
import type { PaidOrder, Refund } from './shopify';

/** Quem pode ter lojas de ingressos: quem organiza torneios (perfil Organizador ou Admin). */
export const canOrganize = (u: Pick<User, 'role'> | null | undefined): boolean => Boolean(u && createsTournaments(u.role));

export const MAX_STORES_PER_OWNER = 10;
export const MAX_GUESTS = 500;

// ------------------------------------------------------------------ lojas

export interface TicketStore {
  id: string;
  ownerId: string;
  name: string;
  /** Endereço da loja virtual ("loja.exemplo.com.br"), para o link de compra. */
  domain: string;
  /** O segredo dos avisos já foi informado (o valor nunca sai do servidor). */
  hasSecret: boolean;
  /** Último aviso com assinatura válida (prova de que a loja está ligada). */
  lastEventAt: string | null;
  lastTopic: string | null;
  createdAt: string;
}

/** A loja com o que não sai do servidor: o segredo dos avisos e a chave do link de compra. */
export interface TicketStoreSecrets extends TicketStore {
  secret: string | null;
  linkKey: string;
}

type StoreRow = {
  id: string;
  owner_id: string;
  name: string;
  domain: string;
  secret: string | null;
  link_key: string;
  last_event_at: string | null;
  last_topic: string | null;
  created_at: string;
};

const toStore = (r: StoreRow): TicketStoreSecrets => ({
  id: r.id,
  ownerId: r.owner_id,
  name: r.name,
  domain: r.domain,
  hasSecret: Boolean(r.secret),
  lastEventAt: r.last_event_at,
  lastTopic: r.last_topic,
  createdAt: r.created_at,
  secret: r.secret,
  linkKey: r.link_key,
});

export const publicStore = ({ secret: _secret, linkKey: _linkKey, ...s }: TicketStoreSecrets): TicketStore => s;

export interface StoreInput {
  name: string;
  domain: string;
  /** undefined = não mexe; null = apaga. */
  secret?: string | null;
}

export function createStore(db: DB, ownerId: string, input: StoreInput): TicketStoreSecrets {
  const id = randomBytes(9).toString('base64url');
  db.prepare('INSERT INTO ticket_stores (id, owner_id, name, domain, secret, link_key) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    ownerId,
    input.name,
    input.domain,
    input.secret ?? null,
    randomBytes(32).toString('base64url'),
  );
  return getStore(db, id)!;
}

export function updateStore(db: DB, id: string, input: StoreInput) {
  dataVersion.bump();
  db.prepare('UPDATE ticket_stores SET name = ?, domain = ? WHERE id = ?').run(input.name, input.domain, id);
  if (input.secret !== undefined) db.prepare('UPDATE ticket_stores SET secret = ? WHERE id = ?').run(input.secret, id);
}

export function deleteStore(db: DB, id: string) {
  dataVersion.bump();
  db.prepare('DELETE FROM ticket_stores WHERE id = ?').run(id);
}

export function getStore(db: DB, id: string | null | undefined): TicketStoreSecrets | null {
  if (!id) return null;
  const r = db.prepare('SELECT * FROM ticket_stores WHERE id = ?').get(id) as StoreRow | undefined;
  return r ? toStore(r) : null;
}

export function listStores(db: DB, ownerId: string): TicketStoreSecrets[] {
  return (db.prepare('SELECT * FROM ticket_stores WHERE owner_id = ? ORDER BY created_at, id').all(ownerId) as StoreRow[]).map(toStore);
}

/** Torneios que usam a loja (com eles, ela não pode ser apagada). */
export function storeTournaments(db: DB, storeId: string): number {
  return Number((db.prepare('SELECT COUNT(*) AS n FROM tournaments WHERE ticket_store_id = ?').get(storeId) as { n: number }).n);
}

/** Aviso com assinatura válida recebido: a loja está ligada. */
export function touchStore(db: DB, storeId: string, topic: string, at: string) {
  db.prepare('UPDATE ticket_stores SET last_event_at = ?, last_topic = ? WHERE id = ?').run(at, topic.slice(0, 60), storeId);
}

// ------------------------------------------------------------------ ingressos

export interface Ticket {
  id: number;
  code: string;
  storeId: string;
  orderId: string;
  orderName: string;
  lineItemId: string;
  productId: string | null;
  variantId: string | null;
  email: string | null;
  buyerId: string | null;
  holderId: string | null;
  tournamentId: string | null;
  revokedAt: string | null;
  createdAt: string;
}

type TicketRow = {
  id: number;
  code: string;
  store_id: string;
  order_id: string;
  order_name: string;
  line_item_id: string;
  product_id: string | null;
  variant_id: string | null;
  email: string | null;
  buyer_id: string | null;
  holder_id: string | null;
  tournament_id: string | null;
  revoked_at: string | null;
  created_at: string;
};

const toTicket = (r: TicketRow): Ticket => ({
  id: Number(r.id),
  code: r.code,
  storeId: r.store_id,
  orderId: r.order_id,
  orderName: r.order_name,
  lineItemId: r.line_item_id,
  productId: r.product_id,
  variantId: r.variant_id,
  email: r.email,
  buyerId: r.buyer_id,
  holderId: r.holder_id,
  tournamentId: r.tournament_id,
  revokedAt: r.revoked_at,
  createdAt: r.created_at,
});

/** Letras e números que não se confundem ao ditar ou digitar (sem 0/O, 1/I/L). */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;
const newCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
/** "abcd-efgh" → "ABCDEFGH" (o código é mostrado com hífen no meio). */
export const normalizeCode = (v: unknown) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : '');
export const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

type TicketTarget = Pick<Tournament, 'id' | 'ticketed' | 'ticketStoreId' | 'ticketProductId' | 'ticketVariantId' | 'organizerId'>;

/** Condição SQL "ingresso do produto deste torneio" (falsa para o torneio sem loja ou sem produto). */
function matchSql(t: TicketTarget, alias = ''): { sql: string; params: Array<string | null> } {
  const a = alias ? `${alias}.` : '';
  return {
    sql: `${a}store_id = ? AND ((? IS NOT NULL AND ${a}product_id = ?) OR (? IS NOT NULL AND ${a}variant_id = ?))`,
    params: [t.ticketStoreId ?? '', t.ticketProductId, t.ticketProductId, t.ticketVariantId, t.ticketVariantId],
  };
}

/** O produto ou a variante é o ingresso de algum torneio desta loja? */
export function isTicketLine(db: DB, storeId: string, productId: string | null, variantId: string | null): boolean {
  if (!productId && !variantId) return false;
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM tournaments WHERE ticket_store_id = ? AND ticketed = 1
           AND ((? IS NOT NULL AND ticket_product_id = ?) OR (? IS NOT NULL AND ticket_variant_id = ?)) LIMIT 1`,
      )
      .get(storeId, productId, productId, variantId, variantId),
  );
}

/**
 * Dá a quem comprou um ingresso de cada tipo (variante) entre os que ele comprou e ainda não têm dono, a
 * menos que ele já tenha um livre do mesmo tipo. Os outros ficam sem dono, para ele repassar o código.
 */
function settleBuyer(db: DB, storeId: string, buyerId: string) {
  const free = db
    .prepare('SELECT * FROM tickets WHERE store_id = ? AND buyer_id = ? AND holder_id IS NULL AND revoked_at IS NULL ORDER BY id')
    .all(storeId, buyerId) as TicketRow[];
  const done = new Set<string>();
  for (const r of free) {
    const kind = r.variant_id ?? `p:${r.product_id}`;
    if (done.has(kind)) continue;
    done.add(kind);
    const has = db
      .prepare(
        `SELECT 1 FROM tickets WHERE store_id = ? AND holder_id = ? AND revoked_at IS NULL AND tournament_id IS NULL
           AND COALESCE(variant_id, 'p:' || product_id) = ? LIMIT 1`,
      )
      .get(storeId, buyerId, kind);
    if (!has) db.prepare('UPDATE tickets SET holder_id = ? WHERE id = ?').run(buyerId, r.id);
  }
}

/**
 * Pedido pago: cria um ingresso por unidade das linhas que são ingresso de algum torneio da loja.
 * `buyerId`: a conta de quem comprou, quando já se sabe (código do link ou e-mail de uma conta).
 * Reenvio do mesmo aviso não cria nada de novo. Devolve quantos ingressos nasceram.
 */
export function recordPaidOrder(db: DB, storeId: string, order: PaidOrder, buyerId: string | null, at: string): number {
  return transaction(db, () => {
    let created = 0;
    const insert = db.prepare(
      `INSERT OR IGNORE INTO tickets (code, store_id, order_id, order_name, line_item_id, unit, product_id, variant_id, email, buyer_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const line of order.lines) {
      if (!isTicketLine(db, storeId, line.productId, line.variantId)) continue;
      for (let unit = 1; unit <= line.quantity; unit++) {
        created += Number(insert.run(newCode(), storeId, order.orderId, order.orderName, line.lineItemId, unit, line.productId, line.variantId, order.email, buyerId, at).changes);
      }
    }
    if (created) {
      dataVersion.bump();
      if (buyerId) settleBuyer(db, storeId, buyerId);
    }
    return created;
  });
}

/** Ingresso tirado de alguém por reembolso ou cancelamento: quem o tinha e o torneio em que estava usado. */
export interface Revoked {
  holderId: string | null;
  tournamentId: string | null;
}

function revoke(db: DB, rows: TicketRow[], at: string): Revoked[] {
  if (!rows.length) return [];
  dataVersion.bump();
  const mark = db.prepare('UPDATE tickets SET revoked_at = ? WHERE id = ?');
  for (const r of rows) mark.run(at, r.id);
  return rows.map((r) => ({ holderId: r.holder_id, tournamentId: r.tournament_id }));
}

/** Pedido cancelado: todos os ingressos dele deixam de valer. */
export function revokeOrder(db: DB, storeId: string, orderId: string, at: string): Revoked[] {
  return revoke(db, db.prepare('SELECT * FROM tickets WHERE store_id = ? AND order_id = ? AND revoked_at IS NULL').all(storeId, orderId) as TicketRow[], at);
}

/**
 * Reembolso: de cada linha devolvida, deixam de valer tantos ingressos quantas unidades voltaram, primeiro
 * os sem dono, depois os livres e por último os já usados numa inscrição.
 */
export function revokeRefund(db: DB, storeId: string, refund: Refund, at: string): Revoked[] {
  return transaction(db, () =>
    refund.lines.flatMap((line) => {
      const rows = db
        .prepare(
          `SELECT * FROM tickets WHERE store_id = ? AND order_id = ? AND line_item_id = ? AND revoked_at IS NULL
           ORDER BY (holder_id IS NOT NULL), (tournament_id IS NOT NULL), id DESC LIMIT ?`,
        )
        .all(storeId, refund.orderId, line.lineItemId, line.quantity) as TicketRow[];
      return revoke(db, rows, at);
    }),
  );
}

/**
 * Login com e-mail confirmado: os ingressos comprados com esse e-mail antes de a conta existir (ou antes de
 * o e-mail ser o dela) passam a ser da conta. Devolve quantos.
 */
export function claimByEmail(db: DB, userId: string, email: string): number {
  const mail = email.trim().toLowerCase();
  if (!mail) return 0;
  return transaction(db, () => {
    const stores = db.prepare('SELECT DISTINCT store_id FROM tickets WHERE email = ? AND buyer_id IS NULL AND revoked_at IS NULL').all(mail) as Array<{ store_id: string }>;
    if (!stores.length) return 0;
    dataVersion.bump();
    const n = Number(db.prepare('UPDATE tickets SET buyer_id = ? WHERE email = ? AND buyer_id IS NULL AND revoked_at IS NULL').run(userId, mail).changes);
    for (const s of stores) settleBuyer(db, s.store_id, userId);
    return n;
  });
}

/**
 * "Tenho um código": o ingresso sem dono com esse código, do produto deste torneio, passa a ser da conta.
 * `have`: a conta já tem um ingresso livre para este torneio (o código fica para outra pessoa).
 */
export function redeemCode(db: DB, t: TicketTarget, userId: string, code: string): 'ok' | 'invalid' | 'have' {
  const clean = normalizeCode(code);
  if (clean.length !== CODE_LENGTH || !t.ticketStoreId) return 'invalid';
  return transaction(db, () => {
    const m = matchSql(t);
    const row = db.prepare(`SELECT * FROM tickets WHERE code = ? AND ${m.sql} AND revoked_at IS NULL AND holder_id IS NULL`).get(clean, ...m.params) as TicketRow | undefined;
    if (!row) return 'invalid';
    if (heldTicket(db, t, userId)) return 'have';
    dataVersion.bump();
    db.prepare('UPDATE tickets SET holder_id = ? WHERE id = ?').run(userId, row.id);
    return 'ok';
  });
}

/** O ingresso válido da conta para este torneio: o já usado nele, ou um livre. */
export function heldTicket(db: DB, t: TicketTarget, userId: string): Ticket | null {
  if (!t.ticketStoreId) return null;
  const m = matchSql(t);
  const r = db
    .prepare(
      `SELECT * FROM tickets WHERE ${m.sql} AND holder_id = ? AND revoked_at IS NULL AND (tournament_id IS NULL OR tournament_id = ?)
       ORDER BY (tournament_id IS NULL), id LIMIT 1`,
    )
    .get(...m.params, userId, t.id) as TicketRow | undefined;
  return r ? toTicket(r) : null;
}

/** Ingressos que a conta comprou para este torneio e ainda não têm dono (ela repassa os códigos). */
export function spareTickets(db: DB, t: TicketTarget, userId: string): Ticket[] {
  if (!t.ticketStoreId) return [];
  const m = matchSql(t);
  return (db.prepare(`SELECT * FROM tickets WHERE ${m.sql} AND buyer_id = ? AND holder_id IS NULL AND revoked_at IS NULL ORDER BY id`).all(...m.params, userId) as TicketRow[]).map(toTicket);
}

/** A inscrição prende o ingresso ao torneio. */
export function useTicket(db: DB, ticketId: number, tournamentId: string) {
  dataVersion.bump();
  db.prepare('UPDATE tickets SET tournament_id = ? WHERE id = ?').run(tournamentId, ticketId);
}

/** Inscrição cancelada antes do início: o ingresso volta a ficar livre. */
export function releaseTicket(db: DB, tournamentId: string, userId: string) {
  const n = Number(db.prepare('UPDATE tickets SET tournament_id = NULL WHERE tournament_id = ? AND holder_id = ?').run(tournamentId, userId).changes);
  if (n) dataVersion.bump();
}

/** Torneio apagado antes de começar: os ingressos usados nele voltam a ficar livres. */
export function releaseTournamentTickets(db: DB, tournamentId: string) {
  db.prepare('UPDATE tickets SET tournament_id = NULL WHERE tournament_id = ?').run(tournamentId);
}

// ------------------------------------------------------------------ convidados

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/** E-mails de um texto colado (um por linha, ou separados por vírgula, ponto e vírgula ou espaço), sem repetir. */
export function parseEmailList(text: unknown): string[] {
  if (typeof text !== 'string') return [];
  return [...new Set(text.split(/[\s,;]+/).map((e) => e.trim().toLowerCase().replace(/^<|>$/g, '')).filter((e) => e.length <= 200 && EMAIL.test(e)))];
}

export interface Guest {
  email: string;
  addedAt: string;
}

export function listGuests(db: DB, tournamentId: string): Guest[] {
  return (db.prepare('SELECT email, added_at FROM tournament_guests WHERE tournament_id = ? ORDER BY rowid').all(tournamentId) as Array<{ email: string; added_at: string }>).map(
    (r) => ({ email: r.email, addedAt: r.added_at }),
  );
}

/** Põe os e-mails na lista (os que já estão ficam como estavam). Devolve quantos entraram. */
export function addGuests(db: DB, tournamentId: string, emails: string[], addedBy: string, at: string): number {
  dataVersion.bump();
  const insert = db.prepare('INSERT OR IGNORE INTO tournament_guests (tournament_id, email, added_by, added_at) VALUES (?, ?, ?, ?)');
  return transaction(db, () => emails.reduce((n, e) => n + Number(insert.run(tournamentId, e, addedBy, at).changes), 0));
}

export function removeGuest(db: DB, tournamentId: string, email: string): boolean {
  dataVersion.bump();
  return Number(db.prepare('DELETE FROM tournament_guests WHERE tournament_id = ? AND email = ?').run(tournamentId, email.trim().toLowerCase()).changes) > 0;
}

export function countGuests(db: DB, tournamentId: string): number {
  return Number((db.prepare('SELECT COUNT(*) AS n FROM tournament_guests WHERE tournament_id = ?').get(tournamentId) as { n: number }).n);
}

/** A conta está na lista de convidados (pelo e-mail confirmado pelo Google)? */
export function isGuest(db: DB, tournamentId: string, userId: string): boolean {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM tournament_guests g JOIN users u ON lower(u.email) = g.email
         WHERE g.tournament_id = ? AND u.id = ? AND u.email_verified = 1 LIMIT 1`,
      )
      .get(tournamentId, userId),
  );
}

// ------------------------------------------------------------------ quem entra

export interface TicketAccess {
  /** Está na lista de convidados. */
  guest: boolean;
  /** O organizador aprovou o pagamento por Pix desta conta (ver pix.ts). */
  pix: boolean;
  /** É quem criou o torneio: joga o próprio torneio sem ingresso. */
  organizer: boolean;
  /** O ingresso da conta para este torneio (usado nele ou livre). */
  ticket: Ticket | null;
  /** Pode se inscrever e abrir o lobby. */
  has: boolean;
}

/** Entra sem gastar um ingresso da loja: convidado, Pix aprovado ou o próprio organizador. */
export const entersFree = (a: Pick<TicketAccess, 'guest' | 'pix' | 'organizer'>) => a.guest || a.pix || a.organizer;

/** O que a conta tem para entrar num torneio com ingresso. */
export function ticketAccess(db: DB, t: TicketTarget, userId: string): TicketAccess {
  const guest = isGuest(db, t.id, userId);
  const pix = pixApproved(db, t.id, userId);
  const organizer = t.organizerId === userId;
  const ticket = heldTicket(db, t, userId);
  return { guest, pix, organizer, ticket, has: guest || pix || organizer || ticket !== null };
}

/**
 * Depois de um reembolso: a conta inscrita ainda tem com que entrar? Com outro ingresso livre, ele passa a
 * ser o da inscrição. false = a inscrição não se sustenta mais.
 */
export function reseatAfterRevoke(db: DB, t: TicketTarget, userId: string): boolean {
  const access = ticketAccess(db, t, userId);
  if (access.ticket && access.ticket.tournamentId === null && !entersFree(access)) useTicket(db, access.ticket.id, t.id);
  return access.has;
}

/**
 * Inscritos cujo ingresso deste torneio foi reembolsado (ou o pedido cancelado) depois do início e que não têm outro
 * jeito de entrar (outro ingresso livre, a lista de convidados). Antes do início a inscrição cai sozinha; depois, o
 * jogador continua na chave e o organizador decide se o tira.
 */
export function revokedEntrants(db: DB, t: TicketTarget): string[] {
  if (!t.ticketed) return [];
  const rows = db
    .prepare(
      `SELECT DISTINCT p.user_id FROM tournament_players p JOIN tickets k ON k.tournament_id = p.tournament_id AND k.holder_id = p.user_id
       WHERE p.tournament_id = ? AND k.revoked_at IS NOT NULL`,
    )
    .all(t.id) as Array<{ user_id: string }>;
  return rows.map((r) => r.user_id).filter((id) => !ticketAccess(db, t, id).has);
}

// ------------------------------------------------------------------ visão do organizador

export type TicketState = 'revoked' | 'used' | 'usedElsewhere' | 'held' | 'spare';

export interface TicketEntry {
  /** Só para os ingressos sem dono: o organizador pode passar o código a quem comprou e não conseguiu resgatar. */
  code: string | null;
  orderName: string;
  email: string | null;
  state: TicketState;
  /** Apelido público de quem tem o ingresso (null = sem dono, ou conta sem perfil). */
  holderName: string | null;
  createdAt: string;
}

/** Os ingressos do produto deste torneio, do mais novo para o mais antigo. */
export function listTickets(db: DB, t: TicketTarget, limit = 1000): TicketEntry[] {
  if (!t.ticketStoreId) return [];
  const m = matchSql(t, 'k');
  const rows = db
    .prepare(
      `SELECT k.*, p.name AS holder_name FROM tickets k LEFT JOIN players p ON p.owner_hash = 'user:' || k.holder_id
       WHERE ${m.sql} ORDER BY k.id DESC LIMIT ?`,
    )
    .all(...m.params, limit) as Array<TicketRow & { holder_name: string | null }>;
  return rows.map((r) => {
    const state: TicketState = r.revoked_at ? 'revoked' : r.tournament_id === t.id ? 'used' : r.tournament_id ? 'usedElsewhere' : r.holder_id ? 'held' : 'spare';
    return { code: state === 'spare' ? r.code : null, orderName: r.order_name, email: r.email, state, holderName: r.holder_name, createdAt: r.created_at };
  });
}
