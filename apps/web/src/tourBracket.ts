// Chave da primeira rodada montada pelo organizador (torneio privado em eliminação simples): as contas do
// editor. As vagas vêm em ordem, duas por mesa (`slots[0]` x `slots[1]` é a mesa 1…); null = bye. A regra
// que vale é a do servidor (tournaments/pairing.ts): todos os inscritos uma vez cada e nenhuma mesa vazia.

export type BracketSlots = Array<string | null>;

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

// ---------------------------------------------------------------------------------------------------------
// A chave em árvore: as contas da tela (colunas por fase, de qual mesa vem cada vaga, o que já se sabe).
// ---------------------------------------------------------------------------------------------------------

/** Posições dos cabeças de chave (1-based) numa chave de `size` vagas (mesma conta do servidor). */
export function bracketOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

/**
 * O número do cabeça de chave de cada vaga, na ordem das mesas (mesma conta do servidor). Com `sides`
 * (duas chaves que só se encontram na final), cada metade tem a sua numeração, de 1 a `size / 2`.
 */
export function slotSeeds(size: number, sides = false): number[] {
  if (!sides || size < 4) return bracketOrder(size);
  const half = bracketOrder(size / 2);
  return [...half, ...half];
}

/** Uma vaga de uma partida da árvore. */
export interface TreeSlot {
  /** O jogador; null = ainda não se sabe (ver `from`) ou bye. */
  id: string | null;
  /** Sem jogador: a vaga é de quem vencer (ou, na disputa de 3º lugar, perder) esta mesa da fase anterior. */
  from?: { table: number; loser?: boolean };
  /** Vaga sem oponente (o outro passa direto). */
  bye?: boolean;
  /** Na montagem da chave: a posição da vaga em `slots`. */
  index?: number;
}

/** Uma partida da árvore (jogada, em andamento ou ainda por definir). */
export interface TreeMatch {
  /** Posição na coluna, de cima para baixo (a partir de 0). */
  pos: number;
  /** Número da mesa na fase. */
  table: number;
  /** Id da partida no torneio (null = ainda não existe). */
  matchId: number | null;
  /** Rodada do torneio em que a partida está (null = ainda não existe). */
  round: number | null;
  slots: [TreeSlot, TreeSlot];
  /** Jogos vencidos por cada lado (null = não se mostra placar). */
  wins: [number, number] | null;
  winner: string | null;
  /** A partida acabou (com ou sem vencedor). */
  done: boolean;
  /** Sala aberta agora, com jogo em andamento. */
  live: boolean;
}

export interface BracketTree {
  /** Vagas da primeira coluna (potência de 2). */
  size: number;
  /** Uma coluna por fase, da primeira até a final; `columns[c]` tem `size / 2^(c+1)` partidas. */
  columns: TreeMatch[][];
  /** A disputa de 3º lugar (null = o torneio não tem, ou a chave só tem a final). */
  third: TreeMatch | null;
  champion: string | null;
}

/** A partida de uma rodada do torneio, no que a árvore precisa dela. */
export interface TreeSourceMatch {
  id: number;
  table: number;
  third?: boolean;
  p1: string;
  p2: string | null;
  wins: [number, number];
  result: string | null;
  winner: string | null;
  live?: boolean;
}

const emptyMatch = (pos: number): TreeMatch => ({
  pos,
  table: pos + 1,
  matchId: null,
  round: null,
  slots: [{ id: null }, { id: null }],
  wins: null,
  winner: null,
  done: false,
  live: false,
});

const fromSource = (m: TreeSourceMatch, pos: number, round: number): TreeMatch => ({
  pos,
  table: m.table,
  matchId: m.id,
  round,
  slots: [{ id: m.p1 }, m.p2 ? { id: m.p2 } : { id: null, bye: true }],
  wins: m.p2 && m.wins[0] + m.wins[1] > 0 ? m.wins : null,
  winner: m.winner,
  done: m.result !== null,
  live: Boolean(m.live),
});

/** Quem a partida manda para a fase seguinte, quando já se sabe. */
function advances(m: TreeMatch): string | null {
  if (m.winner || m.matchId !== null) return m.winner;
  const [a, b] = m.slots;
  return a.bye ? b.id : b.bye ? a.id : null;
}

/**
 * Preenche o que ainda não existe: nas colunas depois da última rodada sorteada, cada vaga mostra quem já
 * venceu a mesa de onde ela vem, ou de que mesa vem.
 */
