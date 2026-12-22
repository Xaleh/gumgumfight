// Função de avaliação do bot: quanto a posição é boa para `player`, em "pontos de poder"
// (1000 ≈ o valor de +1000 de poder num ataque). Positivo = bom para `player`.
//
// Cada termo nasce de um conceito de tempo do jogo (ver docs/bot-tempo.md):
// - Vida como recurso: as tabelas `life` (a própria) e `lifeOpp` (a do oponente) são côncavas — a
//   primeira Vida perdida vale menos (e ainda dá uma carta), as últimas valem muito.
// - Vantagem de cartas: cada carta na mão vale `handCard`; a do oponente desconta.
// - Tabuleiro: custo, poder e palavras-chave dos Personagens em campo; o Personagem virado no
//   fim do turno fica exposto ao contra-ataque.
// - DON!!: cada DON!! em campo é tempo permanente (DON!! −X custa de verdade).
// - Deck: ficar sem cartas perde a partida.
// - Ameaça: quantos ataques do oponente passam pela melhor defesa no turno dele (`incomingHits`).
//
// Os pesos padrão saíram de uma otimização em auto-jogo (SPSA, ~29 mil partidas; ver
// docs/bot-tempo.md e `scripts/tune-weights.ts`): partindo dos pesos escritos à mão, cada rodada põe
// duas variações dos pesos para jogar entre si e anda na direção da que venceu mais. Os de defesa (`life`,
// `threatHit`, `lethal`) vieram depois do ajuste por imitação das defesas dos melhores colocados dos torneios
// (`apps/server/src/decisions/tune.ts`; docs/bot-tempo.md, seção 11).
//
// A função lê só a visão (`viewFor`): cartas escondidas aparecem como `?` e contam pelo número.

import { cardDef, counterValue, getPower, hasKeyword, matchesFilter, opponent, playCost } from '../engine';
import { HIDDEN_CARD } from '../view';
import type { Ability, AbilityCost, CardDef, EffectStep, GameState, PlayerId, PlayerState } from '../types';
import type { HandModel } from './handguess';
import { clock, clockDanger, DEFAULT_CLOCK } from './clock';
import { attacksAgain, type FieldDefense, fieldDefenses } from './mechanics';
import { type CardRole, type HoldRule, holding, type PlanStep } from './profile';

