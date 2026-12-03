// Spoiler de 03/12/2026 (Cardkaizoku), com o texto como veio do site:
// - EB06-024 Buggy: "When this Character's attack deals damage to your opponent, you may trash 3 cards from the top
//   of your or your opponent's deck." e "[On K.O.] You may trash 4 cards from the top of your or your opponent's deck."
// O gatilho é o de "deals damage to your opponent's Life"; o descarte é de um deck só, à escolha de quem usa o
// efeito, e recusar é uma opção da mesma pergunta.

import { describe, expect, it } from 'vitest';
import { chooseBotAction } from '../src/bot/simple';
import { automationStatus, buildCardDef, parseCard } from '../src/cards';
import { applyAction, createGame, YONKO_TABLE } from '../src/engine';
import { translateCardPt } from '../src/i18n/render';
import type { CardData, DeckList, GameState, PlayerId } from '../src/types';
import { cards as baseCards, noDefense, toTurn } from './helpers';

const buggy: CardData = {
  id: 'EB06-024',
  name: 'Buggy',
  category: 'character',
  colors: ['blue'],
  cost: 3,
  power: 5000,
  attributes: ['Slash'],
  types: ['East Blue', 'Buggy Pirates'],
  text: "When this Character's attack deals damage to your opponent, you may trash 3 cards from the top of your or your opponent's deck.\n[On K.O.] You may trash 4 cards from the top of your or your opponent's deck.",
};
const extra: CardData[] = [
  { id: 'EBY-100', name: 'Capitão', category: 'leader', colors: ['blue'], life: 5, power: 5000, types: [], text: '' },
  { id: 'EBY-101', name: 'Muralha', category: 'leader', colors: ['blue'], life: 5, power: 6000, types: [], text: '' },
  { id: 'EBY-001', name: 'Recruta', category: 'character', colors: ['blue'], cost: 1, power: 1000, types: [], text: '' },
  // Sem "you may": um dos dois decks tem de ser escolhido.
  { id: 'EBY-002', name: 'Mohji', category: 'character', colors: ['blue'], cost: 1, power: 2000, types: [], text: "[On Play] Trash 2 cards from the top of your or your opponent's deck." },
  // Só o deck do oponente: não há o que escolher.
  { id: 'EBY-003', name: 'Cabaji', category: 'character', colors: ['blue'], cost: 1, power: 2000, types: [], text: "[On Play] Trash 2 cards from the top of your opponent's deck." },
];
const cards = [...baseCards, buggy, ...extra];

const deck = (leader: string): DeckList => ({ id: leader, name: leader, leader, cards: [{ id: 'EBY-001', count: 50 }] });

