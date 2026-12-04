// O catálogo do Desafio do dia medido pelo analisador do motor: todo desafio da fila tem solução, a busca termina, o
// nível declarado é o que a régua mede e não há meia dúzia de soluções diferentes. Fica num arquivo próprio porque a
// busca joga todas as linhas de cada desafio (cerca de um minuto no total) e assim roda ao lado dos outros testes.
//
// Se uma mudança no motor ou no texto de uma carta mexer num desafio, é aqui que aparece: rode
// `npm run daily:analyze -w @gumgum/server -- <id> --line` para ver a linha que o analisador acha agora.

import { analyzeChallenge, buildChallenge, type CardData, type DeckList, playMoves } from '@gumgum/engine';
import { afterEach, describe, expect, it } from 'vitest';
import { DAILY_CATALOG } from '../src/daily/catalog';
import { type DB, getCards, getDeck, openDb } from '../src/db';
import { seed } from '../src/seed';

let db: DB | null = null;
function start(c: (typeof DAILY_CATALOG)[number]) {
  if (!db) {
    db = openDb(':memory:');
    seed(db);
  }
  const decks = c.decks.map((id) => getDeck(db!, id)!) as unknown as [DeckList, DeckList];
  const cards = getCards(db, [...new Set(decks.flatMap((d) => [d.leader, ...d.cards.map((x) => x.id)]))]) as CardData[];
  return buildChallenge({ seed: c.seed, cards, players: [{ name: 'Você', deck: decks[0] }, { name: 'Oponente', deck: decks[1] }] }, c);
}

/** Soluções de fato diferentes que um desafio da fila pode ter (1 é o ideal; mais que isso, o desafio está frouxo). */
const MAX_PLANS = 4;

describe('catálogo do desafio do dia: medida do analisador', () => {
  // Cada desafio é uma busca síncrona de alguns segundos. Sem esta pausa, o arquivo inteiro roda sem devolver o
  // controle ao laço de eventos, o processo do teste não lê as respostas do vitest e, numa máquina lenta (mais de
  // 60 s no total), a execução termina com "Timeout calling onTaskUpdate" mesmo com todos os testes passando.
  afterEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

  it.each(DAILY_CATALOG.filter((c) => !c.retired).map((c) => [c.id, c] as const))(
    '%s: tem solução, o nível declarado é o medido e as soluções são poucas',
    (_id, c) => {
      const s = start(c);
      const a = analyzeChallenge(s, c, { maxStates: 60_000 });
      expect(a.complete).toBe(true);
      expect(a.solvable).toBe(true);
      expect(a.level).toBe(c.level ?? 1);
      expect(a.plans).toBeGreaterThanOrEqual(1);
      expect(a.plans).toBeLessThanOrEqual(MAX_PLANS);
      // A solução e a linha errada escritas no catálogo, jogadas direto no motor.
      expect(playMoves(s, c, c.solution).status).toBe('solved');
      expect(playMoves(s, c, c.wrong).status).toBe('failed');
    },
    60_000,
  );

  it('no letal, a Vida do oponente dos desafios novos vem com as cartas exatas e virada para cima', () => {
    for (const c of DAILY_CATALOG.filter((x) => x.goal === 'lethal' && x.revealLife)) {
      expect(Array.isArray(c.scenario.sides[1].life), c.id).toBe(true);
      const s = start(c);
      expect(s.players[1].lifeFaceUp, c.id).toEqual(s.players[1].life);
    }
    // Todo letal da fila com Vida do oponente em jogo, fora os três antigos, mostra essa Vida.
    const old = new Set(['reforco']);
    for (const c of DAILY_CATALOG.filter((x) => !x.retired && x.goal === 'lethal' && !old.has(x.id))) expect(c.revealLife, c.id).toBe(true);
  });
});
