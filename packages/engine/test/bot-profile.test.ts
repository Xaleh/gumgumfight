// Perfil de deck do Bot do Time (docs/plano-bot-time.md): o conhecimento do deck entra na avaliação como valores.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { actingPlayer, legalActions } from '../src/actions';
import { DEFAULT_WEIGHTS, evaluate, evaluateTerms, fieldCardValue, handCardValue, nextTurnPlay } from '../src/bot/evaluate';
import { chooseBotAction, resetPlanner } from '../src/bot/planner';
import { ARCHETYPE_WEIGHTS, type DeckProfile, donInPlay, keepHand, profileWeights, validateProfile } from '../src/bot/profile';
import { applyAction, cardDef, createGame } from '../src/engine';
import type { CardData, DeckList, GameState } from '../src/types';
import { actionFromView, identityAliases, viewFor } from '../src/view';
import { cards, fetchToHand, kid, luffy, newGame, started, toTurn } from './helpers';

const profile: DeckProfile = {
  id: 'st01-luffy',
  leader: 'ST01-001',
  archetype: 'aggro',
  mulligan: { keep: ['ST01-012'], minCheap: 2 },
  roles: { 'ST01-007': 'engine', 'ST01-014': 'defense', 'ST01-003': 'fuel', 'ST01-012': 'finisher' },
  hold: { 'ST01-012': { untilDon: 7 } },
  weights: { exposed: 100 },
  matchups: {
    'ST02-001': {
      counterCard: 0.3,
      plan: { early: 'race', mid: 'control', late: 'race', attack: 'life', hold: ['ST01-014'] },
      note: 'quase sem Counter',
    },
  },
};

describe('perfil de deck: validação', () => {
  it('aceita o perfil completo e recusa campos errados', () => {
    expect(validateProfile(profile)).toEqual(profile);
    expect(validateProfile(null)).toMatch(/objeto/);
    expect(validateProfile({ ...profile, archetype: 'tempo' })).toMatch(/archetype/);
    expect(validateProfile({ ...profile, roles: { 'ST01-007': 'motor' } })).toMatch(/roles/);
    expect(validateProfile({ ...profile, hold: { 'ST01-012': { untilDon: 99 } } })).toMatch(/untilDon/);
    expect(validateProfile({ ...profile, weights: { exposed: 'alto' } })).toMatch(/weights.exposed/);
    expect(validateProfile({ ...profile, weights: { nada: 1 } })).toMatch(/desconhecido/);
    expect(validateProfile({ ...profile, weights: { life: [1, 2] } })).toMatch(/lista de 6/);
    expect(validateProfile({ ...profile, matchups: { 'ST02-001': { counterCard: 2 } } })).toMatch(/counterCard/);
    // O plano do confronto: as palavras fixas, nada além.
    const plan = (p: unknown) => validateProfile({ ...profile, matchups: { 'ST02-001': { plan: p } } });
    expect(plan({ early: 'aggro' })).toMatch(/early: race, control/);
    expect(plan({ attack: 'leader' })).toMatch(/attack: life, board, both/);
    expect(plan({ hold: 'ST01-014' })).toMatch(/hold/);
    expect(plan({ switch: 'Vida 2' })).toMatch(/desconhecido/);
    expect(plan(['race'])).toMatch(/plan: objeto/);
    // Campos a mais são ignorados; o texto é cortado.
    const extra = validateProfile({ ...profile, summary: 'x'.repeat(600), extra: true }) as DeckProfile;
    expect(extra.summary).toHaveLength(500);
    expect('extra' in extra).toBe(false);
  });
});