export interface Weights {
  /** Valor acumulado de ter N cartas de Vida (índice = N; além do fim, soma `lifeExtra` por carta). */
  life: number[];
  lifeExtra: number;
  /** O mesmo para a Vida do oponente. */
  lifeOpp: number[];
  lifeOppExtra: number;
  /**
   * Mão cheia do oponente: os dois últimos degraus de `lifeOpp` (de 2 para 0 Vida) valem menos quando ele tem mais
   * de `lifeOppHandFrom` cartas na mão — cada carta a mais corta `lifeOppHand` desses degraus, até `lifeOppHandMax`.
   * Deixá-lo em 0 de Vida com 12 cartas não é deixá-lo perto de perder: o último acerto esbarra nos Counters dele.
   */
  lifeOppHandFrom: number;
  lifeOppHand: number;
  lifeOppHandMax: number;
  /** Carta na própria mão que o bot não vê (ex.: a que acabou de sair da Vida) e carta na mão do oponente. */
  handCard: number;
  handCardOpp: number;
  /**
   * Carta visível na própria mão: valor fixo, mais por ponto de custo de Personagem ou Stage (uma carta cara é a
   * jogada de um turno inteiro e não se repõe; uma de custo 1 vale pouco mais que o Counter impresso: é a que se
   * descarta e a que se usa de Counter primeiro), mais o Counter impresso (por 1000) e o bônus de Evento [Counter] pagável.
   */
  handCardBase: number;
  handCost: number;
  handCounter: number;
  handCounterEvent: number;
  /** Acima deste tamanho, cada carta a mais na mão vale metade (não dá para jogar tudo). */
  handSoftCap: number;
  /**
   * Carta na mão cujo efeito de entrada ([On Play] de Personagem ou Stage, [Main] de Evento) remove uma carta
   * do oponente (K.O., devolver à mão, pôr no fundo do deck, descartar): vale isso a mais enquanto está na
   * mão, pelo que o efeito ainda pode tirar do campo. Jogá-la sem alvo (ou recusar o custo do efeito) perde
   * esse valor sem nada em troca; jogá-la com alvo troca-o pela remoção, que a simulação pontua. Metade
   * (`handEffectSoft`) para efeitos que só preparam a remoção (virar, −poder): valem só com o ataque junto.
   */
  handEffect: number;
  handEffectSoft: number;
  /**
   * Combustível: com uma carta em campo (Líder, Personagem, Stage) cuja habilidade se paga descartando da mão
   * ("[When Attacking] You may trash 1 card from your hand: …"), nenhuma carta da própria mão vale menos que isto,
   * porque a saída de descarte a converte no efeito. Só muda o valor das cartas baratas: um corpo de custo 1 não
   * compensa gastar a carta que pagaria o efeito, e é ela (não a carta cara) que vai para o descarte.
   */
  handFuel: number;
  /** Personagem em campo: por ponto de custo, fixo por corpo e por 1000 de poder base. */
  charCost: number;
  charBase: number;
  charPower: number;
  /** Palavras-chave em campo. */
  blocker: number;
  rush: number;
  doubleAttack: number;
  /** Stage em campo. */
  stage: number;
  /**
   * Modificador de poder que dura além do turno ("until the end of your opponent's next End Phase") numa carta em
   * campo, por 1000: o próprio soma, o do oponente desconta. Sem isso, "−1000 ao Líder do oponente" não vale nada
   * no fim do turno (os ataques dele no turno seguinte e os do bot no próximo não são simulados), e o bot deixava
   * de usar habilidades gratuitas como a da Jewelry Bonney EB05-001.
   */
  powerMod: number;
  /**
   * Personagem "congelado" até o turno seguinte, como fração do valor dele em campo: `frozenRested` para o
   * virado que não desvira na próxima Renovação ("will not become active", Líder Shanks OP17-020: não ataca, não
   * bloqueia e continua virado para ser atacado); `frozenActive` para o que não pode ser virado ("cannot be
   * rested", Oden ST32-002: não ataca nem bloqueia, mas fica ativo, fora do alcance); `frozenNoAttack` para o que
   * só não pode atacar (ainda bloqueia). O próprio desconta, o do oponente desconta do lado dele.
   */
  frozenRested: number;
  frozenActive: number;
  frozenNoAttack: number;
  /** Personagem virado quando o turno passa para o oponente (e ao alcance do Líder dele): fica exposto ao ataque. */
  exposed: number;
  /** DON!! em campo (área de custo + anexados), por unidade. */
  don: number;
  /**
   * No meio do próprio turno: DON!! anexado a uma carta que ainda pode atacar. Some no fim do turno
   * (os DON!! voltam na Renovação); serve só para a busca não descartar "anexar" antes de "atacar".
   */
  donReady: number;
  /** Deck quase vazio (≤ `deckLowAt` cartas). */
  deckLow: number;
  deckLowAt: number;
  /**
   * Ameaça do próximo ataque do oponente (`incomingThreat`): por ataque que passa pela melhor defesa
   * (Blockers em pé, Counters da mão) e o castigo de deixar o Líder ao alcance de um ataque fatal.
   * `threat` multiplica os dois (o planejador o zera no próprio turno: ver `defenseOrPlan`).
   */
  threat: number;
  threatHit: number;
  lethal: number;
  /**
   * Modelo do Counter do oponente nos ataques do bot (a mão dele é escondida; ver `counterAbility` no
   * planejador): chance de uma carta escondida ter Counter (`counterCard`) e de ser +2000 (`counterBig`,
   * parte da anterior); as cartas somam. `counterWill` é um fator sobre a vontade dele de gastar
   * Counter num ataque que não é fatal, e `counterStack` o quanto essa vontade cai a cada 1000 a mais
   * que ele teria de cobrir (gastar duas cartas por uma Vida é raro). Um ataque fatal ele defende sempre que pode.
   */
  counterCard: number;
  counterBig: number;
  counterWill: number;
  counterStack: number;
  /**
   * A mão provável do oponente (`handguess.ts`, com o deck provável do Líder dele): `guessHold` é a vantagem das
   * cartas com Counter (razão de chances) sobre a composição do deck — quem joga guarda os Counters e gasta as
   * outras cartas. 1,45 levaria os 64% de cartas com Counter dos decks prontos aos 72% do modelo fixo
   * (`counterCard`); no auto-jogo, 1 (a composição pura, mais otimista para o atacante) saiu um pouco melhor
   * (docs/bot-tempo.md, seção 13).
   * `guessRush`: um [Rush] que cabe no DON!! dele entra na ameaça do próximo ataque como mais um atacante quando a
   * chance de ele ter ao menos um na mão passa disto.
   */
  guessHold: number;
  guessRush: number;
  /**
   * A mecânica do deck lida das cartas na ameaça do próximo ataque (D20, `mechanics.ts`): 1 conta a defesa do
   * campo (o +poder no Líder do Newgate, o −poder no atacante do Shiki) e o atacante que ataca de novo (o Líder do
   * Luffy OP18); 0 conta só Blockers e o Counter da mão, como antes. Um peso, e não uma opção, para a régua
   * comparar as duas contas. Desligado: sozinha, a conta não mudou nada na régua (50,0%, 22/12/2026); é a base do
   * relógio do D21 (docs/bot-tempo.md, seção 3a).
   */
  fieldMechanics: number;
  /**
   * O relógio (D21, `clock.ts`): em quantos turnos o bot fecha a partida (`kill`) e em quantos ele cai (`die`),
   * projetados `clock.horizon` turnos à frente com a mecânica dos dois decks. Cada lado pesa `clockDanger`
   * (quadrático: o último turno conta mais) vezes o peso: `clockKill` soma o quanto o bot está perto de fechar,
   * `clockDie` desconta o quanto ele está perto de cair. Com eles, a Vida e a carta na mão passam a valer pelo que
   * fazem com o relógio: contra um deck que fecha em dois turnos, a Vida que se perde encurta o relógio mais que a
   * carta que ela dá, e o Counter guardado que não cabe mais no horizonte não vale nada.
   */
  clockKill: number;
  clockDie: number;
  /**
   * Valor de uma vitória *provável* (ataque fatal que o oponente talvez consiga parar), na escala da
   * avaliação: a linha vale `winCap` vezes a chance de passar mais a posição se falhar. Sem o teto, qualquer
   * chance de vencer (vezes `win`) engolia a posição que sobra quando o ataque é parado.
   */
  winCap: number;
  /**
   * No próprio turno: castigo por encerrar com o oponente tendo ataque fatal na mesa (`incomingHits` >
   * Vida, contando os Blockers em pé e os Counters da mão). Um humano acha esse ataque sempre.
   */
  lethalPlan: number;
  /** Partida decidida. */
  win: number;
  /**
   * Conhecimento do deck (perfil, `profile.ts`): o papel de cada carta e as regras de guardar, lidos carta a
   * carta. Sem perfil ficam vazios e os termos abaixo não pesam. `roleEngine`: a carta motor vale isto a mais
   * em campo; `roleDefense`: a carta de defesa vale isto a mais na mão (não se descarta); `roleFuel`: a carta de
   * descarte vale isto a menos na mão (sai primeiro); `holdBonus`: a carta guardada vale isto a mais na mão
   * enquanto a regra de guardar vale (jogá-la cedo, ou descartá-la, perde o bônus).
   */
  roleEngine: number;
  roleDefense: number;
  roleFuel: number;
  holdBonus: number;
  /**
   * A curva do deck (perfil, `plan`): no fim do próprio turno, ter na mão a jogada prevista para o DON!! do
   * turno seguinte vale isto. É o que separa "desenvolver ou pressionar": jogar a mão fora hoje perde a jogada
   * de amanhã. Sem `plan`, não pesa.
   */
  nextTurn: number;
  roles?: Record<string, CardRole>;
  hold?: Record<string, HoldRule>;
  /** A curva do deck (perfil): a jogada prevista por DON!! disponível (termo `nextTurn`). */
  plan?: PlanStep[];
  /** A mão provável do oponente nesta decisão (`handModel`); sem ela, vale o modelo fixo (`counterCard`). */
  oppHand?: HandModel;
}

