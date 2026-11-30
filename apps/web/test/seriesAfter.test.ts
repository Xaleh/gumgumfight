import { describe, expect, it } from 'vitest';
import { seriesAfter } from '../src/components/Online';

const tour = (score: number[], bestOf = 3, matchLoss?: 0 | 1) => ({
  id: 't',
  name: 'Copa',
  round: 1,
  label: 'Rodada 1',
  matchId: 1,
  game: score[0] + score[1] + 1,
  bestOf,
  score,
  ...(matchLoss !== undefined ? { matchLoss } : {}),
});

describe('seriesAfter', () => {
  it('soma o jogo e diz se a série acabou', () => {
    expect(seriesAfter(tour([0, 0]), 0)).toEqual({ score: [1, 0], decided: false });
    expect(seriesAfter(tour([1, 0]), 0)).toEqual({ score: [2, 0], decided: true });
  });

  it('derrota na partida inteira pelo Judge: o oponente fica com os jogos que faltavam e a série acaba (sem próximo jogo)', () => {
    expect(seriesAfter(tour([1, 0], 3, 0), 1)).toEqual({ score: [1, 2], decided: true });
    expect(seriesAfter(tour([0, 0], 5, 1), 0)).toEqual({ score: [3, 0], decided: true });
  });
});
