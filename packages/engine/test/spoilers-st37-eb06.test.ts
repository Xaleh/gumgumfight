// Spoilers de 29/11/2026 (Cardkaizoku), com o texto como veio do site:
// - ST37-005 Nami: "If your Leader has the type {Alabasta}" (a redação das cartas é "has the {Alabasta} type").
// - EB06-001 Monkey.D.Luffy (Líder): "If you have 5 Characters with different card names that each have both the
//   {East Blue} and {Straw Hat Crew} types, set the base power of all your Characters to the same as your
//   opponent's Leader's power during this turn."

import { describe, expect, it } from 'vitest';
import { automationStatus, buildCardDef, parseCard } from '../src/cards';
import { applyAction, basePowerOf, createGame, getPower } from '../src/engine';
import { translateCardPt } from '../src/i18n/render';
import type { CardData, DeckList, GameState, PlayerId } from '../src/types';
import { cards as baseCards, toTurn } from './helpers';

const nami: CardData = {
  id: 'ST37-005',
  name: 'Nami',
  category: 'character',
  colors: ['red'],
  cost: 1,
  power: 1000,
  counter: 2000,
  types: ['Alabasta', 'Straw Hat Crew'],
  text: "[Activate: Main] You may trash this Character: If your Leader has the type {Alabasta}, give up to 1 of your opponent's Characters -2000 power during this turn.",
};
const luffyEb06: CardData = {
  id: 'EB06-001',
  name: 'Monkey.D.Luffy',
  category: 'leader',
  colors: ['red', 'black'],
  life: 4,
  power: 5000,
  attributes: ['Strike'],
  types: ['East Blue', 'Straw Hat Crew'],
  text: "[Activate: Main] You may rest 1 of your DON!! cards: If you have 5 Characters with different card names that each have both the {East Blue} and {Straw Hat Crew} types, set the base power of all your Characters to the same as your opponent's Leader's power during this turn.",
};

const crew = (n: number, name: string, power: number, types = ['East Blue', 'Straw Hat Crew']): CardData => ({
  id: `EBX-00${n}`,
  name,
  category: 'character',
  colors: ['red'],
  cost: 1,
  power,
  types,
  text: '',
});
const extra: CardData[] = [
  { id: 'EBX-100', name: 'Vivi', category: 'leader', colors: ['red'], life: 5, power: 5000, types: ['Alabasta'], text: '' },
  { id: 'EBX-101', name: 'Rival', category: 'leader', colors: ['red'], life: 5, power: 6000, types: [], text: '' },
  crew(1, 'Zoro', 3000),
  crew(2, 'Nami', 1000),
  crew(3, 'Usopp', 2000),
  crew(4, 'Sanji', 4000),
  crew(5, 'Luffy', 8000),
  crew(6, 'Gaimon', 4000, ['East Blue']),
  crew(7, 'Robin', 5000, ['Straw Hat Crew']),
];
const cards = [...baseCards, nami, luffyEb06, ...extra];

const deck = (leader: string): DeckList => ({ id: leader, name: leader, leader, cards: [{ id: 'ST01-006', count: 50 }] });

function game(leaders: [string, string]): GameState {
  let s = createGame({ seed: 7, firstPlayer: 0, cards, players: [{ name: 'A', deck: deck(leaders[0]) }, { name: 'B', deck: deck(leaders[1]) }] });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
  return toTurn(s, 3);
}
/** Troca a carta do topo do deck por `cardId` e a põe no campo (mutação direta, só para testes). */
const field = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = s.players[player].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId };
  s.defs[cardId] ??= buildCardDef(cards.find((c) => c.id === cardId)!);
  s.players[player].characters.push({ uid, rested: false, don: 0, playedOnTurn: 0 });
  return uid;
};

describe('ST37-005 Nami: "your Leader has the type {Alabasta}"', () => {
  it('a carta é lida por inteiro, nas duas redações, e a tradução sai completa', () => {
    expect(parseCard(nami).unparsed).toEqual([]);
    expect(automationStatus(nami)).toBe('auto');
    const printed = { ...nami, text: nami.text!.replace('has the type {Alabasta}', 'has the {Alabasta} type') };
    expect(parseCard(printed).abilities).toEqual(parseCard(nami).abilities);
    const pt = translateCardPt(nami);
    expect(pt.complete).toBe(true);
    expect(pt.text).toContain('Se o seu Líder tiver o tipo {Alabasta}');
  });

  it('com Líder {Alabasta}: a Nami vai para o descarte e um Personagem do oponente perde 2000 de poder', () => {
    let s = game(['EBX-100', 'ST02-001']);
    const me = field(s, 0, nami.id);
    const target = field(s, 1, 'EBX-004'); // Sanji, 4000
    s = applyAction(s, { type: 'activate', player: 0, uid: me, ability: 0 });
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0, options: [target] });
    s = applyAction(s, { type: 'choose', player: 0, uids: [target] });
    expect(s.pending).toBeNull();
    expect(s.players[0].trash).toContain(me);
    expect(s.players[0].characters).toHaveLength(0);
    expect(getPower(s, target)).toBe(2000);
  });

  it('sem Líder {Alabasta}: o custo é pago e nada acontece', () => {
    let s = game(['ST01-001', 'ST02-001']);
    const me = field(s, 0, nami.id);
    const target = field(s, 1, 'EBX-004');
    s = applyAction(s, { type: 'activate', player: 0, uid: me, ability: 0 });
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    expect(s.pending).toBeNull();
    expect(s.players[0].trash).toContain(me);
    expect(getPower(s, target)).toBe(4000);
  });
});