describe('perfil de deck: pesos', () => {
  it('arquétipo, ajustes do guia e o confronto com o Líder adversário, nesta ordem', () => {
    const w = profileWeights(profile, 'ST02-001');
    expect(w.lifeOpp).toEqual(ARCHETYPE_WEIGHTS.aggro.lifeOpp);
    expect(w.exposed).toBe(100); // o guia por cima do arquétipo (300)
    expect(w.counterCard).toBe(0.3); // o confronto
    expect(w.counterBig).toBe(DEFAULT_WEIGHTS.counterBig);
    expect(w.roles).toEqual(profile.roles);
    expect(w.hold).toEqual(profile.hold);
    // Outro Líder: sem a regra do confronto.
    expect(profileWeights(profile, 'ST03-001').counterCard).toBe(DEFAULT_WEIGHTS.counterCard);
    expect(profileWeights({ ...profile, archetype: 'midrange', weights: undefined }, null)).toMatchObject({ ...DEFAULT_WEIGHTS, roles: profile.roles });
  });
});

describe('perfil de deck: avaliação', () => {
  it('a carta de defesa vale mais na mão, a de combustível vale menos, a motor vale mais em campo', () => {
    const s = started(3);
    const me = s.players[0];
    const w = profileWeights(profile, 'ST02-001');
    const guard = fetchToHand(s, 0, 'ST01-014');
    const karoo = fetchToHand(s, 0, 'ST01-003');
    expect(handCardValue(s, w, me, guard) - handCardValue(s, DEFAULT_WEIGHTS, me, guard)).toBe(w.roleDefense);
    expect(handCardValue(s, DEFAULT_WEIGHTS, me, karoo) - handCardValue(s, w, me, karoo)).toBe(w.roleFuel);
    const nami = fetchToHand(s, 0, 'ST01-007');
    expect(fieldCardValue(s, w, nami) - fieldCardValue(s, DEFAULT_WEIGHTS, nami)).toBe(w.roleEngine);
  });

  it('a carta guardada vale o bônus até o DON!! da regra, e não depois', () => {
    let s = started(3);
    const w = profileWeights(profile, 'ST02-001');
    const luffy5 = fetchToHand(s, 0, 'ST01-012');
    expect(donInPlay(s.players[0])).toBeLessThan(7);
    expect(handCardValue(s, w, s.players[0], luffy5) - handCardValue(s, DEFAULT_WEIGHTS, s.players[0], luffy5)).toBe(w.holdBonus);
    s = toTurn(s, 7); // 8 DON!! no turno 7 do jogador 0
    expect(donInPlay(s.players[0])).toBeGreaterThanOrEqual(7);
    expect(handCardValue(s, w, s.players[0], luffy5)).toBe(handCardValue(s, DEFAULT_WEIGHTS, s.players[0], luffy5));
  });
});

describe('perfil de deck: mulligan', () => {
  const defs = (s: GameState) => (uid: string) => cardDef(s, uid);
  const withHand = (ids: string[]): GameState => {
    const s = newGame(1, 0);
    const ps = s.players[0];
    ps.deck.push(...ps.hand);
    ps.hand = [];
    for (const id of ids) fetchToHand(s, 0, id);
    return s;
  };
  it('segura com 2 baratos (regra padrão) ou com a carta de keep e 1 barato', () => {
    const two = withHand(['ST01-003', 'ST01-007', 'ST01-010', 'ST01-012', 'ST01-015']);
    expect(keepHand(two, 0, undefined, defs(two))).toBe(true);
    const one = withHand(['ST01-003', 'ST01-010', 'ST01-010', 'ST01-015', 'ST01-015']);
    expect(keepHand(one, 0, undefined, defs(one))).toBe(false);
    expect(keepHand(one, 0, profile, defs(one))).toBe(false); // sem a carta de keep
    const keep = withHand(['ST01-003', 'ST01-010', 'ST01-012', 'ST01-015', 'ST01-015']);
    expect(keepHand(keep, 0, undefined, defs(keep))).toBe(false);
    expect(keepHand(keep, 0, profile, defs(keep))).toBe(true);
    // E o planejador decide o mulligan pelo perfil (pela visão).
    const aliases = identityAliases(keep);
    expect(chooseBotAction(viewFor(keep, 0, aliases), 0, 'team', { profile })).toEqual({ type: 'mulligan', player: 0, redraw: false });
    expect(chooseBotAction(viewFor(keep, 0, aliases), 0, 'hard')).toEqual({ type: 'mulligan', player: 0, redraw: true });
  });

  it('com needKeep, só a carta de keep segura a mão (o deck que troca a mão atrás da carta-chave)', () => {
    const need: DeckProfile = { ...profile, mulligan: { keep: ['ST01-012'], needKeep: true } };
    // Dois baratos sem a carta-chave: a regra padrão segura, o perfil troca.
    const cheap = withHand(['ST01-003', 'ST01-007', 'ST01-010', 'ST01-015', 'ST01-015']);
    expect(keepHand(cheap, 0, profile, defs(cheap))).toBe(true);
    expect(keepHand(cheap, 0, need, defs(cheap))).toBe(false);
    // A carta-chave sem nenhum barato: a regra padrão troca, o perfil segura.
    const key = withHand(['ST01-012', 'ST01-010', 'ST01-010', 'ST01-015', 'ST01-015']);
    expect(keepHand(key, 0, profile, defs(key))).toBe(false);
    expect(keepHand(key, 0, need, defs(key))).toBe(true);
    const aliases = identityAliases(cheap);
    expect(chooseBotAction(viewFor(cheap, 0, aliases), 0, 'team', { profile: need })).toEqual({ type: 'mulligan', player: 0, redraw: true });
    expect(validateProfile({ ...need, mulligan: { needKeep: true } })).toMatch(/needKeep/);
    expect(validateProfile({ ...need, mulligan: { keep: ['ST01-012'], needKeep: 'sim' } })).toMatch(/needKeep/);
    expect(validateProfile(need)).toMatchObject({ mulligan: { keep: ['ST01-012'], needKeep: true } });
  });
});