export const DEFAULT_WEIGHTS: Weights = {
  life: [0, 8993, 13871, 17453, 21652, 25802],
  lifeExtra: 4150,
  lifeOpp: [0, 37400, 52000, 57100, 61550, 64700],
  lifeOppExtra: 3150,
  lifeOppHandFrom: 6,
  lifeOppHand: 0.06,
  lifeOppHandMax: 0.5,
  handCard: 2900,
  handCardOpp: 1600,
  handCardBase: 1200,
  handCost: 450,
  handCounter: 1100,
  handCounterEvent: 550,
  handSoftCap: 7,
  handEffect: 3000,
  handEffectSoft: 1200,
  handFuel: 3400,
  charCost: 810,
  charBase: 1220,
  charPower: 590,
  blocker: 1550,
  rush: 210,
  doubleAttack: 800,
  stage: 1700,
  powerMod: 800,
  frozenRested: 0.5,
  frozenActive: 0.35,
  frozenNoAttack: 0.25,
  exposed: 490,
  don: 2200,
  donReady: 300,
  deckLow: 25000,
  deckLowAt: 2,
  threat: 1,
  threatHit: 2890,
  lethal: 1512,
  counterCard: 0.72,
  counterBig: 0.2,
  counterWill: 1,
  counterStack: 0.6,
  guessHold: 1,
  guessRush: 0.5,
  fieldMechanics: 0,
  clockKill: 0,
  clockDie: 0,
  winCap: 120_000,
  lethalPlan: 60_000,
  win: 10_000_000,
  roleEngine: 600,
  roleDefense: 700,
  roleFuel: 600,
  holdBonus: 2500,
  nextTurn: 1500,
};

/**
 * Os pesos do Bot do Time. Hoje, os padrão: o relógio (D21) foi medido e não adotado (docs/bot-tempo.md, seção 3a).
 * A primeira versão (`clockKill` e `clockDie` 2500) fez 56,7% (51,5% a 61,9%, 240 partidas) e, reconferida sem parada
 * antecipada, 52,1% (49,1% a 55,1%, 800), quebrando 9 testes de posição; a versão que passa neles (`clockKill` 2500, `clockDie` 1000, só no Time) fez 50,0% (46,2% a 53,8%, 320
 * partidas). Os pesos do Time ficam separados dos outros níveis porque o relógio é o mesmo para todos e apagava a
 * diferença entre as personalidades, que só existem lá.
 */
export const TEAM_WEIGHTS: Weights = DEFAULT_WEIGHTS;

/** Os pesos de partida de um nível com busca. */
export const levelWeights = (level: string): Weights => (level === 'team' ? TEAM_WEIGHTS : DEFAULT_WEIGHTS);

/**
 * A jogada do próximo turno pelo plano do deck: o passo de maior DON!! que cabe no DON!! que o jogador terá
 * no turno seguinte (os de campo mais 2, até o que o deck de DON!! ainda dá). Devolve as cartas previstas.
 */
