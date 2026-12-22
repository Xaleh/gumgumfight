// Diagnóstico de partidas contra o Bot do Time (depois do D19, docs/plano-bot-competitivo.md, seção 5.1): o replay
// é refeito e, em cada turno do bot, as melhores linhas da busca do turno (e a que ele jogou) passam por quatro
// lentes, para separar por que o bot perdeu:
//
//   - fim do turno: a avaliação no fim do turno do bot, como a busca da partida o vê;
//   - dois turnos: a média nos mundos sorteados do deck provável do oponente, depois do turno simulado dele (a busca
//     do D19, sem ler a mão real);
//   - oráculo: o turno simulado do oponente com a mão, a Vida e o deck reais dele (só o diagnóstico sabe; o bot
//     nunca espia na partida), jogado pelos bots de simulação dos dois lados (o bot se defende com Counter e Blocker,
//     o que o bot heurístico da lente de dois turnos quase não faz);
//   - partidas simuladas: a partida jogada até o fim, a partir do fim da linha, pelos bots dos dois lados, com as
//     cartas reais na ordem real. É a chance de vitória da linha e o que decide qual linha era a melhor.
//
// Se a linha que mais ganha não é a que o bot jogou, a lente que já a preferia diz o que faltou: olhar à frente
// (dois turnos), saber a mão (só o oráculo) ou avaliar a posição (nenhuma lente a acha). As respostas do oponente
// dentro do turno do bot (Counter, bloqueio) são as do bot de simulação em todas as linhas, a jogada feita incluída,
// para as linhas ficarem comparáveis; o que de fato aconteceu aparece na chance do começo do turno seguinte.

import {
  actingPlayer,
  type Action,
  actionFromView,
  applyAction,
  type BotLevel,
  botPlannerOptions,
  type CardData,
  chooseBotAction,
  createGame,
  type DeckGuess,
  deckGuessFrom,
  type DeckList,
  type DeckProfile,
  evaluate,
  type GameConfig,
  type GameState,
  identityAliases,
  lookaheadSamples,
  opponent,
  type PlannerOptions,
  type PlayerId,
  resetPlanner,
  turnLines,
  viewFor,
} from '@gumgum/engine';
import { reguaDeck, seeded } from '../regua/core';
import { describePlay, type ReplayFileInput, replayAttempts } from '../team/trace';

export interface DiagnoseOptions {
  /** Linhas da busca do turno comparadas em cada turno do bot (além da jogada feita, se ela não estiver entre elas). */
  lines: number;
  /** Mundos sorteados da lente de dois turnos. */
  worlds: number;
  /** Partidas simuladas até o fim a partir de cada linha (0 desliga a lente, que é a mais cara). */
  rollouts: number;
  /** O nível dos bots das partidas simuladas e das respostas do oponente dentro do turno. */
  rolloutLevel: Exclude<BotLevel, 'easy'>;
  /** Teto de simulações da busca desses bots. */
  rolloutSims: number;
  /** Teto de simulações da busca do Bot do Time (o da régua). */
  botSims: number;
  /** Diferença mínima na chance de vitória (0 a 1) para o turno contar como decisivo. */
  gap: number;
  seed: number;
}

export const DEFAULT_DIAGNOSE: DiagnoseOptions = { lines: 4, worlds: 6, rollouts: 8, rolloutLevel: 'normal', rolloutSims: 300, botSims: 800, gap: 0.35, seed: 100 };

/** Um deck de `data/decks/meta`, com o perfil, se houver. */
export interface MetaDeck {
  id: string;
  list: DeckList;
  profile: DeckProfile | null;
}