describe('perfil de deck: quem começa', () => {
  it('o bot joga em segundo por padrão e começa quando o perfil pede (goFirst)', () => {
    const s = createGame({ seed: 7, cards, chooseFirst: true, players: [{ name: 'A', deck: luffy, isBot: true }, { name: 'B', deck: kid, isBot: true }] });
    expect(s.pending?.kind).toBe('chooseFirst');
    const p = s.pending!.player;
    const view = viewFor(s, p, identityAliases(s));
    expect(chooseBotAction(view, p, 'team', { profile })).toEqual({ type: 'answer', player: p, yes: false });
    expect(chooseBotAction(view, p, 'team', { profile: { ...profile, goFirst: true } })).toEqual({ type: 'answer', player: p, yes: true });
    expect(applyAction(s, { type: 'answer', player: p, yes: true }).firstPlayer).toBe(p);
    expect(validateProfile({ ...profile, goFirst: 'sim' })).toMatch(/goFirst/);
    expect(validateProfile({ ...profile, goFirst: true })).toMatchObject({ goFirst: true });
  });
});

describe('perfil de deck: decks prontos', () => {
  it('o Líder adversário vem da visão', () => {
    const s = started(1, [luffy, kid]);
    expect(cardDef(s, s.players[1].leader.uid).id).toBe('ST02-001');
  });
});

describe('painel do treinador: explicação das decisões', () => {
  it('a fase principal explica a linha escolhida (nota, termos e alternativas) e uma escolha pendente, a resposta', () => {
    const s = toTurn(started(5), 3);
    const got: import('../src/bot/planner').BotExplanation[] = [];
    const aliases = identityAliases(s);
    const a = chooseBotAction(viewFor(s, 0, aliases), 0, 'team', { explain: (e) => got.push(e), random: () => 0.5, timeBudgetMs: 60_000 });
    expect(a.type).not.toBe('endTurn');
    expect(got).toHaveLength(1);
    const [e] = got;
    expect(e.kind).toBe('turn');
    expect(e.turn).toBe(3);
    expect(e.actions[0]).toEqual(a);
    expect(e.actions[e.actions.length - 1].type).toBe('endTurn');
    expect(Number.isFinite(e.score)).toBe(true);
    expect(e.terms.length).toBeGreaterThan(0);
    for (const t of e.terms) expect(typeof t.key).toBe('string');
    expect(e.alternatives.length).toBeGreaterThan(0);
    for (const alt of e.alternatives) expect(alt.score).toBeLessThanOrEqual(e.score + 1);
    // Soma dos termos = avaliação.
    const terms = evaluateTerms(s, 0);
    expect(Object.values(terms).reduce((x, y) => x + y, 0)).toBeCloseTo(evaluate(s, 0), 3);
  });
});