export function nextTurnPlay(state: GameState, ps: PlayerState, plan: PlanStep[] | undefined): string[] | null {
  if (!plan?.length) return null;
  const inPlay = ps.donActive + ps.donRested + ps.leader.don + ps.characters.reduce((n, c) => n + c.don, 0) + (ps.stage?.don ?? 0);
  const next = inPlay + Math.min(2, ps.donDeck);
  let best: PlanStep | null = null;
  for (const step of plan) if (step.don <= next && (!best || step.don > best.don)) best = step;
  return best ? best.play : null;
}

function lifeValue(w: Weights, n: number, opp = false, oppHand = 0): number {
  const table = opp ? w.lifeOpp : w.life;
  if (n < table.length) {
    if (!opp || n >= 2 || table.length < 3) return table[n];
    // Mão cheia do oponente (ver `lifeOppHand`): a distância até o degrau de 2 Vidas encolhe.
    const cut = Math.min(w.lifeOppHandMax, Math.max(0, oppHand - w.lifeOppHandFrom) * w.lifeOppHand);
    return table[2] - (table[2] - table[n]) * (1 - cut);
  }
  return table[table.length - 1] + (n - (table.length - 1)) * (opp ? w.lifeOppExtra : w.lifeExtra);
}

/** O passo tira uma carta do oponente do campo (ou da mão dele)? `soft`: só a prepara para o ataque (virar, −poder). */
function removalStep(step: EffectStep): 'hard' | 'soft' | null {
  if (!('target' in step) || typeof step.target !== 'object' || step.target.side === 'own') return null;
  switch (step.do) {
    case 'ko':
    case 'returnToHand':
    case 'toDeckBottom':
    case 'trashTarget':
      return 'hard';
    case 'rest':
      return 'soft';
    case 'power':
      return step.amount < 0 ? 'soft' : null;
    default:
      return null;
  }
}

/**
 * O efeito de entrada da carta (o que acontece ao jogá-la da mão) remove algo do oponente? Olha o [On Play]
 * de Personagem e Stage e o [Main] de Evento; o que a carta faz depois de estar em campo ([Activate: Main],
 * [When Attacking]) não se perde ao jogá-la e fica de fora.
 */
export function entryRemoval(def: CardDef): 'hard' | 'soft' | null {
  const timing = def.category === 'event' ? 'main' : 'onPlay';
  let best: 'hard' | 'soft' | null = null;
  for (const ab of def.abilities) {
    if (ab.timing !== timing) continue;
    for (const st of ab.steps) {
      const r = removalStep(st);
      if (r === 'hard') return 'hard';
      if (r === 'soft') best = 'soft';
    }
  }
  return best;
}

/** O custo descarta cartas da própria mão ("trash 1 card from your hand", também dentro de "… or …")? */
function costTrashesHand(cost: AbilityCost | undefined): boolean {
  return Boolean(cost && ((cost.trashFromHand ?? 0) > 0 || cost.either?.some(costTrashesHand)));
}

/**
 * A habilidade se paga descartando da mão: custo fixo (Barbell, "[Activate: Main] You may trash 1 card from your
 * hand: …"), "pagar X?" no meio do efeito (Xebec, Shiki) ou "you may trash 1 card from your hand to activate this
 * effect" (Newgate: pergunta e descarte como passos).
 */
function trashesHand(ab: Ability): boolean {
  return costTrashesHand(ab.cost) || ab.steps.some((st) => st.do === 'trashFromHand' || (st.do === 'payCost' && costTrashesHand(st.cost)));
}

/**
 * Há saída de descarte em campo: uma habilidade do Líder, de um Personagem ou do Stage que se paga com cartas da
 * mão e pode ser usada de novo ([On Play] e [Trigger] são uma vez só e ficam de fora)?
 */
export function hasDiscardOutlet(state: GameState, ps: PlayerState): boolean {
  for (const uid of [ps.leader.uid, ...ps.characters.map((c) => c.uid), ...(ps.stage ? [ps.stage.uid] : [])]) {
    for (const ab of cardDef(state, uid).abilities) if (ab.timing !== 'onPlay' && ab.timing !== 'trigger' && trashesHand(ab)) return true;
  }
  return false;
}

/**
 * Valor da mão. A do oponente conta pelo tamanho; a própria, carta a carta: um Counter impresso defende, um
 * Evento [Counter] só vale se sobrar DON!! ativo para pagá-lo no turno do oponente (guardar DON!! é tempo), e
 * uma carta cujo efeito de entrada remove algo do oponente vale o efeito guardado (`handEffect`): jogá-la
 * como corpo sem alvo, ou descartá-la como custo, joga esse valor fora. `floor`: o mínimo que qualquer carta vale
 * com uma saída de descarte em campo (`handFuel`; só na própria mão).
 */
function handValue(state: GameState, w: Weights, ps: PlayerState, hidden: number, floor = 0): number {
  let total = 0;
  const values = ps.hand.map((uid) => handCardValue(state, w, ps, uid, hidden, floor));
  values.sort((a, b) => b - a);
  values.forEach((v, i) => (total += i < w.handSoftCap ? v : v * 0.5));
  return total;
}

/**
 * Valor de uma carta na própria mão (ver `handValue`). Um Evento [Counter] pagável vale o +poder dele como um
 * Counter impresso (um +2000 por 0 DON!! é a defesa do deck) mais o bônus fixo. Abaixo do piso de combustível,
 * a carta vale quase o piso (90% da distância): entre duas cartas que só servem de descarte, sai a que valia menos.
 */
