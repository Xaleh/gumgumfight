// Catálogo do Desafio do dia: os cenários na ordem de base da fila. Cada dia recebe o próximo desafio ainda não usado
// do nível daquele dia da semana (depois de usar todos, recomeça pelo usado há mais tempo). Para incluir um desafio,
// acrescente no fim da lista com a solução e uma linha errada (o teste `daily.test.ts` joga as duas contra o
// servidor) e ponha a explicação e a dica em `catalog-texts.ts`.
//
// Os quatro desafios marcados `retired` eram curtos demais (4 decisões) e saíram da fila: ficam aqui porque já
// foram publicados e o histórico aponta para eles.
//
// A solução e a linha errada ficam só aqui (e nos testes): nenhuma rota manda isso para o navegador.

import type { ChallengeMove, ChallengeSpec } from '@gumgum/engine';

export interface CatalogChallenge extends ChallengeSpec {
  /** Jogadas que resolvem o desafio. */
  solution: ChallengeMove[];
  /** Uma tentativa plausível que não resolve (prova que o desafio não é trivial). */
  wrong: ChallengeMove[];
  /** Fora da fila automática (fica no catálogo porque já saiu e o histórico aponta para ele). */
  retired?: true;
}

const LUFFY_X_CROCODILE: [string, string] = ['st01-luffy', 'st03-crocodile'];

