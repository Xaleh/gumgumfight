// A série da régua: joga os quartetos (vários de uma vez), olha o teste sequencial a cada quarteto e monta o
// resultado. Os quartetos entram na conta na ordem do número deles, não na ordem em que terminam: a série para no
// mesmo quarteto, com o mesmo placar, seja qual for o número de processos.

import { emptyCount, type QuartetResult, type SearchCount } from './core';
import { byInterval, sequential, summarize, type Summary, type Verdict } from './stats';

export interface SeriesOptions {
  /** Teto de quartetos (4 partidas cada). */
  maxQuartets: number;
  /** Quartetos antes de o teste sequencial poder decidir. */
  minQuartets: number;
  /** Parar quando o teste sequencial decide (senão a série vai até o teto). */
  earlyStop: boolean;
  /** Quartetos jogados ao mesmo tempo. */
  jobs: number;
  play: (q: number) => Promise<QuartetResult>;
  onProgress?: (partial: SeriesResult) => void;
}

/** Um deck na série: as partidas em que cada versão jogou com ele (as mesmas, em número) e os pontos que fez. */
export interface DeckLine {
  deck: string;
  /** Partidas de cada versão com este deck. */
  games: number;
  /** Pontos de A e de B jogando com este deck (vitória 1, sem fim 0,5). */
  a: number;
  b: number;
}

export interface SeriesResult {
  /** Os quartetos que entraram na conta, em ordem. */
  quartets: QuartetResult[];
  summary: Summary;
  verdict: Verdict;
  /** `teste`: o teste sequencial decidiu antes do teto; `teto`: a série foi até o fim. */
  stopped: 'teste' | 'teto';
  games: number;
  unfinished: number;
  /** A começando: partidas e pontos de A. */
  first: { games: number; points: number };
  second: { games: number; points: number };
  /** Cada versão com cada deck. */
  byDeck: DeckLine[];
  a: SearchCount;
  b: SearchCount;
}

const pointsOf = (winner: 'A' | 'B' | null) => (winner === 'A' ? 1 : winner === null ? 0.5 : 0);

export function tally(quartets: QuartetResult[], verdict: Verdict, stopped: SeriesResult['stopped']): SeriesResult {
  const res: SeriesResult = {
    quartets,
    summary: summarize(quartets.map((x) => x.score)),
    verdict,
    stopped,
    games: 0,
    unfinished: 0,
    first: { games: 0, points: 0 },
    second: { games: 0, points: 0 },
    byDeck: [],
    a: emptyCount(),
    b: emptyCount(),
  };
  const decks = new Map<string, DeckLine>();
  for (const x of quartets) {
    for (const g of x.games) {
      res.games++;
      if (g.winner === null) res.unfinished++;
      const side = g.first === g.aSeat ? res.first : res.second;
      side.games++;
      side.points += pointsOf(g.winner);
      // Nesta partida A jogou com o deck do lugar dela, e B com o outro.
      const bSeat = g.aSeat === 0 ? 1 : 0;
      for (const [id, isA] of [[x.decks[g.aSeat], true], [x.decks[bSeat], false]] as const) {
        const line = decks.get(id) ?? { deck: id, games: 0, a: 0, b: 0 };
        if (isA) {
          line.games++;
          line.a += pointsOf(g.winner);
        } else line.b += 1 - pointsOf(g.winner);
        decks.set(id, line);
      }
    }
    for (const k of ['a', 'b'] as const) {
      res[k].searches += x[k].searches;
      res[k].cut += x[k].cut;
      res[k].lookahead += x[k].lookahead;
      res[k].switched += x[k].switched;
    }
  }
  res.byDeck = [...decks.values()].sort((m, n) => m.deck.localeCompare(n.deck));
  return res;
}

export function runSeries(opts: SeriesOptions): Promise<SeriesResult> {
  const { maxQuartets, minQuartets, earlyStop, play, onProgress } = opts;
  const jobs = Math.max(1, Math.floor(opts.jobs));
  return new Promise((resolve, reject) => {
    const done = new Map<number, QuartetResult>();
    const counted: QuartetResult[] = [];
    let next = 0;
    let running = 0;
    let finished = false;

    const finish = (verdict: Verdict, stopped: SeriesResult['stopped']) => {
      finished = true;
      resolve(tally(counted, verdict, stopped));
    };

    const launch = () => {
      while (!finished && running < jobs && next < maxQuartets) {
        const q = next++;
        running++;
        play(q).then(
          (r) => {
            running--;
            if (finished) return;
            done.set(q, r);
            // Entram na conta os quartetos seguidos a partir do último contado, um a um, com o teste olhado a cada um.
            while (done.has(counted.length)) {
              const r0 = done.get(counted.length)!;
              done.delete(counted.length);
              counted.push(r0);
              const v = earlyStop ? sequential(counted.map((x) => x.score), minQuartets) : null;
              if (v) return finish(v, 'teste');
              onProgress?.(tally(counted, 'inconclusivo', 'teto'));
            }
            if (counted.length >= maxQuartets) return finish(byInterval(counted.map((x) => x.score)), 'teto');
            launch();
          },
          (e) => {
            running--;
            if (finished) return;
            finished = true;
            reject(e);
          },
        );
      }
    };

    if (maxQuartets < 1) return finish('inconclusivo', 'teto');
    launch();
  });
}