export function handCardValue(state: GameState, w: Weights, ps: PlayerState, uid: string, hidden = w.handCard, floor = 0): number {
  const def = cardDef(state, uid);
  if (def.id === HIDDEN_CARD) return Math.max(hidden, floor);
  let v = w.handCardBase + (def.category === 'event' ? 0 : (def.cost ?? 0) * w.handCost) + (counterValue(state, uid) / 1000) * w.handCounter;
  if (def.category === 'event' && def.abilities.some((a) => a.timing === 'counter') && playCost(state, uid) <= ps.donActive) {
    v += w.handCounterEvent + (counterEventPower(state, uid) / 1000) * w.handCounter;
  }
  // Evento: a remoção é o único uso da carta (ninguém o joga sem alvo), e o prêmio só pesa no descarte e no Counter: metade.
  const removal = entryRemoval(def);
  const effect = removal === 'hard' ? w.handEffect : removal === 'soft' ? w.handEffectSoft : 0;
  v += def.category === 'event' ? effect / 2 : effect;
  // Conhecimento do deck (perfil): a carta de defesa não se descarta, a de combustível sai primeiro, e a carta
  // guardada vale o bônus enquanto a regra de guardar vale.
  const role = w.roles?.[def.id];
  if (role === 'defense') v += w.roleDefense;
  else if (role === 'fuel') v -= w.roleFuel;
  const rule = w.hold?.[def.id];
  if (rule && holding(state, ps, rule)) v += w.holdBonus;
  // Abaixo do piso, fecha 90% da distância até ele: a ordem entre as cartas de descarte se mantém, e nenhuma
  // passa à frente de uma carta que já valia mais que o piso.
  return v < floor ? floor - (floor - v) * 0.1 : v;
}

/** Valor de um Personagem (ou Stage) em campo, pelos dados da carta e palavras-chave. */
export function fieldCardValue(state: GameState, w: Weights, uid: string): number {
  const def = cardDef(state, uid);
  if (def.category === 'stage') return w.stage;
  let v = w.charBase + (def.cost ?? 0) * w.charCost + ((def.power ?? 0) / 1000) * w.charPower;
  if (hasKeyword(state, uid, 'blocker')) v += w.blocker;
  if (hasKeyword(state, uid, 'rush')) v += w.rush;
  if (hasKeyword(state, uid, 'doubleAttack')) v += w.doubleAttack;
  // Conhecimento do deck (perfil): a carta motor vale a mais em campo (o bot a desenvolve na curva).
  if (w.roles?.[def.id] === 'engine') v += w.roleEngine;
  return v;
}

/** Soma dos modificadores de poder da carta que duram além deste turno (os "during this turn" já valem na simulação). */
function lastingPowerMods(state: GameState, uid: string): number {
  let sum = 0;
  for (const m of state.modifiers) if (m.uid === uid && m.kind === 'power' && m.duration !== 'turn' && m.duration !== 'battle') sum += m.amount;
  return sum;
}

/**
 * Quanto do valor do Personagem em campo está "congelado" até o turno seguinte por um modificador que dura
 * além deste turno (os "during this turn" já valem na simulação). O "não desvira" é consumido na Renovação do
 * dono, por isso depois dela vale pela lista `refreshSkipped` do estado: a carta passa o turno virada.
 */
function frozenFraction(state: GameState, w: Weights, uid: string, rested: boolean): number {
  let f = 0;
  if (rested && state.refreshSkipped?.includes(uid)) f = w.frozenRested;
  for (const m of state.modifiers) {
    if (m.uid !== uid || m.duration === 'turn' || m.duration === 'battle') continue;
    if (m.kind === 'skipRefresh' && rested) f = Math.max(f, w.frozenRested);
    else if (m.kind === 'cannotBeRested' && !rested) f = Math.max(f, w.frozenActive);
    else if (m.kind === 'cannotAttack') f = Math.max(f, w.frozenNoAttack);
  }
  return f;
}

/**
 * Os termos nomeados da avaliação (o painel do treinador mostra os que mais pesaram numa jogada):
 * `life`, `hand`, `field`, `don`, `powerMod`, `donReady`, `exposed`, `stage`, `deckLow` (o próprio lado) e os
 * mesmos com `Opp` (o lado do oponente, já com o sinal trocado), mais `threat` e `win`.
 */
export type EvalTerms = Record<string, number>;

/** Soma `amount` em `terms[key]` (quando há um acumulador). */
const add = (terms: EvalTerms | undefined, key: string, amount: number) => {
  if (terms && amount) terms[key] = (terms[key] ?? 0) + amount;
};

