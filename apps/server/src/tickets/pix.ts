// Ingresso pago por Pix, conferido à mão pelo organizador.
//
// O organizador cadastra no torneio a chave Pix que recebe (e, se quiser, o valor). O jogador faz o Pix, anexa
// o comprovante e informa a chave Pix dele, para receber um prêmio. O organizador vê o comprovante e aprova
// (a conta passa a ter acesso ao torneio: inscrição e lobby) ou recusa, com o motivo (o jogador manda outro).
// Depois do torneio, o organizador usa as chaves dos jogadores para pagar a premiação.
//
// Um pagamento por conta e torneio. O comprovante e a chave do jogador só são vistos por ele e por quem
// gerencia o torneio.

import { pictureType } from '../auth/store';
import { dataVersion } from '../cache';
import type { DB } from '../db';
import { fail, type PlayerError } from '../errors';

export type PixStatus = 'pending' | 'approved' | 'rejected';

/** Maior comprovante aceito (o navegador já reduz as fotos; um PDF de banco tem poucas centenas de KB). */
export const MAX_RECEIPT_BYTES = 3 * 1024 * 1024;
/** Maior valor de ingresso aceito: R$ 100.000,00. */
export const MAX_PIX_PRICE = 10_000_000;

export type ReceiptType = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';

export interface PixPayment {
  tournamentId: string;
  userId: string;
  status: PixStatus;
  /** Chave Pix do jogador para receber um prêmio. */
  prizeKey: string | null;
  hasReceipt: boolean;
  receiptType: ReceiptType | null;
  /** Motivo da recusa (o jogador vê). */
  note: string | null;
  sentAt: string;
  decidedAt: string | null;
}

type Row = {
  tournament_id: string;
  user_id: string;
  status: string;
  prize_key: string | null;
  receipt_type: string | null;
  has_receipt: number;
  note: string | null;
  sent_at: string;
  decided_at: string | null;
};

const COLS = 'tournament_id, user_id, status, prize_key, receipt_type, receipt IS NOT NULL AS has_receipt, note, sent_at, decided_at';

const toPayment = (r: Row): PixPayment => ({
  tournamentId: r.tournament_id,
  userId: r.user_id,
  status: r.status as PixStatus,
  prizeKey: r.prize_key,
  hasReceipt: Boolean(r.has_receipt),
  receiptType: (r.receipt_type as ReceiptType | null) ?? null,
  note: r.note,
  sentAt: r.sent_at,
  decidedAt: r.decided_at,
});

// ------------------------------------------------------------------ validação

/**
 * Chave Pix (do organizador ou do jogador): CPF, CNPJ, e-mail, telefone ou chave aleatória. Não confere o tipo:
 * só tira os espaços das pontas e recusa o vazio, o longo demais e o que tem quebra de linha.
 */
export function parsePixKey(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const key = v.trim();
  if (key.length < 3 || key.length > 100 || /[\r\n\t]/.test(key)) return null;
  return key;
}

/** Valor em reais ("25", "25,50", "R$ 1.234,00" ou um número) → centavos; null = vazio; 'invalid' = não é um valor. */
export function parsePixPrice(v: unknown): number | null | 'invalid' {
  if (v === null || v === undefined || v === '') return null;
  let n: number;
  if (typeof v === 'number') n = v;
  else if (typeof v === 'string') {
    let s = v.replace(/R\$|\s/gi, '');
    if (!s) return null;
    // "1.234,56" (vírgula decimal) ou "1234.56" (ponto decimal).
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return 'invalid';
    n = Number(s);
  } else return 'invalid';
  const cents = Math.round(n * 100);
  if (!Number.isFinite(cents) || cents <= 0 || cents > MAX_PIX_PRICE) return 'invalid';
  return cents;
}

/** Tipo do comprovante pelos primeiros bytes (não pelo que o navegador diz): foto JPEG, PNG ou WebP, ou PDF. */
export function receiptType(data: Uint8Array): ReceiptType | null {
  const pic = pictureType(data);
  if (pic) return pic;
  if (data.length > 4 && data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46) return 'application/pdf';
  return null;
}

/** Comprovante enviado como data URL, ou o erro (400 tipo inválido, 413 grande demais). */
export function readReceipt(raw: unknown): { data: Buffer; type: ReceiptType } | ({ code: 400 | 413 } & PlayerError) {
  const invalid = { code: 400 as const, ...fail('pixReceiptInvalid', 'Anexe o comprovante como foto (JPG, PNG ou WebP) ou PDF.') };
  const m = typeof raw === 'string' ? /^data:[a-z]+\/[a-z0-9+.-]+;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(raw) : null;
  if (!m) return invalid;
  if (m[1].length > Math.ceil(MAX_RECEIPT_BYTES / 3) * 4) {
    const mb = MAX_RECEIPT_BYTES / (1024 * 1024);
    return { code: 413, ...fail('pixReceiptTooBig', `O comprovante pode ter até ${mb} MB.`, { mb }) };
  }
  const data = Buffer.from(m[1], 'base64');
  const type = receiptType(data);
  return type ? { data, type } : invalid;
}