describe('fase 2: a curva do próximo turno e a memória das cartas reveladas', () => {
  it('nextTurn: ter na mão a jogada prevista para o DON!! do turno seguinte vale o bônus (só com plano)', () => {
    const s = started(3); // turno 1 do jogador 0: 1 DON!! em campo, 2 no próximo turno... o plano usa o DON!! do próximo turno
    const plan = [
      { don: 2, play: ['ST01-003'] },
      { don: 4, play: ['ST01-010'] },
    ];
    const ps = s.players[0];
    expect(nextTurnPlay(s, ps, undefined)).toBeNull();
    const next = ps.donActive + ps.donRested + Math.min(2, ps.donDeck);
    expect(nextTurnPlay(s, ps, plan)).toEqual(next >= 4 ? ['ST01-010'] : ['ST01-003']);
    const w = { ...DEFAULT_WEIGHTS, plan };
    const expected = nextTurnPlay(s, ps, plan)![0];
    ps.deck.push(...ps.hand);
    ps.hand = [];
    const without = evaluate(s, 0, w);
    fetchToHand(s, 0, expected);
    const base = evaluate(s, 0, DEFAULT_WEIGHTS);
    expect(evaluate(s, 0, w) - base).toBe(w.nextTurn);
    expect(evaluate(s, 0, w)).toBeGreaterThan(without);
    expect(evaluateTerms(s, 0, w).nextTurn).toBe(w.nextTurn);
  });

  it('knownHand: a carta da mão revelada fica à vista do oponente enquanto estiver na mão', () => {
    let s = started(4);
    const uid = s.players[1].hand[0];
    const aliases = identityAliases(s);
    expect(viewFor(s, 0, aliases).cards[uid]).toBeUndefined();
    s.knownHand = [uid];
    const view = viewFor(s, 0, aliases);
    expect(view.cards[uid]?.cardId).toBe(s.cards[uid].cardId);
    expect(view.players[1].hand).toContain(uid);
    // Continua lembrada depois de uma ação que não mexe na carta.
    s = applyAction(s, { type: 'endTurn', player: 0 });
    expect(s.knownHand).toEqual([uid]);
    expect(viewFor(s, 0, identityAliases(s)).cards[uid]?.cardId).toBe(s.cards[uid].cardId);
    // Saiu da mão (para o deck): a próxima ação a esquece; na mão de novo, continua escondida.
    s.players[1].hand = s.players[1].hand.filter((u) => u !== uid);
    s.players[1].deck.unshift(uid);
    s = applyAction(s, { type: 'endTurn', player: 1 });
    expect(s.knownHand).toBeUndefined();
    s.players[1].deck = s.players[1].deck.filter((u) => u !== uid);
    s.players[1].hand.push(uid);
    expect(viewFor(s, 0, identityAliases(s)).cards[uid]).toBeUndefined();
  });
});