function sideValue(state: GameState, w: Weights, ps: PlayerState, hidden: number, exposedToOpponent: boolean, opp: boolean, terms?: EvalTerms): number {
  const suffix = opp ? 'Opp' : '';
  const sign = opp ? -1 : 1;
  const t = (key: string, amount: number) => add(terms, key + suffix, sign * amount);
  let v = lifeValue(w, ps.life.length, opp, ps.hand.length);
  t('life', v);
  for (const c of [ps.leader, ...ps.characters]) {
    const pm = (lastingPowerMods(state, c.uid) / 1000) * w.powerMod;
    v += pm;
    t('powerMod', pm);
  }
  const myTurn = state.activePlayer === ps.id;
  if (myTurn && state.turn > 2) {
    for (const c of [ps.leader, ...ps.characters]) {
      if (!c.rested && c.don && (c.playedOnTurn !== state.turn || hasKeyword(state, c.uid, 'rush'))) {
        v += c.don * w.donReady;
        t('donReady', c.don * w.donReady);
      }
    }
  }
  const hv = handValue(state, w, ps, hidden, !opp && hasDiscardOutlet(state, ps) ? w.handFuel : 0);
  v += hv;
  t('hand', hv);
  // A curva do deck (perfil): a jogada prevista para o turno seguinte já na mão (só o próprio lado, que vê a mão).
  if (!opp && w.nextTurn) {
    const play = nextTurnPlay(state, ps, w.plan);
    if (play && ps.hand.some((u) => play.includes(cardDef(state, u).id))) {
      v += w.nextTurn;
      t('nextTurn', w.nextTurn);
    }
  }
  for (const c of ps.characters) {
    const cv = fieldCardValue(state, w, c.uid) * (1 - frozenFraction(state, w, c.uid, c.rested));
    v += cv;
    t('field', cv);
    // No turno do oponente, o Personagem virado pode ser atacado.
    if (exposedToOpponent && c.rested) {
      const threat = getPower(state, state.players[opponent(ps.id)].leader.uid) + 2000;
      if (getPower(state, c.uid) <= threat) {
        v -= w.exposed;
        t('exposed', -w.exposed);
      }
    }
  }
  if (ps.stage) {
    const sv = fieldCardValue(state, w, ps.stage.uid);
    v += sv;
    t('stage', sv);
  }
  const attached = ps.leader.don + ps.characters.reduce((n, c) => n + c.don, 0) + (ps.stage?.don ?? 0);
  const dv = (ps.donActive + ps.donRested + attached) * w.don;
  v += dv;
  t('don', dv);
  if (ps.deck.length <= w.deckLowAt) {
    v -= w.deckLow;
    t('deckLow', -w.deckLow);
  }
  return v;
}

/** A avaliação separada em termos (ver `EvalTerms`); a soma dos termos é `evaluate`. */
export function evaluateTerms(state: GameState, player: PlayerId, w: Weights = DEFAULT_WEIGHTS): EvalTerms {
  const terms: EvalTerms = {};
  if (state.phase === 'gameover') {
    terms.win = state.winner === null ? 0 : state.winner === player ? w.win : -w.win;
    return terms;
  }
  const me = state.players[player];
  const opp = state.players[opponent(player)];
  const oppTurn = state.activePlayer !== player;
  sideValue(state, w, me, w.handCard, oppTurn, false, terms);
  sideValue(state, w, opp, w.handCardOpp, !oppTurn, true, terms);
  add(terms, 'threat', -incomingThreat(state, player, w));
  clockValue(state, player, w, terms);
  return terms;
}

/** O +poder de um Evento [Counter] (0 se o efeito não dá poder). */
function counterEventPower(state: GameState, uid: string): number {
  const ab = cardDef(state, uid).abilities.find((a) => a.timing === 'counter');
  return ab?.steps.reduce((sum, st) => sum + (st.do === 'power' && st.amount > 0 ? st.amount : 0), 0) ?? 0;
}

/** Counters da mão: o valor impresso ou o +poder de um Evento [Counter] (que custa DON!!). */
function handCounters(state: GameState, ps: PlayerState): { value: number; cost: number }[] {
  const out: { value: number; cost: number }[] = [];
  for (const uid of ps.hand) {
    const def = cardDef(state, uid);
    if (def.id === HIDDEN_CARD) continue;
    if (def.category === 'event') {
      const value = counterEventPower(state, uid);
      if (value) out.push({ value, cost: playCost(state, uid) });
    } else {
      const value = counterValue(state, uid);
      if (value) out.push({ value, cost: 0 });
    }
  }
  return out;
}

/**
 * Cobre `need` de poder com os Counters que sobram (o menor que basta sozinho; senão os maiores até
 * cobrir), tirando os usados de `pool` e pagando os Eventos com `don`. false se não cobre.
 */
function spendCounters(pool: { value: number; cost: number }[], need: number, don: { left: number }): boolean {
  const usable = pool.filter((c) => c.cost <= don.left);
  const single = usable.filter((c) => c.value >= need).sort((a, b) => a.value - b.value || a.cost - b.cost)[0];
  const take = (c: { value: number; cost: number }) => {
    pool.splice(pool.indexOf(c), 1);
    don.left -= c.cost;
  };
  if (single) {
    take(single);
    return true;
  }
  let sum = 0;
  for (const c of usable.sort((a, b) => b.value - a.value)) {
    if (c.cost > don.left) continue;
    take(c);
    sum += c.value;
    if (sum >= need) return true;
  }
  return false;
}

/**
 * Quantos ataques do próximo ataque do oponente acertam o Líder de `player` mesmo com a melhor defesa:
 * no turno do oponente, com os atacantes que ainda podem atacar e o DON!! ativo dele; no próprio
 * turno, com o tabuleiro do oponente desvirado e o DON!! que ele terá no turno seguinte. O oponente
 * distribui o DON!! para acertar o Líder com o máximo de ataques; a defesa usa os [Blocker]s em pé nos
 * ataques mais caros de cobrir e os Counters da mão nos mais baratos.
 */
