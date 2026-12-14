// OP18 com o texto da carta impressa (lista oficial em inglês, 19/11/2026). As traduções de fã que
// o leitor já entendia (op18-automacao.test.ts) dizem o mesmo com outras palavras; aqui o texto é o
// que a optcgapi publica no lançamento.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { automationStatus, buildCardDef } from '../src/cards';
import { validateDeck } from '../src/deck';
import { applyAction, createGame, getCost, getPower, hasKeyword } from '../src/engine';
import { fixCard } from '../src/errata';
import { translateCardPt } from '../src/i18n/render';
import { upgradeReplayActions } from '../src/replay';
import type { Action, CardData, DeckList, GameState, PlayerId } from '../src/types';
import { cards as baseCards, returnDonInOrder, toTurn } from './helpers';

const fixture = JSON.parse(readFileSync(join(__dirname, 'fixtures/op18-oficial.json'), 'utf8')) as {
  cards: CardData[];
  optcgleaks: CardData[];
  starters: CardData[];
};
const support = (JSON.parse(readFileSync(join(__dirname, 'fixtures/op18-automacao.json'), 'utf8')) as { support: CardData[] }).support;
const teach = support.find((c) => c.id === 'OP09-081')!;
/** O Líder de 6 cores do Selado (tem todos os nomes, tipos e atributos). */
const rainbow = (JSON.parse(readFileSync(join(__dirname, '../../../data/cards/sealed.json'), 'utf8')) as { cards: CardData[] }).cards;

const char = (id: string, name: string, extra: Partial<CardData> = {}): CardData => ({ id, name, category: 'character', colors: ['black'], cost: 5, power: 6000, types: [], text: '', ...extra });
const extra: CardData[] = [
  teach,
  ...rainbow,
  ...fixture.starters,
  // Vice-almirantes para o Buster Call (OP18-117).
  char('SPO-101', 'Garp', { types: ['Navy', 'Vice Admiral'] }),
  char('SPO-102', 'Onigumo', { types: ['Navy', 'Vice Admiral'] }),
  char('SPO-103', 'Momonga', { types: ['Navy', 'Vice Admiral'] }),
  char('SPO-104', 'Garp', { types: ['Navy', 'Vice Admiral'] }),
  // Para o Trebol (OP18-071): Líder [Sugar], um {Donquixote Pirates} e um Evento do oponente que remove.
  { id: 'SPO-L01', name: 'Sugar', category: 'leader', colors: ['purple'], life: 5, power: 5000, types: ['Donquixote Pirates'], text: '' },
  char('SPO-201', 'Buffalo', { cost: 2, power: 3000, types: ['Donquixote Pirates'] }),
  { id: 'SPO-E01', name: 'Remoção', category: 'event', colors: ['red'], cost: 0, types: [], text: "[Main] Return up to 1 of your opponent's Characters to the owner's hand." },
  // Sanji & Pudding (EB02-035, texto da optcgapi): o deck do Franky quer ficar com DON!! igual ou abaixo do oponente.
  char('EB02-035', 'Sanji & Pudding', {
    colors: ['purple'],
    power: 7000,
    types: ['Straw Hat Crew', 'Big Mom Pirates'],
    text: "[Your Turn] [Once Per Turn] When 2 or more DON!! cards on your field are returned to your DON!! deck, add up to 1 DON!! card from your DON!! deck and set it as active.\n[On Play] If the number of DON!! cards on your field is equal to or less than the number on your opponent's field, draw 1 card.",
  }),
  char('SPO-301', 'Alabasta 1', { colors: ['red'], types: ['Alabasta'] }),
  // St. Marcus Mars (OP13-091, custo 6) para a Abyss Pentagram (OP18-097).
  char('OP13-091', 'St. Marcus Mars', { cost: 6, power: 5000, types: ['Celestial Dragons', 'Five Elders'] }),
  char('SPO-302', 'Fora de Alabasta', { colors: ['red'], types: ['Navy'] }),
];
const cards = [...baseCards, ...fixture.cards.map(fixCard), ...extra];
const official = (id: string) => fixture.cards.find((c) => c.id === id)!;

const deck = (leader: string): DeckList => ({ id: leader, name: leader, leader, cards: [{ id: 'ST01-006', count: 50 }] });

function game(leaders: [string, string] = ['ST01-001', 'ST02-001']): GameState {
  let s = createGame({
    seed: 7,
    firstPlayer: 0,
    cards,
    players: [
      { name: 'A', deck: deck(leaders[0]) },
      { name: 'B', deck: deck(leaders[1]) },
    ],
  });
  s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
  return applyAction(s, { type: 'mulligan', player: 1, redraw: false });
}
/** Troca a carta do topo do deck por `cardId` (mutação direta, só para testes). */
const take = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = s.players[player].deck.pop()!;
  s.cards[uid] = { ...s.cards[uid], cardId };
  s.defs[cardId] ??= buildCardDef(cards.find((c) => c.id === cardId)!);
  return uid;
};
const field = (s: GameState, player: PlayerId, cardId: string, rested = false) => {
  const uid = take(s, player, cardId);
  s.players[player].characters.push({ uid, rested, don: 0, playedOnTurn: 0 });
  return uid;
};
const hand = (s: GameState, player: PlayerId, cardId: string) => {
  const uid = take(s, player, cardId);
  s.players[player].hand.push(uid);
  return uid;
};
const fc = (s: GameState, player: PlayerId, uid: string) => s.players[player].characters.find((c) => c.uid === uid)!;
const keywords = (s: GameState, uid: string) => (['rush', 'banish', 'unblockable', 'blocker'] as const).filter((k) => hasKeyword(s, uid, k));

