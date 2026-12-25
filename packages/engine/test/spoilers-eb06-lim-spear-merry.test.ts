// Spoilers de 25/12/2026 (Cardkaizoku), com o texto como veio do site:
// - EB06-018 Lim: "[Activate: Main] [Once Per Turn] If you do not have another [Lim] Character with a base cost of 5,
//   set up to 2 of your DON!! cards as active." (só outra [Lim] de custo base 5 impede).
// - EB06-020 Mighty Battle Spear: "[Main] Give up to 3 rested DON!! cards to 1 of your [Krieg] cards. Then, choose
//   one: • … • …" (a escolha acontece mesmo sem DON!! dado).
// - EB06-051 Going Merry: "[Opponent's Turn] The base power of all of your {Straw Hat Crew} type Characters with 1000
//   base power becomes 6000."

import { describe, expect, it } from 'vitest';
import { legalActions } from '../src/actions';
import { chooseBotAction } from '../src/bot/simple';
import { automationStatus, buildCardDef, parseCard } from '../src/cards';
import { applyAction, createGame, getPower } from '../src/engine';
import { translateCardPt } from '../src/i18n/render';
import type { CardData, DeckList, GameState, PlayerId } from '../src/types';
import { cards as baseCards, toTurn } from './helpers';

const lim: CardData = {
  id: 'EB06-018',
  name: 'Lim',
  category: 'character',
  colors: ['green'],
  cost: 5,
  power: 3000,
  counter: 1000,
  attributes: ['Wisdom'],
  types: ['ODYSSEY'],
  text: '[On Play] / [On K.O.] Look at 5 cards from the top of your deck; reveal up to 2 {ODYSSEY} type cards and add them to your hand. Then, place the rest at the bottom of your deck in any order.\n[Activate: Main] [Once Per Turn] If you do not have another [Lim] Character with a base cost of 5, set up to 2 of your DON!! cards as active.',
};
const spear: CardData = {
  id: 'EB06-020',
  name: 'Mighty Battle Spear',
  category: 'event',
  colors: ['green'],
  cost: 2,
  types: ['East Blue', 'Krieg Pirates'],
  text: "[Main] Give up to 3 rested DON!! cards to 1 of your [Krieg] cards. Then, choose one:\n• K.O. up to 1 of your opponent's rested Characters with a cost of 4 or less.\n• Up to 1 of your opponent's rested Characters with a cost of 7 or less will not become active in your opponent's next Refresh Phase.",
};
const merry: CardData = {
  id: 'EB06-051',
  name: 'Going Merry',
  category: 'stage',
  colors: ['black'],
  cost: 1,
  types: ['East Blue', 'Straw Hat Crew'],
  text: "[Opponent's Turn] The base power of all of your {Straw Hat Crew} type Characters with 1000 base power becomes 6000.\n[On Play] If your Leader is [Monkey.D.Luffy], draw 1 card. Then, you may trash 4 cards from the top of your deck.",
};
const extra: CardData[] = [
  { id: 'SKY-100', name: 'Capitão', category: 'leader', colors: ['green'], life: 5, power: 5000, types: [], text: '' },
  { id: 'SKY-001', name: 'Recruta', category: 'character', colors: ['green'], cost: 1, power: 1000, types: [], text: '' },
  { id: 'SKY-002', name: 'Lim', category: 'character', colors: ['green'], cost: 3, power: 4000, types: ['ODYSSEY'], text: '' },
  { id: 'SKY-003', name: 'Krieg', category: 'character', colors: ['green'], cost: 4, power: 5000, types: ['East Blue'], text: '' },
  { id: 'SKY-004', name: 'Custo 4', category: 'character', colors: ['green'], cost: 4, power: 5000, types: [], text: '' },
  { id: 'SKY-007', name: 'Custo 7', category: 'character', colors: ['green'], cost: 7, power: 8000, types: [], text: '' },
  { id: 'SKY-008', name: 'Custo 8', category: 'character', colors: ['green'], cost: 8, power: 9000, types: [], text: '' },
  { id: 'SKY-011', name: 'Chapéu 1000', category: 'character', colors: ['black'], cost: 1, power: 1000, types: ['Straw Hat Crew'], text: '' },
  { id: 'SKY-012', name: 'Chapéu 2000', category: 'character', colors: ['black'], cost: 2, power: 2000, types: ['Straw Hat Crew'], text: '' },
];
const cards = [...baseCards, lim, spear, merry, ...extra];
const deck: DeckList = { id: 'd', name: 'd', leader: 'SKY-100', cards: [{ id: 'SKY-001', count: 50 }] };

