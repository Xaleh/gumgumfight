// As decisões de defesa do bot nas partidas de gente (D20): refaz o replay e, em cada pergunta ao bot no turno do
// oponente (Counter, bloqueio, habilidade de campo como a do Newgate e a da Linlin), pergunta ao Bot do Time de
// hoje o que ele faria na mesma posição e compara com o que o bot fez na partida. A partida continua pelo que
// aconteceu de verdade: cada posição é a real.
//
// É a medida das posições de gente da fase 2b (`docs/plano-bot-competitivo.md`, seção 5a): uma mudança no bot
// diz aqui quantas decisões mudou e em que direção, antes da régua.

import {
  type Action,
  actionFromView,
  applyAction,
  type BotWeights,
  type CardData,
  cardDef,
  chooseBotAction,
  counterOptions,
  counterValue,
  createGame,
  eventCounterPower,
  type GameState,
  getPower,
  identityAliases,
  type PlayerId,
  resetPlanner,
  TEAM_WEIGHTS,
  viewFor,
} from '@gumgum/engine';
import { seeded } from '../regua/core';
import { describePlay, type ReplayFileInput } from '../team/trace';
import { botSeatOf, type MetaDeck, rebuild, seatKnowledge } from './core';

export interface DefenseOptions {
  /** Teto de simulações por decisão do bot de hoje (como na régua). */
  sims: number;
  seed: number;
  /** Pesos por cima dos do Bot do Time de hoje (`--pesos`), para medir uma mudança de peso nas posições de gente. */
  weights?: Partial<BotWeights>;
}

export const DEFAULT_DEFENSE: DefenseOptions = { sims: 800, seed: 100 };

export interface DefenseDecision {
  turn: number;
  /** Vida e mão do bot na pergunta. */
  life: number;
  hand: number;
  /** O tipo da pergunta (counter, block, confirm, option, …). */
  kind: string;
  /** A carta da habilidade que perguntou (Newgate, Linlin…), se houver. */
  source: string | null;
  /** "Monkey.D.Luffy 8000 x Líder 5000", na batalha em curso. */
  battle: string | null;
  /** O ataque é ao Líder. */
  onLeader: boolean;
  /** Primeira pergunta de Counter da batalha (antes de qualquer Counter do bot nela). */
  first: boolean;
  /** Poder que faltava para segurar o ataque, e o Counter que a mão pagava (impresso e Eventos com DON!!). */
  need: number | null;
  counters: number | null;
  played: string;
  now: string;
  changed: boolean;
}

export interface DefenseReport {
  file: string;
  botSeat: PlayerId;
  leaders: [string, string];
  winner: PlayerId | null;
  profile: string | null;
  decisions: DefenseDecision[];
  error?: string;
}

const nameOf = (s: GameState, uid: string) => cardDef(s, uid).name;

/** Texto de uma resposta, com a carta da habilidade quando a pergunta é de uma. */
function text(s: GameState, a: Action): string {
  return describePlay(s, a) ?? a.type;
}

export function defenseReplay(fileName: string, file: ReplayFileInput, cards: CardData[], meta: MetaDeck[], opts: DefenseOptions = DEFAULT_DEFENSE, seat?: PlayerId): DefenseReport {
  const botSeat = botSeatOf(file, seat);
  const leaders: [string, string] = [file.decks?.[0]?.leader ?? '?', file.decks?.[1]?.leader ?? '?'];
  const report: DefenseReport = { file: fileName, botSeat, leaders, winner: null, profile: null, decisions: [] };
  const replay = rebuild(file, cards);
  if (!replay) return { ...report, error: 'o replay não refaz com estas cartas (versão do motor ou carta que falta)' };
  const { seats, profileIds } = seatKnowledge(file, cards, meta);
  report.profile = profileIds[botSeat];

  let s: GameState = createGame(replay.config);
  let attacks = 0;
  let battleSeen = -1;
  let countered = false;
  for (const [i, a] of replay.actions.entries()) {
    if (a.type === 'attack') attacks++;
    const p = s.pending;
    // A preparação (quem começa, mulligan) não é defesa.
    if (p && p.player === botSeat && s.activePlayer !== botSeat && s.phase !== 'gameover' && p.kind !== 'mulligan' && p.kind !== 'chooseFirst') {
      if (battleSeen !== attacks) {
        battleSeen = attacks;
        countered = false;
      }
      const ps = s.players[botSeat];
      const b = s.battle;
      const onLeader = Boolean(b && b.target === ps.leader.uid);
      let need: number | null = null;
      let counters: number | null = null;
      if (b && p.kind === 'counter') {
        need = Math.max(0, getPower(s, b.attacker) - getPower(s, b.target) + 1000);
        counters = counterOptions(s, botSeat).reduce((n, u) => n + (counterValue(s, u) || Math.max(0, eventCounterPower(s, u))), 0);
      }
      resetPlanner();
      const aliases = identityAliases(s);
      const choice = chooseBotAction(viewFor(s, botSeat, aliases), botSeat, 'team', { ...seats[botSeat], random: seeded(opts.seed + i), maxSims: opts.sims, ...(opts.weights ? { weights: { ...TEAM_WEIGHTS, ...opts.weights } } : {}) });
      const real = actionFromView(s, aliases, choice);
      const played = text(s, a);
      const now = typeof real === 'string' ? `(inválida: ${real})` : text(s, real);
      const source = 'source' in p && typeof p.source === 'string' && s.cards[p.source] ? nameOf(s, p.source) : null;
      report.decisions.push({
        turn: s.turn,
        life: ps.life.length,
        hand: ps.hand.length,
        kind: p.kind,
        source,
        battle: b ? `${nameOf(s, b.attacker)} ${getPower(s, b.attacker)} x ${b.target === ps.leader.uid ? 'Líder' : nameOf(s, b.target)} ${getPower(s, b.target)}` : null,
        onLeader,
        first: p.kind === 'counter' && !countered,
        need,
        counters,
        played,
        now,
        changed: played !== now,
      });
      if (p.kind === 'counter' && a.type === 'counter') countered = true;
    }
    s = applyAction(s, a);
  }
  report.winner = s.phase === 'gameover' ? (s.winner ?? null) : null;
  return report;
}

