# Spandam Preto/Amarelo (OP18): guia do deck

> **Revisado pelo dono do projeto em 04/12/2026** (rascunho de 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-04`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #01 (#4); top 8 do
> Torneiozinho de teste (#3); top 8 do TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA (#1); top 8 do TORNEIO GUMGUM
> FIGHT: CAÇADA À RECOMPENSA (#5); top 8 do TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA (#8); top 8 do Semanal
> Stop 27/11/2026 (#6). Amostra: 51 jogos (29 vitórias) de 12 jogadores, em 47 partidas gravadas nos torneios
> do pacote, com 5372 decisões; 1 replay do pacote não pôde ser refeito. Torneios do pacote: Semanal
> NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de teste (30/11/2026, 11 jogadores), TORNEIO GUMGUM
> FIGHT: CAÇADA À RECOMPENSA (29/11/2026, 12 jogadores), Semanal Stop 27/11/2026 (27/11/2026, 9 jogadores). Os
> matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. A amostra é pequena: leia os números como "o que
> estes jogadores fizeram", não como estatística. Os oito pontos do rascunho (quem começa, o Líder, o descarte,
> o [Trigger], o Buster Call, a lista, o mulligan e os confrontos ruins) foram conferidos na revisão (seção
> "Revisão", no fim). Onde ainda está marcado **(leitura)**, é interpretação do rascunho que a revisão não
> comentou. A lista (`op18-spandam.json`) e o perfil do bot (`op18-spandam.profile.json`) saíram deste guia.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 12 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 34:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #4 5-1).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Spandam | OP18-105 | 1 | +2000 | 4 | 4 |
| 2 | Funkfreed | OP18-108 | 1 | +1000 | 0,97 | não usa |
| 4 | Blueno | OP18-110 | 1 | +1000 | 2,94 | 4 |
| 4 | Charlotte Pudding | OP17-109 | 3 | +1000 | 4 | 4 |
| 4 | Borsalino | EB04-058 | 5 | +1000 | 2,56 | 4 |
| 4 | Fukurou | OP18-109 | 5 | +2000 | 3,41 | 4 |
| 4 | Kalifa | OP18-100 | 6 | +1000 | 4 | 4 |
| 4 | Jabra | OP18-103 | 6 | não tem | 3,76 | 4 |
| 1 | Onigumo | OP18-098 | 7 | +2000 | 0,62 | 1 |
| 4 | Kaku | OP18-099 | 7 | não tem | 3,62 | 4 |
| 1 | Strawberry | OP18-104 | 7 | +2000 | 0,62 | 1 |
| 1 | Doberman | OP18-106 | 7 | +2000 | 0,56 | 1 |
| 1 | Momonga | OP18-111 | 7 | +2000 | 0,62 | 1 |
| 1 | Yamakaji | OP18-112 | 7 | +2000 | 0,62 | 1 |
| 3 | Marshall.D.Teach | OP16-119 | 8 | não tem | 2,41 | 3 |
| 4 | Rob Lucci | OP18-113 | 8 | não tem | 4 | 4 |
| 2 | Iron Body Empty Tree | OP18-116 | 0 (Evento) | [Counter] +3000 | 2,44 | 2 |
| 2 | Buster Call | OP18-117 | 10 (Evento) | não tem | 1,15 | 2 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Pudding (4), Kalifa (4), Spandam de 1 (4), Rob Lucci de 8
  (4), Jabra (3,76), Kaku (3,62).
- **Ficaram de fora** (média pesada de cópias): Ahiru EB05-051 (1,03), Charlotte Daifuku OP17-107 (0,94),
  Sweet 3 Generals OP17-114 (0,94), Charlotte Linlin OP17-112 (0,76), Charlotte Oven OP17-102 (0,59),
  Roronoa Zoro OP17-095 (0,56), Kumadori OP18-101 (0,56), Stussy OP07-085 (0,44), Ten Finger Pistol OP18-115
  (0,44), Rob Lucci EB04-048 (0,29), Zehahahahaha! OP16-116 (0,29), Spandine EB01-043 (0,24), Alpha EB04-042
  (0,24), Lilith OP13-113 (0,24), Marshall.D.Teach P-100 (0,09), Black Vortex OP16-115 (0,06).
- **Dois pacotes disputam as vagas de fora do núcleo**: o de Borsalino de 5 com Marshall.D.Teach de 8 (que
  entrou na média) e o de Charlotte Daifuku, Charlotte Oven, Sweet 3 Generals e Charlotte Linlin de 10 (que
  ficou de fora, com médias de 0,59 a 0,94). Na amostra, 4 das 12 listas usam Sweet 3 Generals.
- **Buster Call e os cinco Vice-Almirantes** (Onigumo, Strawberry, Doberman, Momonga, Yamakaji, 1 cópia de
  cada): o Buster Call descarta toda a sua Vida, descarta todos os Personagens e joga do deck ou do lixo até
  5 Vice-Almirantes de nomes diferentes. Metade das listas da amostra usa o pacote (média 1,15 de Buster Call).
- **Funkfreed** entrou com 2 cópias com média 0,97; Ahiru EB05-051 ficou de fora com média 1,03. A conta de
  quem entra é do pacote (peso por vitórias).
- **A revisão confirmou a média**: a lista acima é a do deck do meta. O que pode mudar é tech: a Stussy de custo 9
  preta e o Rob Lucci de custo 4 que aumenta o poder (revisão; a resposta não dá o número das cartas).
- No dossiê, duas das 12 listas atribuídas a este Líder são de outros arquétipos (cartas de Rocks Pirates e de
  Supernovas). Elas não pesaram na média, mas o registro delas parece errado.

## Plano de jogo

Deck de **controle pela Vida**: o Líder (5000 de poder, 4 de Vida) troca o próprio ataque por Vida, e quase
toda carta do deck tem [Trigger] ou mexe na Vida. Os jogos são longos: 189 dos 366 turnos gravados foram com 10 DON!!.

- **A habilidade do Líder** (virar 2 DON!! e o Líder, descartar 1 carta de tipo "CP": põe a carta do topo do
  deck no topo da Vida) foi ativada 177 vezes; o Líder atacou 182 vezes. **O Líder geralmente só ataca quando
  é para fechar o jogo** (revisão); no resto do tempo, vira para ganhar Vida. A defesa chegou a ser registrada com 8
  de Vida.
- **Tomar dano faz parte do plano**: com 5 de Vida tomaram 64 de 82 ataques; com 4, 115 de 145; com 3, 128 de
  176. A pergunta da carta da Vida apareceu 444 vezes, e aceitaram o [Trigger] em 279 (63%).
- **Charlotte Pudding de 3** (descarta 1 carta com [Trigger]: compra 3) é a jogada dos primeiros turnos: 12 dos
  24 turnos de 3 DON!! e 16 dos 27 de 4.
- **Kalifa e Kaku** põem uma carta "CP" da mão na Vida, virada para cima; **Jabra**, ao sofrer K.O., põe 1 carta
  do topo na sua Vida e descarta 1 da Vida do oponente; **Rob Lucci de 8** descarta 1 da Vida do oponente ao
  entrar e ao sofrer K.O.
- **O fim de jogo** é o Teach de 8 (10000; olha 3 e põe 1 na Vida), o Lucci, e o **Buster Call** (11 vezes na
  amostra). O Buster Call é **só para quando não há mais volta contra o que o oponente tem em campo** (revisão).

## Quem começa

**Ir em segundo** (revisão). Não só porque as melhores jogadas do deck são de custo par, o que deixa fazer a
jogada e a habilidade do Líder no mesmo turno, mas porque em segundo o deck já sai fazendo uma Vida no primeiro
turno. A revisão não citou exceção por confronto.

Na amostra, em segundo o deck fez 17-10; começando, 12-12. Quem ganhou a escolha foi em segundo em 16 de 25
vezes.

## Mulligan

Trocaram a mão em 27 dos 51 jogos; quem trocou venceu 17 de 27, quem manteve venceu 12 de 24.

- As mãos mantidas tinham, em média, 0,8 carta de custo 3 e 2,4 de custo 5 ou mais; as trocadas, 0,3 e 3,3.
  **Trocaram mão pesada sem carta de custo 3.**
- **A Charlotte Pudding segura a mão** (revisão: "de um modo geral, tem Pudding, pode ficar").
- **Sem a Pudding, depende do que é bom naquele confronto**, e a revisão diz que ainda não sabe o suficiente
  para opinar. O guia fica sem regra para esse caso.

## Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 24 | Pudding (12), Blueno (2) | 0,8 | 10 de 24 |
| 4 | 27 | Pudding (16), Blueno (7), Funkfreed (4) | 0,7 | 7 de 27 |
| 5 | 24 | Funkfreed (5), Blueno (4), Pudding (3), Kumadori (2) | 1,2 | 11 de 24 |
| 6 | 27 | Kalifa (9), Jabra (8), Pudding (6), Ten Finger Pistol (1) | 0,8 | 2 de 27 |
| 7 | 24 | Kalifa (12), Kaku (6), Funkfreed (2), Charlotte Oven (1) | 1,2 | 2 de 24 |
| 8 | 27 | Rob Lucci de 8 (7), Kalifa (4), Pudding (4), Teach de 8 (3) | 1,4 | 0 de 27 |
| 9 | 24 | Teach de 8 (6), Rob Lucci de 8 (5), Borsalino (4), Kaku (3) | 1,5 | 0 de 24 |
| 10 | 189 | Teach de 8 (32), Borsalino (29), Rob Lucci de 8 (20), Kalifa (16) | 2,2 | 29 de 189 |

- No turno de 5 DON!! não baixaram nada em 11 de 24 turnos, e o DON!! anexado médio sobe para 2,5: é o turno
  em que o DON!! vai para o Líder ou para a habilidade dele **(leitura)**.
- Sobra de DON!!: abaixo de 1 por turno em todas as faixas.
- DON!! anexado: 239 no Líder, 72 na Pudding, 36 no Blueno, 32 na Kalifa, 24 no Teach de 8.
- **Blueno** (olha 4, pega uma carta "CP") pegou Kalifa (19), Kaku (14), Jabra (13), Spandam de 1 (12).
- **Funkfreed** (descarta 1 "CP": compra 2; virado, dá +1000 a um Spandam): ativado 27 vezes, 26 no Líder.

## Habilidade do Líder

"[Activate: Main] Vire 2 DON!! e este Líder e descarte 1 carta de tipo "CP" da mão: ponha a carta do topo do
deck no topo da Vida."

- **Custa o ataque do Líder**: ele vira para ativar. Na amostra o Líder atacou 182 vezes e ativou 177.
- **Por turno do registro**: de 21% a 42% dos turnos até o T10; de 50% a 71% do T11 ao T17 (16 de 23 no T11,
  14 de 25 no T12). Ou seja: no começo o Líder mais ataca do que ativa; no fim, mais ativa do que ataca.
- **O que descartaram** (173 escolhas depois de ativar): Kaku (37), Jabra (31), Rob Lucci de 8 (27), Kalifa
  (13), Buster Call (11), Iron Body Empty Tree (11), Spandam de 1 (10), Blueno (9).
- **Quando ativar em vez de atacar** (revisão): o contrário do que o rascunho leu nos números. O Líder
  geralmente só ataca quando está mais para fechar o jogo; no resto, ativa.
- **O que descartar depende do confronto** (revisão): contra o Luffy verde, a Kalifa é a peça mais importante (o
  [Trigger] dela pode virar o Líder) e não sai; contra os amarelos, o Rob Lucci de 8 não sai (o [On Play] manda
  uma carta da Vida do oponente para o lixo). A revisão não deu uma ordem geral.

## Ataque: Vida ou Personagens

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 8 | 1 | 0 |
| 7 | 4 | 4 |
| 6 | 5 | 2 |
| 5 | 48 | 17 |
| 4 | 110 | 49 |
| 3 | 112 | 44 |
| 2 | 79 | 11 |
| 1 | 52 | 8 |
| 0 | 56 | 1 |

- No total: 467 ataques no Líder e 136 em Personagens (23% em Personagens).
- Bate em Personagem no meio do jogo: 93 dos 315 ataques com o oponente em 4 ou 3 de Vida (30%); cai para 9 de
  117 com o oponente em 1 ou 0.
- Alvos: Crocodile & Mihawk (10), Cavendish (8), Bonney de 5 (8), Stussy de 3 (7), Captain John (5), Koby (5).
- Atacantes: Líder 182, Teach de 8 63, Pudding 56, Kalifa 52, Rob Lucci de 8 50, Jabra 33, Kaku 27, Blueno 22.
- **Sweet 3 Generals** (nas listas que usam): −3000 em até 2 Personagens; alvos Kaido de 10, Shamrock,
  Killingham, Crocodile & Mihawk.

## Counter e bloqueio

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 8 | 1 | 0 | 0 | 1 |
| 7 | 5 | 0 | 0 | 5 |
| 6 | 14 | 2 | 0 | 12 |
| 5 | 82 | 18 | 0 | 64 |
| 4 | 145 | 29 | 1 | 115 |
| 3 | 176 | 43 | 5 | 128 |
| 2 | 160 | 55 | 11 | 94 |
| 1 | 75 | 24 | 5 | 46 |
| 0 | 47 | 29 | 7 | 11 |

- **Quase não defende com a Vida alta**: Counter em 18 de 82 ataques com 5 de Vida, 29 de 145 com 4, 43 de 176
  com 3. Com 2 passa a 55 de 160 e aparecem os bloqueios (11). Com 0, Counter em 29 de 47 e 7 bloqueios.
- **Com 1 de Vida ainda tomaram 46 de 75 ataques**: o deck repõe Vida (Líder, Borsalino com 2 de Vida ou menos,
  Jabra, Teach) e conta com o [Trigger] **(leitura)**.
- **Por margem pedida**: 1000 em 41% (68 de 164), 2000 em 43% (50 de 117), 3000 em 20% (43 de 212), 4000 em
  19% (10 de 54), 5000 em 28% (14 de 50), 6000 em 2 de 53.
- **Com qual carta**: Spandam de 1 45 (13 delas com 0 de Vida), Fukurou 34 (11 com 0), Pudding 33, Iron Body
  Empty Tree 29 (+3000 descartando 1), Yamakaji 16, Charlotte Daifuku 15, Kalifa 13.
- **Blockers**: Borsalino 31, Yamakaji 3.
- **Proteger Personagem**: 44 de 179 ataques a Personagens levaram Counter. O mais protegido foi o Teach de 8
  (11 de 20); Borsalino (5 de 36), Pudding (4 de 27) e Funkfreed (0 de 8) foram deixados morrer.

## Trigger

Cartas da lista média com [Trigger]: Teach de 8 (3), Pudding (4), Kaku (4), Kalifa (4), Jabra (4), Spandam
de 1 (4), Fukurou (4), Blueno (4), Rob Lucci de 8 (4), Iron Body Empty Tree (2). Na amostra, a pergunta da
carta da Vida apareceu 444 vezes e a resposta foi "sim" em 279. O arquivo não registra qual carta saiu da
Vida. É a seção mais importante deste deck e a que o arquivo menos mostra: recusaram o [Trigger] em 165 das
444 vezes, e não dá para saber quais.

**Quais recusar** (revisão): fora o [Trigger] das cartas de Counter +2000 e dos buscadores, geralmente se aceita
todo o resto. Outro caso, raro: no turno de 10 DON!! sem um Rob Lucci na mão, o [Trigger] de um Lucci sem alvo
bom se recusa, para ficar com ele e ter o que jogar.

## Descarte

- **Líder** (1 carta "CP"): ver a seção do Líder.
- **Charlotte Pudding** (1 carta com [Trigger] para comprar 3), **Funkfreed** (1 "CP" para comprar 2) e **Iron
  Body Empty Tree** (1 carta para +3000): o arquivo não separa esses descartes.
- **Buster Call** descarta a Vida inteira. Saiu 11 vezes, sempre com 10 DON!!; os Vice-Almirantes escolhidos
  foram os cinco, quase sempre todos (de 8 a 10 escolhas de cada um). Não medi com quanta Vida foi jogado. A
  revisão: só quando não há mais volta contra o campo do oponente.

## Matchups

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Luffy & Ace ST30-001 | 82% (72) | favorável |
| Luffy OP13-001 | 76% (178) | favorável |
| Luffy OP18-022 | 75% (63) | favorável |
| Franky OP18-021 | 69% (119) | favorável |
| Ms. All Sunday OP18-041 | 66% (58) | favorável |
| Luffy ST10-002 | 58% (211) | favorável |
| Law OP14-001 | 57% (110) | favorável |
| Enel OP15-058 | 55% (179) | levemente favorável |
| Espelho | 50% (120) | espelho |
| Nico Robin EB05-010 | 46% (102) | levemente desfavorável |
| Saint Gunko OP18-060 | 44% (332) | levemente desfavorável |
| Rocks.D.Xebec OP17-039 | 39% (385) | desfavorável |
| Buggy OP09-042 | 21% (237) | desfavorável |
| Sabo OP13-004 | 16% (69) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 4-4 contra o espelho, 3-3 contra Law, 1-5 contra Buggy, 2-4
contra Saint Gunko, 3-0 contra Rocks.D.Xebec, 2-1 contra Marshall.D.Teach, 1-1 contra Nico Robin, 1-1 contra
Luffy ST10-002, 2-0 contra Franky, 1-1 contra Lim, 2-0 contra Nami, 1-1 contra Ms. All Sunday, 1-0 contra
Kaido, 1-0 contra Enel, 1-0 contra Edward.Newgate, 1-0 contra Karoo, 1-0 contra Luffy EB02-010, 1-0 contra
Luffy OP18-022, 0-1 contra Perona.

Como jogar:

- **Sabo OP13-004 (16%, 69 jogos)**: o pior confronto. Ficar de olho nos [Trigger] que viram, para virar a carta
  que protege de remoção e poder bater nela (revisão).
- **Buggy (21%, 237 jogos) e Xebec (39%, 385 jogos)**: aceitar o [Trigger] sem medo de ele negar: diferente do
  Zoro do Sabo, a proteção destes custa carta da mão para usar (revisão). Contra o Buggy a amostra confirma o
  global: 1-5. Contra o Xebec, 3-0 na amostra.
- **Luffy OP18-022 (75%)**: a Kalifa não sai no descarte (revisão, na resposta sobre o descarte).

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Gunko (44%)**: levemente desfavorável; 2-4 na amostra.
- **Law (57%)**: favorável no global; 3-3 na amostra. O guia do Law registra que os jogadores de Law correm na
  Vida contra este deck.
- **Luffy & Ace (82%), Luffy OP13-001 (76%), Franky (69%), Ms. All Sunday (66%)**: favoráveis.
- **Espelho**: 4-4 na amostra, o confronto mais jogado dela.

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Quem começa**: em segundo, porque as melhores jogadas são de custo par (cabem com a habilidade do Líder) e
   porque já se faz uma Vida no primeiro turno.
2. **Líder: atacar ou ativar**: o Líder geralmente só ataca quando está mais para fechar o jogo; no resto, ativa
   para ganhar Vida. É o contrário da leitura do rascunho, que via o Líder atacar mais até o T10.
3. **Descarte**: depende do confronto. Contra o Luffy verde a Kalifa é a peça mais importante (o [Trigger] dela
   pode virar o Líder); contra amarelo, o Rob Lucci de 8 (o [On Play] que manda Vida do oponente para o lixo).
   A resposta não dá uma ordem geral nem diz qual carta "CP" nunca se descarta.
4. **[Trigger]**: recusar o das cartas de Counter +2000 e dos buscadores; aceitar o resto. Raro: no turno de 10
   DON!! sem Rob Lucci na mão, recusar o [Trigger] de um Lucci sem alvo bom.
5. **Buster Call**: só quando não há mais volta contra o que o oponente tem em campo.
6. **Lista**: a média está certa. O que pode mudar é tech: a Stussy de custo 9 preta e o Rob Lucci de custo 4
   que aumenta poder.
7. **Mulligan**: com a Pudding, a mão fica; sem ela, depende do confronto, e a revisão ainda não sabe dizer.
8. **Matchups**: contra o Sabo, virar com o [Trigger] a carta que protege de remoção; contra Buggy e Xebec,
   aceitar o [Trigger] sem medo de ele negar. As outras notas não foram comentadas e seguem como leitura do
   rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida (e qual
[Trigger] foi recusado), e com quanta Vida o Buster Call foi jogado.