/** Turno 3, vez do jogador 0. */
function game(leaders: [string, string] = ['EBY-100', 'EBY-100']): GameState {
  let s = createGame({ seed: 7, firstPlayer: 0, cards, players: [{ name: 'A', deck: deck(leaders[0]) }, { name: 'B', deck: deck(leaders[1]) }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  return toTurn(s, 3);
}
/** Troca a carta do fundo do deck por `cardId` (mutação direta, só para testes). */
const swap = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = s.players[player].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId };
  s.defs[cardId] ??= buildCardDef(cards.find((c) => c.id === cardId)!);
  return uid;
};
/** Coloca `cardId` direto no campo, sem [On Play]. */
const field = (s: GameState, player: PlayerId, cardId: string, rested = false) => {
  const uid = swap(s, player, cardId);
  s.players[player].characters.push({ uid, rested, don: 0, playedOnTurn: 0 });
  return uid;
};
/** Joga `cardId` da mão do jogador da vez, com DON!! de sobra. */
const play = (s: GameState, cardId: string) => {
  const p = s.activePlayer;
  const uid = swap(s, p, cardId);
  s.players[p].hand.push(uid);
  s.players[p].donActive = 10;
  return applyAction(s, { type: 'playCard', player: p, uid });
};
/** O Buggy do jogador 0 ataca o Líder do jogador 1, que não se defende. */
const buggyHits = (s: GameState, uid: string) => noDefense(applyAction(s, { type: 'attack', player: 0, attacker: uid, target: s.players[1].leader.uid }));

const MILL_OPTIONS = ['engine.optMillOpponentDeck', 'engine.optMillOwnDeck', 'engine.optDontMill'];

describe('EB06-024 Buggy: a leitura da carta', () => {
  it('a carta é lida por inteiro e a tradução sai completa', () => {
    expect(parseCard(buggy).unparsed).toEqual([]);
    expect(automationStatus(buggy)).toBe('auto');
    expect(parseCard(buggy).abilities).toEqual([
      { timing: 'event', event: { kind: 'attackDamage' }, steps: [{ do: 'millDeck', count: 3, whose: 'either', optional: true }] },
      { timing: 'onKO', steps: [{ do: 'millDeck', count: 4, whose: 'either', optional: true }] },
    ]);
    const pt = translateCardPt(buggy);
    expect(pt.complete).toBe(true);
    expect(pt.text).toBe(
      'Quando o ataque deste Personagem causar dano à Vida do oponente, você pode descartar 3 cartas do topo do seu deck ou do deck do oponente.\n' +
        '[Ao ser Nocauteado] Você pode descartar 4 cartas do topo do seu deck ou do deck do oponente.',
    );
  });

  it('"deals damage to your opponent\'s Life" (a redação das cartas impressas) é o mesmo gatilho', () => {
    const printed = { ...buggy, text: buggy.text!.replace('damage to your opponent,', "damage to your opponent's Life,") };
    expect(parseCard(printed).abilities).toEqual(parseCard(buggy).abilities);
  });

  it('sem "you may" o descarte é obrigatório, e "your opponent\'s deck" não tem escolha', () => {
    expect(parseCard(extra[3]).abilities[0].steps).toEqual([{ do: 'millDeck', count: 2, whose: 'either' }]);
    expect(parseCard(extra[4]).abilities[0].steps).toEqual([{ do: 'millDeck', count: 2, whose: 'opponent' }]);
    expect(translateCardPt(extra[3]).text).toBe('[Ao Jogar] Descarte 2 cartas do topo do seu deck ou do deck do oponente.');
    expect(translateCardPt(extra[4]).text).toBe('[Ao Jogar] Descarte 2 cartas do topo do deck do oponente.');
  });
});

describe('EB06-024 Buggy: o ataque causa dano ao oponente', () => {
  it('depois do dano, pergunta de qual deck descartar; o do oponente perde as 3 cartas do topo', () => {
    let s = game();
    const me = field(s, 0, buggy.id);
    const top = s.players[1].deck.slice(0, 3);
    const [mine, theirs, life] = [s.players[0].deck.length, s.players[1].deck.length, s.players[1].life.length];
    s = buggyHits(s, me);
    // O dano já foi causado quando a pergunta abre.
    expect(s.players[1].life).toHaveLength(life - 1);
    expect(s.pending).toMatchObject({ kind: 'option', player: 0, source: me, promptKey: 'engine.millWhichDeck', promptParams: { n: 3 }, optionKeys: MILL_OPTIONS });
    s = applyAction(s, { type: 'option', player: 0, index: 0 });
    expect(s.pending).toBeNull();
    expect(s.players[1].deck).toHaveLength(theirs - 3);
    expect(s.players[1].trash).toEqual(top);
    expect(s.players[0].deck).toHaveLength(mine);
    expect(s.log.at(-1)).toMatchObject({ key: 'log.millsDeckOf', params: { player: 'A', n: 3, opponent: 'B' } });
  });

  it('escolhendo o próprio deck, as 3 cartas saem dele', () => {
    let s = game();
    const me = field(s, 0, buggy.id);
    const top = s.players[0].deck.slice(0, 3);
    const theirs = s.players[1].deck.length;
    s = buggyHits(s, me);
    s = applyAction(s, { type: 'option', player: 0, index: 1 });
    expect(s.pending).toBeNull();
    expect(s.players[0].trash).toEqual(top);
    expect(s.players[1].deck).toHaveLength(theirs);
    expect(s.players[1].trash).toEqual([]);
    expect(s.log.at(-1)).toMatchObject({ key: 'log.millsDeck', params: { player: 'A', n: 3 } });
  });

  it('"you may": dá para não descartar nada', () => {
    let s = game();
    const me = field(s, 0, buggy.id);
    const [mine, theirs] = [s.players[0].deck.length, s.players[1].deck.length];
    s = buggyHits(s, me);
    s = applyAction(s, { type: 'option', player: 0, index: 2 });
    expect(s.pending).toBeNull();
    expect(s.players[0].deck).toHaveLength(mine);
    expect(s.players[1].deck).toHaveLength(theirs);
  });

  it('o ataque que falha não causa dano: não há pergunta', () => {
    let s = game(['EBY-100', 'EBY-101']); // Líder de 6000 contra o Buggy de 5000
    const me = field(s, 0, buggy.id);
    const life = s.players[1].life.length;
    s = buggyHits(s, me);
    expect(s.pending).toBeNull();
    expect(s.players[1].life).toHaveLength(life);
    expect(s.players[1].trash).toEqual([]);
  });

  it('nocautear um Personagem em batalha não é dano ao oponente: não há pergunta', () => {
    let s = game();
    const me = field(s, 0, buggy.id);
    const target = field(s, 1, 'EBY-001', true);
    s = noDefense(applyAction(s, { type: 'attack', player: 0, attacker: me, target }));
    expect(s.pending).toBeNull();
    expect(s.players[1].trash).toEqual([target]);
  });

  it('o deck do oponente com menos de 3 cartas é descartado inteiro, e ele perde por deck vazio', () => {
    let s = game();
    const me = field(s, 0, buggy.id);
    const out = s.players[1].deck.splice(2);
    s.players[1].trash.push(...out);
    s = buggyHits(s, me);
    s = applyAction(s, { type: 'option', player: 0, index: 0 });
    expect(s.players[1].deck).toEqual([]);
    expect(s.phase).toBe('gameover');
    expect(s.winner).toBe(0);
  });

  it('o bot simples descarta do deck do oponente (a primeira opção)', () => {
    let s = game();
    const me = field(s, 0, buggy.id);
    s = buggyHits(s, me);
    expect(chooseBotAction(s, 0)).toEqual({ type: 'option', player: 0, index: 0 });
  });
});

describe('EB06-024 Buggy: [On K.O.]', () => {
  it('nocauteado em batalha, o dono escolhe o deck e descarta 4 cartas', () => {
    let s = game();
    const theirs = field(s, 1, buggy.id, true);
    const top = s.players[0].deck.slice(0, 4);
    const own = s.players[1].deck.length;
    // O Líder do jogador 0 (5000) ataca o Buggy virado (5000).
    s = noDefense(applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: theirs }));
    expect(s.pending).toMatchObject({ kind: 'option', player: 1, promptKey: 'engine.millWhichDeck', promptParams: { n: 4 }, optionKeys: MILL_OPTIONS });
    s = applyAction(s, { type: 'option', player: 1, index: 0 }); // o deck do oponente dele: o do jogador 0
    expect(s.pending).toBeNull();
    expect(s.players[0].trash).toEqual(top);
    expect(s.players[1].deck).toHaveLength(own);
    expect(s.players[1].trash).toEqual([theirs]);
  });
});