export interface LineReport {
  /** As jogadas do bot na linha, por extenso. */
  text: string;
  /** É a linha que o bot jogou na partida. */
  played: boolean;
  /** Posição na busca do turno de hoje (0 = a que o bot escolheria); null se a jogada feita não está entre elas. */
  rank: number | null;
  /** A nota da busca do turno (null para a jogada feita fora das linhas da busca). */
  search: number | null;
  /** Lente "fim do turno": a avaliação no fim do turno do bot, na visão dele. */
  turnEnd: number;
  /** Lente "dois turnos": a média nos mundos sorteados (null sem deck provável com as cartas). */
  twoTurns: number | null;
  /** Em quantos mundos o oponente simulado vence no turno dele. */
  twoTurnsLost: number | null;
  /** Lente "oráculo": a avaliação depois do turno simulado do oponente com as cartas reais. */
  oracle: number;
  /** Chance de vitória nas partidas simuladas (0 a 1; null sem partidas simuladas). */
  win: number | null;
  /** Uma jogada da linha não valia mais na partida real (uma carta escondida diferente): o resto do turno é do bot de simulação. */
  diverged: boolean;
}

/**
 * - `igual`: nenhuma linha ganha da jogada feita com folga nas partidas simuladas;
 * - `versao`: a busca de hoje já prefere a linha que mais ganha (o bot da partida era outra versão, ou o desempate);
 * - `olhar`: só a lente de dois turnos a prefere (faltou olhar à frente);
 * - `mao`: só o oráculo a prefere (faltou saber a mão do oponente);
 * - `avaliacao`: nenhuma lente a prefere (a avaliação da posição, ou um plano mais longo que dois turnos).
 */
export type Verdict = 'igual' | 'versao' | 'olhar' | 'mao' | 'avaliacao';

export interface TurnReport {
  turn: number;
  /** Chance de vitória do bot no começo do turno (partidas simuladas a partir da posição real). */
  start: number | null;
  lines: LineReport[];
  /** A linha preferida por cada lente (índice em `lines`). */
  picks: { search: number; twoTurns: number | null; oracle: number; rollouts: number | null };
  verdict: Verdict;
  /** Chance da melhor linha menos a da jogada feita. */
  gap: number;
}

export interface GameReport {
  file: string;
  botSeat: PlayerId;
  names: [string, string];
  leaders: [string, string];
  winner: PlayerId | null;
  turns: number;
  /** De onde veio o deck provável que o bot deduz do Líder do oponente. */
  guessSource: string | null;
  /** O perfil do deck do bot (id do deck do meta), se houver. */
  profile: string | null;
  bot: TurnReport[];
  error?: string;
}

const base = (id: string) => id.split('_')[0];
const MAX_ACTIONS = 4000;
/** A avaliação de uma partida perdida é -1e7 (`evaluate`); daqui para baixo, o oponente venceu. */
export const LOST = 1e6;

/** O assento do bot: o informado, senão o lado chamado "Bot" (a mesa do navegador), senão o 1. */
export function botSeatOf(file: ReplayFileInput, given?: PlayerId): PlayerId {
  if (given !== undefined) return given;
  const i = (file.names ?? []).findIndex((n) => /^bot\b/i.test(n.trim()));
  return i === 0 || i === 1 ? i : 1;
}

/** Refaz o replay até o fim; null se nenhuma forma de refazê-lo vai até o fim. */
export function rebuild(file: ReplayFileInput, cards: CardData[]): { config: GameConfig; actions: Action[] } | null {
  for (const attempt of replayAttempts(file, cards) ?? []) {
    try {
      let s = createGame(attempt.config);
      for (const a of attempt.actions) s = applyAction(s, a);
      return attempt;
    } catch {
      // A próxima forma (o roteiro convertido).
    }
  }
  return null;
}

/** Uma ação do bot no estado completo (da visão, ou já real) e a ação real; null se não vale ali. */
function apply(s: GameState, a: Action, real: boolean): { next: GameState; action: Action } | null {
  const action = real ? a : actionFromView(s, identityAliases(s), a);
  if (typeof action === 'string') return null;
  try {
    return { next: applyAction(s, action), action };
  } catch {
    return null;
  }
}

/** Junta "anexa DON!! em X" repetido ("anexa 3 DON!! em X"). */
function joinPlays(texts: string[]): string {
  const out: string[] = [];
  for (const t of texts) {
    const last = out[out.length - 1];
    const m = last?.match(/^anexa (\d+ )?DON!! em (.+)$/);
    if (m && t === `anexa DON!! em ${m[2]}`) out[out.length - 1] = `anexa ${(Number(m[1] ?? 1) || 1) + 1} DON!! em ${m[2]}`;
    else out.push(t);
  }
  return out.join(' → ') || 'encerra o turno';
}

