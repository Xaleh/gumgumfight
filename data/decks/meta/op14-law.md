# Trafalgar Law Vermelho (OP14): guia do deck

> **Revisado pelo dono do projeto em 03/12/2026** (rascunho de 02/12/2026). Escrito a partir das decisões
> gravadas no Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores): 20 jogos de 7 jogadores com este Líder, 5 deles
> do campeão (6-0). Os matchups vêm do TCG Matchmaking, fila "LW Standard 1Billion" (últimos 7 dias, jogadores
> de 1 bilhão ou mais). A amostra do torneio é pequena: leia os números como "o que estes jogadores fizeram",
> não como estatística. O mulligan, o descarte, o Roger e as notas de cada matchup foram conferidos na revisão
> (seção "Revisão", no fim).

## Lista de referência (média das listas, pesada pelos resultados)

Média das 16 listas de Law dos torneios Standard encerrados no site até 30/11/2026 (5 torneios). Cada lista
pesa pelas vitórias que fez no torneio (a do campeão do Semanal, 6-0, pesa 6; lista sem vitória não entra), e
entram as 50 cópias com mais peso.

| Qtd | Carta | Número | Custo | Counter | Campeão (6-0) |
|---|---|---|---|---|---|
| 4 | Monkey.D.Luffy | OP14-013 | 1 | +1000 | 4 |
| 4 | Basil Hawkins | OP14-010 | 1 | +1000 | 2 |
| 3 | Koby | OP15-009 | 1 | +2000 | 4 |
| 4 | Cavendish | OP14-004 | 2 | +1000 | 4 |
| 3 | Miss Buckingham Stussy | EB05-006 | 2 | +2000 | não usa |
| 1 | Bartolomeo | OP14-011 | 2 | +2000 | 4 |
| 4 | Urouge | OP14-002 | 3 | +1000 | 4 |
| 2 | Rakuyo | OP17-016 | 3 | +2000 | 4 |
| 3 | Eustass"Captain"Kid | OP14-014 | 4 | +1000 | não usa |
| 4 | Lucky.Roux | PRB02-003 | 4 | +1000 | 4 |
| 4 | Jewelry Bonney | EB05-001 | 5 | não tem | 4 |
| 2 | Jewelry Bonney | OP14-007 | 6 | +2000 | não usa |
| 2 | Roronoa Zoro | OP14-015 | 7 | não tem | 3 |
| 3 | Trafalgar Law | OP14-009 | 9 | não tem | 3 |
| 3 | Edward.Newgate | OP17-005 | 10 | não tem | 3 |
| 4 | I Have a Plan to Take Down One of the Four Emperors!! | OP14-019 | 1 (Evento) | não tem | 4 |

- **Núcleo** (média pesada de cópias): Luffy de 1 (4,0), Bonney de 5 (4,0), Urouge (3,9), Cavendish (3,8), Koby
  (3,2), Lucky.Roux (3,2) e Law de 9 (3,0).
- **Onde o campeão foge da média**: ele joga 4 Bartolomeo, 4 Rakuyo, 2 Carina e 1 Roger no lugar de Stussy, Kid
  e Bonney de 6, que a maioria das listas vencedoras usa.
- **Tech, fora da média**: **Gol.D.Roger** (OP09-118, 1 cópia nas listas do 1º e do 9º do Semanal) é carta de
  finalização para meta com muitos bloqueadores: com a Vida de um dos jogadores em 0, se o oponente ativa um
  [Blocker], você vence, então ele não pode bloquear. Também ficaram de fora Trafalgar Law EB04-005, Killer,
  Zoro EB04-007, X.Drake, Vivi, Benn.Beckman, Gum-Gum Mole Pistol, Rayleigh e Carina.

## Plano de jogo

Deck **agressivo de campo largo**: muitos Personagens de 2000 que viram atacantes de 7000 ou 10000 pela troca
de poder do Líder, e a Bonney de 5 que repõe a mão e o campo de uma vez.