describe('descartar do topo de um deck que não é só o próprio', () => {
  it('"Trash 2 cards from the top of your or your opponent\'s deck": só os dois decks como opção', () => {
    let s = game();
    const top = s.players[0].deck.slice(0, 2);
    s = play(s, 'EBY-002');
    expect(s.pending).toMatchObject({ kind: 'option', player: 0, promptKey: 'engine.millWhichDeck', optionKeys: MILL_OPTIONS.slice(0, 2) });
    s = applyAction(s, { type: 'option', player: 0, index: 1 });
    expect(s.pending).toBeNull();
    expect(s.players[0].trash).toEqual(top);
  });

  it('"Trash 2 cards from the top of your opponent\'s deck": descarta sem perguntar', () => {
    let s = game();
    const top = s.players[1].deck.slice(0, 2);
    const mine = s.players[0].deck.length;
    s = play(s, 'EBY-003');
    expect(s.pending).toBeNull();
    expect(s.players[1].trash).toEqual(top);
    expect(s.players[0].deck).toHaveLength(mine - 1); // só a carta jogada saiu do deck (pelo teste)
    expect(s.players[0].trash).toEqual([]);
  });
});

describe('mesa com mais de dois jogadores (Yonko)', () => {
  /** Mesa de 4, depois da preparação, na vez do lugar 0. */
  function table(): GameState {
    let s = createGame({ seed: 7, firstPlayer: 0, cards, table: YONKO_TABLE, players: Array.from({ length: 4 }, (_, i) => ({ name: `J${i}`, deck: deck('EBY-100') })) });
    while (s.phase === 'mulligan') {
      const p = s.pending!;
      s = applyAction(s, p.kind === 'mulligan' ? { type: 'mulligan', player: p.player, redraw: false } : { type: 'option', player: p.player, index: 0 });
    }
    return s;
  }

  it('"your or your opponent\'s deck": um deck só, o de um oponente à escolha (pelo nome) ou o próprio', () => {
    let s = table();
    const decks = s.players.map((ps) => ps.deck.length);
    const top = s.players[2].deck.slice(0, 2);
    s = play(s, 'EBY-002');
    expect(s.pending).toMatchObject({ kind: 'option', player: 0, promptKey: 'engine.millWhichDeck', options: ['Deck de J1', 'Deck de J2', 'Deck de J3', 'Seu deck'] });
    expect(s.pending).toMatchObject({ optionKeys: [null, null, null, 'engine.optMillOwnDeck'] });
    s = applyAction(s, { type: 'option', player: 0, index: 1 });
    expect(s.pending).toBeNull();
    expect(s.players[2].trash).toEqual(top);
    expect(s.players.map((ps) => ps.deck.length)).toEqual([decks[0] - 1, decks[1], decks[2] - 2, decks[3]]);
  });

  it('"your opponent\'s deck": vale para cada oponente', () => {
    let s = table();
    const decks = s.players.map((ps) => ps.deck.length);
    s = play(s, 'EBY-003');
    expect(s.pending).toBeNull();
    expect(s.players.map((ps) => ps.deck.length)).toEqual([decks[0] - 1, decks[1] - 2, decks[2] - 2, decks[3] - 2]);
  });
});