/** Os números da defesa ao Líder com Vida: a primeira pergunta de Counter de cada ataque que a mão segurava. */
export interface DefenseSummary {
  decisions: number;
  changed: number;
  /** Ataques ao Líder com 1 de Vida ou mais em que o Counter da mão bastava. */
  coverable: number;
  /** Desses, quantos o bot segurou com Counter na partida e quantos seguraria hoje. */
  playedDefended: number;
  nowDefended: number;
  /** Perguntas de habilidade de campo (confirm/option com carta) e quantas o bot aceitou na partida e hoje. */
  abilities: number;
  playedYes: number;
  nowYes: number;
}

const yes = (t: string) => t === 'responde sim' || t === 'opção 1';

export function summarize(reports: DefenseReport[]): DefenseSummary {
  const all = reports.flatMap((r) => r.decisions);
  const cover = all.filter((d) => d.kind === 'counter' && d.onLeader && d.first && d.life >= 1 && d.need !== null && d.need > 0 && (d.counters ?? 0) >= d.need);
  const abilities = all.filter((d) => (d.kind === 'confirm' || d.kind === 'option') && d.source);
  return {
    decisions: all.length,
    changed: all.filter((d) => d.changed).length,
    coverable: cover.length,
    playedDefended: cover.filter((d) => d.played.startsWith('Counter')).length,
    nowDefended: cover.filter((d) => d.now.startsWith('Counter')).length,
    abilities: abilities.length,
    playedYes: abilities.filter((d) => yes(d.played)).length,
    nowYes: abilities.filter((d) => yes(d.now)).length,
  };
}

/** O relatório em markdown: o resumo, por habilidade de campo, e as decisões que mudaram. */
export function renderDefense(reports: DefenseReport[], header: string): string {
  const sum = summarize(reports);
  const lines: string[] = [header, ''];
  lines.push('## Resumo', '');
  lines.push('| | Na partida | Bot de hoje |', '|---|---|---|');
  lines.push(`| Ataques ao Líder com Vida em que a mão segurava: segurou com Counter (de ${sum.coverable}) | ${sum.playedDefended} | ${sum.nowDefended} |`);
  lines.push(`| Habilidades de campo oferecidas no turno do oponente: aceitou (de ${sum.abilities}) | ${sum.playedYes} | ${sum.nowYes} |`);
  lines.push('', `Decisões de defesa: ${sum.decisions}; o bot de hoje muda ${sum.changed}.`, '');

  const bySource = new Map<string, { n: number; played: number; now: number }>();
  for (const d of reports.flatMap((r) => r.decisions)) {
    if (!d.source || (d.kind !== 'confirm' && d.kind !== 'option')) continue;
    const k = `${d.source} (${d.kind})`;
    const e = bySource.get(k) ?? { n: 0, played: 0, now: 0 };
    e.n++;
    if (yes(d.played)) e.played++;
    if (yes(d.now)) e.now++;
    bySource.set(k, e);
  }
  if (bySource.size) {
    lines.push('## Habilidades de campo', '', '| Pergunta | Vezes | Aceitou na partida | Aceita hoje |', '|---|---|---|---|');
    for (const [k, e] of [...bySource].sort((x, y) => y[1].n - x[1].n)) lines.push(`| ${k} | ${e.n} | ${e.played} | ${e.now} |`);
    lines.push('');
  }

  lines.push('## Decisões que mudaram', '');
  for (const r of reports) {
    if (r.error) {
      lines.push(`- ${r.file}: ${r.error}`);
      continue;
    }
    const changed = r.decisions.filter((d) => d.changed);
    if (!changed.length) continue;
    lines.push(`### ${r.file}`, '');
    for (const d of changed) {
      const what = d.battle ? `${d.battle}${d.need !== null ? ` (faltava ${d.need}, Counter na mão ${d.counters})` : ''}` : (d.source ?? d.kind);
      lines.push(`- T${d.turn}, Vida ${d.life}, mão ${d.hand}, ${d.kind}${d.source ? ` (${d.source})` : ''}: ${what}. Na partida: ${d.played}; hoje: ${d.now}.`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
