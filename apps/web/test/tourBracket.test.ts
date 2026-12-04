import { describe, expect, it } from 'vitest';
import { bracketTables, shuffleSlots, swapSlots } from '../src/tourBracket';

describe('chave montada pelo organizador (editor)', () => {
  it('mesas: duas vagas por mesa, na ordem da chave', () => {
    expect(bracketTables(['a', 'b', 'c', null])).toEqual([
      { table: 1, slots: [{ index: 0, id: 'a' }, { index: 1, id: 'b' }] },
      { table: 2, slots: [{ index: 2, id: 'c' }, { index: 3, id: null }] },
    ]);
    expect(bracketTables([])).toEqual([]);
  });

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