// O deck do Law (data/decks/meta/op14-law.json) com o texto oficial das cartas, que não estão nos decks prontos.
const lawCards: CardData[] = [
  {"id": "OP14-001", "name": "Trafalgar Law", "category": "leader", "colors": ["red"], "life": 5, "power": 5000, "types": ["The Seven Warlords of the Sea", "Supernovas", "Heart Pirates"], "text": "[Activate: Main] [Once Per Turn] Select 2 of your {Supernovas} or {Heart Pirates} type Characters. Swap the base power of the selected Characters with each other during this turn."},
  {"id": "OP14-013", "name": "Monkey.D.Luffy", "category": "character", "colors": ["red"], "cost": 1, "power": 0, "counter": 1000, "types": ["Supernovas", "Straw Hat Crew"], "text": "[On Play] Look at 5 cards from the top of your deck; reveal up to 1 {Supernovas} type card other than [Monkey.D.Luffy] and add it to your hand. Then, place the rest at the bottom of your deck in any order. [When Attacking] Give up to 1 of your opponent's Characters -1000 power during this turn."},
  {"id": "OP14-010", "name": "Basil Hawkins", "category": "character", "colors": ["red"], "cost": 1, "power": 2000, "counter": 1000, "types": ["Supernovas", "Hawkins Pirates"], "text": "[On K.O.] Look at 5 cards from the top of your deck; play up to 1 {Supernovas} type Character card with 2000 power or less other than [Basil Hawkins]. Then, place the rest at the bottom of your deck in any order."},
  {"id": "OP15-009", "name": "Koby", "category": "character", "colors": ["red"], "cost": 1, "power": 2000, "counter": 2000, "types": ["East Blue", "Navy"], "text": "If your Character with 7000 base power or less would be removed from the field by your opponent's effect, you may give your Leader -2000 power during this turn instead."},
  {"id": "OP14-004", "name": "Cavendish", "category": "character", "colors": ["red"], "cost": 2, "power": 2000, "counter": 1000, "types": ["Dressrosa", "Supernovas", "Beautiful Pirates"], "text": "If this Character has 5000 power or more, this Character gains [Rush]. (This card can attack on the turn in which it is played.)"},
  {"id": "EB05-006", "name": "Miss Buckingham Stussy", "category": "character", "colors": ["red"], "cost": 2, "power": 2000, "counter": 2000, "types": ["Rocks Pirates"], "text": "[Activate: Main] [Once Per Turn] You may add 1 card from the top of your Life cards to your hand: Choose one: • Give up to 1 Character +3000 power during this turn. • Give up to 1 Character -4000 power during this turn."},
  {"id": "OP14-011", "name": "Bartolomeo", "category": "character", "colors": ["red"], "cost": 2, "power": 2000, "counter": 2000, "types": ["Dressrosa", "Supernovas", "Barto Club"], "text": "[DON!! x2] This Character gains [Blocker]. (After your opponent declares an attack, you may rest this card to make it the new target of the attack.)"},
  {"id": "OP14-002", "name": "Urouge", "category": "character", "colors": ["red"], "cost": 3, "power": 2000, "counter": 1000, "types": ["Supernovas", "Fallen Monk Pirates"], "text": "[When Attacking] If this Character has 5000 power or more, draw 1 card and K.O. up to 1 of your opponent's Characters with 3000 base power or less."},
  {"id": "OP17-016", "name": "Rakuyo", "category": "character", "colors": ["red"], "cost": 3, "power": 2000, "counter": 2000, "types": ["Whitebeard Pirates"], "text": "[On Play] K.O. up to 2 of your opponent's Characters with 2000 base power or less."},
  {"id": "OP14-014", "name": "Eustass\"Captain\"Kid", "category": "character", "colors": ["red"], "cost": 4, "power": 5000, "counter": 1000, "types": ["Supernovas", "Kid Pirates"], "text": "[Blocker] [On Play] If your Leader has the {Supernovas} type, play up to 1 red Character card with 2000 power or less from your hand."},
  {"id": "PRB02-003", "name": "Lucky.Roux", "category": "character", "colors": ["red"], "cost": 4, "power": 2000, "counter": 1000, "types": ["Red-Haired Pirates"], "text": "[Blocker] (After your opponent declares an attack, you may rest this card to make it the new target of the attack.) [On Play] You may trash 1 Character card with 6000 power or more from your hand: Draw 2 cards."},
  {"id": "EB05-001", "name": "Jewelry Bonney", "category": "character", "colors": ["red"], "cost": 5, "power": 7000, "counter": 0, "types": ["Supernovas", "Bonney Pirates"], "text": "[On Play] If your Leader has the {Supernovas} type, draw 2 cards and play up to 2 Character cards with 2000 power or less from your hand. [Activate: Main] [Once Per Turn] Give up to 1 of your opponent's Leader or Characters with 6000 power or more -1000 power until the end of your opponent's next End Phase."},
  {"id": "OP14-007", "name": "Jewelry Bonney", "category": "character", "colors": ["red"], "cost": 6, "power": 7000, "counter": 2000, "types": ["Supernovas", "Bonney Pirates"], "text": ""},
  {"id": "OP14-015", "name": "Roronoa Zoro", "category": "character", "colors": ["red"], "cost": 7, "power": 8000, "counter": 0, "types": ["Supernovas", "Straw Hat Crew"], "text": "[Rush] (This card can attack on the turn in which it is played.) [When Attacking] Give up to 1 of your opponent's Characters -1000 power during this turn."},
  {"id": "OP14-009", "name": "Trafalgar Law", "category": "character", "colors": ["red"], "cost": 9, "power": 10000, "counter": 0, "types": ["Supernovas", "Heart Pirates"], "text": "[Rush] [On Your Opponent's Attack] [Once Per Turn] You may trash 2 cards from your hand: Select your Leader and 1 Character. Swap the base power of the selected cards with each other during this battle."},
  {"id": "OP17-005", "name": "Edward.Newgate", "category": "character", "colors": ["red"], "cost": 10, "power": 12000, "counter": 0, "types": ["The Four Emperors", "Whitebeard Pirates"], "text": "If your opponent has a Character with 10000 power or more, give this card in your hand -4 cost. [On Play] Your monocolored Leader's base power becomes 8000 until the end of your opponent's next End Phase."},
  {"id": "OP14-019", "name": "I Have a Plan to Take Down One of the Four Emperors!!", "category": "event", "colors": ["red"], "cost": 1, "types": ["The Seven Warlords of the Sea", "Supernovas", "Heart Pirates"], "text": "[Main] Look at 4 cards from the top of your deck; reveal up to 1 {Supernovas} or {Straw Hat Crew} type Character card and add it to your hand. Then, place the rest at the bottom of your deck in any order.", "trigger": "Draw 1 card."},
  {"id": "OP18-011", "name": "Nefeltari Vivi", "category": "character", "colors": ["red"], "cost": 2, "power": 0, "counter": 1000, "types": ["Alabasta"], "text": "All of your Characters with both the {Animal} and {Alabasta} types gain +1000 power. [Opponent's Turn] This Character gains [Blocker] and +6000 power."},
];
const lawDeck: DeckList = JSON.parse(readFileSync(join(import.meta.dirname, '../../../data/decks/meta/op14-law.json'), 'utf8'));
const lawProfile = validateProfile(JSON.parse(readFileSync(join(import.meta.dirname, '../../../data/decks/meta/op14-law.profile.json'), 'utf8'))) as DeckProfile;

