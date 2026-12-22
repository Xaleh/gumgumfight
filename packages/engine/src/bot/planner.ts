// Bot com busca: simula as próprias jogadas com `applyAction` e escolhe pela função de avaliação
// (`evaluate.ts`). Decide pela visão do jogador (`viewFor`), como no servidor: as cartas que ele não
// vê chegam como `?` e são simuladas como cartas sem efeito.
//
// - Fase principal: busca em feixe sobre as ações do turno (jogar, ativar, anexar DON!!, atacar) até o
//   fim do turno; cada linha é pontuada pela avaliação depois do `endTurn`, ajustada pela chance de Counter
//   nos ataques (a mão do oponente é escondida: a chance é estimada pelo tamanho dela e pela margem).
// - Escolhas pendentes (bloquear, Counter, carta da Vida, "pagar X?", opções, alvos): cada resposta
//   possível é simulada até a próxima decisão e comparada pela avaliação.
// - O oponente, dentro da simulação, bloqueia do jeito que mais prejudica o bot, nunca usa Counter
//   (não dá para simular uma mão escondida) e responde às outras perguntas de forma neutra.
// - A linha escolhida fica guardada: enquanto a partida seguir o previsto (o oponente não usou
//   Counter, nenhum efeito surpreendeu), as próximas decisões saem do plano sem nova busca.
// - O próprio deck: a visão esconde a ordem, não a composição (`unseen`). Antes de simular, o bot sorteia
//   um deck com essa composição, para os efeitos que leem o topo ("reveal 1 card from the top of your
//   deck; if it is X, draw 2") valerem o que valem em vez de nada. Nas perguntas pagas ("pagar o custo?")
//   e nas escolhas de opção, a resposta final sai da média de vários sorteios: valor esperado, e não o
//   resultado de um deck só.
//
// Quem chama decide o nível: `easy` é o bot heurístico (`simple.ts`), `normal` olha uma jogada à
// frente, `hard` planeja o turno inteiro. `team` (o Bot do Time) é o `hard` com mais relógio e feixe e,
// quando o deck tem perfil (`profile.ts`), com os pesos e o conhecimento do deck na avaliação.

import { legalActions } from '../actions';
import { applyAction, cardDef, counterValue, getPower, locate, opponent, playCost } from '../engine';
import type { Action, GameState, Pending, PlayerId } from '../types';
import { HIDDEN_CARD } from '../view';
import { DEFAULT_WEIGHTS, evaluate, evaluateTerms, handCardValue, hasDiscardOutlet, levelWeights, type Weights } from './evaluate';
import { counterChance, counterEventPowerOf, type DeckGuess, handModel } from './handguess';
import { type LookaheadOptions, lookaheadSamples, pickLine } from './lookahead';
import { type BotPersonality, personalityWeights, SIMPLE_STYLES } from './personality';
import { type DeckProfile, keepHand, opponentLeader, profileWeights } from './profile';
import { chooseBotAction as simpleBot } from './simple';

export type BotLevel = 'easy' | 'normal' | 'hard' | 'team';

export const BOT_LEVELS: BotLevel[] = ['easy', 'normal', 'hard', 'team'];
export const isBotLevel = (v: unknown): v is BotLevel => BOT_LEVELS.includes(v as BotLevel);

export interface PlannerOptions {
  /** Linhas mantidas a cada passo da busca em feixe. */
  beamWidth: number;
  /** Ações por turno consideradas (profundidade da busca). */
  maxDepth: number;
  /** Teto de tempo da busca por decisão (ms). Estourado, vale a melhor linha completa até ali. */
  timeBudgetMs: number;
  /** Respostas possíveis por escolha pendente simuladas (as demais ficam de fora). */
  maxChoices: number;
  weights: Weights;
  /** Desempate aleatório (0 a 1): sem ele o bot repete sempre a mesma jogada. */
  random: () => number;
  /** Relógio (para os testes). */
  now: () => number;
  /**
   * Teto de simulações da busca do turno. Com ele o relógio não vale: a busca para pela conta, e a mesma posição com o
   * mesmo sorteio dá a mesma jogada em qualquer máquina (a régua do bot, docs/plano-bot-competitivo.md, seção 4.1).
   */
  maxSims?: number;
  /** Uma busca do turno terminou: quantas simulações fez e se o teto (ou o relógio) a cortou. */
  onSearch?: (sims: number, cut: boolean) => void;
  /** A busca de dois turnos decidiu: a linha escolhida (0 = a melhor do turno) entre `lines` comparadas. */
  onLookahead?: (pick: number, lines: number) => void;
  /** Depuração: recebe cada candidata avaliada numa escolha pendente e a linha escolhida na fase principal. */
  onDecision?: (info: string, depth: number) => void;
  /** Perfil do próprio deck (Bot do Time): os pesos saem dele em `chooseBotAction`; o mulligan o lê aqui. */
  profile?: DeckProfile;
  /**
   * O deck provável do Líder adversário (`handguess.ts`): em `chooseBotAction` vira a mão provável dele
   * (`weights.oppHand`), que o risco de Counter e a ameaça do próximo ataque leem. Só vale se o Líder bate.
   */
  handGuess?: DeckGuess;
  /**
   * Personalidade (`personality.ts`): nos níveis com busca, os pesos dela entram por cima de `weights`; no fácil, os
   * limiares do bot heurístico. O Bot do Time (com perfil) a ignora.
   */
  personality?: BotPersonality;
  /** Painel do treinador: recebe a explicação de cada decisão de verdade (a linha ou a resposta escolhida, a nota e os termos). */
  explain?: (e: BotExplanation) => void;
  /**
   * Busca de dois turnos (`lookahead.ts`, D19): as melhores linhas do turno passam pela simulação do turno do oponente
   * em mundos sorteados do deck provável dele. Só vale com `handGuess` com as definições das cartas (`defs`).
   */
  lookahead?: LookaheadOptions;
}

/** A explicação de uma decisão do bot, para o painel do treinador (as ações estão nos uids da visão). */
export interface BotExplanation {
  /** `turn`: a linha da fase principal; `pending`: a resposta a uma escolha pendente. */
  kind: 'turn' | 'pending';
  turn: number;
  /** A linha escolhida (até o `endTurn`) ou a resposta. */
  actions: Action[];
  score: number;
  /** Os termos da avaliação que mais mudaram entre a posição de agora e o fim da linha (os maiores em módulo). */
  terms: Array<{ key: string; delta: number }>;
  /** As outras linhas (ou respostas) consideradas, da melhor para a pior, com a nota. */
  alternatives: Array<{ actions: Action[]; score: number }>;
}

/** Os termos que mais mudaram de `before` para `after` (até `n`, em ordem de módulo). */
function termDeltas(before: GameState, after: GameState, player: PlayerId, w: Weights, n = 4): BotExplanation['terms'] {
  const a = evaluateTerms(before, player, w);
  const b = evaluateTerms(after, player, w);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys]
    .map((key) => ({ key, delta: Math.round((b[key] ?? 0) - (a[key] ?? 0)) }))
    .filter((d) => Math.abs(d.delta) >= 50)
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
    .slice(0, n);
}

export const LEVELS: Record<Exclude<BotLevel, 'easy'>, Pick<PlannerOptions, 'beamWidth' | 'maxDepth' | 'timeBudgetMs' | 'maxChoices'>> = {
  normal: { beamWidth: 1, maxDepth: 1, timeBudgetMs: 80, maxChoices: 6 },
  hard: { beamWidth: 6, maxDepth: 16, timeBudgetMs: 250, maxChoices: 10 },
  // Mais feixe e relógio que o `hard`: no servidor só o Time joga contra ele (docs/plano-bot-time.md).
  team: { beamWidth: 8, maxDepth: 20, timeBudgetMs: 600, maxChoices: 12 },
};