export function incomingHits(state: GameState, player: PlayerId, guess?: { model?: HandModel; rushMin: number }, mechanics = true): number {
  if (state.phase === 'gameover') return 0;
  const opp = opponent(player);
  const ps = state.players[player];
  const os = state.players[opp];
  const oppTurn = state.activePlayer === opp;
  if ((oppTurn ? state.turn : state.turn + 1) <= 2) return 0;

  // O Líder no turno do oponente: sem o DON!! anexado (só conta no turno do dono).
  const leaderPower = getPower(state, ps.leader.uid) - (oppTurn ? 0 : ps.leader.don * 1000);
  const attackers: Attacker[] = [];
  for (const c of [os.leader, ...os.characters]) {
    if (oppTurn && (c.rested || (c !== os.leader && c.playedOnTurn === state.turn && !hasKeyword(state, c.uid, 'rush')))) continue;
    // Atacar de novo ("set this Leader as active", D20): o DON!! anexado que ainda falta para a habilidade.
    const again = mechanics ? attacksAgain(state, c.uid, !oppTurn) : null;
    attackers.push({
      power: getPower(state, c.uid),
      hits: hasKeyword(state, c.uid, 'doubleAttack') ? 2 : 1,
      blockable: !hasKeyword(state, c.uid, 'unblockable'),
      leader: c === os.leader,
      again: again === null ? null : Math.max(0, again - (oppTurn ? c.don : 0)),
    });
  }
  const onField = (p: PlayerState) => p.donActive + p.donRested + p.leader.don + p.characters.reduce((n, c) => n + c.don, 0) + (p.stage?.don ?? 0);
  let don = oppTurn ? os.donActive : onField(os) + Math.min(2, os.donDeck);
  if (guess?.model) don -= rushFromHand(state, os, don, guess.model, guess.rushMin, attackers, oppTurn ? 0 : 1);

  // DON!! do oponente: primeiro o que falta para cada atacante alcançar o Líder (os mais baratos
  // antes), depois um a um no ataque mais fácil de cobrir (encarece o Counter).
  const live: typeof attackers = [];
  for (const a of attackers.sort((x, y) => y.power - x.power)) {
    const k = Math.max(0, Math.ceil((leaderPower - a.power) / 1000));
    if (k > don) continue;
    // O atacante que ataca de novo leva o DON!! que a habilidade pede, se couber: é um ataque a mais.
    const extra = a.again === null ? 0 : Math.max(0, a.again - k);
    const twice = a.again !== null && k + extra <= don;
    const spent = twice ? k + extra : k;
    don -= spent;
    a.power += spent * 1000;
    live.push(a);
    if (twice) live.push({ ...a, again: null });
  }
  if (!live.length) return 0;
  for (; don > 0; don--) live.reduce((m, a) => (a.power < m.power ? a : m)).power += 1000;

  // Defesa: Blockers nos ataques mais caros; Counters nos mais baratos.
  let blockers = ps.characters.filter(
    (c) => !c.rested && hasKeyword(state, c.uid, 'blocker') && !state.modifiers.some((m) => m.uid === c.uid && m.kind === 'cannotBlock'),
  ).length;
  const open = live.sort((a, b) => b.power - a.power || b.hits - a.hits).filter((a) => {
    if (blockers > 0 && a.blockable) {
      blockers--;
      return false;
    }
    return true;
  });
  open.sort((a, b) => a.power - b.power);

  let hits = open.reduce((n, a) => n + a.hits, 0);
  const pool = handCounters(state, ps);
  const donLeft = { left: ps.donActive };
  // A defesa do campo (D20): o +poder no Líder e o −poder no atacante, uma vez por turno cada, pagos com
  // cartas da mão (primeiro as sem Counter) e DON!!.
  const field = mechanics ? fieldDefenses(state, player, !oppTurn) : [];
  const hand = { free: ps.hand.filter((uid) => cardDef(state, uid).id !== HIDDEN_CARD).length - pool.length };
  for (const a of open) {
    const need = a.power - leaderPower + 1000;
    const rest = need - useFieldDefense(state, ps, field, a, need, pool, hand, donLeft);
    if (rest > 0 && !spendCounters(pool, rest, donLeft)) break;
    hits -= a.hits;
  }
  return hits;
}

interface Attacker {
  power: number;
  hits: number;
  blockable: boolean;
  leader: boolean;
  /** DON!! que ainda falta anexar para atacar de novo (`attacksAgain`); null: ataca uma vez. */
  again: number | null;
}

/**
 * Usa contra o ataque `a` as defesas de campo que ainda sobram, uma a uma (a menor que cobre o que falta
 * sozinha; senão a maior), pagando o custo; devolve o poder que elas cobriram (0 se nenhuma serve). O descarte
 * sai primeiro das cartas sem Counter (`hand.free`), depois do menor Counter da mão.
 */