type Policy = (s: GameState, p: PlayerId) => Action;

/** O que o bot de cada lado sabe: o perfil do próprio deck e o deck provável do outro. */
export interface SeatKnowledge {
  profile?: DeckProfile;
  handGuess?: DeckGuess;
}

/**
 * O que cada lado sabe do outro: o deck provável do Líder adversário (o do meta; sem ele, a lista real, avisado)
 * e o perfil do próprio deck, se o deck do meta do Líder tiver um.
 */
export function seatKnowledge(file: ReplayFileInput, cards: CardData[], meta: MetaDeck[]): { seats: [SeatKnowledge, SeatKnowledge]; profileIds: [string | null, string | null] } {
  const metaOf = (leader: string) => meta.find((d) => base(d.list.leader) === base(leader)) ?? null;
  const guessOf = (side: PlayerId): DeckGuess | null => {
    const list = file.decks[side];
    const m = metaOf(list.leader);
    if (m) return reguaDeck(m.id, m.list, m.profile, cards).guess;
    const g = deckGuessFrom(list.leader, list.cards, new Map(cards.map((c) => [c.id, c])), 'lista real (o Líder não está no meta)', true);
    return g.cards.length ? g : null;
  };
  const profileOf = (side: PlayerId) => metaOf(file.decks[side].leader);
  const one = (side: PlayerId): SeatKnowledge => ({ profile: profileOf(side)?.profile ?? undefined, handGuess: guessOf(opponent(side)) ?? undefined });
  const id = (side: PlayerId) => (profileOf(side)?.profile ? profileOf(side)!.id : null);
  return { seats: [one(0), one(1)], profileIds: [id(0), id(1)] };
}