export function plannerOptions(level: Exclude<BotLevel, 'easy'>, over: Partial<PlannerOptions> = {}): PlannerOptions {
  return { ...LEVELS[level], weights: levelWeights(level), random: Math.random, now: Date.now, ...over };
}

/** Custo fixo por ação numa linha: entre linhas iguais, a mais curta ganha (evita ativações inúteis). */
const ACTION_COST = 30;
/** Amplitude do desempate aleatório (abaixo do custo por ação e de qualquer termo da avaliação). */
const NOISE = 20;
/** Teto de passos de resolução automática numa simulação (efeitos em cadeia). */
const MAX_STEPS = 60;
/** Filhos por jogada (variantes de DON!! do mesmo ataque) que entram no feixe a cada passo. */
const SIBLINGS = 2;
/**
 * Sorteios do próprio deck numa pergunta paga ou escolha de opção decidida de verdade (não dentro de uma
 * simulação): a resposta sai da média. Dois bastam para ver se o deck pesa na decisão; se os dois
 * resultados forem iguais, não pesa e os outros sorteios são pulados.
 */
const SAMPLES = 6;

/** Uma decisão do bot dentro de uma linha simulada: a chave do estado em que ela vale e a ação. */
interface Step {
  key: string;
  action: Action;
}

interface Sim {
  state: GameState;
  /** Ajustes que a simulação não representa (chance de Counter do oponente). */
  penalty: number;
  /** As decisões do bot ao longo da simulação (a ação pedida e as respostas às perguntas dela). */
  trace: Step[];
  /** Os acertos no Líder do oponente nesta linha: o Counter que cada um exigiria dele (ver `counterAdjust`). */
  hits: number[];
}

// ---------------------------------------------------------------------------
// Ponto de entrada
// ---------------------------------------------------------------------------

/** Ação do bot no nível pedido (padrão `hard`). */
export function chooseBotAction(state: GameState, player: PlayerId, level: BotLevel = 'hard', over?: Partial<PlannerOptions>): Action {
  const personality = level === 'team' ? undefined : over?.personality;
  if (level === 'easy') return simpleBot(state, player, SIMPLE_STYLES[personality ?? 'balanced']);
  return planAction(state, player, botPlannerOptions(state, player, level, over));
}

/**
 * As opções do planejador como `chooseBotAction` as monta para `player` nesta posição: os pesos do perfil do deck
 * (ou da personalidade) e a mão provável do oponente, deduzida só do que o bot vê.
 */
export function botPlannerOptions(state: GameState, player: PlayerId, level: Exclude<BotLevel, 'easy'>, over?: Partial<PlannerOptions>): PlannerOptions {
  const personality = level === 'team' ? undefined : over?.personality;
  const oppLeader = opponentLeader(state, player);
  let weights = over?.weights ?? levelWeights(level);
  // Com o perfil do deck, os pesos saem dele (arquétipo, ajustes do guia e o confronto com o Líder adversário).
  // Sem perfil, a personalidade escolhida pelo jogador (o Bot do Time não tem: o estilo dele é o do deck).
  if (over?.profile) weights = profileWeights(over.profile, oppLeader, weights);
  else if (personality && personality !== 'balanced') weights = personalityWeights(personality, weights);
  // Com o deck provável do Líder adversário, a mão provável dele, deduzida só do que o bot vê.
  const model = over?.handGuess && over.handGuess.leader === oppLeader ? handModel(state, player, over.handGuess, weights.guessHold) : undefined;
  if (model) weights = { ...weights, oppHand: model };
  return plannerOptions(level, { ...over, weights });
}

export function planAction(full: GameState, player: PlayerId, opts: PlannerOptions): Action {
  // O histórico e o checkpoint do "cancelar" não mudam nenhuma decisão, mas o motor copia o estado
  // inteiro a cada jogada simulada: sem eles, a busca simula o dobro de jogadas no mesmo tempo.
  const view: GameState = { ...full, log: [], checkpoint: undefined };
  const actions = legalActions(view, player);
  if (!actions.length) throw new Error('O bot não tem ações legais.');
  const pending = view.pending;
  // Uma pergunta paga ("descartar 1 carta: revelar o topo…") ou uma escolha de opção pode depender do que
  // há no deck, e o plano guardado veio de um sorteio só: aqui a resposta é decidida de novo, pela média.
  const sampled = pending && pending.player === player && (pending.kind === 'confirm' || pending.kind === 'option');
  if (!sampled) {
    const planned = fromPlan(view, player);
    if (planned) return planned;
  }
  if (pending) {
    // Mulligan e escolha de quem começa não têm o que simular. Quem começa: o segundo (compra na primeira vez e
    // tem 2 DON!! no primeiro turno); nos replays, os melhores colocados dos torneios escolhem jogar primeiro em
    // só 15% das vezes (docs/bot-tempo.md, seção 11).
    // O perfil do deck pode pedir o contrário (`goFirst`): o guia do Law manda começar.
    if (pending.kind === 'chooseFirst') return { type: 'answer', player, yes: opts.profile?.goFirst ?? false };
    // Mulligan: pelo perfil do deck (as cartas que seguram a mão), senão pela regra do bot heurístico.
    if (pending.kind === 'mulligan') return { type: 'mulligan', player, redraw: !keepHand(view, player, opts.profile, (uid) => cardDef(view, uid)) };
    if (pending.kind === 'manual') return simpleBot(view, player);
    const o = defenseOrPlan(view, player, opts);
    if (!sampled) return decidePending(determinize(view, player, opts.random), player, actions, o, 2, true)?.action ?? simpleBot(view, player);
    const chosen = decideSampled(view, player, actions, o) ?? simpleBot(view, player);
    // O plano guardado continua se previa exatamente esta resposta; senão, a próxima decisão replaneja.
    const steps = plans.get(gameKey(view, player));
    if (steps?.length && steps[0].key === stateKey(view, player) && JSON.stringify(steps[0].action) === JSON.stringify(chosen)) savePlan(view, player, steps.slice(1));
    else plans.delete(gameKey(view, player));
    return chosen;
  }
  return planTurn(determinize(view, player, opts.random), player, defenseOrPlan(view, player, opts));
}

// ---------------------------------------------------------------------------
// O próprio deck: sorteio com a composição conhecida
// ---------------------------------------------------------------------------

/**
 * O deck do bot na visão é uma fila de cartas escondidas; a composição (`unseen`: a lista do deck menos o
 * que está à vista) é conhecida. Devolve uma cópia em que cada carta escondida do deck recebe uma carta
 * sorteada dessa composição, sem reposição (a Vida virada para baixo fica escondida: sai do mesmo
 * sorteio, mas o bot não a lê). Sem `unseen` (estado completo, visões antigas), o estado volta como está.
 */
export function determinize(state: GameState, player: PlayerId, random: () => number): GameState {
  const ps = state.players[player];
  const unseen = ps.unseen;
  if (!unseen) return state;
  const hidden = ps.deck.filter((u) => state.cards[u]?.cardId === HIDDEN_CARD);
  if (!hidden.length) return state;
  const pool: string[] = [];
  for (const [id, n] of Object.entries(unseen)) if (state.defs[id]) for (let i = 0; i < n; i++) pool.push(id);
  if (pool.length < hidden.length) return state;
  const cards = { ...state.cards };
  for (const uid of hidden) {
    const i = Math.floor(random() * pool.length);
    const [id] = pool.splice(i, 1);
    cards[uid] = { ...cards[uid], cardId: id };
  }
  return { ...state, cards };
}

