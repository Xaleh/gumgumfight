import { type Action, actingPlayer, type Aliases, aliasRefs, type CardData, cardDef, HIDDEN_CARD, legalActions, type PlayerId } from '@gumgum/engine';
import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app';
import { dataVersion } from '../src/cache';
import { proxiedImageUrl } from '../src/card-images';
import { createSession, getUser, type Role, setUserRole, upsertGoogleUser } from '../src/auth/store';
import { type DB, getCards, getDeck, openDb, upsertCards } from '../src/db';
import { createCall, listFinished, registerPlayer, resolveCalls } from '../src/tournaments/store';
import { listReports, matchReplay } from '../src/reports/store';
import type { Lobby } from '../src/online/lobby';
import { type Connection, INACTIVE_MS } from '../src/online/room';
import { seed } from '../src/seed';
import { renamePlayer } from '../src/stats/store';
import { AUTO_START_GRACE_MS, CHECK_IN_MS, DEFAULT_TOLERANCE_MIN, type TickResult } from '../src/tournaments/clock';
import {
  bracketFits,
  bracketOrder,
  bracketSize,
  elimBestOf,
  elimLabel,
  fitBracket,
  higherSeed,
  manualFirstRound,
  sideSeed,
  singleFirstRound,
  singleNextRound,
  slotSeeds,
  standings,
  swissPairings,
  swissRounds,
  type TMatch,
  type TPlayer,
} from '../src/tournaments/pairing';

const players = (n: number): TPlayer[] => Array.from({ length: n }, (_, i) => ({ userId: `p${i + 1}`, seed: i + 1, dropped: false }));