// ------------------------------------------------------------------ pagamentos

export function getPixPayment(db: DB, tournamentId: string, userId: string): PixPayment | null {
  const r = db.prepare(`SELECT ${COLS} FROM ticket_pix_payments WHERE tournament_id = ? AND user_id = ?`).get(tournamentId, userId) as Row | undefined;
  return r ? toPayment(r) : null;
}

/** O pagamento da conta neste torneio foi aprovado (ela pode se inscrever e abrir o lobby)? */
export function pixApproved(db: DB, tournamentId: string, userId: string): boolean {
  return Boolean(db.prepare("SELECT 1 FROM ticket_pix_payments WHERE tournament_id = ? AND user_id = ? AND status = 'approved'").get(tournamentId, userId));
}

/**
 * O jogador manda (ou troca) o comprovante e a chave dele. Sem pagamento, ou com o recusado, o comprovante é
 * obrigatório e o pagamento volta a esperar o organizador. Esperando, o comprovante novo substitui o anterior (ou
 * só a chave muda). Aprovado, só a chave muda: o comprovante já foi conferido.
 */
export function submitPix(
  db: DB,
  tournamentId: string,
  userId: string,
  prizeKey: string,
  receipt: { data: Buffer; type: ReceiptType } | null,
  at: string,
): 'ok' | 'receiptRequired' {
  const cur = getPixPayment(db, tournamentId, userId);
  dataVersion.bump();
  if (cur?.status === 'approved' || (cur?.status === 'pending' && !receipt)) {
    db.prepare('UPDATE ticket_pix_payments SET prize_key = ? WHERE tournament_id = ? AND user_id = ?').run(prizeKey, tournamentId, userId);
    return 'ok';
  }
  if (!receipt) return 'receiptRequired';
  db.prepare(
    `INSERT INTO ticket_pix_payments (tournament_id, user_id, status, prize_key, receipt, receipt_type, note, sent_at)
     VALUES (?, ?, 'pending', ?, ?, ?, NULL, ?)
     ON CONFLICT (tournament_id, user_id) DO UPDATE SET status = 'pending', prize_key = excluded.prize_key, receipt = excluded.receipt,
       receipt_type = excluded.receipt_type, note = NULL, sent_at = excluded.sent_at, decided_at = NULL, decided_by = NULL`,
  ).run(tournamentId, userId, prizeKey, receipt.data, receipt.type, at);
  return 'ok';
}

/** O organizador aprova ou recusa (com o motivo). Devolve false sem pagamento. */
export function decidePix(db: DB, tournamentId: string, userId: string, status: 'approved' | 'rejected', note: string | null, by: string, at: string): boolean {
  dataVersion.bump();
  return (
    Number(
      db
        .prepare('UPDATE ticket_pix_payments SET status = ?, note = ?, decided_at = ?, decided_by = ? WHERE tournament_id = ? AND user_id = ?')
        .run(status, status === 'rejected' ? note : null, at, by, tournamentId, userId).changes,
    ) > 0
  );
}

export function pixReceipt(db: DB, tournamentId: string, userId: string): { data: Uint8Array; type: ReceiptType } | null {
  const r = db
    .prepare('SELECT receipt AS data, receipt_type AS type FROM ticket_pix_payments WHERE tournament_id = ? AND user_id = ? AND receipt IS NOT NULL')
    .get(tournamentId, userId) as { data: Uint8Array; type: ReceiptType } | undefined;
  return r ?? null;
}

export interface PixEntry extends PixPayment {
  /** Apelido público de quem pagou (null = conta sem perfil). */
  name: string | null;
  /** Está inscrito no torneio. */
  registered: boolean;
}

/** Os pagamentos do torneio: os que esperam primeiro, depois do mais novo para o mais antigo. */
export function listPixPayments(db: DB, tournamentId: string): PixEntry[] {
  const rows = db
    .prepare(
      `SELECT k.tournament_id, k.user_id, k.status, k.prize_key, k.receipt_type, k.receipt IS NOT NULL AS has_receipt, k.note, k.sent_at,
         k.decided_at, p.name AS name, (tp.user_id IS NOT NULL) AS registered
       FROM ticket_pix_payments k
       LEFT JOIN players p ON p.owner_hash = 'user:' || k.user_id
       LEFT JOIN tournament_players tp ON tp.tournament_id = k.tournament_id AND tp.user_id = k.user_id
       WHERE k.tournament_id = ?
       ORDER BY (k.status = 'pending') DESC, k.sent_at DESC`,
    )
    .all(tournamentId) as Array<Row & { name: string | null; registered: number }>;
  return rows.map((r) => ({ ...toPayment(r), name: r.name, registered: Boolean(r.registered) }));
}
