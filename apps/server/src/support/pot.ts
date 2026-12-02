// Pote do torneio mensal dos Almirantes.
//
// Cada apoio pago do plano Almirante põe R$ 10 no pote do mês (o resto cobre a taxa da Apoia.se e o app).
// O torneio do mês premia com inscritos suficientes:
//   de 8 a 15 inscritos   → 1º e 2º lugares (60% / 40%);
//   16 ou mais inscritos  → do 1º ao 4º lugar (50% / 30% / 15% / 5%).
// Com menos de 8, o pote acumula, mas por tempo limitado (conta o torneio que começou o acúmulo):
//   de 4 a 7 inscritos    → acumula 1 mês e é pago no mês seguinte;
//   menos de 4 inscritos  → acumula 2 meses e é pago no terceiro.
// No mês do pagamento obrigatório, o pote sai com quem se inscrever (1º e 2º; com 1 inscrito, tudo para ele;
// sem inscritos, segue acumulando). Os prêmios saem em reais inteiros; os centavos que sobram ficam no pote.

import type { DB } from '../db';
import { POT_PER_ALMIRANTE } from './tiers';

/** Taxa da Apoia.se sobre cada apoio. */
export const APOIASE_FEE = 0.13;
/** Com menos inscritos que isto, ninguém é premiado e o pote acumula (salvo no mês do pagamento obrigatório). */
export const POT_MIN_PLAYERS = 8;
/** De POT_LOW_PLAYERS a POT_MIN_PLAYERS − 1 inscritos, o pote acumula 1 mês; abaixo disso, 2 meses. */
export const POT_LOW_PLAYERS = 4;
/** A partir de quantos inscritos o prêmio vai até o 4º lugar. */
export const POT_TOP4_FROM = 16;
const SPLIT_TOP2 = [0.6, 0.4] as const;
const SPLIT_TOP4 = [0.5, 0.3, 0.15, 0.05] as const;

/** Mês civil (AAAA-MM) em Brasília (UTC−3, sem horário de verão). */
export const potMonth = (ms: number): string => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 7);
export const isPotMonth = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Quanto cada colocação leva (em reais inteiros) com `available` no pote e `players` inscritos; vazio = não premia.
 * `forced`: mês do pagamento obrigatório (o pote sai mesmo com menos de 8 inscritos).
 */
export function payoutPlan(available: number, players: number, forced = false): number[] {
  if (available < 1 || players < 1 || (players < POT_MIN_PLAYERS && !forced)) return [];
  if (players === 1) return [Math.floor(available)];
  const split = players >= POT_TOP4_FROM ? SPLIT_TOP4 : SPLIT_TOP2;
  return split.map((share) => Math.floor(available * share));
}

/** Meses que o pote pode acumular a partir de um torneio que não premiou, pelo número de inscritos dele. */
export const rollLimit = (players: number): number => (players >= POT_LOW_PLAYERS ? 1 : 2);

export interface PotRollover {
  /** Meses seguidos (com torneio) em que o pote acumulou, até o mês anterior. */
  months: number;
  /** Quantos meses o acúmulo atual pode durar (definido pelo torneio que o começou); 0 = não está acumulando. */
  limit: number;
  /** Este mês o pote sai com quem se inscrever. */
  forced: boolean;
}

/**
 * O acúmulo do pote antes de `month`: conta os meses com torneio ligado que terminaram sem prêmio pago, desde o
 * último mês que pagou. Meses sem torneio ligado não contam.
 */
export function potRollover(db: DB, month: string): PotRollover {
  const rows = db
    .prepare(
      `SELECT pt.month AS month, COUNT(tp.user_id) AS players,
              EXISTS (SELECT 1 FROM pot_payouts pp WHERE pp.month = pt.month) AS paid
       FROM pot_tournaments pt LEFT JOIN tournament_players tp ON tp.tournament_id = pt.tournament_id
       WHERE pt.month < ? GROUP BY pt.month ORDER BY pt.month`,
    )
    .all(month) as unknown as Array<{ month: string; players: number; paid: number }>;
  let months = 0;
  let limit = 0;
  for (const r of rows) {
    if (r.paid) {
      months = 0;
      limit = 0;
      continue;
    }
    if (months === 0) limit = rollLimit(r.players);
    months++;
  }
  return { months, limit, forced: months > 0 && months >= limit };
}