- O Líder ataca em quase todo turno. Nos 20 jogos, 83% dos ataques do deck foram no Líder do oponente (215 de 259).
- A **Bonney de 5** (compra 2 e baixa até 2 Personagens de 2000 ou menos) é a jogada central: saiu em 10 dos 13
  turnos de 5 DON!! e de novo em 10 dos 13 turnos de 7 DON!!.
- A **habilidade do Líder** passa o poder de um corpo grande para um Personagem pequeno que ainda pode atacar
  (seção própria abaixo).
- O fechamento é o **Law de 9** (Rush, 10000) e o **Zoro de 7** (Rush, 8000), com a troca do Líder rendendo um
  segundo ataque grande no mesmo turno. Contra decks de muitos bloqueadores, o **Roger de 10** fecha o jogo (ver
  a lista).

## Quem começa

**Começar.** Quem ganhou a escolha começou em 9 de 10 vezes. No global, o Law contra o Xebec vence 43% começando
e 21% em segundo (151 e 78 jogos); no espelho, 16 de 21 começando contra 5 de 21 em segundo.

## Mulligan

**A Bonney de 5 é a chave do deck: o mulligan é para ir atrás dela.** Trocaram a mão em 14 dos 20 jogos (o
campeão, em 3 dos 5).

- Manter mão que chega na Bonney de 5 no turno de 5 DON!!: a própria Bonney, ou um buscador (Luffy de 1, que
  pegou a Bonney em 9 de 20 buscas; o evento I Have a Plan) mais uma jogada de 2 ou 3.
- Trocar mão só de cartas caras, ou só de Personagens de 1 e 2 sem buscador.
- **No bot**: o perfil segura a mão que tem a Bonney de 5 ou um buscador dela, o Luffy de 1 ou o I Have a Plan
  (`mulligan.keep` com `needKeep`), e troca as outras. São 12 cópias em 50 cartas: 76% das mãos iniciais ficam
  (35% têm a própria Bonney). É mais do que os jogadores do torneio seguraram (6 de 20 jogos, 30%); o perfil não
  exige a jogada de 2 ou 3 junto do buscador.

## Curva (por DON!! do turno)

| DON!! | O que mais jogaram | Observação |
|---|---|---|
| 3 | Urouge, Bartolomeo, Luffy de 1, I Have a Plan | 1 ou 2 DON!! no Líder e ataque; em 4 de 13 turnos não baixaram nada |
| 4 (em segundo) | Eustass"Captain"Kid, Kid & Killer, Lucky.Roux | |
| 5 | **Bonney de 5** (10 de 13) | baixou 2 Personagens em 28 de 37 vezes: Urouge 14, Lucky.Roux 11, Luffy 11, Cavendish 10 |
| 6 (em segundo) | Bonney de 5 (5 de 7) | |
| 7 | **Bonney de 5 de novo** (10 de 13), I Have a Plan | 2,7 ataques por turno |
| 8 (em segundo) | Zoro de 7, Bonney | |
| 9 | Law de 9 (5 de 13), Bonney, Luffy de 1 | 3,2 ataques por turno |
| 10 | Law de 9, Bonney, Cavendish, Newgate de 10, Zoro | |

Sobra de DON!! no fim do turno: praticamente zero em todas as faixas. O que não paga carta vai para o Líder
(73 DON!! anexados) e depois para Hawkins (16), Bonney (15), Cavendish (12) e Urouge (10).

## Habilidade do Líder (a troca de poder)

Nunca foi usada no turno de 3 DON!!. A partir do turno 5, em 83% dos turnos (67 de 81).

- **Quem dá o poder**: a Bonney de 5 em 41 das 68 trocas; o Law de 9 em 14; o Zoro em 5.
- **Estado de quem dá**: já tinha atacado no turno (37) ou tinha acabado de ser baixado e não podia atacar (28).
  Só 3 vezes o doador ainda estava de pé para atacar. Ou seja: **o poder sai de quem não vai mais usá-lo**.
