// Etapa de Counter: o que a mão ainda pode fazer pelo atacado. Serve aos botões de decisão (mesa de dois e Yonko)
// para não deixar o ataque passar sem querer: no celular, o toque que confirmava o último pedido de um Evento
// [Counter] (Gum-Gum Giant: usar, opção, descartar, alvo) caía no "Não usar mais Counter" que aparece no mesmo
// lugar, e "Usar Counter +X" encerrava a etapa mesmo quando a soma marcada não segurava o ataque.

import { counterValue, eventCounterPower, type GameState, getPower, hasKeyword, locate } from '@gumgum/engine';

export interface CounterOutlook {
  atk: number;
  /** Poder do atacado, com os Counters já usados e os marcados (`extra`). */
  def: number;
  /** O ataque passa como está. */
  hits: boolean;
  /** Quanto falta para segurar (0 quando já segura). */
  need: number;
  /** O que as cartas de Counter da mão ainda somam (valor dos Personagens e o poder que os Eventos dão agora). */
  inHand: number;
  /** Com o que resta na mão, o ataque não passa. */
  canHold: boolean;
  /** O golpe acerta o Líder sem Vida bastante: quem defende perde a partida. */
  lethal: boolean;
  /** Já houve Counter nesta batalha: o atacado carrega um bônus de poder "até o fim da batalha". */
  countered: boolean;
  /**
   * Encerrar a etapa agora pede o segundo toque: a mão segura o ataque e, ou o golpe acaba a partida, ou quem
   * defende já começou a segurar e parou no meio. Deixar passar um ataque com Counter na mão, sem ter usado
   * nenhum, é comum de propósito (poupar cartas tomando um dano na Vida): esse não pede nada.
   */
  confirmPass: boolean;
}

/**
 * A batalha em andamento vista por quem defende. `options`: as cartas da mão que servem de Counter agora;
 * `marked`: as já marcadas para usar (somam ao atacado e saem do que resta na mão).
 */
export function counterOutlook(state: GameState, options: string[], marked: string[] = []): CounterOutlook | null {
  const b = state.battle;
  if (!b) return null;
  const atk = getPower(state, b.attacker) ?? 0;
  const extra = marked.reduce((sum, u) => sum + counterValue(state, u), 0);
  const def = (getPower(state, b.target) ?? 0) + extra;
  const hits = atk >= def;
  const rest = options.filter((u) => !marked.includes(u));
  // O Evento que tira poder do atacante vale o mesmo que somar ao atacado.
  const inHand = rest.reduce((sum, u) => sum + counterValue(state, u) + Math.abs(eventCounterPower(state, u)), 0);
  const at = locate(state, b.target);
  const lethal =
    hits && at?.zone === 'leader' && state.players[at.player].life.length < (hasKeyword(state, b.attacker, 'doubleAttack') ? 2 : 1);
  const countered = state.modifiers.some((m) => m.uid === b.target && m.kind === 'power' && m.duration === 'battle');
  const canHold = hits && def + inHand > atk;
  return { atk, def, hits, need: hits ? atk - def + 1000 : 0, inHand, canHold, lethal, countered, confirmPass: canHold && (lethal || countered) };
}

/**
 * Chave da etapa de Counter: muda quando algo nela muda (um Counter usado, uma carta comprada, outro ataque).
 * Os botões de decisão reiniciam a espera contra o toque duplo a cada mudança.
 */
export function counterStepKey(state: GameState, options: string[]): string {
  const b = state.battle;
  if (!b) return '';
  return [b.attacker, b.target, getPower(state, b.attacker), getPower(state, b.target), options.join(',')].join('|');
}
