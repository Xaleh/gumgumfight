// Regras dos torneios, sem banco: classificação, desempates, pareamentos e
// melhor de N. No One Piece TCG não há empate: toda partida tem vencedor.
//
// Suíço: vitória vale 3 pontos e o bye conta como vitória. Desempates, na ordem das
// regras oficiais da Bandai: % de vitórias dos oponentes (OMW, com piso de 33% por
// oponente), média do OMW dos oponentes (OOMW) e, empatado em tudo, sorteio (aqui,
// a ordem sorteada no início do torneio). As regras oficiais de tempo esgotado
// (turnos extras, contagem de Vida…) não se aplicam: cada jogador tem um relógio e
// quem zera o tempo perde o jogo.
// Cada rodada pareia quem tem a mesma pontuação, sem repetir confrontos; com número
// ímpar de jogadores, o último colocado que ainda não teve bye fica de fora.
// Opcionalmente, depois do suíço os melhores colocados vão para o top cut
// (eliminação simples semeada pela classificação).
//
// Eliminação simples: a chave tem o tamanho da próxima potência de 2; as vagas que
// sobram viram byes para os primeiros cabeças de chave. Os cabeças 1 e 2 só podem
// se cruzar na final. No torneio privado, o organizador pode montar a chave da primeira
// rodada à mão no lugar do sorteio (quem enfrenta quem, a ordem das mesas e quem fica de bye).
//
// Disputa de 3º lugar (opção do organizador): os perdedores das semifinais jogam entre si na mesma rodada
// da final. Quem vence fica em 3º e quem perde, em 4º; sem a opção, o 3º e o 4º saem do desempate.
//
// Cabeça de chave: o número de cada jogador na chave (o 1 é o mais alto). No top cut é a colocação no
// suíço; na eliminação simples, a vaga na chave (sorteada, ou a que o organizador montou). Com a opção do
// organizador, no jogo 1 de cada série da eliminatória o cabeça de chave mais alto escolhe se joga
// primeiro ou segundo, sem sorteio.
//
// Melhor de N: cada partida (série) termina quando alguém vence a maioria dos jogos.
//
// Derrota dupla (`none`): W.O. duplo (nenhum dos dois apareceu) ou penalidade lançada
// pelo organizador; os dois perdem (e, na chave, os dois saem: a mesa seguinte fica com bye).
//
// Derrota sem oponente (`loss`, o espelho do bye): a rodada 1 de quem se inscreveu
// atrasado no suíço. Conta como jogada e perdida, sem mexer no OMW de ninguém.

export type Structure = 'swiss' | 'single';
export type Stage = 'swiss' | 'elim';
export type MatchResult = 'p1' | 'p2' | 'bye' | 'none' | 'loss';

export const WIN_POINTS = 3;
const MIN_WIN_RATE = 1 / 3;

export interface TPlayer {
  userId: string;
  /** Ordem sorteada no início (desempate final e cabeças de chave). */
  seed: number;
  dropped: boolean;
}

export interface TMatch {
  round: number;
  stage: Stage;
  table: number;
  p1: string;
  /** null = bye (ou a derrota da inscrição atrasada, `loss`). */
  p2: string | null;
  result: MatchResult | null;
  /** Disputa de 3º lugar: fica na rodada da final, fora da chave (não conta como mesa da fase). */
  third?: boolean;
}

export interface Pairing {
  p1: string;
  p2: string | null;
  /** Disputa de 3º lugar. */
  third?: boolean;
}

/** As mesas da chave de uma rodada: todas menos a disputa de 3º lugar. */
export const bracketTablesOf = <M extends { third?: boolean }>(matches: M[]): M[] => matches.filter((m) => !m.third);

export interface Standing {
  rank: number;
  userId: string;
  /** Suíço (ou a chave inteira, na eliminação simples). */
  points: number;
  wins: number;
  losses: number;
  byes: number;
  /** % de vitórias dos oponentes (0..1). */
  omw: number;
  /** % de vitórias dos oponentes dos oponentes (0..1). */
  oomw: number;
  dropped: boolean;
  /** Entrou na fase eliminatória (top cut ou eliminação simples). */
  inElim: boolean;
  /** Vitórias na fase eliminatória (inclui byes). */
  elimWins: number;
  /** Ainda vivo na fase eliminatória. */
  alive: boolean;
}