describe('OP18 com o texto da carta impressa', () => {
  it('as 119 cartas ficam automáticas e com tradução completa, com "−" (lista oficial) e com "-" (optcgapi)', () => {
    expect(fixture.cards).toHaveLength(119);
    const hyphen = (c: CardData): CardData => ({ ...c, text: c.text.replace(/−/g, '-'), ...(c.trigger ? { trigger: c.trigger.replace(/−/g, '-') } : {}) });
    const all = [...fixture.cards, ...fixture.cards.map(hyphen)].map(fixCard);
    const pending = all.filter((c) => ['partial', 'manual'].includes(automationStatus(c)) || !translateCardPt(c).complete);
    expect(pending.map((c) => c.id)).toEqual([]);
    // O sinal de menos não muda a leitura.
    for (const c of fixture.cards) expect(buildCardDef(fixCard(hyphen(c))).abilities, c.id).toEqual(buildCardDef(fixCard(c)).abilities);
  });

  it('o texto do optcgleaks corrigido (SOURCE_TEXT_FIXES) é lido como o da carta impressa', () => {
    expect(fixture.optcgleaks.map((c) => c.id)).toEqual(['OP18-030', 'OP18-049', 'OP18-071', 'OP18-072', 'OP18-074']);
    for (const leaks of fixture.optcgleaks) {
      const fixed = fixCard(leaks);
      expect(automationStatus(fixed), leaks.id).toBe('auto');
      expect(translateCardPt(fixed).complete, leaks.id).toBe(true);
      expect(buildCardDef(fixed).abilities, leaks.id).toEqual(buildCardDef(fixCard(official(leaks.id))).abilities);
      // Aplicar de novo não muda nada.
      expect(fixCard(fixed)).toEqual(fixed);
    }
  });

  it('Karoo (OP18-004): [Rush], [Banish] e [Unblockable] conforme o poder', () => {
    const s = toTurn(game(), 3);
    const karoo = field(s, 0, 'OP18-004');
    expect(keywords(s, karoo)).toEqual([]);
    fc(s, 0, karoo).don = 1;
    expect(getPower(s, karoo)).toBe(5000);
    expect(keywords(s, karoo)).toEqual(['rush']);
    fc(s, 0, karoo).don = 2;
    expect(keywords(s, karoo)).toEqual(['rush', 'banish']);
    fc(s, 0, karoo).don = 3;
    expect(keywords(s, karoo)).toEqual(['rush', 'banish', 'unblockable']);
  });

  it('Kung Fu Jugon (OP18-005): +1000 por [Kung Fu Jugon] seu (ele incluído), só no seu turno', () => {
    let s = toTurn(game(), 3);
    const a = field(s, 0, 'OP18-005');
    expect(getPower(s, a)).toBe(1000);
    field(s, 0, 'OP18-005');
    field(s, 0, 'ST01-006');
    // O do oponente não conta ("自分の", os seus).
    field(s, 1, 'OP18-005');
    expect(getPower(s, a)).toBe(2000);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(getPower(s, a)).toBe(0);
  });

  it('Zoro & Sogeking (OP18-027): Líder [Monkey.D.Luffy] ativo com 3 ou mais DON!! fica com 7000 de poder base no turno do oponente', () => {
    let s = toTurn(game(), 3);
    field(s, 0, 'OP18-027');
    const leader = s.players[0].leader;
    leader.don = 3;
    // No seu turno não vale (os DON!! dados só contam +1000 cada no seu turno).
    expect(getPower(s, leader.uid)).toBe(5000 + 3000);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    const l = s.players[0].leader;
    l.don = 3;
    expect(getPower(s, l.uid)).toBe(7000);
    l.don = 4;
    expect(getPower(s, l.uid)).toBe(7000);
    l.rested = true;
    expect(getPower(s, l.uid)).toBe(5000);
    l.rested = false;
    l.don = 2;
    expect(getPower(s, l.uid)).toBe(5000);
  });

  it('Zoro & Sogeking (OP18-027): com outro Líder não vale', () => {
    let s = toTurn(game(['ST02-001', 'ST01-001']), 3);
    field(s, 0, 'OP18-027');
    s = applyAction(s, { type: 'endTurn', player: 0 });
    s.players[0].leader.don = 3;
    expect(getPower(s, s.players[0].leader.uid)).toBe(5000);
  });

  it('Mr.0 & Ms. All Sunday (OP18-046): descartando 1 carta, o Líder "Baroque Works" passa a 7000 de poder base no ataque do oponente', () => {
    let s = toTurn(game(['OP18-041', 'ST02-001']), 4);
    field(s, 0, 'OP18-046');
    const leader = s.players[0].leader.uid;
    expect(getPower(s, leader)).toBe(5000);
    const before = s.players[0].hand.length;
    s = applyAction(s, { type: 'attack', player: 1, attacker: s.players[1].leader.uid, target: leader });
    expect(s.pending).toMatchObject({ player: 0 });
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0 });
    s = applyAction(s, { type: 'choose', player: 0, uids: [s.players[0].hand[0]] });
    expect(s.players[0].hand).toHaveLength(before - 1);
    expect(getPower(s, leader)).toBe(7000);
  });

  it('Mr.0 & Ms. All Sunday (OP18-046): com Líder sem "Baroque Works" o poder base não muda', () => {
    let s = toTurn(game(['ST01-001', 'ST02-001']), 4);
    field(s, 0, 'OP18-046');
    const leader = s.players[0].leader.uid;
    s = applyAction(s, { type: 'attack', player: 1, attacker: s.players[1].leader.uid, target: leader });
    if (s.pending?.kind === 'confirm' && s.pending.player === 0) s = applyAction(s, { type: 'answer', player: 0, yes: true });
    if (s.pending?.kind === 'selectTargets' && s.pending.player === 0) s = applyAction(s, { type: 'choose', player: 0, uids: [s.players[0].hand[0]] });
    expect(getPower(s, leader)).toBe(5000);
  });

  /** Joga o Mr.0 da mão com 9 DON!! ativos (ficam 9 virados para o [On Play]) e `others` Personagens já em campo. */
  const playMr0 = (others: number) => {
    let s = toTurn(game(['OP18-041', 'ST02-001']), 3);
    const chars = Array.from({ length: others }, () => field(s, 0, 'ST01-006'));
    const mr0 = hand(s, 0, 'OP18-046');
    s.players[0].donActive = 9;
    s.players[0].donRested = 0;
    const before = s.players[0].hand.length;
    s = applyAction(s, { type: 'playCard', player: 0, uid: mr0 });
    // "Draw 2 cards" já aconteceu quando a pergunta dos DON!! abre.
    expect(s.players[0].hand).toHaveLength(before - 1 + 2);
    return { s, leader: s.players[0].leader.uid, chars, mr0 };
  };
  const donOf = (s: GameState, uid: string) => (uid === s.players[0].leader.uid ? s.players[0].leader : fc(s, 0, uid)).don;
  const option = (s: GameState, index: number) => applyAction(s, { type: 'option', player: 0, index });

  it('Mr.0 & Ms. All Sunday (OP18-046): com DON!! para todos, "dar o máximo a todas" dá 2 ao Líder e a cada Personagem', () => {
    let { s, leader, chars, mr0 } = playMr0(1);
    expect(s.pending).toMatchObject({
      kind: 'option',
      player: 0,
      promptKey: 'engine.howToGiveDonToEach',
      promptParams: { n: 2, cards: 3 },
      optionKeys: ['engine.optGiveDonMaxToEach', 'engine.optGiveDonChooseEach'],
    });
    s = option(s, 0);
    expect(s.pending).toBeNull();
    expect([leader, chars[0], mr0].map((u) => donOf(s, u))).toEqual([2, 2, 2]);
    expect(s.players[0].donRested).toBe(3);
  });

  it('Mr.0 & Ms. All Sunday (OP18-046): quem joga escolhe quanto cada carta recebe (0, 1 ou 2), carta a carta', () => {
    let { s, leader, chars, mr0 } = playMr0(1);
    s = option(s, 1);
    // Líder: 2, 1 ou 0; a pergunta mostra a carta e quantos DON!! restam.
    expect(s.pending).toMatchObject({ kind: 'option', promptKey: 'engine.howManyDonToGiveOf', promptParams: { left: 9 }, options: ['2', '1', '0'], shown: [leader] });
    s = option(s, 2);
    expect(s.pending).toMatchObject({ promptParams: { left: 9 }, shown: [chars[0]] });
    s = option(s, 1);
    expect(s.pending).toMatchObject({ promptParams: { left: 8 }, shown: [mr0] });
    s = option(s, 0);
    expect(s.pending).toBeNull();
    expect([leader, chars[0], mr0].map((u) => donOf(s, u))).toEqual([0, 1, 2]);
    expect(s.players[0].donRested).toBe(6);
  });

  it('Mr.0 & Ms. All Sunday (OP18-046): sem DON!! para 2 em cada carta, a escolha é carta a carta e respeita o que resta', () => {
    // Líder + 4 Personagens = 5 cartas; 9 DON!! virados não dão 2 para cada.
    let { s, leader, chars, mr0 } = playMr0(3);
    expect(s.pending).toMatchObject({ kind: 'option', promptKey: 'engine.howManyDonToGiveOf', options: ['2', '1', '0'], shown: [leader] });
    // Nada ao Líder; 2 a cada Personagem que já estava em campo e ao Mr.0.
    s = option(s, 2);
    for (const u of chars) {
      expect(s.pending).toMatchObject({ shown: [u] });
      s = option(s, 0);
    }
    expect(s.pending).toMatchObject({ promptParams: { left: 3 }, options: ['2', '1', '0'], shown: [mr0] });
    s = option(s, 0);
    expect(s.pending).toBeNull();
    expect([leader, ...chars, mr0].map((u) => donOf(s, u))).toEqual([0, 2, 2, 2, 2]);
    expect(s.players[0].donRested).toBe(1);
  });

  it('Mr.0 & Ms. All Sunday (OP18-046): a última carta só pode receber o DON!! que sobrou, e sem sobra não há pergunta', () => {
    let { s, leader, chars, mr0 } = playMr0(3);
    s.players[0].donRested = 7;
    for (const u of [leader, chars[0], chars[1]]) {
      expect(s.pending).toMatchObject({ shown: [u] });
      s = option(s, 0);
    }
    // Sobrou 1: o próximo Personagem recebe 1 ou 0.
    expect(s.pending).toMatchObject({ promptParams: { left: 1 }, options: ['1', '0'], shown: [chars[2]] });
    s = option(s, 0);
    // Acabaram os DON!! virados: o Mr.0 fica sem, sem pergunta.
    expect(s.pending).toBeNull();
    expect([leader, ...chars, mr0].map((u) => donOf(s, u))).toEqual([2, 2, 2, 1, 0]);
    expect(s.players[0].donRested).toBe(0);
  });

  it('Mr.0 & Ms. All Sunday (OP18-046): a redação dos spoilers ("give up to 2 rested DON!! cards to your Leader and all of your Characters") é lida igual', () => {
    const spoiler = support.find((c) => c.id === 'OP18-046') ?? { ...official('OP18-046'), text: '[On Play] Draw 2 cards and give up to 2 rested DON!! cards to your Leader and all of your Characters.' };
    const onPlay = (c: CardData) => buildCardDef(fixCard(c)).abilities.find((a) => a.timing === 'onPlay')?.steps;
    expect(spoiler.text).toContain('give up to 2 rested DON!! cards to your Leader and all of your Characters');
    expect(onPlay(spoiler)).toEqual(onPlay(official('OP18-046')));
    expect(onPlay(spoiler)).toEqual([
      { do: 'draw', count: 2 },
      { do: 'giveRestedDon', target: { side: 'own', kinds: ['leader', 'character'], upTo: 99, all: true }, count: 2 },
    ]);
  });

  it('replay antigo com o Mr.0 (OP18-046): as perguntas novas recebem o máximo, como o motor fazia', () => {
    const mr0s: DeckList = { id: 'm', name: 'm', leader: 'ST01-001', cards: [{ id: 'OP18-046', count: 50 }] };
    const config = {
      seed: 5,
      firstPlayer: 0 as PlayerId,
      cards,
      players: [
        { name: 'A', deck: mr0s },
        { name: 'B', deck: deck('ST02-001') },
      ] as [{ name: string; deck: DeckList }, { name: string; deck: DeckList }],
    };
    const opening: Action[] = [
      { type: 'mulligan', player: 0, redraw: false },
      { type: 'mulligan', player: 1, redraw: false },
      // Turno 9: o 5º do jogador 0, com 9 DON!!.
      ...Array.from({ length: 8 }, (_, i): Action => ({ type: 'endTurn', player: (i % 2) as PlayerId })),
    ];
    let s = createGame(config);
    for (const a of opening) s = applyAction(s, a);
    expect(s.players[0].donActive).toBe(9);
    // Roteiro gravado até a versão 14: jogar o Mr.0, sem pergunta nenhuma.
    const old: Action[] = [...opening, { type: 'playCard', player: 0, uid: s.players[0].hand[0] }];
    const upgraded = upgradeReplayActions(config, old);
    expect(upgraded).toEqual([...old, { type: 'option', player: 0, index: 0 }]);
    for (const a of upgraded.slice(opening.length)) s = applyAction(s, a);
    expect(s.pending).toBeNull();
    expect(s.players[0].leader.don).toBe(2);
    expect(s.players[0].characters.map((c) => c.don)).toEqual([2]);
  });

  it('Trebol (OP18-071): com o Líder [Sugar], [Blocker] e +2000 no turno do oponente', () => {
    let s = toTurn(game(['SPO-L01', 'ST02-001']), 3);
    const trebol = field(s, 0, 'OP18-071');
    const base = official('OP18-071').power!;
    expect(getPower(s, trebol)).toBe(base);
    expect(keywords(s, trebol)).toEqual([]);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(getPower(s, trebol)).toBe(base + 2000);
    expect(keywords(s, trebol)).toEqual(['blocker']);
    // Sem o Líder [Sugar], nada.
    let other = toTurn(game(), 3);
    const t2 = field(other, 0, 'OP18-071');
    other = applyAction(other, { type: 'endTurn', player: 0 });
    expect(getPower(other, t2)).toBe(base);
    expect(keywords(other, t2)).toEqual([]);
  });

  it('Trebol (OP18-071): DON!! −1 no lugar da remoção de um {Donquixote Pirates} seu por efeito do oponente, uma vez por turno', () => {
    let s = toTurn(game(['SPO-L01', 'ST02-001']), 4);
    field(s, 0, 'OP18-071');
    const a = field(s, 0, 'SPO-201');
    const b = field(s, 0, 'SPO-201');
    const don = () => s.players[0].donActive + s.players[0].donRested;
    const before = don();
    const remove = (target: string) => {
      const ev = hand(s, 1, 'SPO-E01');
      s = applyAction(s, { type: 'playCard', player: 1, uid: ev });
      expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 1 });
      s = applyAction(s, { type: 'choose', player: 1, uids: [target] });
    };
    remove(a);
    // A troca é oferecida ao dono do Personagem.
    expect(s.pending).toMatchObject({ kind: 'confirm', player: 0 });
    s = applyAction(s, { type: 'answer', player: 0, yes: true });
    if (s.pending?.kind === 'option') s = applyAction(s, { type: 'option', player: 0, index: 0 });
    expect(s.players[0].characters.some((c) => c.uid === a)).toBe(true);
    expect(don()).toBe(before - 1);
    // [Once Per Turn]: a segunda remoção do turno acontece.
    remove(b);
    expect(s.pending).toBeNull();
    expect(s.players[0].characters.some((c) => c.uid === b)).toBe(false);
    expect(don()).toBe(before - 1);
  });

  it('Van Augur (OP18-080): compra quando o Líder [Marshall.D.Teach] descarta da mão, se não houver outro [Van Augur]', () => {
    const run = (augurs: number) => {
      let s = toTurn(game(['OP09-081', 'ST02-001']), 3);
      for (let i = 0; i < augurs; i++) field(s, 0, 'OP18-080');
      hand(s, 0, 'ST01-006');
      const before = s.players[0].hand.length;
      s = applyAction(s, { type: 'activate', player: 0, uid: s.players[0].leader.uid, ability: 1 });
      if (s.pending?.kind === 'selectTargets') s = applyAction(s, { type: 'choose', player: 0, uids: [s.players[0].hand[0]] });
      return s.players[0].hand.length - before;
    };
    // −1 descartada, +1 do Van Augur.
    expect(run(1)).toBe(0);
    expect(run(2)).toBe(-1);
    expect(run(0)).toBe(-1);
  });

  it('Stansen (OP18-087): +12 de custo e +2000 se você só tiver Personagens com custo 12 ou mais', () => {
    const s = toTurn(game(), 3);
    const stansen = field(s, 0, 'OP18-087');
    const base = official('OP18-087');
    expect(getCost(s, stansen)).toBe(base.cost! + 12);
    expect(getPower(s, stansen)).toBe(base.power! + 2000);
    field(s, 0, 'ST01-006');
    expect(getPower(s, stansen)).toBe(base.power!);
  });

  it('Spandam (OP18-105): o [Trigger] revela uma carta "CP" da mão e ativa o [Trigger] dela, que fica na mão', () => {
    let s = toTurn(game(['ST01-001', 'OP18-079']), 3);
    const enemy = field(s, 0, 'ST01-006');
    const kaku = hand(s, 1, 'OP18-099');
    const spandam = take(s, 1, 'OP18-105');
    s.players[1].life.push(spandam);
    s = applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: s.players[1].leader.uid });
    if (s.pending?.kind === 'block') s = applyAction(s, { type: 'choose', player: 1, uids: [] });
    if (s.pending?.kind === 'counter') s = applyAction(s, { type: 'pass', player: 1 });
    expect(s.pending).toMatchObject({ kind: 'lifeCard', player: 1 });
    s = applyAction(s, { type: 'answer', player: 1, yes: true });
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 1 });
    expect((s.pending as { options: string[] }).options).toEqual([kaku]);
    const handSize = s.players[1].hand.length;
    s = applyAction(s, { type: 'choose', player: 1, uids: [kaku] });
    // [Trigger] do Kaku (carta impressa: "up to 1 Character", de qualquer lado): compra 1 e põe 1 Personagem no fundo do deck.
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 1 });
    s = applyAction(s, { type: 'choose', player: 1, uids: [enemy] });
    expect(s.players[1].hand).toContain(kaku);
    expect(s.players[1].hand).toHaveLength(handSize + 1);
    expect(s.players[0].characters.some((c) => c.uid === enemy)).toBe(false);
    expect(s.players[0].deck.at(-1)).toBe(enemy);
  });

  it('Jabra (OP18-103): com o Líder de 6 cores, "o tipo do seu Líder inclui "CP"" vale e o [Trigger] funciona', () => {
    /** Jabra sai da Vida do jogador 1, que responde "sim" ao [Trigger]. */
    const hit = (leader: string) => {
      let s = toTurn(game(['ST01-001', leader]), 3);
      const enemy = field(s, 0, 'ST01-006');
      const jabra = take(s, 1, 'OP18-103');
      s.players[1].life.push(jabra);
      const before = s.players[1].hand.length;
      s = applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: s.players[1].leader.uid });
      if (s.pending?.kind === 'block') s = applyAction(s, { type: 'choose', player: 1, uids: [] });
      if (s.pending?.kind === 'counter') s = applyAction(s, { type: 'pass', player: 1 });
      expect(s.pending).toMatchObject({ kind: 'lifeCard', player: 1 });
      s = applyAction(s, { type: 'answer', player: 1, yes: true });
      return { s, enemy, drew: s.players[1].hand.length - before };
    };
    // Luffy de 6 cores: compra 1 e escolhe o Personagem que vai para o fundo do deck.
    const wild = hit('SEALED-001');
    expect(wild.drew).toBe(1);
    expect(wild.s.pending).toMatchObject({ kind: 'selectTargets', player: 1, options: [wild.enemy] });
    const done = applyAction(wild.s, { type: 'choose', player: 1, uids: [wild.enemy] });
    expect(done.players[0].characters.some((c) => c.uid === wild.enemy)).toBe(false);
    expect(done.players[0].deck.at(-1)).toBe(wild.enemy);
    // Igual a um Líder {CP9} de verdade.
    const cp = hit('OP18-079');
    expect(cp.drew).toBe(1);
    expect(cp.s.pending).toMatchObject({ kind: 'selectTargets', player: 1 });
    // Líder sem tipo "CP": o [Trigger] não faz nada.
    const other = hit('ST02-001');
    expect(other.drew).toBe(0);
    expect(other.s.pending).toBeNull();
  });

  it('Kumadori (OP18-101): o [Trigger] que pede Líder "CP" também vale com o Líder de 6 cores', () => {
    let s = toTurn(game(['ST01-001', 'SEALED-001']), 3);
    const enemy = field(s, 0, 'ST01-006');
    const kumadori = take(s, 1, 'OP18-101');
    s.players[1].life.push(kumadori);
    s = applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: s.players[1].leader.uid });
    if (s.pending?.kind === 'block') s = applyAction(s, { type: 'choose', player: 1, uids: [] });
    if (s.pending?.kind === 'counter') s = applyAction(s, { type: 'pass', player: 1 });
    s = applyAction(s, { type: 'answer', player: 1, yes: true });
    // O efeito chega a pedir a escolha (K.O. ou virar um Personagem de custo 6 ou menos do oponente).
    expect(s.pending).not.toBeNull();
    expect(JSON.stringify(s.pending)).toContain(enemy);
  });

  it('Buster Call (OP18-117): descarta a Vida e todos os Personagens e joga até 5 {Vice Admiral} de nomes diferentes do deck ou do descarte', () => {
    let s = toTurn(game(['OP18-079', 'ST02-001']), 3);
    const own = field(s, 0, 'ST01-006');
    const enemy = field(s, 1, 'ST01-006');
    const buster = hand(s, 0, 'OP18-117');
    const garp = take(s, 0, 'SPO-101');
    const garp2 = take(s, 0, 'SPO-104');
    const onigumo = take(s, 0, 'SPO-102');
    const momonga = take(s, 0, 'SPO-103');
    s.players[0].deck.push(garp, garp2, onigumo);
    s.players[0].trash.push(momonga);
    s.players[0].donActive = 10;
    s = applyAction(s, { type: 'playCard', player: 0, uid: buster });
    expect(s.pending).toMatchObject({ kind: 'confirm', player: 0 });
    s = applyAction(s, { type: 'answer', player: 0, yes: true });
    expect(s.players[0].life).toHaveLength(0);
    expect(s.players[0].trash).toEqual(expect.arrayContaining([own]));
    expect(s.players[1].trash).toEqual(expect.arrayContaining([enemy]));
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0 });
    expect((s.pending as { options: string[] }).options).toEqual(expect.arrayContaining([garp, garp2, onigumo, momonga]));
    // Dois [Garp]: só o primeiro entra.
    s = applyAction(s, { type: 'choose', player: 0, uids: [garp, garp2, onigumo, momonga] });
    while (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: false });
    expect(s.players[0].characters.map((c) => c.uid).sort()).toEqual([garp, onigumo, momonga].sort());
    expect(s.log.some((l) => l.key === 'log.shuffles')).toBe(true);
  });
});