/**
 * Resposta a uma pergunta paga ou escolha de opção decidida de verdade: cada candidata é simulada em
 * `SAMPLES` sorteios do próprio deck e vale a média (o valor esperado do efeito, e não o resultado de um
 * deck só). Se os dois primeiros sorteios dão o mesmo resultado para todas as candidatas, o deck não pesa
 * na decisão e os outros são pulados.
 */
function decideSampled(view: GameState, player: PlayerId, legal: Action[], opts: PlannerOptions): Action | undefined {
  const candidates = pendingCandidates(view, player, legal, opts);
  // As escolhas aninhadas dentro de cada sorteio são decididas sem ruído, para dois sorteios iguais darem o mesmo resultado.
  const quiet: PlannerOptions = { ...opts, random: () => 0.5, onDecision: undefined };
  const scores: number[][] = candidates.map(() => []);
  for (let k = 0; k < SAMPLES; k++) {
    const state = determinize(view, player, opts.random);
    candidates.forEach((c, i) => {
      const r = simulate(state, player, c, quiet, 2);
      if (r) scores[i].push(evaluate(r.state, player, opts.weights) + r.penalty);
    });
    // Sem deck escondido (ou sem composição), um sorteio é igual ao outro.
    if (state === view) break;
    if (k === 1 && scores.every((sc) => sc.length !== 2 || Math.abs(sc[0] - sc[1]) < 1)) break;
  }
  let best: Action | undefined;
  let bestScore = -Infinity;
  const scored: Array<{ action: Action; score: number }> = [];
  candidates.forEach((c, i) => {
    const sc = scores[i];
    if (!sc.length) return;
    const score = sc.reduce((a, b) => a + b, 0) / sc.length + opts.random() * NOISE;
    opts.onDecision?.(`candidata ${JSON.stringify(c)}: ${score.toFixed(0)} (média de ${sc.length} sorteio(s))`, 2);
    scored.push({ action: c, score });
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  });
  if (opts.explain && best) {
    const chosen = best;
    opts.explain({
      kind: 'pending',
      turn: view.turn,
      actions: [chosen],
      score: Math.round(bestScore),
      terms: [],
      alternatives: scored.filter((s) => s.action !== chosen).sort((a, b) => b.score - a.score).slice(0, 3).map((o) => ({ actions: [o.action], score: Math.round(o.score) })),
    });
  }
  return best;
}

/**
 * A ameaça do próximo ataque do oponente (`incomingThreat`) só pesa nas decisões do turno dele
 * (Counter, bloqueio, gatilhos). No próprio turno ela deixava o bot passivo — guardando Blockers e
 * cartas na mão em vez de pressionar — e ele perdia mais do que ganhava (medido em auto-jogo; a
 * otimização dos pesos também a levou a quase zero).
 */
function defenseOrPlan(state: GameState, player: PlayerId, opts: PlannerOptions): PlannerOptions {
  if (state.activePlayer !== player) return opts;
  // No próprio turno só o ataque fatal na mesa pesa (`lethalPlan`): deixar o Líder ao alcance de um
  // ataque que a melhor defesa não segura é o erro que qualquer humano castiga.
  return { ...opts, weights: { ...opts.weights, threat: opts.weights.lethalPlan ? 1 : 0, threatHit: 0, lethal: opts.weights.lethalPlan } };
}

// ---------------------------------------------------------------------------
// Resolução automática: responde pelo oponente e pelas escolhas aninhadas do bot
// ---------------------------------------------------------------------------

/**
 * Modelo do oponente dentro da simulação. Bloqueio: a opção que mais prejudica o bot (minimax de
 * um nível). Counter: nunca (a mão dele é escondida; o risco entra em `counterRisk`). O resto: neutro.
 */
function opponentAnswer(state: GameState, me: PlayerId, pending: Pending, opts: PlannerOptions, depth: number): Action {
  const p = pending.player;
  switch (pending.kind) {
    case 'block': {
      if (!pending.options.length) return { type: 'choose', player: p, uids: [] };
      const choices: Action[] = [{ type: 'choose', player: p, uids: [] }, ...pending.options.map((u): Action => ({ type: 'choose', player: p, uids: [u] }))];
      let best: Action = choices[0];
      let worst = Infinity;
      for (const c of choices) {
        const r = simulate(state, me, c, opts, depth);
        const v = r ? evaluate(r.state, me, opts.weights) : Infinity;
        if (v < worst) {
          worst = v;
          best = c;
        }
      }
      return best;
    }
    case 'counter':
      return { type: 'pass', player: p };
    case 'lifeCard':
      return { type: 'answer', player: p, yes: false };
    case 'confirm':
      return { type: 'answer', player: p, yes: !pending.cannot };
    case 'option':
      return { type: 'option', player: p, index: 0 };
    case 'selectTargets':
      return { type: 'choose', player: p, uids: pending.options.slice(0, Math.min(pending.min, pending.max)) };
    case 'manual':
      return { type: 'manualDone', player: p };
    case 'mulligan':
      return { type: 'mulligan', player: p, redraw: false };
    case 'chooseFirst':
      return { type: 'answer', player: p, yes: true };
  }
}

/**
 * Aplica `action` e segue a resolução até a próxima decisão de verdade: a fase principal do bot
 * (sem nada pendente), uma pergunta ao bot que `depth` não cobre mais, ou a vez do oponente. As
 * escolhas aninhadas do bot são decididas pela avaliação enquanto houver `depth`; depois, pelo bot
 * heurístico. Devolve null quando o motor recusa a jogada (a visão não permite simular tudo).
 */
function simulate(state: GameState, me: PlayerId, action: Action, opts: PlannerOptions, depth: number, prior: number[] = []): Sim | null {
  const trace: Step[] = [];
  if (action.player === me) trace.push({ key: stateKey(state, me), action });
  let s: GameState;
  try {
    s = applyAction(state, action);
  } catch {
    return null;
  }
  for (let i = 0; i < MAX_STEPS && s.phase !== 'gameover'; i++) {
    const pending = s.pending;
    if (!pending) break;
    let next: Action;
    if (pending.player !== me) {
      next = opponentAnswer(s, me, pending, opts, depth);
    } else {
      if (pending.kind === 'mulligan' || pending.kind === 'chooseFirst') break;
      const legal = legalActions(s, me);
      const chosen = depth > 0 ? decidePending(s, me, legal, opts, depth - 1) : null;
      if (chosen) {
        trace.push(...chosen.trace);
        s = chosen.state;
        continue;
      }
      next = discardByProfile(s, me, opts) ?? simpleBot(s, me);
      trace.push({ key: stateKey(s, me), action: next });
    }
    try {
      s = applyAction(s, next);
    } catch {
      return null;
    }
  }
  let penalty = 0;
  let hits = prior;
  if (action.type === 'attack' && action.player === me) {
    penalty += counterAdjust(state, s, me, action, opts.weights, prior);
    const opp = state.players[opponent(me)];
    if (action.target === opp.leader.uid && (s.phase === 'gameover' || s.players[opp.id].life.length < opp.life.length)) {
      hits = [...prior, getPower(state, action.attacker) - getPower(state, action.target) + 1000];
    }
  }
  return { state: s, penalty, trace, hits };
}