/** Vitórias necessárias numa melhor de N. */
export const winsNeeded = (bestOf: number) => Math.floor(bestOf / 2) + 1;

/**
 * Melhor de quantos numa rodada eliminatória com `size` vagas (2 = final, 4 =
 * semifinal…): melhor de 5 a partir de `bo5From`, senão melhor de 3 a partir de
 * `bo3From` (o tamanho da fase), senão jogo único.
 */
export function elimBestOf(size: number, cfg: { bo3From: number | null; bo5From: number | null }): number {
  if (cfg.bo5From && size <= cfg.bo5From) return 5;
  if (cfg.bo3From && size <= cfg.bo3From) return 3;
  return 1;
}

/** Nome da fase eliminatória pelo número de vagas. */
export function elimLabel(size: number): string {
  if (size <= 2) return 'Final';
  if (size === 4) return 'Semifinal';
  if (size === 8) return 'Quartas de final';
  if (size === 16) return 'Oitavas de final';
  return `Rodada de ${size}`;
}

/** Rodadas sugeridas para o suíço: o bastante para sobrar um só invicto. */
export function swissRounds(players: number): number {
  return Math.max(1, Math.ceil(Math.log2(Math.max(2, players))));
}

/** Rodadas da eliminação simples. */
export function singleRounds(players: number): number {
  return Math.max(1, Math.ceil(Math.log2(Math.max(2, players))));
}

/** Vencedor de uma partida com resultado (null = pendente, derrota dupla ou derrota sem oponente). */
export function winnerOf(m: Pick<TMatch, 'p1' | 'p2' | 'result'>): string | null {
  if (m.result === 'p1' || m.result === 'bye') return m.p1;
  if (m.result === 'p2') return m.p2;
  return null;
}

export function loserOf(m: Pick<TMatch, 'p1' | 'p2' | 'result'>): string | null {
  if (m.result === 'p1') return m.p2;
  if (m.result === 'p2' || m.result === 'loss') return m.p1;
  return null;
}

/** Quem perdeu a partida: um lado, ou os dois na derrota dupla. */
export function losersOf(m: Pick<TMatch, 'p1' | 'p2' | 'result'>): string[] {
  if (m.result === 'none') return [m.p1, m.p2].filter((id): id is string => Boolean(id));
  const l = loserOf(m);
  return l ? [l] : [];
}

interface Record_ {
  points: number;
  wins: number;
  losses: number;
  byes: number;
  played: number;
  opponents: string[];
}

function records(players: TPlayer[], matches: TMatch[]) {
  const recs = new Map<string, Record_>();
  for (const p of players) recs.set(p.userId, { points: 0, wins: 0, losses: 0, byes: 0, played: 0, opponents: [] });
  for (const m of matches) {
    if (!m.result) continue;
    const a = recs.get(m.p1);
    const b = m.p2 ? recs.get(m.p2) : undefined;
    if (m.result === 'bye') {
      if (a) {
        a.points += WIN_POINTS;
        a.wins++;
        a.byes++;
        a.played++;
      }
      continue;
    }
    if (m.result === 'loss') {
      // Inscrição atrasada: derrota sem oponente.
      if (a) {
        a.losses++;
        a.played++;
      }
      continue;
    }
    if (!a || !b) continue;
    a.played++;
    b.played++;
    a.opponents.push(m.p2!);
    b.opponents.push(m.p1);
    if (m.result === 'none') {
      // Derrota dupla: para os dois.
      a.losses++;
      b.losses++;
      continue;
    }
    const [w, l] = m.result === 'p1' ? [a, b] : [b, a];
    w.points += WIN_POINTS;
    w.wins++;
    l.losses++;
  }
  return recs;
}

const winRate = (r: Record_) => (r.played ? Math.max(MIN_WIN_RATE, r.points / (WIN_POINTS * r.played)) : MIN_WIN_RATE);

/**
 * Classificação. A base é o suíço (pontos, OMW, OOMW e a ordem sorteada); na
 * eliminação simples, a base usa todas as partidas. Quem entrou na fase
 * eliminatória fica acima de quem não entrou, ordenado por quão longe chegou.
 */