describe('EB06-001 Monkey.D.Luffy: poder base dos Personagens igual ao poder do Líder do oponente', () => {
  const activate = (s: GameState) => {
    let out = applyAction(s, { type: 'activate', player: 0, uid: s.players[0].leader.uid, ability: 0 });
    if (out.pending?.kind === 'confirm') out = applyAction(out, { type: 'answer', player: 0, yes: true });
    return out;
  };

  it('a carta é lida por inteiro, também na redação das cartas impressas, e a tradução sai completa', () => {
    expect(parseCard(luffyEb06).unparsed).toEqual([]);
    expect(automationStatus(luffyEb06)).toBe('auto');
    const [ability] = parseCard(luffyEb06).abilities;
    expect(ability).toMatchObject({ timing: 'activateMain', cost: { restDon: 1 } });
    expect(ability.steps).toEqual([
      {
        do: 'basePower',
        target: { side: 'own', kinds: ['character'], upTo: 99, all: true },
        copy: 'opponentLeader',
        duration: 'turn',
        if: { distinctTyped: { type: 'East Blue', alsoType: 'Straw Hat Crew', count: 5 } },
      },
    ]);
    const printed = {
      ...luffyEb06,
      text: "[Activate: Main] You may rest 1 of your DON!! cards: If you have 5 {East Blue} and {Straw Hat Crew} type Characters with different card names, all of your Characters' base power becomes the same as your opponent's Leader's power during this turn.",
    };
    expect(parseCard(printed).abilities).toEqual(parseCard(luffyEb06).abilities);
    const pt = translateCardPt(luffyEb06);
    expect(pt.complete).toBe(true);
    expect(pt.text).toContain('5 Personagens com nomes diferentes, cada um com os tipos {East Blue} e {Straw Hat Crew}');
    expect(pt.text).toContain('o poder base de todos os seus Personagens passa a ser igual ao poder do Líder do oponente durante este turno');
  });

  it('com 5 Personagens de nomes diferentes e os dois tipos: todos passam ao poder do Líder do oponente até o fim do turno', () => {
    let s = game(['EB06-001', 'EBX-101']); // Líder do oponente com 6000
    const mine = ['EBX-001', 'EBX-002', 'EBX-003', 'EBX-004', 'EBX-005'].map((id) => field(s, 0, id));
    const theirs = field(s, 1, 'EBX-004');
    const active = s.players[0].donActive;
    s = activate(s);
    expect(s.pending).toBeNull();
    expect(s.players[0].donActive).toBe(active - 1);
    // Sobe quem tinha menos (Nami, 1000) e desce quem tinha mais (Luffy, 8000).
    expect(mine.map((u) => basePowerOf(s, u))).toEqual([6000, 6000, 6000, 6000, 6000]);
    expect(getPower(s, theirs)).toBe(4000);
    expect(getPower(s, s.players[0].leader.uid)).toBe(5000);
    // "during this turn": no turno seguinte volta o poder impresso.
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(mine.map((u) => basePowerOf(s, u))).toEqual([3000, 1000, 2000, 4000, 8000]);
  });

  it('o poder copiado conta os bônus do Líder do oponente na hora da ativação', () => {
    let s = game(['EB06-001', 'EBX-101']);
    const mine = ['EBX-001', 'EBX-002', 'EBX-003', 'EBX-004', 'EBX-005'].map((id) => field(s, 0, id));
    s.modifiers.push({ uid: s.players[1].leader.uid, kind: 'power', amount: 1000, duration: 'turn', controller: 1 } as GameState['modifiers'][number]);
    expect(getPower(s, s.players[1].leader.uid)).toBe(7000);
    s = activate(s);
    expect(mine.map((u) => basePowerOf(s, u))).toEqual([7000, 7000, 7000, 7000, 7000]);
  });

  it('nome repetido ou Personagem sem um dos tipos: o DON!! é virado e nada muda', () => {
    for (const fifth of ['EBX-001', 'EBX-006', 'EBX-007']) {
      // Outro Zoro (nome repetido), Gaimon (só {East Blue}) ou Robin (só {Straw Hat Crew}).
      let s = game(['EB06-001', 'EBX-101']);
      const mine = ['EBX-001', 'EBX-002', 'EBX-003', 'EBX-004', fifth].map((id) => field(s, 0, id));
      const before = mine.map((u) => basePowerOf(s, u));
      const active = s.players[0].donActive;
      s = activate(s);
      expect(s.pending).toBeNull();
      expect(s.players[0].donActive).toBe(active - 1);
      expect(mine.map((u) => basePowerOf(s, u))).toEqual(before);
    }
  });
});