describe('Líderes dos starters ST37 e ST38 (spoilers)', () => {
  it('ficam automáticos e com tradução completa', () => {
    const pending = fixture.starters.map(fixCard).filter((c) => automationStatus(c) !== 'auto' || !translateCardPt(c).complete);
    expect(pending.map((c) => c.id)).toEqual([]);
  });

  it('Monkey.D.Luffy (ST37-001): a construção do deck só aceita cartas do tipo {Alabasta}', () => {
    const byId = new Map(cards.map((c) => [c.id, c]));
    const only = (id: string): DeckList => ({ id: 'l', name: 'Luffy', leader: 'ST37-001', cards: [{ id, count: 50 }] });
    const rule = (r: ReturnType<typeof validateDeck>) => r.issues.filter((i) => i.code === 'rules.leaderOnlyType');
    expect(rule(validateDeck(only('SPO-301'), byId))).toEqual([]);
    expect(rule(validateDeck(only('SPO-302'), byId))).toMatchObject([{ level: 'error', cardId: 'SPO-302', params: { type: 'Alabasta' } }]);
  });

  it('Monkey.D.Luffy (ST37-001): ao atacar compra 2 e, no fim do turno, descarta até ficar com 7 cartas na mão', () => {
    let s = toTurn(game(['ST37-001', 'ST02-001']), 3);
    while (s.players[0].hand.length < 8) hand(s, 0, 'ST01-006');
    const before = s.players[0].hand.length;
    s = applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: s.players[1].leader.uid });
    expect(s.players[0].hand).toHaveLength(before + 2);
    while (s.pending && s.pending.player === 1) {
      if (s.pending.kind === 'block') s = applyAction(s, { type: 'choose', player: 1, uids: [] });
      else if (s.pending.kind === 'counter') s = applyAction(s, { type: 'pass', player: 1 });
      else if (s.pending.kind === 'lifeCard') s = applyAction(s, { type: 'answer', player: 1, yes: false });
      else break;
    }
    expect(s.pending).toBeNull();
    // Durante o turno a mão continua cheia.
    expect(s.players[0].hand).toHaveLength(before + 2);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    // O dono escolhe o que descartar.
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0 });
    const extraCards = before + 2 - 7;
    s = applyAction(s, { type: 'choose', player: 0, uids: s.players[0].hand.slice(0, extraCards) });
    expect(s.players[0].hand).toHaveLength(7);
    expect(s.activePlayer).toBe(1);
  });

  it('Monkey.D.Luffy (ST37-001): com 7 cartas ou menos na mão no fim do turno, não descarta nada', () => {
    let s = toTurn(game(['ST37-001', 'ST02-001']), 3);
    s.players[0].trash.push(...s.players[0].hand.splice(2));
    s = applyAction(s, { type: 'attack', player: 0, attacker: s.players[0].leader.uid, target: s.players[1].leader.uid });
    while (s.pending && s.pending.player === 1) {
      if (s.pending.kind === 'block') s = applyAction(s, { type: 'choose', player: 1, uids: [] });
      else if (s.pending.kind === 'counter') s = applyAction(s, { type: 'pass', player: 1 });
      else if (s.pending.kind === 'lifeCard') s = applyAction(s, { type: 'answer', player: 1, yes: false });
      else break;
    }
    expect(s.players[0].hand).toHaveLength(4);
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(s.pending).toBeNull();
    expect(s.players[0].hand).toHaveLength(4);
    expect(s.activePlayer).toBe(1);
  });
});

