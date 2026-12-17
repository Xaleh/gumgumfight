// Busca de dois turnos (roadmap D19): o mundo sorteado sai do deck provável do Líder do oponente, nunca da mão real;
// o turno do oponente é simulado até o começo do turno seguinte do bot; a escolha é determinística.

import { describe, expect, it } from 'vitest';
import { DEFAULT_WEIGHTS } from '../src/bot/evaluate';
import { deckGuessFrom } from '../src/bot/handguess';
import { applyWorld, lookaheadValues, pickLine, playOpponentTurn, sampleWorld } from '../src/bot/lookahead';
import { chooseBotAction, resetPlanner } from '../src/bot/planner';
import { applyAction } from '../src/engine';
import type { GameState } from '../src/types';
import { HIDDEN_CARD, identityAliases, viewFor } from '../src/view';
import { cards, kid, luffy, started, toTurn } from './helpers';

const byId = new Map(cards.map((c) => [c.id, c]));
/** O deck provável do oponente (jogador 1, Luffy ST01) com as definições: a lista pronta dele. */
const guess = deckGuessFrom(luffy.leader, luffy.cards, byId, 'teste', true);

/** Turno `turn` (ímpar: do jogador 0), na visão do jogador 0 (as cartas do oponente fora da mesa ficam escondidas). */
function view(turn = 5, seed = 1): GameState {
  const s = toTurn(started(seed, [kid, luffy]), turn);
  return viewFor(s, 0, identityAliases(s));
}

/** Gerador determinístico (Park-Miller), para os testes não dependerem de Math.random. */
function rng(seed: number): () => number {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}

describe('busca de dois turnos: o mundo sorteado', () => {
  it('preenche a mão, a Vida e o deck escondidos do oponente com cartas do deck provável', () => {
    const v = view();
    const opp = v.players[1];
    const hidden = [...opp.hand, ...opp.life, ...opp.deck].filter((u) => v.cards[u].cardId === HIDDEN_CARD);
    expect(hidden.length).toBeGreaterThan(30);
    const world = sampleWorld(v, 0, guess, 1, rng(7));
    const listed = new Set(guess.cards.map((c) => c.id));
    for (const [uid, id] of world) {
      expect(hidden).toContain(uid);
      expect(listed.has(id)).toBe(true);
    }
    // A lista pronta tem 50 cartas: todas as escondidas recebem uma.
    expect(world.size).toBe(hidden.length);
  });

  it('não passa das cópias do deck provável, descontadas as que o bot já viu', () => {
    const v = view(7);
    const world = sampleWorld(v, 0, guess, 1, rng(3));
    const seen = new Map<string, number>();
    for (const c of Object.values(v.cards)) {
      if (c.owner === 1 && c.cardId !== HIDDEN_CARD && c.uid !== v.players[1].leader.uid) seen.set(c.cardId, (seen.get(c.cardId) ?? 0) + 1);
    }
    const used = new Map<string, number>();
    for (const id of world.values()) used.set(id, (used.get(id) ?? 0) + 1);
    for (const c of guess.cards) expect((used.get(c.id) ?? 0) + (seen.get(c.id) ?? 0)).toBeLessThanOrEqual(c.count);
  });

  it('não lê a mão real: o mundo é o mesmo quando a mão real do oponente muda', () => {
    const a = toTurn(started(1, [kid, luffy]), 5);
    const b = structuredClone(a);
    // Troca a mão real do oponente por cartas do fundo do deck dele.
    const hand = b.players[1].hand.length;
    b.players[1].deck.push(...b.players[1].hand);
    b.players[1].hand = b.players[1].deck.splice(0, hand);
    const wa = sampleWorld(viewFor(a, 0, identityAliases(a)), 0, guess, 1, rng(11));
    const wb = sampleWorld(viewFor(b, 0, identityAliases(b)), 0, guess, 1, rng(11));
    expect([...wb]).toEqual([...wa]);
  });

  it('com peso de guarda, a mão sorteada tem mais cartas de Counter', () => {
    const v = view();
    const counters = new Set(guess.cards.filter((c) => c.counter || c.event).map((c) => c.id));
    const share = (hold: number) => {
      let n = 0;
      let total = 0;
      const random = rng(5);
      for (let i = 0; i < 200; i++) {
        const w = sampleWorld(v, 0, guess, hold, random);
        for (const uid of v.players[1].hand) {
          const id = w.get(uid);
          if (!id) continue;
          total++;
          if (counters.has(id)) n++;
        }
      }
      return n / total;
    };
    expect(share(4)).toBeGreaterThan(share(1));
  });

  it('sem definições no deck provável, nada é sorteado', () => {
    const v = view();
    const bare = deckGuessFrom(luffy.leader, luffy.cards, byId, 'teste');
    expect(sampleWorld(v, 0, bare, 1, rng(1)).size).toBe(0);
  });

  it('aplicar o mundo troca só as cartas escondidas e traz as definições', () => {
    const v = view();
    const world = sampleWorld(v, 0, guess, 1, rng(9));
    const s = applyWorld(v, world, guess.defs!);
    for (const uid of v.players[1].hand) {
      expect(s.cards[uid].cardId).not.toBe(HIDDEN_CARD);
      expect(s.defs[s.cards[uid].cardId]).toBeDefined();
    }
    // As cartas do bot não mudam, e o estado original fica intacto.
    for (const uid of v.players[0].hand) expect(s.cards[uid]).toEqual(v.cards[uid]);
    expect(v.cards[v.players[1].hand[0]].cardId).toBe(HIDDEN_CARD);
  });
});

