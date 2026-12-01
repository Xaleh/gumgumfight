// Cancelar o "Pagar e usar" de um efeito disparado no turno do oponente: o jogador aceitou o custo
// opcional ([On Your Opponent's Attack] do Trafalgar Law OP14-009), mudou de ideia antes de marcar as
// cartas da mão e tem de poder voltar à pergunta (e dizer "Não usar").

import { describe, expect, it } from 'vitest';
import { legalActions } from '../src/actions';
import { applyAction, createGame } from '../src/engine';
import type { CardData, DeckList, GameState } from '../src/types';
import { cards, kid, luffy, putOnField, toTurn } from './helpers';

const LAW: CardData = {
  id: 'OP14-009',
  name: 'Trafalgar Law',
  category: 'character',
  colors: ['red'],
  cost: 7,
  power: 10000,
  attributes: ['Slash'],
  types: ['Heart Pirates', 'Supernovas'],
  text: "[Rush] (This card can attack on the turn in which it is played.) [On Your Opponent's Attack] [Once Per Turn] You may trash 2 cards from your hand: Select your Leader and 1 Character. Swap the base power of the selected cards with each other during this battle.",
  set: 'OP14',
  rarity: 'SR',
};

/** O deck do Luffy (ST01) com 4 Law no lugar de 4 cartas quaisquer. */
function withLaw(): DeckList {
  let left = 4;
  const list = luffy.cards.map((c) => {
    const take = Math.min(left, c.count);
    left -= take;
    return { ...c, count: c.count - take };
  });
  return { ...luffy, cards: [...list.filter((c) => c.count > 0), { id: LAW.id, count: 4 }] };
}

/** O jogador 1 ataca o Líder do jogador 0, que tem o Law em campo: a pergunta do custo abre para o 0. */
function lawAsks(): { s: GameState; law: string } {
  let s = createGame({
    seed: 3,
    firstPlayer: 1,
    cards: [...cards, LAW],
    players: [
      { name: 'Eu', deck: withLaw() },
      { name: 'Op', deck: kid },
    ],
  });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = toTurn(s, 3);
  const law = putOnField(s, 0, LAW.id);
  const attack = legalActions(s, 1).find((a) => a.type === 'attack' && a.target === s.players[0].leader.uid);
  s = applyAction(s, attack!);
  expect(s.pending).toMatchObject({ kind: 'confirm', player: 0, source: law });
  return { s, law };
}

describe('cancelar o "Pagar e usar" de um efeito disparado', () => {
  it('na escolha das cartas do custo, volta à pergunta e deixa não usar o efeito', () => {
    const { s: asked, law } = lawAsks();
    const hand = [...asked.players[0].hand];
    let s = applyAction(asked, { type: 'answer', player: 0, yes: true });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0, source: law, min: 2 });
    expect(legalActions(s, 0)).toContainEqual({ type: 'cancel', player: 0 });

    s = applyAction(s, { type: 'cancel', player: 0 });
    expect(s.pending).toMatchObject({ kind: 'confirm', player: 0, source: law });
    expect(s.players[0].hand).toEqual(hand);
    expect(s.log.at(-1)?.key).toBe('log.cancelEffect');

    s = applyAction(s, { type: 'answer', player: 0, yes: false });
    expect(s.players[0].hand).toEqual(hand);
    expect(s.players[0].trash).toEqual([]);
    expect(s.pending).toMatchObject({ kind: 'counter', player: 0 });
  });

  it('depois que o efeito termina, a etapa de Counter já não desfaz o efeito', () => {
    let { s } = lawAsks();
    s = applyAction(s, { type: 'answer', player: 0, yes: true });
    const pick = s.pending!.kind === 'selectTargets' ? s.pending!.options.slice(0, 2) : [];
    s = applyAction(s, { type: 'choose', player: 0, uids: pick });
    // A troca de poder (mesmo efeito) ainda pode ser cancelada.
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0 });
    expect(legalActions(s, 0)).toContainEqual({ type: 'cancel', player: 0 });
    s = applyAction(s, { type: 'choose', player: 0, uids: s.pending!.kind === 'selectTargets' ? [s.pending!.options[0]] : [] });
    expect(s.pending).toMatchObject({ kind: 'counter', player: 0 });
    expect(legalActions(s, 0)).not.toContainEqual({ type: 'cancel', player: 0 });
    expect(s.players[0].trash).toEqual(pick);
  });
});
