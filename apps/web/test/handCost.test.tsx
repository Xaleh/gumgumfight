// O custo que a carta mostra na mão é o que custa jogá-la agora (o mesmo do botão Jogar), com as auras do campo
// (Abyss Pentagram OP18-097) e as reduções da próxima jogada. Na mão, custo menor fica verde (vantagem).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyAction, buildCardDef, type CardData, createGame, type GameState, playCost } from '@gumgum/engine';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CardView } from '../src/components/CardView';
import { I18nProvider } from '../src/i18n';
import { SettingsProvider } from '../src/settings';

const st01 = (JSON.parse(readFileSync(join(__dirname, '../../../data/cards/st01.json'), 'utf8')) as { cards: CardData[] }).cards;
const gunko: CardData = { id: 'OP18-060', name: 'Saint Gunko', category: 'leader', colors: ['purple', 'black'], life: 4, power: 5000, types: ['Celestial Dragons', 'Holy Knights of God'], text: '' };
const abyss: CardData = {
  id: 'OP18-097',
  name: 'Abyss Pentagram',
  category: 'stage',
  colors: ['black'],
  cost: 1,
  types: ['Celestial Dragons', 'Holy Knights of God', 'Five Elders'],
  text: 'If your Leader has the {Celestial Dragons} type, the cost of playing {Holy Knights of God} or {Five Elders} type Character cards with a cost of 2 or more from your hand will be reduced by 1. [On Play] Draw 1 card and trash 2 cards from the top of your deck.',
};
const mars: CardData = { id: 'OP13-091', name: 'St. Marcus Mars', category: 'character', colors: ['black'], cost: 6, power: 5000, types: ['Celestial Dragons', 'Five Elders'], text: '' };
const cards = [...st01, gunko, abyss, mars];

function game(): GameState {
  let s = createGame({
    seed: 7,
    firstPlayer: 0,
    cards,
    players: [
      { name: 'A', deck: { id: 'a', name: 'a', leader: gunko.id, cards: [{ id: 'ST01-006', count: 50 }] } },
      { name: 'B', deck: { id: 'b', name: 'b', leader: 'ST01-001', cards: [{ id: 'ST01-006', count: 50 }] } },
    ],
  });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  return applyAction(s, { type: 'mulligan', player: 1, redraw: false });
}
/** Troca a carta do topo do deck do jogador 0 por `card` (mutação direta, só para testes). */
function take(s: GameState, card: CardData): string {
  const uid = s.players[0].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId: card.id };
  s.defs[card.id] ??= buildCardDef(card);
  return uid;
}
/** O selo de custo da carta desenhada (modo texto): classes e número. */
function costBadge(s: GameState, uid: string, fc?: GameState['players'][0]['characters'][0]) {
  const html = renderToStaticMarkup(
    createElement(SettingsProvider, { locale: 'pt-BR', children: createElement(I18nProvider, { locale: 'pt-BR', children: createElement(CardView, { state: s, uid, fc }) }) }),
  );
  const m = html.match(/<span class="badge cost-badge ?([^"]*)"[^>]*>(\d+)<\/span>/);
  return { tone: m?.[1] ?? null, cost: Number(m?.[2]) };
}

describe('custo da carta na mão', () => {
  it('sem redução mostra o custo impresso, sem cor', () => {
    const s = game();
    const m = take(s, mars);
    s.players[0].hand.push(m);
    expect(costBadge(s, m)).toEqual({ tone: '', cost: 6 });
  });

  it('com a Abyss Pentagram em campo mostra 5, em verde (vantagem)', () => {
    const s = game();
    const m = take(s, mars);
    s.players[0].hand.push(m);
    s.players[0].stage = { uid: take(s, abyss), rested: false, don: 0, playedOnTurn: 0 };
    expect(costBadge(s, m)).toEqual({ tone: 'cheaper', cost: 5 });
    expect(costBadge(s, m).cost).toBe(playCost(s, m));
  });

  it('a redução da próxima jogada também aparece na mão', () => {
    const s = game();
    const m = take(s, mars);
    s.players[0].hand.push(m);
    s.costReductions = [{ player: 0, filter: { category: 'character' }, amount: 2 }];
    expect(costBadge(s, m)).toEqual({ tone: 'cheaper', cost: 4 });
  });

  it('em campo volta ao custo impresso (a redução vale só para jogar)', () => {
    const s = game();
    const m = take(s, mars);
    const fc = { uid: m, rested: false, don: 0, playedOnTurn: 0 };
    s.players[0].characters.push(fc);
    s.players[0].stage = { uid: take(s, abyss), rested: false, don: 0, playedOnTurn: 0 };
    expect(costBadge(s, m, fc)).toEqual({ tone: '', cost: 6 });
  });
});
