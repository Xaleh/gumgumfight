// O ingresso de um torneio, a partir do formulário do organizador: se é exigido, a loja e o produto.
//
// O produto chega como o link da página dele na loja (o servidor consulta a loja e descobre o id do
// produto e a variante do link de compra) ou, para a loja que não deixa consultar, como o número da
// variante. Sem loja, o torneio com ingresso vale só pela lista de convidados.

import type { User } from '../auth/store';
import type { DB } from '../db';
import { fail, type PlayerError } from '../errors';
import { NO_TICKET, type TicketConfig, type Tournament } from '../tournaments/store';
import { parsePixKey, parsePixPrice } from './pix';
import { fetchProduct, parseProductRef, type ProductLookup } from './shopify';
import { getStore } from './store';

export type TicketBody = { ticketed?: unknown; ticketStoreId?: unknown; ticketProduct?: unknown; ticketPixKey?: unknown; ticketPixPrice?: unknown };

/** O que o formulário mostra no campo do produto: o link da página, ou o número da variante. */
export const ticketProductText = (t: Pick<Tournament, 'ticketUrl' | 'ticketVariantId'>) => t.ticketUrl ?? t.ticketVariantId ?? '';

/**
 * Valida o ingresso do formulário. A loja tem de ser de quem salva (o admin que edita o torneio de outro
 * pode manter a loja que já estava). O produto só é consultado na loja quando muda.
 */
export async function resolveTicketConfig(
  db: DB,
  body: TicketBody | undefined,
  me: Pick<User, 'id'>,
  existing: Tournament | null,
  lookup: ProductLookup = {},
): Promise<TicketConfig | PlayerError> {
  if (!body?.ticketed) return NO_TICKET;
  const storeId = typeof body.ticketStoreId === 'string' && body.ticketStoreId.trim() ? body.ticketStoreId.trim() : null;
  // Sem loja e com a chave Pix do organizador (o texto, mesmo vazio: null = não é por Pix): o ingresso é pago por
  // Pix e conferido à mão (ver pix.ts).
  if (!storeId && typeof body.ticketPixKey === 'string') {
    const key = parsePixKey(body.ticketPixKey);
    if (!key) return fail('ticketPixKeyInvalid', 'Informe a chave Pix que recebe os pagamentos (CPF, CNPJ, e-mail, telefone ou chave aleatória).');
    const price = parsePixPrice(body.ticketPixPrice);
    if (price === 'invalid') return fail('ticketPixPriceInvalid', 'Valor do ingresso inválido (ex.: 25,00).');
    return { ...NO_TICKET, ticketed: true, ticketPixKey: key, ticketPixPrice: price };
  }
  if (!storeId) return { ...NO_TICKET, ticketed: true };
  const store = getStore(db, storeId);
  if (!store || (store.ownerId !== me.id && existing?.ticketStoreId !== storeId)) return fail('ticketStoreNotFound', 'Loja de ingressos não encontrada.');
  const product = typeof body.ticketProduct === 'string' ? body.ticketProduct.trim().slice(0, 500) : '';
  if (!product) return fail('ticketProductRequired', 'Informe o link do produto do ingresso na loja.');
  if (existing?.ticketed && existing.ticketStoreId === storeId && product === ticketProductText(existing)) {
    return {
      ticketed: true,
      ticketStoreId: storeId,
      ticketProductId: existing.ticketProductId,
      ticketVariantId: existing.ticketVariantId,
      ticketUrl: existing.ticketUrl,
      ticketTitle: existing.ticketTitle,
      ticketPixKey: null,
      ticketPixPrice: null,
    };
  }
  const ref = parseProductRef(product, store.domain);
  if (ref === 'invalid') {
    return fail('ticketProductInvalid', 'Cole o link da página do produto na loja (ex.: https://sualoja.com/products/ingresso).');
  }
  if (ref === 'otherStore') return fail('ticketProductOtherStore', `O link do produto precisa ser da loja ${store.domain}.`, { domain: store.domain });
  if (ref.kind === 'variant') return { ...NO_TICKET, ticketed: true, ticketStoreId: storeId, ticketVariantId: ref.variantId };
  const found = await fetchProduct(store.domain, ref, lookup);
  if (!found) {
    return fail('ticketProductNotFound', 'Não encontrei esse produto na loja. Confira o link: o produto precisa estar publicado na loja virtual.');
  }
  return { ...NO_TICKET, ticketed: true, ticketStoreId: storeId, ticketProductId: found.productId, ticketVariantId: found.variantId, ticketUrl: ref.url, ticketTitle: found.title };
}