describe('torneios: pareamentos e classificação', () => {
  it('rodadas sugeridas e chave da eliminação simples', () => {
    expect([2, 4, 5, 8, 9, 32].map(swissRounds)).toEqual([1, 2, 3, 3, 4, 5]);
    expect(bracketOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
    // 5 jogadores: chave de 8, os 3 primeiros cabeças de chave ficam de bye.
    expect(singleFirstRound(players(5))).toEqual([
      { p1: 'p1', p2: null },
      { p1: 'p4', p2: 'p5' },
      { p1: 'p2', p2: null },
      { p1: 'p3', p2: null },
    ]);
  });

  it('suíço: bye para o último colocado sem bye, sem repetir confrontos', () => {
    const ps = players(5);
    const r1 = swissPairings(ps, []);
    expect(r1.find((p) => p.p2 === null)).toEqual({ p1: 'p5', p2: null });
    const matches: TMatch[] = [];
    const play = (round: number, pairs: typeof r1) =>
      pairs.forEach((p, i) => matches.push({ round, stage: 'swiss', table: i + 1, p1: p.p1, p2: p.p2, result: p.p2 ? 'p1' : 'bye' }));
    play(1, r1);
    for (let round = 2; round <= 4; round++) {
      const pairs = swissPairings(ps, matches);
      const bye = pairs.find((p) => p.p2 === null)!;
      // Ninguém recebe dois byes enquanto houver quem não teve.
      expect(matches.filter((m) => m.p2 === null).map((m) => m.p1)).not.toContain(bye.p1);
      for (const p of pairs.filter((x) => x.p2)) {
        expect(matches.some((m) => (m.p1 === p.p1 && m.p2 === p.p2) || (m.p1 === p.p2 && m.p2 === p.p1))).toBe(false);
      }
      play(round, pairs);
    }
  });

  it('suíço: quem desistiu não é pareado', () => {
    const ps = players(4);
    ps[1].dropped = true;
    const pairs = swissPairings(ps, []);
    expect(pairs.flatMap((p) => [p.p1, p.p2])).not.toContain('p2');
    expect(pairs.filter((p) => p.p2 === null)).toHaveLength(1);
  });

  it('classificação: pontos, depois % de vitórias dos oponentes; o top cut fica acima', () => {
    const ps = players(4);
    const m = (round: number, p1: string, p2: string, result: TMatch['result'], stage: TMatch['stage'] = 'swiss'): TMatch => ({
      round,
      stage,
      table: 1,
      p1,
      p2,
      result,
    });
    const matches = [m(1, 'p1', 'p2', 'p1'), m(1, 'p3', 'p4', 'p1'), m(2, 'p1', 'p4', 'p2'), m(2, 'p2', 'p3', 'p1')];
    const s = standings(ps, matches);
    // Todos ficaram 1-1 (3 pontos): o desempate decide e é estável.
    expect(new Set(s.map((r) => r.rank))).toEqual(new Set([1, 2, 3, 4]));
    // Top cut: quem venceu a final é 1º, quem perdeu é 2º, mesmo com menos pontos no suíço.
    const last = s[3].userId;
    const other = s[2].userId;
    const withCut = standings(ps, [...matches, m(3, last, other, 'p1', 'elim')]);
    expect(withCut.slice(0, 2).map((r) => [r.userId, r.alive])).toEqual([
      [last, true],
      [other, false],
    ]);
    expect(withCut[0]).toMatchObject({ inElim: true, elimWins: 1, rank: 1 });
  });

  it('empate em pontos, OMW e OOMW: decide a ordem sorteada no início', () => {
    const ps: TPlayer[] = [
      { userId: 'a', seed: 3, dropped: false },
      { userId: 'b', seed: 1, dropped: false },
      { userId: 'c', seed: 2, dropped: false },
    ];
    expect(standings(ps, []).map((r) => r.userId)).toEqual(['b', 'c', 'a']);
    // Piso de 33%: quem perdeu tudo conta como 33% no OMW de quem o enfrentou.
    const m: TMatch = { round: 1, stage: 'swiss', table: 1, p1: 'a', p2: 'b', result: 'p1' };
    expect(standings(ps, [m]).find((r) => r.userId === 'a')!.omw).toBeCloseTo(1 / 3);
  });

  it('melhor de N por fase da eliminatória', () => {
    const cfg = { bo3From: 8, bo5From: 2 };
    expect([16, 8, 4, 2].map((n) => elimBestOf(n, cfg))).toEqual([1, 3, 3, 5]);
    expect(elimBestOf(2, { bo3From: null, bo5From: null })).toBe(1);
    expect([2, 4, 8, 16, 32].map(elimLabel)).toEqual(['Final', 'Semifinal', 'Quartas de final', 'Oitavas de final', 'Rodada de 32']);
  });

  it('derrota sem oponente (inscrição atrasada): conta como jogada e perdida, não é bye nem mexe no OMW', () => {
    const ps = players(4);
    const late: TPlayer = { userId: 'late', seed: 5, dropped: false };
    const r1: TMatch[] = [
      { round: 1, stage: 'swiss', table: 1, p1: 'p1', p2: 'p2', result: 'p1' },
      { round: 1, stage: 'swiss', table: 2, p1: 'p3', p2: 'p4', result: 'p1' },
      { round: 1, stage: 'swiss', table: 3, p1: 'late', p2: null, result: 'loss' },
    ];
    const s = standings([...ps, late], r1);
    expect(s.find((r) => r.userId === 'late')).toMatchObject({ points: 0, wins: 0, losses: 1, byes: 0, omw: 0 });
    // O OMW de quem jogou não muda com a derrota do atrasado.
    expect(s.find((r) => r.userId === 'p1')!.omw).toBeCloseTo(1 / 3);
    // Com 5 jogadores, o bye da rodada 2 vai para o último colocado sem bye: o atrasado.
    expect(swissPairings([...ps, late], r1).find((p) => p.p2 === null)).toEqual({ p1: 'late', p2: null });
  });

  it('eliminação simples: vencedores avançam; quem desistiu dá bye', () => {
    const ps = players(4);
    const r1: TMatch[] = singleFirstRound(ps).map((p, i) => ({ round: 1, stage: 'elim', table: i + 1, ...p, result: 'p1' }));
    expect(r1.map((m) => [m.p1, m.p2])).toEqual([
      ['p1', 'p4'],
      ['p2', 'p3'],
    ]);
    expect(singleNextRound(ps, r1)).toEqual([{ p1: 'p1', p2: 'p2' }]);
    ps[1].dropped = true;
    expect(singleNextRound(ps, r1)).toEqual([{ p1: 'p1', p2: null }]);
    const s = standings(ps, r1);
    expect(s[0]).toMatchObject({ userId: 'p1', alive: true });
    expect(s.find((r) => r.userId === 'p4')!.alive).toBe(false);
  });

  it('cabeças de chave: numeração única ou uma por lado da chave, e quem é o mais alto de uma partida', () => {
    expect(slotSeeds(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
    // Duas chaves que só se encontram na final: cada metade tem a sua numeração, na mesma ordem.
    expect(slotSeeds(8, true)).toEqual([1, 4, 2, 3, 1, 4, 2, 3]);
    expect(bracketOrder(8).map((seed) => sideSeed(seed, 8, true))).toEqual([1, 4, 2, 3, 1, 4, 2, 3]);
    expect(bracketOrder(16).map((seed) => sideSeed(seed, 16, true))).toEqual(slotSeeds(16, true));
    expect(sideSeed(7, 8, false)).toBe(7);
    // Só com a final não há dois lados.
    expect([slotSeeds(2, true), sideSeed(2, 2, true)]).toEqual([[1, 2], 2]);
    // O mais alto é o de menor número; números iguais (um de cada lado) ou alguém sem número: vale o sorteio.
    const seeds = new Map([['a', 1], ['b', 4], ['c', 1]]);
    expect([higherSeed(seeds, 'a', 'b'), higherSeed(seeds, 'b', 'a')]).toEqual(['a', 'a']);
    expect([higherSeed(seeds, 'a', 'c'), higherSeed(seeds, 'a', 'x'), higherSeed(seeds, 'a', null)]).toEqual([null, null, null]);
  });

  it('disputa de 3º lugar: os perdedores das semifinais jogam na rodada da final, e quem vence fica em 3º', () => {
    const ps = players(4);
    const semis = (r2: TMatch['result'] = 'p1'): TMatch[] => singleFirstRound(ps).map((p, i) => ({ round: 1, stage: 'elim', table: i + 1, ...p, result: i ? r2 : 'p1' }));
    // p1 vence p4 e p2 vence p3: a final e, com a opção, a disputa entre p4 e p3.
    expect(singleNextRound(ps, semis())).toEqual([{ p1: 'p1', p2: 'p2' }]);
    expect(singleNextRound(ps, semis(), true)).toEqual([
      { p1: 'p1', p2: 'p2' },
      { p1: 'p4', p2: 'p3', third: true },
    ]);
    // Derrota dupla numa semifinal: dali não vem ninguém, nem para a final nem para o 3º lugar.
    expect(singleNextRound(ps, semis('none'), true)).toEqual([
      { p1: 'p1', p2: null },
      { p1: 'p4', p2: null, third: true },
    ]);
    // Antes das semifinais não há disputa.
    const eight = players(8);
    const quarters: TMatch[] = singleFirstRound(eight).map((p, i) => ({ round: 1, stage: 'elim', table: i + 1, ...p, result: 'p1' }));
    expect(singleNextRound(eight, quarters, true).some((p) => p.third)).toBe(false);

    // Classificação: enquanto a disputa não acaba, os dois seguem no torneio; depois, quem venceu fica em 3º.
    const final = (third: TMatch['result']): TMatch[] => [
      ...semis(),
      { round: 2, stage: 'elim', table: 1, p1: 'p1', p2: 'p2', result: 'p2' },
      { round: 2, stage: 'elim', table: 2, p1: 'p4', p2: 'p3', result: third, third: true },
    ];
    expect(standings(ps, final(null)).map((s) => [s.userId, s.alive])).toEqual([['p2', true], ['p1', false], ['p3', true], ['p4', true]]);
    expect(standings(ps, final('p1')).map((s) => [s.userId, s.alive])).toEqual([['p2', true], ['p1', false], ['p4', false], ['p3', false]]);
    expect(standings(ps, final('p2')).map((s) => s.userId)).toEqual(['p2', 'p1', 'p3', 'p4']);
    // A disputa não conta como vitória na chave: o 3º não passa o vice.
    expect(standings(ps, final('p1')).map((s) => s.elimWins)).toEqual([2, 1, 0, 0]);
    // Quem perdeu a semifinal e saiu do torneio não disputa: o outro fica sozinho na mesa, em 3º.
    ps[2].dropped = true;
    expect(singleNextRound(ps, semis(), true)[1]).toEqual({ p1: 'p4', p2: null, third: true });
  });

  it('chave montada pelo organizador: vale só com todos os inscritos e sem mesa vazia; vira as mesas da primeira rodada', () => {
    expect([2, 3, 4, 5, 8, 9].map(bracketSize)).toEqual([2, 4, 4, 8, 8, 16]);
    const ids = ['a', 'b', 'c'];
    expect(bracketFits(['a', null, 'b', 'c'], ids)).toBe(true);
    expect(bracketFits([null, 'a', 'c', 'b'], ids)).toBe(true);
    // Tamanho errado, alguém de fora, alguém faltando, alguém repetido, mesa vazia.
    for (const bad of [['a', 'b'], ['a', 'b', 'c', null, null, null, null, null], ['a', 'b', 'c', 'x'], ['a', 'b', null, null], ['a', 'a', 'b', 'c'], ['a', 'b', 'c', 'c']]) {
      expect([bad, bracketFits(bad, ids)]).toEqual([bad, false]);
    }
    expect(bracketFits([], [])).toBe(false);
    // Mesas na ordem da chave; quem está sozinho na mesa passa de bye (em qualquer das duas vagas).
    expect(manualFirstRound(['a', null, 'b', 'c'])).toEqual([
      { p1: 'a', p2: null },
      { p1: 'b', p2: 'c' },
    ]);
    expect(manualFirstRound([null, 'c', 'b', 'a'])).toEqual([
      { p1: 'c', p2: null },
      { p1: 'b', p2: 'a' },
    ]);
    // Os vencedores das mesas vizinhas se cruzam: a ordem das mesas desenha a chave.
    const r1: TMatch[] = manualFirstRound(['d', 'a', 'c', 'b', 'e', null, 'f', null]).map((p, i) => ({ round: 1, stage: 'elim', table: i + 1, ...p, result: p.p2 ? 'p2' : 'bye' }));
    const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((userId, i) => ({ userId, seed: i + 1, dropped: false }));
    expect(singleNextRound(six, r1)).toEqual([
      { p1: 'a', p2: 'b' },
      { p1: 'e', p2: 'f' },
    ]);
  });

  it('chave montada: ajuste sem sorteio a quem entrou ou saiu depois, mantendo os confrontos que ainda cabem', () => {
    const fits = (slots: Array<string | null>, ids: string[]) => {
      expect([slots, bracketFits(slots, ids)]).toEqual([slots, true]);
      return slots;
    };
    // A chave que vale sai igual (o bye sempre na segunda vaga da mesa).
    expect(fitBracket(['c', 'a', 'b', 'd'], ['a', 'b', 'c', 'd'])).toEqual(['c', 'a', 'b', 'd']);
    expect(fitBracket([null, 'a', 'c', 'b'], ['a', 'b', 'c'])).toEqual(['a', null, 'c', 'b']);
    // Sem chave montada: o ponto de partida do editor, na ordem de inscrição, com os byes para os primeiros.
    expect(fitBracket([], ['a', 'b', 'c', 'd'])).toEqual(['a', 'b', 'c', 'd']);
    expect(fitBracket([], ['a', 'b', 'c', 'd', 'e'])).toEqual(['a', null, 'b', null, 'c', null, 'd', 'e']);
    expect(fitBracket([], [])).toEqual([]);
    expect(fitBracket([], ['a'])).toEqual(['a', null]);
    // Entrou mais um: ocupa a vaga de um bye (o último), sem mexer nos confrontos montados.
    expect(fitBracket(['a', 'b', 'c', 'd', 'e', null, 'f', null], ['a', 'b', 'c', 'd', 'e', 'f', 'g'])).toEqual(['a', 'b', 'c', 'd', 'e', null, 'f', 'g']);
    // Saiu um: o oponente fica de bye; saíram os dois de uma mesa: a mesa some e outra se desfaz para a chave fechar.
    expect(fitBracket(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], ['a', 'b', 'c', 'd', 'e', 'f', 'g'])).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', null]);
    expect(fitBracket(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], ['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['a', 'b', 'c', 'd', 'e', null, 'f', null]);
    // A chave cresce (9º inscrito: de 8 para 16 vagas) ou encolhe (de 5 para 4 jogadores: de 8 para 4 vagas).
    expect(fitBracket(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'])).toEqual(
      ['a', 'b', 'c', null, 'd', null, 'e', null, 'f', null, 'g', null, 'h', null, 'i', null],
    );
    expect(fitBracket(['a', 'b', 'c', null, 'd', null, 'e', null], ['a', 'b', 'c', 'd'])).toEqual(['a', 'b', 'c', 'd']);
    // Qualquer que seja a chave antiga e a lista nova, o resultado vale para a lista nova.
    const all = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'];
    for (let from = 1; from <= all.length; from++) {
      const saved = fitBracket([], all.slice(0, from)).reverse();
      for (let to = 1; to <= all.length; to++) {
        fits(fitBracket(saved, all.slice(0, to)), all.slice(0, to));
        fits(fitBracket(saved, all.slice(all.length - to)), all.slice(all.length - to));
      }
    }
  });
});

// ------------------------------------------------------------------ rotas

const DECKS = ['st01-luffy', 'st02-kid', 'st03-crocodile', 'st04-kaido'];

function setup(now?: () => number) {
  const db = openDb(':memory:');
  seed(db);
  const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now });
  return { db, app };
}
type App = ReturnType<typeof buildApp>;
/** Relógio dos torneios (início automático e W.O.), exposto pelo app. */
const TOLERANCE_MS_T = DEFAULT_TOLERANCE_MIN * 60_000;
const tick = (app: App) => (app as unknown as { tournamentTick: () => TickResult | null }).tournamentTick();

let n = 0;
function login(db: DB, role: Role = 'player') {
  const u = upsertGoogleUser(db, { sub: `sub-${++n}`, email: `u${n}@example.com`, emailVerified: true, name: `U${n}`, picture: null });
  setUserRole(db, u.id, role);
  // O código do navegador identifica o dono dos decks antes do login; cada conta usa um.
  return { id: u.id, headers: { cookie: `gg_session=${createSession(db, u.id)}`, 'x-deck-owner': `browser-${n}-0123456789abcdef` } };
}

const req = (app: App, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, who?: { headers: Record<string, string> }, payload?: object) =>
  app.inject({ method, url, headers: who?.headers ?? {}, payload });

/**
 * GET /api/tournaments/:id para jogadores e visitantes sai da parte comum (montada uma vez por
 * torneio): tem de dar o mesmo que o torneio montado só para quem pede. O ETag repete enquanto nada muda.
 */
async function sameAsFull(app: App, db: DB, tId: string, viewers: Array<ReturnType<typeof login> | null>) {
  const full = (app as unknown as { tournamentDetail: (id: string, u: unknown) => unknown }).tournamentDetail;
  for (const who of viewers) {
    const res = await req(app, 'GET', `/api/tournaments/${tId}`, who ?? undefined);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(JSON.parse(JSON.stringify(full(tId, who ? getUser(db, who.id) : null))));
    const again = await app.inject({ method: 'GET', url: `/api/tournaments/${tId}`, headers: { ...(who?.headers ?? {}), 'if-none-match': String(res.headers.etag) } });
    expect(again.statusCode).toBe(304);
  }
}

describe('torneios: rotas', () => {
  it('só organizadores e admins criam; o organizador gerencia o próprio torneio', async () => {
    const { db, app } = setup();
    const player = login(db);
    const org = login(db, 'organizer');
    const other = login(db, 'organizer');
    const admin = login(db, 'admin');
    const body = { name: 'Copa Grand Line', format: 'egb', structure: 'swiss' };
    expect((await req(app, 'POST', '/api/tournaments', undefined, body)).statusCode).toBe(401);
    expect((await req(app, 'POST', '/api/tournaments', player, body)).statusCode).toBe(403);
    expect((await req(app, 'POST', '/api/tournaments', org, { ...body, name: 'x' })).statusCode).toBe(400);
    expect((await req(app, 'POST', '/api/tournaments', org, { ...body, maxPlayers: 1 })).statusCode).toBe(400);
    const created = await req(app, 'POST', '/api/tournaments', org, { ...body, description: 'Bo1, 2 rodadas', rounds: 2 });
    expect(created.statusCode).toBe(201);
    const t = created.json();
    expect(t).toMatchObject({ name: 'Copa Grand Line', status: 'registration', canManage: true, totalRounds: 2, roundsAuto: false });
    expect(t.organizerName).toMatch(/^Pirata /);

    const list = (await req(app, 'GET', '/api/tournaments', player)).json();
    expect(list.canCreate).toBe(false);
    expect(list.tournaments).toHaveLength(1);
    expect((await req(app, 'GET', '/api/tournaments', org)).json().canCreate).toBe(true);

    // Outro organizador não mexe; o admin mexe em qualquer um.
    const edit = { ...body, name: 'Copa East Blue', structure: 'single' };
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}`, other, edit)).statusCode).toBe(403);
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}`, admin, edit)).json()).toMatchObject({ name: 'Copa East Blue', structure: 'single' });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, player)).json().canManage).toBe(false);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}`, player)).statusCode).toBe(403);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}`, org)).statusCode).toBe(204);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`)).statusCode).toBe(404);
  });

  it('inscrição: conta Google, deck válido no formato e limite de vagas', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const [a, b, c] = [login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss', maxPlayers: 2 })).json();
    const url = `/api/tournaments/${t.id}/register`;
    expect((await req(app, 'POST', url, undefined, { deckId: 'st01-luffy' })).statusCode).toBe(401);
    // Carta banida: nem no Extra Grand Battle.
    const banned = await req(app, 'POST', url, a, { deckId: 'st10-law' });
    expect(banned.statusCode).toBe(400);
    expect(banned.json().error).toMatch(/banida/);
    const ok = await req(app, 'POST', url, a, { deckId: 'st01-luffy' });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().me).toMatchObject({ deckId: 'st01-luffy', leader: 'ST01-001', dropped: false });
    // Trocar de deck não ocupa outra vaga.
    expect((await req(app, 'POST', url, a, { deckId: 'st02-kid' })).json().me.deckId).toBe('st02-kid');
    expect((await req(app, 'POST', url, b, { deckId: 'st03-crocodile' })).statusCode).toBe(200);
    expect((await req(app, 'POST', url, c, { deckId: 'st04-kaido' })).statusCode).toBe(409);

    // Nas inscrições, os outros jogadores não veem nem o Líder nem a lista de cada um
    // (para ninguém escolher o deck olhando os dos outros); cada um vê o seu, e o
    // organizador vê tudo.
    const seen = (await req(app, 'GET', `/api/tournaments/${t.id}`, b)).json();
    const ofA = seen.players.find((p: { userId: string }) => p.userId === a.id);
    expect(ofA).toMatchObject({ deck: null, leader: null, leaderName: null, leaderImage: null, colors: [] });
    const ofB = seen.players.find((p: { userId: string }) => p.userId === b.id);
    expect(ofB.leader).toBe('ST03-001');
    expect(ofB.deck.cards.length).toBeGreaterThan(0);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`)).json().players.every((p: { leader: unknown }) => p.leader === null)).toBe(true);
    const byOrg = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(byOrg.players.every((p: { deck: unknown; leader: unknown }) => p.deck && p.leader)).toBe(true);

    // Mudar o formato para um em que os decks não valem é recusado.
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}`, org, { name: 'Copa', format: 'standard', structure: 'swiss' })).statusCode).toBe(400);
    // Sair libera a vaga.
    expect((await req(app, 'DELETE', url, a)).json().players).toHaveLength(1);
    expect((await req(app, 'POST', url, c, { deckId: 'st04-kaido' })).statusCode).toBe(200);
  });

  it('spoilers: só nos torneios com spoilers (Standard ou EGB) e só da próxima coleção a ser lançada', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const a = login(db);
    // Decks com uma carta de spoiler (ainda não lançada): uma da EB05 (a próxima coleção a ser
    // lançada, pela data dos arquivos data/spoilers) e uma da OP18 (a seguinte).
    const luffy = getDeck(db, 'st01-luffy')!;
    const [base] = getCards(db, [luffy.cards[0].id]) as CardData[];
    upsertCards(
      db,
      ['EB05-001', 'OP18-001', 'ST37-001'].map((id) => ({ ...base, id, spoiler: { source: 'teste' } })),
      { provisional: true, source: 'spoiler:teste.json' },
    );
    const spoilerDeck = async (id: string) =>
      (
        await req(app, 'POST', '/api/decks', a, { name: id, leader: luffy.leader, cards: luffy.cards.map((c, i) => (i === 0 ? { id, count: c.count } : c)) })
      ).json();
    const deck = await spoilerDeck('EB05-001');
    const partial = await spoilerDeck('OP18-001');
    const starter = await spoilerDeck('ST37-001');

    // Standard + spoilers também é uma opção.
    const std = await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'standard', spoilers: true, structure: 'swiss' });
    expect(std.json()).toMatchObject({ format: 'standard', spoilers: true, spoilerSet: 'EB05' });

    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss' })).json();
    expect(t.spoilers).toBe(false);
    const url = `/api/tournaments/${t.id}/register`;
    const refused = await req(app, 'POST', url, a, { deckId: deck.id });
    expect(refused.statusCode).toBe(400);
    expect(refused.json()).toMatchObject({ errorCode: 'deckHasSpoilers', errorParams: { n: 1, ids: 'EB05-001' } });

    const edit = { name: 'Copa', format: 'egb', structure: 'swiss' };
    const open = (await req(app, 'PUT', `/api/tournaments/${t.id}`, org, { ...edit, spoilers: true })).json();
    expect(open).toMatchObject({ format: 'egb', spoilers: true });
    expect((await req(app, 'GET', '/api/tournaments', a)).json().tournaments[0].spoilers).toBe(true);
    // Outra coleção que não a próxima não vale nem com spoilers: só no Livre.
    const incomplete = await req(app, 'POST', url, a, { deckId: partial.id });
    expect(incomplete.statusCode).toBe(400);
    expect(incomplete.json()).toMatchObject({ errorCode: 'deckHasOtherSetSpoilers', errorParams: { n: 1, ids: 'OP18-001', set: 'EB05' } });
    // Starter Deck ainda não lançado (ST37): vale junto com a próxima coleção.
    expect((await req(app, 'POST', url, a, { deckId: starter.id })).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json().me.deckIssue).toBeNull();
    expect((await req(app, 'POST', url, a, { deckId: deck.id })).statusCode).toBe(200);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json().me.deckIssue).toBeNull();
    // Tirar os spoilers com um deck de spoiler inscrito é recusado.
    const back = await req(app, 'PUT', `/api/tournaments/${t.id}`, org, edit);
    expect(back.statusCode).toBe(400);
    expect(back.json()).toMatchObject({ errorCode: 'tourDecksNotAllowed', errorParams: { n: 1, format: 'Extra Grand Battle' } });

    // No Livre, a coleção incompleta vale; voltar para o EGB + spoilers com ela inscrita é recusado.
    const free = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'free', structure: 'swiss' })).json();
    expect((await req(app, 'POST', `/api/tournaments/${free.id}/register`, a, { deckId: partial.id })).statusCode).toBe(200);
    const toSpoilers = await req(app, 'PUT', `/api/tournaments/${free.id}`, org, { ...edit, spoilers: true });
    expect(toSpoilers.json()).toMatchObject({ errorCode: 'tourDecksNotAllowed', errorParams: { n: 1, format: 'Extra Grand Battle + EB05' } });

    // Inscrição de antes da regra (OP18 num torneio com spoilers): aviso a quem se inscreveu e
    // a quem gerencia, e o início à mão é barrado até a troca do deck.
    db.prepare('UPDATE tournaments SET format = ?, spoilers = 1 WHERE id = ?').run('egb', free.id);
    const old = (await req(app, 'GET', `/api/tournaments/${free.id}`, a)).json();
    expect(old.me.deckIssue).toMatchObject({ code: 'rules.spoilerNotNext', params: { ids: 'OP18-001', set: 'EB05' } });
    expect((await req(app, 'GET', `/api/tournaments/${free.id}`, org)).json().staleDecks).toHaveLength(1);

    // Quando a EB05 sai (as cartas viram oficiais), a OP18 passa a ser a próxima coleção sozinha.
    upsertCards(db, [{ ...base, id: 'EB05-001' }], { provisional: false, source: 'teste' });
    dataVersion.bump(); // a página do torneio fica em cache por alguns segundos
    expect((await req(app, 'GET', '/api/config')).json().spoilerSet).toBe('OP18');
    const now = (await req(app, 'GET', `/api/tournaments/${free.id}`, a)).json();
    expect(now).toMatchObject({ spoilerSet: 'OP18', me: { deckIssue: null } });
  });

  it('Livre (vale tudo): aceita carta banida e spoiler; fica fora do meta', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const a = login(db);
    // Deck com uma carta banida (OP06-047) no lugar da primeira.
    const luffy = getDeck(db, 'st01-luffy')!;
    const [base] = getCards(db, [luffy.cards[0].id]) as CardData[];
    upsertCards(db, [{ ...base, id: 'OP06-047' }], { provisional: false, source: 'teste' });
    const cards = luffy.cards.map((c, i) => (i === 0 ? { id: 'OP06-047', count: c.count } : c));
    const deck = (await req(app, 'POST', '/api/decks', a, { name: 'Banida', leader: luffy.leader, cards })).json();

    const egb = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss' })).json();
    const refused = await req(app, 'POST', `/api/tournaments/${egb.id}/register`, a, { deckId: deck.id });
    expect(refused.json()).toMatchObject({ errorCode: 'deckNotAllowedInFormat' });

    // O Livre sempre aceita spoilers, mesmo sem pedir.
    const free = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'free', structure: 'swiss' })).json();
    expect(free).toMatchObject({ format: 'free', spoilers: true });
    expect((await req(app, 'POST', `/api/tournaments/${free.id}/register`, a, { deckId: deck.id })).statusCode).toBe(200);
    // Voltar para o EGB com o deck da banida inscrito é recusado.
    const back = await req(app, 'PUT', `/api/tournaments/${free.id}`, org, { name: 'Copa', format: 'egb', structure: 'swiss' });
    expect(back.json()).toMatchObject({ errorCode: 'tourDecksNotAllowed', errorParams: { n: 1, format: 'Extra Grand Battle' } });

    expect((await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'vale-tudo', structure: 'swiss' })).json()).toMatchObject({
      errorCode: 'invalidFormat',
    });

    // O meta só olha Standard e EGB puros: o Livre e o EGB + spoilers ficam de fora.
    const spoilers = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', spoilers: true, structure: 'swiss' })).json();
    db.prepare("UPDATE tournaments SET status = 'finished', finished_at = datetime('now')").run();
    expect(listFinished(db).map((t) => t.id)).toEqual([egb.id]);
    expect(listFinished(db, { format: 'egb' }).map((t) => t.id)).not.toContain(spoilers.id);
  });

  it('suíço completo: partidas nas salas online, resultado automático, correção e desistência', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = [login(db), login(db), login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Liga', format: 'egb', structure: 'swiss' })).json();
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).statusCode).toBe(400);
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i % DECKS.length] });
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/start`, ps[0], { begin: true })).statusCode).toBe(403);
    const started = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    expect(started).toMatchObject({ status: 'running', round: 1, totalRounds: 3 });
    // Com o torneio em andamento ninguém troca de deck (nem de lista)...
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/register`, ps[0], { deckId: DECKS[0] })).statusCode).toBe(409);
    // ...e é aí que o Líder de cada um aparece para todos (a lista continua escondida até o fim).
    const running = (await req(app, 'GET', `/api/tournaments/${t.id}`, ps[1])).json();
    expect(running.players.every((p: { leader: unknown }) => typeof p.leader === 'string')).toBe(true);
    expect(running.players.filter((p: { deck: unknown }) => p.deck)).toHaveLength(1);
    const r1 = started.rounds[0].matches;
    expect(r1).toHaveLength(3);
    const bye = r1.find((m: { p2: unknown }) => m.p2 === null);
    expect(bye).toMatchObject({ result: 'bye', reportedBy: 'bye' });
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).statusCode).toBe(409);

    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    const [m1, m2] = r1.filter((m: { p2: unknown }) => m.p2);

    // Mesa 1 jogada no site: o primeiro abre a sala, o segundo começa a partida.
    const play = (p: ReturnType<typeof login>, m: { id: number }) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/play`, p);
    expect((await play(who(m2.p1.userId), m1)).statusCode).toBe(403);
    const first = (await play(who(m1.p1.userId), m1)).json();
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    expect(lobby.get(first.roomId)!.status).toBe('waiting');
    // Entrar de novo devolve o mesmo assento.
    expect((await play(who(m1.p1.userId), m1)).json()).toEqual(first);
    const second = (await play(who(m1.p2.userId), m1)).json();
    expect(second.roomId).toBe(first.roomId);
    const room = lobby.get(first.roomId)!;
    expect(room.status).toBe('playing');
    expect(room.data.queue).toBe('tournament');
    // A partida aparece em "Assistir" com o nome do torneio.
    const live = (await req(app, 'GET', '/api/online/live')).json().rooms;
    expect(live[0].tournament).toEqual({ id: t.id, name: 'Liga', round: 1, label: 'Rodada 1', game: 1, bestOf: 1 });
    // Sem "mãos ao vivo" no torneio, quem vê as mãos assiste com o atraso mínimo.
    expect(live[0].handsLive).toBe(false);
    expect(room.handsLive).toBe(false);
    // O jogador do segundo assento desiste: o primeiro vence.
    const loserSeat = room.seatOf(second.token)!;
    await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t: second.token, seq: 0, action: { type: 'concede', player: loserSeat } } });
    let view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    let m = view.rounds[0].matches.find((x: { id: number }) => x.id === m1.id);
    // O jogo contado libera a sala da partida.
    expect(m).toMatchObject({ result: 'p1', wins: [1, 0], winner: m1.p1.userId, reportedBy: 'game', room: null });
    expect(db.prepare("SELECT COUNT(*) AS n FROM match_seats WHERE queue = 'tournament'").get()).toEqual({ n: 2 });
    expect((await play(who(m1.p1.userId), m1)).statusCode).toBe(409);

    // Mesa 2: o organizador lança (só ele), corrige e o jogador de mesa não consegue.
    const result = (by: ReturnType<typeof login>, mm: { id: number }, value: unknown) =>
      req(app, 'PUT', `/api/tournaments/${t.id}/matches/${mm.id}/result`, by, { result: value });
    expect((await result(who(m2.p1.userId), m2, 'p1')).statusCode).toBe(403);
    expect((await result(org, m2, 'x')).statusCode).toBe(400);
    expect((await result(org, bye, 'p1')).statusCode).toBe(400);
    // Não há empate no One Piece TCG.
    expect((await result(org, m2, 'draw')).statusCode).toBe(400);
    await result(org, m2, 'p1');
    view = (await result(org, m2, 'p2')).json();
    expect(view.rounds[0].matches.find((x: { id: number }) => x.id === m2.id)).toMatchObject({ result: 'p2', reportedBy: 'organizer' });
    expect(view.roundComplete).toBe(true);

    // Rodada 2: sem repetir confrontos.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.round).toBe(2);
    const pairsBefore = new Set(view.rounds[0].matches.filter((x: any) => x.p2).map((x: any) => [x.p1.userId, x.p2.userId].sort().join()));
    for (const x of view.rounds[1].matches.filter((x: any) => x.p2)) expect(pairsBefore.has([x.p1.userId, x.p2.userId].sort().join())).toBe(false);
    // Resultado de rodada passada lançado errado: o organizador corrige (a classificação acompanha).
    const before = view.standings.find((x: any) => x.userId === m2.p1.userId).points;
    view = (await result(org, m2, 'p1')).json();
    expect(view.rounds[0].matches.find((x: { id: number }) => x.id === m2.id)).toMatchObject({ result: 'p1' });
    expect(view.standings.find((x: any) => x.userId === m2.p1.userId).points).toBe(before + 3);
    // Mas rodada passada não fica sem vencedor.
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m2.id}/result`, org, { result: null })).statusCode).toBe(409);

    // Um jogador desiste no meio da rodada: o oponente vence a partida pendente.
    const pending = view.rounds[1].matches.find((x: any) => x.p2);
    view = (await req(app, 'DELETE', `/api/tournaments/${t.id}/register`, who(pending.p1.userId))).json();
    expect(view.rounds[1].matches.find((x: any) => x.id === pending.id)).toMatchObject({ result: 'p2', reportedBy: 'drop' });
    expect(view.players.find((p: any) => p.userId === pending.p1.userId).dropped).toBe(true);
    for (const x of view.rounds[1].matches.filter((x: any) => !x.result)) await result(org, x, 'p1');

    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.round).toBe(3);
    // Quem desistiu não é mais pareado.
    expect(view.rounds[2].matches.flatMap((x: any) => [x.p1.userId, x.p2?.userId])).not.toContain(pending.p1.userId);
    for (const x of view.rounds[2].matches.filter((x: any) => !x.result)) await result(org, x, 'p1');
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.status).toBe('finished');
    expect(view.standings).toHaveLength(5);
    expect(view.standings[0].rank).toBe(1);
    // No fim, as listas ficam públicas.
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`)).json().players.every((p: { deck: unknown }) => p.deck)).toBe(true);
  });

  it('eliminação simples: sem empate, termina na final', async () => {
    const { db, app } = setup();
    const admin = login(db, 'admin');
    const ps = [login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: 'Mata-mata', format: 'egb', structure: 'single' })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, admin, { begin: true })).json();
    expect(view.totalRounds).toBe(2);
    const match = view.rounds[0].matches.find((m: any) => m.p2);
    const set = (m: { id: number }, result: unknown) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, admin, { result });
    expect((await set(match, 'draw')).statusCode).toBe(400);
    await set(match, 'p2');
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    expect(view.rounds[1].matches).toHaveLength(1);
    let final = view.rounds[1].matches[0];
    expect(view.rounds[1].label).toBe('Final');
    expect([final.p1.userId, final.p2.userId]).toContain(match.p2.userId);
    // Resultado da semifinal lançado errado: corrigir troca quem está na final (que ainda não começou).
    view = (await set(match, 'p1')).json();
    final = view.rounds[1].matches[0];
    expect([final.p1.userId, final.p2.userId]).toContain(match.p1.userId);
    expect([final.p1.userId, final.p2.userId]).not.toContain(match.p2.userId);
    await set(final, 'p1');
    // Com a final decidida, a semifinal não muda mais.
    const blocked = await set(match, 'p2');
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().error).toMatch(/partida seguinte/);
    expect(blocked.json()).toMatchObject({ errorCode: 'fixNextMatchFirst', errorParams: { table: expect.any(Number) } });
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    expect(view.status).toBe('finished');
    expect(view.standings[0]).toMatchObject({ userId: final.p1.userId, rank: 1, alive: true });
    expect(view.standings[1].userId).toBe(final.p2.userId);
  });

  it('suíço com top cut: melhor de 3 na semifinal, melhor de 5 na final, jogos nas salas online', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = Array.from({ length: 6 }, () => login(db));
    const body = { name: 'Regional', format: 'egb', structure: 'swiss', rounds: 2, topCut: 4, bo3From: 4, bo5From: 2 };
    expect((await req(app, 'POST', '/api/tournaments', org, { ...body, topCut: 5 })).statusCode).toBe(400);
    const t = (await req(app, 'POST', '/api/tournaments', org, body)).json();
    expect(t).toMatchObject({ topCut: 4, bo3From: 4, bo5From: 2, swissBestOf: 1 });
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i % DECKS.length] });
    const outsider = login(db);
    await sameAsFull(app, db, t.id, [null, outsider, ...ps]);
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    expect(view.totalRounds).toBe(4); // 2 do suíço + semifinal + final
    // Warning: a contagem é pública, o motivo só para o próprio jogador.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/players/${ps[0].id}/warnings`, org, { reason: 'Demora excessiva' })).statusCode).toBe(200);
    await sameAsFull(app, db, t.id, [null, outsider, ...ps]);
    const result = (m: { id: number }, payload: object) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, payload);
    for (let r = 0; r < 2; r++) {
      expect(view.rounds[r].bestOf).toBe(1);
      for (const m of view.rounds[r].matches.filter((x: any) => x.p2)) await result(m, { result: 'p1' });
      view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    }
    // Top 4, semeado pela classificação do suíço: 1º x 4º e 2º x 3º.
    const semis = view.rounds[2];
    expect(semis).toMatchObject({ stage: 'elim', label: 'Semifinal', bestOf: 3 });
    expect(view.stage).toBe('elim');
    const swissTop = view.standings.slice(0, 4).map((s: any) => s.userId);
    expect(semis.matches.map((m: any) => [m.p1.userId, m.p2.userId])).toEqual([
      [swissTop[0], swissTop[3]],
      [swissTop[1], swissTop[2]],
    ]);
    // Corrigir o suíço depois do top cut é recusado.
    const swissMatch = view.rounds[0].matches.find((x: any) => x.p2);
    expect((await result(swissMatch, { result: 'p2' })).statusCode).toBe(409);

    // Semifinal 1 jogada no site: cada jogo é uma sala; quem perde começa o seguinte.
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    const s1 = semis.matches[0];
    const playGame = async (loser: string) => {
      const a = (await req(app, 'POST', `/api/tournaments/${t.id}/matches/${s1.id}/play`, who(s1.p1.userId))).json();
      const b = (await req(app, 'POST', `/api/tournaments/${t.id}/matches/${s1.id}/play`, who(s1.p2.userId))).json();
      expect(b.roomId).toBe(a.roomId);
      const room = lobby.get(a.roomId)!;
      const token = loser === s1.p1.userId ? a.token : b.token;
      await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t: token, seq: 0, action: { type: 'concede', player: room.seatOf(token)! } } });
      return room;
    };
    const g1 = await playGame(s1.p2.userId);
    expect(g1.data.tournament).toMatchObject({ game: 1, bestOf: 3, label: 'Semifinal' });
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.rounds[2].matches[0]).toMatchObject({ wins: [1, 0], result: null, game: 2 });
    const g2 = await playGame(s1.p1.userId);
    expect(g2.id).not.toBe(g1.id);
    expect(g2.data.tournament).toMatchObject({ game: 2 });
    // Quem perdeu o jogo 1 (p2) começa o jogo 2.
    expect(g2.data.seats[g2.state!.firstPlayer].userId).toBe(s1.p2.userId);
    expect(g2.info(0).tournament!.score.reduce((x: number, y: number) => x + y, 0)).toBe(1);
    await playGame(s1.p2.userId);
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.rounds[2].matches[0]).toMatchObject({ wins: [2, 1], result: 'p1', winner: s1.p1.userId, reportedBy: 'game' });
    await sameAsFull(app, db, t.id, [null, outsider, ...ps]);

    // Semifinal 2 lançada pelo organizador: placar parcial, impossível e final.
    const s2 = semis.matches[1];
    expect((await result(s2, { wins: [3, 0] })).statusCode).toBe(400);
    expect((await result(s2, { wins: [1, 1] })).json().roundComplete).toBe(false);
    view = (await result(s2, { wins: [0, 2] })).json();
    expect(view.roundComplete).toBe(true);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    const final = view.rounds[3];
    expect(final).toMatchObject({ label: 'Final', bestOf: 5 });
    expect(final.matches[0].p1.userId).toBe(s1.p1.userId);
    expect(final.matches[0].p2.userId).toBe(s2.p2.userId);
    view = (await result(final.matches[0], { wins: [3, 2] })).json();
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.status).toBe('finished');
    expect(view.standings.slice(0, 2).map((s: any) => s.userId)).toEqual([s1.p1.userId, s2.p2.userId]);
    expect(view.standings.slice(0, 4).every((s: any) => s.inElim)).toBe(true);
    // No fim, cada jogador vê os replays das próprias partidas (e só delas).
    await sameAsFull(app, db, t.id, [null, outsider, ...ps]);
    const mine = (await req(app, 'GET', `/api/tournaments/${t.id}`, who(s1.p1.userId))).json();
    const semi = mine.rounds[2].matches[0];
    expect(semi.games.every((g: { statsMatchId: unknown }) => g.statsMatchId !== null)).toBe(true);
    const other = (await req(app, 'GET', `/api/tournaments/${t.id}`, outsider)).json();
    expect(other.rounds[2].matches[0].games.every((g: { statsMatchId: unknown }) => g.statsMatchId === null)).toBe(true);
  });

  it('banimento com data: o deck precisa valer no início do torneio; quem ficou com deck proibido é barrado', async () => {
    // Mihawk OP14-020 está banido a partir de 12/10/2026 (horário de Brasília).
    let now = Date.parse('2026-10-10T12:00:00Z');
    const { db, app } = setup(() => now);
    const org = login(db, 'organizer');
    const [a, b, c] = [login(db), login(db), login(db)];
    // Um Líder com o número do Mihawk (os dados não importam, só o número) e as cartas do ST-01.
    const [leader] = getCards(db, ['ST01-001']) as CardData[];
    upsertCards(db, [{ ...leader, id: 'OP14-020' }], { provisional: true, source: 'test' });
    const luffy = getDeck(db, 'st01-luffy')!;
    const mihawk = (await req(app, 'POST', '/api/decks', a, { name: 'Mihawk', leader: 'OP14-020', cards: luffy.cards })).json();

    // Torneio depois do banimento: a inscrição já é recusada, mesmo valendo hoje.
    const later = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss', startsAt: '2026-10-13T22:00:00Z' })).json();
    const refused = await req(app, 'POST', `/api/tournaments/${later.id}/register`, a, { deckId: mihawk.id });
    expect(refused.statusCode).toBe(400);
    expect(refused.json()).toMatchObject({ errorCode: 'tourDeckNotAllowedAtStart', errorParams: { date: '13/10/2026, 19:00', issueCode: 'rules.banned' } });

    // Sem data de início: vale hoje. Marcar o início para depois do banimento é recusado.
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss' })).json();
    const url = `/api/tournaments/${t.id}/register`;
    expect((await req(app, 'POST', url, a, { deckId: mihawk.id })).json().me.deckIssue).toBeNull();
    expect((await req(app, 'POST', url, b, { deckId: 'st02-kid' })).statusCode).toBe(200);
    const moved = await req(app, 'PUT', `/api/tournaments/${t.id}`, org, { name: 'Copa', format: 'egb', structure: 'swiss', startsAt: '2026-10-13T22:00:00Z' });
    expect(moved.json()).toMatchObject({ errorCode: 'tourDecksNotAllowed', errorParams: { n: 1 } });

    // Meia-noite do dia 12 em Brasília: o deck inscrito deixa de valer.
    now = Date.parse('2026-10-12T03:00:00Z');
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json().me.deckIssue).toMatchObject({ code: 'rules.banned', params: { id: 'OP14-020' } });
    const nameA = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().players.find((p: { userId: string }) => p.userId === a.id).name;
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().staleDecks).toEqual([nameA]);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, b)).json().staleDecks).toEqual([]);
    // Começar à mão: o organizador é avisado e decide.
    const start = await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true });
    expect(start.statusCode).toBe(409);
    expect(start.json()).toMatchObject({ errorCode: 'tourDecksNoLongerAllowed', errorParams: { n: 1, names: nameA } });
    // Trocando o deck, começa.
    expect((await req(app, 'POST', url, a, { deckId: 'st01-luffy' })).json().me.deckIssue).toBeNull();
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json().status).toBe('running');

    // Início automático: a inscrição com deck proibido é cancelada e o torneio começa com os outros.
    // (Um deck inscrito antes de a carta entrar na lista de banidas, simulado direto no banco.)
    const auto = (await req(app, 'POST', '/api/tournaments', org, { name: 'Auto', format: 'egb', structure: 'swiss', startsAt: '2026-10-12T20:00:00Z', checkIn: true, autoStart: true })).json();
    for (const [p, deckId] of [[b, 'st02-kid'], [c, 'st03-crocodile']] as const) await req(app, 'POST', `/api/tournaments/${auto.id}/register`, p, { deckId });
    registerPlayer(db, auto.id, a.id, nameA, mihawk.id, { id: mihawk.id, name: 'Mihawk', leader: 'OP14-020', cards: luffy.cards });
    now = Date.parse('2026-10-12T20:00:00Z');
    const r = tick(app)!;
    expect(r.removed).toEqual([{ tournamentId: auto.id, userIds: [a.id] }]);
    expect(r.started).toContain(auto.id);
    const view = (await req(app, 'GET', `/api/tournaments/${auto.id}`, org)).json();
    expect(view.players.map((p: { userId: string }) => p.userId).sort()).toEqual([b.id, c.id].sort());
  });

  it('check-in: abre 30 min antes, o torneio começa sozinho na hora e quem não aparece em 5 min perde por W.O.', async () => {
    let now = Date.parse('2026-10-10T19:00:00Z');
    const { db, app } = setup(() => now);
    const org = login(db, 'organizer');
    const ps = [login(db), login(db), login(db), login(db)];
    const startsAt = '2026-10-10T20:00:00.000Z';
    // Check-in exige data de início.
    expect((await req(app, 'POST', '/api/tournaments', org, { name: 'Noturno', format: 'egb', structure: 'swiss', checkIn: true })).statusCode).toBe(400);
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Noturno', format: 'egb', structure: 'swiss', rounds: 2, startsAt, checkIn: true, autoStart: true })).json();
    expect(t).toMatchObject({ checkIn: true, checkInOpensAt: '2026-10-10T19:30:00.000Z', checkInOpen: false, checkedIn: 0, deadline: null });
    expect(t.checkInMs).toBe(CHECK_IN_MS);
    expect(t.toleranceMs).toBe(TOLERANCE_MS_T);
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });

    // Antes da janela: nem o check-in nem o atalho da tela inicial.
    const checkin = (p: ReturnType<typeof login>) => req(app, 'POST', `/api/tournaments/${t.id}/checkin`, p);
    expect((await checkin(ps[0])).statusCode).toBe(409);
    expect((await req(app, 'GET', '/api/tournaments/me', ps[0])).json().entries).toEqual([]);
    expect(tick(app)).toEqual({ started: [], removed: [], checkIns: [], noShows: [], advanced: [] });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`)).json().status).toBe('registration');

    // 19:30: check-in aberto para os inscritos (e só para eles).
    now = Date.parse('2026-10-10T19:30:00Z');
    expect((await req(app, 'GET', '/api/tournaments', ps[0])).json().tournaments[0]).toMatchObject({ checkIn: true, checkInOpensAt: '2026-10-10T19:30:00.000Z' });
    let mine = (await req(app, 'GET', '/api/tournaments/me', ps[0])).json().entries;
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ id: t.id, status: 'registration', checkedIn: false, match: null });
    expect((await checkin(login(db))).statusCode).toBe(404);
    expect((await checkin(undefined as never)).statusCode).toBe(401);
    let view = (await checkin(ps[0])).json();
    expect(view).toMatchObject({ checkInOpen: true, checkedIn: 1 });
    expect(view.me.checkedInAt).toBe('2026-10-10T19:30:00.000Z');
    expect(view.players.find((p: any) => p.userId === ps[0].id).checkedIn).toBe(true);
    await checkin(ps[1]);
    expect((await req(app, 'GET', '/api/tournaments/me', ps[0])).json().entries[0].checkedIn).toBe(true);
    // Ainda não é a hora.
    expect(tick(app)!.started).toEqual([]);

    // 20:00: começa sozinho com todos os inscritos (quem não fez check-in também é pareado).
    now = Date.parse('2026-10-10T20:00:00Z');
    expect(tick(app)!.started).toEqual([t.id]);
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view).toMatchObject({ status: 'running', round: 1, roundAt: '2026-10-10T20:00:00.000Z', deadline: '2026-10-10T20:05:00.000Z' });
    expect(view.rounds[0].matches).toHaveLength(2);
    expect((await checkin(ps[2])).statusCode).toBe(409);
    // A rodada 1 conta o check-in como presença.
    const of = (userId: string) => view.rounds[0].matches.find((m: any) => m.p1.userId === userId || m.p2.userId === userId);
    const side = (m: any, userId: string) => (m.p1.userId === userId ? 0 : 1);
    expect(of(ps[0].id).present[side(of(ps[0].id), ps[0].id)]).toBe(true);
    expect(of(ps[2].id).present[side(of(ps[2].id), ps[2].id)]).toBe(false);
    // Atalho da tela inicial: a partida da rodada, com o prazo.
    mine = (await req(app, 'GET', '/api/tournaments/me', ps[2])).json().entries;
    expect(mine[0]).toMatchObject({ status: 'running', round: 1, label: 'Rodada 1', deadline: '2026-10-10T20:05:00.000Z' });
    expect(mine[0].match).toMatchObject({ id: of(ps[2].id).id, result: null, room: null });
    expect(typeof mine[0].match.opponent).toBe('string');

    // Quem entra na sala fica presente, mesmo sem check-in antes.
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    const mA = of(ps[2].id); // mesa de ps[2], que não fez check-in e não vai entrar na sala
    const oppA = mA.p1.userId === ps[2].id ? mA.p2.userId : mA.p1.userId;
    const play = (p: ReturnType<typeof login>, m: { id: number }) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/play`, p);
    now = Date.parse('2026-10-10T20:03:00Z');
    const seat = (await play(who(oppA), mA)).json();
    expect(seat.roomId).toBeTruthy();
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    expect(lobby.get(seat.roomId)!.status).toBe('waiting');
    // Dentro da tolerância, nada acontece.
    expect(tick(app)!.noShows).toEqual([]);

    // 20:05: ps[2] não apareceu: o oponente vence por W.O. e a sala em espera fecha, avisando quem esperava
    // nela de que venceu. É a primeira ausência de ps[2]: ele perde a partida e segue no torneio.
    const waiting = spectator(false);
    lobby.get(seat.roomId)!.attach({ ...waiting.conn, seat: 0 });
    now = Date.parse('2026-10-10T20:05:00Z');
    const r = tick(app)!;
    expect(r.noShows.map((w) => w.matchId)).toContain(mA.id);
    expect(r.noShows.find((w) => w.matchId === mA.id)!.removed).toEqual([]);
    expect(waiting.events.find((e) => e.event === 'closed')!.data).toEqual({ ended: { winner: oppA, reason: 'noshow' } });
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    const decided = view.rounds[0].matches.find((m: any) => m.id === mA.id);
    expect(decided).toMatchObject({ result: mA.p1.userId === oppA ? 'p1' : 'p2', winner: oppA, reportedBy: 'noshow', room: null });
    expect(view.players.find((p: any) => p.userId === ps[2].id).dropped).toBe(false);
    expect(lobby.get(seat.roomId)).toBeNull();
    expect(view.deadline).toBeNull();
    // A outra mesa: quem fez check-in está presente; quem não fez (e não entrou na sala) perdeu por W.O.
    const mB = view.rounds[0].matches.find((m: any) => m.id !== mA.id);
    const absent = [mB.p1.userId, mB.p2.userId].filter((id: string) => ![ps[0].id, ps[1].id].includes(id));
    if (absent.length) expect(mB).toMatchObject({ reportedBy: 'noshow', result: absent.length === 2 ? 'none' : mB.p1.userId === absent[0] ? 'p2' : 'p1' });
    else expect(mB.result).toBeNull();
    // A varredura não se repete: zerar o placar depois não dá W.O. de novo.
    await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${mA.id}/result`, org, { wins: [0, 0] });
    expect(tick(app)!.noShows).toEqual([]);
    // Um torneio que ficou parado muito depois da hora não começa mais sozinho.
    const stale = (await req(app, 'POST', '/api/tournaments', org, { name: 'Velho', format: 'egb', structure: 'swiss', startsAt, checkIn: true, autoStart: true })).json();
    for (const [i, p] of ps.slice(0, 2).entries()) await req(app, 'POST', `/api/tournaments/${stale.id}/register`, p, { deckId: DECKS[i] });
    now = Date.parse(startsAt) + AUTO_START_GRACE_MS + 1;
    expect(tick(app)!.started).toEqual([]);
  });

  it('W.O. duplo: os dois perdem; na chave, a mesa seguinte fica com bye', async () => {
    let now = Date.parse('2026-10-10T20:00:00Z');
    const { db, app } = setup(() => now);
    const admin = login(db, 'admin');
    const ps = [login(db), login(db), login(db), login(db)];
    const startsAt = '2026-10-10T20:00:00.000Z';
    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: 'Mata-mata', format: 'egb', structure: 'single', startsAt, checkIn: true, autoStart: true })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    expect(tick(app)!.started).toEqual([t.id]);
    let view = (await req(app, 'GET', `/api/tournaments/${t.id}`, admin)).json();
    const [s1, s2] = view.rounds[0].matches;
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    // Semifinal 2: só p1 entra na sala. Semifinal 1: ninguém.
    await req(app, 'POST', `/api/tournaments/${t.id}/matches/${s2.id}/play`, who(s2.p1.userId));
    now += TOLERANCE_MS_T;
    expect(tick(app)!.noShows).toHaveLength(2);
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, admin)).json();
    expect(view.rounds[0].matches[0]).toMatchObject({ result: 'none', winner: null, reportedBy: 'noshow' });
    expect(view.rounds[0].matches[1]).toMatchObject({ result: 'p1', winner: s2.p1.userId, reportedBy: 'noshow' });
    expect(view.roundComplete).toBe(true);
    // Os dois da semifinal 1 perderam (a primeira ausência não tira ninguém do torneio, mas na chave quem perde
    // está fora); o vencedor da 2 vai para a final de bye e é o campeão.
    for (const id of [s1.p1.userId, s1.p2.userId]) {
      expect(view.players.find((p: any) => p.userId === id).dropped).toBe(false);
      expect(view.standings.find((s: any) => s.userId === id)).toMatchObject({ losses: 1, wins: 0, alive: false });
    }
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    expect(view.rounds[1].matches).toEqual([expect.objectContaining({ p1: expect.objectContaining({ userId: s2.p1.userId }), p2: null, result: 'bye' })]);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    expect(view.status).toBe('finished');
    expect(view.standings[0].userId).toBe(s2.p1.userId);
  });

  it('kit de divulgação: campeão, campanha com play/draw por jogo, top 4 e líderes', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = Array.from({ length: 5 }, () => login(db));
    const body = { name: 'Copa do Kit', format: 'egb', structure: 'swiss', rounds: 2, topCut: 2, bo3From: 2 };
    const t = (await req(app, 'POST', '/api/tournaments', org, body)).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i % DECKS.length] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const recap = (who?: { headers: Record<string, string> }) => req(app, 'GET', `/api/tournaments/${t.id}/recap`, who);
    // Só quem gerencia, e só no fim.
    expect((await recap()).statusCode).toBe(401);
    expect((await recap(ps[0])).statusCode).toBe(403);
    expect((await recap(org)).json()).toMatchObject({ errorCode: 'tourNotFinished' });

    const result = (m: { id: number }, payload: object) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, payload);
    for (let r = 0; r < 2; r++) {
      for (const m of view.rounds[r].matches.filter((x: any) => x.p2)) await result(m, { result: 'p1' });
      view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    }
    // Final em melhor de 3, jogada nas salas: p1 da final vence os dois jogos.
    const final = view.rounds[2].matches[0];
    expect(final.bestOf).toBe(3);
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    let rollSeat = -1;
    let champSeat = -1;
    for (let g = 0; g < 2; g++) {
      const a = (await req(app, 'POST', `/api/tournaments/${t.id}/matches/${final.id}/play`, who(final.p1.userId))).json();
      const b = (await req(app, 'POST', `/api/tournaments/${t.id}/matches/${final.id}/play`, who(final.p2.userId))).json();
      const room = lobby.get(a.roomId)!;
      const act = (t: string, action: object) =>
        app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t, seq: room.state!.actionCount, action } });
      // Jogo 1: quem venceu o dado escolhe jogar em segundo (o dado e a curva ficam opostos).
      const pending = room.state!.pending;
      if (g === 0) {
        expect(pending?.kind).toBe('chooseFirst');
        rollSeat = pending!.player;
        await act(room.seatOf(a.token) === rollSeat ? a.token : b.token, { type: 'answer', player: rollSeat, yes: false });
        champSeat = room.seatOf(a.token)!;
      }
      await act(b.token, { type: 'concede', player: room.seatOf(b.token)! });
    }
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.status).toBe('finished');

    const res = await recap(org);
    expect(res.statusCode).toBe(200);
    const kit = res.json();
    expect(kit.tournament).toMatchObject({ name: 'Copa do Kit', players: 5, swissRounds: 2, topCut: 2, earlyFinish: false });
    expect(kit.champion).toMatchObject({ rank: 1, userId: final.p1.userId, elim: { wins: 1, losses: 0, byes: 0 } });
    expect(kit.champion.swiss.wins + kit.champion.swiss.losses + kit.champion.swiss.byes).toBe(2);
    // Lista: líder à parte, cartas ordenadas por custo, com a quantidade e a imagem pelo mesmo domínio.
    expect(kit.champion.leader).toMatchObject({ category: 'leader', image: expect.stringMatching(/^\/card-img\/optcgapi\//) });
    const costs = kit.champion.cards.map((c: any) => c.cost ?? 99);
    expect(costs).toEqual([...costs].sort((x: number, y: number) => x - y));
    expect(kit.champion.cards.reduce((n: number, c: any) => n + c.count, 0)).toBe(50);
    expect(kit.top.map((p: any) => p.rank)).toEqual([1, 2, 3, 4]);
    expect(kit.top[1].userId).toBe(final.p2.userId);
    // Campanha: as 2 rodadas do suíço (lançadas ou bye) e a final jogada no site, com quem começou cada jogo.
    expect(kit.campaign).toHaveLength(3);
    const last = kit.campaign[2];
    expect(last).toMatchObject({ stage: 'elim', size: 2, bestOf: 3, outcome: 'win', score: [2, 0], how: 'game' });
    expect(last.opponent).toMatchObject({ name: expect.any(String), leader: { id: expect.any(String) } });
    expect(last.games.map((g: any) => [g.game, g.won])).toEqual([
      [1, true],
      [2, true],
    ]);
    expect(last.games.every((g: any) => typeof g.first === 'boolean')).toBe(true);
    // Quem perdeu o jogo 1 começa o jogo 2: o campeão estava na draw.
    expect(last.games[1].first).toBe(false);
    // O dado só no jogo 1 (quem venceu escolheu jogar em segundo); no 2, sem sorteio.
    expect(last.games[0].wonRoll).toBe(rollSeat === champSeat);
    expect(last.games[0].first).toBe(rollSeat !== champSeat);
    expect(last.games[1].wonRoll).toBeNull();
    for (const r of kit.campaign.slice(0, 2)) {
      expect(['organizer', 'bye']).toContain(r.how);
      expect(r.games).toEqual([]);
    }
    // Líderes: todos os inscritos e o top 8 (aqui, os 5).
    expect(kit.leadersAll.reduce((n: number, l: any) => n + l.count, 0)).toBe(5);
    expect(kit.leadersAll[0].count).toBe(2);
    expect(kit.leadersAll[0].leader.set).toMatch(/^ST0/);
    expect(kit.leadersTop8).toEqual(kit.leadersAll);
  });

  it('kit de divulgação: torneio encerrado antes da hora avisa; sem imagens, sai sem arte', async () => {
    const db = openDb(':memory:');
    seed(db);
    const app = buildApp(db, { server: { cardImages: false }, onlineRateLimit: 1e9, botDelayMs: 0 });
    const org = login(db, 'organizer');
    const ps = [login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Curto', format: 'egb', structure: 'swiss', rounds: 3 })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    for (const m of view.rounds[0].matches.filter((x: any) => x.p2)) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p2' });
    await req(app, 'POST', `/api/tournaments/${t.id}/finish`, org);
    const kit = (await req(app, 'GET', `/api/tournaments/${t.id}/recap`, org)).json();
    expect(kit).toMatchObject({ cardImages: false, tournament: { earlyFinish: true, players: 3, swissRounds: 1 } });
    expect(kit.top).toHaveLength(3);
    expect(kit.champion.leader.image).toBeNull();
    expect(kit.top.flatMap((p: any) => p.cards).every((c: any) => c.image === null)).toBe(true);
  });

  it('painel do meta: só torneios encerrados, Líderes por participação e vitórias, campeões e ranking', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = Array.from({ length: 4 }, () => login(db));
    const meta = async (q = '') => (await req(app, 'GET', `/api/tournaments/meta${q}`)).json();
    expect(await meta()).toMatchObject({ totals: { events: 0, players: 0, leaders: 0, matches: 0 }, latest: null, leaders: [], upcoming: [] });

    // Eliminação simples com 4 jogadores: dois com o mesmo deck (espelho não conta vitória de Líder).
    const decks = [DECKS[0], DECKS[0], DECKS[1], DECKS[2]];
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa do Meta', format: 'egb', structure: 'single' })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: decks[i] });
    // Inscrições abertas: aparece nos próximos, sem entrar no meta.
    let m = await meta();
    expect(m.upcoming).toMatchObject([{ id: t.id, status: 'registration', players: 4 }]);
    expect(m.totals.events).toBe(0);

    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const set = (x: { id: number }, result: string) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${x.id}/result`, org, { result });
    for (const x of view.rounds[0].matches) await set(x, 'p1');
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    // Em andamento: ainda fora do meta.
    expect((await meta()).totals.events).toBe(0);
    const final = view.rounds[1].matches[0];
    await set(final, 'p2');
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.status).toBe('finished');

    const leaderOf = new Map(ps.map((p, i) => [p.id, getDeck(db, decks[i])!.leader]));
    const champ = final.p2.userId;
    m = await meta();
    expect(m.upcoming).toEqual([]);
    expect(m.totals).toEqual({ events: 1, players: 4, leaders: 3, matches: 3 });
    expect(m.latest).toMatchObject({ id: t.id, name: 'Copa do Meta', players: 4, champion: { leader: leaderOf.get(champ) } });
    expect(m.latest.finishedAt).toMatch(/Z$/);
    expect(m.recent).toHaveLength(1);
    // Participação: o Líder repetido primeiro, com 50% das inscrições.
    expect(m.leaders[0]).toMatchObject({ leader: getDeck(db, DECKS[0])!.leader, entries: 2, share: 0.5 });
    expect(m.leaders.reduce((n: number, l: any) => n + l.entries, 0)).toBe(4);
    expect(m.leaders.reduce((n: number, l: any) => n + l.titles, 0)).toBe(1);
    expect(m.leaders.find((l: any) => l.leader === leaderOf.get(champ)).titles).toBe(1);
    // Vitórias de Líder: as 3 séries menos os espelhos.
    const mirrors = [...view.rounds[0].matches, final].filter((x: any) => leaderOf.get(x.p1.userId) === leaderOf.get(x.p2.userId)).length;
    expect(m.leaders.reduce((n: number, l: any) => n + l.wins, 0)).toBe(3 - mirrors);
    expect(m.leaders.reduce((n: number, l: any) => n + l.wins - l.losses, 0)).toBe(0);
    // Ranking: o campeão em primeiro, com 2 vitórias; nomes e Líderes, sem id de conta.
    expect(m.players[0]).toEqual({ name: expect.any(String), events: 1, titles: 1, wins: 2, losses: 0, leader: leaderOf.get(champ) });
    expect(m.players).toHaveLength(4);
    expect(m.cards[leaderOf.get(champ)!]).toMatchObject({ category: 'leader' });

    // Filtros: outro formato e período.
    expect((await meta('?format=standard')).totals.events).toBe(0);
    expect((await meta('?format=egb&days=30')).totals.events).toBe(1);
  });

  it('imagens das cartas pelo mesmo domínio: só as origens conhecidas', async () => {
    expect(proxiedImageUrl('https://optcgapi.com/media/static/Card_Images/OP01-001.jpg')).toBe('/card-img/optcgapi/static/Card_Images/OP01-001.jpg');
    expect(proxiedImageUrl('https://images.optcgleaks.com/op18/images/abc.webp')).toBe('/card-img/optcgleaks/op18/images/abc.webp');
    expect(proxiedImageUrl('https://example.com/x.jpg')).toBeNull();
    expect(proxiedImageUrl('https://optcgapi.com/media/../etc/passwd.jpg')).toBeNull();
    expect(proxiedImageUrl(null)).toBeNull();

    const asked: string[] = [];
    const fetchImpl = (async (url: string) => {
      asked.push(url);
      return url.endsWith('OP01-001.jpg')
        ? new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } })
        : new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } });
    }) as typeof fetch;
    const db = openDb(':memory:');
    const app = buildApp(db, { server: { cardImages: true }, fetchImpl });
    const ok = await app.inject({ method: 'GET', url: '/card-img/optcgapi/static/Card_Images/OP01-001.jpg' });
    expect(ok.statusCode).toBe(200);
    expect(ok.headers['content-type']).toBe('image/jpeg');
    expect(ok.rawPayload).toEqual(Buffer.from([1, 2, 3]));
    expect(asked).toEqual(['https://optcgapi.com/media/static/Card_Images/OP01-001.jpg']);
    expect((await app.inject({ method: 'GET', url: '/card-img/optcgapi/static/Card_Images/OP99-999.jpg' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/card-img/evil/x.jpg' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/card-img/optcgapi/static/a.html' })).statusCode).toBe(404);
    expect(asked).toHaveLength(2);
  });

  it('derrota dupla à mão: os dois perdem e seguem no torneio (ou saem); suíço trava depois do top cut', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = [login(db), login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Liga', format: 'egb', structure: 'swiss', rounds: 2, topCut: 2 })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const [m1, m2] = view.rounds[0].matches;
    const set = (m: { id: number }, payload: object, by = org) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, by, payload);
    expect((await set(m1, { result: 'double' }, ps[0])).statusCode).toBe(403);
    view = (await set(m1, { result: 'double' })).json();
    expect(view.rounds[0].matches[0]).toMatchObject({ result: 'none', winner: null, wins: [0, 0], reportedBy: 'organizer' });
    for (const id of [m1.p1.userId, m1.p2.userId]) {
      expect(view.players.find((p: any) => p.userId === id).dropped).toBe(false);
      expect(view.standings.find((s: any) => s.userId === id)).toMatchObject({ points: 0, losses: 1 });
    }
    // A outra mesa: derrota dupla e os dois saem.
    view = (await set(m2, { result: 'double', dropBoth: true })).json();
    for (const id of [m2.p1.userId, m2.p2.userId]) expect(view.players.find((p: any) => p.userId === id).dropped).toBe(true);
    expect(view.roundComplete).toBe(true);
    // Corrigir de volta para uma vitória continua possível.
    view = (await set(m2, { result: 'p1' })).json();
    expect(view.rounds[0].matches[1]).toMatchObject({ result: 'p1', winner: m2.p1.userId });
    // Rodada 2: quem levou a derrota dupla sem sair é pareado.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    const r2 = view.rounds[1].matches.flatMap((m: any) => [m.p1.userId, m.p2?.userId]);
    expect(r2).toContain(m1.p1.userId);
    expect(r2).toContain(m1.p2.userId);
    // Rodada passada do suíço: derrota dupla vale até o top cut começar.
    view = (await set(m2, { result: 'double' })).json();
    expect(view.rounds[0].matches[1].result).toBe('none');
    for (const m of view.rounds[1].matches.filter((x: any) => x.p2)) await set(m, { result: 'p1' });
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.stage).toBe('elim');
    const blocked = await set(view.rounds[1].matches[0], { result: 'double' });
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().errorCode).toBe('topCutStartedSwissLocked');
  });

  it('derrota dupla na chave: rodada passada tira o vencedor antigo da partida seguinte (o oponente fica de bye)', async () => {
    const { db, app } = setup();
    const admin = login(db, 'admin');
    const ps = Array.from({ length: 8 }, () => login(db));
    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: 'Mata-mata', format: 'egb', structure: 'single' })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i % DECKS.length] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, admin, { begin: true })).json();
    const set = (m: { id: number }, payload: object) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, admin, payload);
    for (const m of view.rounds[0].matches) await set(m, { result: 'p1' });
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    const [q1] = view.rounds[0].matches;
    const semi = view.rounds[1].matches.find((m: any) => m.p1.userId === q1.p1.userId || m.p2.userId === q1.p1.userId);
    const opp = semi.p1.userId === q1.p1.userId ? semi.p2.userId : semi.p1.userId;
    view = (await set(q1, { result: 'double' })).json();
    expect(view.rounds[0].matches[0]).toMatchObject({ result: 'none', winner: null });
    expect(view.rounds[1].matches.find((m: any) => m.id === semi.id)).toMatchObject({ p1: expect.objectContaining({ userId: opp }), p2: null, result: 'bye' });
    expect(view.standings.find((s: any) => s.userId === q1.p1.userId).alive).toBe(false);
    // A semifinal decidida trava a derrota dupla na quarta de final dela.
    const other = view.rounds[1].matches.find((m: any) => m.p2);
    await set(other, { result: 'p1' });
    const q2 = view.rounds[0].matches.find((m: any) => m.p1.userId === other.p1.userId);
    const blocked = await set(q2, { result: 'double' });
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().errorCode).toBe('fixNextMatchFirst');
    // Rodada atual da chave: os dois saem e a mesa seguinte fica com bye.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    const final = view.rounds[2].matches[0];
    view = (await set(final, { result: 'double' })).json();
    expect(view.roundComplete).toBe(true);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, admin, { begin: true })).json();
    expect(view.status).toBe('finished');
  });

  it('desfazer desistência: volta na próxima rodada e, se a saída decidiu a partida, ela pode voltar a ficar pendente', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = [login(db), login(db), login(db), login(db)];
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Liga', format: 'egb', structure: 'swiss', rounds: 3 })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    const [m1, m2] = view.rounds[0].matches;
    const reinstate = (userId: string, body: object = {}, by = org) => req(app, 'POST', `/api/tournaments/${t.id}/players/${userId}/reinstate`, by, body);
    // Quem não saiu não "volta".
    expect((await reinstate(m1.p1.userId)).json().errorCode).toBe('playerNotDropped');
    // O jogador desiste no meio da rodada: o oponente vence por desistência.
    view = (await req(app, 'DELETE', `/api/tournaments/${t.id}/register`, who(m1.p1.userId))).json();
    expect(view.rounds[0].matches[0]).toMatchObject({ result: 'p2', reportedBy: 'drop' });
    // Só quem gerencia vê se o jogador pode voltar.
    expect(view.players.find((p: any) => p.userId === m1.p1.userId).reinstate).toBeNull();
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.players.find((p: any) => p.userId === m1.p1.userId).reinstate).toBe('optional');
    expect((await reinstate(m1.p1.userId, {}, who(m1.p2.userId))).statusCode).toBe(403);
    view = (await reinstate(m1.p1.userId, { restoreMatch: true })).json();
    expect(view.players.find((p: any) => p.userId === m1.p1.userId)).toMatchObject({ dropped: false, reinstate: null });
    expect(view.rounds[0].matches[0]).toMatchObject({ result: null, wins: [0, 0], reportedBy: null });
    expect(view.roundComplete).toBe(false);
    // Desiste de novo, e agora volta sem devolver a partida (o resultado fica).
    await req(app, 'POST', `/api/tournaments/${t.id}/players/${m1.p1.userId}/drop`, org);
    view = (await reinstate(m1.p1.userId)).json();
    expect(view.rounds[0].matches[0]).toMatchObject({ result: 'p2', reportedBy: 'drop' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m2.id}/result`, org, { result: 'p1' });
    // Saiu depois de a partida terminar: não há o que devolver.
    await req(app, 'POST', `/api/tournaments/${t.id}/players/${m2.p2.userId}/drop`, org);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().players.find((p: any) => p.userId === m2.p2.userId).reinstate).toBe('no');
    expect((await reinstate(m2.p2.userId, { restoreMatch: true })).json().errorCode).toBe('reinstateNothingToRestore');
    view = (await reinstate(m2.p2.userId)).json();
    // A rodada 2 pareia os quatro.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.rounds[1].matches.filter((m: any) => m.p2)).toHaveLength(2);
    // Os outros jogadores não veem as opções de quem gerencia.
    await req(app, 'POST', `/api/tournaments/${t.id}/players/${m2.p2.userId}/drop`, org);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, ps[0])).json().players.every((p: any) => p.reinstate === null)).toBe(true);
  });

  it('desfazer desistência na chave: só devolvendo a partida da fase atual', async () => {
    const { db, app } = setup();
    const admin = login(db, 'admin');
    const ps = Array.from({ length: 4 }, () => login(db));
    const t = (await req(app, 'POST', '/api/tournaments', admin, { name: 'Mata-mata', format: 'egb', structure: 'single' })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, admin, { begin: true })).json();
    const [s1, s2] = view.rounds[0].matches;
    const reinstate = (userId: string, body: object = {}) => req(app, 'POST', `/api/tournaments/${t.id}/players/${userId}/reinstate`, admin, body);
    await req(app, 'POST', `/api/tournaments/${t.id}/players/${s1.p1.userId}/drop`, admin);
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, admin)).json();
    expect(view.players.find((p: any) => p.userId === s1.p1.userId).reinstate).toBe('required');
    expect((await reinstate(s1.p1.userId)).json().errorCode).toBe('reinstateNeedsRestore');
    view = (await reinstate(s1.p1.userId, { restoreMatch: true })).json();
    expect(view.rounds[0].matches[0].result).toBeNull();
    // Perdeu jogando: não volta.
    await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${s2.id}/result`, admin, { result: 'p1' });
    await req(app, 'POST', `/api/tournaments/${t.id}/players/${s2.p2.userId}/drop`, admin);
    expect((await reinstate(s2.p2.userId)).json().errorCode).toBe('reinstateLostInBracket');
  });

  it('inscrição atrasada: só no suíço com 2+ rodadas, durante a rodada 1; entra com uma derrota e é pareado na rodada 2', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = [login(db), login(db), login(db), login(db)];
    const [late, zoro, other] = [login(db), login(db), login(db)];
    renamePlayer(db, `user:${zoro.id}`, 'Zoro');
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Liga', format: 'egb', structure: 'swiss', rounds: 3, maxPlayers: 6 })).json();
    const lateUrl = `/api/tournaments/${t.id}/late`;
    // Antes de começar não existe.
    expect((await req(app, 'PUT', lateUrl, org, { open: true })).json().errorCode).toBe('lateEntryUnavailable');
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    expect(view).toMatchObject({ lateWindow: true, lateEntry: null });
    const register = (p: ReturnType<typeof login>, deckId = 'st01-luffy') => req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId });
    // Fechada: ninguém entra.
    expect((await register(late)).json().errorCode).toBe('registrationClosed');
    expect((await req(app, 'PUT', lateUrl, ps[0], { open: true })).statusCode).toBe(403);
    // Liberada só para um jogador (pelo apelido): os outros não entram.
    expect((await req(app, 'PUT', lateUrl, org, { open: true, player: 'Ninguém' })).json().errorCode).toBe('lateEntryPlayerNotFound');
    view = (await req(app, 'PUT', lateUrl, org, { open: true, player: 'zoro' })).json();
    expect(view.lateEntry).toEqual({ all: false, name: 'Zoro' });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, zoro)).json()).toMatchObject({ canLateRegister: true, lateWindow: false, lateEntry: null });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, late)).json().canLateRegister).toBe(false);
    expect((await register(late)).statusCode).toBe(409);
    // O deck é validado no formato.
    expect((await register(zoro, 'st10-law')).statusCode).toBe(400);
    view = (await register(zoro)).json();
    expect(view.me).toMatchObject({ deckId: 'st01-luffy', dropped: false });
    const zr1 = view.rounds[0].matches.find((m: any) => m.p1.userId === zoro.id);
    expect(zr1).toMatchObject({ p2: null, result: 'loss', winner: null, reportedBy: 'late', table: 3 });
    expect(view.standings.find((s: any) => s.userId === zoro.id)).toMatchObject({ points: 0, losses: 1, wins: 0, byes: 0 });
    expect(view.players.find((p: any) => p.userId === zoro.id).seed).toBe(5);
    // A liberação individual foi usada; o deck não muda mais.
    expect(view.lateEntry).toBeNull();
    expect((await register(zoro, 'st02-kid')).statusCode).toBe(409);
    // Liberada para todos: entra mais um; o limite de jogadores continua valendo.
    await req(app, 'PUT', lateUrl, org, { open: true });
    expect((await register(late)).statusCode).toBe(200);
    expect((await register(other)).json().errorCode).toBe('tourFull');
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.rounds[0].matches).toHaveLength(4);
    expect(view.roundComplete).toBe(false);
    for (const m of view.rounds[0].matches.filter((x: any) => x.p2)) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p1' });
    // Rodada 2: os seis são pareados (sem bye) e a janela fecha sozinha.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view).toMatchObject({ round: 2, totalRounds: 3, lateWindow: false, lateEntry: null });
    const r2 = view.rounds[1].matches;
    expect(r2.every((m: any) => m.p2)).toBe(true);
    expect(r2.flatMap((m: any) => [m.p1.userId, m.p2.userId])).toEqual(expect.arrayContaining([zoro.id, late.id]));
    expect((await register(other)).json().errorCode).toBe('registrationClosed');
    expect((await req(app, 'PUT', lateUrl, org, { open: true })).json().errorCode).toBe('lateEntryUnavailable');

    // Eliminação simples e suíço de 1 rodada não têm inscrição atrasada.
    for (const body of [{ structure: 'single' }, { structure: 'swiss', rounds: 1 }]) {
      const t2 = (await req(app, 'POST', '/api/tournaments', org, { name: 'Outro', format: 'egb', ...body })).json();
      for (const [i, p] of ps.slice(0, 2).entries()) await req(app, 'POST', `/api/tournaments/${t2.id}/register`, p, { deckId: DECKS[i] });
      expect((await req(app, 'POST', `/api/tournaments/${t2.id}/start`, org, { begin: true })).json().lateWindow).toBe(false);
      expect((await req(app, 'PUT', `/api/tournaments/${t2.id}/late`, org, { open: true })).statusCode).toBe(409);
    }
  });
});