export function standings(players: TPlayer[], matches: TMatch[]): Standing[] {
  const swiss = matches.filter((m) => m.stage === 'swiss');
  const elim = matches.filter((m) => m.stage === 'elim' && !m.third);
  const thirds = matches.filter((m) => m.third);
  const recs = records(players, swiss.length ? swiss : matches);
  const mw = new Map([...recs].map(([id, r]) => [id, winRate(r)]));
  const avg = (ids: string[], f: (id: string) => number) => (ids.length ? ids.reduce((s, id) => s + f(id), 0) / ids.length : 0);
  const omw = new Map([...recs].map(([id, r]) => [id, avg(r.opponents, (o) => mw.get(o) ?? MIN_WIN_RATE)]));
  const oomw = new Map([...recs].map(([id, r]) => [id, avg(r.opponents, (o) => omw.get(o) ?? 0)]));
  const inElim = new Set(elim.flatMap((m) => [m.p1, m.p2]).filter((id): id is string => Boolean(id)));
  const elimWins = new Map<string, number>();
  const eliminated = new Set<string>();
  for (const m of elim) {
    const w = winnerOf(m);
    if (w) elimWins.set(w, (elimWins.get(w) ?? 0) + 1);
    for (const l of losersOf(m)) eliminated.add(l);
  }
  // Disputa de 3º lugar: quem vence fica à frente de quem perde; enquanto ela não acaba, os dois seguem jogando.
  const wonThird = new Set(thirds.map(winnerOf).filter((id): id is string => Boolean(id)));
  const playingThird = new Set(thirds.filter((m) => !m.result).flatMap((m) => [m.p1, m.p2]));
  const rows = players.map((p) => {
    const r = recs.get(p.userId)!;
    return {
      rank: 0,
      userId: p.userId,
      points: r.points,
      wins: r.wins,
      losses: r.losses,
      byes: r.byes,
      omw: omw.get(p.userId)!,
      oomw: oomw.get(p.userId)!,
      dropped: p.dropped,
      inElim: inElim.has(p.userId),
      elimWins: elimWins.get(p.userId) ?? 0,
      alive: inElim.has(p.userId) && (!eliminated.has(p.userId) || playingThird.has(p.userId)) && !p.dropped,
      wonThird: wonThird.has(p.userId),
      seed: p.seed,
    };
  });
  rows.sort(
    (a, b) =>
      Number(b.inElim) - Number(a.inElim) ||
      b.elimWins - a.elimWins ||
      Number(b.wonThird) - Number(a.wonThird) ||
      Number(b.alive) - Number(a.alive) ||
      b.points - a.points ||
      b.omw - a.omw ||
      b.oomw - a.oomw ||
      a.seed - b.seed,
  );
  return rows.map(({ seed: _seed, wonThird: _wonThird, ...r }, i) => ({ ...r, rank: i + 1 }));
}

/** Pareamentos da próxima rodada do suíço (quem desistiu fica de fora). */
export function swissPairings(players: TPlayer[], matches: TMatch[]): Pairing[] {
  const active = new Set(players.filter((p) => !p.dropped).map((p) => p.userId));
  const order = standings(players, matches)
    .filter((s) => active.has(s.userId))
    .map((s) => s.userId);
  const played = new Set<string>();
  const hadBye = new Set<string>();
  for (const m of matches) {
    if (m.p2) played.add(`${m.p1}|${m.p2}`).add(`${m.p2}|${m.p1}`);
    // A derrota da inscrição atrasada também não tem oponente, mas não é bye.
    else if (m.result === 'bye') hadBye.add(m.p1);
  }
  const out: Pairing[] = [];
  let pool = order;
  if (pool.length % 2) {
    // Bye: o último colocado que ainda não teve um (se todos já tiveram, o último).
    const bye = [...pool].reverse().find((id) => !hadBye.has(id)) ?? pool[pool.length - 1];
    pool = pool.filter((id) => id !== bye);
    out.push({ p1: bye, p2: null });
  }
  const pairs = pairUp(pool, (a, b) => !played.has(`${a}|${b}`)) ?? pairUp(pool, () => true)!;
  return [...pairs, ...out];
}