describe('perfil do Law (data/decks/meta/op14-law): o guia revisado no bot', () => {
  /** Law em segundo, no turno de 4 DON!!, com a mão dada. */
  const lawTurn4 = (hand: string[]): GameState => {
    let s = createGame({ seed: 4, firstPlayer: 1, cards: [...cards, ...lawCards], players: [{ name: 'Law', deck: lawDeck }, { name: 'Kid', deck: kid }] });
    s = applyAction(s, { type: 'mulligan', player: 1, redraw: false });
    s = applyAction(s, { type: 'mulligan', player: 0, redraw: false });
    s = toTurn(s, 4);
    const ps = s.players[0];
    ps.deck.push(...ps.hand);
    ps.hand = [];
    for (const id of hand) fetchToHand(s, 0, id);
    return s;
  };
  /** As ações do bot no turno, até encerrar (o oponente não responde a nada). */
  const playTurn = (start: GameState, profile?: DeckProfile): Array<{ type: string; card?: string }> => {
    let s = start;
    const aliases = identityAliases(s);
    resetPlanner();
    const out: Array<{ type: string; card?: string }> = [];
    for (let i = 0; i < 40 && s.phase !== 'gameover'; i++) {
      const p = actingPlayer(s)!;
      if (p !== 0) {
        s = applyAction(s, legalActions(s, p).find((a) => a.type === 'pass' || (a.type === 'answer' && !a.yes)) ?? legalActions(s, p)[0]);
        continue;
      }
      const a = actionFromView(s, aliases, chooseBotAction(viewFor(s, 0, aliases), 0, 'team', { profile, random: () => 0.5, timeBudgetMs: 1e9 }));
      if (typeof a === 'string') throw new Error(a);
      const uid = a.type === 'playCard' ? a.uid : a.type === 'choose' ? a.uids[0] : undefined;
      out.push({ type: s.pending?.kind === 'selectTargets' && s.pending.intent === 'discard' ? 'discard' : a.type, ...(uid ? { card: s.cards[uid].cardId } : {}) });
      s = applyAction(s, a);
      if (a.type === 'endTurn') break;
    }
    return out;
  };

  it('o perfil é válido e só usa cartas da lista', () => {
    expect(typeof lawProfile).toBe('object');
    const list = new Set(lawDeck.cards.map((c) => c.id));
    const used = [...Object.keys(lawProfile.roles ?? {}), ...Object.keys(lawProfile.hold ?? {}), ...(lawProfile.mulligan?.keep ?? []), ...(lawProfile.plan ?? []).flatMap((st) => st.play)];
    expect(used.filter((id) => !list.has(id))).toEqual([]);
    expect(lawDeck.cards.reduce((n, c) => n + c.count, 0)).toBe(50);
  });

  it('mulligan: a Bonney de 5 ou um buscador dela segura a mão; ganhou a escolha, começa', () => {
    const defs = (s: GameState) => (uid: string) => cardDef(s, uid);
    // Curva boa sem a Bonney e sem buscador (Hawkins, Cavendish, Urouge, Vivi, Law): a regra padrão segura, o guia troca.
    const without = lawTurn4(['OP14-010', 'OP14-004', 'OP14-002', 'OP18-011', 'OP14-009']);
    expect(keepHand(without, 0, undefined, defs(without))).toBe(true);
    expect(keepHand(without, 0, lawProfile, defs(without))).toBe(false);
    // O buscador (Luffy de 1, ou o evento I Have a Plan) com cartas caras: a regra padrão troca, o guia segura.
    for (const searcher of ['OP14-013', 'OP14-019']) {
      const withSearcher = lawTurn4([searcher, 'OP14-009', 'OP14-015', 'OP17-005', 'OP14-007']);
      expect(keepHand(withSearcher, 0, undefined, defs(withSearcher))).toBe(false);
      expect(keepHand(withSearcher, 0, lawProfile, defs(withSearcher))).toBe(true);
    }
    // A Bonney com cartas caras: a regra padrão troca, o guia segura.
    const withBonney = lawTurn4(['EB05-001', 'OP14-009', 'OP14-015', 'OP17-005', 'OP14-007']);
    expect(keepHand(withBonney, 0, undefined, defs(withBonney))).toBe(false);
    expect(keepHand(withBonney, 0, lawProfile, defs(withBonney))).toBe(true);
    expect(lawProfile.goFirst).toBe(true);
  });

  it('Lucky.Roux: o descarte é o Zoro ou o Law repetido, nunca a Bonney de 5 (guia, seção Descarte)', () => {
    // Antes do perfil, o descarte dentro da linha simulada era do bot heurístico: a carta mais barata, a Bonney.
    const one = playTurn(lawTurn4(['PRB02-003', 'EB05-001', 'OP14-009', 'OP14-015', 'OP14-004', 'OP14-010']), lawProfile);
    expect(one[0]).toEqual({ type: 'playCard', card: 'PRB02-003' });
    expect(one.find((a) => a.type === 'discard')).toEqual({ type: 'discard', card: 'OP14-015' });
    // Com duas Bonney e um Law de 9 (o replay do campeão): sai o Law.
    const two = playTurn(lawTurn4(['PRB02-003', 'EB05-001', 'EB05-001', 'OP14-009', 'OP14-004', 'OP14-010']), lawProfile);
    expect(two.find((a) => a.type === 'discard')).toEqual({ type: 'discard', card: 'OP14-009' });
  });
});