describe('"add up to 1 DON!! card": o jogador escolhe 1 ou 0 (Estágios de custo 5 com Sanji & Pudding EB02-035)', () => {
  /** Índice da habilidade [Activate: Main] da carta. */
  const activateMain = (s: GameState, uid: string) => s.defs[s.cards[uid].cardId].abilities.findIndex((a) => a.timing === 'activateMain');
  /** Líder Franky com `mine` DON!! ativos, o oponente com `theirs`; o Líder paga DON!! −1 e joga o Estágio da mão. */
  const frankyPlays = (stageId: string, mine: number, theirs: number) => {
    let s = toTurn(game(['OP18-021', 'ST02-001']), 3);
    for (const [p, n] of [[0, mine], [1, theirs]] as const) {
      const ps = s.players[p];
      ps.donDeck += ps.donActive + ps.donRested - n;
      ps.donActive = n;
      ps.donRested = 0;
    }
    const stage = hand(s, 0, stageId);
    const pudding = hand(s, 0, 'EB02-035');
    s = applyAction(s, { type: 'activate', player: 0, uid: s.players[0].leader.uid, ability: activateMain(s, s.players[0].leader.uid) });
    if (s.pending?.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
    s = returnDonInOrder(s);
    expect(s.pending).toMatchObject({ kind: 'selectTargets', player: 0 });
    s = applyAction(s, { type: 'choose', player: 0, uids: [stage] });
    return { s, stage, pudding };
  };
  const donOnField = (s: GameState, p: PlayerId) => {
    const ps = s.players[p];
    return ps.donActive + ps.donRested + ps.leader.don + ps.characters.reduce((n, c) => n + c.don, 0);
  };

  it.each(['OP18-075', 'OP18-076', 'OP18-077', 'OP18-078'])('%s: o [On Play] compra 1 e pergunta quantos DON!! virados adicionar', (stageId) => {
    const { s, stage } = frankyPlays(stageId, 6, 5);
    expect(s.players[0].stage?.uid).toBe(stage);
    expect(s.pending).toMatchObject({ kind: 'option', player: 0, promptKey: 'engine.howManyDonToAddRested', options: ['1', '0'] });
    // A compra vem antes da pergunta ("Draw 1 card, then add up to 1 DON!! card…").
    expect(s.log.some((l) => l.key === 'engine.draws' || /compra 1/.test(l.text))).toBe(true);
  });

  it('escolhendo 0, o DON!! fica igual ao do oponente e a Sanji & Pudding compra 1 ao entrar', () => {
    let { s, pudding } = frankyPlays('OP18-075', 6, 5);
    const deckBefore = s.players[0].donDeck;
    s = applyAction(s, { type: 'option', player: 0, index: 1 });
    expect(s.pending).toBeNull();
    expect(s.players[0].donDeck).toBe(deckBefore);
    expect(donOnField(s, 0)).toBe(5);
    expect(donOnField(s, 1)).toBe(5);
    const cardsBefore = s.players[0].hand.length;
    s = applyAction(s, { type: 'playCard', player: 0, uid: pudding });
    expect(s.pending).toBeNull();
    // Saiu a Sanji & Pudding da mão e entrou a carta comprada.
    expect(s.players[0].hand).toHaveLength(cardsBefore);
  });

  it('escolhendo 1, fica com mais DON!! que o oponente e a Sanji & Pudding não compra', () => {
    let { s, pudding } = frankyPlays('OP18-075', 6, 5);
    const deckBefore = s.players[0].donDeck;
    s = applyAction(s, { type: 'option', player: 0, index: 0 });
    expect(s.pending).toBeNull();
    expect(s.players[0].donDeck).toBe(deckBefore - 1);
    expect(s.players[0].donRested).toBe(1);
    expect(donOnField(s, 0)).toBe(6);
    const cardsBefore = s.players[0].hand.length;
    s = applyAction(s, { type: 'playCard', player: 0, uid: pudding });
    expect(s.pending).toBeNull();
    expect(s.players[0].hand).toHaveLength(cardsBefore - 1);
  });

  it('sem DON!! no deck de DON!! não há o que perguntar', () => {
    let s = toTurn(game(['OP18-021', 'ST02-001']), 3);
    const ps = s.players[0];
    ps.donActive += ps.donDeck;
    ps.donDeck = 0;
    const stage = hand(s, 0, 'OP18-078');
    // Jogado da mão pelo custo: o deck de DON!! segue vazio quando o [On Play] resolve.
    s = applyAction(s, { type: 'playCard', player: 0, uid: stage });
    expect(s.pending).toBeNull();
    expect(s.players[0].stage?.uid).toBe(stage);
    expect(s.players[0].donDeck).toBe(0);
  });

  it('Sanji & Pudding em campo: devolvidos 2 DON!! (Thousand Sunny), o "add up to 1 DON!!" dela também pergunta', () => {
    let s = toTurn(game(['OP18-021', 'ST02-001']), 3);
    const ps = s.players[0];
    ps.donActive += 3;
    ps.donDeck -= 3;
    const sunny = take(s, 0, 'OP18-075');
    ps.stage = { uid: sunny, rested: false, don: 0, playedOnTurn: 0 };
    field(s, 0, 'EB02-035', true);
    const deckBefore = ps.donDeck;
    s = applyAction(s, { type: 'activate', player: 0, uid: sunny, ability: activateMain(s, sunny) });
    for (let i = 0; i < 6 && s.pending && !(s.pending.kind === 'option' && s.pending.promptKey === 'engine.howManyDonToAdd'); i++) {
      if (s.pending.kind === 'confirm') s = applyAction(s, { type: 'answer', player: 0, yes: true });
      else if (s.pending.kind === 'option') s = returnDonInOrder(s);
      else if (s.pending.kind === 'selectTargets') s = applyAction(s, { type: 'choose', player: 0, uids: s.pending.options.slice(0, s.pending.max) });
    }
    expect(s.pending).toMatchObject({ kind: 'option', player: 0, promptKey: 'engine.howManyDonToAdd', promptParams: { source: 'Sanji & Pudding' }, options: ['1', '0'] });
    expect(s.players[0].donDeck).toBe(deckBefore + 2);
    s = applyAction(s, { type: 'option', player: 0, index: 1 });
    expect(s.players[0].donDeck).toBe(deckBefore + 2);
  });

  it('replay gravado antes da pergunta (até a versão 15): a resposta implícita é o máximo, como o motor fazia', () => {
    const stages: DeckList = { id: 'f', name: 'f', leader: 'OP18-021', cards: [{ id: 'OP18-077', count: 50 }] };
    const config = {
      seed: 5,
      firstPlayer: 0 as PlayerId,
      cards,
      players: [
        { name: 'A', deck: stages },
        { name: 'B', deck: deck('ST02-001') },
      ] as [{ name: string; deck: DeckList }, { name: string; deck: DeckList }],
    };
    const opening: Action[] = [
      { type: 'mulligan', player: 0, redraw: false },
      { type: 'mulligan', player: 1, redraw: false },
      { type: 'endTurn', player: 0 },
      { type: 'endTurn', player: 1 },
    ];
    let s = createGame(config);
    for (const a of opening) s = applyAction(s, a);
    // Turno 3, com 3 DON!!: o Líder paga DON!! −1 e joga um Estágio da mão.
    const leader = s.players[0].leader.uid;
    const stage = s.players[0].hand[0];
    const activate: Action = { type: 'activate', player: 0, uid: leader, ability: activateMain(s, leader) };
    const pick: Action = { type: 'choose', player: 0, uids: [stage] };
    // Roteiro gravado até a versão 15: depois do Estágio escolhido, o DON!! entrava sem pergunta.
    const old: Action[] = [...opening, activate, pick, { type: 'endTurn', player: 0 }];
    const upgraded = upgradeReplayActions(config, old);
    expect(upgraded).toEqual([...opening, activate, pick, { type: 'option', player: 0, index: 0 }, { type: 'endTurn', player: 0 }]);
    let r = createGame(config);
    for (const a of upgraded) r = applyAction(r, a);
    expect(r.activePlayer).toBe(1);
    expect(r.players[0].stage?.uid).toBe(stage);
    // 3 − 1 (custo do Líder) + 1 (o Estágio, no máximo).
    expect(r.players[0].donDeck).toBe(10 - 3);
    // Um roteiro de hoje (com a resposta gravada) passa igual pela conversão.
    expect(upgradeReplayActions(config, upgraded)).toEqual(upgraded);
  });
  it('Abyss Pentagram (OP18-097): com Líder Saint Gunko, Mars (custo 6) sai por 5 DON!!, também com o [On Play] na mesma linha (texto do site)', () => {
    for (const text of [official('OP18-097').text, official('OP18-097').text.replace('\n', ' ')]) {
      let s = toTurn(game(['OP18-060', 'ST02-001']), 5);
      const abyss = take(s, 0, 'OP18-097');
      s.defs['OP18-097'] = buildCardDef(fixCard({ ...official('OP18-097'), text }));
      s.players[0].stage = { uid: abyss, rested: false, don: 0, playedOnTurn: 0 };
      const mars = hand(s, 0, 'OP13-091');
      expect(s.players[0].donActive).toBe(5);
      expect(getCost(s, mars)).toBe(6);
      s = applyAction(s, { type: 'playCard', player: 0, uid: mars });
      expect(s.players[0].characters.map((c) => c.uid)).toContain(mars);
      expect(s.players[0].donActive).toBe(0);
    }
  });
});