- **Quem recebe**: Luffy de 1 (18), Cavendish (15), Urouge (13), Bartolomeo (9), Hawkins (5). O receptor atacou
  em seguida em 67 de 68 vezes.
- **Por que estes** (texto das cartas): Cavendish com 5000 ou mais ganha Rush, então pode ser baixado e atacar
  no mesmo turno; Urouge com 5000 ou mais, ao atacar, compra 1 e dá K.O. num Personagem de 3000 de base ou
  menos; Luffy de 1, ao atacar, dá −1000 num Personagem.
- **Sequência do turno do Law de 9** (replay do campeão contra o Spandam): baixar o Law, atacar com ele (Rush),
  ativar o Líder trocando Law com um Personagem pequeno de pé, atacar com esse Personagem a 10000.

Ordem "ataque do Líder antes de baixar cartas ou depois": ficou meio a meio (46 de 84 turnos com o Líder
atacando primeiro; o campeão, 12 de 23). Não há um padrão claro aqui.

## Ataque: Vida ou Personagens

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 16 | 1 |
| 4 | 45 | 12 |
| 3 | 46 | 11 |
| 2 | 48 | 15 |
| 1 | 38 | 3 |
| 0 | 22 | 2 |

- Padrão: Vida. Bater em Personagem acontece no meio do jogo (oponente com 2 a 4 de Vida) e some no fim.
- Alvos de Personagem que apareceram: a Bonney de 5 do espelho, Buggy de 5 (OP16-048), Izo, Shura, Mr.3.
- Por confronto: 27% dos ataques em Personagem no espelho e 29% contra o Luffy OP16-022; 7% contra o Spandam e
  9% contra o Buggy.
- **Bonney de 5, habilidade de ativar** (−1000 no Líder ou num Personagem de 6000 ou mais, até o fim do próximo
  turno do oponente): 67 ativações. Alvos: Bonney do espelho, Mihawk de 6, o Líder Newgate, Kaku de 7.

## Counter e bloqueio

Ataques ao Líder com margem positiva, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 20 | 0 | 0 | 20 |
| 4 | 39 | 11 | 9 | 19 |
| 3 | 38 | 17 | 3 | 18 |
| 2 | 28 | 15 | 2 | 11 |
| 1 | 18 | 8 | 2 | 8 |
| 0 | 13 | 7 | 2 | 4 |

- **Com 5 de Vida ninguém usou Counter** (0 de 20), mesmo podendo em todos os casos. O campeão manteve isso e
  usou pouco também com 4 e 3 (3 de 13); passou a defender com 2 ou menos (7 de 10).
- **Por margem pedida**: 1000 em 50% das vezes (23 de 46), 2000 em 53% (16 de 30), 3000 em 28% (10 de 36),
  4000 ou mais em 20% (9 de 44).
- **Com qual carta**: Bartolomeo 13, Cavendish 12, Urouge 9, Stussy 8, Rakuyo 8, Luffy de 1 7, Bonney de 6 6,
  Koby 6, Hawkins 5, Lucky.Roux 4. Cavendish e Urouge saem como Counter principalmente com 2 de Vida ou menos.
- **Proteger Personagem**: só 20 de 99 ataques a Personagens levaram Counter. Quem foi protegido: o Zoro de 7
  (3 de 3) e a Bonney de 5 (8 de 18). Luffy de 1 (0 de 14), Lucky.Roux (1 de 12), Cavendish (1 de 11) e Urouge
  (1 de 11) foram deixados morrer.
- **Blockers usados**: Lucky.Roux 10, Vivi 8 (só na lista do 9º), Kid 3, Bartolomeo com 2 DON!! 2.
- **Newgate de 10** (o Líder fica com 8000 de base até o fim do próximo turno do oponente; custa 6 se o oponente
  tem um Personagem de 10000): no replay do campeão entrou no turno de 10 DON!! e o Líder atravessou o turno
  seguinte com dois dos três ataques do oponente sem alcançar o poder dele.

## Trigger