export function diagnoseReplay(fileName: string, file: ReplayFileInput, cards: CardData[], meta: MetaDeck[], opts: DiagnoseOptions = DEFAULT_DIAGNOSE, seat?: PlayerId): GameReport {
  const botSeat = botSeatOf(file, seat);
  const names: [string, string] = [file.names?.[0] ?? 'A', file.names?.[1] ?? 'B'];
  const leaders: [string, string] = [file.decks?.[0]?.leader ?? '?', file.decks?.[1]?.leader ?? '?'];
  const report: GameReport = { file: fileName, botSeat, names, leaders, winner: null, turns: 0, guessSource: null, profile: null, bot: [] };
  const replay = rebuild(file, cards);
  if (!replay) return { ...report, error: 'o replay não refaz com estas cartas (versão do motor ou carta que falta)' };

  const { seats, profileIds } = seatKnowledge(file, cards, meta);
  report.guessSource = seats[botSeat].handGuess?.source ?? null;
  report.profile = profileIds[botSeat];

  /** Os bots de simulação, com o sorteio dado: cada lado com o perfil do próprio deck e o deck provável do outro. */
  const policy = (random: () => number): Policy => (s, p) => {
    const aliases = identityAliases(s);
    const a = chooseBotAction(viewFor(s, p, aliases), p, opts.rolloutLevel, { ...seats[p], random, maxSims: opts.rolloutSims });
    const real = actionFromView(s, aliases, a);
    if (typeof real === 'string') throw new Error(real);
    return real;
  };

  /** Chance de vitória do bot: partidas simuladas até o fim a partir de `s`. */
  const winChance = (s: GameState, salt: number): number | null => {
    if (opts.rollouts <= 0) return null;
    if (s.phase === 'gameover') return s.winner === botSeat ? 1 : s.winner === null ? 0.5 : 0;
    let points = 0;
    for (let k = 0; k < opts.rollouts; k++) {
      resetPlanner();
      const play = policy(seeded(opts.seed * 31 + salt * 7919 + k * 104729));
      let t = s;
      try {
        for (let i = 0; i < MAX_ACTIONS && t.phase !== 'gameover'; i++) t = applyAction(t, play(t, actingPlayer(t)!));
      } catch {
        // Uma jogada que o motor recusa encerra a simulação: vale meia, como a partida sem fim.
      }
      points += t.phase !== 'gameover' || t.winner === null ? 0.5 : t.winner === botSeat ? 1 : 0;
    }
    return points / opts.rollouts;
  };

  /**
   * Joga o turno do bot a partir de `s` seguindo `actions` (as jogadas dele: na visão, ou reais para a jogada feita);
   * as respostas do oponente e as escolhas do bot que a linha não traz são do bot de simulação. Para quando o turno do
   * bot acaba. Uma escolha da linha sobre carta escondida (o topo do deck que a busca sorteou) que não vale com as
   * cartas reais fica para o bot de simulação sem marcar desvio; uma jogada do turno que não vale marca.
   */
  const follow = (s0: GameState, actions: Action[], real: boolean, random: () => number): { end: GameState; texts: string[]; diverged: boolean } => {
    const play = policy(random);
    const queue = [...actions];
    const texts: string[] = [];
    let diverged = false;
    let s = s0;
    for (let i = 0; i < MAX_ACTIONS && s.phase !== 'gameover' && s.activePlayer === botSeat; i++) {
      const p = actingPlayer(s);
      if (p === null) break;
      if (p !== botSeat) {
        s = applyAction(s, play(s, p));
        continue;
      }
      let action: Action | null = null;
      while (queue.length && !action) {
        const done = apply(s, queue[0], real);
        if (done) {
          action = done.action;
          queue.shift();
          break;
        }
        // Escolha pendente que a linha não acerta: o bot de simulação escolhe e a linha segue.
        if (s.pending) {
          if (queue[0].type === 'choose' || queue[0].type === 'answer' || queue[0].type === 'option') queue.shift();
          break;
        }
        // Na partida real a jogada não vale (outra carta saiu do deck, outro alvo): segue sem ela.
        queue.shift();
        diverged = true;
      }
      // Sem nada pendente e sem jogada na fila, o turno acaba.
      action ??= s.pending ? play(s, p) : ({ type: 'endTurn', player: botSeat } as Action);
      const t = describePlay(s, action);
      if (t && !(action.type === 'endTurn' && texts.length)) texts.push(t);
      s = applyAction(s, action);
    }
    return { end: s, texts, diverged };
  };

  /** O turno seguinte do oponente, com os bots de simulação dos dois lados (o bot se defende como na régua). */
  const opponentTurn = (s0: GameState, random: () => number): GameState => {
    const play = policy(random);
    let s = s0;
    for (let i = 0; i < MAX_ACTIONS && s.phase !== 'gameover'; i++) {
      if (s.activePlayer === botSeat && s.phase === 'main' && !s.pending) break;
      const p = actingPlayer(s);
      if (p === null) break;
      try {
        s = applyAction(s, play(s, p));
      } catch {
        break;
      }
    }
    return s;
  };

  const diagnoseTurn = (full: GameState, played: Action[]): TurnReport => {
    const random = seeded(opts.seed * 7919 + full.turn * 104729 + 1);
    resetPlanner();
    const view = viewFor(full, botSeat, identityAliases(full));
    const planner: PlannerOptions = botPlannerOptions(view, botSeat, 'team', { ...seats[botSeat], random, maxSims: opts.botSims });
    const found = turnLines(view, botSeat, planner, opts.lines);
    const searched = (found?.lines ?? []).map((l, rank) => ({ actions: l.actions, rank: rank as number | null, search: Math.round(l.score) as number | null, played: false, real: false }));
    const all = [{ actions: played, rank: null, search: null, played: true, real: true }, ...searched];
    // As respostas do oponente saem do mesmo sorteio em todas as linhas, para a comparação ser justa.
    const runs = all.map((c) => ({ c, f: follow(full, c.actions, c.real, seeded(opts.seed + full.turn * 131)) }));
    // Linhas com as mesmas jogadas são uma só (a busca às vezes só troca a ordem): a jogada feita leva a marca da
    // busca se a busca a acha.
    const kept: typeof runs = [];
    for (const r of runs) {
      const key = r.f.texts.join(' → ');
      const twin = kept.find((k) => k.f.texts.join(' → ') === key);
      if (!twin) kept.push(r);
      else if (twin.c.rank === null || (r.c.rank !== null && r.c.rank < twin.c.rank)) Object.assign(twin.c, { rank: r.c.rank, search: r.c.search });
    }
    kept.sort((a, b) => (a.c.rank ?? Infinity) - (b.c.rank ?? Infinity));
    const candidates = kept.map((k) => k.c);
    const followed = kept.map((k) => k.f);

    const weights = found?.weights ?? planner.weights;
    const quiet = { ...planner.weights, threat: 0, threatHit: 0, lethal: 0 };
    const views = followed.map((f) => viewFor(f.end, botSeat, identityAliases(f.end)));
    const guess = seats[botSeat].handGuess;
    const samples = guess?.defs
      ? lookaheadSamples(
          views.map((end) => ({ end, adjust: 0 })),
          botSeat,
          guess,
          planner.weights,
          { lines: views.length, worlds: opts.worlds },
          random,
        )
      : null;
    const lines: LineReport[] = candidates.map((c, i) => {
      const end = followed[i].end;
      return {
        text: joinPlays(followed[i].texts),
        played: c.played,
        rank: c.rank,
        search: c.search,
        turnEnd: Math.round(evaluate(views[i], botSeat, weights)),
        twoTurns: samples ? Math.round(samples[i].reduce((n, x) => n + x, 0) / samples[i].length) : null,
        twoTurnsLost: samples ? samples[i].filter((x) => x <= -LOST).length : null,
        oracle: Math.round(evaluate(opponentTurn(end, seeded(opts.seed + full.turn * 137)), botSeat, quiet)),
        win: winChance(end, full.turn * 10 + i),
        diverged: followed[i].diverged,
      };
    });

    const argmax = (value: (l: LineReport) => number | null): number | null => {
      let best: number | null = null;
      lines.forEach((l, i) => {
        const v = value(l);
        if (v === null) return;
        if (best === null || v > value(lines[best])!) best = i;
      });
      return best;
    };
    const playedAt = lines.findIndex((l) => l.played);
    const searchPick = lines.findIndex((l) => l.rank === 0);
    // Entre linhas com a mesma chance, fica a jogada feita (não há o que corrigir) e depois a da busca.
    const order = [playedAt, searchPick, ...lines.map((_, i) => i)].filter((i, k, all) => i >= 0 && all.indexOf(i) === k);
    let rolloutPick: number | null = null;
    if (opts.rollouts > 0) for (const i of order) if (rolloutPick === null || lines[i].win! > lines[rolloutPick].win!) rolloutPick = i;
    const picks = { search: searchPick >= 0 ? searchPick : playedAt, twoTurns: argmax((l) => l.twoTurns), oracle: argmax((l) => l.oracle)!, rollouts: rolloutPick };
    const gap = rolloutPick === null ? 0 : lines[rolloutPick].win! - lines[playedAt].win!;
    let verdict: Verdict = 'igual';
    if (rolloutPick !== null && rolloutPick !== playedAt && gap >= opts.gap) {
      if (picks.search === rolloutPick) verdict = 'versao';
      else if (picks.twoTurns === rolloutPick) verdict = 'olhar';
      else if (picks.oracle === rolloutPick) verdict = 'mao';
      else verdict = 'avaliacao';
    }
    return { turn: full.turn, start: winChance(full, full.turn * 10 + 9), lines, picks, verdict, gap };
  };

  let s = createGame(replay.config);
  let last = -1;
  for (let i = 0; i < replay.actions.length && s.phase !== 'gameover'; i++) {
    const a = replay.actions[i];
    if (s.phase === 'main' && s.activePlayer === botSeat && !s.pending && a.player === botSeat && s.turn !== last) {
      last = s.turn;
      // A jogada feita: as ações do bot até o fim do turno dele.
      const played: Action[] = [];
      let t = s;
      for (let j = i; j < replay.actions.length && t.phase !== 'gameover' && t.activePlayer === botSeat; j++) {
        if (replay.actions[j].player === botSeat) played.push(replay.actions[j]);
        t = applyAction(t, replay.actions[j]);
      }
      report.bot.push(diagnoseTurn(s, played));
    }
    s = applyAction(s, a);
  }
  report.winner = s.phase === 'gameover' ? s.winner : null;
  report.turns = s.turn;
  return report;
}