// ---------------------------------------------------------------------------
// O resultado em texto
// ---------------------------------------------------------------------------

const pct = (x: number, digits = 1) => `${(100 * x).toFixed(digits).replace('.', ',')}%`;
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const share = (points: number, games: number, digits = 0) => (games ? pct(points / games, digits) : '—');

const VERDICTS: Record<Verdict, string> = {
  A: 'A é melhor',
  B: 'B é melhor',
  igual: 'nenhuma é 5 pontos melhor',
  inconclusivo: 'inconclusivo (o empate cabe no intervalo, e uma diferença de 5 pontos também)',
};

export interface SeriesLabels {
  a: string;
  b: string;
  decks: number;
  seed: number;
}

export const verdictText = (v: Verdict) => VERDICTS[v];
export const intervalText = (s: Summary) => `${pct(s.low)} a ${pct(s.high)}`;

/** Uma linha com o resultado, para o PR. */
export function seriesLine(r: SeriesResult, l: SeriesLabels): string {
  const cut = (c: SearchCount) => (c.searches ? pct(c.cut / c.searches, 0) : '—');
  const twoTurns = (name: string, c: SearchCount) => (c.lookahead ? `${name} trocou a linha em ${pct(c.switched / c.lookahead, 0)} de ${thousands(c.lookahead)}` : '');
  const lookahead = [twoTurns('A', r.a), twoTurns('B', r.b)].filter(Boolean).join(', ');
  return (
    `RÉGUA A (${l.a}) x B (${l.b}): A fez ${pct(r.summary.mean)} dos pontos (intervalo de 95%: ${intervalText(r.summary)}) ` +
    `em ${thousands(r.games)} partidas, ${thousands(r.quartets.length)} quartetos, ${l.decks} decks${r.unfinished ? ` (${r.unfinished} sem fim)` : ''} | ` +
    `A começando ${share(r.first.points, r.first.games)}, em segundo ${share(r.second.points, r.second.games)} | ` +
    `veredito: ${VERDICTS[r.verdict]} (${r.stopped === 'teste' ? 'teste sequencial' : 'série até o teto'}) | ` +
    `semente ${l.seed} | buscas cortadas pelo teto: A ${cut(r.a)}, B ${cut(r.b)}` +
    (lookahead ? ` | dois turnos: ${lookahead}` : '')
  );
}

export const REGISTRY_HEADER = '| Data | A | B | Decks | Partidas | Pontos de A | Intervalo de 95% | Veredito | Semente |\n|---|---|---|---|---|---|---|---|---|';

/** A linha da série na tabela de `docs/bot-regua-registro.md`. */
export function registryRow(r: SeriesResult, l: SeriesLabels, date: string): string {
  const cell = (s: string) => s.replace(/\|/g, '/');
  const stop = r.stopped === 'teste' ? 'teste sequencial' : 'até o teto';
  return `| ${date} | ${cell(l.a)} | ${cell(l.b)} | ${l.decks} | ${thousands(r.games)} | ${pct(r.summary.mean)} | ${intervalText(r.summary)} | ${VERDICTS[r.verdict]} (${stop}) | ${l.seed} |`;
}

/** Cada versão com cada deck, uma linha por deck: o que A e B ganharam jogando com ele (o mesmo número de partidas). */
export function deckTable(r: SeriesResult): string {
  return r.byDeck.map((d) => `  ${d.deck.padEnd(22)} A ${share(d.a, d.games).padStart(4)} | B ${share(d.b, d.games).padStart(4)} | ${d.games} partidas de cada`).join('\n');
}

/** O andamento da série, para o terminal. */
export function progressLine(r: SeriesResult, maxGames: number): string {
  return `${thousands(r.games)}/${thousands(maxGames)} partidas: A ${pct(r.summary.mean)} (${intervalText(r.summary)})`;
}
