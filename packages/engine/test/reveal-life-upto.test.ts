// "Reveal up to 1 card from the top of your Life cards" (OP15-119 Monkey.D.Luffy): revelar é opcional.
// Quem revela 0 cartas não ganha poder nenhum (não há carta, logo não há custo para contar).
import { describe, expect, it } from 'vitest';
import { buildCardDef } from '../src/cards';
import { translateCardPt } from '../src/i18n/render';
import { applyAction, createGame, getPower } from '../src/engine';
import type { CardData, GameState } from '../src/types';
import { cards as baseCards, kid, luffy, putOnField, toTurn } from './helpers';

const skyLuffy: CardData = {
  id: 'OP15-119',
  name: 'Monkey.D.Luffy',
  category: 'character',
  colors: ['yellow'],
  cost: 5,
  power: 7000,
  attributes: ['Strike'],
  types: ['Sky Island', 'Straw Hat Crew'],
  text:
    'If you have 6 or more DON!! cards on your field, this Character gains [Rush].\n' +
    'When your opponent activates an Event or [Blocker], reveal up to 1 card from the top of your Life cards. ' +
    'This Character gains +1000 power during this turn per 1 cost on the revealed card.',
  set: 'OP15',
};
const cards = [...baseCards, skyLuffy];

/** Luffy (OP15-119) do jogador 0 ataca; o jogador 1 bloqueia com Capone "Gang" Bege (ST02-004). */
function blocked(): { s: GameState; luffyUid: string } {
  let s = createGame({ seed: 1, firstPlayer: 0, cards, players: [{ name: 'A', deck: luffy }, { name: 'B', deck: kid }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  s = toTurn(s, 3);
  // Troca uma carta do deck pelo Luffy e põe em campo, já podendo atacar.
  const uid = s.players[0].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId: skyLuffy.id };
  s.defs[skyLuffy.id] ??= buildCardDef(skyLuffy);
  s.players[0].characters.push({ uid, rested: false, don: 0, playedOnTurn: 0 });
  // O topo da Vida (o último da lista) com custo conhecido.
  const top = s.players[0].life[s.players[0].life.length - 1];
  s.cards[top] = { ...s.cards[top], cardId: 'ST01-006' };
  s.players[1].hand = [];
  const bege = putOnField(s, 1, 'ST02-004');
  s = applyAction(s, { type: 'attack', player: 0, attacker: uid, target: s.players[1].leader.uid });
  s = applyAction(s, { type: 'choose', player: 1, uids: [bege] });
  return { s, luffyUid: uid };
}

describe('Reveal up to 1 card from the top of your Life (OP15-119 Luffy)', () => {
  it('o leitor marca o "up to" e a tradução diz "até 1"', () => {
    const def = buildCardDef(skyLuffy);
    expect(def.abilities[1].steps[0]).toEqual({ do: 'revealLifeTop', upTo: true });
    expect(translateCardPt(skyLuffy).text).toContain('revele até 1 carta do topo da sua Vida');
  });

  it('pergunta antes de revelar; recusando, não revela nem ganha poder', () => {
    let { s, luffyUid } = blocked();
    expect(s.pending).toMatchObject({ kind: 'confirm', player: 0 });
    const before = getPower(s, luffyUid);
    s = applyAction(s, { type: 'answer', player: 0, yes: false });
    expect(getPower(s, luffyUid)).toBe(before);
    expect(s.log.some((l) => l.key === 'revealsLifeTop')).toBe(false);
  });

  it('aceitando, revela e ganha +1000 por custo da carta revelada', () => {
    let { s, luffyUid } = blocked();
    const top = s.players[0].life[s.players[0].life.length - 1];
    const cost = s.defs[s.cards[top].cardId].cost ?? 0;
    expect(cost).toBeGreaterThan(0);
    const before = getPower(s, luffyUid);
    s = applyAction(s, { type: 'answer', player: 0, yes: true });
    expect(getPower(s, luffyUid)).toBe(before + 1000 * cost);
  });
});