export const DAILY_CATALOG: CatalogChallenge[] = [
  {
    // O Blocker do oponente só bloqueia o que acertaria: o ataque mais fraco precisa dos DON!! para atrair o bloqueio.
    id: 'isca',
    goal: 'lethal',
    level: 1,
    retired: true,
    decks: LUFFY_X_CROCODILE,
    seed: 101,
    revealHand: true,
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { characters: ['ST01-013', 'ST01-003'], donActive: 2, life: 3, deckTop: ['ST01-002'] },
        { characters: ['ST03-008'], life: ['ST03-009'], donRested: 6 },
      ],
    },
    solution: [{ don: 'ST01-003', n: 2 }, { attack: 'ST01-003', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST01-013', target: 'leader' }],
    wrong: [{ don: 'ST01-013', n: 2 }, { attack: 'ST01-013', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST01-003', target: 'leader' }, 'end'],
  },
  {
    // Três ataques, um Blocker e Counter contado: bloqueie um dos de 6000 e divida o resto.
    id: 'muralha',
    goal: 'survive',
    level: 1,
    decks: LUFFY_X_CROCODILE,
    seed: 102,
    scenario: {
      turn: 8,
      active: 1,
      sides: [
        { hand: ['ST01-011', 'ST01-008', 'ST01-004'], characters: ['ST01-006'], life: 0, donRested: 6 },
        { characters: ['ST03-012', 'ST03-002'], leader: { don: 1 }, life: 3, donRested: 5 },
      ],
    },
    attacks: [
      { attacker: 'ST03-012', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
      { attacker: 'ST03-002', target: 'leader' },
    ],
    solution: [{ block: 'ST01-006' }, 'pass', { counter: 'ST01-011' }, 'pass', { counter: 'ST01-008' }, 'pass'],
    wrong: [{ block: null }, { counter: 'ST01-011' }, 'pass', { block: null }, { counter: 'ST01-008' }, 'pass'],
  },
  {
    // Usopp com DON!! x2 tira o Crocodile (6000) do bloqueio; com 3 DON!! ele ainda acerta o Líder.
    id: 'usopp',
    goal: 'lethal',
    level: 1,
    retired: true,
    decks: LUFFY_X_CROCODILE,
    seed: 103,
    revealHand: true,
    scenario: {
      turn: 9,
      active: 0,
      sides: [
        { characters: ['ST01-002', 'ST01-013'], donActive: 3, life: 2, deckTop: ['ST01-003'] },
        { characters: ['ST03-003'], life: ['ST03-010'], donRested: 7 },
      ],
    },
    solution: [{ don: 'ST01-002', n: 3 }, { attack: 'ST01-002', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST01-013', target: 'leader' }],
    wrong: [{ don: 'leader', n: 3 }, { attack: 'leader', target: 'leader' }, { attack: 'ST01-013', target: 'leader' }, { attack: 'ST01-002', target: 'leader' }, 'end'],
  },
  {
    // DON!! em espera: o Líder e a Nami dão DON!! descansados. A conta certa passa pelos 2000 de Counter na mão.
    id: 'reforco',
    goal: 'lethal',
    level: 1,
    decks: LUFFY_X_CROCODILE,
    seed: 104,
    revealHand: true,
    scenario: {
      turn: 9,
      active: 0,
      sides: [
        { characters: ['ST01-013', 'ST01-007'], donActive: 1, donRested: 2, life: 2, deckTop: ['ST01-009'] },
        { hand: ['ST03-006', 'ST03-011'], life: ['ST03-008'], donRested: 7 },
      ],
    },
    solution: [
      { don: 'ST01-013' },
      { activate: 'leader' },
      { choose: ['leader'] },
      { activate: 'ST01-007' },
      { choose: ['leader'] },
      { attack: 'ST01-013', target: 'leader' },
      { attack: 'leader', target: 'leader' },
    ],
    wrong: [
      { don: 'leader' },
      { activate: 'leader' },
      { choose: ['ST01-013'] },
      { activate: 'ST01-007' },
      { choose: ['ST01-013'] },
      { attack: 'ST01-013', target: 'leader' },
      { attack: 'leader', target: 'leader' },
      'end',
    ],
  },
  {
    // Guard Point custa 1 DON!! e vale +3000: guarde para o ataque que o Karoo não segura.
    id: 'guarda',
    goal: 'survive',
    level: 1,
    decks: LUFFY_X_CROCODILE,
    seed: 105,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST01-014', 'ST01-003', 'ST01-004'], characters: ['ST01-006'], life: 0, donActive: 1, donRested: 7 },
        { characters: ['ST03-012', 'ST03-002'], leader: { don: 2 }, life: 2, donRested: 6 },
      ],
    },
    attacks: [
      { attacker: 'ST03-012', target: 'leader' },
      { attacker: 'ST03-002', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
    ],
    solution: [{ block: 'ST01-006' }, 'pass', { counter: 'ST01-003' }, 'pass', { counter: 'ST01-014' }, { choose: ['leader'] }, 'pass'],
    wrong: [{ block: 'ST01-006' }, 'pass', { counter: 'ST01-014' }, { choose: ['leader'] }, 'pass', { counter: 'ST01-003' }, 'pass'],
  },
  {
    // Dois Blockers e 2000 de Counter: Diable Jambe tira o bloqueio, e os DON!! que sobram passam do Counter.
    id: 'jambe',
    goal: 'lethal',
    level: 1,
    retired: true,
    decks: LUFFY_X_CROCODILE,
    seed: 106,
    revealHand: true,
    scenario: {
      turn: 11,
      active: 0,
      sides: [
        { hand: ['ST01-016', 'ST01-004'], donActive: 3, life: 1, deckTop: ['ST01-005'] },
        { hand: ['ST03-005'], characters: ['ST03-008', 'ST03-013'], life: 0, donRested: 8 },
      ],
    },
    solution: [{ play: 'ST01-016' }, { choose: ['leader'] }, { don: 'leader', n: 2 }, { attack: 'leader', target: 'leader' }],
    wrong: [{ play: 'ST01-004' }, { don: 'leader' }, { attack: 'leader', target: 'leader' }, 'end'],
  },
  {
    // Evento de Counter na mão aberta: o oponente paga o Love-Love Mellow (+4000) no primeiro ataque que acertaria.
    // Gaste o Evento com um ataque fraco e guarde a força para os dois golpes que faltam.
    id: 'mellow',
    goal: 'lethal',
    level: 1,
    retired: true,
    decks: LUFFY_X_CROCODILE,
    seed: 107,
    revealHand: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 9,
      active: 0,
      sides: [
        { characters: ['ST01-013', 'ST01-003'], donActive: 3, life: 2, deckTop: ['ST01-004'] },
        { hand: ['ST03-017'], life: ['ST03-003'], deckTop: ['ST03-009'], donActive: 2, donRested: 6 },
      ],
    },
    solution: [
      { don: 'ST01-003', n: 2 },
      { attack: 'ST01-003', target: 'leader' },
      { don: 'leader' },
      { attack: 'leader', target: 'leader' },
      { attack: 'ST01-013', target: 'leader' },
    ],
    wrong: [{ don: 'ST01-013' }, { attack: 'ST01-013', target: 'leader' }, { don: 'leader', n: 2 }, { attack: 'leader', target: 'leader' }, { attack: 'ST01-003', target: 'leader' }, 'end'],
  },
  // ---------------------------------------------------------------- catálogo graduado (card "Melhorar o nível")
  // Daqui em diante cada desafio foi medido pelo analisador (`npm run daily:analyze -w @gumgum/server`): o comentário
  // traz as decisões da linha mais curta, as armadilhas, a chance ao acaso e quantas soluções diferentes existem.
  // No letal, a Vida do oponente vem com as cartas exatas e virada para cima (`revealLife`): a carta que sai vai
  // para a mão dele e conta como Counter, então faz parte do enunciado.
  {
    // Hawkins com DON!! x1 levanta ao lutar com o Personagem que bloqueia: o mesmo atacante bate duas vezes.
    // Medido: 5 decisões, 6 armadilhas, 0.21% ao acaso, 1 solução.
    id: 'hawkins',
    goal: 'lethal',
    level: 1,
    decks: ['st02-kid', 'st01-luffy'],
    seed: 1085,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 3,
      active: 0,
      sides: [
        { hand: ['ST02-011'], characters: ['ST02-010', 'ST02-014'], donActive: 2, life: 1 },
        { characters: ['ST01-006', { id: 'ST01-005', rested: true }], life: ['ST01-006', 'ST01-004'], donActive: 2 },
      ],
    },
    solution: [{ don: 'ST02-010', n: 2 }, { attack: 'ST02-010', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST02-010', target: 'leader' }, { attack: 'ST02-014', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST02-010', target: 'leader' }, { attack: 'ST02-014', target: 'leader' }, 'end'],
  },
  {
    // Shirahoshi baixa o custo do bloqueador e o Koby o nocauteia; o DON!! do K.O. fecha a conta do Líder.
    // Medido: 7 decisões, 4 armadilhas, 0.70% ao acaso, 2 soluções.
    id: 'sereia',
    goal: 'lethal',
    level: 2,
    decks: ['st08-luffy', 'st03-crocodile'],
    seed: 1056,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST08-006', 'ST08-008'], characters: ['ST08-004', 'ST08-013', 'ST08-010'], donActive: 4, life: 2 },
        { hand: ['ST03-006'], characters: ['ST03-013'], life: ['ST03-017', 'ST03-008'], donActive: 1, donRested: 3 },
      ],
    },
    solution: [{ play: 'ST08-006' }, { choose: ['ST03-013'] }, { activate: 'ST08-004' }, { choose: ['ST03-013'] }, { attack: 'leader', target: 'leader' }, { attack: 'ST08-013', target: 'leader' }, { attack: 'ST08-010', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST08-004', target: 'leader' }, { attack: 'ST08-013', target: 'leader' }, { attack: 'ST08-010', target: 'leader' }, 'end'],
  },
  {
    // Gum-Gum Bell (custo −7) deixa o bloqueador ao alcance do Koby; o K.O. dá DON!! ao Líder e a conta fecha exata.
    // Medido: 9 decisões, 8 armadilhas, 0.04% ao acaso, 1 solução.
    id: 'sino',
    goal: 'lethal',
    level: 3,
    decks: ['st08-luffy', 'st03-crocodile'],
    seed: 1259,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 11,
      active: 0,
      sides: [
        { hand: ['ST08-014'], characters: ['ST08-013', 'ST08-004'], donActive: 4, donRested: 2, life: 1 },
        { hand: ['ST03-011', 'ST03-006'], characters: ['ST03-013'], life: ['ST03-010'], donRested: 6 },
      ],
    },
    solution: [{ play: 'ST08-014' }, { answer: true }, { choose: ['ST03-013'] }, { activate: 'ST08-004' }, { choose: ['ST03-013'] }, { don: 'leader' }, { attack: 'leader', target: 'leader' }, { don: 'ST08-013' }, { attack: 'ST08-013', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST08-013', target: 'leader' }, { attack: 'ST08-004', target: 'leader' }, 'end'],
  },
  {
    // Sobreviva: três ataques, Counter contado; deixe passar o que não acerta.
    // Medido: 6 decisões, 5 armadilhas, 2.78% ao acaso, 1 solução.
    id: 'marinha',
    goal: 'survive',
    level: 1,
    decks: ['st06-sakazuki', 'st04-kaido'],
    seed: 1028,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST06-002', 'ST06-003', 'ST06-014', 'ST06-014', 'ST06-002'], characters: ['ST06-003', 'ST06-009'], donActive: 1, donRested: 7, life: 0 },
        { characters: ['ST04-006', { id: 'ST04-010', don: 2 }], leader: { don: 1 }, life: 2, donRested: 6 },
      ],
    },
    attacks: [
      { attacker: 'ST04-010', target: 'leader' },
      { attacker: 'ST04-006', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
    ],
    solution: [{ counter: 'ST06-002' }, 'pass', 'pass', { counter: 'ST06-003' }, { counter: 'ST06-002' }, 'pass'],
    wrong: [{ counter: 'ST06-002' }, { counter: 'ST06-003' }, 'pass', 'pass', { counter: 'ST06-002' }, 'pass'],
  },
  {
    // Sobreviva: o Shockwave segura um ataque e nocauteia o atacante de custo baixo que ainda ia atacar.
    // Medido: 8 decisões, 7 armadilhas, 0.28% ao acaso, 2 soluções.
    id: 'onda',
    goal: 'survive',
    level: 2,
    decks: ['st06-sakazuki', 'st04-kaido'],
    seed: 1001,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST06-014', 'ST06-002', 'ST06-006', 'ST06-014'], characters: ['ST06-009', 'ST06-009'], donActive: 2, donRested: 6, life: 0 },
        { characters: [{ id: 'ST04-006', don: 3 }, { id: 'ST04-009', don: 2 }, { id: 'ST04-013', don: 1 }], life: 2, donRested: 3 },
      ],
    },
    attacks: [
      { attacker: 'ST04-006', target: 'leader' },
      { attacker: 'ST04-013', target: 'leader' },
      { attacker: 'ST04-009', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
    ],
    solution: [{ counter: 'ST06-014' }, { choose: ['leader'] }, { choose: ['ST04-009'] }, 'pass', { counter: 'ST06-006' }, 'pass', { counter: 'ST06-002' }, 'pass'],
    wrong: [{ counter: 'ST06-006' }, { counter: 'ST06-002' }, 'pass', { counter: 'ST06-014' }, { choose: ['leader'] }, { choose: ['ST04-009'] }, 'pass', 'pass'],
  },
  {
    // Sobreviva a quatro ataques fortes: o Shockwave tem que cair no ataque certo e nocautear quem ainda vai atacar.
    // Medido: 11 decisões, 10 armadilhas, 0.01% ao acaso, 1 solução.
    id: 'cerco',
    goal: 'survive',
    level: 3,
    decks: ['st06-sakazuki', 'st04-kaido'],
    seed: 1022,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST06-006', 'ST06-014', 'ST06-016', 'ST06-003', 'ST06-003'], characters: ['ST06-009'], donActive: 4, donRested: 4, life: 0 },
        { characters: [{ id: 'ST04-012', don: 3 }, { id: 'ST04-013', don: 3 }, { id: 'ST04-006', don: 3 }], life: 3 },
      ],
    },
    attacks: [
      { attacker: 'leader', target: 'leader' },
      { attacker: 'ST04-013', target: 'leader' },
      { attacker: 'ST04-012', target: 'leader' },
      { attacker: 'ST04-006', target: 'leader' },
    ],
    solution: [{ counter: 'ST06-003' }, 'pass', { counter: 'ST06-006' }, { counter: 'ST06-016' }, { choose: ['leader'] }, 'pass', { counter: 'ST06-014' }, { choose: ['leader'] }, { choose: ['ST04-006'] }, { counter: 'ST06-003' }, 'pass'],
    wrong: [{ counter: 'ST06-014' }, { choose: ['leader'] }, { choose: ['ST04-006'] }, 'pass', { counter: 'ST06-006' }, { counter: 'ST06-016' }, { choose: ['leader'] }, 'pass', { counter: 'ST06-003' }, { counter: 'ST06-003' }, 'pass'],
  },
  {
    // Koby vira e nocauteia o bloqueador de custo baixo; o K.O. ainda dá um DON!! virado ao Líder.
    // Medido: 5 decisões, 5 armadilhas, 1.64% ao acaso, 1 solução.
    id: 'koby',
    goal: 'lethal',
    level: 1,
    decks: ['st08-luffy', 'st03-crocodile'],
    seed: 1103,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 9,
      active: 0,
      sides: [
        { characters: ['ST08-011', 'ST08-004'], donActive: 3, donRested: 2, life: 2 },
        { hand: ['ST03-006'], characters: ['ST03-008'], life: ['ST03-011'], donRested: 5 },
      ],
    },
    solution: [{ activate: 'ST08-004' }, { choose: ['ST03-008'] }, { attack: 'leader', target: 'leader' }, { don: 'ST08-011', n: 3 }, { attack: 'ST08-011', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST08-011', target: 'leader' }, { attack: 'ST08-004', target: 'leader' }, 'end'],
  },
  {
    // Dois ataques gastam os bloqueadores; o Líder Kid bate, levanta (③ e descarte) e bate de novo.
    // Medido: 7 decisões, 6 armadilhas, 0.06% ao acaso, 1 solução.
    id: 'bis',
    goal: 'lethal',
    level: 2,
    decks: ['st02-kid', 'st01-luffy'],
    seed: 1034,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 9,
      active: 0,
      sides: [
        { hand: ['ST02-007'], characters: ['ST02-006', 'ST02-002'], donActive: 5, life: 1 },
        { hand: ['ST01-008', 'ST01-008'], characters: ['ST01-006', 'ST01-006', 'ST01-005'], life: ['ST01-013'], donActive: 1, donRested: 4 },
      ],
    },
    solution: [{ attack: 'ST02-006', target: 'leader' }, { attack: 'ST02-002', target: 'leader' }, { don: 'leader', n: 2 }, { attack: 'leader', target: 'leader' }, { activate: 'leader' }, { choose: ['ST02-007'] }, { attack: 'leader', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST02-006', target: 'leader' }, { attack: 'ST02-002', target: 'leader' }, 'end'],
  },
  {
    // O Sanji ataca, o Líder devolve um Personagem para a mão e levanta o Sanji, que ataca de novo já com +2000.
    // Medido: 10 decisões, 9 armadilhas, 0.05% ao acaso, 1 solução.
    id: 'retorno',
    goal: 'lethal',
    level: 3,
    decks: ['st12-zoro-sanji', 'st01-luffy'],
    seed: 1002,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST12-012'], characters: ['ST12-011', 'ST12-015'], donActive: 4, life: 1 },
        { hand: ['ST01-008', 'ST01-011', 'ST01-003'], characters: ['ST01-006'], life: ['ST01-007'], donActive: 1, donRested: 3 },
      ],
    },
    solution: [{ don: 'ST12-011' }, { attack: 'ST12-011', target: 'leader' }, { don: 'ST12-015' }, { attack: 'ST12-015', target: 'leader' }, { don: 'leader', n: 2 }, { attack: 'leader', target: 'leader' }, { answer: true }, { choose: ['ST12-015'] }, { choose: ['ST12-011'] }, { attack: 'ST12-011', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST12-011', target: 'leader' }, { attack: 'ST12-015', target: 'leader' }, 'end'],
  },
  {
    // Sobreviva: Counter na medida exata para cada ataque.
    // Medido: 7 decisões, 6 armadilhas, 1.67% ao acaso, 1 solução.
    id: 'contagem',
    goal: 'survive',
    level: 1,
    decks: ['st01-luffy', 'st03-crocodile'],
    seed: 1026,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST01-004', 'ST01-011', 'ST01-007', 'ST01-008', 'ST01-007'], characters: ['ST01-008'], donActive: 1, donRested: 7, life: 0 },
        { characters: [{ id: 'ST03-011', don: 2 }, 'ST03-004'], leader: { don: 2 }, life: 2, donRested: 5 },
      ],
    },
    attacks: [
      { attacker: 'leader', target: 'leader' },
      { attacker: 'ST03-011', target: 'leader' },
      { attacker: 'ST03-004', target: 'leader' },
    ],
    solution: [{ counter: 'ST01-011' }, { counter: 'ST01-007' }, 'pass', { counter: 'ST01-008' }, 'pass', { counter: 'ST01-007' }, 'pass'],
    wrong: [{ counter: 'ST01-011' }, 'pass'],
  },
  {
    // Sobreviva: Lion Strike vira um atacante antes de ele atacar; Plastic Surgery Shot segura outro golpe.
    // Medido: 8 decisões, 6 armadilhas, 0.52% ao acaso, 2 soluções.
    id: 'cirurgia',
    goal: 'survive',
    level: 2,
    decks: ['st12-zoro-sanji', 'st02-kid'],
    seed: 1018,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST12-017', 'ST12-016', 'ST12-003', 'ST12-016', 'ST12-016'], characters: ['ST12-015', 'ST12-015'], donActive: 4, donRested: 4, life: 0 },
        { characters: [{ id: 'ST02-003', don: 2 }, { id: 'ST02-002', don: 1 }], leader: { don: 1 }, life: 2, donRested: 5 },
      ],
    },
    attacks: [
      { attacker: 'ST02-003', target: 'leader' },
      { attacker: 'ST02-002', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
    ],
    solution: [{ counter: 'ST12-017' }, { choose: ['leader'] }, { option: 0 }, { counter: 'ST12-016' }, { choose: ['ST02-002'] }, 'pass', { counter: 'ST12-003' }, 'pass'],
    wrong: [{ counter: 'ST12-003' }, 'pass', { counter: 'ST12-017' }, { choose: ['leader'] }, { option: 0 }, 'pass', 'pass'],
  },
  {
    // Who's.Who (DON!! −1) nocauteia o bloqueador; a Vida que sai vira Counter, e o último golpe tem que passar dela.
    // Medido: 8 decisões, 7 armadilhas, 0.06% ao acaso, 2 soluções.
    id: 'tobiroppo',
    goal: 'lethal',
    level: 3,
    decks: ['st04-kaido', 'st06-sakazuki'],
    seed: 1073,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 11,
      active: 0,
      sides: [
        { hand: ['ST04-010', 'ST04-012'], characters: ['ST04-005', 'ST04-013'], donActive: 6, life: 3 },
        { hand: ['ST06-016'], characters: ['ST06-007', 'ST06-006'], life: ['ST06-003', 'ST06-010'], donRested: 6 },
      ],
    },
    solution: [{ play: 'ST04-010' }, { answer: true }, { option: 0 }, { choose: ['ST06-007'] }, { attack: 'leader', target: 'leader' }, { attack: 'ST04-005', target: 'leader' }, { don: 'ST04-013', n: 3 }, { attack: 'ST04-013', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST04-005', target: 'leader' }, { attack: 'ST04-013', target: 'leader' }, 'end'],
  },
  {
    // O Líder Crocodile devolve o bloqueador para a mão (DON!! −4) antes de atacar.
    // Medido: 5 decisões, 4 armadilhas, 1.75% ao acaso, 3 soluções.
    id: 'areia',
    goal: 'lethal',
    level: 1,
    decks: ['st03-crocodile', 'st02-kid'],
    seed: 1270,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { characters: ['ST03-012', 'ST03-005'], donActive: 4, life: 2 },
        { hand: ['ST02-008', 'ST02-016'], characters: ['ST02-004', 'ST02-010'], life: ['ST02-007'], donActive: 1, donRested: 3 },
      ],
    },
    solution: [{ activate: 'leader' }, { choose: ['ST02-004'] }, { attack: 'leader', target: 'leader' }, { attack: 'ST03-005', target: 'leader' }, { attack: 'ST03-012', target: 'leader' }],
    wrong: [{ attack: 'ST03-012', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST03-005', target: 'leader' }, 'end'],
  },
  {
    // Great Eruption baixa o custo de um bloqueador para 0 e o Líder Sakazuki o nocauteia; o outro é gasto com um ataque.
    // Medido: 8 decisões, 5 armadilhas, 0.44% ao acaso, 3 soluções.
    id: 'erupcao',
    goal: 'lethal',
    level: 2,
    decks: ['st06-sakazuki', 'st04-kaido'],
    seed: 1021,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST06-002', 'ST06-015'], characters: ['ST06-011', 'ST06-011'], donActive: 4, life: 1 },
        { hand: ['ST04-007'], characters: ['ST04-011', 'ST04-011'], life: ['ST04-004'], donRested: 4 },
      ],
    },
    solution: [{ play: 'ST06-015' }, { choose: ['ST04-011'] }, { activate: 'leader' }, { choose: ['ST06-002'] }, { choose: ['ST04-011'] }, { attack: 'leader', target: 'leader' }, { attack: 'ST06-011', target: 'leader' }, { attack: 'ST06-011', target: 'leader' }],
    wrong: [{ play: 'ST06-002' }, { answer: true }, { choose: ['ST06-015'] }, { attack: 'leader', target: 'leader' }, { attack: 'ST06-011', target: 'leader' }, { attack: 'ST06-011', target: 'leader' }, 'end'],
  },
  {
    // Dawn Whip cala o bloqueador e o Líder de 8000 obriga o oponente a gastar os três Counters; os de 5000 passam.
    // Medido: 10 decisões, 8 armadilhas, 0.01% ao acaso, 1 solução.
    id: 'chicote',
    goal: 'lethal',
    level: 3,
    decks: ['st21-luffy', 'st22-ace-newgate'],
    seed: 1155,
    revealHand: true,
    revealLife: true,
    scenario: {
      turn: 11,
      active: 0,
      sides: [
        { hand: ['ST21-016', 'ST21-014'], characters: ['ST21-006', 'ST21-013'], donActive: 4, donRested: 2, life: 1 },
        { hand: ['ST22-010', 'ST22-008', 'ST22-004'], characters: ['ST22-009', 'ST22-014'], life: ['ST22-005'], donRested: 6 },
      ],
    },
    solution: [{ play: 'ST21-016' }, { choose: ['leader'] }, { choose: ['ST22-009'] }, { don: 'leader', n: 2 }, { activate: 'leader' }, { choose: ['ST21-013'] }, { option: 0 }, { attack: 'leader', target: 'leader' }, { attack: 'ST21-006', target: 'leader' }, { attack: 'ST21-013', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST21-006', target: 'leader' }, { attack: 'ST21-013', target: 'leader' }, 'end'],
  },
  {
    // Nico Robin com DON!! x2 nocauteia o bloqueador ao atacar; o que sobra de DON!! passa do Counter.
    // Medido: 5 decisões, 6 armadilhas, 0.87% ao acaso, 2 soluções.
    id: 'robin',
    goal: 'lethal',
    level: 1,
    decks: ['st21-luffy', 'st22-ace-newgate'],
    seed: 1107,
    revealHand: true,
    revealLife: true,
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST21-015'], characters: ['ST21-010'], donActive: 4, life: 2 },
        { hand: ['ST22-008'], characters: ['ST22-009'], life: ['ST22-008'], donRested: 4 },
      ],
    },
    solution: [{ don: 'ST21-010', n: 2 }, { attack: 'ST21-010', target: 'leader' }, { choose: ['ST22-009'] }, { don: 'leader', n: 2 }, { attack: 'leader', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST21-010', target: 'leader' }, 'end'],
  },
  {
    // Straw Sword vira o bloqueador; o X.Drake virado dá +1000 aos outros e o ataque dele esvazia o Counter.
    // Medido: 7 decisões, 7 armadilhas, 0.03% ao acaso, 1 solução.
    id: 'espada',
    goal: 'lethal',
    level: 2,
    decks: ['st02-kid', 'st01-luffy'],
    seed: 1004,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST02-017'], characters: ['ST02-014', 'ST02-003'], donActive: 4, life: 3 },
        { hand: ['ST01-011', 'ST01-011'], characters: ['ST01-006'], life: ['ST01-012'], donActive: 2, donRested: 2 },
      ],
    },
    solution: [{ play: 'ST02-017' }, { choose: ['ST01-006'] }, { don: 'ST02-014' }, { don: 'ST02-003' }, { attack: 'ST02-014', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST02-003', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST02-014', target: 'leader' }, { attack: 'ST02-003', target: 'leader' }, 'end'],
  },
  {
    // Sengoku ataca e baixa o custo do bloqueador que não vai bloquear; o Líder nocauteia esse, e o Smoker esvazia o Counter.
    // Medido: 8 decisões, 6 armadilhas, 0.02% ao acaso, 3 soluções.
    id: 'almirante',
    goal: 'lethal',
    level: 3,
    decks: ['st06-sakazuki', 'st04-kaido'],
    seed: 1151,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 5,
      active: 0,
      sides: [
        { hand: ['ST06-008', 'ST06-010', 'ST06-003'], characters: ['ST06-004', 'ST06-005', 'ST06-011'], donActive: 3, life: 1 },
        { hand: ['ST04-002', 'ST04-002'], characters: ['ST04-011', 'ST04-011'], life: ['ST04-012'], donRested: 3 },
      ],
    },
    solution: [{ attack: 'ST06-005', target: 'leader' }, { choose: ['ST04-011#2'] }, { activate: 'leader' }, { choose: ['ST06-008'] }, { choose: ['ST04-011'] }, { attack: 'ST06-004', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST06-011', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST06-004', target: 'leader' }, { attack: 'ST06-005', target: 'leader' }, { attack: 'ST06-011', target: 'leader' }, 'end'],
  },
  {
    // Sobreviva com 1 de Vida: tome o golpe certo, porque a carta da Vida vira o Counter que falta.
    // Medido: 9 decisões, 7 armadilhas, 0.93% ao acaso, 1 solução.
    id: 'sacrificio',
    goal: 'survive',
    level: 2,
    decks: ['st03-crocodile', 'st02-kid'],
    seed: 1005,
    revealLife: true,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST03-011', 'ST03-011', 'ST03-017'], characters: ['ST03-013'], donActive: 1, donRested: 7, life: ['ST03-005'] },
        { characters: [{ id: 'ST02-012', don: 2 }, { id: 'ST02-010', don: 2 }, { id: 'ST02-003', don: 3 }], leader: { don: 2 }, life: 3 },
      ],
    },
    attacks: [
      { attacker: 'ST02-003', target: 'leader' },
      { attacker: 'ST02-012', target: 'leader' },
      { attacker: 'ST02-010', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
    ],
    solution: [{ block: 'ST03-013' }, 'pass', { counter: 'ST03-011' }, 'pass', 'pass', { answer: false }, { counter: 'ST03-011' }, { counter: 'ST03-005' }, 'pass'],
    wrong: [{ block: null }, 'pass', { answer: false }, { block: null }, 'pass'],
  },
  {
    // Jack recupera um DON!!, os fracos abrem caminho e o Líder Kaido devolve 7 DON!! para tirar uma Vida sem atacar.
    // Medido: 12 decisões, 8 armadilhas, 0.04% ao acaso, 1 solução (o "add up to 1 DON!!" do Jack é uma decisão: 0 é armadilha).
    id: 'onigashima',
    goal: 'lethal',
    level: 3,
    decks: ['st04-kaido', 'st06-sakazuki'],
    seed: 1003,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 11,
      active: 0,
      sides: [
        { hand: ['ST04-008', 'ST04-012'], characters: ['ST04-012', 'ST04-009', 'ST04-007'], donActive: 6, life: 1 },
        { hand: ['ST06-014'], characters: ['ST06-007'], life: ['ST06-015', 'ST06-015', 'ST06-008'], donRested: 6 },
      ],
    },
    solution: [{ play: 'ST04-008' }, { answer: true }, { choose: ['ST04-012'] }, { option: 0 }, { don: 'ST04-009', n: 3 }, { attack: 'ST04-009', target: 'leader' }, { don: 'ST04-007' }, { attack: 'ST04-007', target: 'leader' }, { activate: 'leader' }, { option: 0 }, { attack: 'leader', target: 'leader' }, { attack: 'ST04-012', target: 'leader' }],
    wrong: [{ attack: 'ST04-009', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST04-012', target: 'leader' }, { attack: 'ST04-007', target: 'leader' }, 'end'],
  },
  {
    // Três bloqueadores: Gum-Gum Pistol tira um, dois ataques atraem os outros, e cada K.O. dá DON!! ao Líder.
    // Medido: 7 decisões, 5 armadilhas, 0.42% ao acaso, 1 solução.
    id: 'pistola',
    goal: 'lethal',
    level: 2,
    decks: ['st08-luffy', 'st03-crocodile'],
    seed: 1039,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST08-006', 'ST08-015'], characters: ['ST08-012', 'ST08-003', 'ST08-012'], donActive: 4, life: 1 },
        { hand: ['ST03-006'], characters: ['ST03-008', 'ST03-008', 'ST03-013'], life: ['ST03-005'], donActive: 2, donRested: 2 },
      ],
    },
    solution: [{ play: 'ST08-015' }, { choose: ['ST03-008'] }, { don: 'ST08-003' }, { attack: 'ST08-003', target: 'leader' }, { attack: 'ST08-012', target: 'leader' }, { attack: 'ST08-012', target: 'leader' }, { attack: 'leader', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST08-012', target: 'leader' }, { attack: 'ST08-003', target: 'leader' }, { attack: 'ST08-012', target: 'leader' }, 'end'],
  },
  {
    // Kuina vira o bloqueador; um ataque forte gasta o Guard Point, e o Líder devolve a Kuina para levantar o atacante.
    // Medido: 10 decisões, 11 armadilhas, 0.01% ao acaso, 3 soluções.
    id: 'kuina',
    goal: 'lethal',
    level: 3,
    decks: ['st12-zoro-sanji', 'st01-luffy'],
    seed: 1329,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 9,
      active: 0,
      sides: [
        { hand: ['ST12-016'], characters: ['ST12-002', 'ST12-009', 'ST12-009'], donActive: 5, life: 3 },
        { hand: ['ST01-008', 'ST01-014'], characters: ['ST01-006'], life: ['ST01-013'], donActive: 1, donRested: 4 },
      ],
    },
    solution: [{ activate: 'ST12-002' }, { choose: ['ST01-006'] }, { don: 'ST12-009', n: 4 }, { attack: 'ST12-009', target: 'leader' }, { don: 'leader' }, { attack: 'leader', target: 'leader' }, { answer: true }, { choose: ['ST12-002'] }, { choose: ['ST12-009'] }, { attack: 'ST12-009', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST12-002', target: 'leader' }, { attack: 'ST12-009', target: 'leader' }, { attack: 'ST12-009', target: 'leader' }, 'end'],
  },
  {
    // Hawkins bate, levanta com o bloqueio e bate de novo para esvaziar o Counter; os fracos acertam depois.
    // Medido: 7 decisões, 8 armadilhas, 0.03% ao acaso, 2 soluções.
    id: 'profecia',
    goal: 'lethal',
    level: 2,
    decks: ['st02-kid', 'st01-luffy'],
    seed: 1015,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST02-005', 'ST02-017'], characters: ['ST02-014', 'ST02-010', 'ST02-011'], donActive: 4, life: 3 },
        { hand: ['ST01-008', 'ST01-014'], characters: ['ST01-006'], life: ['ST01-008', 'ST01-004'], donActive: 2, donRested: 2 },
      ],
    },
    solution: [{ don: 'ST02-010', n: 2 }, { attack: 'ST02-010', target: 'leader' }, { attack: 'ST02-010', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST02-014', target: 'leader' }, { don: 'ST02-011', n: 2 }, { attack: 'ST02-011', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST02-014', target: 'leader' }, { attack: 'ST02-010', target: 'leader' }, { attack: 'ST02-011', target: 'leader' }, 'end'],
  },
  {
    // Urouge, Hawkins e Apoo com DON!! x1: o Apoo vira o DON!! do Guard Point e cada ataque tem a ordem certa.
    // Medido: 8 decisões, 7 armadilhas, 0.00% ao acaso, 1 solução.
    id: 'supernovas',
    goal: 'lethal',
    level: 3,
    decks: ['st02-kid', 'st01-luffy'],
    seed: 1002,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST02-005', 'ST02-012'], characters: ['ST02-003', 'ST02-010', 'ST02-008'], donActive: 4, life: 1 },
        { hand: ['ST01-014', 'ST01-008'], characters: ['ST01-006', 'ST01-005'], life: ['ST01-010', 'ST01-007'], donActive: 1, donRested: 3 },
      ],
    },
    solution: [{ don: 'ST02-003' }, { don: 'ST02-010' }, { attack: 'ST02-010', target: 'leader' }, { don: 'ST02-008', n: 2 }, { attack: 'ST02-008', target: 'leader' }, { attack: 'leader', target: 'leader' }, { attack: 'ST02-003', target: 'leader' }, { attack: 'ST02-010', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST02-003', target: 'leader' }, { attack: 'ST02-010', target: 'leader' }, { attack: 'ST02-008', target: 'leader' }, 'end'],
  },
  {
    // Sobreviva a cinco ataques: bloqueie o primeiro e use os Lion Strike para virar os dois atacantes mais fortes.
    // Medido: 10 decisões, 8 armadilhas, 0.37% ao acaso, 2 soluções.
    id: 'leao',
    goal: 'survive',
    level: 2,
    decks: ['st12-zoro-sanji', 'st02-kid'],
    seed: 1038,
    scenario: {
      turn: 10,
      active: 1,
      sides: [
        { hand: ['ST12-016', 'ST12-009', 'ST12-016', 'ST12-012', 'ST12-016'], characters: ['ST12-014', 'ST12-015'], donActive: 4, donRested: 4, life: 0 },
        { characters: [{ id: 'ST02-006', don: 2 }, { id: 'ST02-002', don: 2 }, { id: 'ST02-003', don: 2 }, { id: 'ST02-012', don: 1 }], leader: { don: 2 }, life: 3 },
      ],
    },
    attacks: [
      { attacker: 'ST02-002', target: 'leader' },
      { attacker: 'ST02-012', target: 'leader' },
      { attacker: 'ST02-003', target: 'leader' },
      { attacker: 'ST02-006', target: 'leader' },
      { attacker: 'leader', target: 'leader' },
    ],
    solution: [{ block: 'ST12-014' }, 'pass', { counter: 'ST12-016' }, { choose: ['ST02-006'] }, { counter: 'ST12-016' }, { choose: ['ST02-003'] }, 'pass', { counter: 'ST12-009' }, { counter: 'ST12-012' }, 'pass'],
    wrong: [{ block: null }, { counter: 'ST12-012' }, 'pass', { block: 'ST12-014' }, 'pass', { block: null }, { counter: 'ST12-016' }, { choose: ['ST02-006'] }, 'pass'],
  },
  {
    // Brachio Bomber tira o bloqueador e devolve um DON!!; o Page One esvazia o Counter antes de o Líder gastar os 7 DON!!.
    // Medido: 10 decisões, 8 armadilhas, 0.02% ao acaso, 1 solução (o "add up to 1 DON!!" do Brachio é uma decisão: 0 é armadilha).
    id: 'bombardeio',
    goal: 'lethal',
    level: 3,
    decks: ['st04-kaido', 'st06-sakazuki'],
    seed: 1020,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 11,
      active: 0,
      sides: [
        { hand: ['ST04-015'], characters: ['ST04-012', 'ST04-005', 'ST04-003'], donActive: 6, life: 2 },
        { hand: ['ST06-006', 'ST06-009'], characters: ['ST06-007', 'ST06-006', 'ST06-011'], life: ['ST06-013', 'ST06-002', 'ST06-002'], donActive: 1, donRested: 5 },
      ],
    },
    solution: [{ play: 'ST04-015' }, { choose: ['ST06-007'] }, { option: 0 }, { don: 'ST04-012' }, { attack: 'ST04-012', target: 'leader' }, { activate: 'leader' }, { option: 0 }, { attack: 'leader', target: 'leader' }, { attack: 'ST04-005', target: 'leader' }, { attack: 'ST04-003', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST04-012', target: 'leader' }, { attack: 'ST04-005', target: 'leader' }, { attack: 'ST04-003', target: 'leader' }, 'end'],
  },
  {
    // Dois bloqueadores, Mellow sem DON!! para pagar e uma Vida que vira Counter: cada DON!! tem lugar certo.
    // Medido: 7 decisões, 8 armadilhas, 0.02% ao acaso, 1 solução.
    id: 'coro',
    goal: 'lethal',
    level: 2,
    decks: ['st08-luffy', 'st03-crocodile'],
    seed: 1058,
    revealHand: true,
    revealLife: true,
    defense: { eventCounters: true },
    scenario: {
      turn: 15,
      active: 0,
      sides: [
        { hand: ['ST08-003'], characters: ['ST08-010', 'ST08-003', 'ST08-002'], donActive: 6, donRested: 2, life: 3 },
        { hand: ['ST03-017', 'ST03-005'], characters: ['ST03-008', 'ST03-013'], life: ['ST03-005'], donActive: 1, donRested: 7 },
      ],
    },
    solution: [{ don: 'ST08-003', n: 2 }, { attack: 'ST08-003', target: 'leader' }, { don: 'ST08-002', n: 2 }, { attack: 'ST08-002', target: 'leader' }, { attack: 'leader', target: 'leader' }, { don: 'ST08-010', n: 2 }, { attack: 'ST08-010', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST08-010', target: 'leader' }, { attack: 'ST08-003', target: 'leader' }, { attack: 'ST08-002', target: 'leader' }, 'end'],
  },
  {
    // Dawn Whip cala o bloqueador; o Líder dá 2 DON!! virados a um Personagem e o ataque grande esvazia o Counter.
    // Medido: 10 decisões, 8 armadilhas, 0.03% ao acaso, 3 soluções.
    id: 'aurora',
    goal: 'lethal',
    level: 3,
    decks: ['st21-luffy', 'st22-ace-newgate'],
    seed: 1053,
    revealHand: true,
    revealLife: true,
    scenario: {
      turn: 7,
      active: 0,
      sides: [
        { hand: ['ST21-016', 'ST21-013'], characters: ['ST21-005', 'ST21-015'], donActive: 3, donRested: 1, life: 1 },
        { hand: ['ST22-010', 'ST22-008'], characters: ['ST22-009'], life: ['ST22-007'], donRested: 4 },
      ],
    },
    solution: [{ play: 'ST21-016' }, { choose: ['leader'] }, { choose: ['ST22-009'] }, { don: 'leader' }, { activate: 'leader' }, { choose: ['ST21-005'] }, { option: 0 }, { attack: 'leader', target: 'leader' }, { attack: 'ST21-015', target: 'leader' }, { attack: 'ST21-005', target: 'leader' }],
    wrong: [{ attack: 'leader', target: 'leader' }, { attack: 'ST21-005', target: 'leader' }, { attack: 'ST21-015', target: 'leader' }, 'end'],
  },
];
