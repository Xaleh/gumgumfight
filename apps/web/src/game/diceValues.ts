// Os números que os dados do sorteio mostram. O vencedor já foi definido pelo motor (`state.rollWinner`); os
// números só ilustram esse resultado: o vencedor tira o maior, sem empate.

import type { PlayerId } from '@gumgum/engine';

/** Os 15 resultados de dois dados de seis lados sem empate: [maior, menor]. */
const PAIRS: ReadonlyArray<readonly [number, number]> = [2, 3, 4, 5, 6].flatMap((hi) => Array.from({ length: hi - 1 }, (_, i) => [hi, i + 1] as const));

/**
 * O número do dado de cada assento. Sai do que os dois jogadores têm igual (a seed e os apelidos dos Líderes
 * da partida), para todo mundo ver os mesmos números. Os 15 resultados saem com a mesma frequência, como em
 * dois dados de verdade rolados de novo no empate: quem perde tira 1 em um terço das vezes, e quem vence tira
 * 6 em um terço.
 */
export function diceValues(seed: number, leaders: readonly [string, string], winner: PlayerId): [number, number] {
  let h = 2166136261;
  for (const ch of `${seed}:${leaders[0]}:${leaders[1]}:${winner}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  }
  // Mistura final: espalha os bits do hash antes do resto da divisão.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h = (h ^ (h >>> 16)) >>> 0;
  const [hi, lo] = PAIRS[h % PAIRS.length];
  return winner === 0 ? [hi, lo] : [lo, hi];
}
