// Etapa de Counter: o que a mão ainda segura, e a chave que reinicia a espera dos botões de decisão.
import { applyAction, type CardData, cardDef, counterValue, createGame, type DeckList, eventCounterPower, type GameState, getPower, legalActions } from '@gumgum/engine';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { counterOutlook, counterStepKey } from '../src/game/counterStep';

const DATA = join(__dirname, '../../../data');
const load = (p: string) => JSON.parse(readFileSync(join(DATA, p), 'utf8'));
const cards: CardData[] = load('cards/st01.json').cards;
const luffy: DeckList = load('decks/st01-luffy.json');

/** Turno 3: o Líder do jogador 0, com 2 DON!!, ataca o Líder do jogador 1; para na etapa de Counter do jogador 1. */
function counterStep(): GameState {
  let s = createGame({ seed: 7, firstPlayer: 0, cards, players: [{ name: 'A', deck: luffy }, { name: 'B', deck: luffy }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  while (s.turn < 3) s = applyAction(s, { type: 'endTurn', player: s.activePlayer });
  const leader = s.players[0].leader.uid;
  for (let i = 0; i < 2; i++) s = applyAction(s, { type: 'attachDon', player: 0, target: leader });
  s = applyAction(s, { type: 'attack', player: 0, attacker: leader, target: s.players[1].leader.uid });
  for (let i = 0; i < 10 && s.pending?.kind !== 'counter'; i++) {
    const p = s.pending!;
    // Sem Blocker e sem efeitos "When Attacking": só a passagem pelas perguntas até a etapa de Counter.
    const a = legalActions(s, p.player).find((x) => x.type === 'pass' || (x.type === 'choose' && x.uids.length === 0) || (x.type === 'answer' && !x.yes));
    s = applyAction(s, a!);
  }
  expect(s.pending?.kind).toBe('counter');
  return s;
}

const options = (s: GameState) => (s.pending?.kind === 'counter' ? s.pending.options : []);

describe('counterOutlook', () => {
  it('o ataque passa e a mão segura: quanto falta e quanto há', () => {
    const s = counterStep();
    const o = counterOutlook(s, options(s))!;
    expect(o.atk).toBe(getPower(s, s.battle!.attacker));
    expect(o.def).toBe(getPower(s, s.battle!.target));
    expect(o.hits).toBe(true);
    expect(o.need).toBe(o.atk - o.def + 1000);
    // O Evento [Counter] (Guard Point, +3000) conta pelo poder que dá agora.
    expect(options(s).some((u) => cardDef(s, u).category === 'event' && eventCounterPower(s, u) > 0)).toBe(true);
    expect(o.inHand).toBe(options(s).reduce((sum, u) => sum + counterValue(s, u) + Math.abs(eventCounterPower(s, u)), 0));
    expect(o.canHold).toBe(o.def + o.inHand > o.atk);
    // Com Vida, o golpe não acaba a partida.
    expect(o.lethal).toBe(false);
  });

  it('os marcados somam ao atacado e saem do que resta na mão', () => {
    const s = counterStep();
    const opts = options(s);
    const first = opts.find((u) => counterValue(s, u) > 0)!;
    const before = counterOutlook(s, opts)!;
    const after = counterOutlook(s, opts, [first])!;
    expect(after.def).toBe(before.def + counterValue(s, first));
    expect(after.inHand).toBe(before.inHand - counterValue(s, first));
  });

  it('sem Counter na mão não segura; sem Vida, o golpe no Líder é letal', () => {
    const s = counterStep();
    expect(counterOutlook(s, [])!.canHold).toBe(false);
    s.players[1].life = [];
    const o = counterOutlook(s, options(s))!;
    expect(o.lethal).toBe(true);
    // Defendido, nada é letal nem pede proteção.
    const all = counterOutlook(s, options(s), options(s))!;
    expect(all.hits).toBe(false);
    expect(all.lethal).toBe(false);
    expect(all.canHold).toBe(false);
    expect(all.need).toBe(0);
  });

  it('segundo toque para passar: só com golpe letal ou com a defesa parada no meio, e com a mão segurando', () => {
    const s = counterStep();
    // Começo da defesa, com Vida: deixar passar de propósito é comum, não pede nada.
    expect(counterOutlook(s, options(s))!.confirmPass).toBe(false);
    // Letal.
    const noLife = structuredClone(s);
    noLife.players[1].life = [];
    expect(counterOutlook(noLife, options(noLife))!.confirmPass).toBe(true);
    expect(counterOutlook(noLife, [])!.confirmPass).toBe(false);
    // Usou um Counter de +1000 e o ataque ainda passa: a defesa parou no meio.
    const small = options(s).find((u) => counterValue(s, u) === 1000)!;
    const next = applyAction(s, { type: 'counter', player: 1, uid: small });
    const o = counterOutlook(next, options(next))!;
    expect(o.countered).toBe(true);
    expect(o.hits).toBe(true);
    expect(o.confirmPass).toBe(o.canHold);
    expect(o.canHold).toBe(true);
  });

  it('fora de batalha: nada a dizer', () => {
    const s = counterStep();
    expect(counterOutlook({ ...s, battle: null }, [])).toBeNull();
    expect(counterStepKey({ ...s, battle: null }, [])).toBe('');
  });
});

describe('counterStepKey', () => {
  it('muda quando um Counter é usado (poder do atacado e cartas da mão mudam)', () => {
    const s = counterStep();
    const key = counterStepKey(s, options(s));
    expect(counterStepKey(s, options(s))).toBe(key);
    const uid = options(s).find((u) => counterValue(s, u) > 0)!;
    const next = applyAction(s, { type: 'counter', player: 1, uid });
    expect(next.pending?.kind).toBe('counter');
    expect(counterStepKey(next, options(next))).not.toBe(key);
  });
});
