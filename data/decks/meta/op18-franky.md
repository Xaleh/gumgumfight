# Franky Verde/Roxo (OP18): guia do deck

> **Revisado pelo dono do projeto em 04/12/2026** (rascunho de 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-04`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA
> (#4). Amostra: 20 jogos (10 vitórias) de 5 jogadores, em 20 partidas gravadas nos torneios do pacote, com
> 1901 decisões; 1 replay do pacote não pôde ser refeito. Torneios do pacote: Semanal NovaEraTCG #01
> (30/11/2026, 73 jogadores), Torneiozinho de teste (30/11/2026, 11 jogadores), TORNEIO GUMGUM FIGHT: CAÇADA À
> RECOMPENSA (29/11/2026, 12 jogadores), Semanal Stop 27/11/2026 (27/11/2026, 9 jogadores). Os matchups vêm do
> TCG Matchmaking, fila `LWS1BillionBounty`. A amostra é pequena: leia os números como "o que estes jogadores
> fizeram", não como estatística. Os Estágios (quando jogar e em que ordem), a lista, quem começa, o mulligan e os
> confrontos com o Spandam e a Nico Robin foram conferidos na revisão (seção "Revisão", no fim). Onde ainda está
> marcado **(leitura)**, é interpretação do rascunho que a revisão não comentou. A lista (`op18-franky.json`) e o
> perfil do bot (`op18-franky.profile.json`) saíram deste guia.

## Lista de referência (média das listas, pesada pelos resultados; confirmada na revisão)

Média das 4 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 12:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #13 4-2).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Nami | EB02-017 | 1 | +1000 | 4 | 4 |
| 4 | Iceburg | OP18-061 | 2 | +1000 | 4 | 4 |
| 4 | Monkey.D.Luffy | PRB02-005 | 4 | +1000 | 2,33 | 4 |
| 4 | Sanji & Pudding | EB02-035 | 5 | não tem | 3 | 4 |
| 4 | Zoro & Sogeking | OP18-027 | 5 | não tem | 4 | 4 |
| 2 | Monkey.D.Luffy | EB02-061 | 6 | não tem | 1,33 | 2 |
| 4 | Franky | OP18-034 | 6 | não tem | 4 | 4 |
| 4 | Mamaragan | OP15-078 | 0 (Evento) | [Counter] +1000 | 2,33 | 4 |
| 4 | Gum-Gum Giant | OP09-078 | 1 (Evento) | [Counter] +4000 | 3,75 | 4 |
| 4 | Shoot Down That Flag. | OP18-038 | 1 (Evento) | não tem | 3 | 4 |
| 4 | Thousand Sunny | OP18-075 | 5 (Estágio) | +3000 (pelo Líder) | 4 | 4 |
| 4 | Shark Submerge 3 | OP18-076 | 5 (Estágio) | +3000 (pelo Líder) | 4 | 4 |
| 4 | Mini-Merry | OP18-078 | 5 (Estágio) | +3000 (pelo Líder) | 3,83 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 1 (4), Zoro & Sogeking (4), Franky de 6 (4),
  Iceburg (4), Thousand Sunny (4), Shark Submerge 3 (4), Mini-Merry (3,83), Gum-Gum Giant (3,75).
- **Ficaram de fora** (média pesada de cópias): White Hobby Horse 1 OP18-077 (1,5), Nico Robin OP18-031 (1),
  The Franky Family OP18-072 (1), Tony Tony.Chopper OP18-029 (0,75), Charlotte Pudding OP08-067 (0,67),
  Shanks OP17-022 (0,5), Tom OP18-070 (0,5), Monkey.D.Luffy OP18-118 (0,5).
- A média ficou igual à lista de melhor colocação (13º do Semanal, 4-2): as 50 cartas acima são exatamente as dela.
  **A revisão confirmou** ("Sim, boa lista").
- **Onde as listas divergem**: outra lista da amostra troca o Luffy de 4 e o Mamaragan por Charlotte Pudding
  OP08-067, 3 Luffy de 9 (OP18-118) e 3 White Hobby Horse 1, com 3 Mini-Merry. Por isso Luffy de 4 e Mamaragan
  entraram com 4 cópias tendo média 2,33, e o White Hobby Horse 1 ficou de fora com média 1,5.
- No dossiê, uma das 5 listas atribuídas a este Líder é de outro arquétipo (cartas de Blackbeard Pirates). Ela
  não pesou na média, mas o registro dela parece errado.

## Plano de jogo

Deck de **Estágios**: o Líder (5000 de poder, 4 de Vida) joga da mão um Estágio de custo 5 ou menos pagando
DON!! −1, e todo Estágio na mão vale Counter +3000. São 12 Estágios de custo 5 na lista, e cada um, ao entrar,
compra 1 e devolve 1 DON!! virado.

- **Os três Estágios**: **Thousand Sunny** (DON!! −2 e vira: desvira um Personagem Straw Hat de 7000 ou menos),
  **Mini-Merry** (vira: entrega 1 DON!! virado a até 4 dos seus, Líder ou Personagens) e **Shark Submerge 3**
  (no ataque do oponente, vira: +1000 no Líder de 5000 ou menos e em até 2 Personagens).
- **Iceburg de 2** (olha 5, pega até 2 Estágios ou cartas Water Seven) é a jogada dos primeiros turnos: 6 dos
  13 turnos de 4 DON!!.
- **Franky de 6** (joga da mão um Straw Hat ou Franky Family de custo 5 ou menos e, com um Estágio de custo 5
  ou mais, vira um Personagem de custo 6 ou menos do oponente): saiu em 10 dos 18 turnos de 6 DON!! e em 10 dos
  19 de 8. O que ele trouxe: Zoro & Sogeking (17), Iceburg (9), Sanji & Pudding (8).
- **Os Estágios em campo** (revisão): só cabe um Estágio em campo, então não vale ter dois. O **Shark Submerge 3**
  é sempre para a defesa, o **Thousand Sunny** é para fechar o jogo, e a **Mini-Merry** entra por último. O Líder
  joga um Estágio quando não há nenhum, com prioridade para o Shark Submerge 3; o Thousand Sunny, quando o
  oponente não tem defesa.
- **Campo largo e ataques repetidos**: 3,0 ataques por turno com 7 DON!!, 3,7 com 9, 4,1 com 10. O Thousand
  Sunny desvirou Luffy de 6 (11), Sanji & Pudding (9) e Franky de 6 (9).

## Quem começa

**Em segundo** (revisão: "recomendo em segundo, apesar do deck não ter tanta preferência").

Na amostra, começando 3-4; em segundo, 7-6. Quem ganhou a escolha foi em segundo em 7 de 9 vezes.

## Mulligan

Trocaram a mão em 6 dos 20 jogos; quem manteve venceu 7 de 14, quem trocou venceu 3 de 6.

- Por faixa de custo, as mãos mantidas tinham 1,2 carta de custo 2 ou menos; as trocadas, 0,7. A diferença é
  pequena.
- **O Franky de 6 e o Iceburg seguram a mão; troca-se a mão que só tem Estágios** (revisão: "trocar mãos apenas
  com estágios, franky verde e iceburg seguram"). O "Franky verde" é o Franky de 6 (OP18-034), o único Franky
  verde da lista **(leitura)**.

## Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 7 | Iceburg (2), Charlotte Pudding (2), Nami de 1 (1), Shoot Down That Flag (1) | 1,0 | 3 de 7 |
| 4 | 13 | Iceburg (6), Shoot Down That Flag (3), Nami de 1 (2), Nico Robin (2) | 1,2 | 3 de 13 |
| 5 | 6 | Sanji & Pudding (4), Zoro & Sogeking (2) | 1,5 | 0 de 6 |
| 6 | 18 | Franky de 6 (10), Zoro & Sogeking (2), Shoot Down That Flag (2), Luffy de 6 (2) | 2,1 | 1 de 18 |
| 7 | 7 | Franky de 6 (4), Iceburg (3), Nami de 1 (1), Luffy de 6 (1) | 3,0 | 0 de 7 |
| 8 | 19 | Franky de 6 (10), Iceburg (6), Nami de 1 (4), Shoot Down That Flag (3) | 3,1 | 1 de 19 |
| 9 | 11 | Zoro & Sogeking (3), Iceburg (2), Shoot Down That Flag (2), Franky de 6 (2) | 3,7 | 2 de 11 |
| 10 | 15 | Franky de 6 (4), Sanji & Pudding (3), Luffy de 6 (2), Zoro & Sogeking (2) | 4,1 | 2 de 15 |

- A tabela conta só as cartas pagas pelo custo; os Estágios que entram pela habilidade do Líder não aparecem.
- Sobra de DON!!: abaixo de 1 por turno até 9 DON!!; 1,5 com 10.
- DON!! anexado: 70 no Líder, 17 em Zoro & Sogeking, 15 na Nami de 1, 14 no Franky de 6. A **Mini-Merry**
  (22 ativações) entregou DON!! ao Franky de 6 (23), ao Líder (21) e a Zoro & Sogeking (15).
- O que os buscadores pegaram: o **Iceburg** pegou Franky de 6 (16), Thousand Sunny (16), Shark Submerge 3 (14)
  e Zoro & Sogeking (12); **Shoot Down That Flag** pegou Franky de 6 (13), Gum-Gum Giant (11) e Zoro & Sogeking (10).

## Habilidade do Líder

"Todo Estágio na sua mão tem Counter +3000. [Activate: Main] [Once Per Turn] DON!! −1: jogue da mão um Estágio
de custo 5 ou menos."

- Ativada em 48 de 96 turnos do registro: metade. Não há turno em que seja automática (4 de 7 no T3, 6 de 13 no
  T4, 9 de 13 no T10).
- **Qual Estágio** (56 escolhas): Thousand Sunny 21, Shark Submerge 3 17, Mini-Merry 13, White Hobby Horse 1 4.
- **O mesmo Estágio serve de Counter**: os Estágios foram usados como Counter +3000 em 52 ataques ao Líder
  (Mini-Merry 19, Shark Submerge 3 14, Thousand Sunny 14, White Hobby Horse 1 5). Jogar o Estágio ou guardar
  como Counter é a decisão do deck.
- **A regra** (revisão): jogar um Estágio quando não há nenhum em campo, com prioridade para o Shark Submerge 3;
  jogar o Thousand Sunny quando o oponente não tem defesa. Os outros Estágios ficam na mão como Counter +3000.
  A resposta não diz quantos Estágios guardar; "quando não tiver nenhum" foi lido como "nenhum em campo", já que
  a resposta seguinte diz que não cabem dois **(leitura)**.

## Ataque: Vida ou Personagens

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 13 | 1 |
| 4 | 47 | 16 |
| 3 | 58 | 7 |
| 2 | 50 | 13 |
| 1 | 33 | 1 |
| 0 | 13 | 0 |

- No total: 214 ataques no Líder e 38 em Personagens (15% em Personagens).
- Bate em Personagem com o oponente em 4 de Vida (16 de 63 ataques) e em 2 (13 de 63).
- Alvos: Gunko de 1 (5), Nico Robin EB05-016 (5), Zoro-Juurou ST18-004 (4), Yamato OP17-074 (3), Stussy de 3 (3).
- Atacantes: Líder 89, Franky de 6 46, Zoro & Sogeking 29, Sanji & Pudding 26, Luffy de 6 26.
- **Luffy de 6** ([Rush] se o oponente tem 5 ou mais DON!!; ao atacar, devolve 2 DON!! ativos para desvirar e
  põe 1 carta da sua Vida na mão): ataca duas vezes e custa Vida.

## Counter e bloqueio

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 31 | 13 | 0 | 18 |
| 3 | 40 | 20 | 1 | 19 |
| 2 | 30 | 17 | 0 | 13 |
| 1 | 43 | 29 | 0 | 14 |
| 0 | 33 | 27 | 0 | 6 |

- **Defende desde a primeira Vida e cada vez mais**: Counter em 13 de 31 ataques com 4 de Vida, 20 de 40 com 3,
  17 de 30 com 2, 29 de 43 com 1 e 27 de 33 com 0.
- **Por margem pedida**: 1000 em 75% (47 de 63), 2000 em 59% (20 de 34), 3000 em 59% (13 de 22), 4000 em 38%
  (10 de 26), 5000 em 8 de 13.
- **Com qual carta**: os quatro Estágios 52 (ver a seção do Líder), Gum-Gum Giant 16 (só com 2 de Vida ou
  menos), Mamaragan 15, Nami de 1 8, Luffy de 4 7, Iceburg 7.
- **Não bloqueia**: 1 bloqueio em 177 ataques ao Líder. A lista média não tem [Blocker].
- **Proteger Personagem**: o oponente atacou Personagens só 20 vezes; 6 levaram Counter (Zoro & Sogeking 3 de
  8, Sanji & Pudding 2 de 4).

## Trigger

Cartas da lista média com [Trigger]: Shoot Down That Flag (4). Na amostra, a pergunta da carta da Vida
apareceu 65 vezes e a resposta foi "sim" em 2. O arquivo não registra qual carta saiu da Vida.

## Descarte

O **Gum-Gum Giant** pode descartar 1 carta, e o **Luffy de 6** troca Vida por mão. O arquivo não registra o que
foi descartado. Com a habilidade do Líder, cada Estágio jogado é um Counter +3000 a menos na mão: é o "descarte"
que importa neste deck **(leitura)**.

## Matchups

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Buggy OP09-042 | 64% (285) | favorável |
| Luffy OP18-022 | 58% (72) | favorável |
| Espelho | 50% (140) | espelho |
| Nico Robin EB05-010 | 47% (100) | levemente desfavorável |
| Law OP14-001 | 45% (150) | levemente desfavorável |
| Saint Gunko OP18-060 | 43% (363) | desfavorável |
| Enel OP15-058 | 43% (185) | desfavorável |
| Luffy OP13-001 | 43% (232) | desfavorável |
| Rocks.D.Xebec OP17-039 | 42% (398) | desfavorável |
| Luffy ST10-002 | 39% (283) | desfavorável |
| Sabo OP13-004 | 38% (91) | desfavorável |
| Luffy & Ace ST30-001 | 36% (80) | desfavorável |
| Spandam OP18-079 | 31% (119) | desfavorável |
| Ms. All Sunday OP18-041 | 22% (64) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 2-2 contra Saint Gunko, 2-2 contra Rocks.D.Xebec, 0-2 contra
Spandam, 2-0 contra Nico Robin, 0-1 contra Lim, 1-0 contra Law, 0-1 contra Luffy ST10-002, 0-1 contra Buggy,
0-1 contra Sugar, 1-0 contra Jewelry Bonney, 1-0 contra Luffy EB02-010, 1-0 contra Luffy OP18-022.

Como jogar:

- **Spandam (31%)**: "com as listas atuais, o Spandam é só ruim" (revisão).
- **Nico Robin (47%)**: atacar em tudo antes de ela chegar aos 9 DON!! (revisão).

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **O global é ruim para este Líder**: só Buggy (64%, 285 jogos) e Luffy OP18-022 (58%) são favoráveis.
- **Ms. All Sunday (22%, 64 jogos) e Spandam (31%, 119 jogos)**: os dois piores confrontos; 0-2 contra o Spandam
  na amostra.
- **Xebec (42%, 398 jogos) e Gunko (43%, 363 jogos)**: os dois confrontos mais jogados, desfavoráveis no global;
  2-2 contra cada um na amostra.
- **Luffy ST10-002 (39%), Sabo (38%), Luffy & Ace (36%)**: desfavoráveis.
- **Buggy**: 64% no global, mas 0-1 na amostra.

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Estágio ou Counter**: jogar um Estágio quando não há nenhum, com prioridade para o Shark Submerge 3; jogar o
   Thousand Sunny quando o oponente não tem defesa. A resposta não diz quantos Estágios guardar na mão.
2. **Ordem dos Estágios**: não dá para ter dois em campo; o Shark Submerge 3 sempre para a defesa, o Thousand
   Sunny para finalizar, a Mini-Merry por último.
3. **Lista**: a média (igual à lista do 13º, 4-2) é a lista de referência ("Sim, boa lista").
4. **Quem começa**: em segundo, apesar de o deck não ter tanta preferência.
5. **Mulligan**: trocar só as mãos de Estágios; o Franky de 6 ("Franky verde") e o Iceburg seguram.
6. **Matchups**: com as listas de hoje, o Spandam é só ruim; contra a Nico Robin, atacar em tudo antes dos 9
   DON!! dela. As outras notas não foram comentadas e seguem como leitura do rascunho.