function useFieldDefense(
  state: GameState,
  ps: PlayerState,
  field: FieldDefense[],
  a: Attacker,
  need: number,
  pool: { value: number; cost: number }[],
  hand: { free: number },
  don: { left: number },
): number {
  const value = (d: FieldDefense) => d.power + (a.leader && !d.vsLeader ? 0 : d.minus);
  const affordable = (d: FieldDefense) =>
    value(d) > 0 &&
    d.restDon <= don.left &&
    d.discard <= hand.free + pool.length &&
    (!d.filter || ps.hand.some((uid) => matchesFilter(cardDef(state, uid), d.filter!)));
  let covered = 0;
  while (covered < need) {
    const usable = field.filter(affordable);
    if (!usable.length) break;
    const left = need - covered;
    const pick = usable.filter((d) => value(d) >= left).sort((x, y) => value(x) - value(y))[0] ?? usable.sort((x, y) => value(y) - value(x))[0];
    field.splice(field.indexOf(pick), 1);
    don.left -= pick.restDon;
    for (let i = 0; i < pick.discard; i++) {
      if (hand.free > 0) hand.free--;
      else pool.splice(pool.indexOf(pool.reduce((m, c) => (c.value < m.value ? c : m))), 1);
    }
    covered += value(pick);
  }
  return covered;
}

/**
 * O [Rush] que o oponente deve ter na mão e que cabe no DON!! dele (mão provável, `handguess.ts`): entra em
 * `attackers` como mais um atacante; devolve o DON!! que ele gasta para baixá-lo. Uma carta [Rush] revelada da mão
 * conta com certeza; as escondidas, quando a chance de ao menos uma ser um [Rush] que cabe passa de `rushMin` — e
 * aí entra o mais provável deles. `draws`: as cartas que ele ainda compra antes de atacar.
 */
function rushFromHand(state: GameState, os: PlayerState, don: number, model: HandModel, rushMin: number, attackers: Attacker[], draws: number): number {
  let known: { power: number; cost: number } | null = null;
  // No próprio turno do bot, a ameaça é a do turno seguinte dele: a carta que ele compra também conta.
  let hidden = draws;
  for (const uid of os.hand) {
    const def = cardDef(state, uid);
    if (def.id === HIDDEN_CARD) {
      hidden++;
      continue;
    }
    if (def.category !== 'character' || !def.keywords.includes('rush')) continue;
    const cost = playCost(state, uid);
    if (cost <= don && (!known || (def.power ?? 0) > known.power)) known = { power: def.power ?? 0, cost };
  }
  if (known) {
    attackers.push({ power: known.power, hits: 1, blockable: true, leader: false, again: null });
    return known.cost;
  }
  const fits = model.rush.filter((r) => r.cost <= don);
  const q = Math.min(1, fits.reduce((s, r) => s + r.p, 0));
  if (!hidden || !fits.length || 1 - (1 - q) ** hidden < rushMin) return 0;
  const best = fits.reduce((m, r) => (r.p > m.p || (r.p === m.p && r.power > m.power) ? r : m));
  attackers.push({ power: best.power, hits: 1, blockable: true, leader: false, again: null });
  return best.cost;
}

/**
 * Quanto custa ao `player` o próximo ataque do oponente: `threatHit` por ataque que passa pela
 * defesa completa (`incomingHits`) e, se nem ela salva o Líder, `lethal`.
 */
export function incomingThreat(state: GameState, player: PlayerId, w: Weights = DEFAULT_WEIGHTS): number {
  if (!w.threat) return 0;
  const hits = incomingHits(state, player, w.oppHand ? { model: w.oppHand, rushMin: w.guessRush } : undefined, w.fieldMechanics > 0);
  return w.threat * (hits * w.threatHit + (hits > state.players[player].life.length ? w.lethal : 0));
}

/**
 * Avaliação da posição para `player`. Pode ser chamada em qualquer momento (meio do turno, meio
 * de uma batalha); compare só avaliações feitas no mesmo ponto da resolução.
 */
export function evaluate(state: GameState, player: PlayerId, w: Weights = DEFAULT_WEIGHTS): number {
  if (state.phase === 'gameover') {
    if (state.winner === null) return 0;
    return state.winner === player ? w.win : -w.win;
  }
  const me = state.players[player];
  const opp = state.players[opponent(player)];
  const oppTurn = state.activePlayer !== player;
  return sideValue(state, w, me, w.handCard, oppTurn, false) - sideValue(state, w, opp, w.handCardOpp, !oppTurn, true) - incomingThreat(state, player, w) + clockValue(state, player, w);
}

/** O termo do relógio (D21): `clockKill` pelo quanto o bot está perto de fechar, menos `clockDie` pelo quanto ele está perto de cair. */
export function clockValue(state: GameState, player: PlayerId, w: Weights = DEFAULT_WEIGHTS, terms?: EvalTerms): number {
  if (!w.clockKill && !w.clockDie) return 0;
  const c = clock(state, player, w.oppHand ? { ...DEFAULT_CLOCK, model: w.oppHand } : DEFAULT_CLOCK);
  const kill = w.clockKill * clockDanger(c.kill, DEFAULT_CLOCK.horizon);
  const die = w.clockDie * clockDanger(c.die, DEFAULT_CLOCK.horizon);
  add(terms, 'clockKill', kill);
  add(terms, 'clockDie', -die);
  return kill - die;
}
