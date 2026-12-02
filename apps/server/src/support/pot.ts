// Pote do torneio mensal dos Almirantes.
//
// Cada apoio pago do plano Almirante põe R$ 10 no pote do mês (o resto cobre a taxa da Apoia.se e o app).
// O torneio do mês só premia com inscritos suficientes; senão o pote acumula para o mês seguinte:
//   menos de 8 inscritos  → ninguém é premiado, o pote acumula;
//   de 8 a 15 inscritos   → 1º e 2º lugares (60% / 40%);
//   16 ou mais inscritos  → do 1º ao 4º lugar (50% / 30% / 15% / 5%).
// Os prêmios saem em reais inteiros; os centavos que sobram ficam no pote.

import type { DB } from '../db';
import { POT_PER_ALMIRANTE } from './tiers';

/** Taxa da Apoia.se sobre cada apoio. */
export const APOIASE_FEE = 0.13;
/** Com menos inscritos que isto, ninguém é premiado e o pote acumula. */
export const POT_MIN_PLAYERS = 8;
/** A partir de quantos inscritos o prêmio vai até o 4º lugar. */
export const POT_TOP4_FROM = 16;
const SPLIT_TOP2 = [0.6, 0.4] as const;
const SPLIT_TOP4 = [0.5, 0.3, 0.15, 0.05] as const;

/** Mês civil (AAAA-MM) em Brasília (UTC−3, sem horário de verão). */
export const potMonth = (ms: number): string => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 7);
export const isPotMonth = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Quanto cada colocação leva (em reais inteiros) com `available` no pote e `players` inscritos; vazio = não premia. */
export function payoutPlan(available: number, players: number): number[] {
  if (players < POT_MIN_PLAYERS || available < 1) return [];
  const split = players >= POT_TOP4_FROM ? SPLIT_TOP4 : SPLIT_TOP2;
  return split.map((share) => Math.floor(available * share));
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
