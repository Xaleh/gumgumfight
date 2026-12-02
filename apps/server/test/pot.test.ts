import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { createSession, type Role, setSupporter, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, openDb } from '../src/db';
import { seed } from '../src/seed';
import { payoutPlan, potLedgers, potMonth, potRollover } from '../src/support/pot';
import type { SupporterTier } from '../src/support/tiers';

// 2026-10-20 12:00 em Brasília.
const T0 = Date.parse('2026-10-20T15:00:00Z');

function setup() {
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true, support: { coffeeUrl: 'https://ko-fi.com/x' } }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => T0 });
  return { db, app };
}
type App = ReturnType<typeof buildApp>;

let n = 0;
function login(db: DB, opts: { role?: Role; tier?: SupporterTier } = {}) {
  n++;
  const u = upsertGoogleUser(db, { sub: `pot-${n}`, email: `pot${n}@example.com`, emailVerified: true, name: `Pot${n}`, picture: null });
  if (opts.role) setUserRole(db, u.id, opts.role);
  if (opts.tier) setSupporter(db, u.id, opts.tier, null);
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-pot${n}-0123456789abcdef` } };
}
const req = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: { headers: Record<string, string> }, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, payload });

/** Apoios Almirante pagos na Apoia.se (R$ 15 cada) em `paidAt`. */
function pay(db: DB, count: number, paidAt: string, kind = 'Apoia.se') {
  for (let i = 0; i < count; i++) {
    db.prepare("INSERT INTO supporter_payments (id, email, kind, tier, amount, currency, paid_at) VALUES (?, ?, ?, 'almirante', 15, 'BRL', ?)").run(
      `p-${paidAt}-${i}-${kind}`,
      `x${i}@example.com`,
      kind,
      paidAt,
    );
  }
}

describe('pote: regras de premiação', () => {
  it('menos de 8 inscritos acumula; 8 a 15 premia 1º e 2º; 16 ou mais premia até o 4º', () => {
    expect(payoutPlan(200, 7)).toEqual([]);
    expect(payoutPlan(0, 20)).toEqual([]);
    expect(payoutPlan(104, 8)).toEqual([62, 41]);
    expect(payoutPlan(150, 15)).toEqual([90, 60]);
    expect(payoutPlan(160, 16)).toEqual([80, 48, 24, 8]);
    // Reais inteiros: os centavos que sobram ficam no pote.
    expect(payoutPlan(105, 20)).toEqual([52, 31, 15, 5]);
  });

  it('no mês do pagamento obrigatório o pote sai com quem se inscrever', () => {
    expect(payoutPlan(100, 3, true)).toEqual([60, 40]);
    expect(payoutPlan(100, 1, true)).toEqual([100]);
    expect(payoutPlan(100, 0, true)).toEqual([]);
    expect(payoutPlan(100, 16, true)).toEqual([50, 30, 15, 5]);
  });

  it('mês civil de Brasília', () => {
    expect(potMonth(Date.parse('2026-11-01T02:00:00Z'))).toBe('2026-10');
    expect(potMonth(Date.parse('2026-11-01T04:00:00Z'))).toBe('2026-11');
  });
});

describe('pote: contabilidade', () => {
  it('R$ 10 de cada apoio Almirante vai ao pote; a taxa de 13% da Apoia.se e o resto do app aparecem à parte; o pote acumula', () => {
    const { db } = setup();
    pay(db, 4, '2026-09-10T15:00:00Z');
    pay(db, 3, '2026-10-05T15:00:00Z');
    // Outros planos e doações não entram no pote.
    db.prepare("INSERT INTO supporter_payments (id, email, kind, tier, amount, currency, paid_at) VALUES ('g1', 'g@example.com', 'Apoia.se', 'grumete', 5, 'BRL', '2026-10-06T15:00:00Z')").run();
    const [sep, oct] = potLedgers(db, '2026-10');
    expect(sep).toMatchObject({ month: '2026-09', payments: 4, gross: 60, pot: 40, carryIn: 0, available: 40 });
    expect(sep.fee).toBeCloseTo(7.8, 2);
    expect(sep.app).toBeCloseTo(12.2, 2);
    expect(oct).toMatchObject({ month: '2026-10', payments: 3, pot: 30, carryIn: 40, available: 70, paidOut: 0 });
    // Pix e outras fontes sem taxa conhecida: sem desconto.
    pay(db, 1, '2026-10-07T15:00:00Z', 'Subscription');
    expect(potLedgers(db, '2026-10')[1]).toMatchObject({ payments: 4, pot: 40, available: 80 });
  });
});

describe('pote: torneio mensal dos Almirantes', () => {
  it('a inscrição do torneio ligado ao pote é só de Almirantes; o admin liga, paga o prêmio pelo plano e o pote público mostra tudo', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    const almirantes = Array.from({ length: 8 }, () => login(db, { tier: 'almirante' }));
    const capitao = login(db, { tier: 'capitao' });
    pay(db, 8, '2026-10-02T15:00:00Z');

    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: 'Torneio de outubro', format: 'egb', structure: 'swiss' })).json();
    expect((await req(app, 'PUT', '/api/admin/support/pot/2026-10/tournament', capitao, { tournamentId: t.id })).statusCode).toBe(403);
    expect((await req(app, 'PUT', '/api/admin/support/pot/2026-10/tournament', admin, { tournamentId: 'nao-existe' })).statusCode).toBe(404);
    expect((await req(app, 'PUT', '/api/admin/support/pot/2026-10/tournament', admin, { tournamentId: t.id })).json().tournament).toMatchObject({ id: t.id, players: 0 });

    // Só Almirante se inscreve; Capitão e quem não apoia não.
    const reg = (who: { headers: Record<string, string> }) => req(app, 'POST', `/api/tournaments/${t.id}/register`, who, { deckId: 'st01-luffy' });
    const denied = await reg(capitao);
    expect(denied.statusCode).toBe(403);
    expect(denied.json().error).toMatch(/Almirante/);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, capitao)).json().canRegister).toBe(false);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, almirantes[0])).json().canRegister).toBe(true);
    for (const a of almirantes) expect((await reg(a)).statusCode).toBe(200);

    // 8 inscritos e R$ 80 no pote: 1º e 2º lugares (60% / 40%).
    const view = (await req(app, 'GET', '/api/admin/support/pot/2026-10', admin)).json();
    expect(view.plan).toEqual([48, 32]);
    const pay1 = (place: number, who: { id: string }) => req(app, 'POST', '/api/admin/support/pot/2026-10/payouts', admin, { place, userId: who.id });
    // Só depois do fim do torneio.
    expect((await pay1(1, almirantes[0])).statusCode).toBe(409);
    db.prepare("UPDATE tournaments SET status = 'finished' WHERE id = ?").run(t.id);
    expect((await pay1(3, almirantes[0])).statusCode).toBe(409);
    expect((await pay1(1, capitao)).statusCode).toBe(400);
    expect((await pay1(1, almirantes[0])).json().payouts).toEqual([expect.objectContaining({ place: 1, amount: 48, userId: almirantes[0].id })]);
    expect((await pay1(1, almirantes[1])).statusCode).toBe(409);
    expect((await pay1(2, almirantes[0])).statusCode).toBe(409);
    expect((await pay1(2, almirantes[1])).statusCode).toBe(200);
    // Com prêmio pago, o torneio não troca mais.
    expect((await req(app, 'PUT', '/api/admin/support/pot/2026-10/tournament', admin, { tournamentId: null })).statusCode).toBe(409);

    const pub = (await req(app, 'GET', '/api/support/pot')).json();
    expect(pub).toMatchObject({
      rules: { perSupport: 10, minPlayers: 8, top4From: 16 },
      month: '2026-10',
      ledger: { payments: 8, pot: 80, paidOut: 80 },
      tournament: { id: t.id, status: 'finished', players: 8 },
    });
    expect(pub.payouts.map((p: { place: number; amount: number }) => [p.place, p.amount])).toEqual([
      [1, 48],
      [2, 32],
    ]);
    // O público não vê e-mail nem id de conta.
    expect(JSON.stringify(pub)).not.toMatch(/example\.com|userId/);

    // Desfazer um pagamento registrado por engano.
    const undone = await req(app, 'DELETE', '/api/admin/support/pot/2026-10/payouts/2', admin);
    expect(undone.json().payouts).toHaveLength(1);
  });

  it('com menos de 8 inscritos ninguém é premiado e o pote vai para o mês seguinte', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    pay(db, 5, '2026-10-02T15:00:00Z');
    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: 'Pouca gente', format: 'egb', structure: 'swiss' })).json();
    await req(app, 'PUT', '/api/admin/support/pot/2026-10/tournament', admin, { tournamentId: t.id });
    for (let i = 0; i < 7; i++) {
      const a = login(db, { tier: 'almirante' });
      await req(app, 'POST', `/api/tournaments/${t.id}/register`, a, { deckId: 'st01-luffy' });
    }
    db.prepare("UPDATE tournaments SET status = 'finished' WHERE id = ?").run(t.id);
    const view = (await req(app, 'GET', '/api/admin/support/pot/2026-10', admin)).json();
    expect(view.plan).toEqual([]);
    const first = view.candidates[0];
    expect((await req(app, 'POST', '/api/admin/support/pot/2026-10/payouts', admin, { place: 1, userId: first.userId })).statusCode).toBe(409);
    // Novembro começa com os R$ 50 de outubro.
    expect(potLedgers(db, '2026-11').at(-1)).toMatchObject({ month: '2026-11', carryIn: 50, available: 50 });
  });

  /** Liga ao mês um torneio com `k` Almirantes inscritos, já terminado. */
  async function monthWith(db: DB, app: App, admin: { headers: Record<string, string> }, month: string, k: number) {
    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: `Torneio ${month}`, format: 'egb', structure: 'swiss' })).json();
    await req(app, 'PUT', `/api/admin/support/pot/${month}/tournament`, admin, { tournamentId: t.id });
    for (let i = 0; i < k; i++) {
      const a = login(db, { tier: 'almirante' });
      await req(app, 'POST', `/api/tournaments/${t.id}/register`, a, { deckId: 'st01-luffy' });
    }
    db.prepare("UPDATE tournaments SET status = 'finished' WHERE id = ?").run(t.id);
    return (await req(app, 'GET', `/api/admin/support/pot/${month}`, admin)).json();
  }

  it('de 4 a 7 inscritos o pote acumula 1 mês e sai no seguinte, com quem se inscrever', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    pay(db, 6, '2026-09-02T15:00:00Z');
    const sep = await monthWith(db, app, admin, '2026-09', 5);
    expect(sep).toMatchObject({ plan: [], rollover: { months: 0, forced: false } });
    expect(potRollover(db, '2026-10')).toEqual({ months: 1, limit: 1, forced: true });
    // Outubro: só 3 inscritos, mas é o mês obrigatório: R$ 60 de setembro, 60% / 40%.
    const oct = await monthWith(db, app, admin, '2026-10', 3);
    expect(oct).toMatchObject({ plan: [36, 24], rollover: { forced: true } });
    await req(app, 'POST', '/api/admin/support/pot/2026-10/payouts', admin, { place: 1, userId: oct.candidates[0].userId });
    // Pagou: o acúmulo zera.
    expect(potRollover(db, '2026-11')).toEqual({ months: 0, limit: 0, forced: false });
  });

  it('com menos de 4 inscritos o pote acumula 2 meses e sai no terceiro; mês sem torneio não conta', async () => {
    const { db, app } = setup();
    const admin = login(db, { role: 'admin' });
    pay(db, 3, '2026-08-02T15:00:00Z');
    expect((await monthWith(db, app, admin, '2026-08', 2)).plan).toEqual([]);
    // Setembro sem torneio ligado: não conta.
    expect(potRollover(db, '2026-10')).toEqual({ months: 1, limit: 2, forced: false });
    // Outubro com 6 inscritos: o acúmulo começou com menos de 4, então ainda acumula.
    expect((await monthWith(db, app, admin, '2026-10', 6)).plan).toEqual([]);
    expect(potRollover(db, '2026-11')).toEqual({ months: 2, limit: 2, forced: true });
    const nov = await monthWith(db, app, admin, '2026-11', 1);
    expect(nov.plan).toEqual([30]);
    // O pote público mostra o mês obrigatório.
    expect((await req(app, 'GET', '/api/support/pot')).json()).toMatchObject({ rules: { lowPlayers: 4 } });
  });
});