function project(columns: TreeMatch[][], known: number): void {
  for (let c = Math.max(1, known); c < columns.length; c++) {
    columns[c].forEach((m, pos) => {
      const feed = [columns[c - 1][pos * 2], columns[c - 1][pos * 2 + 1]];
      m.slots = feed.map((f): TreeSlot => {
        const id = advances(f);
        if (id) return { id };
        // Mesa encerrada sem vencedor (derrota dupla): ninguém vem dali.
        if (f.done || (f.matchId === null && !f.slots[0].id && !f.slots[0].from && !f.slots[1].id && !f.slots[1].from)) return { id: null, bye: true };
        return { id: null, from: { table: f.table } };
      }) as [TreeSlot, TreeSlot];
    });
  }
}

/** A árvore de uma chave ainda em montagem: a primeira coluna são as vagas do editor, o resto se projeta. */
export function treeFromSlots(slots: BracketSlots, thirdPlace = false): BracketTree | null {
  const size = slots.length;
  if (size < 2 || (size & (size - 1)) !== 0) return null;
  const columns: TreeMatch[][] = [];
  for (let n = size / 2; n >= 1; n /= 2) columns.push(Array.from({ length: n }, (_, pos) => emptyMatch(pos)));
  columns[0].forEach((m, pos) => {
    m.slots = [0, 1].map((side): TreeSlot => {
      const index = pos * 2 + side;
      const id = slots[index] ?? null;
      return { id, index, ...(id === null ? { bye: true } : {}) };
    }) as [TreeSlot, TreeSlot];
  });
  project(columns, 1);
  return { size, columns, third: thirdOf(columns, null, thirdPlace), champion: null };
}

/** A disputa de 3º lugar: a partida, se já existe; senão, as vagas dos perdedores das semifinais. */
function thirdOf(columns: TreeMatch[][], actual: TreeMatch | null, thirdPlace: boolean): TreeMatch | null {
  if (actual) return actual;
  const semis = columns.length >= 2 ? columns[columns.length - 2] : null;
  // Com a final já sorteada sem a disputa (ninguém para disputar), ela não aparece.
  if (!thirdPlace || !semis || columns[columns.length - 1][0].matchId !== null) return null;
  const slot = (m: TreeMatch): TreeSlot => {
    if (m.done) {
      const loser = m.winner ? m.slots.find((s) => s.id && s.id !== m.winner)?.id : null;
      return loser ? { id: loser } : { id: null, bye: true };
    }
    return { id: null, from: { table: m.table, loser: true } };
  };
  return { ...emptyMatch(0), table: 2, slots: [slot(semis[0]), slot(semis[1])] };
}

/**
 * A árvore de uma eliminatória em andamento (ou encerrada), a partir das rodadas dela em ordem. null = a
 * chave não se desenha (rodada com mesas a menos na lista, ou um jogador que não veio de mesa nenhuma da
 * fase anterior): fica a lista por fase.
 *
 * As mesas de uma fase não têm sempre a posição do número delas: quando duas mesas vizinhas acabam sem
 * vencedor, a fase seguinte tem uma mesa a menos. Por isso cada partida é posta onde os jogadores dela
 * estavam na fase anterior.
 */
export function treeFromRounds(rounds: Array<{ round: number; matches: TreeSourceMatch[] }>, thirdPlace = false): BracketTree | null {
  if (!rounds.length) return null;
  const first = rounds[0].matches.filter((m) => !m.third).sort((a, b) => a.table - b.table);
  const size = first.length * 2;
  if (size < 2 || (size & (size - 1)) !== 0) return null;
  const columns: TreeMatch[][] = [];
  for (let n = size / 2; n >= 1; n /= 2) columns.push(Array.from({ length: n }, (_, pos) => emptyMatch(pos)));
  if (rounds.length > columns.length) return null;
  columns[0] = first.map((m, pos) => fromSource(m, pos, rounds[0].round));
  let third: TreeMatch | null = null;
  for (let c = 1; c < rounds.length; c++) {
    const before = columns[c - 1];
    const where = (id: string | null) => (id ? before.findIndex((m) => m.slots.some((s) => s.id === id)) : -1);
    for (const m of rounds[c].matches) {
      if (m.third) {
        third = fromSource(m, 0, rounds[c].round);
        continue;
      }
      const prev = [where(m.p1), where(m.p2)].filter((i) => i >= 0);
      const pos = prev.length ? Math.floor(prev[0] / 2) : -1;
      if (pos < 0 || prev.some((i) => Math.floor(i / 2) !== pos) || columns[c][pos].matchId !== null) return null;
      columns[c][pos] = fromSource(m, pos, rounds[c].round);
    }
    // Vaga sem partida nesta fase (as duas mesas de onde ela vem acabaram sem vencedor): fica vazia.
    columns[c].forEach((m) => {
      if (m.matchId === null) m.slots = [{ id: null, bye: true }, { id: null, bye: true }];
    });
  }
  project(columns, rounds.length);
  const final = columns[columns.length - 1][0];
  return { size, columns, third: thirdOf(columns, third, thirdPlace), champion: final.matchId !== null ? final.winner : null };
}