/**
 * Pareia a lista em ordem (o primeiro com o mais próximo possível), voltando atrás
 * quando um confronto repetido não deixa fechar a rodada. null = impossível sem repetir.
 */
function pairUp(ids: string[], ok: (a: string, b: string) => boolean): Pairing[] | null {
  let budget = 50_000;
  const go = (rest: string[]): Pairing[] | null => {
    if (!rest.length) return [];
    if (--budget < 0) return null;
    const [a, ...others] = rest;
    for (let i = 0; i < others.length; i++) {
      if (!ok(a, others[i])) continue;
      const tail = go([...others.slice(0, i), ...others.slice(i + 1)]);
      if (tail) return [{ p1: a, p2: others[i] }, ...tail];
    }
    return null;
  };
  return go(ids);
}

/** Posições dos cabeças de chave (1-based) numa chave de `size` vagas: 1 e 2 só se cruzam na final. */
export function bracketOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

/**
 * O número do cabeça de chave de cada vaga de uma chave de `size` vagas, na ordem das mesas. Numeração
 * única: de 1 a `size` (a de `bracketOrder`). Com `sides` (duas chaves que só se encontram na final, cada
 * uma com os seus classificados), cada metade tem a sua numeração, de 1 a `size / 2`.
 */
export function slotSeeds(size: number, sides = false): number[] {
  if (!sides || size < 4) return bracketOrder(size);
  const half = bracketOrder(size / 2);
  return [...half, ...half];
}

/**
 * O número que vale para um cabeça de chave da numeração única (`seed`, de 1 a `size`) quando cada metade
 * da chave tem a sua (`sides`): a ordem dentro de cada metade é a mesma nas duas numerações.
 */
export function sideSeed(seed: number, size: number, sides: boolean): number {
  if (!sides || size < 4) return seed;
  const i = bracketOrder(size).indexOf(seed);
  return i < 0 ? seed : slotSeeds(size, true)[i];
}

/**
 * Quem é o cabeça de chave mais alto de uma partida (o de menor número); null = não há (números iguais, um
 * de cada metade da chave, ou alguém sem número): aí vale o sorteio.
 */
export function higherSeed(seeds: ReadonlyMap<string, number>, p1: string, p2: string | null): string | null {
  const [a, b] = [seeds.get(p1), p2 ? seeds.get(p2) : undefined];
  if (a === undefined || b === undefined || a === b) return null;
  return a < b ? p1 : p2;
}

/** Primeira rodada da eliminação simples (ou do top cut), pela ordem dos cabeças de chave (`seed`). */
export function singleFirstRound(players: TPlayer[]): Pairing[] {
  const seeded = players.filter((p) => !p.dropped).sort((a, b) => a.seed - b.seed);
  const size = 2 ** singleRounds(seeded.length);
  const order = bracketOrder(size);
  const out: Pairing[] = [];
  for (let i = 0; i < order.length; i += 2) {
    const a = seeded[order[i] - 1];
    const b = seeded[order[i + 1] - 1];
    if (a && b) out.push({ p1: a.userId, p2: b.userId });
    else if (a || b) out.push({ p1: (a ?? b)!.userId, p2: null });
  }
  return out;
}

/**
 * Chave montada pelo organizador (torneio privado em eliminação simples): as vagas da primeira rodada em
 * ordem, duas por mesa (`slots[0]` x `slots[1]` é a mesa 1, `slots[2]` x `slots[3]` a mesa 2…). null = vaga
 * vazia: quem fica sozinho na mesa passa de bye. Os vencedores de mesas vizinhas (1 e 2, 3 e 4…) se cruzam
 * na rodada seguinte (ver `singleNextRound`), então a ordem das mesas desenha a chave inteira.
 */
export type BracketSlots = Array<string | null>;

/** Vagas da chave da eliminação simples para `players` jogadores (a próxima potência de 2). */
export const bracketSize = (players: number) => 2 ** singleRounds(players);

/**
 * A chave vale para estes inscritos? Tem o tamanho certo, todos os inscritos uma vez cada (e mais ninguém)
 * e nenhuma mesa vazia.
 */