/**
 * Bot do Time: o descarte da própria mão no fundo de uma linha simulada (o custo de um efeito, depois do "sim"),
 * onde a simulação já não abre candidatas e quem respondia era o bot heurístico, que descarta a carta mais barata
 * sem olhar o perfil. Com perfil, saem as cartas que valem menos na mão pela avaliação (papel, carta guardada,
 * Counter, combustível): a Bonney de 5 do Law deixa de ser o descarte do Lucky.Roux. Sem perfil, null (vale o
 * bot heurístico, como antes).
 */
function discardByProfile(state: GameState, me: PlayerId, opts: PlannerOptions): Action | null {
  const pending = state.pending;
  if (!opts.profile || pending?.kind !== 'selectTargets' || pending.intent !== 'discard') return null;
  const ps = state.players[me];
  if (!pending.options.length || !pending.options.every((u) => ps.hand.includes(u))) return null;
  const floor = hasDiscardOutlet(state, ps) ? opts.weights.handFuel : 0;
  const value = (u: string) => handCardValue(state, opts.weights, ps, u, opts.weights.handCard, floor);
  const uids = [...pending.options].sort((a, b) => value(a) - value(b)).slice(0, Math.max(1, pending.min));
  return { type: 'choose', player: me, uids };
}

// ---------------------------------------------------------------------------
// Risco de Counter (a mão do oponente é escondida)
// ---------------------------------------------------------------------------

/**
 * Probabilidade de o oponente conseguir somar `need` de Counter com `hand` cartas escondidas: cada
 * carta tem Counter com chance `counterCard` (+2000 com `counterBig`), e as cartas somam.
 */
export function counterAbility(hand: number, need: number, w: Weights = DEFAULT_WEIGHTS): number {
  if (need <= 0) return 1;
  if (hand <= 0) return 0;
  const steps = Math.ceil(need / 1000);
  const p2 = Math.min(1, Math.max(0, w.counterBig));
  const p1 = Math.min(1 - p2, Math.max(0, w.counterCard - p2));
  const p0 = 1 - p1 - p2;
  // dist[s] = chance de as cartas vistas somarem s mil (s = steps vale "steps ou mais").
  let dist = new Float64Array(steps + 1);
  dist[0] = 1;
  for (let c = 0; c < hand; c++) {
    const next = new Float64Array(steps + 1);
    for (let i = 0; i <= steps; i++) {
      if (!dist[i]) continue;
      next[i] += dist[i] * p0;
      next[Math.min(steps, i + 1)] += dist[i] * p1;
      next[Math.min(steps, i + 2)] += dist[i] * p2;
    }
    dist = next;
  }
  return dist[steps];
}

/**
 * Chance de o oponente somar `need` de Counter com a mão de `state`, sem as `less` cartas escondidas mais novas
 * (as que os acertos seguintes da linha lhe dariam). Com a mão provável (`weights.oppHand`), as cartas reveladas
 * contam pelo Counter delas (Evento [Counter] só se o DON!! ativo paga) e as escondidas pela distribuição do deck
 * provável; sem ela, toda carta é igual (`counterAbility`).
 */
function oppCounterChance(state: GameState, opp: PlayerId, less: number, need: number, w: Weights): number {
  const ps = state.players[opp];
  if (!w.oppHand) return counterAbility(ps.hand.length - less, need, w);
  const known: number[] = [];
  let hidden = 0;
  for (const uid of ps.hand) {
    const def = cardDef(state, uid);
    if (def.id === HIDDEN_CARD) hidden++;
    else if (def.category === 'event') known.push(playCost(state, uid) <= ps.donActive ? Math.floor(counterEventPowerOf(def) / 1000) : 0);
    else known.push(Math.floor(counterValue(state, uid) / 1000));
  }
  return counterChance(known, Math.max(0, hidden - less), need, w.oppHand.counter);
}

/**
 * Vontade do oponente de gastar Counter para salvar o alvo. Um ataque fatal ao Líder ele defende
 * sempre que pode; nos outros, cresce com o que está em jogo (Vida baixa, Personagem caro) e cai a cada
 * 1000 a mais que ele teria de cobrir (`counterStack`: gastar duas cartas por uma Vida é raro).
 */
function counterWill(state: GameState, target: string, opp: PlayerId, need: number, w: Weights): number {
  const ps = state.players[opp];
  const life = ps.life.length;
  if (target === ps.leader.uid && !life) return 1;
  const cost = cardDef(state, target).cost ?? 0;
  // Líder: calibrado nos replays (seção 11 de docs/bot-tempo.md): quando a mão bastava, as pessoas defenderam
  // 78% com 1 de Vida, 68% com 2, 48% com 3 e 33 a 36% com 4 ou mais (um pouco acima aqui, porque esses números
  // incluem os ataques que exigiam mais de uma carta, descontados abaixo por `counterStack`).
  const base = target === ps.leader.uid ? [1, 0.85, 0.75, 0.55, 0.38][Math.min(4, life)] : cost >= 5 ? 0.7 : cost >= 3 ? 0.45 : 0.2;
  // Com o Líder quase sem Vida ele gasta duas cartas sem pensar; com Vida alta, raramente.
  const stack = target === ps.leader.uid ? Math.max(0, (life - 1) / 4) : 1;
  return Math.min(1, base * w.counterWill) * w.counterStack ** (Math.max(0, Math.ceil(need / 1000) - 1) * stack);
}

/**
 * Ajuste pela chance de o oponente usar Counter no ataque: a diferença entre o ataque falhando (ele
 * gasta as cartas que a margem exige) e o resultado simulado (sem Counter), vezes a chance disso.
 * Negativo quando o acerto valia mais que as cartas dele; positivo quando forçar o Counter é o lucro
 * (Vida alta do oponente, margem que exige duas cartas).
 */
function counterAdjust(before: GameState, after: GameState, me: PlayerId, action: Extract<Action, { type: 'attack' }>, w: Weights, prior: number[] = []): number {
  const opp = opponent(me);
  const hand = before.players[opp].hand.length;
  if (!hand && !prior.length) return 0;
  const target = locate(before, action.target);
  if (!target) return 0;
  const ap = getPower(before, action.attacker);
  const tp = getPower(before, action.target);
  if (ap < tp) return 0;
  const need = ap - tp + 1000;
  const lethal = after.phase === 'gameover' && after.winner === me && action.target === before.players[opp].leader.uid;
  let p: number;
  if (lethal) {
    // Para sobreviver ele só precisa parar um dos acertos da linha: o mais barato, com a mão que tinha
    // na hora (cada acerto anterior lhe deu uma carta da Vida). Um ataque fatal ele defende sempre que pode.
    p = 0;
    [...prior, need].forEach((n, i, all) => (p = Math.max(p, oppCounterChance(before, opp, all.length - 1 - i, n, w))));
  } else {
    p = oppCounterChance(before, opp, 0, need, w) * counterWill(before, action.target, opp, need, w);
  }
  if (p <= 0) return 0;
  // Ataque falhou: a posição de antes (o atacante virado não muda a avaliação no próprio turno) e as
  // cartas gastas no Counter fora da mão do oponente (uma a cada 2000 que ele precisou cobrir).
  const cards = Math.min(hand, Math.max(1, Math.ceil(need / 2000)));
  if (lethal) {
    // Acerto que vence a partida: vale `winCap` (e não `win`) vezes a chance de passar, para a posição
    // que sobra se ele for parado continuar pesando na escolha. Essa posição é avaliada no fim do turno
    // (como as linhas que não vencem), e não no meio dele: o DON!! pronto e os Personagens ainda em pé
    // valeriam a mais só para a linha fatal.
    let ended = before;
    try {
      ended = applyAction(before, { type: 'endTurn', player: me });
    } catch {
      /* fica a posição do meio do turno */
    }
    const miss = evaluate(ended, me, w) + w.handCardOpp * cards;
    return p * miss + (1 - p) * w.winCap - w.win;
  }
  const miss = evaluate(before, me, w) + w.handCardOpp * cards;
  const hit = evaluate(after, me, w);
  return (miss - hit) * p;
}

