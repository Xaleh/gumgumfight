// Chave da primeira rodada montada pelo organizador (torneio privado em eliminação simples): as contas do
// editor. As vagas vêm em ordem, duas por mesa (`slots[0]` x `slots[1]` é a mesa 1…); null = bye. A regra
// que vale é a do servidor (tournaments/pairing.ts): todos os inscritos uma vez cada e nenhuma mesa vazia.

export type BracketSlots = Array<string | null>;

/** As mesas da chave: as duas vagas de cada uma, com a posição de cada vaga em `slots`. */
export function bracketTables(slots: BracketSlots): Array<{ table: number; slots: Array<{ index: number; id: string | null }> }> {
  const out: Array<{ table: number; slots: Array<{ index: number; id: string | null }> }> = [];
  for (let i = 0; i < slots.length; i += 2) {
    out.push({ table: i / 2 + 1, slots: [i, i + 1].map((index) => ({ index, id: slots[index] ?? null })) });
  }
  return out;
}

/**
 * Troca duas vagas de lugar (jogador com jogador, ou jogador com bye). null = a troca não vale: é a mesma
 * vaga, são dois byes, ou alguma mesa ficaria sem jogador.
 */
export function swapSlots(slots: BracketSlots, a: number, b: number): BracketSlots | null {
  if (a === b || (slots[a] === null && slots[b] === null)) return null;
  const next = [...slots];
  [next[a], next[b]] = [next[b], next[a]];
  const empty = (i: number) => next[i - (i % 2)] === null && next[i - (i % 2) + 1] === null;
  return empty(a) || empty(b) ? null : next;
}

/** Embaralha os jogadores entre as vagas ocupadas (os byes ficam nas mesas em que estão). */
export function shuffleSlots(slots: BracketSlots, random: () => number = Math.random): BracketSlots {
  const ids = slots.filter((id): id is string => id !== null);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  let k = 0;
  return slots.map((id) => (id === null ? null : ids[k++]));
}