export interface PotLedger {
  month: string;
  /** Apoios Almirante pagos no mês. */
  payments: number;
  /** Valor pago pelos apoiadores (R$). */
  gross: number;
  /** Taxa da Apoia.se (R$). */
  fee: number;
  /** O que entrou no pote este mês (R$). */
  pot: number;
  /** O que sobra para manter o app (R$): bruto − taxa − pote. */
  app: number;
  /** Acumulado de meses anteriores que ainda não foi pago (R$). */
  carryIn: number;
  /** Pote disponível para o torneio do mês (R$): acumulado + o do mês. */
  available: number;
  /** Prêmios já pagos deste mês (R$). */
  paidOut: number;
}

interface MonthRow {
  month: string;
  n: number;
  gross: number;
  fee: number;
}

/** Apoios Almirante por mês (Brasília): quantos, o valor pago e a taxa da Apoia.se. */
function paymentsByMonth(db: DB): MonthRow[] {
  return db
    .prepare(
      `SELECT strftime('%Y-%m', paid_at, '-3 hours') AS month, COUNT(*) AS n, SUM(amount) AS gross,
              SUM(CASE WHEN kind = 'Apoia.se' THEN amount * ? ELSE 0 END) AS fee
       FROM supporter_payments WHERE tier = 'almirante' AND currency = 'BRL' GROUP BY month ORDER BY month`,
    )
    .all(APOIASE_FEE) as unknown as MonthRow[];
}

function paidByMonth(db: DB): Map<string, number> {
  const rows = db.prepare('SELECT month, SUM(amount) AS paid FROM pot_payouts GROUP BY month').all() as unknown as Array<{ month: string; paid: number }>;
  return new Map(rows.map((r) => [r.month, r.paid]));
}

/** A contabilidade do pote de cada mês, do mais antigo ao `upTo` (inclusive), com o acumulado correndo. */
export function potLedgers(db: DB, upTo: string): PotLedger[] {
  const months = new Map(paymentsByMonth(db).map((r) => [r.month, r]));
  const paid = paidByMonth(db);
  const all = [...new Set([...months.keys(), ...paid.keys(), upTo])].filter((m) => m <= upTo).sort();
  let carry = 0;
  return all.map((month) => {
    const r = months.get(month);
    const payments = r?.n ?? 0;
    const gross = round2(r?.gross ?? 0);
    const fee = round2(r?.fee ?? 0);
    const pot = payments * POT_PER_ALMIRANTE;
    const paidOut = round2(paid.get(month) ?? 0);
    const ledger: PotLedger = {
      month,
      payments,
      gross,
      fee,
      pot,
      app: round2(gross - fee - pot),
      carryIn: round2(carry),
      available: round2(carry + pot),
      paidOut,
    };
    carry = Math.max(0, carry + pot - paidOut);
    return ledger;
  });
}

export const potLedger = (db: DB, month: string): PotLedger => potLedgers(db, month).find((l) => l.month === month)!;

/** O torneio ligado ao mês (null = nenhum). */
export const potTournamentId = (db: DB, month: string): string | null =>
  (db.prepare('SELECT tournament_id AS id FROM pot_tournaments WHERE month = ?').get(month) as { id: string } | undefined)?.id ?? null;

/** O torneio é o de algum pote (inscrição só de Almirantes)? */
export const isPotTournament = (db: DB, tournamentId: string): boolean =>
  Boolean(db.prepare('SELECT 1 FROM pot_tournaments WHERE tournament_id = ?').get(tournamentId));