// ---------------------------------------------------------------------------
// Escolhas pendentes
// ---------------------------------------------------------------------------

/** Valor estático de uma carta (para ordenar candidatos): custo e poder. */
function staticValue(state: GameState, uid: string): number {
  const def = cardDef(state, uid);
  return (def.cost ?? 0) * 1000 + (def.power ?? 0) / 4;
}

/** Respostas candidatas a uma escolha pendente (as legais, com combinações extras para "escolha N"). */
function pendingCandidates(state: GameState, player: PlayerId, legal: Action[], opts: PlannerOptions): Action[] {
  const pending = state.pending!;
  const out = legal.filter((a) => a.type !== 'cancel' && a.type !== 'manual');
  if (pending.kind === 'selectTargets') {
    const byValue = [...pending.options].sort((a, b) => staticValue(state, b) - staticValue(state, a));
    if (pending.min > 1) {
      // `legalActions` dá só uma combinação de exemplo: completa com as de maior e as de menor valor.
      const n = Math.min(pending.max, byValue.length);
      out.push({ type: 'choose', player, uids: byValue.slice(0, n) }, { type: 'choose', player, uids: byValue.slice(-n) });
    } else if (pending.max > 1 && byValue.length > 1) {
      // "Até N": também a escolha cheia.
      out.push({ type: 'choose', player, uids: byValue.slice(0, Math.min(pending.max, byValue.length)) });
    }
    // Escolhas de uma carta só: as de maior valor primeiro (o corte abaixo fica com as melhores). Num descarte da
    // própria mão é o contrário: as que valem menos na mão primeiro, pelo valor da avaliação (custo, Counter,
    // efeito guardado, combustível), senão o corte deixava de fora justamente a Buckin e os Eventos de custo 0.
    const me = state.players[player];
    const floor = hasDiscardOutlet(state, me) ? opts.weights.handFuel : 0;
    const single = (a: Action) => (a.type === 'choose' && a.uids.length === 1 ? a.uids[0] : null);
    const value = (u: string | null) => (u === null ? -1 : pending.intent === 'discard' && me.hand.includes(u) ? -handCardValue(state, opts.weights, me, u, opts.weights.handCard, floor) : staticValue(state, u));
    out.sort((a, b) => value(single(b)) - value(single(a)));
  }
  if (pending.kind === 'counter' && state.battle) {
    // O valor de Counter de um Personagem pode ir para outro alvo (o Líder, ou quem está em batalha).
    const b = state.battle;
    const me = state.players[player];
    for (const a of legal) {
      if (a.type !== 'counter' || cardDef(state, a.uid).category === 'event') continue;
      for (const t of [me.leader.uid, ...me.characters.map((c) => c.uid)]) if (t !== b.target) out.push({ ...a, target: t });
    }
  }
  if (out.length <= opts.maxChoices) return out;
  // Limita o número de simulações: a resposta do bot heurístico sempre entra.
  const fallback = JSON.stringify(simpleBot(state, player));
  const kept = out.slice(0, opts.maxChoices);
  if (!kept.some((a) => JSON.stringify(a) === fallback)) {
    const fb = out.find((a) => JSON.stringify(a) === fallback);
    if (fb) kept[kept.length - 1] = fb;
  }
  return kept;
}

/** Escolhe a resposta a uma pergunta pendente simulando cada candidata. null = nenhuma simulável. */
function decidePending(state: GameState, player: PlayerId, legal: Action[], opts: PlannerOptions, depth: number, explain = false): (Sim & { action: Action }) | null {
  let best: (Sim & { action: Action }) | null = null;
  let bestScore = -Infinity;
  const scored: Array<{ action: Action; score: number; end: GameState }> = [];
  for (const c of pendingCandidates(state, player, legal, opts)) {
    const r = simulate(state, player, c, opts, depth);
    if (!r) continue;
    const score = evaluate(r.state, player, opts.weights) + r.penalty + opts.random() * NOISE;
    opts.onDecision?.(`candidata ${JSON.stringify(c)}: ${score.toFixed(0)} (risco ${r.penalty.toFixed(0)})`, depth);
    if (explain) scored.push({ action: c, score, end: r.state });
    if (score > bestScore) {
      bestScore = score;
      best = { ...r, action: c };
    }
  }
  if (explain && opts.explain && best) {
    const chosen = best;
    const others = scored.filter((s) => s.action !== chosen.action).sort((a, b) => b.score - a.score).slice(0, 3);
    const end = scored.find((s) => s.action === chosen.action)?.end ?? state;
    opts.explain({
      kind: 'pending',
      turn: state.turn,
      actions: [chosen.action],
      score: Math.round(bestScore),
      terms: termDeltas(state, end, player, opts.weights),
      alternatives: others.map((o) => ({ actions: [o.action], score: Math.round(o.score) })),
    });
  }
  return best;
}

// ---------------------------------------------------------------------------
// Fase principal: busca em feixe
// ---------------------------------------------------------------------------

interface Node {
  state: GameState;
  trace: Step[];
  depth: number;
  penalty: number;
  /** Os acertos no Líder do oponente nesta linha (ver `Sim.hits`). */
  hits: number[];
  score: number;
}

/** Resumo do que importa para uma decisão: se bater, o plano guardado continua valendo. */
function stateKey(state: GameState, player: PlayerId): string {
  const me = state.players[player];
  const opp = state.players[opponent(player)];
  const field = (ps: typeof me) => [ps.leader, ...ps.characters, ...(ps.stage ? [ps.stage] : [])].map((c) => `${c.uid}${c.rested ? 'r' : ''}${c.don}`).join(',');
  const p = state.pending;
  const pendingKey = p ? `${p.kind}:${p.player}:${'options' in p ? p.options.join(',') : ''}${'card' in p ? p.card : ''}` : '';
  return [
    state.turn,
    state.actionCount,
    state.activePlayer,
    pendingKey,
    field(me),
    [...me.hand].sort().join(','),
    me.donActive,
    me.donRested,
    me.life.length,
    [...state.usedThisTurn].sort().join(','),
    field(opp),
    opp.hand.length,
    opp.life.length,
    state.modifiers.length,
    state.stack.length,
  ].join('|');
}

/** Chave sem o contador de ações: linhas da busca que chegam ao mesmo lugar são uma só. */
function dedupeKey(state: GameState, player: PlayerId): string {
  const k = stateKey(state, player);
  return k.slice(k.indexOf('|', k.indexOf('|') + 1) + 1);
}

/**
 * Jogadas da fase principal que valem a pena simular. Anexar DON!! não muda a avaliação na hora, então
 * a busca o descartaria antes de ver o ataque: por isso "anexar k DON!! e atacar" entra como uma jogada
 * composta, com k suficiente para empatar o poder do alvo, superá-lo e sobrar margem para Counter.
 */