A lista só tem Trigger no evento I Have a Plan (comprar 1). O arquivo não registra qual carta saiu
da Vida, então não dá para medir o uso: aceitaram em 8 das 77 vezes em que a pergunta apareceu.

## Descarte

- **Lucky.Roux** (descartar um Personagem de 6000 ou mais para comprar 2): no replay do campeão, o descarte foi
  um Law de 9, no turno de 5 DON!!. Descartar a cópia a mais do Law, do Zoro ou do Newgate cedo; nunca a
  Bonney de 5.
- **Law de 9** (descartar 2 no ataque do oponente para trocar a base do Líder com a de um Personagem): **só em
  situação crítica, quando o ataque decide a derrota.** As 2 cartas descartadas são, de preferência, cartas sem
  Counter ou que não fazem diferença para vencer no turno seguinte.

## Matchups

Global, "LW Standard 1Billion" (vitórias do Law; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Luffy ST10-002 | 78% (205) | favorável |
| Sabo OP13-004 | 76% (71) | favorável |
| Luffy OP18-022 | 74% (65) | favorável |
| Luffy & Ace ST30-001 | 64% (74) | favorável |
| Ms. All Sunday OP18-041 | 59% (56) | favorável |
| Luffy OP13-001 | 58% (191) | favorável |
| Buggy OP09-042 | 57% (263) | favorável |
| Franky OP18-021 | 55% (150) | levemente favorável |
| Saint Gunko OP18-060 | 51% (331) | equilibrado |
| Espelho | 50% (96) | quem começa vence 76% |
| Nico Robin EB05-010 | 46% (89) | levemente desfavorável |
| Spandam OP18-079 | 43% (110) | desfavorável |
| Rocks.D.Xebec OP17-039 | 38% (383) | desfavorável |
| Enel OP15-058 | 35% (150) | desfavorável |

No torneio: 2-2 no espelho, 2-1 contra Buggy, 1-2 contra Spandam, 1-0 contra Gunko, Newgate, Robin, Ms. All Sunday e Teach.

Como jogar cada um (conferido na revisão):

- **Xebec (desfavorável)**: ele defende de graça com os Eventos de +2000 e com o Newgate de 6 (+3000 no Líder),
  e a Gloriosa manda um Personagem de custo 5 ou menos para o fundo do deck, o que pega a Bonney. Começar é
  quase obrigatório. Ataques de 7000 ou mais, para que um Evento só não baste; não gastar Counter cedo.
- **Spandam (desfavorável)**: os jogadores de Law quase não bateram em Personagem (3 de 43 ataques no
  confronto) e correram na Vida; na vitória do campeão, o Newgate de 10 segurou o último turno do oponente.
- **Espelho**: é o confronto em que mais se bate em Personagem (27%), e o alvo é a Bonney de 5 do outro lado.
  Proteger a própria Bonney com Counter vale (8 de 18).
- **Buggy**: 9% de ataques em Personagem; corrida de Vida.
- **Gunko**: equilibrado; a Bonney ativa em cima dos corpos grandes dele para o Líder aguentar o turno seguinte.
- **Enel**: desfavorável no global; sem jogos suficientes no torneio para dizer como jogar.

## Revisão

Respostas do dono do projeto em 03/12/2026 aos pontos deixados em aberto no rascunho:

1. **Mulligan**: o critério é este mesmo, ir atrás da Bonney de 5, a chave do deck. No bot, a mão com um buscador
   (Luffy de 1 ou I Have a Plan) também pode ficar.
2. **Descarte**: a regra do Lucky.Roux está certa. A troca defensiva do Law de 9 (descartar 2) só em situação
   crítica de derrota, descartando cartas sem Counter ou que não ajudam a vencer no turno seguinte.
3. **Matchups**: as notas de como jogar cada confronto estão corretas.
4. **Lista**: usar a média das listas, com prioridade para as de melhor colocação e resultado.
5. **Roger**: finalizador, usado principalmente contra decks com muitos bloqueadores.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan e qual carta saiu da Vida (Trigger).