export function bracketFits(slots: BracketSlots, ids: string[]): boolean {
  if (!ids.length || slots.length !== bracketSize(ids.length)) return false;
  const placed = slots.filter((id): id is string => id !== null);
  if (placed.length !== ids.length || new Set(placed).size !== placed.length) return false;
  const known = new Set(ids);
  if (!placed.every((id) => known.has(id))) return false;
  return slots.every((id, i) => i % 2 === 1 || id !== null || slots[i + 1] !== null);
}

/**
 * Ajusta a chave montada aos inscritos de agora (`ids`, na ordem de inscrição), sem sorteio: o mesmo
 * resultado sempre, para o organizador ver antes o que vai valer no início. A chave que já vale sai igual.
 * Senão: quem saiu deixa a vaga (a mesa vazia some); quem se inscreveu depois entra no fim, cada um numa
 * mesa; com mesas demais para o tamanho da chave, as últimas mesas de um jogador só se juntam de duas em
 * duas; com mesas de menos, as últimas mesas cheias se desfazem (cada jogador fica com um bye). Os
 * confrontos montados que ainda cabem na chave continuam como estavam.
 */
export function fitBracket(saved: BracketSlots, ids: string[]): BracketSlots {
  if (!ids.length) return [];
  const left = new Set(ids);
  const take = (id: string | null | undefined) => (id && left.delete(id) ? id : null);
  const tables: string[][] = [];
  for (let i = 0; i < saved.length; i += 2) {
    const table = [take(saved[i]), take(saved[i + 1])].filter((id): id is string => id !== null);
    if (table.length) tables.push(table);
  }
  for (const id of ids) if (left.has(id)) tables.push([id]);
  const last = (size: number) => tables.map((t) => t.length).lastIndexOf(size);
  const target = bracketSize(ids.length) / 2;
  // Contas: com mesas demais sobram pelo menos duas de um jogador só; com mesas de menos, há uma cheia.
  while (tables.length > target) {
    const [moved] = tables.splice(last(1), 1)[0];
    tables[last(1)].push(moved);
  }
  while (tables.length < target) {
    const i = last(2);
    tables.splice(i, 1, [tables[i][0]], [tables[i][1]]);
  }
  return tables.flatMap((t) => [t[0], t[1] ?? null]);
}

/** Primeira rodada da chave montada pelo organizador (que vale para os inscritos: ver `bracketFits`). */
export function manualFirstRound(slots: BracketSlots): Pairing[] {
  const out: Pairing[] = [];
  for (let i = 0; i < slots.length; i += 2) {
    const [a, b] = [slots[i], slots[i + 1]];
    if (a && b) out.push({ p1: a, p2: b });
    else if (a || b) out.push({ p1: (a ?? b)!, p2: null });
  }
  return out;
}

/**
 * Rodada seguinte da eliminação simples: os vencedores de mesas vizinhas se
 * enfrentam. Quem desistiu depois de vencer dá bye ao oponente; uma mesa sem
 * vencedor (W.O. duplo) também. Duas mesas vizinhas sem vencedor não geram partida.
 *
 * `third`: com a disputa de 3º lugar, a rodada da final sai com mais uma partida, entre os perdedores das
 * duas semifinais (quem perdeu por derrota dupla ou saiu do torneio não disputa: o outro fica de bye, em 3º).
 */
export function singleNextRound(players: TPlayer[], previous: TMatch[], third = false): Pairing[] {
  const dropped = new Set(players.filter((p) => p.dropped).map((p) => p.userId));
  const tables = bracketTablesOf(previous).sort((a, b) => a.table - b.table);
  const winners = tables.map(winnerOf);
  const out: Pairing[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    const pair = [winners[i], winners[i + 1]].filter((id): id is string => Boolean(id));
    const alive = pair.filter((id) => !dropped.has(id));
    if (alive.length === 2) out.push({ p1: alive[0], p2: alive[1] });
    else if (alive.length === 1) out.push({ p1: alive[0], p2: null });
    else if (pair.length) out.push({ p1: pair[0], p2: null });
  }
  if (third && tables.length === 2 && out.length) {
    const losers = tables.map(loserOf).filter((id): id is string => Boolean(id) && !dropped.has(id!));
    if (losers.length) out.push({ p1: losers[0], p2: losers[1] ?? null, third: true });
  }
  return out;
}