function candidateMoves(state: GameState, player: PlayerId, roles?: Weights['roles']): Action[][] {
  const legal = legalActions(state, player);
  const me = state.players[player];
  const out: Action[][] = [];
  // Perfil do deck: as cartas motor entram antes (a ordem só pesa quando o relógio corta a busca).
  if (roles) legal.sort((a, b) => Number(b.type === 'playCard' && roles[cardDef(state, b.uid).id] === 'engine') - Number(a.type === 'playCard' && roles[cardDef(state, a.uid).id] === 'engine'));
  const attacks = legal.filter((a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack');
  for (const a of legal) {
    switch (a.type) {
      case 'detachDon':
      case 'cancel':
      case 'endTurn':
        break;
      case 'attachDon':
        // Sozinho, só no Líder (habilidades [DON!! xN]); nos Personagens, junto do ataque.
        if (a.target === me.leader.uid && attacks.some((x) => x.attacker === a.target)) out.push([a]);
        break;
      default:
        out.push([a]);
    }
  }
  for (const atk of attacks) {
    const ap = getPower(state, atk.attacker);
    const tp = getPower(state, atk.target);
    const need = Math.max(0, Math.ceil((tp - ap) / 1000));
    const ks = new Set<number>();
    for (const k of [need, need + 1, need + 2]) if (k > 0 && k <= me.donActive) ks.add(k);
    if (me.donActive > need + 2 && me.donActive <= 4) ks.add(me.donActive);
    for (const k of ks) {
      const give: Action = { type: 'attachDon', player, target: atk.attacker };
      out.push([...Array.from({ length: k }, () => give), atk]);
    }
  }
  return out;
}

/**
 * Linhas "tudo no Líder": cada atacante recebe o DON!! que precisa para alcançar o Líder do oponente
 * (os mais baratos primeiro), e o que sobra vai por cima (espalhado, ou nada: guardado para jogar
 * cartas). A busca em feixe não acha essas linhas sozinha: cada acerto no Líder vale menos que um K.O.
 * ou uma carta jogada, então os nós que levam ao ataque fatal são cortados antes do fim.
 */
function allOutLines(state: GameState, player: PlayerId): Action[][] {
  const me = state.players[player];
  const leader = state.players[opponent(player)].leader.uid;
  const attacks = legalActions(state, player).filter((a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack' && a.target === leader);
  if (attacks.length < 2) return [];
  const lp = getPower(state, leader);
  const plan = attacks
    .map((atk) => ({ atk, power: getPower(state, atk.attacker), need: Math.max(0, Math.ceil((lp - getPower(state, atk.attacker)) / 1000)) }))
    .sort((a, b) => a.need - b.need);
  let don = me.donActive;
  const chosen: typeof plan = [];
  for (const p of plan) {
    if (p.need > don) continue;
    don -= p.need;
    chosen.push(p);
  }
  if (chosen.length < 2) return [];
  const out: Action[][] = [];
  const give = (target: string): Action => ({ type: 'attachDon', player, target });
  for (const order of [1, -1]) {
    const ordered = [...chosen].sort((a, b) => order * (b.power - a.power));
    for (const spread of [false, true]) {
      const extra = ordered.map(() => 0);
      if (spread) for (let i = 0, d = don; d > 0; d--, i = (i + 1) % extra.length) extra[i]++;
      const moves: Action[] = [];
      ordered.forEach((p, i) => moves.push(...Array.from({ length: p.need + extra[i] }, () => give(p.atk.attacker)), p.atk));
      out.push(moves);
    }
  }
  return out;
}

/** A jogada que uma sequência representa (o ataque, a carta, a habilidade), sem contar o DON!! anexado. */
function moveKey(moves: Action[]): string {
  const a = moves[moves.length - 1];
  switch (a.type) {
    case 'attack':
      return `atk:${a.attacker}>${a.target}`;
    case 'playCard':
      return `play:${a.uid}`;
    case 'activate':
      return `act:${a.uid}:${a.ability}`;
    case 'attachDon':
      return `don:${a.target}`;
    default:
      return a.type;
  }
}

/**
 * Aplica uma sequência de jogadas do bot; para (null) se algo interromper antes da última. Com
 * `partial`, uma interrupção (partida decidida, pergunta ao bot, vez do oponente) devolve a linha até ali.
 */
function simulateSeq(state: GameState, me: PlayerId, moves: Action[], opts: PlannerOptions, depth: number, partial = false, prior: number[] = []): Sim | null {
  let s = state;
  const trace: Step[] = [];
  let penalty = 0;
  let hits = prior;
  for (let i = 0; i < moves.length; i++) {
    const r = simulate(s, me, moves[i], opts, depth, hits);
    if (!r) return i > 0 && partial ? { state: s, penalty, trace, hits } : null;
    trace.push(...r.trace);
    penalty += r.penalty;
    hits = r.hits;
    s = r.state;
    if (i < moves.length - 1 && (s.pending || s.phase === 'gameover' || s.activePlayer !== me)) {
      if (partial) break;
      return null;
    }
  }
  return { state: s, penalty, trace, hits };
}

/**
 * Planos em andamento, por partida (o servidor joga várias ao mesmo tempo): as decisões que faltam,
 * cada uma com a chave do estado em que vale. A partida é identificada pelos uids dos dois Líderes
 * (apelidos aleatórios no online; "c1"/"c52" numa partida local).
 */
const plans = new Map<string, Step[]>();
const MAX_PLANS = 64;

function gameKey(state: GameState, player: PlayerId): string {
  return `${player}:${state.players[0].leader.uid}:${state.players[1].leader.uid}`;
}

function savePlan(state: GameState, player: PlayerId, steps: Step[]) {
  const key = gameKey(state, player);
  plans.delete(key);
  if (!steps.length) return;
  if (plans.size >= MAX_PLANS) plans.delete(plans.keys().next().value!);
  plans.set(key, steps);
}

/** A próxima ação do plano guardado, se a partida chegou exatamente onde a simulação previu. */
function fromPlan(state: GameState, player: PlayerId): Action | null {
  const key = gameKey(state, player);
  const steps = plans.get(key);
  if (!steps?.length) return null;
  const step = steps[0];
  if (step.key !== stateKey(state, player)) {
    plans.delete(key);
    return null;
  }
  try {
    applyAction(state, step.action);
  } catch {
    plans.delete(key);
    return null;
  }
  savePlan(state, player, steps.slice(1));
  return step.action;
}

/** Esquece os planos em andamento (ao começar outra partida ou nos testes). */
export function resetPlanner(): void {
  plans.clear();
}

/** Uma linha completa oferecida pela busca do turno: a nota, as decisões do bot e o estado no fim. */
interface Offer {
  score: number;
  trace: Step[];
  /** O nó foi expandido por inteiro (a linha não foi cortada pela profundidade ou pelo relógio). */
  complete: boolean;
  end: GameState;
}

/**
 * Busca em feixe sobre o turno a partir de `state` (a fase principal de `player`, sem nada pendente). Devolve a
 * melhor linha e, com `keepOffers` (o painel do treinador, a análise da partida), todas as linhas oferecidas.
 * `start`: a linha já começou (`depth` ações, `penalty` e os acertos `hits` até aqui), como na análise de uma
 * jogada feita.
 */
function searchTurn(
  state: GameState,
  player: PlayerId,
  opts: PlannerOptions,
  keepOffers: boolean,
  start: { depth: number; penalty: number; hits: number[] } = { depth: 0, penalty: 0, hits: [] },
): { best: Offer; offers: Offer[] } {
  // O orçamento da busca: o teto de simulações, se veio; senão o relógio.
  const capped = opts.maxSims !== undefined;
  const t0 = capped ? 0 : opts.now();
  let sims = 0;
  let cut = false;
  const over = () => {
    const out = capped ? sims >= opts.maxSims! : opts.now() - t0 > opts.timeBudgetMs;
    if (out) cut = true;
    return out;
  };
  const noise = () => opts.random() * NOISE;
  const score = (s: GameState, penalty: number, depth: number) => evaluate(s, player, opts.weights) + penalty - depth * ACTION_COST + noise();

  let beam: Node[] = [{ state, trace: [], depth: start.depth, penalty: start.penalty, hits: start.hits, score: evaluate(state, player, opts.weights) }];
  let best: Offer | null = null;
  /** As linhas oferecidas (para a explicação: as melhores alternativas). */
  const offers: Offer[] = [];
  const offer = (candidate: Offer) => {
    opts.onDecision?.(`oferta (${candidate.score.toFixed(0)}): ${candidate.trace.map((st) => JSON.stringify(st.action)).join(' → ')}`, 1);
    if (keepOffers) offers.push(candidate);
    if (!best || candidate.score > best.score) best = candidate;
  };

  /** Encerra o turno a partir de `node` e pontua a linha. `complete`: o nó foi expandido por inteiro. */
  const finish = (node: Node, complete: boolean) => {
    const end: Action = { type: 'endTurn', player };
    sims++;
    const r = simulate(node.state, player, end, opts, 1);
    const value = r ? evaluate(r.state, player, opts.weights) + r.penalty : evaluate(node.state, player, opts.weights);
    offer({
      score: value + node.penalty - node.depth * ACTION_COST + noise(),
      trace: [...node.trace, ...(r?.trace ?? [{ key: stateKey(node.state, player), action: end }])],
      complete,
      end: r?.state ?? node.state,
    });
  };

  for (let depth = 0; depth <= opts.maxDepth; depth++) {
    const next = new Map<string, Node>();
    for (const node of beam) {
      // A raiz é sempre expandida por inteiro: no mínimo o bot olha uma jogada à frente.
      const expand = depth < opts.maxDepth && (depth === 0 || !over());
      finish(node, expand);
      if (!expand) continue;
      // As linhas "tudo no Líder" só antes do primeiro ataque da linha.
      const attacked = node.trace.some((st) => st.action.type === 'attack');
      const moves = [...candidateMoves(node.state, player, opts.weights.roles).map((m) => ({ m, allOut: false })), ...(attacked ? [] : allOutLines(node.state, player).map((m) => ({ m, allOut: true })))];
      // Variantes da mesma jogada (DON!! a mais no mesmo ataque) não podem encher o feixe sozinhas:
      // no máximo `SIBLINGS` filhos por jogada, para o feixe manter alternativas de verdade.
      const groups = new Map<string, Node[]>();
      for (const { m: move, allOut } of moves) {
        sims++;
        const r = simulateSeq(node.state, player, move, opts, 1, allOut, node.hits);
        if (!r) continue;
        const trace = [...node.trace, ...r.trace];
        const penalty = node.penalty + r.penalty;
        const d = node.depth + (allOut ? r.trace.filter((st) => st.action.type === 'attack' || st.action.type === 'attachDon').length : move.length);
        // Partida decidida, ou a simulação parou numa pergunta que a profundidade não cobriu: a linha
        // termina aqui (o que vier depois é replanejado na hora).
        if (r.state.phase === 'gameover' || r.state.pending || r.state.activePlayer !== player) {
          offer({ score: score(r.state, penalty, d), trace, complete: true, end: r.state });
          continue;
        }
        const child: Node = { state: r.state, trace, depth: d, penalty, hits: r.hits, score: score(r.state, penalty, d) };
        const g = allOut ? 'allOut' : moveKey(move);
        const list = groups.get(g) ?? [];
        list.push(child);
        groups.set(g, list);
      }
      for (const list of groups.values()) {
        for (const child of list.sort((a, b) => b.score - a.score).slice(0, SIBLINGS)) {
          const k = dedupeKey(child.state, player);
          const seen = next.get(k);
          if (!seen || seen.score < child.score) next.set(k, child);
        }
      }
    }
    if (!next.size) break;
    const sorted = [...next.values()].sort((a, b) => b.score - a.score);
    beam = sorted.slice(0, opts.beamWidth);
    // Um acerto no Líder pontua na hora; uma carta jogada só pelo que põe em campo. Sem reserva, o feixe
    // enche de ataques e nunca vê a linha que baixa duas cartas antes de atacar: a melhor linha de cada
    // número de cartas jogadas (ou habilidades ativadas) fica no feixe mesmo fora das primeiras.
    const plays = (n: Node) => n.trace.filter((st) => st.action.type === 'playCard' || st.action.type === 'activate').length;
    const represented = new Set(beam.map(plays));
    for (const n of sorted.slice(opts.beamWidth)) {
      const k = plays(n);
      if (represented.has(k)) continue;
      represented.add(k);
      beam.push(n);
    }
  }

  opts.onSearch?.(sims, cut);
  return { best: best!, offers };
}

/**
 * Busca de dois turnos: das linhas oferecidas, as `lookahead.lines` melhores (diferentes, terminadas na vez do
 * oponente ou na partida decidida) passam pela simulação do turno dele, e vence a de maior média. Sem deck provável
 * com as definições, ou com menos de duas linhas para comparar, fica a melhor linha da busca do turno.
 */
function lookaheadPick(best: Offer, offers: Offer[], player: PlayerId, opts: PlannerOptions): Offer {
  const la = opts.lookahead;
  const guess = opts.handGuess;
  if (!la || !guess?.defs || la.lines < 2) return best;
  const top = topLines(best, offers, player, la.lines);
  if (top.length < 2) return best;
  const lines = top.map((o) => ({ end: o.end, adjust: o.score - evaluate(o.end, player, opts.weights) }));
  const samples = lookaheadSamples(lines, player, guess, opts.weights, la, opts.random);
  const values = samples.map((xs) => xs.reduce((s, x) => s + x, 0) / xs.length);
  const pick = pickLine(samples);
  values.forEach((v, i) => {
    opts.onDecision?.(`dois turnos (${v.toFixed(0)}; no fim do turno ${top[i].score.toFixed(0)}): ${top[i].trace.map((st) => JSON.stringify(st.action)).join(' → ')}`, 1);
  });
  opts.onDecision?.(`dois turnos: linha ${pick + 1} de ${top.length}`, 0);
  opts.onLookahead?.(pick, top.length);
  // A nota continua a do fim do turno: o painel do treinador compara a linha escolhida com as alternativas nela.
  return top[pick];
}

/**
 * As `n` melhores linhas diferentes da busca, a melhor primeiro, entre as que terminam na vez do oponente ou com a
 * partida decidida (as que a busca de dois turnos pode comparar). Vazia se a melhor não termina assim.
 */
function topLines(best: Offer, offers: Offer[], player: PlayerId, n: number): Offer[] {
  const eligible = (o: Offer) => o.end.phase === 'gameover' || (o.end.activePlayer !== player && o.end.pending?.player !== player);
  if (!eligible(best)) return [];
  const key = (o: Offer) => o.trace.map((st) => JSON.stringify(st.action)).join('>');
  const seen = new Set<string>();
  const top: Offer[] = [];
  for (const o of [best, ...[...offers].sort((a, b) => b.score - a.score)]) {
    if (!eligible(o) || seen.has(key(o))) continue;
    seen.add(key(o));
    top.push(o);
    if (top.length >= n) break;
  }
  return top;
}

/** Uma linha do turno: as ações do bot (na visão), a nota da busca e o estado em que termina. */
export interface TurnLine {
  actions: Action[];
  score: number;
  end: GameState;
}

/**
 * As `n` melhores linhas da busca do turno na posição `view0` (a visão de `player`, na fase principal dele, sem nada
 * pendente), para o diagnóstico de uma partida (`apps/server/src/diagnose`): a busca da partida, sem a de dois
 * turnos. Devolve também os pesos com que a busca do próprio turno avalia. null fora da fase principal do bot.
 */
export function turnLines(view0: GameState, player: PlayerId, opts: PlannerOptions, n: number): { lines: TurnLine[]; weights: Weights } | null {
  const view: GameState = { ...view0, log: [], checkpoint: undefined };
  if (view.phase !== 'main' || view.activePlayer !== player || view.pending) return null;
  const o: PlannerOptions = { ...defenseOrPlan(view, player, opts), lookahead: undefined, onDecision: undefined, explain: undefined };
  const { best, offers } = searchTurn(determinize(view, player, o.random), player, o, true);
  const top = topLines(best, offers, player, n);
  const lines = (top.length ? top : [best]).map((x) => ({ actions: x.trace.map((st) => st.action), score: x.score, end: x.end }));
  return { lines, weights: o.weights };
}

function planTurn(state: GameState, player: PlayerId, opts: PlannerOptions): Action {
  const { best, offers } = searchTurn(state, player, opts, Boolean(opts.explain) || Boolean(opts.lookahead));
  const chosen = lookaheadPick(best, offers, player, opts);
  const steps = chosen.trace;
  opts.onDecision?.(`linha escolhida (${chosen.score.toFixed(0)}): ${steps.map((st) => JSON.stringify(st.action)).join(' → ')}`, 0);
  if (opts.explain) {
    const line = (o: Offer) => o.trace.map((st) => st.action);
    const key = (o: Offer) => JSON.stringify(line(o));
    const seen = new Set([key(chosen)]);
    const alternatives: BotExplanation['alternatives'] = [];
    for (const o of offers.sort((a, b) => b.score - a.score)) {
      if (seen.has(key(o))) continue;
      seen.add(key(o));
      alternatives.push({ actions: line(o), score: Math.round(o.score) });
      if (alternatives.length >= 3) break;
    }
    opts.explain({ kind: 'turn', turn: state.turn, actions: line(chosen), score: Math.round(chosen.score), terms: termDeltas(state, chosen.end, player, opts.weights), alternatives });
  }
  // Linha cortada pela profundidade ou pelo tempo: o `endTurn` do fim não foi comparado com
  // continuar jogando, então fica de fora do plano (a próxima decisão replaneja).
  const rest = chosen.complete ? steps.slice(1) : steps.slice(1).filter((st) => st.action.type !== 'endTurn');
  savePlan(state, player, rest);
  return steps[0].action;
}

// ---------------------------------------------------------------------------
// Análise da partida: a nota da jogada feita contra a da melhor jogada
// ---------------------------------------------------------------------------

/** Uma linha (ou resposta) com a nota dela e o estado em que a simulação parou. */
export interface ScoredLine {
  actions: Action[];
  score: number;
  end: GameState;
}

/** A melhor jogada que a busca acha numa posição e a jogada feita, na mesma escala (ver `scoreDecision`). */
export interface DecisionScore {
  /** `turn`: uma jogada da fase principal; `pending`: a resposta a uma escolha pendente. */
  kind: 'turn' | 'pending';
  best: ScoredLine;
  played: ScoredLine;
}

/** A mesma ação (a ordem dos alvos só importa nas escolhas ordenadas, que a análise compara como vieram). */
export function sameAction(a: Action, b: Action): boolean {
  if (a.type === 'choose' && b.type === 'choose') return a.player === b.player && [...a.uids].sort().join(',') === [...b.uids].sort().join(',');
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Análise da partida (`analysis.ts`): a nota da melhor jogada que a busca acha na posição `view` (a visão de
 * `player`, montada por quem chama com `viewFor`) e a nota da jogada feita (`played`, nos uids da visão), as duas
 * na escala da avaliação e com o mesmo sorteio do próprio deck. Na fase principal, a jogada feita vale a melhor
 * continuação do turno depois dela; numa escolha pendente, a resposta é simulada como as outras candidatas (com a
 * média dos sorteios nas perguntas pagas e nas opções). null quando a decisão não se analisa (mulligan, quem
 * começa, modo manual, a vez do oponente) ou quando a jogada feita não é simulável na visão.
 */
export function scoreDecision(view0: GameState, player: PlayerId, played: Action, opts: PlannerOptions): DecisionScore | null {
  const view: GameState = { ...view0, log: [], checkpoint: undefined };
  const pending = view.pending;
  if (view.phase === 'gameover' || played.player !== player) return null;
  if (pending) {
    if (pending.player !== player || pending.kind === 'chooseFirst' || pending.kind === 'mulligan' || pending.kind === 'manual') return null;
  } else if (view.phase !== 'main' || view.activePlayer !== player) return null;
  const o: PlannerOptions = { ...defenseOrPlan(view, player, opts), onDecision: undefined, explain: undefined };

  if (pending) {
    const candidates = pendingCandidates(view, player, legalActions(view, player), o);
    if (!candidates.some((c) => sameAction(c, played))) candidates.push(played);
    const samples = pending.kind === 'confirm' || pending.kind === 'option' ? SAMPLES : 1;
    const scores: number[][] = candidates.map(() => []);
    const ends: Array<GameState | null> = candidates.map(() => null);
    for (let k = 0; k < samples; k++) {
      const state = determinize(view, player, o.random);
      candidates.forEach((c, i) => {
        const r = simulate(state, player, c, o, 2);
        if (!r) return;
        scores[i].push(evaluate(r.state, player, o.weights) + r.penalty);
        ends[i] ??= r.state;
      });
      if (state === view) break;
    }
    const mean = (i: number) => (scores[i].length ? scores[i].reduce((a, b) => a + b, 0) / scores[i].length : -Infinity);
    const p = candidates.findIndex((c) => sameAction(c, played));
    if (!Number.isFinite(mean(p))) return null;
    let b = p;
    candidates.forEach((_, i) => {
      if (mean(i) > mean(b)) b = i;
    });
    const line = (i: number): ScoredLine => ({ actions: [candidates[i]], score: Math.round(mean(i)), end: ends[i]! });
    return { kind: 'pending', best: line(b), played: line(p) };
  }

  const state = determinize(view, player, o.random);
  const found = searchTurn(state, player, o, false).best;
  const best: ScoredLine = { actions: found.trace.map((st) => st.action), score: Math.round(found.score), end: found.end };
  if (best.actions.length && sameAction(best.actions[0], played)) return { kind: 'turn', best, played: best };
  const r = simulate(state, player, played, o, 1);
  if (!r) return null;
  let line: ScoredLine;
  if (played.type === 'endTurn' || r.state.phase === 'gameover' || r.state.pending || r.state.activePlayer !== player) {
    // A jogada encerrou o turno (ou parou numa pergunta que a busca não cobre): vale onde parou, como na busca.
    line = { actions: r.trace.map((st) => st.action), score: Math.round(evaluate(r.state, player, o.weights) + r.penalty - (played.type === 'endTurn' ? 0 : ACTION_COST)), end: r.state };
  } else {
    const rest = searchTurn(r.state, player, o, false, { depth: 1, penalty: r.penalty, hits: r.hits }).best;
    line = { actions: [...r.trace.map((st) => st.action), ...rest.trace.map((st) => st.action)], score: Math.round(rest.score), end: rest.end };
  }
  // A busca da posição cortou a linha que começa com a jogada feita: ela vira a melhor.
  return { kind: 'turn', best: line.score > best.score ? line : best, played: line };
}