/** Turno 5, vez do jogador 0, com DON!! de sobra. */
function game(): GameState {
  let s = createGame({ seed: 7, firstPlayer: 0, cards, players: [{ name: 'A', deck }, { name: 'B', deck }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  return toTurn(s, 5);
}
/** Troca a carta do fundo do deck por `cardId` (mutação direta, só para testes). */
const swap = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = s.players[player].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId };
  s.defs[cardId] ??= buildCardDef(cards.find((c) => c.id === cardId)!);
  return uid;
};
const field = (s: GameState, player: PlayerId, cardId: string, rested = false) => {
  const uid = swap(s, player, cardId);
  s.players[player].characters.push({ uid, rested, don: 0, playedOnTurn: 0 });
  return uid;
};
const toHand = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = swap(s, player, cardId);
  s.players[player].hand.push(uid);
  return uid;
};
const uidsOf = (s: GameState, uid: string) => s.players.flatMap((p) => p.characters).find((c) => c.uid === uid);

const PT: Array<[CardData, string]> = [
  [
    lim,
    '[Ao Jogar]/[Ao ser Nocauteado] Olhe as 5 cartas do topo do seu deck; revele até 2 cartas do tipo {ODYSSEY} e adicione à sua mão. Depois, coloque o resto no fundo do seu deck em qualquer ordem.\n' +
      '[Ativar: Principal] [Uma Vez por Turno] Se você não tiver outro Personagem [Lim] com custo base 5, deixe até 2 dos seus DON!! ativos.',
  ],
  [
    spear,
    '[Principal] Dê até 3 DON!! virados a 1 das suas cartas [Krieg]. Depois, escolha um: • Nocauteie (K.O.) até 1 Personagem virado do oponente com custo 4 ou menos. • Até 1 Personagem virado do oponente com custo 7 ou menos não fica ativo na próxima Fase de Renovação do oponente.',
  ],
  [
    merry,
    '[Turno do Oponente] Os seus Personagens com 1000 de poder base do tipo {Straw Hat Crew} ficam com poder base 6000.\n' +
      '[Ao Jogar] Se o seu Líder for [Monkey.D.Luffy], compre 1 carta. Depois, você pode descartar 4 cartas do topo do seu deck.',
  ],
];
it.each(PT.map(([card, text]) => ({ name: `${card.id} ${card.name}`, card, text })))('$name: a carta é lida por inteiro e a tradução sai completa', ({ card, text }) => {
  expect(parseCard(card).unparsed).toEqual([]);
  expect(automationStatus(card)).toBe('auto');
  expect(translateCardPt(card)).toMatchObject({ complete: true, text });
});

describe('EB06-018 Lim', () => {
  const activate = (s: GameState) => legalActions(s, 0).find((a) => a.type === 'activate');

  it('sem outra [Lim] de custo base 5, deixa até 2 DON!! ativos, uma vez por turno', () => {
    let s = game();
    field(s, 0, lim.id);
    field(s, 0, 'SKY-002'); // [Lim] de custo 3 não impede
    const ps = s.players[0];
    ps.donRested += ps.donActive;
    ps.donActive = 0;
    const rested = ps.donRested;
    s = applyAction(s, activate(s)!);
    while (s.pending) s = applyAction(s, chooseBotAction(s, s.pending.player));
    expect(s.players[0]).toMatchObject({ donActive: 2, donRested: rested - 2 });
    expect(activate(s)).toBeUndefined();
  });

  it('com outra [Lim] de custo base 5, nenhum DON!! fica ativo', () => {
    let s = game();
    field(s, 0, lim.id);
    field(s, 0, lim.id);
    const ps = s.players[0];
    ps.donRested += ps.donActive;
    ps.donActive = 0;
    const a = activate(s);
    if (a) s = applyAction(s, a);
    while (s.pending) s = applyAction(s, chooseBotAction(s, s.pending.player));
    expect(s.players[0].donActive).toBe(0);
  });
});

