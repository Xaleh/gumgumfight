// A estatística da régua do bot (docs/plano-bot-competitivo.md, seção 4.1).
//
// A unidade é o quarteto: quatro partidas com a mesma semente e os mesmos dois decks, em que as versões A e B trocam
// de lugar e cada lugar começa uma vez. A nota do quarteto é a fração dos pontos de A (vitória 1, partida sem fim
// 0,5), de 0 a 1. As partidas de um quarteto não são independentes (é esse o ganho do pareamento), então a média e
// o intervalo saem das notas dos quartetos, não das partidas.

/** A versão que a régua aponta como melhor; `igual`: nenhuma das duas é 5 pontos melhor; `inconclusivo`: não deu para dizer. */
export type Verdict = 'A' | 'B' | 'igual' | 'inconclusivo';

export interface Summary {
  /** Quartetos. */
  n: number;
  /** Fração dos pontos de A (0 a 1). */
  mean: number;
  /** Erro padrão da média. */
  se: number;
  /** Intervalo de 95% da média. */
  low: number;
  high: number;
}

const Z95 = 1.96;

export function variance(scores: number[]): number {
  const n = scores.length;
  if (n < 2) return 0;
  const mean = scores.reduce((a, b) => a + b, 0) / n;
  return scores.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
}

export function summarize(scores: number[]): Summary {
  const n = scores.length;
  if (!n) return { n: 0, mean: 0.5, se: 0, low: 0, high: 1 };
  const mean = scores.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { n, mean, se: 0, low: 0, high: 1 };
  const se = Math.sqrt(variance(scores) / n);
  return { n, mean, se, low: Math.max(0, mean - Z95 * se), high: Math.min(1, mean + Z95 * se) };
}

/** A hipótese nula e a alternativa do teste sequencial: "A empata" contra "A ganha 55%". */
export const P0 = 0.5;
export const P1 = 0.55;
/** Erros do teste: 5% de apontar uma versão melhor quando empatam, 5% de não ver uma diferença de 5 pontos. */
const ALPHA = 0.05;
const BETA = 0.05;
const UPPER = Math.log((1 - BETA) / ALPHA);
const LOWER = Math.log(BETA / (1 - ALPHA));
/**
 * Piso da variância das notas no teste: uma série de quartetos todos iguais (a mesma versão dos dois lados dá
 * sempre 0,5) teria variância zero. O piso equivale a um desvio de 5 pontos por quarteto.
 */
const MIN_VARIANCE = 0.0025;

/**
 * A razão de verossimilhança (em log) de "a média é p1" contra "a média é p0", com as notas tratadas como normais de
 * variância estimada (o teste sequencial generalizado que os motores de xadrez usam para aprovar uma versão).
 */
export function llr(scores: number[], p0 = P0, p1 = P1): number {
  const n = scores.length;
  if (n < 2) return 0;
  const mean = scores.reduce((a, b) => a + b, 0) / n;
  const v = Math.max(variance(scores), MIN_VARIANCE);
  return (n * (p1 - p0) * (2 * mean - p0 - p1)) / (2 * v);
}

/**
 * O teste sequencial, olhado a cada quarteto: devolve o veredito quando a série já decidiu, senão null (continua).
 * São dois testes de um lado só, um para cada versão: `A` ou `B` quando um deles aceita "ganha 55%"; `igual` quando
 * os dois aceitam "não ganha 55%".
 */
export function sequential(scores: number[], minQuartets: number): Verdict | null {
  if (scores.length < Math.max(2, minQuartets)) return null;
  const forA = llr(scores);
  const forB = llr(scores.map((s) => 1 - s));
  if (forA >= UPPER) return 'A';
  if (forB >= UPPER) return 'B';
  if (forA <= LOWER && forB <= LOWER) return 'igual';
  return null;
}

/** O veredito de uma série que chegou ao teto sem o teste decidir: pelo intervalo de 95%. */
export function byInterval(scores: number[]): Verdict {
  const s = summarize(scores);
  if (s.n < 2) return 'inconclusivo';
  if (s.low > P0) return 'A';
  if (s.high < P0) return 'B';
  // O intervalo contém o empate. Se ele cabe todo entre 45% e 55%, nenhuma versão é 5 pontos melhor.
  if (s.low > 1 - P1 && s.high < P1) return 'igual';
  return 'inconclusivo';
}