// ------------------------------------------------------------------ Judge, chamados, warnings e início das rodadas

/** Conexão de teste da sala (como o navegador monta a visão). */
function spectator(judge: boolean) {
  const events: Array<{ event: string; data: any }> = [];
  let latest: any = null;
  const conn: Connection = {
    seat: null,
    judge,
    sentDefs: new Set(),
    sentLog: 0,
    send: (event, data: any) => {
      events.push({ event, data });
      if (event === 'state') latest = data;
    },
  };
  return {
    conn,
    events,
    get snapshot() {
      return latest;
    },
  };
}

describe('torneios: Judge, chamados, warnings e início das rodadas', () => {
  /** Organizador, 4 inscritos (com nome público) e um torneio suíço de 2 rodadas. */
  async function arena(app: App, db: DB, extra: Record<string, unknown> = {}) {
    const org = login(db, 'organizer');
    await req(app, 'PUT', '/api/players/me', org, { name: 'Shanks' });
    const ps = [login(db), login(db), login(db), login(db)];
    for (const [i, p] of ps.entries()) await req(app, 'PUT', '/api/players/me', p, { name: ['Luffy', 'Zoro', 'Nami', 'Usopp'][i] });
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss', rounds: 2, ...extra })).json();
    for (const [i, p] of ps.entries()) await req(app, 'POST', `/api/tournaments/${t.id}/register`, p, { deckId: DECKS[i] });
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    return { org, ps, t, who, lobby };
  }
  const play = (app: App, tId: string, p: ReturnType<typeof login>, m: { id: number }) => req(app, 'POST', `/api/tournaments/${tId}/matches/${m.id}/play`, p);

  it('Judge: escolhido pelo organizador pelo apelido, só deste torneio; um inscrito não é Judge e um Judge não se inscreve', async () => {
    const { db, app } = setup();
    const { org, ps, t } = await arena(app, db);
    const nami = ps[2];
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    // Sem Judge escolhido, o organizador faz o papel; outra conta não.
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json()).toMatchObject({ isJudge: true, judges: [] });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, judge)).json().isJudge).toBe(false);
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, nami, { player: 'Robin' })).statusCode).toBe(403);
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: '' })).statusCode).toBe(400);
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Ninguém' })).statusCode).toBe(404);
    // Inscrito não pode ser Judge.
    expect((await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Nami' })).json()).toMatchObject({ errorCode: 'judgeIsPlayer' });
    const view = (await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'robin' })).json();
    expect(view.judges).toEqual([{ userId: judge.id, name: 'Robin' }]);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, judge)).json()).toMatchObject({ isJudge: true, canManage: false });
    // Judge não joga o torneio.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/register`, judge, { deckId: DECKS[0] })).json()).toMatchObject({ errorCode: 'judgeCannotRegister' });
    // O papel vale só neste torneio.
    const other = (await req(app, 'POST', '/api/tournaments', org, { name: 'Outra', format: 'egb', structure: 'swiss' })).json();
    expect((await req(app, 'GET', `/api/tournaments/${other.id}`, judge)).json().isJudge).toBe(false);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/judges/${judge.id}`, org)).json().judges).toEqual([]);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/judges/${judge.id}`, org)).statusCode).toBe(404);
  });

  it('rodada em duas etapas: gerar (Estou pronto) e iniciar (as salas abrem; a tolerância conta do início); hora marcada sem início automático espera o organizador', async () => {
    let now = Date.parse('2026-10-10T19:50:00Z');
    const { db, app } = setup(() => now);
    const startsAt = '2026-10-10T20:00:00.000Z';
    // O início automático é o padrão de quem marca a hora; aqui o organizador o desligou.
    const auto = (await req(app, 'POST', '/api/tournaments', login(db, 'organizer'), { name: 'Padrão', format: 'egb', structure: 'swiss', startsAt, checkIn: true })).json();
    expect(auto).toMatchObject({ checkIn: true, autoStart: true, toleranceMs: TOLERANCE_MS_T });
    const { org, ps, t, who } = await arena(app, db, { startsAt, checkIn: true, autoStart: false });
    expect(t).toMatchObject({ checkIn: true, autoStart: false });
    // Hora atingida: nada acontece sozinho.
    now = Date.parse('2026-10-10T20:01:00Z');
    expect(tick(app)!.started).toEqual([]);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().status).toBe('registration');
    // O organizador gera a rodada 1: pareamentos à vista, salas fechadas.
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org)).json();
    expect(view).toMatchObject({ status: 'running', round: 1, roundStartedAt: null, deadline: null, tables: 2, readyTables: 0 });
    const [m1, m2] = view.rounds[0].matches;
    expect((await play(app, t.id, who(m1.p1.userId), m1)).json()).toMatchObject({ errorCode: 'roundNotStarted' });
    // Sem a rodada iniciada, ninguém leva W.O.
    now = Date.parse('2026-10-10T20:30:00Z');
    expect(tick(app)!.noShows).toEqual([]);
    // "Estou pronto": só os jogadores da partida; aparece para o organizador.
    const ready = (p: ReturnType<typeof login>, m: { id: number }, on = true) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/ready`, p, { ready: on });
    expect((await ready(who(m2.p1.userId), m1)).statusCode).toBe(403);
    view = (await ready(who(m1.p1.userId), m1)).json();
    expect(view.me.ready).toBe(true);
    expect(view.readyTables).toBe(0);
    view = (await ready(who(m1.p2.userId), m1)).json();
    expect(view.readyTables).toBe(1);
    expect(view.rounds[0].matches.find((m: any) => m.id === m1.id).ready).toEqual([true, true]);
    expect((await ready(who(m1.p2.userId), m1, false)).json().readyTables).toBe(0);
    // O lobby mostra as mesas prontas e, antes do início, quem fez check-in.
    let lob = (await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, who(m1.p1.userId))).json();
    expect(lob).toMatchObject({ round: 1, roundStartedAt: null, pendingTables: 2, readyTables: 0, viewer: { judge: false, manage: false } });
    expect(lob.tables.find((x: any) => x.id === m1.id).p1).toMatchObject({ ready: true, remaining: null, connected: null });
    // Iniciar a rodada: só quem gerencia, uma vez; a tolerância conta daqui.
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/rounds/begin`, who(m1.p1.userId))).statusCode).toBe(403);
    now = Date.parse('2026-10-10T20:40:00Z');
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/rounds/begin`, org)).json();
    expect(view).toMatchObject({ roundStartedAt: '2026-10-10T20:40:00.000Z', deadline: '2026-10-10T20:45:00.000Z' });
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/rounds/begin`, org)).statusCode).toBe(409);
    expect((await play(app, t.id, who(m1.p1.userId), m1)).statusCode).toBe(200);
    await play(app, t.id, who(m2.p1.userId), m2);
    await play(app, t.id, who(m2.p2.userId), m2);
    now = Date.parse('2026-10-10T20:45:00Z');
    // Só quem não entrou na sala leva W.O. (a mesa 2 está jogando).
    expect(tick(app)!.noShows).toMatchObject([{ matchId: m1.id, absent: ['p2'] }]);
    // Atalho da tela inicial: a rodada já iniciada.
    lob = (await req(app, 'GET', '/api/tournaments/me', who(m1.p1.userId))).json();
    expect(lob.entries[0]).toMatchObject({ roundStarted: true });
    // A próxima rodada gerada e iniciada de uma vez.
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    for (const x of view.rounds[0].matches.filter((x: any) => !x.result)) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${x.id}/result`, org, { result: 'p1' });
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view).toMatchObject({ round: 2, roundStartedAt: '2026-10-10T20:45:00.000Z' });
  });

  it('W.O. dado à mão: o Judge dá a derrota a quem não entrou na sala (a sala fecha e avisa quem esperava), todos os ausentes de uma vez, e a segunda ausência tira do torneio', async () => {
    const { db, app } = setup();
    const { org, ps, t, who, lobby } = await arena(app, db);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const decide = (by: ReturnType<typeof login> | undefined, m: { id: number }, body: object) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/decide`, by, body);
    const sweep = (by: ReturnType<typeof login>) => req(app, 'POST', `/api/tournaments/${t.id}/rounds/noshow`, by);
    const lob = async (by: ReturnType<typeof login>) => (await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, by)).json();
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org)).json();
    const [m1, m2] = view.rounds[0].matches;
    // Antes de a rodada começar ninguém está ausente: não há W.O.
    expect((await lob(judge)).missing).toEqual({ tables: 0, players: 0 });
    expect((await sweep(judge)).json()).toMatchObject({ errorCode: 'roundNotStarted' });
    expect((await decide(judge, m1, { winner: m1.p1.userId, noShow: true })).json()).toMatchObject({ errorCode: 'roundNotStarted' });
    await req(app, 'POST', `/api/tournaments/${t.id}/rounds/begin`, org);
    // Rodada iniciada: quem ainda não entrou na sala aparece como ausente para o Judge (e só para ele).
    const seat = (await play(app, t.id, who(m1.p1.userId), m1)).json();
    let l = await lob(judge);
    expect(l).toMatchObject({ noShowLimit: 2, missing: { tables: 2, players: 3 } });
    expect(l.tables.find((x: any) => x.id === m1.id)).toMatchObject({ room: 'waiting', p1: { missing: false }, p2: { missing: true } });
    expect((await lob(who(m1.p1.userId))).missing).toEqual({ tables: 0, players: 0 });
    // Só o Judge ou o organizador; o W.O. é só para quem não está na sala.
    expect((await decide(who(m1.p1.userId), m1, { winner: m1.p1.userId, noShow: true })).statusCode).toBe(403);
    expect((await decide(undefined, m1, { winner: m1.p1.userId, noShow: true })).statusCode).toBe(401);
    expect((await decide(judge, m1, { winner: 'ninguém', noShow: true })).json()).toMatchObject({ errorCode: 'playerNotInMatch' });
    expect((await decide(judge, m1, { winner: m1.p2.userId, noShow: true })).json()).toMatchObject({ errorCode: 'walkoverPlayerPresent' });
    // O Judge dá o W.O. ao ausente: a sala em espera fecha e quem esperava nela é avisado de que venceu.
    const waiting = spectator(false);
    lobby.get(seat.roomId)!.attach({ ...waiting.conn, seat: 0 });
    view = (await decide(judge, m1, { winner: m1.p1.userId, noShow: true })).json();
    expect(waiting.events.find((e) => e.event === 'closed')!.data).toEqual({ ended: { winner: m1.p1.userId, reason: 'noshow' } });
    expect(lobby.get(seat.roomId)).toBeNull();
    expect(view.rounds[0].matches.find((x: any) => x.id === m1.id)).toMatchObject({ result: 'p1', wins: [1, 0], winner: m1.p1.userId, reportedBy: 'noshow' });
    // A primeira ausência só dá a derrota.
    expect(view.players.find((p: any) => p.userId === m1.p2.userId).dropped).toBe(false);
    expect((await decide(judge, m1, { winner: m1.p1.userId, noShow: true })).json()).toMatchObject({ errorCode: 'matchHasResult' });
    // Todos os ausentes de uma vez: na mesa 2 só um entrou.
    await play(app, t.id, who(m2.p2.userId), m2);
    expect((await sweep(who(m2.p2.userId))).statusCode).toBe(403);
    expect((await lob(judge)).missing).toEqual({ tables: 1, players: 1 });
    expect((await sweep(judge)).json()).toEqual({ tables: 1, players: 1, removed: 0 });
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.rounds[0].matches.find((x: any) => x.id === m2.id)).toMatchObject({ result: 'p2', winner: m2.p2.userId, reportedBy: 'noshow' });
    expect(view.roundComplete).toBe(true);
    // Fica na auditoria do torneio quem deu cada W.O.
    const incidents = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(incidents.interventions.map((i: any) => [i.kind, i.role, i.payload.userId, i.payload.removed]).sort()).toEqual(
      [
        ['walkover', 'judge', m1.p2.userId, false],
        ['walkover', 'judge', m2.p1.userId, false],
      ].sort(),
    );
    // Rodada 2: ninguém entra em sala nenhuma. Os dois que já tinham uma ausência saem do torneio; os outros dois só perdem.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect((await sweep(org)).json()).toEqual({ tables: 2, players: 4, removed: 2 });
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view.rounds[1].matches.map((x: any) => x.result)).toEqual(['none', 'none']);
    const out = view.players.filter((p: any) => p.dropped).map((p: any) => p.userId);
    expect(out.sort()).toEqual([m1.p2.userId, m2.p1.userId].sort());
    void ps;
  });

  it('vencedor definido pelo Judge sem jogo: vale com a sala vazia ou com um só jogador, não conta como ausência e não vale com o jogo em andamento', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db, { swissBestOf: 3 });
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const decide = (by: ReturnType<typeof login>, m: { id: number }, body: object) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/decide`, by, body);
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const [m1, m2] = view.rounds[0].matches;
    // Mesa 1: só p2 está na sala e o Judge dá a vitória a p1 (que não está): p2 vê o fim da partida.
    const seat = (await play(app, t.id, who(m1.p2.userId), m1)).json();
    const waiting = spectator(false);
    lobby.get(seat.roomId)!.attach({ ...waiting.conn, seat: 0 });
    view = (await decide(judge, m1, { winner: m1.p1.userId, note: 'combinado na mesa' })).json();
    expect(waiting.events.find((e) => e.event === 'closed')!.data).toEqual({ ended: { winner: m1.p1.userId, reason: 'judge' } });
    // Melhor de 3: quem vence fica com os jogos que faltavam.
    expect(view.rounds[0].matches.find((x: any) => x.id === m1.id)).toMatchObject({ result: 'p1', wins: [2, 0], winner: m1.p1.userId, reportedBy: 'organizer' });
    expect(view.players.every((p: any) => !p.dropped)).toBe(true);
    const incidents = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(incidents.interventions[0]).toMatchObject({ kind: 'winner', role: 'judge', note: 'combinado na mesa', payload: { userId: m1.p2.userId, wins: [2, 0] } });
    // Mesa 2: com o jogo em andamento, a derrota é aplicada dentro da sala (painel do Judge).
    await play(app, t.id, who(m2.p1.userId), m2);
    await play(app, t.id, who(m2.p2.userId), m2);
    expect((await decide(judge, m2, { winner: m2.p1.userId })).json()).toMatchObject({ errorCode: 'matchPlayingUseJudge' });
    // O organizador lança o resultado de uma mesa com um só jogador na sala: ela fecha e avisa quem esperava.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org)).json();
    expect(view.errorCode).toBe('roundIncomplete');
  });

  it('mesa final: com a partida decidida, os dois jogadores (e o Judge) voltam à sala e veem a mão do oponente, a Vida e a próxima carta de cada deck', async () => {
    let now = Date.parse('2026-10-10T20:00:00Z');
    const { db, app } = setup(() => now);
    const { org, ps, t, who, lobby } = await arena(app, db, { swissBestOf: 3 });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const b = who(m.p2.userId);
    const outsider = ps.find((p) => p.id !== a.id && p.id !== b.id)!;
    const final = (by: ReturnType<typeof login> | undefined) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/final`, by);
    const table = async (by: ReturnType<typeof login>) => (await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, by)).json().tables.find((x: any) => x.id === m.id);
    /** Um jogo da série: chega ao primeiro turno (mãos e Vida na mesa) e b desiste. Devolve a sala e o assento de a. */
    const game = async () => {
      const seatA = (await play(app, t.id, a, m)).json();
      const seatB = (await play(app, t.id, b, m)).json();
      const room = lobby.get(seatA.roomId)!;
      while (room.state!.phase !== 'main') {
        const p = actingPlayer(room.state!)!;
        expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
      }
      const loser = room.seatOf(seatB.token)!;
      expect(room.act(loser, room.state!.actionCount, { type: 'concede', player: loser }).ok).toBe(true);
      expect(room.state!.players.every((ps) => ps.life.length > 0 && ps.hand.length > 0)).toBe(true);
      return { room, seatA };
    };
    /** O que a conexão vê do lado `i`: a mão, a Vida, o topo do deck e a segunda carta do deck. */
    const seen = (snap: any, i: number) => {
      const known = (u: string | undefined) => u !== undefined && snap.view.cards[u].cardId !== HIDDEN_CARD;
      const p = snap.view.players[i];
      return { hand: p.hand.every(known), life: p.life.every(known), top: known(p.deck[0]), second: known(p.deck[1]) };
    };
    // Jogo 1 de uma melhor de 3: a série segue, a mesa continua fechada (a mão diria o que vem nos próximos jogos).
    const g1 = await game();
    const mid = spectator(false);
    const seatOfA = g1.room.seatOf(g1.seatA.token)!;
    g1.room.attach({ ...mid.conn, seat: seatOfA });
    expect(seen(mid.snapshot, 1 - seatOfA)).toEqual({ hand: false, life: false, top: false, second: false });
    expect((await table(a)).finalRoom).toBe(false);
    expect((await final(a)).json()).toMatchObject({ errorCode: 'finalRoomGone' });
    // Jogo 2: a série acaba (2 a 0). A sala do último jogo fica aberta para quem jogou e para o Judge.
    const g2 = await game();
    expect((await table(a)).finalRoom).toBe(true);
    expect((await table(org)).finalRoom).toBe(true);
    expect((await table(outsider)).finalRoom).toBe(false);
    expect((await final(undefined)).statusCode).toBe(401);
    expect((await final(outsider)).statusCode).toBe(403);
    const back = (await final(a)).json();
    expect(back).toEqual({ roomId: g2.room.id, token: g2.seatA.token });
    // O organizador (Judge do torneio) recebe só a sala, e entra como Judge.
    expect((await final(org)).json()).toEqual({ roomId: g2.room.id });
    const seat = g2.room.seatOf(back.token)!;
    const mine = spectator(false);
    g2.room.attach({ ...mine.conn, seat });
    // A mão do oponente, a Vida dos dois e a próxima carta de cada deck; o resto do deck continua fechado.
    expect(seen(mine.snapshot, 1 - seat)).toEqual({ hand: true, life: true, top: true, second: false });
    expect(seen(mine.snapshot, seat)).toMatchObject({ hand: true, life: true, top: true, second: false });
    const asJudge = spectator(true);
    const plain = spectator(false);
    g2.room.attach(asJudge.conn);
    g2.room.attach(plain.conn);
    expect(seen(asJudge.snapshot, 0)).toEqual({ hand: true, life: true, top: true, second: false });
    // Quem só assiste continua com a visão pública.
    expect(seen(plain.snapshot, 0)).toMatchObject({ hand: false, top: false });
    // A sala de torneio terminada dura mais que as outras, e depois fecha.
    now += 30 * 60_000;
    lobby.sweep();
    now += 20 * 60_000;
    lobby.sweep();
    expect(lobby.get(g2.room.id)).not.toBeNull();
    now += 45 * 60_000;
    lobby.sweep();
    expect(lobby.get(g2.room.id)).toBeNull();
    expect((await table(a)).finalRoom).toBe(false);
    expect((await final(a)).json()).toMatchObject({ errorCode: 'finalRoomGone' });
  });

  it('ausência por inatividade: a mesa de quem não mexe em nada por 5 minutos aparece para o Judge no lobby, o toque do jogador desfaz e o Judge aplica a derrota', async () => {
    // Só o relógio da sala é de mentira: o resto do servidor segue com os temporizadores de verdade.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      let now = Date.parse('2026-10-10T20:00:00Z');
      const { db, app } = setup(() => now);
      const { org, ps, t, who, lobby } = await arena(app, db);
      const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
      const m = view.rounds[0].matches[0];
      const seats = [(await play(app, t.id, who(m.p1.userId), m)).json(), (await play(app, t.id, who(m.p2.userId), m)).json()];
      const room = lobby.get(seats[0].roomId)!;
      const acting = actingPlayer(room.state!)!;
      const token = seats.find((x) => room.seatOf(x.token) === acting)!.token;
      const idleUser = room.data.seats[acting].userId!;
      const pass = (ms: number) => {
        now += ms;
        vi.advanceTimersByTime(ms);
      };
      const lob = async (by: ReturnType<typeof login>) => (await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, by)).json();
      expect((await lob(org)).idles).toEqual([]);
      pass(INACTIVE_MS + 100);
      // O Judge (aqui, o organizador) vê a mesa no alto do lobby; os jogadores não recebem essa lista.
      const l = await lob(org);
      expect(l.idles).toMatchObject([{ matchId: m.id, table: m.table, roomId: room.id, name: room.data.seats[acting].name }]);
      expect(l.tables.find((x: any) => x.id === m.id).idle).toMatchObject({ userId: idleUser });
      const outsider = ps.find((p) => p.id !== m.p1.userId && p.id !== m.p2.userId)!;
      expect((await lob(outsider)).idles).toEqual([]);
      expect((await lob(outsider)).tables.find((x: any) => x.id === m.id).idle).toBeNull();
      // O navegador do jogador avisa que ele tocou na tela: deixa de estar ausente.
      expect((await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/activity`, payload: { t: 'errado' } })).statusCode).toBe(404);
      expect((await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/activity`, payload: { t: token } })).statusCode).toBe(204);
      expect((await lob(org)).idles).toEqual([]);
      // Na mesa e conectado, a derrota sem motivo não vale...
      const here = spectator(false);
      room.attach({ ...here.conn, seat: acting });
      const loss = () => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/loss`, org, { userId: idleUser });
      expect((await loss()).json()).toMatchObject({ errorCode: 'playerBackOnline' });
      // ...até ele ficar ausente de novo: o Judge aplica a derrota neste jogo e fica nas ocorrências.
      pass(INACTIVE_MS + 100);
      expect((await lob(org)).idles).toHaveLength(1);
      expect((await loss()).statusCode).toBe(204);
      const after = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().rounds[0].matches.find((x: any) => x.id === m.id);
      expect(after.winner).toBe(room.data.seats[1 - acting].userId);
      const incidents = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
      expect(incidents.interventions[0]).toMatchObject({ kind: 'loss', payload: { userId: idleUser, idle: true } });
      expect((await lob(org)).idles).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('lobby do Judge: busca pelo e-mail ou pelo nome da conta sem mandar nenhum dos dois para o navegador', async () => {
    const { db, app } = setup();
    const { org, ps, t } = await arena(app, db);
    const email = getUser(db, ps[1].id)!.email!;
    const lob = async (by: ReturnType<typeof login>, q: string) => (await req(app, 'GET', `/api/tournaments/${t.id}/lobby?q=${encodeURIComponent(q)}`, by)).json();
    // O organizador acha pelo e-mail (inteiro ou parte, sem diferenciar maiúsculas) e pelo nome da conta Google.
    expect((await lob(org, email.toUpperCase())).search).toEqual({ q: email, userIds: [ps[1].id] });
    expect((await lob(org, 'example.com')).search.userIds.sort()).toEqual(ps.map((p) => p.id).sort());
    expect((await lob(org, getUser(db, ps[2].id)!.name!)).search.userIds).toContain(ps[2].id);
    expect((await lob(org, 'ninguem@nada')).search.userIds).toEqual([]);
    // Uma letra só não busca; e a busca não existe para quem não é Judge nem organizador.
    expect((await lob(org, 'u')).search).toBeNull();
    expect((await lob(ps[0], email)).search).toBeNull();
    // Nenhum e-mail sai na resposta.
    expect(JSON.stringify(await lob(org, email)).replace(JSON.stringify(email), '')).not.toContain('@example.com');
  });

  it('Chamar o Judge: a sala pausa (relógio parado, jogadas recusadas, chat aberto, abandono não conta); só o Judge ou o organizador retoma; sobrevive a reinício', async () => {
    let now = Date.parse('2026-10-10T20:00:00Z');
    const db = openDb(':memory:');
    seed(db);
    const app = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => now });
    const { org, ps, t, who, lobby } = await arena(app, db);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const b = who(m.p2.userId);
    const call = (p: ReturnType<typeof login>) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/call`, p);
    // Sem sala em jogo, não há o que pausar.
    expect((await call(a)).json()).toMatchObject({ errorCode: 'matchNotPlaying' });
    const seatA = (await play(app, t.id, a, m)).json();
    const seatB = (await play(app, t.id, b, m)).json();
    const room = lobby.get(seatA.roomId)!;
    expect(room.status).toBe('playing');
    const sideA = room.seatOf(seatA.token)!;
    const act = (token: string, action: object) => app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t: token, seq: room.state!.actionCount, action } });
    // Quem não é da partida (nem Judge) não chama.
    expect((await call(ps.find((p) => p.id !== a.id && p.id !== b.id)!)).statusCode).toBe(403);
    now += 10_000;
    const running = room.clock().running!;
    const before = room.clock().remaining[running];
    expect((await call(a)).json().callId).toBeTypeOf('number');
    expect(room.isPaused).toBe(true);
    expect((await call(b)).json()).toMatchObject({ errorCode: 'roomAlreadyPaused' });
    // O relógio não anda e a jogada é recusada; o chat continua.
    now += 60_000;
    expect(room.clock()).toMatchObject({ paused: true, remaining: expect.arrayContaining([before]) });
    const first = room.clock().running!;
    const token = first === sideA ? seatA.token : seatB.token;
    expect((await act(token, { type: 'answer', player: first, yes: true })).json()).toMatchObject({ errorCode: 'roomPaused' });
    expect((await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/chat`, payload: { t: seatA.token, text: 'juiz, por favor' } })).statusCode).toBe(204);
    // Jogador da vez sem conexão por muito tempo: não perde por abandono enquanto pausado.
    now += 5 * 60_000;
    expect(room.status).toBe('playing');
    // O Judge e o organizador veem o chamado (detalhe e lobby); os jogadores só veem a sala pausada.
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, judge)).json().openCalls).toMatchObject([{ matchId: m.id, table: m.table }]);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json().openCalls).toEqual([]);
    const lob = (await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, org)).json();
    expect(lob.calls).toMatchObject([{ matchId: m.id, roomId: room.id }]);
    const table = lob.tables.find((x: any) => x.id === m.id);
    expect(table).toMatchObject({ paused: true, room: 'playing' });
    expect(table.p1.remaining).toBeTypeOf('number');
    const aName = (await req(app, 'GET', `/api/tournaments/${t.id}`, a)).json().players.find((p: any) => p.userId === a.id).name;
    expect(table.call.byName).toBe(aName);
    const mine = (await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, b)).json().tables.find((x: any) => x.id === m.id);
    expect(mine).toMatchObject({ paused: true });
    expect(mine.p1.remaining).toBeNull();
    expect(mine.call.byName).toBeNull();
    // A pausa sobrevive a um reinício do servidor.
    await app.close();
    const app2 = buildApp(db, { server: { cardImages: true }, onlineRateLimit: 1e9, botDelayMs: 0, now: () => now });
    const room2 = (app2 as unknown as { onlineLobby: Lobby }).onlineLobby.get(room.id)!;
    expect(room2.isPaused).toBe(true);
    expect(room2.clock().remaining[running]).toBe(before);
    // Jogador não retoma; o Judge sim, com a nota (relato ao organizador).
    const resume = (p: ReturnType<typeof login>, note?: string) => req(app2, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/resume`, p, { note });
    expect((await resume(a)).statusCode).toBe(403);
    expect((await resume(judge, 'Carta virada por engano, desfeito à mão.')).statusCode).toBe(204);
    expect(room2.isPaused).toBe(false);
    expect((await resume(org)).json()).toMatchObject({ errorCode: 'roomNotPaused' });
    now += 10_000;
    expect(room2.clock().remaining[room2.clock().running!]).toBeLessThan(before);
    const incidents = (await req(app2, 'GET', `/api/tournaments/${t.id}/incidents`, judge)).json();
    expect(incidents.calls).toHaveLength(1);
    expect(incidents.calls[0]).toMatchObject({ matchId: m.id, note: 'Carta virada por engano, desfeito à mão.', openedByName: aName, resolvedByName: 'Robin' });
    expect((await req(app2, 'GET', `/api/tournaments/${t.id}/incidents`, a)).statusCode).toBe(403);
    // O Judge também pausa por conta própria.
    expect((await req(app2, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/call`, judge)).statusCode).toBe(200);
    expect(room2.isPaused).toBe(true);
    // Resultado lançado pelo organizador: a sala volta a correr e o chamado fecha.
    await req(app2, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p1' });
    expect(room2.isPaused).toBe(false);
    expect((await req(app2, 'GET', `/api/tournaments/${t.id}`, judge)).json().openCalls).toEqual([]);
    await app2.close();
  });

  it('o Judge entra em qualquer sala do torneio vendo as duas mãos ao vivo; os outros não', async () => {
    const { db, app } = setup();
    const { org, ps, t, who, lobby } = await arena(app, db);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const seatA = (await play(app, t.id, who(m.p1.userId), m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seatA.roomId)!;
    const asJudge = spectator(true);
    const plain = spectator(false);
    room.attach(asJudge.conn);
    room.attach(plain.conn);
    const shown = (s: any, i: number) => s.view.players[i].hand.every((u: string) => s.view.cards[u].cardId !== HIDDEN_CARD);
    expect(asJudge.snapshot.room.delay).toBe(0);
    expect(shown(asJudge.snapshot, 0) && shown(asJudge.snapshot, 1)).toBe(true);
    expect(shown(plain.snapshot, 0) || shown(plain.snapshot, 1)).toBe(false);
    // O log inteiro chega na conexão (histórico da partida).
    expect(asJudge.snapshot.log.from).toBe(0);
    expect(asJudge.snapshot.room.players[0].userId).toBe(m.p1.userId);
    // O canal: só Judge/organizador do torneio (403 para os demais, 401 sem login).
    await app.listen({ port: 0, host: '127.0.0.1' });
    const { port } = app.server.address() as { port: number };
    const open = async (who?: { headers: Record<string, string> }) => {
      const ctrl = new AbortController();
      const res = await fetch(`http://127.0.0.1:${port}/api/online/rooms/${room.id}/watch?judge=1`, { signal: ctrl.signal, headers: who?.headers ?? {} });
      ctrl.abort();
      return res.status;
    };
    expect(await open()).toBe(401);
    expect(await open(ps[3])).toBe(403);
    expect(await open(judge)).toBe(200);
    expect(await open(org)).toBe(200);
    const admin = login(db, 'admin');
    expect(await open(admin)).toBe(200);
    await app.close();
  });

  it('Judge: confere o que cada jogador escolheu e, no modo manual, responde a escolha aberta no lugar dele', async () => {
    const { db, app } = setup();
    const { org, ps, t, who, lobby } = await arena(app, db);
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    // A mesa de quem joga com o Luffy (ST01, o primeiro inscrito).
    const m = view.rounds[0].matches.find((x: { p1: { userId: string }; p2: { userId: string } }) => [x.p1.userId, x.p2.userId].includes(ps[0].id));
    const seatA = (await play(app, t.id, who(m.p1.userId), m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seatA.roomId)!;
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    const aliases = (room as unknown as { aliases: Aliases }).aliases;
    const act = (a: Action) => room.act(a.player, room.state!.actionCount, aliasRefs(room.state!, a.player, aliases, a));
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(act(legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    // O Líder Luffy (ST01) dá 1 DON!! virado a um Personagem ou a ele mesmo: precisa de um DON!! virado.
    const luffy = room.state!.players.findIndex((ps) => room.state!.cards[ps.leader.uid].cardId === 'ST01-001') as PlayerId;
    expect(luffy).toBeGreaterThanOrEqual(0);
    let ready = false;
    for (let turn = 0; turn < 12 && !ready; turn++) {
      const s = room.state!;
      if (s.activePlayer === luffy && !s.pending) {
        const card = legalActions(s, luffy).find((a) => a.type === 'playCard' && cardDef(s, a.uid).category === 'character');
        if (card) expect(act(card).ok).toBe(true);
        while (room.state!.pending) act(legalActions(room.state!, actingPlayer(room.state!)!)[0]);
        ready = room.state!.players[luffy].donRested > 0;
        if (ready) break;
      }
      expect(act({ type: 'endTurn', player: room.state!.activePlayer }).ok).toBe(true);
      while (room.state!.pending) act(legalActions(room.state!, actingPlayer(room.state!)!)[0]);
    }
    expect(ready).toBe(true);
    expect(act({ type: 'activate', player: luffy, uid: room.state!.players[luffy].leader.uid, ability: 0 }).ok).toBe(true);
    const asked = room.state!.pending!;
    expect(asked).toMatchObject({ kind: 'selectTargets', player: luffy });
    // O jogador chama o Judge com a escolha aberta.
    expect((await req(app, 'POST', `${base}/call`, who(room.data.seats[luffy].userId!))).statusCode).toBe(200);
    // O Judge vê a pergunta aberta com as opções completas (os nomes das cartas vêm junto).
    const plays = (await req(app, 'GET', `${base}/plays`, org)).json();
    expect(plays.pending).toMatchObject({ kind: 'selectTargets', player: luffy, options: (asked as { options: string[] }).options });
    expect(plays.plays.at(-1)).toMatchObject({ action: { type: 'activate', player: luffy }, pending: null });
    const target = plays.pending.options[0];
    expect(plays.defs[plays.cards[target]]).toBeTruthy();
    // "Passar" não responde uma escolha de alvos (era o que o painel oferecia antes).
    const fix = (body: object) => req(app, 'POST', `${base}/judge-action`, org, { seq: room.state!.actionCount, player: luffy, note: 'o jogador escolheu o alvo errado', ...body });
    expect((await req(app, 'POST', `${base}/manual`, org, { on: true })).statusCode).toBe(200);
    expect((await fix({ action: { type: 'pass' } })).statusCode).toBe(422);
    // A escolha no lugar do jogador, pelo uid que veio nas jogadas.
    const don = room.state!.players[luffy].donRested;
    expect((await fix({ action: { type: 'choose', uids: [target] } })).statusCode).toBe(200);
    expect(room.state!.pending).toBeNull();
    expect(room.state!.players[luffy].donRested).toBe(don - 1);
    // A escolha fica nas jogadas, com a pergunta que estava aberta (as opções que havia).
    const after = (await req(app, 'GET', `${base}/plays`, org)).json();
    expect(after.plays.at(-1)).toMatchObject({ action: { type: 'choose', uids: [target] }, pending: { kind: 'selectTargets', options: plays.pending.options }, by: 'Shanks' });
    // A resposta recusada (o "passar") não ficou marcada.
    expect(after.plays.filter((x: { by?: string }) => x.by)).toHaveLength(1);
    // Não há desfazer: a rota não existe mais.
    expect((await req(app, 'POST', `${base}/undo`, org, { seq: room.state!.actionCount, to: after.plays.at(-1).count, note: 'escolher de novo' })).statusCode).toBe(404);
    expect(room.state!.pending).toBeNull();
    // E na auditoria, como resposta do organizador.
    const inc = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(inc.interventions[0]).toMatchObject({ kind: 'judge_action', role: 'organizer', payload: { type: 'choose', uids: [target] } });
    await app.close();
  });

  it('as jogadas do Judge vêm da própria mesa: uma carta mudar no banco no meio da partida não quebra a lista', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db);
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const seatA = (await play(app, t.id, a, m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seatA.roomId)!;
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    const first = room.state!.activePlayer;
    expect(room.act(first, room.state!.actionCount, { type: 'endTurn', player: first }).ok).toBe(true);
    // As cartas da partida mudam no banco (texto corrigido, spoiler trocado pela oficial…): refazer a partida
    // com elas daria outra mesa. Aqui elas somem de vez, o caso extremo.
    (room as unknown as { deps: { cards: () => CardData[] } }).deps.cards = () => [];
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    const res = await req(app, 'GET', `${base}/plays`, org);
    expect(res.statusCode).toBe(200);
    expect(res.json().plays).toHaveLength(room.state!.actionCount);
    expect(res.json().plays.at(-1)).toMatchObject({ action: { type: 'endTurn' }, logFrom: expect.any(Number) });
    // O chamado com a jogada apontada também.
    expect((await req(app, 'POST', `${base}/call`, a, { reason: 'stuck', logIndex: room.state!.log.length - 1 })).statusCode).toBe(200);
    expect((await req(app, 'GET', `${base}/call`, org)).json().call).toMatchObject({ play: room.state!.actionCount - 1 });
    // E as jogadas seguintes entram na lista conforme a mesa anda.
    expect((await req(app, 'POST', `${base}/resume`, org, { outcome: 'no_issue' })).statusCode).toBe(204);
    const p = room.state!.activePlayer;
    expect(room.act(p, room.state!.actionCount, { type: 'endTurn', player: p }).ok).toBe(true);
    expect((await req(app, 'GET', `${base}/plays`, org)).json().plays).toHaveLength(room.state!.actionCount);
    await app.close();
  });

  it('chamado com o motivo e a jogada apontada pelo jogador; o Judge fecha com um desfecho pronto e o erro do app vira um relato de ajuste', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db);
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const seatA = (await play(app, t.id, a, m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seatA.roomId)!;
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    // Dois turnos: a linha do fim do 1º turno é a jogada que o jogador aponta.
    const first = room.state!.activePlayer;
    expect(room.act(first, room.state!.actionCount, { type: 'endTurn', player: first }).ok).toBe(true);
    const line = room.state!.log.length - 1;
    const pointed = room.state!.actionCount - 1;
    const turn = room.state!.turn - 1;
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    // O jogador chama: o motivo, um texto e a linha do próprio histórico (as mesmas linhas da partida).
    expect((await req(app, 'POST', `${base}/call`, a, { reason: 'effect', details: '  Cliquei   no Perospero e ele não voltou ', logIndex: line })).statusCode).toBe(200);
    expect(room.isPaused).toBe(true);
    expect((await req(app, 'GET', `${base}/call`, a)).statusCode).toBe(403);
    const asked = (await req(app, 'GET', `${base}/call`, org)).json();
    expect(asked.call).toMatchObject({ byName: m.p1.name, byPlayer: true, reason: 'effect', details: 'Cliquei no Perospero e ele não voltou', play: pointed, playTurn: turn, fixes: 0 });
    // O Judge corrige a mesa: o painel já sabe que houve correção (o desfecho "erro do app" vem sugerido).
    expect((await req(app, 'POST', `${base}/manual`, org, { on: true })).statusCode).toBe(200);
    const fixer = room.state!.activePlayer;
    expect(
      (await req(app, 'POST', `${base}/judge-action`, org, { seq: room.state!.actionCount, player: fixer, op: { op: 'draw', count: 1 }, note: 'efeito não resolveu' })).statusCode,
    ).toBe(200);
    expect((await req(app, 'GET', `${base}/call`, org)).json().call).toMatchObject({ fixes: 1 });
    // O desfecho: um da lista; "outro" pede o relato.
    expect((await req(app, 'POST', `${base}/resume`, org, { outcome: 'talvez' })).json()).toMatchObject({ errorCode: 'invalidOutcome' });
    expect((await req(app, 'POST', `${base}/resume`, org, { outcome: 'other' })).json()).toMatchObject({ errorCode: 'outcomeNoteRequired' });
    expect(room.isPaused).toBe(true);
    expect((await req(app, 'POST', `${base}/resume`, org, { outcome: 'app_fixed' })).statusCode).toBe(204);
    expect(room.isPaused).toBe(false);
    expect((await req(app, 'GET', `${base}/call`, org)).json()).toEqual({ call: null });
    const inc = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(inc.calls[0]).toMatchObject({ reason: 'effect', outcome: 'app_fixed', play: pointed, reportId: null });
    expect(inc.calls[0].fix).toBeUndefined();
    // O chamado de ajuste espera o jogo ser gravado (precisa do replay): ao terminar, entra nos relatos.
    expect(listReports(db, { tournamentId: t.id })).toHaveLength(0);
    const p = room.state!.activePlayer;
    expect(room.act(p, room.state!.actionCount, { type: 'concede', player: p }).ok).toBe(true);
    const reports = listReports(db, { tournamentId: t.id });
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ source: 'judge', reporterId: org.id, play: pointed, notify: false, resolvedAt: null });
    expect(reports[0].text).toContain('Desfecho: erro do app, mesa corrigida pelo Judge');
    expect(reports[0].text).toContain(`Relato de ${m.p1.name}: uma carta não fez o que devia. "Cliquei no Perospero e ele não voltou"`);
    // A jogada apontada como estava ao chamar, com o fim do turno no histórico, e a correção do Judge.
    expect(reports[0].text).toContain(`Jogada apontada: #${pointed + 1} (turno ${turn}, `);
    expect(reports[0].text).toContain('encerrou o turno');
    expect(reports[0].text).toContain('Correções do Judge: correção do Judge: draw.');
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json().calls[0].reportId).toBe(reports[0].id);
    // O replay gravado leva os textos para o motor do começo da partida (refazê-lo depois dá a mesma partida).
    expect(matchReplay(db, reports[0].matchId)).toMatchObject({ engineTexts: room.data.engineTexts ?? {} });
    await app.close();
  });

  it('chamado fechado como erro do jogador não abre relato (e o chamado sem motivo, de cliente antigo, continua valendo)', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db);
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const seatA = (await play(app, t.id, a, m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seatA.roomId)!;
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    // Cliente antigo: sem motivo nem jogada.
    expect((await req(app, 'POST', `${base}/call`, a)).statusCode).toBe(200);
    expect((await req(app, 'GET', `${base}/call`, org)).json().call).toMatchObject({ reason: null, play: null });
    expect((await req(app, 'POST', `${base}/resume`, org, { outcome: 'no_issue' })).statusCode).toBe(204);
    const p = room.state!.activePlayer;
    expect(room.act(p, room.state!.actionCount, { type: 'concede', player: p }).ok).toBe(true);
    expect(listReports(db, { tournamentId: t.id })).toHaveLength(0);
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json().calls[0]).toMatchObject({ outcome: 'no_issue', reportId: null });
    await app.close();
  });

  it('modo manual: Judge da lista, organizador e admin corrigem a mesa, sem os jogadores decidirem; tudo vai para a auditoria', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const otherOrg = login(db, 'organizer');
    const admin = login(db, 'admin');
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const seatA = (await play(app, t.id, a, m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seatA.roomId)!;
    // Sorteio e mulligans: a partida chega ao primeiro turno.
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    type Who = ReturnType<typeof login>;
    const manual = (w: Who, body: object) => req(app, 'POST', `${base}/manual`, w, body);
    const fix = (w: Who, body: object) => req(app, 'POST', `${base}/judge-action`, w, body);
    const seq = () => room.state!.actionCount;
    // Jogador e organizador de outro torneio não entram no modo manual.
    expect((await manual(a, { on: true })).statusCode).toBe(403);
    expect((await manual(otherOrg, { on: true })).statusCode).toBe(403);
    // Fora do modo manual não há correção.
    expect((await fix(judge, { seq: seq(), player: 0, op: { op: 'draw', count: 1 }, note: 'teste' })).json()).toMatchObject({ errorCode: 'roomNotManual' });
    // Conferir as jogadas não precisa do modo manual (nem pausa a mesa); os jogadores não as veem.
    expect((await req(app, 'GET', `${base}/plays`, judge)).json().plays).toHaveLength(seq());
    expect((await req(app, 'GET', `${base}/plays`, a)).statusCode).toBe(403);
    expect(room.isPaused).toBe(false);
    // O Judge da lista entra: a partida pausa (com chamado aberto) e todos veem quem está corrigindo.
    const watcher = spectator(false);
    room.attach(watcher.conn);
    expect((await manual(judge, { on: true, note: 'Efeito da carta não resolveu' })).json()).toMatchObject({ manual: { name: 'Robin' } });
    expect(room.isPaused).toBe(true);
    expect(watcher.snapshot.room.manual).toMatchObject({ name: 'Robin' });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, judge)).json().openCalls).toMatchObject([{ matchId: m.id }]);
    expect((await manual(org, { on: true })).json()).toMatchObject({ errorCode: 'roomAlreadyManual' });
    // Os jogadores não jogam enquanto isso.
    const p = actingPlayer(room.state!)!;
    const other = (1 - p) as PlayerId;
    expect(room.act(p, seq(), { type: 'endTurn', player: p })).toMatchObject({ ok: false, errorCode: 'roomPaused' });
    // Correção pelo lado de quem não é da vez: nota obrigatória e a mesa na versão que o Judge viu.
    const start = seq();
    const hand = room.state!.players[other].hand.length;
    expect((await fix(judge, { seq: seq(), player: other, op: { op: 'draw', count: 1 } })).json()).toMatchObject({ errorCode: 'manualNoteRequired' });
    expect((await fix(judge, { seq: seq() - 1, player: other, op: { op: 'draw', count: 1 }, note: 'compra do efeito' })).json()).toMatchObject({
      errorCode: 'boardChanged',
    });
    expect((await fix(judge, { seq: seq(), player: other, op: { op: 'draw', count: 1 }, note: 'compra do efeito' })).json()).toEqual({ actionCount: start + 1 });
    expect(room.state!.players[other].hand.length).toBe(hand + 1);
    expect(room.state!.log.at(-2)).toMatchObject({ key: 'log.judgeIntervention', params: { name: 'Robin' } });
    expect(room.isPaused).toBe(true);
    // Cartas pelos apelidos da visão do Judge (que vê as duas mãos).
    const judgeView = spectator(true);
    room.attach(judgeView.conn);
    const alias = judgeView.snapshot.view.players[other].hand[0];
    const trash = room.state!.players[other].trash.length;
    expect((await fix(judge, { seq: seq(), player: other, op: { op: 'move', uid: alias, to: 'trash' }, note: 'descarte do efeito' })).statusCode).toBe(200);
    expect(room.state!.players[other].trash.length).toBe(trash + 1);
    // O admin responde no lugar do jogador da vez (só concluir, passar ou encerrar o turno).
    expect((await fix(admin, { seq: seq(), player: p, action: { type: 'attack' }, note: 'ataque' })).json()).toMatchObject({ errorCode: 'invalidAction' });
    expect((await fix(admin, { seq: seq(), player: p, action: { type: 'endTurn' }, note: 'turno travado' })).statusCode).toBe(200);
    expect(room.state!.activePlayer).toBe(other);
    // As jogadas da partida inteira, na ordem, com as linhas do log de cada uma.
    const hist = (await req(app, 'GET', `${base}/plays`, judge)).json();
    expect(hist.actionCount).toBe(seq());
    expect(hist.plays).toHaveLength(seq());
    expect(hist.plays.slice(-3)).toMatchObject([
      { count: start, player: other, action: { type: 'judge', op: { op: 'draw' } } },
      { count: start + 1, player: other, action: { type: 'judge', op: { op: 'move', to: 'trash' } } },
      { count: start + 2, player: p, action: { type: 'endTurn' }, pending: null },
    ]);
    expect(hist.plays.at(-3).lines[0]).toMatchObject({ key: 'log.judgeIntervention' });
    // A carta descartada pelo Judge vem com o número e o texto, e a seed nunca sai.
    const moved = hist.plays.at(-2).action.op.uid;
    expect(hist.defs[hist.cards[moved]].name).toEqual(expect.any(String));
    expect(JSON.stringify(hist)).not.toMatch(/seed/);
    // Quem assiste recebe a mesa corrigida, ainda pausada.
    expect(watcher.snapshot.view.actionCount).toBe(seq());
    expect(room.isPaused).toBe(true);
    // Sair do modo manual deixa a partida pausada; retomar libera.
    expect((await manual(judge, { on: false })).json()).toMatchObject({ manual: null });
    expect(room.isPaused).toBe(true);
    expect((await req(app, 'POST', `${base}/resume`, judge, { note: 'corrigido' })).statusCode).toBe(204);
    expect(room.isPaused).toBe(false);
    // A mesa corrigida continua jogável (o turno passou para o outro na correção do admin).
    expect(room.act(other, seq(), { type: 'endTurn', player: other }).ok).toBe(true);
    // Auditoria: quem, com que papel, o quê.
    const inc = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(inc.interventions.map((i: any) => [i.kind, i.role, i.byName])).toEqual([
      ['manual_off', 'judge', 'Robin'],
      ['judge_action', 'admin', expect.any(String)],
      ['judge_action', 'judge', 'Robin'],
      ['judge_action', 'judge', 'Robin'],
      ['manual_on', 'judge', 'Robin'],
    ]);
    expect(inc.interventions[1]).toMatchObject({ removedCount: 0, note: 'turno travado', match: { table: m.table } });
    expect(inc.interventions[2].payload).toMatchObject({ type: 'judge', op: { op: 'move', to: 'trash' } });
    // O Judge tirado da lista perde o modo manual; com o torneio encerrado, ninguém mais corrige.
    await req(app, 'DELETE', `/api/tournaments/${t.id}/judges/${judge.id}`, org);
    expect((await manual(judge, { on: true })).statusCode).toBe(403);
    await req(app, 'POST', `/api/tournaments/${t.id}/finish`, org);
    expect((await manual(org, { on: true })).json()).toMatchObject({ errorCode: 'matchNotCurrentRound' });
    expect((await manual(admin, { on: true })).statusCode).toBe(409);
    await app.close();
  });

  it('relógio de cada jogador: 17min30s por padrão, o organizador escolhe 18, 19 ou 20 e a sala do jogo começa com esse tempo', async () => {
    const { db, app } = setup();
    const maker = login(db, 'organizer');
    const body = { name: 'Copa', format: 'egb', structure: 'swiss', rounds: 2 };
    const plain = (await req(app, 'POST', '/api/tournaments', maker, body)).json();
    expect(plain).toMatchObject({ clockMin: 17.5, clockMs: 17 * 60_000 + 30_000 });
    for (const clockMin of [17, 21, 30, 5]) {
      expect((await req(app, 'POST', '/api/tournaments', maker, { ...body, clockMin })).json()).toMatchObject({ errorCode: 'invalidClockMin' });
    }
    expect((await req(app, 'PUT', `/api/tournaments/${plain.id}`, maker, { ...body, clockMin: 19 })).json()).toMatchObject({ clockMin: 19, clockMs: 19 * 60_000 });
    // Um torneio salvo quando a escolha era mais livre continua editável com o tempo que já tinha (mas não muda para outro fora da lista).
    db.prepare('UPDATE tournaments SET clock_min = 30 WHERE id = ?').run(plain.id);
    expect((await req(app, 'PUT', `/api/tournaments/${plain.id}`, maker, { ...body, clockMin: 30, description: 'x' })).json()).toMatchObject({ clockMin: 30 });
    expect((await req(app, 'PUT', `/api/tournaments/${plain.id}`, maker, { ...body, clockMin: 25 })).json()).toMatchObject({ errorCode: 'invalidClockMin' });

    // A sala do jogo recebe o tempo do torneio (aqui, o padrão de 17min30s, gravado com fração).
    const total = 17 * 60_000 + 30_000;
    const { org, t, who, lobby } = await arena(app, db, {});
    expect(t.clockMs).toBe(total);
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    expect((await req(app, 'GET', `/api/tournaments/${t.id}/lobby`, org)).json().clockMs).toBe(total);
    const m = view.rounds[0].matches[0];
    const seat = (await play(app, t.id, who(m.p1.userId), m)).json();
    await play(app, t.id, who(m.p2.userId), m);
    const room = lobby.get(seat.roomId)!;
    // O relógio de verdade já pode ter andado alguns ms na vez de quem começa.
    const clock = room.clock();
    expect(clock.total).toBe(total);
    expect(Math.max(...clock.remaining)).toBe(total);
    expect(Math.min(...clock.remaining)).toBeGreaterThan(total - 5_000);
  });

  it('oponente desconectado: o jogador chama o Judge, que espera ou aplica a derrota no jogo; o organizador pode marcar a derrota automática', async () => {
    const { db, app } = setup();
    // A opção do organizador: vazio = só o Judge decide; ou de 1 a 30 minutos.
    const maker = login(db, 'organizer');
    const body = { name: 'Copa', format: 'egb', structure: 'swiss', rounds: 2 };
    expect((await req(app, 'POST', '/api/tournaments', maker, { ...body, disconnectMin: 0 })).json()).toMatchObject({ errorCode: 'invalidDisconnectMin' });
    expect((await req(app, 'POST', '/api/tournaments', maker, { ...body, disconnectMin: 31 })).json()).toMatchObject({ errorCode: 'invalidDisconnectMin' });
    const timed = (await req(app, 'POST', '/api/tournaments', maker, { ...body, disconnectMin: 3 })).json();
    expect(timed.disconnectMin).toBe(3);
    expect((await req(app, 'PUT', `/api/tournaments/${timed.id}`, maker, { ...body, disconnectMin: '' })).json().disconnectMin).toBeNull();

    const { org, t, who, lobby } = await arena(app, db, { disconnectMin: 5 });
    expect(t.disconnectMin).toBe(5);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const b = who(m.p2.userId);
    const seatA = (await play(app, t.id, a, m)).json();
    await play(app, t.id, b, m);
    const room = lobby.get(seatA.roomId)!;
    // A sala leva a escolha do organizador (em ms).
    expect(room.abandonMs).toBe(5 * 60_000);
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    // Só o jogador A está na mesa: B desconectou.
    const sa = room.data.seats.findIndex((s) => s.userId === a.id) as PlayerId;
    const here = spectator(false);
    here.conn.seat = sa;
    room.attach(here.conn);
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    // A chama o Judge pelo aviso da mesa: a partida pausa com o motivo.
    expect((await req(app, 'POST', `${base}/call`, a, { reason: 'disconnect' })).statusCode).toBe(200);
    expect(room.isPaused).toBe(true);
    expect((await req(app, 'GET', `${base}/call`, judge)).json().call).toMatchObject({ byName: m.p1.name, byPlayer: true, reason: 'disconnect' });
    // Só Judge e organizador aplicam a derrota, e só a quem está fora da mesa.
    expect((await req(app, 'POST', `${base}/loss`, a, { userId: b.id })).statusCode).toBe(403);
    expect((await req(app, 'POST', `${base}/loss`, judge, { userId: 'ninguem' })).json()).toMatchObject({ errorCode: 'playerNotInMatch' });
    expect((await req(app, 'POST', `${base}/loss`, judge, { userId: a.id })).json()).toMatchObject({ errorCode: 'playerBackOnline' });
    expect(room.status).toBe('playing');
    // O Judge decide pela derrota de B: o jogo termina, o resultado entra na partida e o chamado fecha.
    expect((await req(app, 'POST', `${base}/loss`, judge, { userId: b.id, note: '  não voltou   em 5 minutos ' })).statusCode).toBe(204);
    expect(room.status).toBe('finished');
    expect(room.isPaused).toBe(false);
    expect(room.state!.winner).toBe(sa);
    expect(here.snapshot.room).toMatchObject({ status: 'finished', pause: null });
    const after = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(after.rounds[0].matches.find((x: { id: number }) => x.id === m.id)).toMatchObject({ result: 'p1', wins: [1, 0] });
    expect(after.openCalls).toEqual([]);
    const inc = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(inc.calls[0]).toMatchObject({ reason: 'disconnect', outcome: 'disconnect_loss', resolvedByName: 'Robin', note: 'não voltou em 5 minutos' });
    expect(inc.interventions[0]).toMatchObject({ kind: 'loss', role: 'judge', byName: 'Robin', payload: { userId: b.id, name: m.p2.name }, note: 'não voltou em 5 minutos' });
    // Com o jogo encerrado não há mais o que decidir.
    expect((await req(app, 'POST', `${base}/loss`, judge, { userId: b.id })).statusCode).toBe(409);
    await app.close();
  });

  it('derrota por decisão do Judge: com o motivo, a qualquer jogador (conectado ou não); fica nas ocorrências e fecha o chamado', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const a = who(m.p1.userId);
    const b = who(m.p2.userId);
    const seatA = (await play(app, t.id, a, m)).json();
    await play(app, t.id, b, m);
    const room = lobby.get(seatA.roomId)!;
    while (room.state!.phase !== 'main') {
      const p = actingPlayer(room.state!)!;
      expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
    }
    // A está na mesa: a derrota por decisão do Judge vale mesmo assim (a por desconexão, não).
    const sa = room.data.seats.findIndex((s) => s.userId === a.id) as PlayerId;
    const here = spectator(false);
    here.conn.seat = sa;
    room.attach(here.conn);
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    expect((await req(app, 'POST', `${base}/call`, b, { reason: 'conduct', details: 'ofendeu no chat' })).statusCode).toBe(200);
    // Só Judge e organizador; o motivo é obrigatório; o jogador precisa estar na partida.
    expect((await req(app, 'POST', `${base}/game-loss`, b, { userId: a.id, note: 'conduta' })).statusCode).toBe(403);
    expect((await req(app, 'POST', `${base}/game-loss`, judge, { userId: a.id })).json()).toMatchObject({ errorCode: 'gameLossReasonRequired' });
    expect((await req(app, 'POST', `${base}/game-loss`, judge, { userId: a.id, note: ' x ' })).json()).toMatchObject({ errorCode: 'gameLossReasonRequired' });
    expect((await req(app, 'POST', `${base}/game-loss`, judge, { userId: 'ninguem', note: 'conduta' })).json()).toMatchObject({ errorCode: 'playerNotInMatch' });
    expect(room.status).toBe('playing');
    expect((await req(app, 'POST', `${base}/game-loss`, judge, { userId: a.id, note: '  ofensas   no chat ' })).statusCode).toBe(204);
    // O jogo acabou com a vitória de B, o resultado entrou na partida e o histórico diz quem aplicou.
    expect(room.state!.phase).toBe('gameover');
    expect(room.state!.winner).toBe(1 - sa);
    expect(room.state!.winReason).toBe(`Robin (Judge) aplicou a derrota a ${m.p1.name}.`);
    expect(room.isPaused).toBe(false);
    const after = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(after.rounds[0].matches.find((x: { id: number }) => x.id === m.id)).toMatchObject({ result: 'p2', wins: [0, 1] });
    expect(after.openCalls).toEqual([]);
    // O organizador tem o rastro: o chamado fechado com o desfecho e a intervenção com quem, o jogo e o motivo.
    const inc = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(inc.calls[0]).toMatchObject({ reason: 'conduct', outcome: 'game_loss', resolvedByName: 'Robin', note: 'ofensas no chat' });
    expect(inc.interventions[0]).toMatchObject({
      kind: 'game_loss',
      role: 'judge',
      byName: 'Robin',
      game: 1,
      payload: { userId: a.id, name: m.p1.name, opponent: m.p2.name },
      note: 'ofensas no chat',
    });
    // Com o jogo encerrado não há mais o que decidir.
    expect((await req(app, 'POST', `${base}/game-loss`, judge, { userId: a.id, note: 'de novo' })).statusCode).toBe(409);
    await app.close();
  });

  it('derrota na partida inteira (match loss): numa melhor de 3, o jogo termina e a série fecha a favor do oponente', async () => {
    const { db, app } = setup();
    const { org, t, who, lobby } = await arena(app, db, { swissBestOf: 3 });
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    const view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    expect(m.bestOf).toBe(3);
    const a = who(m.p1.userId);
    const b = who(m.p2.userId);
    const base = `/api/tournaments/${t.id}/matches/${m.id}`;
    const seat = async () => {
      const ra = (await play(app, t.id, a, m)).json();
      await play(app, t.id, b, m);
      const room = lobby.get(ra.roomId)!;
      while (room.state!.phase !== 'main') {
        const p = actingPlayer(room.state!)!;
        expect(room.act(p, room.state!.actionCount, legalActions(room.state!, p)[0]).ok).toBe(true);
      }
      return room;
    };
    // Jogo 1: B leva um game loss; a série segue em 1 x 0 para A.
    const g1 = await seat();
    expect((await req(app, 'POST', `${base}/game-loss`, judge, { userId: b.id, note: 'demora excessiva' })).statusCode).toBe(204);
    let match = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().rounds[0].matches.find((x: { id: number }) => x.id === m.id);
    expect(match).toMatchObject({ wins: [1, 0], result: null });
    expect(g1.info(0).tournament!.matchLoss).toBeUndefined();
    // Jogo 2: A leva o match loss (o motivo é obrigatório também); B fica com os 2 jogos e a série acaba.
    const g2 = await seat();
    expect((await req(app, 'POST', `${base}/match-loss`, judge, { userId: a.id })).json()).toMatchObject({ errorCode: 'gameLossReasonRequired' });
    expect((await req(app, 'POST', `${base}/match-loss`, a, { userId: a.id, note: 'conduta' })).statusCode).toBe(403);
    expect((await req(app, 'POST', `${base}/match-loss`, judge, { userId: a.id, note: 'conduta antidesportiva' })).statusCode).toBe(204);
    const sa = g2.data.seats.findIndex((x) => x.userId === a.id) as PlayerId;
    expect(g2.state!.winner).toBe(1 - sa);
    expect(g2.state!.winReason).toBe(`Robin (Judge) aplicou a derrota na partida a ${m.p1.name}.`);
    // A tela de fim mostra a série decidida: B com os 2 jogos.
    const info = g2.info(sa).tournament!;
    expect(info.matchLoss).toBe(sa);
    match = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().rounds[0].matches.find((x: { id: number }) => x.id === m.id);
    expect(match).toMatchObject({ wins: [1, 2], result: 'p2', winner: b.id });
    // Não há próximo jogo: a sala da série não abre mais.
    expect((await play(app, t.id, a, m)).statusCode).toBeGreaterThanOrEqual(400);
    // O rastro para o organizador: as duas decisões, cada uma com o jogo e o motivo.
    const inc = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(inc.interventions.map((i: { kind: string; game: number; note: string }) => [i.kind, i.game, i.note])).toEqual([
      ['match_loss', 2, 'conduta antidesportiva'],
      ['game_loss', 1, 'demora excessiva'],
    ]);
    expect(inc.interventions[0]).toMatchObject({ byName: 'Robin', role: 'judge', payload: { userId: a.id, name: m.p1.name, opponent: m.p2.name, wins: [1, 2] } });
    await app.close();
  });

  it('warnings: Judge e organizador dão (com motivo); ao atingir o limite, a próxima rodada trava até o organizador manter ou eliminar', async () => {
    const { db, app } = setup();
    const { org, ps, t, who } = await arena(app, db, { maxWarnings: 2 });
    expect(t.maxWarnings).toBe(2);
    expect((await req(app, 'POST', '/api/tournaments', org, { name: 'X', format: 'egb', structure: 'swiss', maxWarnings: 99 })).statusCode).toBe(400);
    const judge = login(db);
    await req(app, 'PUT', '/api/players/me', judge, { name: 'Robin' });
    await req(app, 'PUT', `/api/tournaments/${t.id}/judges`, org, { player: 'Robin' });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    const m = view.rounds[0].matches[0];
    const luffy = ps[0];
    const warn = (by: ReturnType<typeof login>, userId: string, reason: unknown, matchId?: number) =>
      req(app, 'POST', `/api/tournaments/${t.id}/players/${userId}/warnings`, by, { reason, matchId });
    expect((await warn(ps[1], luffy.id, 'bla bla')).statusCode).toBe(403);
    expect((await warn(judge, luffy.id, '')).statusCode).toBe(400);
    expect((await warn(judge, judge.id, 'auto')).statusCode).toBe(400);
    expect((await warn(judge, 'nobody', 'x y z')).statusCode).toBe(404);
    view = (await warn(judge, luffy.id, 'Demora excessiva', m.id)).json();
    let p = view.players.find((x: any) => x.userId === luffy.id);
    expect(p.warnings).toMatchObject({ count: 1, max: 2, limitReached: false, pending: false });
    expect(p.warnings.list).toMatchObject([{ reason: 'Demora excessiva', byName: 'Robin', round: 1, revoked: false }]);
    // Os motivos são do Judge, do organizador e do próprio jogador; para os outros, só a contagem.
    const others = (await req(app, 'GET', `/api/tournaments/${t.id}`, ps[1])).json().players.find((x: any) => x.userId === luffy.id);
    expect(others.warnings).toMatchObject({ count: 1, list: null, pending: false });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, luffy)).json().me.warnings.list).toHaveLength(1);
    // Segundo warning: limite atingido, decisão pendente (para quem gerencia), a próxima rodada trava.
    view = (await warn(org, luffy.id, 'Linguagem imprópria')).json();
    p = view.players.find((x: any) => x.userId === luffy.id);
    expect(p.warnings).toMatchObject({ count: 2, limitReached: true, pending: true });
    expect(view.warningsPending).toEqual([{ userId: luffy.id, name: 'Luffy' }]);
    for (const x of view.rounds[0].matches.filter((x: any) => !x.result)) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${x.id}/result`, org, { result: 'p1' });
    const next = await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true });
    expect(next.statusCode).toBe(409);
    expect(next.json()).toMatchObject({ errorCode: 'warningsPending', errorParams: { names: 'Luffy' } });
    // O Judge não decide (nem anula); o organizador anula um warning e o limite deixa de valer.
    const w = p.warnings.list[1].id;
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/players/${luffy.id}/warnings/keep`, judge)).statusCode).toBe(403);
    expect((await req(app, 'DELETE', `/api/tournaments/${t.id}/warnings/${w}`, judge)).statusCode).toBe(403);
    view = (await req(app, 'DELETE', `/api/tournaments/${t.id}/warnings/${w}`, org)).json();
    p = view.players.find((x: any) => x.userId === luffy.id);
    expect(p.warnings).toMatchObject({ count: 1, pending: false });
    expect(p.warnings.list[1].revoked).toBe(true);
    // Atinge de novo: o organizador decide manter; um warning novo volta a pedir decisão; eliminar também resolve.
    view = (await warn(judge, luffy.id, 'Reincidência')).json();
    expect(view.warningsPending).toHaveLength(1);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/players/${luffy.id}/warnings/keep`, org)).json();
    expect(view.warningsPending).toEqual([]);
    view = (await warn(judge, luffy.id, 'De novo')).json();
    expect(view.warningsPending).toHaveLength(1);
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).statusCode).toBe(409);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/players/${luffy.id}/drop`, org)).json();
    expect(view.warningsPending).toEqual([]);
    expect(view.players.find((x: any) => x.userId === luffy.id).dropped).toBe(true);
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org, { begin: true })).json();
    expect(view.round).toBe(2);
    const incidents = (await req(app, 'GET', `/api/tournaments/${t.id}/incidents`, org)).json();
    expect(incidents.warnings.map((x: any) => x.reason)).toEqual(['De novo', 'Reincidência', 'Linguagem imprópria', 'Demora excessiva']);
    expect(incidents.warnings[0]).toMatchObject({ name: 'Luffy', byName: 'Robin' });
    void who;
  });

  it('início automático (opção): na hora marcada o torneio começa e a rodada 1 já sai iniciada', async () => {
    let now = Date.parse('2026-10-10T19:50:00Z');
    const { db, app } = setup(() => now);
    const startsAt = '2026-10-10T20:00:00.000Z';
    const { t, who } = await arena(app, db, { startsAt, checkIn: true, autoStart: true });
    expect(t.autoStart).toBe(true);
    now = Date.parse('2026-10-10T20:00:00Z');
    expect(tick(app)!.started).toEqual([t.id]);
    const view = (await req(app, 'GET', `/api/tournaments/${t.id}`)).json();
    expect(view).toMatchObject({ status: 'running', roundStartedAt: startsAt, deadline: '2026-10-10T20:05:00.000Z' });
    const m = view.rounds[0].matches[0];
    expect((await play(app, t.id, who(m.p1.userId), m)).statusCode).toBe(200);
  });

  it('início automático: a rodada seguinte sai gerada e iniciada sozinha quando a rodada termina, mesmo com relatos, chamados de Judge e warnings pendentes (o organizador é avisado), e o torneio encerra sozinho no fim', async () => {
    let now = Date.parse('2026-10-10T20:00:00Z');
    const { db, app } = setup(() => now);
    const startsAt = '2026-10-10T20:00:00.000Z';
    const { org, t, who, lobby } = await arena(app, db, { startsAt, checkIn: true, autoStart: true, maxWarnings: 1 });
    expect(tick(app)!.started).toEqual([t.id]);
    const get = async () => (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    const result = (m: { id: number }, value: unknown) => req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: value });
    let view = await get();
    expect(view.autoPending).toBeNull();
    const [m1, m2] = view.rounds[0].matches;
    // Mesa 1 joga no site: quem está no segundo assento desiste (fica um jogo gravado, para o relato).
    const seatA = (await play(app, t.id, who(m1.p1.userId), m1)).json();
    const seatB = (await play(app, t.id, who(m1.p2.userId), m1)).json();
    const room = lobby.get(seatA.roomId)!;
    await app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t: seatB.token, seq: 0, action: { type: 'concede', player: room.seatOf(seatB.token)! } } });
    // Rodada incompleta: o relógio não mexe.
    expect(tick(app)!.advanced).toEqual([]);
    // Quem perdeu relata um problema no jogo e um chamado de Judge fica aberto: com o organizador fora, nada disso
    // segura o torneio. A rodada 2 sai gerada e iniciada, e as pendências vão no aviso.
    const { stats_match_id: statsId } = db.prepare('SELECT stats_match_id FROM tournament_games WHERE tournament_id = ?').get(t.id) as { stats_match_id: number };
    expect((await req(app, 'POST', `/api/matches/${statsId}/report`, who(m1.p2.userId), { text: 'A carta não fez o efeito' })).statusCode).toBe(201);
    await result(m2, 'p1');
    // (O resultado lançado pelo organizador fecha o chamado da mesa: este fica aberto de propósito.)
    createCall(db, t.id, { matchId: m2.id, roomId: null, game: 1, openedBy: m2.p1.userId, at: new Date(now).toISOString(), reason: 'rules' });
    view = await get();
    expect(view).toMatchObject({ round: 1, roundComplete: true, autoPending: { reports: 1, calls: 1, warnings: [] } });
    now += 60_000;
    let r = tick(app)!;
    expect(r.advanced).toEqual([{ tournamentId: t.id, round: 2, step: 'swiss', finished: false, pending: { reports: 1, calls: 1, warnings: [] } }]);
    expect(tick(app)!.advanced).toEqual([]);
    view = await get();
    const at = new Date(now).toISOString();
    expect(view).toMatchObject({ status: 'running', round: 2, roundAt: at, roundStartedAt: at, deadline: new Date(now + TOLERANCE_MS_T).toISOString(), roundComplete: false });
    expect(view.rounds[1].matches).toHaveLength(2);
    // Resolvidos, as pendências somem do painel.
    resolveCalls(db, t.id, m2.id, org.id, new Date(now).toISOString(), null, { outcome: 'rules', fix: null });
    const reportId = (await req(app, 'GET', `/api/reports?tournament=${t.id}`, org)).json().reports[0].id;
    expect((await req(app, 'PUT', `/api/reports/${reportId}`, org, { resolved: true })).statusCode).toBe(200);
    expect((await get()).autoPending).toBeNull();
    // Rodada 2 (a última): warnings à espera da decisão também não seguram; o torneio encerra sozinho.
    const [n1, n2] = view.rounds[1].matches;
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/players/${n1.p1.userId}/warnings`, org, { reason: 'Demora excessiva' })).statusCode).toBe(200);
    await result(n1, 'p2');
    view = (await result(n2, 'p1')).json();
    expect(view.autoPending).toEqual({ reports: 0, calls: 0, warnings: [n1.p1.name] });
    r = tick(app)!;
    expect(r.advanced).toEqual([{ tournamentId: t.id, round: 2, step: 'finish', finished: true, pending: { reports: 0, calls: 0, warnings: [n1.p1.name] } }]);
    view = await get();
    expect(view).toMatchObject({ status: 'finished', round: 2 });
    expect(view.standings[0].rank).toBe(1);
    // Encerrado, o relógio o deixa em paz.
    expect(tick(app)!.advanced).toEqual([]);
  });

  it('sem início automático, a rodada completa espera o organizador (o relógio não gera a próxima)', async () => {
    let now = Date.parse('2026-10-10T20:00:00Z');
    const { db, app } = setup(() => now);
    const { org, t } = await arena(app, db, { startsAt: '2026-10-10T20:00:00.000Z', checkIn: true, autoStart: false });
    let view = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
    for (const m of view.rounds[0].matches) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p1' });
    now += 60_000;
    expect(tick(app)!.advanced).toEqual([]);
    view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view).toMatchObject({ round: 1, roundComplete: true, autoPending: null, canToggleAuto: true });
  });

  it('o organizador liga e desliga o início automático com o torneio em andamento; só ele, e só com hora marcada e check-in', async () => {
    let now = Date.parse('2026-10-10T20:00:00Z');
    const { db, app } = setup(() => now);
    const { org, t, who } = await arena(app, db, { startsAt: '2026-10-10T20:00:00.000Z', checkIn: true, autoStart: true });
    expect(tick(app)!.started).toEqual([t.id]);
    const auto = (on: unknown, by = org) => req(app, 'PUT', `/api/tournaments/${t.id}/auto`, by, { on });
    let view = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json();
    expect(view).toMatchObject({ autoStart: true, canToggleAuto: true });
    // Um jogador não mexe; o corpo precisa dizer ligado ou desligado.
    expect((await auto(false, who(view.rounds[0].matches[0].p1.userId))).statusCode).toBe(403);
    expect((await auto('sim')).statusCode).toBe(400);
    // Desligado: a rodada completa espera o organizador.
    view = (await auto(false)).json();
    expect(view.autoStart).toBe(false);
    for (const m of view.rounds[0].matches) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p1' });
    now += 60_000;
    expect(tick(app)!.advanced).toEqual([]);
    // O organizador gera a rodada 2 sem iniciá-la e liga de novo: a rodada à espera do start já começa.
    view = (await req(app, 'POST', `/api/tournaments/${t.id}/next`, org)).json();
    expect(view).toMatchObject({ round: 2, roundStartedAt: null });
    now += 60_000;
    view = (await auto(true)).json();
    expect(view).toMatchObject({ autoStart: true, round: 2, roundStartedAt: new Date(now).toISOString() });
    // Ligado, a rodada completa segue sozinha.
    for (const m of view.rounds[1].matches) await req(app, 'PUT', `/api/tournaments/${t.id}/matches/${m.id}/result`, org, { result: 'p1' });
    expect(tick(app)!.advanced).toMatchObject([{ tournamentId: t.id }]);
    // Sem check-in, não há relógio para gerar as rodadas.
    const plain = (await req(app, 'POST', '/api/tournaments', org, { name: 'Sem hora', format: 'egb', structure: 'swiss' })).json();
    expect(plain.canToggleAuto).toBe(false);
    expect((await req(app, 'PUT', `/api/tournaments/${plain.id}/auto`, org, { on: true })).statusCode).toBe(409);
  });
});

describe('torneios: premiação', () => {
  // PNG de 1×1 (só os bytes do cabeçalho importam para o tipo).
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

  it('o organizador apresenta os prêmios com link do produto e foto; todos veem', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const player = login(db);
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss' })).json();
    expect(t.prizes).toEqual([]);
    const url = `/api/tournaments/${t.id}/prizes`;
    expect((await req(app, 'POST', url, player, { title: 'Box' })).statusCode).toBe(403);
    expect((await req(app, 'POST', url, org, { title: '  ' })).json()).toMatchObject({ errorCode: 'prizeTitleRequired' });
    expect((await req(app, 'POST', url, org, { title: 'Box', url: 'javascript:alert(1)' })).json()).toMatchObject({ errorCode: 'prizeUrlInvalid' });
    expect((await req(app, 'POST', url, org, { title: 'Box', image: 'PHN2Zz48L3N2Zz4=' })).json()).toMatchObject({ errorCode: 'prizeImageType' });

    const first = await req(app, 'POST', url, org, { place: '1º lugar', title: 'Booster box OP-10', url: 'https://loja.example/op10', image: `data:image/png;base64,${PNG.toString('base64')}` });
    expect(first.statusCode).toBe(201);
    const [prize] = first.json().prizes;
    expect(prize).toMatchObject({ place: '1º lugar', title: 'Booster box OP-10', url: 'https://loja.example/op10' });
    expect(prize.imageUrl).toMatch(new RegExp(`^/api/tournaments/${t.id}/prizes/${prize.id}/image\\?v=1$`));
    const img = await req(app, 'GET', prize.imageUrl);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.rawPayload.equals(PNG)).toBe(true);

    // Sem colocação, sem link e sem foto também vale; quem não gerencia vê a premiação.
    await req(app, 'POST', url, org, { title: 'Sorteio de sleeves' });
    expect((await req(app, 'GET', `/api/tournaments/${t.id}`, player)).json().prizes.map((p: { title: string }) => p.title)).toEqual([
      'Booster box OP-10',
      'Sorteio de sleeves',
    ]);

    // Editar sem `image` mantém a foto; null apaga.
    const kept = (await req(app, 'PUT', `${url}/${prize.id}`, org, { place: 'Campeão', title: 'Booster box OP-11' })).json().prizes[0];
    expect(kept).toMatchObject({ place: 'Campeão', title: 'Booster box OP-11', url: null, imageUrl: prize.imageUrl });
    expect((await req(app, 'PUT', `${url}/${prize.id}`, org, { title: 'Booster box OP-11', image: null })).json().prizes[0].imageUrl).toBeNull();
    expect((await req(app, 'GET', prize.imageUrl)).statusCode).toBe(404);
    expect((await req(app, 'PUT', `${url}/999`, org, { title: 'X' })).statusCode).toBe(404);

    expect((await req(app, 'DELETE', `${url}/${prize.id}`, player)).statusCode).toBe(403);
    expect((await req(app, 'DELETE', `${url}/${prize.id}`, org)).json().prizes).toHaveLength(1);
    expect((await req(app, 'DELETE', `${url}/${prize.id}`, org)).statusCode).toBe(404);

    // Prêmio de outro torneio não se mexe por este.
    const other = (await req(app, 'POST', '/api/tournaments', org, { name: 'Outra', format: 'egb', structure: 'swiss' })).json();
    const mine = (await req(app, 'GET', `/api/tournaments/${t.id}`, org)).json().prizes[0];
    expect((await req(app, 'DELETE', `/api/tournaments/${other.id}/prizes/${mine.id}`, org)).statusCode).toBe(404);
  });

  it('até 10 itens', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const t = (await req(app, 'POST', '/api/tournaments', org, { name: 'Copa', format: 'egb', structure: 'swiss' })).json();
    for (let i = 0; i < 10; i++) expect((await req(app, 'POST', `/api/tournaments/${t.id}/prizes`, org, { title: `Prêmio ${i}` })).statusCode).toBe(201);
    expect((await req(app, 'POST', `/api/tournaments/${t.id}/prizes`, org, { title: 'Mais um' })).json()).toMatchObject({ errorCode: 'prizeLimit' });
  });
});

describe('torneios: dois torneios ao mesmo tempo', () => {
  /** Dois torneios em andamento com a mesma conta (`both`) inscrita nos dois, cada um com um oponente próprio. */
  async function twoTournaments(app: App, db: DB) {
    const org = login(db, 'organizer');
    const [both, b, c] = [login(db), login(db), login(db)];
    const open = async (name: string, rival: ReturnType<typeof login>) => {
      const t = (await req(app, 'POST', '/api/tournaments', org, { name, format: 'egb', structure: 'swiss' })).json();
      await req(app, 'POST', `/api/tournaments/${t.id}/register`, both, { deckId: DECKS[0] });
      await req(app, 'POST', `/api/tournaments/${t.id}/register`, rival, { deckId: DECKS[1] });
      const started = (await req(app, 'POST', `/api/tournaments/${t.id}/start`, org, { begin: true })).json();
      const m = started.rounds[0].matches[0] as { id: number };
      return { id: t.id as string, play: (p: ReturnType<typeof login>) => req(app, 'POST', `/api/tournaments/${t.id}/matches/${m.id}/play`, p) };
    };
    const x = await open('Copa X', b);
    const y = await open('Copa Y', c);
    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    return { both, b, c, x, y, lobby };
  }

  it('a partida em andamento de um torneio não impede a de outro torneio', async () => {
    const { db, app } = setup();
    const { both, b, c, x, y, lobby } = await twoTournaments(app, db);
    const inX = (await x.play(both)).json();
    await x.play(b);
    expect(lobby.get(inX.roomId)!.status).toBe('playing');

    const mine = await y.play(both);
    expect(mine.statusCode).toBe(200);
    const inY = mine.json();
    expect((await y.play(c)).statusCode).toBe(200);
    expect(lobby.get(inY.roomId)!.status).toBe('playing');
    // As duas mesas seguem abertas, cada uma com o seu assento.
    expect(lobby.get(inX.roomId)!.status).toBe('playing');
    const active = (await req(app, 'GET', '/api/online/active', both)).json();
    expect(active).toEqual([
      { roomId: inX.roomId, token: inX.token, status: 'playing', queue: 'tournament', code: null, tournamentId: x.id },
      { roomId: inY.roomId, token: inY.token, status: 'playing', queue: 'tournament', code: null, tournamentId: y.id },
    ]);
  });

  it('quem chega depois entra na sala em espera de um torneio mesmo jogando outro', async () => {
    const { db, app } = setup();
    const { both, b, c, x, y, lobby } = await twoTournaments(app, db);
    await x.play(both);
    await x.play(b);
    const waiting = (await y.play(c)).json();
    const joined = await y.play(both);
    expect(joined.statusCode).toBe(200);
    expect(joined.json().roomId).toBe(waiting.roomId);
    expect(lobby.get(waiting.roomId)!.status).toBe('playing');
  });

  it('abrir a sala de um torneio não fecha a sala em espera de outro', async () => {
    const { db, app } = setup();
    const { both, b, x, y, lobby } = await twoTournaments(app, db);
    const inX = (await x.play(both)).json();
    expect(lobby.get(inX.roomId)!.status).toBe('waiting');
    const inY = (await y.play(both)).json();
    expect(inY.roomId).not.toBe(inX.roomId);
    expect(lobby.get(inX.roomId)?.status).toBe('waiting');
    // O oponente do primeiro torneio ainda encontra a mesma sala.
    expect((await x.play(b)).json().roomId).toBe(inX.roomId);
    expect(lobby.get(inX.roomId)!.status).toBe('playing');
  });

  it('fora dos torneios continua uma partida por vez, nos dois sentidos', async () => {
    const { db, app } = setup();
    const { both, b, c, x, y } = await twoTournaments(app, db);
    await x.play(both);
    await x.play(b);
    // Jogando um torneio: nem sala privada, nem treino contra o bot do servidor.
    const room = await req(app, 'POST', '/api/online/rooms', both, { deckId: DECKS[0], format: 'egb' });
    expect(room.statusCode).toBe(409);
    expect(room.json().errorCode).toBe('alreadyPlaying');

    // Numa sala privada em andamento: a partida de torneio espera a outra acabar.
    const code = (await req(app, 'POST', '/api/online/rooms', c, { deckId: DECKS[1], format: 'egb' })).json().code;
    const friend = login(db);
    expect((await req(app, 'POST', '/api/online/rooms/join', friend, { code, deckId: DECKS[2] })).statusCode).toBe(200);
    const blocked = await y.play(c);
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().errorCode).toBe('alreadyPlaying');
  });
});

describe('torneios: disputa de 3º lugar e escolha do cabeça de chave', () => {
  it('top cut com disputa de 3º lugar, e o cabeça de chave mais alto escolhe se joga primeiro ou segundo', async () => {
    const { db, app } = setup();
    const org = login(db, 'organizer');
    const ps = Array.from({ length: 6 }, () => login(db));
    const body = { name: 'Copa Café', format: 'egb', structure: 'swiss', rounds: 2, topCut: 4, bo3From: 4, thirdPlace: true, seedChoice: true };
    // As duas opções são da eliminatória; a disputa de 3º lugar pede semifinais.
    const created = async (extra: object) => (await req(app, 'POST', '/api/tournaments', org, { ...body, ...extra })).json();
    expect(await created({ topCut: null })).toMatchObject({ thirdPlace: false, seedChoice: false });
    expect(await created({ topCut: 2 })).toMatchObject({ thirdPlace: false, seedChoice: true });
    expect(await created({ structure: 'single', topCut: null })).toMatchObject({ thirdPlace: true, seedChoice: true });
    const t = await created({});
    expect(t).toMatchObject({ thirdPlace: true, seedChoice: true, elimSeeds: null });
    const url = `/api/tournaments/${t.id}`;
    for (const [i, p] of ps.entries()) await req(app, 'POST', `${url}/register`, p, { deckId: DECKS[i % DECKS.length] });
    const result = (m: { id: number }, payload: object) => req(app, 'PUT', `${url}/matches/${m.id}/result`, org, payload);
    const next = async () => (await req(app, 'POST', `${url}/next`, org, { begin: true })).json();
    let view = (await req(app, 'POST', `${url}/start`, org, { begin: true })).json();
    for (let r = 0; r < 2; r++) {
      for (const m of view.rounds[r].matches.filter((x: any) => x.p2)) await result(m, { result: 'p1' });
      view = await next();
    }
    // Semifinais: 1º x 4º e 2º x 3º do suíço; esses são os números dos cabeças de chave.
    const top: string[] = view.standings.slice(0, 4).map((s: any) => s.userId);
    const [s1, s2] = view.rounds[2].matches;
    expect([s1, s2].map((m: any) => [m.p1.userId, m.p2.userId])).toEqual([[top[0], top[3]], [top[1], top[2]]]);
    expect(view.elimSeeds).toEqual({ [top[0]]: 1, [top[1]]: 2, [top[2]]: 3, [top[3]]: 4 });
    await sameAsFull(app, db, t.id, [null, ...ps]);

    const lobby = (app as unknown as { onlineLobby: Lobby }).onlineLobby;
    const who = (userId: string) => ps.find((p) => p.id === userId)!;
    const enter = async (m: any) => {
      const a = (await req(app, 'POST', `${url}/matches/${m.id}/play`, who(m.p1.userId))).json();
      const b = (await req(app, 'POST', `${url}/matches/${m.id}/play`, who(m.p2.userId))).json();
      const room = lobby.get(a.roomId)!;
      const act = (token: string, action: object) =>
        app.inject({ method: 'POST', url: `/api/online/rooms/${room.id}/action`, payload: { t: token, seq: room.state!.actionCount, action } });
      return { a, b, room, act, seats: [room.seatOf(a.token)!, room.seatOf(b.token)!] as [PlayerId, PlayerId] };
    };
    // Jogo 1 da semifinal 1: sem sorteio; o 1º do suíço escolhe, e escolhe jogar em segundo.
    let g = await enter(s1);
    expect(g.room.data.firstChooser).toBe(g.seats[0]);
    expect(g.room.state).toMatchObject({ noRoll: true, rollWinner: g.seats[0], pending: { kind: 'chooseFirst', player: g.seats[0] } });
    // Só ele responde.
    expect((await g.act(g.b.token, { type: 'answer', player: g.seats[1], yes: true })).statusCode).not.toBe(200);
    expect((await g.act(g.a.token, { type: 'answer', player: g.seats[0], yes: false })).statusCode).toBe(200);
    expect(g.room.state!.firstPlayer).toBe(g.seats[1]);
    await g.act(g.b.token, { type: 'concede', player: g.seats[1] });
    view = (await req(app, 'GET', url, org)).json();
    expect(view.rounds[2].matches[0]).toMatchObject({ wins: [1, 0], game: 2 });
    // O replay gravado refaz a partida com a mesma escolha, sem sorteio.
    const replay = matchReplay(db, view.rounds[2].matches[0].games[0].statsMatchId)!;
    expect(replay).toMatchObject({ chooseFirst: true, firstChooser: g.seats[0] });
    expect(replay.firstPlayer).toBeUndefined();
    // Jogo 2: começa quem perdeu o anterior, como em toda série; ninguém escolhe.
    g = await enter(s1);
    expect(g.room.data.firstChooser).toBeUndefined();
    expect(g.room.state!.noRoll).toBeUndefined();
    expect(g.room.state!.pending?.kind).not.toBe('chooseFirst');
    expect(g.room.state!.firstPlayer).toBe(g.seats[1]);
    await g.act(g.b.token, { type: 'concede', player: g.seats[1] });
    await result(s2, { wins: [2, 0] });

    // A rodada da final sai com a disputa de 3º lugar: os perdedores das semifinais, na mesma série da final.
    view = await next();
    const last = view.rounds[3];
    expect(last).toMatchObject({ label: 'Final', tables: 1, bestOf: 3 });
    expect(last.matches.map((m: any) => [m.table, m.p1.userId, m.p2.userId, Boolean(m.third), m.bestOf])).toEqual([
      [1, top[0], top[1], false, 3],
      [2, top[3], top[2], true, 3],
    ]);
    // Quem disputa o 3º lugar segue no torneio.
    expect(view.standings.slice(0, 4).map((s: any) => [s.userId, s.alive])).toEqual([[top[0], true], [top[1], true], [top[2], true], [top[3], true]]);
    await sameAsFull(app, db, t.id, [null, ...ps]);

    // Corrigir a semifinal 2 troca os dois de lugar: quem passa a ter vencido vai à final, o outro ao 3º lugar.
    view = (await result(s2, { wins: [0, 2] })).json();
    expect(view.rounds[3].matches.map((m: any) => [m.p1.userId, m.p2.userId, Boolean(m.third)])).toEqual([
      [top[0], top[2], false],
      [top[3], top[1], true],
    ]);
    const [final, third] = view.rounds[3].matches;

    // Na disputa de 3º lugar também escolhe o cabeça de chave mais alto (o 2º do suíço contra o 4º).
    g = await enter(third);
    expect(g.room.data.tournament).toMatchObject({ label: 'Disputa de 3º lugar', bestOf: 3 });
    expect(g.room.data.firstChooser).toBe(g.seats[1]);
    expect(g.room.state!.pending).toEqual({ kind: 'chooseFirst', player: g.seats[1] });
    await g.act(g.b.token, { type: 'answer', player: g.seats[1], yes: true });
    expect(g.room.state!.firstPlayer).toBe(g.seats[1]);
    await g.act(g.a.token, { type: 'concede', player: g.seats[0] });

    // A final acabou, mas a rodada só fecha com a disputa de 3º lugar.
    view = (await result(final, { wins: [2, 1] })).json();
    expect(view.roundComplete).toBe(false);
    expect((await req(app, 'POST', `${url}/next`, org, { begin: true })).json().errorCode).toBe('roundIncomplete');
    view = (await result(third, { wins: [0, 2] })).json();
    expect(view).toMatchObject({ roundComplete: true, next: 'finish' });
    view = await next();
    expect(view.status).toBe('finished');
    expect(view.standings.slice(0, 4).map((s: any) => s.userId)).toEqual([top[0], top[2], top[1], top[3]]);
    await sameAsFull(app, db, t.id, [null, ...ps]);
  });
});
