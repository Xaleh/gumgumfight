// Correções de nome, de tipos e de texto das cartas que vêm da optcgapi.com.
//
// A API corta nomes e tipos ("Gum-Gum Giant Rifl", "Straw Hat Cre"), formata nomes de outro jeito
// ("Mr.3 (Galdino)" no lugar de "Mr.3(Galdino)", que é como os textos das cartas os citam), perde
// ou troca tipos. A referência é a lista oficial da Bandai (https://en.onepiece-cardgame.com/cardlist/).
// Não é errata (a carta impressa já está certa): é o dado da fonte que está errado.
//
// Tabela gerada com `npm run cards:check-official -w @gumgum/server` em 07/10/2026 e revisada à mão;
// o comentário de cada linha mostra o que a API trazia.
// A lista oficial tem um erro conhecido, já tratado pelo comando: ST11-005 traz o tipo em
// japonês ("音楽"); o certo é {Music}.
//
// SOURCE_TEXT_FIXES corrige o texto que a API traz estragado (hífen colado, frase repetida). O
// comando acima não confere texto: estas entradas foram conferidas à mão (lista oficial ou, para as
// promos que ainda não estão nela, o texto das outras versões da carta).

import type { CardData } from './types';

export interface SourceFix {
  name?: string;
  types?: string[];
  /** A API traz o atributo vazio em algumas cartas (ex.: OP15-023 Arlong): sem ele, "Slash" attribute não acha a carta. */
  attributes?: string[];
}