describe('busca de dois turnos: o turno do oponente', () => {
  it('joga o turno do oponente até o começo do turno seguinte do bot', () => {
    let s = view();
    expect(s.activePlayer).toBe(0);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    const world = sampleWorld(s, 0, guess, 1, rng(2));
    const after = playOpponentTurn(applyWorld(s, world, guess.defs!), 0);
    expect(after.phase === 'gameover' || (after.activePlayer === 0 && !after.pending)).toBe(true);
    expect(after.turn).toBeGreaterThan(s.turn);
  });

  it('o valor de uma linha é determinístico com o mesmo sorteio', () => {
    const s = applyAction(view(), { type: 'endTurn', player: 0 });
    const lines = [{ end: s, adjust: 0 }];
    const a = lookaheadValues(lines, 0, guess, DEFAULT_WEIGHTS, { lines: 1, worlds: 3 }, rng(4));
    const b = lookaheadValues(lines, 0, guess, DEFAULT_WEIGHTS, { lines: 1, worlds: 3 }, rng(4));
    expect(b).toEqual(a);
    expect(Number.isFinite(a[0])).toBe(true);
  });
});

describe('busca de dois turnos: a escolha da linha', () => {
  it('fica com a melhor linha do turno quando a outra só ganha no ruído', () => {
    // A segunda linha ganha na média (+200), mas perde em metade dos mundos: diferença menor que 2 erros-padrão.
    expect(pickLine([[0, 0, 0, 0, 0, 0], [3000, -2000, 2500, -2500, 1800, -1600]])).toBe(0);
  });

  it('troca quando a outra linha ganha com folga mundo a mundo', () => {
    expect(pickLine([[0, -500, 300, -1000, 200, 0], [1500, 1200, 2100, 600, 1900, 1400]])).toBe(1);
  });

  it('entre as que passam com folga, fica com a de maior média', () => {
    const best = [0, 0, 0, 0];
    expect(pickLine([best, [1000, 1100, 900, 1000], [3000, 3100, 2900, 3000], [2000, 2100, 1900, 2000]])).toBe(2);
  });

  it('linhas que decidem a partida valem o mesmo em todos os mundos', () => {
    expect(pickLine([[-500, -400, -600], [1e6, 1e6, 1e6]])).toBe(1);
  });
});

describe('busca de dois turnos no planejador', () => {
  /** A decisão do bot 0 no nível do Time, com a busca de dois turnos; devolve as notas da decisão. */
  function decide(s: GameState, lookahead: boolean): { notes: string[]; action: unknown } {
    resetPlanner();
    const notes: string[] = [];
    const action = chooseBotAction(viewFor(s, 0, identityAliases(s)), 0, 'team', {
      random: () => 0.5,
      timeBudgetMs: 60_000,
      maxSims: 300,
      handGuess: guess,
      ...(lookahead ? { lookahead: { lines: 4, worlds: 2 } } : {}),
      onDecision: (text: string) => notes.push(text),
    });
    return { notes, action };
  }

  it('olha o turno do oponente quando ligada, e só então', () => {
    const s = toTurn(started(2, [kid, luffy]), 5);
    const on = decide(s, true);
    expect(on.notes.some((t) => t.startsWith('dois turnos'))).toBe(true);
    const off = decide(s, false);
    expect(off.notes.some((t) => t.startsWith('dois turnos'))).toBe(false);
  });

  it('é determinística', () => {
    const s = toTurn(started(3, [kid, luffy]), 5);
    expect(decide(s, true).action).toEqual(decide(s, true).action);
  });
});
