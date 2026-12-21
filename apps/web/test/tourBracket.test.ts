import { describe, expect, it } from 'vitest';
import { type TreeSourceMatch, bracketOrder, shuffleSlots, slotSeeds, swapSlots, treeFromRounds, treeFromSlots } from '../src/tourBracket';

describe('chave montada pelo organizador (editor)', () => {
  it('troca de duas vagas: jogador com jogador e jogador com bye, sem deixar mesa vazia', () => {
    const slots = ['a', 'b', 'c', null, 'd', null, 'e', 'f'];
    // Jogador com jogador, de mesas diferentes ou da mesma.
    expect(swapSlots(slots, 0, 7)).toEqual(['f', 'b', 'c', null, 'd', null, 'e', 'a']);
    expect(swapSlots(slots, 0, 1)).toEqual(['b', 'a', 'c', null, 'd', null, 'e', 'f']);
    // O bye muda de mesa: B passa a enfrentar C, e A fica de bye.
    expect(swapSlots(slots, 1, 3)).toEqual(['a', null, 'c', 'b', 'd', null, 'e', 'f']);
    // O jogador troca de vaga com o bye da própria mesa (nada muda no confronto).
    expect(swapSlots(slots, 2, 3)).toEqual(['a', 'b', null, 'c', 'd', null, 'e', 'f']);
    // Não vale: a mesma vaga, dois byes, ou a mesa de quem já estava de bye ficaria vazia.
    expect(swapSlots(slots, 4, 4)).toBeNull();
    expect(swapSlots(slots, 3, 5)).toBeNull();
    expect(swapSlots(slots, 2, 5)).toBeNull();
    // A chave original não é alterada.
    expect(slots).toEqual(['a', 'b', 'c', null, 'd', null, 'e', 'f']);
  });

  it('embaralhar: os mesmos jogadores, com os byes nas mesmas mesas', () => {
    const slots = ['a', 'b', 'c', null, 'd', null, 'e', 'f'];
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const shuffled = shuffleSlots(slots, random);
    expect(shuffled.map((id) => id === null)).toEqual(slots.map((id) => id === null));
    expect(shuffled.filter(Boolean).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(shuffled).not.toEqual(slots);
  });
});

describe('chave em árvore', () => {
  /** Partida de uma rodada: `r` = 1 (venceu p1), 2 (venceu p2), 0 (derrota dupla) ou null (em aberto). */
  const match = (id: number, table: number, p1: string, p2: string | null, r: 0 | 1 | 2 | null = null, more: Partial<TreeSourceMatch> = {}): TreeSourceMatch => ({
    id,
    table,
    p1,
    p2,
    wins: r === 1 ? [1, 0] : r === 2 ? [0, 1] : [0, 0],
    result: !p2 ? 'bye' : r === null ? null : r === 0 ? 'none' : `p${r}`,
    winner: !p2 ? p1 : r === 1 ? p1 : r === 2 ? p2 : null,
    ...more,
  });
  const ids = (m: { slots: Array<{ id: string | null }> }) => m.slots.map((s) => s.id);

  it('cabeças de chave: numeração única ou uma por lado, na ordem das mesas', () => {
    expect(bracketOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
    expect(slotSeeds(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
    expect(slotSeeds(8, true)).toEqual([1, 4, 2, 3, 1, 4, 2, 3]);
    expect(slotSeeds(16, true)).toEqual([1, 8, 4, 5, 2, 7, 3, 6, 1, 8, 4, 5, 2, 7, 3, 6]);
    // Só com a final não há dois lados.
    expect(slotSeeds(2, true)).toEqual([1, 2]);
  });

  it('montagem: quem está de bye já aparece na fase seguinte, e o resto diz de que mesa vem', () => {
    const tree = treeFromSlots(['a', 'b', 'c', null, null, 'd', 'e', 'f'], true)!;
    expect(tree.size).toBe(8);
    expect(tree.columns.map((c) => c.length)).toEqual([4, 2, 1]);
    expect(tree.columns[0][0].slots).toEqual([{ id: 'a', index: 0 }, { id: 'b', index: 1 }]);
    expect(tree.columns[0][1].slots[1]).toEqual({ id: null, index: 3, bye: true });
    expect(tree.columns[1][0].slots).toEqual([{ id: null, from: { table: 1 } }, { id: 'c' }]);
    expect(tree.columns[1][1].slots).toEqual([{ id: 'd' }, { id: null, from: { table: 4 } }]);
    expect(tree.columns[2][0].slots).toEqual([{ id: null, from: { table: 1 } }, { id: null, from: { table: 2 } }]);
    expect(tree.third!.slots).toEqual([{ id: null, from: { table: 1, loser: true } }, { id: null, from: { table: 2, loser: true } }]);
    expect(tree.champion).toBeNull();
    // Sem a opção, ou numa chave só com a final, não há disputa de 3º lugar.
    expect(treeFromSlots(['a', 'b', 'c', 'd'])!.third).toBeNull();
    expect(treeFromSlots(['a', 'b'], true)!.third).toBeNull();
    // Só se desenha chave de tamanho certo.
    expect(treeFromSlots([])).toBeNull();
    expect(treeFromSlots(['a', 'b', 'c'])).toBeNull();
  });

  it('em andamento: as fases que ainda não saíram mostram quem já venceu e de que mesa vem o resto', () => {
    const tree = treeFromRounds([{ round: 4, matches: [match(1, 1, 'a', 'b', 1), match(2, 2, 'c', 'd', null, { live: true }), match(3, 3, 'e', null), match(4, 4, 'f', 'g', 2)] }], true)!;
    expect(tree.columns[0].map((m) => [m.matchId, m.round, m.winner, m.done, m.live])).toEqual([
      [1, 4, 'a', true, false],
      [2, 4, null, false, true],
      [3, 4, 'e', true, false],
      [4, 4, 'g', true, false],
    ]);
    expect(tree.columns[0][0].wins).toEqual([1, 0]);
    expect(tree.columns[0][1].wins).toBeNull();
    expect(tree.columns[0][2].slots[1]).toEqual({ id: null, bye: true });
    expect(tree.columns[1][0].slots).toEqual([{ id: 'a' }, { id: null, from: { table: 2 } }]);
    expect(ids(tree.columns[1][1])).toEqual(['e', 'g']);
    expect(tree.columns[1][0].matchId).toBeNull();
    expect(tree.third!.slots).toEqual([{ id: null, from: { table: 1, loser: true } }, { id: null, from: { table: 2, loser: true } }]);
  });

  it('encerrada: campeão, placares e a disputa de 3º lugar na rodada da final', () => {
    const tree = treeFromRounds(
      [
        { round: 1, matches: [match(1, 1, 'a', 'b', 1), match(2, 2, 'c', 'd', 2)] },
        { round: 2, matches: [match(3, 1, 'a', 'd', 2, { wins: [1, 2] }), match(4, 2, 'b', 'c', 1, { third: true })] },
      ],
      true,
    )!;
    expect(tree.columns.map((c) => c.map(ids))).toEqual([[['a', 'b'], ['c', 'd']], [['a', 'd']]]);
    expect(tree.columns[1][0].wins).toEqual([1, 2]);
    expect(tree.champion).toBe('d');
    expect(tree.third).toMatchObject({ matchId: 4, table: 2, winner: 'b', done: true });
    expect(ids(tree.third!)).toEqual(['b', 'c']);
    // A final saiu sem a disputa (ninguém para disputar): ela não aparece.
    const alone = treeFromRounds(
      [
        { round: 1, matches: [match(1, 1, 'a', 'b', 1), match(2, 2, 'c', 'd', 2)] },
        { round: 2, matches: [match(3, 1, 'a', 'd')] },
      ],
      true,
    )!;
    expect(alone.third).toBeNull();
    expect(alone.champion).toBeNull();
  });

  it('semifinal encerrada antes da outra: o perdedor já aparece na disputa de 3º lugar', () => {
    const tree = treeFromRounds([{ round: 1, matches: [match(1, 1, 'a', 'b', 1), match(2, 2, 'c', 'd')] }], true)!;
    expect(tree.third!.slots).toEqual([{ id: 'b' }, { id: null, from: { table: 2, loser: true } }]);
    // Derrota dupla na semifinal: ninguém vem dali, nem para a final nem para o 3º lugar.
    const none = treeFromRounds([{ round: 1, matches: [match(1, 1, 'a', 'b', 0), match(2, 2, 'c', 'd', 1)] }], true)!;
    expect(none.columns[1][0].slots).toEqual([{ id: null, bye: true }, { id: 'c' }]);
    expect(none.third!.slots).toEqual([{ id: null, bye: true }, { id: 'd' }]);
  });

  it('duas mesas vizinhas sem vencedor: a fase seguinte tem uma mesa a menos, e cada partida fica no seu lugar', () => {
    const tree = treeFromRounds(
      [
        { round: 1, matches: [match(1, 1, 'a', 'b', 0), match(2, 2, 'c', 'd', 0), match(3, 3, 'e', 'f', 1), match(4, 4, 'g', 'h', 2)] },
        { round: 2, matches: [match(5, 1, 'e', 'h', 1)] },
      ],
    )!;
    expect(tree.columns[1][0]).toMatchObject({ matchId: null, slots: [{ id: null, bye: true }, { id: null, bye: true }] });
    expect(tree.columns[1][1]).toMatchObject({ matchId: 5, pos: 1, table: 1, winner: 'e' });
    // A final ainda não saiu: só um lado tem quem venha.
    expect(tree.columns[2][0].slots).toEqual([{ id: null, bye: true }, { id: 'e' }]);
  });

  it('não se desenha: mesas que não fecham uma chave, ou jogador que não veio da fase anterior', () => {
    expect(treeFromRounds([])).toBeNull();
    expect(treeFromRounds([{ round: 1, matches: [match(1, 1, 'a', 'b'), match(2, 2, 'c', 'd'), match(3, 3, 'e', 'f')] }])).toBeNull();
    expect(
      treeFromRounds([
        { round: 1, matches: [match(1, 1, 'a', 'b', 1), match(2, 2, 'c', 'd', 1)] },
        { round: 2, matches: [match(3, 1, 'z', 'w')] },
      ]),
    ).toBeNull();
    // Dois jogadores do mesmo lado da chave não se enfrentam na fase seguinte.
    expect(
      treeFromRounds([
        { round: 1, matches: [match(1, 1, 'a', 'b', 1), match(2, 2, 'c', 'd', 1), match(3, 3, 'e', 'f', 1), match(4, 4, 'g', 'h', 1)] },
        { round: 2, matches: [match(5, 1, 'a', 'e'), match(6, 2, 'c', 'g')] },
      ]),
    ).toBeNull();
  });
});