export const SOURCE_FIXES: Readonly<Record<string, SourceFix>> = {
  // Atributo vazio na API (conferido na lista oficial em 09/10/2026). Sem ele, efeitos como o do
  // Mihawk ST12-003 ("Slash" attribute Character) não acham a carta (card 70 do Trello).
  'EB03-035': { attributes: ["Wisdom"] }, // API: atributo ""
  'OP12-047': { attributes: ["Wisdom"] }, // API: atributo ""
  'OP15-023': { attributes: ["Slash"] }, // API: atributo ""
  // Spoilers (fonte não oficial), deduzidos das outras cartas até a carta oficial sair; conferir na lista oficial depois.
  'EB05-039': { types: ['The Vinsmoke Family', 'GERMA 66'] }, // spoiler: "Vinsmoke Family"/"Germa 66" (EB05-031 e a família toda: {The Vinsmoke Family}/{GERMA 66})
  'OP18-065': { attributes: ['Special'] }, // spoiler: atributo "?" (os outros Saint Gunko do OP18, OP18-060 e OP18-084, são "Special")
  'OP15-092': { attributes: ["Special"] }, // API: atributo ""
  'OP16-034': { attributes: ["Strike"] }, // API: atributo ""
  'P-084': { attributes: ["Slash"] }, // API: atributo ""
  'P-085': { attributes: ["Special"] }, // API: atributo ""
  'P-090': { attributes: ["Special"] }, // API: atributo ""
  'EB01-027': { name: "Mr.1(Daz.Bonez)" }, // API: nome "Mr. 1 (Daz.Bonez)"
  'EB01-036': { types: ["Impel Down", "Jailer Beast"] }, // API: tipos ["Baroque Works","Impel Down","Jailer Beast"]
  'EB01-061': { name: "Mr.2.Bon.Kurei(Bentham)" }, // API: nome "Mr.2.Bon.Kurei (Bentham)"
  'EB03-034': { types: ["Rocks Pirates"] }, // API: tipos ["Big Mom Pirates"]
  'EB03-038': { name: "Thanks for the Treat. ♡" }, // API: nome "Thanks for the Treat."
  'EB04-014': { name: "Kozuki Sukiyaki" }, // API: nome "Kouzuki Sukiyaki"
  'EB04-050': { name: "I'll Whip You Into Shape. ♡" }, // API: nome "I'll Whip You Into Shape."
  'EB04-059': { name: "Black Rope Dragon Twister" }, // API: nome "Black Rope Dragon Twiste"
  'OP01-005': { types: ["FILM"] }, // API: tipos ["Film"]
  'OP01-011': { types: ["FILM"] }, // API: tipos ["Film"]
  'OP01-018': { types: ["Giant", "New Giant Pirates"] }, // API: tipos ["Giant","New Giant Pirate Crew"]
  'OP01-019': { types: ["Supernovas", "Barto Club"] }, // API: tipos ["Barto Club Pirates","Supernovas"]
  'OP01-034': { types: ["Minks", "Land of Wano", "The Akazaya Nine"] }, // API: tipos ["Former Whitebeard Pirates","Land of Wano","Minks","The Akazaya Nine"]
  'OP01-083': { name: "Mr.1(Daz.Bonez)" }, // API: nome "Mr.1 (Daz.Bonez)"
  'OP01-084': { name: "Mr.2.Bon.Kurei(Bentham)" }, // API: nome "Mr.2.Bon.Kurei (Bentham)"
  'OP01-085': { name: "Mr.3(Galdino)" }, // API: nome "Mr.3 (Galdino)"
  'OP02-028': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew"]
  'OP02-033': { types: ["FILM", "Fish-Man", "Straw Hat Crew"] }, // API: tipos ["Film","Fish-Man","Straw Hat Crew"]
  'OP02-034': { types: ["FILM", "Animal", "Straw Hat Crew"] }, // API: tipos ["Animal","Film","Straw Hat Crew"]
  'OP02-035': { types: ["FILM", "Supernovas", "Heart Pirates"] }, // API: tipos ["Film","Heart Pirates","Supernovas"]
  'OP02-036': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew"]
  'OP02-037': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew"]
  'OP02-039': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew"]
  'OP02-040': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Straw Hat Crew"]
  'OP02-041': { types: ["FILM", "Supernovas", "Straw Hat Crew"] }, // API: tipos ["Straw Hat Crew","Supernovas"]
  'OP02-043': { types: ["FILM", "Supernovas", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew","Supernovas"]
  'OP02-045': { types: ["FILM", "Supernovas", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew","Supernovas"]
  'OP02-046': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew"]
  'OP02-063': { name: "Mr.1(Daz.Bonez)" }, // API: nome "Mr.1 (Daz.Bonez)"
  'OP02-064': { name: "Mr.2.Bon.Kurei(Bentham)" }, // API: nome "Mr.2.Bon.Kurei (Bentham)"
  'OP02-065': { name: "Mr.3(Galdino)" }, // API: nome "Mr.3 (Galdino)"
  'OP02-072': { types: ["FILM", "Neo Navy"] }, // API: tipos ["Film","Neo Navy"]
  'OP02-112': { name: "Bell-mère" }, // API: nome "Bell-mere"
  'OP03-036': { types: ["East Blue", "Black Cat Pirates"] }, // API: tipos []
  'OP03-038': { types: ["East Blue", "Krieg Pirates"] }, // API: tipos []
  'OP03-051': { name: "Bell-mère" }, // API: nome "Bell-mere"
  'OP03-114': { types: ["The Four Emperors", "Big Mom Pirates"] }, // API: tipos ["Big Mom Pirates"]
  'OP04-069': { name: "Mr.2.Bon.Kurei(Bentham)" }, // API: nome "Mr.2.Bon.Kurei (Bentham)"
  'OP04-070': { name: "Mr.3(Galdino)" }, // API: nome "Mr.3 (Galdino)"
  'OP04-071': { name: "Mr.4(Babe)" }, // API: nome "Mr.4 (Babe)"
  'OP04-072': { name: "Mr.5(Gem)" }, // API: nome "Mr.5"
  'OP04-088': { types: ["Giant", "Dressrosa", "New Giant Pirates"] }, // API: tipos ["Giant","New Giant Pirate Crew","Dressrosa"]
  'OP05-040': { types: ["Donquixote Pirates"] }, // API: tipos []
  'OP05-059': { name: "Let Us Begin the World of Violence!!!" }, // API: nome "Let Us Begin the World of Violence!!"
  'OP05-075': { name: "Mr.1(Daz.Bonez)" }, // API: nome "Mr.1 (Daz.Bonez)"
  'OP05-094': { name: "Haute Couture Patch★Work" }, // API: nome "Haute Couture Patch Work"
  'OP05-096': { types: ["Celestial Dragons"] }, // API: tipos []
  'OP06-115': { name: "You're the One Who Should Disappear." }, // API: nome "You're the One Who Should Disappear"
  'OP07-004': { types: ["Mountain Bandits"] }, // API: tipos ["Mountain Bandits","Mountain Bandits"]
  'OP07-009': { types: ["Mountain Bandits"] }, // API: tipos ["Mountain Bandits","Mountain Bandits"]
  'OP07-018': { name: "KEEP OUT" }, // API: nome "Keep Out"
  'OP08-076': { name: "It's to Die For..." }, // API: nome "It's to Die For"
  'OP08-091': { name: "Who's.Who" }, // API: nome "Whos.Who"
  'OP10-064': { types: ["Kingdom of GERMA"] }, // API: tipos ["The Vinsmoke Family","Kingdom of GERMA"]
  'OP11-012': { types: ["Straw Hat Crew"] }, // API: tipos ["Navy","SWORD"]
  'OP11-031': { types: ["Fish-Man", "Fish-Man Island", "The Sun Pirates"] }, // API: tipos ["The Sun Pirates","Merfolk","Fish-Man Island"]
  'OP12-016': { types: ["Former Roger Pirates"] }, // API: tipos []
  'OP12-017': { types: ["Former Roger Pirates"] }, // API: tipos []
  'OP12-018': { types: ["Former Roger Pirates"] }, // API: tipos []
  'OP12-019': { types: ["Former Roger Pirates"] }, // API: tipos []
  'OP13-009': { types: ["Mountain Bandits"] }, // API: tipos ["Mountain Bandits","Mountain Bandits"]
  'OP13-013': { types: ["Mountain Bandits"] }, // API: tipos ["Mountain Bandits","Mountain Bandits"]
  'OP13-018': { types: ["Evil Black Drum Kingdom"] }, // API: tipos ["Evil Black","Drum Kingdom"]
  'OP13-079': { types: ["?"] }, // API: tipos []
  'OP14-091': { name: "Mr.2.Bon.Kurei(Bentham)" }, // API: nome "Mr.2.Bon.Kurei (Bentham)"
  'OP14-094': { name: "Mr.5(Gem)" }, // API: nome "Mr.5"
  'OP14-118': { name: "You'll Frighten Me... ♡" }, // API: nome "You'll Frighten Me..."
  'OP15-015': { types: ["East Blue", "Mountain Bandits"] }, // API: tipos ["Mountain Bandits","East Blue","Mountain Bandits"]
  'OP16-003': { types: ["The Four Emperors", "Whitebeard Pirates"] }, // API: tipos ["Whitebeard Pirates"]
  'OP16-020': { name: "If You're Coming with Me... Kiss Your Lives Goodbye!!" }, // API: nome "If You're Coming with Me...Kiss Your Lives Goodbye!!"
  'OP16-038': { name: "Let's Go!! To the Navy Headquarters!!" }, // API: nome "Let's Go!! To the Navy Headquarters.."
  'OP16-065': { name: "Sakazuki" }, // API: nome "Sakazuk"
  'OP17-021': { name: "Crone Oli" }, // API: nome "Crone Oil"
  'OP17-037': { name: "Are You That Afraid of the New Era?!!" }, // API: nome "Are You That Afraid of the New Era?!"
  'OP17-099': { types: ["The Four Emperors", "Big Mom Pirates"], attributes: ["Special"] }, // API: tipos ["Special"], atributo "" (o atributo veio no campo dos tipos)
  'P-002': { name: "I Smell Adventure!!!" }, // API: nome "I Smell Adventure Ahead!"
  'P-011': { types: ["FILM"] }, // API: tipos ["Special"]
  'P-012': { types: ["FILM", "Jellyfish Pirates"] }, // API: tipos ["Film","Jellyfish Pirates"]
  'P-013': { types: ["FILM"] }, // API: tipos ["Film"]
  'P-014': { types: ["FILM", "Navy"] }, // API: tipos ["Film","Navy"]
  'P-015': { types: ["FILM", "Straw Hat Crew"] }, // API: tipos ["Film","Straw Hat Crew"]
  'P-016': { types: ["FILM", "The Four Emperors", "Red-Haired Pirates"] }, // API: tipos ["Film","The Four Emperors","Red-Haired Pirates"]
  'P-017': { types: ["FILM", "Supernovas", "Heart Pirates"] }, // API: tipos ["Film","Heart Pirates","Supernovas"]
  'P-018': { types: ["FILM", "Supernovas", "Barto Club"] }, // API: tipos ["Barto Club Pirates","Film","Supernovas"]
  'P-019': { types: ["FILM", "Minks", "Heart Pirates"] }, // API: tipos ["Film","Heart Pirates","Minks"]
  'P-020': { types: ["FILM", "Navy"] }, // API: tipos ["Film","Navy"]
  'P-021': { types: ["FILM", "Red-Haired Pirates"] }, // API: tipos ["Film","Red-Haired Pirates"]
  'P-023': { types: ["FILM", "Red-Haired Pirates"] }, // API: tipos ["Film","Red-Haired Pirates"]
  'P-072': { types: ["MONSTERS"] }, // API: tipos ["Monsters"]
  // P-147 e P-148 ainda não estão na lista oficial em inglês: nome no formato das outras versões (OP04-066, OP01-085)
  'P-147': { name: "Miss.Valentine(Mikita)" }, // API: nome "Miss.Valentine (Mikita)"
  'P-148': { name: "Mr.3(Galdino)" }, // API: nome "Mr.3 (Galdino)"
  'PRB02-004': { name: "Jewelry Bonney" }, // API: nome "Jewelry Bonney -PRB02-004"
  'ST04-007': { types: ["Animal Kingdom Pirates", "Smile"] }, // API: tipos ["Animal Kingdom Pirates","SMILE"]
  'ST04-009': { types: ["Animal Kingdom Pirates", "Smile"] }, // API: tipos ["Animal Kingdom Pirates","SMILE"]
  'ST04-010': { types: ["Animal Kingdom Pirates"] }, // API: tipos ["Animal Kingdom Pirates","Smile"]
  'ST05-001': { types: ["FILM", "The Four Emperors", "Red-Haired Pirates"] }, // API: tipos ["Film","The Four Emperors","Red-Haired Pirates"]
  'ST05-002': { types: ["FILM", "Neo Navy"] }, // API: tipos ["Film","Neo Navy"]
  'ST05-003': { types: ["FILM", "The Pirates Fest"] }, // API: tipos ["Film","The Pirates Fest"]
  'ST05-004': { types: ["FILM"] }, // API: tipos ["Film"]
  'ST05-005': { types: ["FILM", "Grantesoro"] }, // API: tipos ["Film","Grantesoro"]
  'ST05-006': { types: ["FILM", "Grantesoro"] }, // API: tipos ["Film","Grantesoro"]
  'ST05-007': { types: ["FILM"] }, // API: tipos ["Film"]
  'ST05-008': { types: ["FILM", "Golden Lion Pirates"] }, // API: tipos ["Film","Golden Lion Pirates"]
  'ST05-009': { types: ["FILM", "Animal", "Golden Lion Pirates"] }, // API: tipos ["Animal","Film","Golden Lion Pirates"]
  'ST05-010': { types: ["FILM", "Neo Navy"] }, // API: tipos ["Film","Neo Navy"]
  'ST05-011': { types: ["FILM", "The Pirates Fest"] }, // API: tipos ["Film","The Pirates Fest"]
  'ST05-012': { types: ["FILM", "Grantesoro"] }, // API: tipos ["Film","Grantesoro"]
  'ST05-013': { types: ["FILM", "Neo Navy"] }, // API: tipos ["Film","Neo Navy"]
  'ST05-014': { types: ["FILM", "The Pirates Fest"] }, // API: tipos ["Film","The Pirates Fest"]
  'ST05-015': { types: ["FILM", "Scientist", "Golden Lion Pirates"] }, // API: tipos ["Film","Scientist","Golden Lion Pirates"]
  'ST05-016': { types: ["FILM", "Golden Lion Pirates"] }, // API: tipos ["Film","Golden Lion Pirates"]
  'ST05-017': { types: ["FILM", "The Pirates Fest"] }, // API: tipos ["Film","The Pirates Fest"]
  'ST07-009': { name: "Charlotte Mont-d'or" }, // API: nome "Charlotte Mont-d'Or"
  'ST08-013': { name: "Mr.2.Bon.Kurei(Bentham)" }, // API: nome "Mr.2.Bon.Kurei (Bentham)"
  'ST11-002': { types: ["Music", "FILM"] }, // API: tipos ["FILM"]
  'ST14-014': { name: "Gum-Gum Giant Rifle", types: ["Straw Hat Crew"] }, // API: nome "Gum-Gum Giant Rifl", tipos ["Straw Hat Cre"]
  'ST30-009': { types: ["Giant", "Whitebeard Pirates Allies"] }, // API: tipos ["Giant","Whitebeard Pirates"]
};

/**
 * Texto estragado na fonte: trocas de trecho [como a API traz, como está na carta]. Como na errata,
 * a troca só acontece se o trecho estragado estiver no texto (a API pode corrigir um dia) e aplicar
 * de novo não muda nada. Conferido em 07/10/2026 em todas as cartas da optcgapi: o hífen colado no
 * lugar do espaço ("Play-up", "1-rested", "Character-gains") só aparece nestas três promos.
 */
export const SOURCE_TEXT_FIXES: Readonly<Record<string, ReadonlyArray<readonly [string, string]>>> = {
  'P-091': [['Play-up to 1', 'Play up to 1']], // Shirahoshi (lista oficial)
  'P-115': [['Give up to 1-rested DON!! card', 'Give up to 1 rested DON!! card']], // Boa Hancock (lista oficial)
  // P-142 e P-147 ainda não estão na lista oficial em inglês: o texto é o das outras cartas com o
  // mesmo efeito (OP14-090 Miss.Valentine: "this Character gains +2000 power").
  'P-142': [['with 8000 base If your Straw Hat Crew power or less', 'with 8000 base power or less']], // Merry Go: frase repetida
  'P-147': [['this Character-gains +2000 power', 'this Character gains +2000 power']], // Miss.Valentine(Mikita)
  // Auditoria das cartas (09/10/2026), conferidas na lista oficial:
  // Marco: a API corta o efeito do [On K.O.] (só fica o custo; "$" = só se o texto terminar assim).
  'OP03-013': [['[On K.O.] You may trash 1 Event from your hand$', '[On K.O.] You may trash 1 Event from your hand: You may play this Character card from your trash rested.']],
  // Smoker: a impressão original na API traz "1o" (as reimpressões e a lista oficial, "up to 1 of").
  'OP02-093': [['Give up to 1o of', 'Give up to 1 of']],
  'OP03-112': [['reveal up to 1 {Sanji} or', 'reveal up to 1 [Sanji] or']], // Charlotte Pudding: [Sanji] é nome de carta, não tipo
  // Kouzuki Oden: a API perde o "or Character card" e o efeito vira "Land of Wano E Whitebeard Pirates";
  // o ST32-002 (só Land of Wano) não podia ser jogado (card 84 do Trello, conferido na lista oficial).
  'OP17-007': [['{Land of Wano} type Character card with a type including', '{Land of Wano} type Character card or Character card with a type including']],
  // St. Shepherd Ju Peter: na versão normal a API traz o [On Play] do St. Jaygarcia Saturn (OP13-083) no lugar
  // do [Your Turn]; as versões _p1/_p2 da API e a lista oficial (conferida em 22/11/2026) trazem o certo.
  'OP13-084': [
    [
      '[On Play] Look at 5 cards from the top of your deck; reveal up to 1 "Five Elders" type card and add it to your hand. Then, place the rest at the bottom of your deck in any order.',
      '[Your Turn] If you have 10 or more cards in your trash, set the base power of all of your {Five Elders} type Characters to 7000.',
    ],
  ],
  // Spoilers com erro de digitação (deduzidos; o leitor já tolerava).
  'EB05-039': [['{Vinsmoke Family}', '{The Vinsmoke Family}']], // Pink Hornet
  'EB05-048': [['with a cost of O cannot', 'with a cost of 0 cannot']], // Hedgehog Stinger
  'EB05-056': [['trash 1 card with a Trigger from your hand', 'trash 1 card with a [Trigger] from your hand']], // Nico Olvia: "[Trigger]" sem colchetes
  'EB05-057': [['If your have 2 or less Life cards', 'If you have 2 or less Life cards']], // Nojiko: "your have" (no [Trigger])
  // I'm Gonna Defeat You!: o Cardkaizoku traz "up to 3" no [Trigger]; a imagem da carta diz "Give up to 1 of your
  // opponent's Leader or Characters −3000 power during this turn." (conferido na imagem em 15/12/2026).
  'ST37-017': [["Give up to 3 of your opponent's Leader or Character cards", "Give up to 1 of your opponent's Leader or Character cards"]],
  // Zoro & Sogeking: o optcgleaks traduz "will not become active"; o Cardkaizoku e a Señor Pink OP18-068 (mesmo efeito) trazem "cannot be rested".
  'OP18-027': [["will not become active at the end of your opponent's next End Phase", "cannot be rested until the end of your opponent's next turn"]],
  // OP18 no optcgleaks (tradução do site, fora do padrão das cartas): o trecho vira o da carta impressa
  // (lista oficial em inglês, conferida em 19/11/2026).
  'OP18-030': [['If this character is rested, give it -2000 power.', 'If this Character is rested, give this Character -2000 power.']], // Nami
  'OP18-049': [ // Mr.2.Bon.Kurei(Bentham)
    [
      'You may look at 5 cards from the top of your deck and add up to 1 card with the {Baroque Works} type to your hand, then place the rest at the bottom of your deck in any order. Then you may attach up to 1 rested DON!! card to your Leader or one of your Characters.',
      'Look at 5 cards from the top of your deck; reveal up to 1 card with a type including "Baroque Works", add it to your hand and place the rest at the bottom of your deck in any order. Then, give up to 1 rested DON!! card to your Leader or 1 of your Characters.',
    ],
  ],
  'OP18-071': [ // Trebol: o site perde o [Once Per Turn] e escreve o tipo errado ("Donquijote pirates" não acha carta nenhuma)
    [
      'If one of your characters with the {Donquijote pirates} type would be removed from the field by your opponents effect, you may return one DON!! from your field to your DON!! deck instead.',
      "[Once Per Turn] If your {Donquixote Pirates} type Character would be removed from the field by your opponent's effect, you may DON!! -1 instead.",
    ],
    ['If your leader is [Sugar] this character gains +2000 power and [Blocker]$', 'If your Leader is [Sugar], this Character gains [Blocker] and +2000 power.'],
  ],
  'OP18-072': [ // The Franky Family
    [
      "You may K.O. one of your stages with a cost of 5 or less: If this character was played this turn, give up to one of your opponent's characters -3000 power during this turn.",
      "You may K.O. 1 of your Stages with a cost of 5 or less: If this Character was played on this turn, give up to 1 of your opponent's Characters -3000 power during this turn.",
    ],
  ],
  // Can You Please Sail on the Ship I Made?!
  'OP18-074': [['up to 1 of your Leaders or Characters gain +4000 power until the end of this battle.', 'up to 1 of your Leader or Characters gains +4000 power during this battle.']],
  // Promos com o texto do Cardkaizoku (tradução própria do site, fora do padrão das cartas), conferidas
  // em 22/10/2026. Com a carta na optcgapi, o texto é o dela (a lista oficial); sem ela, o efeito é o
  // mesmo na redação das cartas oficiais com o mesmo efeito.
  'P-093': [["If the number of Don!! cards you have in play is equal to or less than your opponent's Don!! cards, add up to one Don!! from your Don!! deck and set it as rested.", "If the number of DON!! cards on your field is equal to or less than the number on your opponent's field, add up to 1 DON!! card from your DON!! deck and rest it."]], // Trafalgar Law (optcgapi)
  'P-096': [['Give up to 1 rested DON!! card to your [Nami].', 'Give up to 1 rested DON!! card to 1 of your [Nami] cards.']], // Girl (optcgapi)
  'P-098': [['5 Characteres with', '5 Characters with'], ["bottom of its owner's deck", "bottom of the owner's deck"]], // Buggy (optcgapi)
  'P-100': [["Negate the effects of all of your opponent's Characters and Leader", "Negate the effects of your opponent's Leader and all of their Characters"]], // Marshall.D.Teach (optcgapi)
  'P-107': [['If you or your opponent have 10 DON!! cards', 'If either you or your opponent has 10 DON!! cards']], // Gol.D.Roger (optcgapi)
  'P-109': [['Blocker. [On Play]', '[Blocker]\n[On Play]']], // Portgas.D.Ace
  'P-113': [['This Character gains Blocker and', 'This Character gains [Blocker] and']], // Jewelry Bonney (optcgapi)
  'P-117': [ // Nami (optcgapi)
    [
      'Per the rules of the game, you can only include cards with the {East Blue} type in your deck. ALso, when your deck is reduced to 0, you win the game instead of losing, according to the rules.',
      'Under the rules of this game, you can only include {East Blue} type cards in your deck and when your deck is reduced to 0, you win the game instead of losing.',
    ],
  ],
  'P-118': [['play from your hand up to 1 Character card with a cost of 5 or less that has the {Egghead} type or has a [Trigger]', 'play up to 1 {Egghead} type Character card or Character card with a [Trigger] with a cost of 5 or less from your hand']], // Lilith
  'P-120': [["If your opponent's Life has had a card removed this turn,", "If a card has been removed from your opponent's Life cards during this turn,"]], // Sanji
  // Ace & Sabo & Luffy: +1000 (lista oficial japonesa, conferida em 19/11/2026; o site trazia +2000 até outubro).
  'P-122': [['Give up to 1 of your {Sabo}, up to 1 of your {Portgas D. Ace}, and up to 1 of your {Monkey D. Luffy} each +1000 power for this turn.', 'Up to 1 each of your [Sabo], [Portgas.D.Ace] and [Monkey.D.Luffy] gain +1000 power during this turn.']],
  'P-126': [['You may rest 1 DON!!: Give this Character and up to one of your [Monkey.D.Luffy] and [Portgas.D.Ace] with a base power of 6000 [Rush] during this turn.', 'You may rest 1 of your DON!! cards: This Character and up to 1 of your [Monkey.D.Luffy] or [Portgas.D.Ace] with 6000 base power gain [Rush] during this turn.']], // Sabo
  'P-128': [["If you have a character named [Sabo] or [Monkey.D.Luffy] in play, give up to one of your opponent's characters -3000 during this turn.", "If you have a [Sabo] or [Monkey.D.Luffy] Character, give up to 1 of your opponent's Characters -3000 power during this turn."]], // Portgas.D.Ace
  'P-129': [['Give up to one of your Characters with an original power of 6000 +2000 power during this turn.', 'Up to 1 of your Characters with 6000 base power gains +2000 power during this turn.']], // Makino
  'P-130': [['in any order. Discard 1 card from your hand.', 'in any order and trash 1 card from your hand.']], // Monkey.D.Garp
  'P-132': [['You may rest 4 of your DON!!: You may play up to 1 each [Sabo] and [Portgas.D.Ace] from your hand with a power of 6000.', 'You may rest 4 of your DON!! cards: Play up to 1 each of [Sabo] and [Portgas.D.Ace] with 6000 power from your hand.']], // Monkey.D.Luffy
  'P-133': [['If you have a character in play with no base effect, this character gains', 'If you have a Character with no base effect, this Character gains']], // Yamato
  'P-134': [['Look at the top 3 cards of your deck; reveal and add up to 1 [Sabo], [Monkey D. Luffy], or [Portgas D. Ace] to your hand.', 'Look at 3 cards from the top of your deck; reveal up to 1 [Sabo], [Monkey.D.Luffy] or [Portgas.D.Ace] and add it to your hand.']], // Habitual Dine and Dashers
  'P-141': [["Up to 1 of your opponent's Leaders or Characters gain -1000 power during this turn.", "Give up to 1 of your opponent's Leader or Character cards -1000 power during this turn."]], // Roronoa Zoro
  'P-150': [['[Your Turn]/[On Play] Play up to 1 Character with [Trigger] and a cost of 1 from your trash.', '[Your Turn] [On Play] Play up to 1 Character card with a [Trigger] and a cost of 1 from your trash.']], // Kuzan
  'P-151': [ // Smoker
    ['trash 1 card from your hand and add up to 1 rested DON!! from your DON!! deck.', 'trash 1 card from your hand and add up to 1 DON!! card from your DON!! deck and rest it.'],
    ['add it to your hand, and place the rest', 'add it to your hand. Then, place the rest'],
  ],
  'P-153': [['-3000 power until the end of this turn.', '-3000 power during this turn.']], // Portgas.D.Ace
  'P-159': [['If your Leader has any given DON!! cards,', 'If your Leader has any DON!! cards given,'], ['with a power of 6000 or less', 'with 6000 power or less']], // Monkey.D.Luffy
};

function patchText(text: string, swaps: ReadonlyArray<readonly [string, string]>): string {
  let out = text;
  for (const [from, to] of swaps) {
    if (from.endsWith('$')) {
      const tail = from.slice(0, -1);
      if (out.trimEnd().endsWith(tail)) out = out.trimEnd().slice(0, -tail.length) + to;
    } else if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

/** A carta com o nome, os tipos e o texto da lista oficial (o mesmo objeto, se não houver o que corrigir). */
const ATTRIBUTES = /^(?:Slash|Strike|Ranged|Special|Wisdom)$/i;

/**
 * A API junta os dois atributos de uma carta num item só ("Slash Strike", P-062 e mais 19 cartas): sem
 * separar, a carta não conta como nenhum dos dois.
 */
function splitAttributes(list: string[] | undefined): string[] | undefined {
  if (!list?.some((a) => /\s/.test(a.trim()))) return list;
  return list.flatMap((a) => {
    const parts = a.trim().split(/\s+/);
    return parts.every((x) => ATTRIBUTES.test(x)) ? parts : [a];
  });
}

/**
 * A API perde o sinal "−" (U+2212) em "DON!! −1", "give … −2000 power" e "give … −3 cost" (ST31-004, ST33-004,
 * ST34-004/005, ST35-002, OP13-019 e dezenas de outras). Nessas formas um número sem sinal é sempre negativo
 * (os bônus vêm com "+"). O leitor já entendia o valor; isto corrige o texto mostrado.
 */
export function restoreMinusSigns(text: string): string {
  return text
    .replace(/\bDON!! (\d+)(?=[\s:,(]|$)/g, 'DON!! -$1')
    // "with 5000 power or less" e "0 cost Characters" são filtros, não o valor dado.
    .replace(/(\b[Gg]ive\b[^.:\n]*?) (\d{3,5}) power\b(?! or (?:less|more))(?! (?:Characters?|cards?|Leaders?)\b)/g, '$1 -$2 power')
    .replace(/(\b[Gg]ive\b[^.:\n]*?) (\d{1,2}) cost\b(?! or (?:less|more))(?! (?:Characters?|cards?|Leaders?)\b)/g, '$1 -$2 cost');
}

export function applySourceFixes<T extends CardData>(card: T): T {
  const fix = SOURCE_FIXES[card.id];
  const textFix = SOURCE_TEXT_FIXES[card.id];
  const split = splitAttributes(card.attributes);
  const signed = card.text ? restoreMinusSigns(card.text) : card.text;
  const signedTrigger = card.trigger ? restoreMinusSigns(card.trigger) : card.trigger;
  if (!fix && !textFix && split === card.attributes && signed === card.text && signedTrigger === card.trigger) return card;
  const name = fix?.name ?? card.name;
  const types = fix?.types ?? card.types;
  const attributes = fix?.attributes ?? split;
  const text = textFix && signed ? patchText(signed, textFix) : signed;
  const trigger = textFix && signedTrigger ? patchText(signedTrigger, textFix) : signedTrigger;
  const sameList = (a: string[] | undefined, b: string[] | undefined) => a === b || (a !== undefined && b !== undefined && a.length === b.length && a.every((t, i) => t === b[i]));
  const sameTypes = sameList(types, card.types);
  const sameAttributes = sameList(attributes, card.attributes);
  if (name === card.name && sameTypes && sameAttributes && text === card.text && trigger === card.trigger) return card;
  return {
    ...card,
    name,
    types: sameTypes ? card.types : [...types],
    ...(sameAttributes ? {} : { attributes: [...attributes!] }),
    text,
    ...(trigger !== card.trigger ? { trigger } : {}),
  };
}
