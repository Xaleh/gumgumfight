// O que é do Shopify nos ingressos dos torneios: a assinatura dos avisos (webhooks), a leitura do
// pedido pago e do reembolso, o link de compra que leva a conta de quem compra e a consulta ao
// produto do ingresso na loja.
//
// A loja é do organizador, e é ele quem cria os avisos no admin do Shopify (Configurações →
// Notificações → Webhooks). O site não tem acesso à loja: só recebe o que ela manda, assinado.
//
// - Assinatura: header `X-Shopify-Hmac-Sha256` = HMAC-SHA256 do corpo cru, em base64, com o segredo
//   que o Shopify mostra na página dos webhooks.
// - Link de compra: `https://<loja>/cart/<variante>:1?attributes[gumgumfight]=<código da conta>`.
//   O atributo volta no pedido (`note_attributes`) e diz em que conta o ingresso cai.
// - Produto: `https://<loja>/products/<handle>.js`, público em toda loja virtual do Shopify.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/** Nome do atributo do carrinho que leva o código da conta (aparece nas notas do pedido, no admin da loja). */
export const ACCOUNT_ATTRIBUTE = 'gumgumfight';
/** Ingressos de uma linha do pedido aceitos de uma vez (o resto é ignorado: ninguém compra 50 ingressos num pedido). */
export const MAX_UNITS_PER_LINE = 20;

/** Confere a assinatura de um aviso do Shopify (comparação em tempo constante). */
export function verifyShopifyHmac(secret: string, raw: Buffer | string, header: string | string[] | undefined): boolean {
  if (!secret || typeof header !== 'string' || !header) return false;
  const expected = createHmac('sha256', secret).update(raw).digest();
  const given = Buffer.from(header, 'base64');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Assinatura que o Shopify mandaria (para os testes e para conferir à mão). */
export const shopifyHmac = (secret: string, raw: Buffer | string) => createHmac('sha256', secret).update(raw).digest('base64');

/** Id do Shopify (número grande) como texto; null se não for um id. */
function idOf(v: unknown): string | null {
  if (typeof v === 'number' && Number.isSafeInteger(v) && v > 0) return String(v);
  if (typeof v === 'string' && /^\d{1,20}$/.test(v)) return v;
  return null;
}

const emailOf = (v: unknown): string | null => (typeof v === 'string' && /^[^\s@]+@[^\s@]+$/.test(v.trim()) ? v.trim().toLowerCase().slice(0, 200) : null);

export interface OrderLine {
  lineItemId: string;
  productId: string | null;
  variantId: string | null;
  quantity: number;
}

export interface PaidOrder {
  orderId: string;
  /** Número do pedido como o cliente vê ("#1042"). */
  orderName: string;
  /** E-mail informado na compra. */
  email: string | null;
  /** Código da conta levado pelo link de compra (ainda por conferir). */
  accountToken: string | null;
  lines: OrderLine[];
}

/** Lê um pedido (avisos `orders/paid` e `orders/cancelled`); null se o corpo não é um pedido. */
export function parseOrder(body: unknown): PaidOrder | null {
  if (!body || typeof body !== 'object') return null;
  const o = body as Record<string, unknown>;
  const orderId = idOf(o.id);
  if (!orderId) return null;
  const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 40) : `#${idOf(o.order_number) ?? orderId}`;
  const customer = o.customer && typeof o.customer === 'object' ? (o.customer as Record<string, unknown>) : {};
  const attrs = Array.isArray(o.note_attributes) ? (o.note_attributes as Array<Record<string, unknown>>) : [];
  const token = attrs.find((a) => a && typeof a === 'object' && a.name === ACCOUNT_ATTRIBUTE)?.value;
  const lines: OrderLine[] = [];
  for (const raw of Array.isArray(o.line_items) ? (o.line_items as Array<Record<string, unknown>>) : []) {
    if (!raw || typeof raw !== 'object') continue;
    const lineItemId = idOf(raw.id);
    const quantity = Number(raw.quantity);
    if (!lineItemId || !Number.isInteger(quantity) || quantity < 1) continue;
    lines.push({ lineItemId, productId: idOf(raw.product_id), variantId: idOf(raw.variant_id), quantity: Math.min(quantity, MAX_UNITS_PER_LINE) });
  }
  return {
    orderId,
    orderName: name,
    email: emailOf(o.email) ?? emailOf(o.contact_email) ?? emailOf(customer.email),
    accountToken: typeof token === 'string' && token.length <= 200 ? token.trim() : null,
    lines,
  };
}

export interface Refund {
  orderId: string;
  lines: Array<{ lineItemId: string; quantity: number }>;
}

/** Lê um reembolso (aviso `refunds/create`): as linhas do pedido e quantas unidades de cada uma voltaram. */
export function parseRefund(body: unknown): Refund | null {
  if (!body || typeof body !== 'object') return null;
  const r = body as Record<string, unknown>;
  const orderId = idOf(r.order_id);
  if (!orderId) return null;
  const lines: Refund['lines'] = [];
  for (const raw of Array.isArray(r.refund_line_items) ? (r.refund_line_items as Array<Record<string, unknown>>) : []) {
    if (!raw || typeof raw !== 'object') continue;
    const lineItemId = idOf(raw.line_item_id);
    const quantity = Number(raw.quantity);
    if (lineItemId && Number.isInteger(quantity) && quantity > 0) lines.push({ lineItemId, quantity });
  }
  return { orderId, lines };
}

// ------------------------------------------------------------------ código da conta no link de compra