describe('EB06-020 Mighty Battle Spear', () => {
  /** Joga o Evento e responde os DON!! dados (se houver [Krieg]) até a pergunta da escolha. */
  const play = (s: GameState, krieg?: string) => {
    const uid = toHand(s, 0, spear.id);
    s = applyAction(s, { type: 'playCard', player: 0, uid });
    if (krieg) {
      expect(s.pending?.kind).toBe('selectTargets');
      expect((s.pending as { options: string[] }).options).toEqual([krieg]);
      s = applyAction(s, { type: 'choose', player: 0, uids: [krieg] });
      expect(s.pending).toMatchObject({ promptKey: 'engine.howManyDonToGive', options: ['3', '2', '1'] });
      s = applyAction(s, { type: 'option', player: 0, index: 0 });
    }
    expect(s.pending).toMatchObject({ kind: 'option', player: 0 });
    return s;
  };

  it('dá DON!! virados ao [Krieg] e nocauteia um Personagem virado de custo 4 ou menos', () => {
    let s = game();
    const krieg = field(s, 0, 'SKY-003');
    const four = field(s, 1, 'SKY-004', true);
    field(s, 1, 'SKY-004'); // ativo
    field(s, 1, 'SKY-007', true);
    s.players[0].donRested += 1;
    s.players[0].donActive -= 1; // com os 2 do custo: 3 virados
    s = play(s, krieg);
    expect(uidsOf(s, krieg)!.don).toBe(3);
    s = applyAction(s, { type: 'option', player: 0, index: 0 });
    expect((s.pending as { options: string[] }).options).toEqual([four]);
    s = applyAction(s, { type: 'choose', player: 0, uids: [four] });
    expect(s.players[1].trash).toContain(four);
  });

  it('sem [Krieg] a escolha continua valendo: o de custo 7 não fica ativo na próxima Fase de Renovação', () => {
    let s = game();
    const seven = field(s, 1, 'SKY-007', true);
    const eight = field(s, 1, 'SKY-008', true);
    s = applyAction(play(s), { type: 'option', player: 0, index: 1 });
    expect((s.pending as { options: string[] }).options).toEqual([seven]);
    s = applyAction(s, { type: 'choose', player: 0, uids: [seven] });
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(uidsOf(s, seven)!.rested).toBe(true);
    expect(uidsOf(s, eight)!.rested).toBe(false);
  });

  it('"If X, A. Then, choose one" continua ⚙: a escolha dependeria da condição', () => {
    const cond = { ...spear, id: 'SKY-020', text: spear.text.replace('Give up', 'If you have 1 or less Life cards, give up') };
    expect(automationStatus(cond)).not.toBe('auto');
  });
});

describe('EB06-051 Going Merry', () => {
  it('no turno do oponente, só os {Straw Hat Crew} de 1000 de poder base passam a 6000', () => {
    let s = game();
    s.players[0].stage = { uid: swap(s, 0, merry.id), rested: false, don: 0, playedOnTurn: 0 };
    const straw = field(s, 0, 'SKY-011');
    const straw2 = field(s, 0, 'SKY-012');
    const other = field(s, 0, 'SKY-001');
    const theirs = field(s, 1, 'SKY-011');
    const powers = () => [straw, straw2, other, theirs].map((u) => getPower(s, u));
    expect(powers()).toEqual([1000, 2000, 1000, 1000]);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(powers()).toEqual([6000, 2000, 1000, 1000]);
    s = applyAction(s, { type: 'endTurn', player: 1 });
    expect(powers()).toEqual([1000, 2000, 1000, 1000]);
  });
});
