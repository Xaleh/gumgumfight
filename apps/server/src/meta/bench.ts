// Medição no auto-jogo (docs/plano-rotina-do-meta.md, fase 3): o deck A contra o deck B, bot contra bot no mesmo
// nível e relógio, cada um com o seu perfil (ou sem). É a medida que acompanha um perfil novo: a mesma série com e
// sem o perfil, nas mesmas sementes, diz se ele ajudou. Cada semente é jogada duas vezes, uma com cada lado começando.

import {
  actingPlayer,
  actionFromView,
  applyAction,
  type BotLevel,
  type CardData,
  chooseBotAction,
  createGame,
  type DeckList,
  type DeckProfile,
  type GameState,
  identityAliases,
  type PlayerId,
  resetPlanner,
  viewFor,
} from '@gumgum/engine';

export interface BenchOptions {
  cards: CardData[];
  deckA: DeckList;
  deckB: DeckList;
  profileA?: DeckProfile | null;
  profileB?: DeckProfile | null;
  /** Partidas (par: cada semente com A começando e com B começando). */
  games: number;
  /** Tempo por decisão, em ms. */
  ms: number;
  /** Primeira semente; a série usa `seed`, `seed + 1`, ... */
  seed?: number;
  level?: BotLevel;
  onProgress?: (done: number, partial: BenchResult) => void;
}

export interface BenchResult {
  games: number;
  winsA: number;
  winsB: number;
  /** Partidas que não terminaram no limite de ações. */
  unfinished: number;
  /** Com A começando: partidas e vitórias de A. */
  firstA: number;
  firstAWins: number;
  /** Mulligans de A: trocou a mão / decidiu. */
  mulligansA: number;
  mulliganChoicesA: number;
  turns: number;
}

const MAX_ACTIONS = 4000;

export function runBench(opts: BenchOptions): BenchResult {
  const { cards, deckA, deckB, profileA = null, profileB = null, games, ms, seed = 1, level = 'team', onProgress } = opts;
  const res: BenchResult = { games: 0, winsA: 0, winsB: 0, unfinished: 0, firstA: 0, firstAWins: 0, mulligansA: 0, mulliganChoicesA: 0, turns: 0 };
  for (let g = 0; g < games; g++) {
    const s0 = seed + (g >> 1);
    const first = (g % 2) as PlayerId; // A é sempre o assento 0
    let s: GameState = createGame({
      seed: s0,
      firstPlayer: first,
      cards,
      players: [
        { name: 'A', deck: deckA, isBot: true },
        { name: 'B', deck: deckB, isBot: true },
      ],
    });
    const aliases = identityAliases(s);
    resetPlanner();
    // O sorteio do bot também sai da semente: a mesma série dá o mesmo resultado (a menos do relógio).
    let r = s0 * 7919 + g;
    const random = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (let i = 0; i < MAX_ACTIONS && s.phase !== 'gameover'; i++) {
      const p = actingPlayer(s)!;
      const profile = p === 0 ? profileA : profileB;
      const a = chooseBotAction(viewFor(s, p, aliases), p, level, { timeBudgetMs: ms, random, ...(profile ? { profile } : {}) });
      if (p === 0 && a.type === 'mulligan') {
        res.mulliganChoicesA++;
        if (a.redraw) res.mulligansA++;
      }
      const action = actionFromView(s, aliases, a);
      if (typeof action === 'string') throw new Error(`ação inválida do bot (semente ${s0}): ${action}`);
      s = applyAction(s, action);
    }
    res.games++;
    if (s.phase !== 'gameover' || s.winner === null) res.unfinished++;
    else if (s.winner === 0) res.winsA++;
    else res.winsB++;
    if (first === 0) {
      res.firstA++;
      if (s.winner === 0) res.firstAWins++;
    }
    res.turns += s.turn;
    onProgress?.(g + 1, res);
  }
  return res;
}

/** Uma linha com o resultado, para o PR e para o roadmap. */
export function benchLine(r: BenchResult): string {
  const second = r.games - r.firstA;
  return (
    `A ${r.winsA} x ${r.winsB} B em ${r.games} partidas${r.unfinished ? ` (${r.unfinished} sem fim)` : ''} | ` +
    `A começando ${r.firstAWins}/${r.firstA}, em segundo ${r.winsA - r.firstAWins}/${second} | ` +
    `mulligan de A ${r.mulligansA}/${r.mulliganChoicesA} | turnos médios ${r.games ? (r.turns / r.games).toFixed(1) : '0'}`
  );
}