const accountSignature = (linkKey: string, userId: string) => createHmac('sha256', linkKey).update(`ticket-account:${userId}`).digest('base64url').slice(0, 22);

/** Código da conta para o link de compra: o id e uma assinatura do servidor (ninguém credita um ingresso numa conta inventada). */
export const signAccount = (linkKey: string, userId: string) => `${userId}.${accountSignature(linkKey, userId)}`;

/** A conta de um código do link de compra, ou null se a assinatura não confere. */
export function verifyAccount(linkKey: string, token: string | null | undefined): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf('.');
  if (dot < 1) return null;
  const userId = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(accountSignature(linkKey, userId));
  return given.length === expected.length && timingSafeEqual(given, expected) ? userId : null;
}

/** Link que abre o checkout da loja com um ingresso no carrinho e a conta de quem compra nas notas do pedido. */
export const buyUrl = (domain: string, variantId: string, accountToken: string) =>
  `https://${domain}/cart/${variantId}:1?attributes[${ACCOUNT_ATTRIBUTE}]=${encodeURIComponent(accountToken)}`;

// ------------------------------------------------------------------ endereço da loja e produto

const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;
const INTERNAL_SUFFIX = /\.(local|localhost|internal|lan|home|corp|test|invalid|example)$/;

/** "https://Loja.com.br/qualquer/coisa" → "loja.com.br"; null se não é um endereço público de loja. */
export function normalizeDomain(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const host = input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/\.$/, '');
  if (!HOST.test(host) || INTERNAL_SUFFIX.test(host) || isIP(host)) return null;
  return host;
}

const bare = (host: string) => host.replace(/^www\./, '');

export type ProductRef =
  /** Só o número da variante (para a loja cujo produto não dá para consultar). */
  | { kind: 'variant'; variantId: string }
  /** A página do produto na loja. */
  | { kind: 'page'; handle: string; variantId: string | null; url: string };

/** Lê o que o organizador informou como ingresso: o link do produto na loja ou o número da variante. */
export function parseProductRef(input: string, storeDomain: string): ProductRef | 'invalid' | 'otherStore' {
  const text = input.trim();
  if (/^\d{6,20}$/.test(text)) return { kind: 'variant', variantId: text };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return 'invalid';
  }
  const m = /\/products\/([a-z0-9][a-z0-9_-]{0,200})(?:[/.]|$)/i.exec(url.pathname);
  if (!m) return 'invalid';
  if (bare(url.hostname.toLowerCase()) !== bare(storeDomain)) return 'otherStore';
  const variant = url.searchParams.get('variant');
  const handle = m[1].toLowerCase();
  return { kind: 'page', handle, variantId: variant && /^\d{1,20}$/.test(variant) ? variant : null, url: `https://${storeDomain}/products/${handle}` };
}

/** Endereço que não pode ser consultado pelo servidor: da própria máquina, de rede interna ou reservado. */
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19))
    );
  }
  if (v === 6) {
    const low = ip.toLowerCase();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(low);
    if (mapped) return isPrivateAddress(mapped[1]);
    return low === '::' || low === '::1' || /^f[cd]/.test(low) || /^fe[89ab]/.test(low) || low.startsWith('ff') || low.startsWith('64:ff9b:') || low.startsWith('2001:db8:');
  }
  return true;
}

export type ResolveHost = (host: string) => Promise<string[]>;

const dnsResolve: ResolveHost = async (host) => (await lookup(host, { all: true })).map((a) => a.address);

export interface ShopProduct {
  productId: string;
  title: string | null;
  /** A variante do link de compra: a pedida no link do organizador, ou a primeira disponível. */
  variantId: string;
}

export interface ProductLookup {
  fetchImpl?: typeof fetch;
  /** Endereços do domínio (os testes passam um resolvedor; sem ele, o DNS). */
  resolveHost?: ResolveHost;
  timeoutMs?: number;
}

/**
 * Consulta o produto na loja virtual (`/products/<handle>.js`). null se a loja não o mostra (link errado,
 * produto não publicado, loja com senha) ou se o domínio não é público.
 *
 * O endereço vem de quem organiza: só https, só domínio público (o DNS é conferido antes), sem seguir
 * redirecionamentos, e da resposta só saem os ids e o nome do produto.
 */
export async function fetchProduct(domain: string, ref: Extract<ProductRef, { kind: 'page' }>, { fetchImpl = fetch, resolveHost = dnsResolve, timeoutMs = 5_000 }: ProductLookup = {}): Promise<ShopProduct | null> {
  try {
    const addresses = await resolveHost(domain);
    if (!addresses.length || addresses.some(isPrivateAddress)) return null;
    const res = await fetchImpl(`https://${domain}/products/${ref.handle}.js`, {
      headers: { accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status !== 200) return null;
    const text = await res.text();
    if (text.length > 2_000_000) return null;
    const body = JSON.parse(text) as { id?: unknown; title?: unknown; variants?: unknown };
    const productId = idOf(body.id);
    const variants = (Array.isArray(body.variants) ? (body.variants as Array<Record<string, unknown>>) : [])
      .map((v) => ({ id: v && typeof v === 'object' ? idOf(v.id) : null, available: v?.available !== false }))
      .filter((v): v is { id: string; available: boolean } => v.id !== null);
    if (!productId || !variants.length) return null;
    const chosen = variants.find((v) => v.id === ref.variantId) ?? variants.find((v) => v.available) ?? variants[0];
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().replace(/\s+/g, ' ').slice(0, 120) : null;
    return { productId, title, variantId: chosen.id };
  } catch {
    return null;
  }
}
