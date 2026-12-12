# Spandam Preto/Amarelo (OP18): a lista e como jogar

**O Spandam controla o jogo pela Vida: o Líder (5000 de poder, 4 de Vida) troca o próprio ataque por Vida.** Quase toda
carta do deck tem [Trigger] ou mexe na Vida, e tomar dano faz parte do plano. Os jogos são longos: 189 dos 366 turnos
gravados foram com 10 DON!!. O fim de jogo é o Teach de 8, o Rob Lucci de 8, a Charlotte Linlin de 10 e, contra os
campos que os [Trigger] não alcançam, o Buster Call.

> **Revisado pelo dono do projeto em 12/12/2026** (rascunho de 12/12/2026; a primeira revisão é de 04/12/2026). Os
> números sem marca são da amostra do pacote `2026-12-04` (torneios da semana): 51 jogos (29 vitórias) de 12 jogadores,
> em 47 partidas gravadas nos torneios do pacote, com 5372 decisões; 1 replay do pacote não pôde ser refeito. Torneios
> do pacote: Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de teste (30/11/2026, 11 jogadores),
> TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA (29/11/2026, 12 jogadores), Semanal Stop 27/11/2026 (27/11/2026, 9
> jogadores). Os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. A amostra é pequena: leia os números como "o
> que estes jogadores fizeram", não como estatística. Esses jogadores usavam listas próximas da média das nossas listas,
> com Blueno, Borsalino, Fukurou e Funkfreed, que a lista de referência de agora não tem: os números dessas cartas ficam
> no texto como registro das variantes. Em 12/12/2026 o guia ganhou uma pesquisa externa: cerca de 40 fontes (vídeos de
> lista com jogos, artigos japoneses, tópicos de fórum, três sites de estatística e guias escritos do lado do oponente),
> com a tabela em "Fontes externas", no fim, e o material em `docs/pesquisa-externa/op18-spandam/`. Como ler as marcas:
> **(revisão)** é decisão do dono do projeto (a seção "Revisão", no fim, diz de qual das duas revisões); **(externo:
> SIGLA)** é ponto que veio de fora, com a sigla da fonte, e nenhum deles foi jogado por nós; **(pelo texto da carta)**
> é dedução conferida no texto da carta; **(em aberto)** é divergência entre as fontes e o guia que a revisão não
> comentou; **(leitura)** é interpretação do rascunho que a revisão não comentou. Todo número de fora leva a fonte e a
> amostra. A lista (`op18-spandam.json`) e o perfil do bot (`op18-spandam.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo: as melhores jogadas do deck são de custo par e cabem com a habilidade do Líder no mesmo turno, e em
  segundo o deck já faz uma Vida no primeiro turno.
- No mulligan, a mão com a Pudding fica. Sem ela, fica a mão com uma carta "CP" para o Líder e a Kalifa (em segundo) ou
  o Kaku (começando); troque só a mão de cartas de custo 7 ou mais.
- Use a habilidade do Líder todo turno; o Líder só ataca quando é para fechar o jogo.
- Tomar dano faz parte do plano: aceite o [Trigger] de quase tudo, inclusive o do Spandam de 1, que usa o melhor
  [Trigger] "CP" da sua mão.
- No descarte do Líder saem primeiro as cópias repetidas das cartas de custo alto e o Buster Call; a Kalifa fica. Contra
  os amarelos, o Rob Lucci de 8 não sai.
- Feche com o Teach de 8, o Rob Lucci de 8 e a Linlin. O Buster Call é plano contra Xebec e Gunko, com 1 ou 2 de Vida,
  sem carta de proteção no campo do oponente e com o Counter da volta na mão.

## Lista de referência (a campeã do Regional de Tóquio)

A lista de referência é a que venceu o Regional de Tóquio de 06/12/2026 com 12 vitórias e nenhuma derrota: a revisão a
escolheu como a melhor lista e a recomendada, e as nossas ficam como variantes (revisão). Três fontes a transcrevem
carta a carta e batem entre si (externo: NOZ, ANN, PORTAL); os motivos do campeão para cada carta estão na parte paga do
artigo dele e não foram lidos (externo: SAKA). A coluna "Média das nossas listas" é o peso da carta nas 12 listas deste
Líder dos torneios Standard encerrados no site nos últimos 60 dias (cada lista pesa pelas vitórias que fez).

| Qtd | Carta | Número | Custo | Counter | Média das nossas listas |
|---|---|---|---|---|---|
| 4 | Spandam | OP18-105 | 1 | +2000 | 4 |
| 4 | Charlotte Pudding | OP17-109 | 3 | +1000 | 4 |
| 4 | Ahiru | EB05-051 | 3 | +1000 | 1,03 |
| 4 | Kalifa | OP18-100 | 6 | +1000 | 4 |
| 4 | Jabra | OP18-103 | 6 | não tem | 3,76 |
| 4 | Sweet 3 Generals | OP17-114 | 6 | +1000 | 0,94 |
| 1 | Onigumo | OP18-098 | 7 | +2000 | 0,62 |
| 4 | Kaku | OP18-099 | 7 | não tem | 3,62 |
| 1 | Strawberry | OP18-104 | 7 | +2000 | 0,62 |
| 1 | Doberman | OP18-106 | 7 | +2000 | 0,56 |
| 1 | Momonga | OP18-111 | 7 | +2000 | 0,62 |
| 1 | Yamakaji | OP18-112 | 7 | +2000 | 0,62 |
| 4 | Marshall.D.Teach | OP16-119 | 8 | não tem | 2,41 |
| 4 | Rob Lucci | OP18-113 | 8 | não tem | 4 |
| 3 | Charlotte Linlin | OP17-112 | 10 | não tem | 0,76 |
| 4 | Iron Body Empty Tree | OP18-116 | 0 (Evento) | [Counter] +3000 | 2,44 |
| 2 | Buster Call | OP18-117 | 10 (Evento) | não tem | 1,15 |

- **Núcleo**, o mesmo nas nossas listas e nas de fora: Pudding, Kalifa, Spandam de 1, Rob Lucci de 8, Jabra e Kaku (nas
  nossas, médias de 3,62 a 4).
- **O que a lista tem de diferente das nossas**: 4 Ahiru, 4 Sweet 3 Generals e 3 Charlotte Linlin, a quarta cópia do
  Teach de 8 e 4 Iron Body Empty Tree no lugar de 2. Não usa Blueno, Borsalino, Fukurou nem Funkfreed.
- **40 das 50 cartas têm [Trigger]** (só os Vice-Almirantes, a Linlin e o Buster Call não têm) e 26 são "CP", contando
  os 2 Buster Call (externo: NOZ; conferido na nossa base). Com menos cartas sem [Trigger], a Vida que o Líder põe sem
  olhar rende mais (externo: ALI).
- **Ahiru**: ao entrar, vira um Personagem do oponente de custo até a soma das Vidas dos dois jogadores; o [Trigger]
  joga a própria carta (pelo texto da carta). É a resposta à carta de proteção do oponente: vira, e você bate nela
  (externo: WAP, ALI, PAW2, PORTAL).
- **Sweet 3 Generals**: no seu turno, ao entrar, por 2 DON!! a mais: compra 1, põe a carta do topo do deck na Vida e dá
  −3000 a até 2 Personagens do oponente no turno; o [Trigger] joga a própria carta (pelo texto da carta). Dá Vida sem
  gastar carta "CP" da mão (externo: WAP).
- **Charlotte Linlin**: no seu turno, os seus Personagens com [Trigger] e 4000 de poder-base (Pudding, Ahiru, Sweet 3
  Generals) passam a 8000; ao entrar, compra 1 e põe a carta do topo do deck na sua Vida ou manda a Vida do topo do
  oponente para a mão dele (pelo texto da carta). É o topo de curva que o tipo "CP" não tem (externo: PAW2).
- **Sem buscador**: sem o Blueno, o começo depende de comprar a Pudding, e o Buster Call só chega comprado (externo:
  PORTAL, ALI).
- **Buster Call e os cinco Vice-Almirantes** (Onigumo, Strawberry, Doberman, Momonga, Yamakaji, 1 cópia de cada): o
  Buster Call descarta toda a sua Vida, descarta todos os Personagens e joga do deck ou do lixo até 5 Vice-Almirantes de
  nomes diferentes. Metade das nossas listas usa o pacote (média 1,15 de Buster Call); no simulador, o pacote fez 53% de
  1.685 jogos e as listas sem ele, 51% de 1.326 (externo: WEBSIM).
- No dossiê, duas das 12 listas atribuídas a este Líder são de outros arquétipos (cartas de Rocks Pirates e de
  Supernovas). Elas não pesaram na média, mas o registro delas parece errado.

**Variantes**:

- **A média das nossas listas** (a lista de referência até 12/12/2026): tira 4 Ahiru, 4 Sweet 3 Generals, 3 Linlin, 1
  Teach de 8 e 2 Iron Body Empty Tree; põe 4 Blueno (OP18-110), 4 Borsalino (EB04-058), 4 Fukurou (OP18-109) e 2
  Funkfreed (OP18-108). É o que se joga no nosso site, e era o que se jogava no simulador em novembro: Blueno e Fukurou
  em 94% dos jogos, Borsalino em 81% (externo: WEBSIM). A primeira revisão a tinha confirmado como a lista do deck
  (revisão). Ficaram de fora dela, por média pesada de cópias: Ahiru (1,03), Charlotte Daifuku OP17-107 (0,94), Sweet 3
  Generals (0,94), Charlotte Linlin (0,76), Charlotte Oven OP17-102 (0,59), Roronoa Zoro OP17-095 (0,56), Kumadori
  OP18-101 (0,56), Stussy OP07-085 (0,44), Ten Finger Pistol OP18-115 (0,44), Rob Lucci EB04-048 (0,29), Zehahahahaha!
  OP16-116 (0,29), Spandine EB01-043 (0,24), Alpha EB04-042 (0,24), Lilith OP13-113 (0,24), Marshall.D.Teach P-100
  (0,09), Black Vortex OP16-115 (0,06). Na amostra, 4 das 12 listas usam Sweet 3 Generals.
- **A do Regional de Alicante** (7-3 e 7-2 no fim de semana): na mesma linha da campeã, com Baby 5 (OP12-112) e sem
  Borsalino; as quantidades vêm da legenda do vídeo e são incertas (externo: ALI).
- **Sem Buster Call**: troca os Vice-Almirantes e o Buster Call por Zehahahahaha!, Baby 5 e Roronoa Zoro (externo:
  PAW1).
- Sweet 3 Generals está em 12 de 14 listas de torneio presencial (externo: OPD).

**Tech por confronto** (cartas de fora da lista de referência que a revisão ou as fontes indicam):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Blueno | OP18-110 | Olha 4 e pega uma carta "CP": acha Kalifa, Kaku e o Buster Call. [Trigger]: compra 1 e K.O. em custo 2 ou menos | Geral: é o buscador que a lista de referência não tem | a média das nossas listas; ALI, KUZ, NOZ |
| Borsalino | EB04-058 | Blocker de 6000; põe 1 Vida com 2 de Vida ou menos. Sem [Trigger], não é "CP" | Luffy ST10-002 e atacante com Banish; a volta depois do Buster Call | a média das nossas listas; KUZ, PROS |
| Fukurou | OP18-109 | Counter +2000 que é "CP"; Blocker de 4000; [Trigger]: K.O. ou vira custo 6 ou menos | Carta de proteção do oponente e atacante de custo 6 ou menos | a média das nossas listas; KUZ, PAW1, PAW2 |
| Funkfreed | OP18-108 | Descarta 1 "CP": compra 2; virado, dá +1000 a um Spandam. Sem [Trigger] | Geral | a média das nossas listas; BANDAI, YUYU |
| Roronoa Zoro | OP17-095 | Troca a remoção de um Personagem seu por 3 cartas do lixo; Counter +2000 | Espelho e decks de remoção | PAW1, VV, RED |
| Baby 5 | OP12-112 | Counter +2000; o [Trigger] compra 2 | Geral: repõe a mão que a habilidade do Líder gasta | ALI, PAW1, PROS, PROB |
| Ten Finger Pistol | OP18-115 | [Main] por 4 DON!!: K.O. em custo 5 ou menos. [Trigger]: compra 1 e fundo do deck em custo 7 ou menos. É "CP" | Blocker ou carta com Banish de custo 5 ou menos | KUZ, YUYU, PROB; WEBSIM (55% dos jogos) |
| Stussy de 9 | OP07-085 | K.O. em Personagem de qualquer custo, mandando um Personagem seu para o lixo. É "CP" | Corpos de custo 9 e 10; fraca contra Xebec e Buggy | revisão; VV, OPG, RED |
| Rob Lucci de 4 | EB04-048 | Ganha +1000 e +2 de custo a cada 5 cartas no lixo: com 15 no lixo, passa do "custo 8 ou menos". É "CP" | Espelho | revisão; VV, HOWG (com dúvida) |
| Teach de 10 | P-100 | Ao atacar, anula o Líder e os Personagens do oponente no turno: desliga Blockers e proteções | Gunko, Franky, Luffy OP13-001, Xebec; antes do Buster Call | PAW2, KUZ; contestado no RED |
| Zehahahahaha! | OP16-116 | Com 10 DON!!, joga um Teach da mão e manda a Vida do topo do oponente para a mão dele; sobram 2 DON!! para o Líder | Geral, no fim de jogo | PAW1, KUZ, RED |
| Crocodile de 8 | OP14-120 | Ao entrar, impede um Personagem de custo 9 ou menos de atacar; volta do lixo ao sofrer K.O. | Buggy | WEBSIM (só teste de bot contra bot, 958 jogos) |
| Kingdom Come | EB01-059 | Evento de 6: K.O. em qualquer Personagem; depois a sua Vida cai até 1 (pelo texto da carta) | Corpos de custo 9 e 10 | WAP (1 cópia; nome deduzido do japonês) |
| Black Vortex de 2 | OP09-097 | [Counter] por 2 DON!!: anula um Líder ou Personagem e dá −4000 | Buggy e Luffy ST10-002, para anular o Líder | WAP (baixou de 4 para 1 cópia; nome deduzido) |
| Lilith | OP13-113 | Busca carta com [Trigger]; não acha Buster Call nem Vice-Almirante | Geral: outro buscador para a vaga que o Blueno tinha | WAP, PROS |
| Kumadori | OP18-101 | Atacante de 6000 por 4 DON!!, sem Counter. É "CP" | Geral: falta atacante de custo 4 e 5 | PROB, HOWG; WEBSIM (59% dos jogos) |

## Começo de jogo: ir em segundo e abrir com a Pudding

**Vá em segundo** (revisão). Não só porque as melhores jogadas do deck são de custo par, o que deixa fazer a jogada e a
habilidade do Líder no mesmo turno, mas porque em segundo o deck já sai fazendo uma Vida no primeiro turno. A revisão
não citou exceção por confronto. Na amostra, em segundo o deck fez 17-10; começando, 12-12. Quem ganhou a escolha foi em
segundo em 16 de 25 vezes. No simulador, quem ganhou o sorteio venceu 55% de 1.463 jogos, contra 48% de 1.403 (externo:
WEBSIM). Contra o Buggy, dois jogadores preferem começar, e a estatística não decide: 24% de 127 jogos ganhando o
sorteio, 19% de 112 perdendo (externo: WAP, AKE, WEBSIM) (em aberto: a segunda revisão não disse se vale começar contra
ele).

> **Tem Pudding, a mão fica.** A Charlotte Pudding segura a mão (revisão: "de um modo geral, tem Pudding, pode ficar").
> Sem a Pudding, fica a mão que tem uma carta "CP" para o Líder e a Kalifa (em segundo) ou o Kaku (começando); troca-se
> só a mão de cartas de custo 7 ou mais, Vice-Almirantes e Buster Call (revisão; externo: PORTAL, WAP, KUZ).

Na amostra, trocaram a mão em 27 dos 51 jogos; quem trocou venceu 17 de 27, quem manteve venceu 12 de 24. **Trocaram mão
pesada sem carta de custo 3**: as mãos mantidas tinham, em média, 0,8 carta de custo 3 e 2,4 de custo 5 ou mais; as
trocadas, 0,3 e 3,3. No simulador, os melhores ficaram com 82% das 73 mãos com Pudding (externo: WEBSIM).

- **Em segundo, 2 DON!!: a habilidade do Líder** (externo: VV, AKE, BANDAI, YUYU; WEBSIM, 78% dos 128 jogos dos
  melhores). Vale também nas variantes com Blueno e Funkfreed: os dois juntos gastam os 2 DON!! e não sobra para a Vida.
- **Pudding** (descarta 1 carta com [Trigger]: compra 3) é a jogada dos primeiros turnos: saiu em 12 dos 24 turnos de 3
  DON!! e em 16 dos 27 de 4.
- **Ahiru** (ao entrar, vira um Personagem do oponente de custo até a soma das duas Vidas): se o oponente baixar
  Personagem primeiro, ela o vira e você bate nele (externo: PORTAL, RUSH). Como o deck aumenta a própria Vida, ela
  alcança Personagem médio desde cedo (pelo texto da carta).
- **Sem buscador**, o começo da lista de referência depende de comprar a Pudding (externo: PORTAL).
- **Blueno** (variante; olha 4, pega uma carta "CP") pegou Kalifa (19), Kaku (14), Jabra (13) e Spandam de 1 (12).
  Começando, é a jogada do turno de 1 DON!! (externo: TRADE, VV, WAP).
- **Funkfreed** (variante; descarta 1 "CP": compra 2; virado, dá +1000 a um Spandam) foi ativado 27 vezes, 26 no Líder.
- **O turno de 5 DON!!** é de quem começa: baixe a Pudding e depois ative o Líder, nessa ordem, para o Líder descartar o
  que sobrou das 3 cartas compradas (externo: ALI, VV, WAP, HOWG). Com uma só Pudding na mão, o jogador do Regional de
  Alicante a guarda para esse turno e ativa o Líder no de 3 (externo: ALI). Sem Pudding, é o turno em que o DON!! vai
  para o Líder ou para a habilidade dele **(leitura)**: não baixaram nada em 11 de 24 turnos, e o DON!! anexado médio
  sobe para 2,5.

## Meio de jogo: a habilidade do Líder e o que plantar na Vida

A habilidade do Líder: "[Activate: Main] Vire 2 DON!! e este Líder e descarte 1 carta de tipo "CP" da mão: ponha a carta
do topo do deck no topo da Vida." **Ela custa o ataque do Líder**: ele vira para ativar. Decida no começo do turno e, se
for ativar, ative antes de atacar: o Líder precisa estar em pé, e um [Trigger] do oponente pode virá-lo no meio dos seus
ataques (externo: NOZ, WAP, PROB, TRADE).

> **O Líder ativa todo turno.** Como o deck joga com as cartas da Vida, a habilidade do Líder é usada todo turno, e o
> Líder só ataca quando é para fechar o jogo (revisão). É o contrário do que o rascunho leu nos números, e é como joga o
> jogador do Regional de Alicante, que ativa em todo turno possível (externo: ALI, AKE, PAW1). O campeão do Regional de
> Tóquio faz uma ressalva na parte aberta do artigo dele: contra deck que se fecha, ativa-se à vontade; contra deck em
> que é preciso bater, a Vida a mais equivale a dar 1 carta ao oponente e jogar 2 DON!! atrás (externo: SAKA).

Os números que o rascunho leu: na amostra, a habilidade foi ativada 177 vezes e o Líder atacou 182 vezes. Por turno do
registro, a habilidade saiu em 21% a 42% dos turnos até o T10 e em 50% a 71% do T11 ao T17 (16 de 23 no T11, 14 de 25 no
T12): no começo o Líder mais atacou do que ativou; no fim, mais ativou do que atacou. A defesa chegou a ser registrada
com 8 de Vida. No simulador, em segundo, os melhores atacam com o Líder em 64% dos turnos de 4 DON!! e 66% dos de 6
(externo: WEBSIM, 128 jogos).

- **Kalifa** e **Kaku** põem uma carta "CP" da mão na Vida, no topo ou no fundo, virada para cima; a Kalifa compra 1
  antes. A Kalifa foi a carta que mais saiu nos turnos de 6 DON!! (9) e de 7 DON!! (12); o Kaku saiu 6 vezes no de 7.
- **Teach de 8** olha 3 cartas do topo do deck e põe 1 no topo da Vida, "CP" ou não: escolha o [Trigger] que o campo
  pede (externo: TCGP, AKE, RED).
- **Jabra**, ao sofrer K.O., põe 1 carta do topo na sua Vida e descarta 1 da Vida do oponente. Saiu 8 vezes no turno de
  6 DON!!; costuma entrar quando a Kalifa não veio (externo: WAP, HOWG).
- **Sweet 3 Generals**, no seu turno e por 2 DON!! a mais, compra 1, põe a carta do topo do deck na Vida e dá −3000 a
  até 2 Personagens do oponente: é Vida sem gastar carta "CP" da mão (pelo texto da carta; externo: WAP). Use quando
  quer baixar o poder de 2 Personagens e dar K.O. neles em batalha (externo: PORTAL). Entrando por [Trigger] no turno do
  oponente, o efeito não acontece: fica só o corpo de 4000 (pelo texto da carta; externo: PORTAL).
- **Rob Lucci de 8** descarta 1 da Vida do oponente ao entrar e ao sofrer K.O., sem [Trigger] e sem dar a carta a ele.
  Foi a carta que mais saiu no turno de 8 DON!! (7), como no simulador (externo: WEBSIM, 33% desses turnos); começando,
  sai no de 9. O jogador do Regional de Alicante quase nunca o baixa: "todo Personagem que você joga precisa curar você"
  (externo: ALI) (em aberto).
- **O que plantar** depende do campo do oponente: contra uma peça de custo 8 ou menos, Jabra, Kaku ou Rob Lucci de 8,
  que mandam para o fundo do deck; contra a carta de proteção ou um atacante a parar, Kalifa ou Iron Body Empty Tree,
  que viram (externo: NOZ, PORTAL, KUZ, ALI). Nas variantes com Fukurou, contra atacante de custo 6 ou menos costuma ser
  ele (externo: NOZ, TRADE). Só carta "CP" é plantada por Kalifa e Kaku e paga o Líder: na lista de referência, não
  servem Pudding, Ahiru, Sweet 3 Generals, Teach de 8, Linlin nem os Vice-Almirantes (externo: PORTAL).
- **Spandam de 1** na Vida deixa escolher na hora qual [Trigger] da mão usar: é a tech para usar o [Trigger] que melhor
  convier no momento (revisão). Guarde um Jabra, Kaku ou Rob Lucci de 8 para ele copiar (externo: VV, AKE, KUZ, WAP).
- **No topo, quase sempre**: o [Trigger] sai no próximo golpe e o oponente tem de pensar na ordem dos ataques (externo:
  KUZ, AKE, TCGP, TRADE). Um autor japonês sem resultado declarado sugere o fundo para a carta de que se precisa depois,
  quando o oponente repete ataques grandes numa Vida baixa (externo: NOZ).
- **Ative o Líder antes de plantar**, para a carta escolhida por Kalifa, Kaku ou Teach de 8 ficar por cima da carta cega
  do Líder (externo: WAP, AKE, PROB, PAW1). **Contra Banish, inverta**: plante antes e ative depois, para a carta cega
  cobrir a carta boa e o oponente gastar um ataque antes de chegar nela. É a regra de um jogador de torneios de loja
  (externo: PAW2).

## Fim de jogo: Teach de 8, Rob Lucci de 8, Linlin e o Buster Call

O fim de jogo é o Teach de 8, o Lucci, a Linlin e o Buster Call. No turno de 10 DON!!, o que mais jogaram na amostra foi
Teach de 8 (32), Borsalino (29, nas listas que o usam), Rob Lucci de 8 (20) e Kalifa (16), com 2,2 ataques por turno.
Uma carta de custo 8 e a habilidade do Líder cabem no mesmo turno: Teach de 8 mais Líder são duas Vidas (externo: PROS,
PORTAL, PROB, HOWG, WAP).

- **Teach de 8** (10000; olha 3 e põe 1 na Vida) aparece no turno de 8 DON!! (3) e é a carta que mais saiu no de 9 (6).
- **Charlotte Linlin** (custo 10, 12000): no turno em que entra, Pudding, Ahiru e Sweet 3 Generals que ficaram em campo
  batem de 8000; ao entrar, compra 1 e põe 1 Vida, ou manda a Vida do topo do oponente para a mão dele (pelo texto da
  carta). É a outra forma de fechar: os Personagens pequenos viram um ataque em massa (externo: PORTAL).
- **Buster Call** descarta a Vida inteira. Saiu 11 vezes na amostra, sempre com 10 DON!!; os Vice-Almirantes escolhidos
  foram os cinco, quase sempre todos (de 8 a 10 escolhas de cada um). A amostra não mede com quanta Vida ele foi jogado;
  no simulador, 374 de 430 usos foram com 1 ou 2 de Vida (externo: WEBSIM).
- **As regras**: com 0 de Vida ele não faz nada (Q&A oficial Q1539). Não é K.O.: não ativa Jabra nem Rob Lucci de 8. A
  sua Vida descartada não ativa [Trigger]. Os Vice-Almirantes vêm só do deck ou do lixo: o que está na mão não entra,
  então gaste-o cedo como Counter. Só o Momonga ataca no turno (externo: NOZ, PORTAL, AKE, KUZ).
- **Antes de usar, confira**: 1 de Vida ou mais; se há carta de proteção no campo dele (Zoro, Kyo, Crocodile & Mihawk
  (ST25-003)), que salva os Personagens dele (externo: PAW2, WAP, HOWG, KUZ); o Counter na mão para o que passa pelo
  Yamakaji, 12000 contra a Gunko e 14000 contra o Xebec (externo: ALI); se o Momonga resolve atacando no turno, ou se o
  Yamakaji mais o Counter da mão seguram a volta (externo: PORTAL); e o turno seguinte: nas variantes com Borsalino, ele
  mais o Líder levam de volta a 2 de Vida (externo: KUZ).

> **Buster Call é plano contra Xebec e Gunko.** Contra os dois, o Buster Call entra como plano quando você tem 1 ou 2 de
> Vida, não há carta de proteção no campo do oponente e o Counter para a volta está na mão: 12000 contra a Gunko, 14000
> contra o Xebec (revisão; externo: ALI, WAP). Nos outros confrontos, ele fica para quando não há mais volta contra o
> que o oponente tem em campo (revisão).

## Plano de turnos para treinar

A sequência é a de quem vai em segundo (2, 4, 6, 8 e 10 DON!!); cada passo diz o que muda para quem começa. A habilidade
do Líder entra em todo turno em que sobram 2 DON!! e há uma carta "CP" para descartar (revisão).

1. **2 DON!! (em segundo): a primeira Vida.** Em segundo, o deck já sai fazendo uma Vida no primeiro turno: ative o
   Líder, descartando 1 carta "CP", e ponha a carta do topo do deck no topo da Vida. Começando, a lista de referência
   não tem jogada de 1 DON!!; na variante com Blueno, o turno é dele (externo: TRADE, VV, WAP).
2. **3 e 4 DON!!: Pudding.** Descarte 1 carta com [Trigger] e compre 3. Se o oponente já baixou um Personagem, a Ahiru o
   vira e você bate nele (externo: PORTAL). Começando com uma só Pudding, guarde-a para o turno de 5 e ative o Líder no
   de 3 (externo: ALI).
3. **5 DON!!: Pudding e o Líder.** É turno de quem começa: baixe a Pudding e depois ative o Líder, nessa ordem, para o
   Líder descartar o que sobrou das 3 cartas compradas (externo: ALI, VV, WAP, HOWG). Sem Pudding, o DON!! vai para a
   habilidade do Líder **(leitura)**.
4. **6 DON!!: Kalifa ou Jabra.** A Kalifa compra 1 e põe uma carta "CP" da mão na Vida, virada para cima; o Jabra entra
   quando ela não veio, e quanto mais cedo melhor, porque o oponente evita dar K.O. nele (externo: PORTAL, WAP). Quem
   começa não tem este turno: passa do de 5 para o de 7.
5. **7 DON!!: Kaku ou Kalifa.** Os dois põem uma carta "CP" da mão na Vida. Começando, é o turno do Kaku (externo:
   TRADE, WAP, HOWG; WEBSIM, Kaku em 41% e Kalifa em 23% desses turnos).
6. **8 e 9 DON!!: uma carta de custo 8, ou uma de custo 6 e o Líder.** O Rob Lucci de 8 descarta 1 da Vida do oponente
   ao entrar; o Teach de 8 olha 3 e põe 1 na Vida; a Sweet 3 Generals, com os 2 DON!! a mais, compra 1, põe 1 Vida e dá
   −3000 a até 2 Personagens. Ou Kalifa com a habilidade do Líder: ative o Líder antes, para a carta da Kalifa ficar por
   cima (externo: AKE, WAP). Começando, com 9 DON!!, costuma render mais o Kaku com a habilidade do Líder (externo: ALI,
   WAP).
7. **10 DON!!: uma carta de custo 8 e o Líder.** Teach de 8 mais o Líder são duas Vidas no turno; Sweet 3 Generals com o
   efeito mais o Líder, também (externo: ALI, WAP, PROS, PORTAL). Com Pudding, Ahiru ou Sweet 3 Generals em campo, a
   Linlin faz deles atacantes de 8000 no turno em que entra (externo: PORTAL). O Líder só ataca para fechar o jogo. O
   Buster Call é plano contra Xebec e Gunko; nos outros confrontos, fica para quando não há mais volta contra o campo do
   oponente (revisão).

## Ataque: Vida ou Personagens

A maior parte dos ataques vai no Líder do oponente: no total, 467 ataques no Líder e 136 em Personagens (23% em
Personagens).

- **Personagem, no meio do jogo**: bate em Personagem com o oponente em 4 ou 3 de Vida (93 dos 315 ataques, 30%); cai
  para 9 de 117 com o oponente em 1 ou 0.
- **Alvos**: Crocodile & Mihawk (10), Cavendish (8), Bonney de 5 (8), Stussy de 3 (7), Captain John (5), Koby (5).
- **Atacantes**: Líder 182, Teach de 8 63, Pudding 56, Kalifa 52, Rob Lucci de 8 50, Jabra 33, Kaku 27, Blueno 22. O
  Jabra costuma atacar primeiro, porque rende se sofrer K.O., e a Kalifa fica em pé (externo: PROB, VV).
- **Carta de proteção**: vire-a com a Ahiru, ou com o [Trigger] de Kalifa ou Iron Body Empty Tree (e o do Fukurou, nas
  variantes), e bata nela; depois os [Trigger] de fundo do deck passam (externo: PAW2, ALI, WAP, KUZ, HOWG).
- **Quando não bater na Vida**: contra o Sabo, não se bate na Vida até ter o campo, ganhando Vida todo turno (revisão;
  externo: PAW2); o mesmo jogador de torneios de loja faz igual contra o Enel amarelo (externo: PAW2). Mas quem só ganha
  Vida não gasta os recursos do oponente (externo: KUZ, WAP, HOWG).
- **No espelho**, ataque antes de baixar o Personagem do turno, para ele não ir ao fundo do deck por um [Trigger]
  (externo: HOWG, PAW2, KUZ).
- **A remoção no seu turno é pouca**: os [Trigger] dependem de o oponente atacar. Ahiru, que vira, e Sweet 3 Generals,
  que dá −3000 a até 2 Personagens, com o ataque em cima, são o jeito de remover no seu turno (externo: PORTAL).

## Defesa: Counter, bloqueio e Trigger

**Tomar dano faz parte do plano**: com 5 de Vida tomaram 64 de 82 ataques; com 4, 115 de 145; com 3, 128 de 176. O deck
quase não defende com a Vida alta; com 2 de Vida o Counter passa a 55 de 160 e aparecem os bloqueios (11). No simulador
a curva é a mesma: 0,4 e 0,5 carta de Counter por turno do oponente com 5 e 4 de Vida, cerca de 1 com 3 e 1,5 com 2 ou 1
(externo: WEBSIM).

- **Com 1 de Vida ainda tomaram 46 de 75 ataques**: o deck repõe Vida (Líder, Jabra, Teach, Sweet 3 Generals; nas
  variantes, Borsalino com 2 de Vida ou menos) e conta com o [Trigger] **(leitura)**.
- **Quanto pagar**: defenderam mais os ataques que pediam 1000 ou 2000 (68 de 164 e 50 de 117) do que os que pediam 3000
  (43 de 212) ou 4000 (10 de 54).
- **Com qual carta**: Spandam de 1 (45), Fukurou (34), Pudding (33) e Iron Body Empty Tree (29, +3000 descartando 1)
  foram os Counters mais usados na amostra. Com 0 de Vida, saíram 13 Spandam de 1 e 11 Fukurou. A lista de referência
  tem 9 cartas de Counter +2000 (Spandam de 1 e os Vice-Almirantes), 16 de +1000 e 4 Iron Body Empty Tree (externo:
  PORTAL; conferido na nossa base).
- **Blockers**: na amostra, Borsalino 31 e Yamakaji 3. O único Blocker da lista de referência é o Yamakaji, de custo 7,
  que costuma entrar pelo Buster Call: a defesa é a mão e o [Trigger] (pelo texto da carta). Contra Líder que não pode
  ser bloqueado no turno, como o do Buggy com o Mr.1 (OP18-047), só o Counter da mão defende (externo: ALI, WAP, KUZ).
- **Proteger Personagem**: o mais protegido foi o Teach de 8 (11 de 20); deixaram morrer Borsalino, Pudding e Funkfreed.
- **Contra Banish** (a Vida atingida vai para o lixo, sem [Trigger]): defenda com Counter e Blocker os ataques com
  Banish e tome na Vida os normais (externo: WAP, HOWG, PROS, PORTAL). Contra a Gunko, mande o Shamrock (OP18-119) para
  o fundo do deck em vez de dar K.O. nele (externo: WEBSIM, 52% de 196 jogos assim, 18% de 28 com K.O.).

O [Trigger] é a parte mais importante deste deck e a que o arquivo menos mostra. Na lista de referência, 40 das 50
cartas têm [Trigger]: só os Vice-Almirantes, a Linlin e o Buster Call não têm. Na amostra, a pergunta da carta da Vida
apareceu 444 vezes e a resposta foi "sim" em 279 (63%). O arquivo não registra qual carta saiu da Vida, nem quais foram
os 165 [Trigger] recusados.

> **O que recusar na Vida.** Aceita-se o [Trigger] de quase tudo (revisão). O do Spandam de 1 se aceita: ele é a tech
> que deixa usar o [Trigger] que melhor convier na hora, e com Jabra, Kaku ou Rob Lucci de 8 na mão manda um custo 8
> para o fundo do deck (revisão; externo: PORTAL, VV, AKE, NOZ). Sem carta "CP" na mão para revelar, ele não faz nada, e
> a carta vale mais na mão, como Counter +2000 (pelo texto da carta). Nas variantes, o do Fukurou também se aceita, com
> alvo de custo 6 ou menos (revisão), e o dos buscadores se recusa (revisão). Caso raro: no turno de 10 DON!! sem um Rob
> Lucci na mão, o [Trigger] de um Lucci sem alvo bom se recusa, para ficar com ele e ter o que jogar (revisão).

- **Spandam de 1**: o [Trigger] revela uma carta "CP" da mão, que não seja Spandam, e usa o [Trigger] dela. A carta
  revelada volta para a mão; só o Spandam vai para o lixo (Q&A oficial Q1537). O Teach de 8 não é "CP" e não serve. Com
  Jabra, Kaku ou Rob Lucci de 8 na mão, ele manda um custo 8 para o fundo do deck e a carta continua com você (externo:
  NOZ, HOWG, KUZ, WAP).
- **Teach de 8**: o [Trigger] anula um Personagem e depois dá K.O. em custo 5 ou menos; anula a carta de proteção e a
  tira do campo (externo: ALI, AKE, PAW2, RED).

## Detalhes que decidem

- **O descarte do Líder tem uma ordem** (revisão): saem primeiro as cópias repetidas das cartas de custo alto (Jabra,
  Kaku, Rob Lucci de 8); o Buster Call costuma estar entre as primeiras escolhas; a Kalifa fica na mão. Por confronto:
  contra o Luffy verde, a Kalifa é a peça mais importante (o [Trigger] dela pode virar o Líder) e não sai; contra os
  amarelos, o Rob Lucci de 8 não sai (o [On Play] manda uma carta da Vida do oponente para o lixo). As fontes dizem o
  mesmo e acrescentam a carta que não serve no confronto (externo: YUYU, VV, PROB, KUZ, WEBSIM). Contra Xebec e Gunko,
  onde o Buster Call é plano, fica uma cópia **(leitura)**.
- **O que o Líder descartou na amostra** (173 escolhas depois de ativar): Kaku (37), Jabra (31), Rob Lucci de 8 (27),
  Kalifa (13), Buster Call (11), Iron Body Empty Tree (11), Spandam de 1 (10), Blueno (9).
- **Os outros descartes**: Charlotte Pudding (1 carta com [Trigger] para comprar 3), Iron Body Empty Tree (1 carta para
  +3000) e, nas variantes, Funkfreed (1 "CP" para comprar 2). O arquivo não separa esses descartes. Vice-Almirante,
  Linlin e Buster Call não têm [Trigger] e não pagam a Pudding; nas variantes, Funkfreed e Borsalino também não (pelo
  texto da carta).
- **Regras e erros comuns**: atacou com o Líder, perdeu a habilidade no turno. O efeito de K.O. de Jabra e Rob Lucci de
  8 não ativa se eles vão para o fundo do deck, como faz o Buggy de 10 (OP09-051), ou saem pelo Buster Call. O [Trigger]
  de fundo do deck não diz "do oponente": dá para acertar um Personagem seu (externo: NOZ, PORTAL, PROB).
- **O que vence este deck**: a carta de proteção contra remoção (Zoro, Kyo, Crocodile & Mihawk), que troca cada
  [Trigger] por um custo; os corpos de custo 9 ou mais, fora do alcance do "custo 8 ou menos"; o Banish, que tira a Vida
  sem [Trigger]; o oponente que não ataca, ou que ataca antes de baixar; e a mão curta, porque cada Vida do Líder custa
  1 carta, 2 DON!! e o ataque (externo: KUZ, HOWG, WAP, PORTAL, AKE, SAKA, RED).

## Confrontos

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

Nos torneios do pacote (vitórias-derrotas): 4-4 contra o espelho, 3-3 contra Law, 1-5 contra Buggy, 2-4 contra Saint
Gunko, 3-0 contra Rocks.D.Xebec, 2-1 contra Marshall.D.Teach, 1-1 contra Nico Robin, 1-1 contra Luffy ST10-002, 2-0
contra Franky, 1-1 contra Lim, 2-0 contra Nami, 1-1 contra Ms. All Sunday, 1-0 contra Kaido, 1-0 contra Enel, 1-0 contra
Edward.Newgate, 1-0 contra Karoo, 1-0 contra Luffy EB02-010, 1-0 contra Luffy OP18-022, 0-1 contra Perona.

Números de fora: o guia do OPTCG Web Sim (3.010 jogos de 8 a 22/11, antes do banimento de 27/11) fica a até 5 pontos dos
nossos em 12 dos 13 confrontos: Buggy 22% de 249 jogos, Xebec 42% de 359, Gunko 45% de 451, Robin 42% de 129, Enel 58%
de 149, Law 52% de 85, Luffy ST10-002 59% de 172, Ms. All Sunday 61% de 131, Franky 67% de 102, Luffy OP18-022 73% de
107, Luffy OP13-001 77% de 168, Luffy & Ace 83% de 75 (externo: WEBSIM). Destoa o Sabo: 40% de 98 jogos lá, e 26,6% na
matriz do opdecks, que não publica os jogos por confronto (externo: WEBSIM, OPD). Em torneio o Buggy é ainda pior: 4% de
24 partidas e 1-10 em torneios online (externo: OPGG, SHO).

Como jogar:

- **Sabo OP13-004 (16%, 69 jogos)**: o Roronoa Zoro (OP17-095) salva da remoção qualquer Personagem dele por 3 cartas do
  lixo, sem limite por turno, e o Loki (OP17-119) fica com custo 18, fora do alcance dos [Trigger] de Jabra, Kaku e Rob
  Lucci de 8 (pelo texto da carta). Fique de olho nos [Trigger] que viram (Kalifa e Iron Body Empty Tree; Fukurou, nas
  variantes), para virar a carta que protege de remoção e bater nela (revisão). Não bata na Vida até ter o campo e ganhe
  Vida todo turno (revisão; externo: PAW2). Buster Call, só sem o Zoro em campo (externo: PAW2). O [Trigger] do Teach de
  8 costuma decidir: anula o Zoro e dá K.O. nele (externo: PAW2, NIGHT). Com o Zoro em campo, aceitar ou não os
  [Trigger] de remoção depende de quão cheio está o lixo dele (revisão): cada proteção custa 3 cartas do lixo. Com o
  lixo quase vazio, aceite: a remoção passa, ou esvazia o que resta; numa partida gravada do lado do Sabo, foi assim que
  o Zoro saiu (externo: NIGHT). Com o lixo cheio, um jogador de torneios de loja recusa e fica com a carta até o Zoro
  sair (externo: PAW2). A Ahiru vira o Zoro para você bater nele (pelo texto da carta).
- **Buggy OP09-042 (21%, 237 jogos)**: o Crocodile & Mihawk (ST25-003) salva um Personagem dele da remoção por 1 carta
  da mão, uma vez por turno por cópia; com dois em campo, as fontes dão o jogo por perdido (externo: ACRE, VV, RED). A
  Alvida (EB05-021) e o Buggy de 10 (OP09-051) escapam dos [Trigger] pelo custo (externo: PROS, PORTAL). Aceite o
  [Trigger] sem medo de ele negar: a proteção custa carta da mão (revisão), e a segunda remoção do turno passa (pelo
  texto da carta). Guarde Counter para o Líder dele, que o Mr.1 (OP18-047) deixa sem bloqueio, como faz o jogador do
  Regional de Alicante (externo: ALI). Queime a Vida dele com os Rob Lucci de 8 (revisão; externo: VV). Quem começa: em
  segundo (revisão); dois jogadores preferem começar e a estatística não decide (externo: WAP, AKE, WEBSIM) (em aberto).
  A redução de poder da Sweet 3 Generals pega os corpos de que ele precisa. O campeão do Regional de Tóquio venceu os
  dois Buggy que enfrentou, os dois com dois Crocodile & Mihawk em campo: "existe padrão de vitória", mas o como está na
  parte paga (externo: SAKA).
- **Rocks.D.Xebec OP17-039 (39%, 385 jogos)**: o Kyo (OP17-045) salva da remoção qualquer Personagem dele por 2 cartas
  da mão, sem limite por turno, e o Rocks.D.Xebec de 10 (OP17-118) escapa dos [Trigger] pelo custo (pelo texto da
  carta). Vá em segundo: no simulador, quem ganhou o sorteio venceu 48% de 181 jogos, e quem perdeu, 37% de 166
  (externo: WEBSIM). Aceite o [Trigger] sem medo de ele negar: cada proteção custa 2 cartas (revisão). Ponha a Kalifa na
  Vida (ou o Fukurou, nas variantes) para virar o Kyo e bater nele; costuma abrir caminho para a remoção (externo: ALI,
  PAW1). A Ahiru faz o mesmo ao entrar (pelo texto da carta). O [Trigger] do Teach de 8 anula o Kyo e dá K.O. nele (pelo
  texto da carta). O Buster Call é plano: com 1 ou 2 de Vida, sem o Kyo em campo e com 14000 de Counter na mão para a
  volta (revisão; externo: ALI). A estatística do simulador não vê diferença entre usar e não usar (externo: WEBSIM).
  Sweet 3 Generals e Ahiru costumam pesar aqui (externo: ALI, WAP).
- **Saint Gunko OP18-060 (44%, 332 jogos)**: o Cerberus (OP18-085) dá [Banish] ao Saint Shamrock (OP18-119), que tira
  sem [Trigger] a carta que você plantou na Vida, e o Shamrock volta do lixo quando sofre K.O., por 1 carta da mão (pelo
  texto da carta). Vá em segundo: no simulador, quem ganhou o sorteio venceu 52% de 231 jogos, e quem perdeu, 38% de 196
  (externo: WEBSIM). Mande o Shamrock para o fundo do deck em vez de dar K.O.: 52% de 196 jogos contra 18% de 28
  (externo: WEBSIM, WAP). Cubra a carta plantada com outra e defenda com mão e Blocker os ataques com Banish (externo:
  PAW2, WAP). Um jogador de simulador cura todo turno e baixa a Kalifa em 6 DON!! (externo: PAW1). O Buster Call é
  plano: com 1 ou 2 de Vida, sem carta de proteção no campo dela e com 12000 de Counter na mão para a volta (revisão); o
  jogador do Regional de Alicante atira no segundo Shamrock (externo: ALI). Um campeão de Regional que joga de Gunko
  joga para forçá-lo (externo: ZAN). Com o Teach de 10 (P-100) de tech, ele anula os Blockers (externo: PAW2).
- **Nico Robin EB05-010 (46%, 102 jogos)**: o Líder dela ganha 1 Vida, uma vez por turno, quando um Personagem "Wisdom"
  sem [Blocker] dela sofre K.O.; fundo do deck não dá a cura (pelo texto da carta; externo: MEZZO). Prefira os [Trigger]
  de Jabra, Kaku e Rob Lucci de 8, e o Rob Lucci de 8 não sai no descarte contra amarelo (revisão). Ela bate três vezes
  por turno desde cedo; numa partida gravada, tirar logo os corpos pequenos e baixar a Kalifa em 6 DON!! segurou o
  começo, e o jogador não usaria Buster Call contra a versão com Shanks (OP17-022) (externo: PAW1).
- **Espelho (50%, 120 jogos)**: o que você baixa vai para o fundo do deck com os [Trigger] dele: ataque antes de baixar
  Personagem (externo: HOWG, PAW2, KUZ). Um jogador de simulador ataca com a Pudding para tirar os [Trigger] dele antes
  de baixar Jabra ou Teach de 8, e não desce de 3 de Vida (externo: KUZ). O Rob Lucci de 8 não sai no descarte contra
  amarelo (revisão). Levar o oponente a 0 de Vida impede o Buster Call dele (externo: KUZ, NOZ). Com o Roronoa Zoro de
  tech, ele costuma ajudar (externo: PAW1, RED).
- **Enel OP15-058 (55%, 179 jogos)**: levemente favorável; 1-0 na amostra. Os conselhos externos (não atacar a Vida dele
  até limpar o campo) são do Enel amarelo (OP05-098), não do OP15-058 da tabela, que na nossa base é roxo; sobre o roxo,
  só uma página de loja: equilibrado (externo: PAW2, RUSH) (em aberto).
- **Law OP14-001 (57%, 110 jogos)**: favorável no global; 3-3 na amostra. O guia do Law registra que os jogadores de Law
  correm na Vida contra este deck (leitura). As fontes externas não cobrem o confronto.
- **Luffy ST10-002 (58%, 211 jogos)**: o Luffy de 10 (OP05-119) dá um turno extra. O jogador do Regional de Alicante não
  usa Buster Call aqui e baixa o Rob Lucci de 8 para queimar a Vida (externo: ALI). Um vencedor de Flagship diz que
  curar rende e manda contar o dano do turno extra (externo: WAP).
- **Ms. All Sunday OP18-041 (66%, 58 jogos)**: os Mr.0 & Ms. All Sunday (OP18-046), de custo 9, ficam fora do alcance
  dos [Trigger]. Um vencedor de Flagship limpou quatro deles com um Buster Call; na volta, o Líder dela ataca a 9000 sem
  bloqueio e a defesa sai só da mão (externo: WAP).
- **Franky OP18-021 (69%, 119 jogos)**: as fontes concordam: ruim para ele (externo: SAKA, ALI, RED); o campeão do
  Regional de Tóquio venceu os cinco Franky que enfrentou (externo: SAKA). Ele defende com Stages, que valem Counter
  +3000 na mão, e ataca antes de baixar cartas. O plano que costuma valer: alongar o jogo com a Vida de Kalifa e Kaku e
  entrar com os grandes depois que os Stages saírem (externo: PORTAL, SAKA). Se ele baixar a Nola (OP15-069), que
  protege poder-base 7000 ou menos por 1 DON!!, costuma resolver virá-la com o [Trigger] da Kalifa, ou do Fukurou nas
  variantes (externo: KUZ, RED). Buster Call não tira Stage (externo: WAP).
- **Luffy OP18-022 (75%, 63 jogos)**: a Kalifa não sai no descarte: o [Trigger] dela vira o Líder (revisão). Uma wiki
  sugere remover com [Trigger] os pequenos que apoiam os ataques do Líder (externo: PORTAL). Antes do Buster Call, um
  jogador de simulador pede 16000 de Counter, para o Shanks e o Líder (externo: KUZ).
- **Luffy OP13-001 (76%, 178 jogos)**: numa partida gravada, o plano foi não atacar o Líder dele e tirar Vida com Rob
  Lucci de 8 e Teach de 8 (externo: PAW1). Um vencedor de Flagship avisa: o Luffy de 9 (OP18-118) escapa dos [Trigger] e
  trava o Yamakaji depois do Buster Call; guarde 5000 de Counter (externo: WAP).
- **Luffy & Ace ST30-001 (82%, 72 jogos)**: o melhor confronto da tabela. As fontes externas não cobrem o confronto; o
  número de fora confirma o nosso (externo: WEBSIM, 83% de 75 jogos).

Outros Líderes: contra o Karoo OP18-001 as fontes se dividem. Uma wiki e um vídeo dizem ruim, pelo [Banish] com [Rush]
seguido; uma página de loja diz favorável e manda remover primeiro a Vivi (OP18-011); o número de fora é 43% de 60 jogos
(externo: PORTAL, AKE, RUSH, WEBSIM) (em aberto). Contra o Imu OP13-079, com 7 cartas no lixo dele os Cinco Anciões (St.
Jaygarcia Saturn OP13-083 e os outros) não saem por efeito, nem por [Trigger] nem por Buster Call (pelo texto da carta;
externo: AKE). Contra o Marshall.D.Teach OP09-081, o Líder anula os [On Play] e a cura fica só com o Líder Spandam; 51%
de 70 jogos lá fora (externo: AKE, WEBSIM).

## Os números da amostra

As tabelas dos 51 jogos da amostra, para conferir o que o guia diz. São jogos com a variante da média das nossas listas
(Blueno, Borsalino, Fukurou e Funkfreed), não com a lista de referência.

### Curva (por DON!! do turno)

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

- Sobra de DON!!: abaixo de 1 por turno em todas as faixas.
- DON!! anexado: 239 no Líder, 72 na Pudding, 36 no Blueno, 32 na Kalifa, 24 no Teach de 8.

### Ataque por Vida do oponente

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

### Counter e bloqueio por Vida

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

- **Quase não defende com a Vida alta**: Counter em 18 de 82 ataques com 5 de Vida, 29 de 145 com 4, 43 de 176 com 3.
  Com 2 passa a 55 de 160 e aparecem os bloqueios (11). Com 0, Counter em 29 de 47 e 7 bloqueios.
- **Por margem pedida**: 1000 em 41% (68 de 164), 2000 em 43% (50 de 117), 3000 em 20% (43 de 212), 4000 em 19% (10 de
  54), 5000 em 28% (14 de 50), 6000 em 2 de 53.
- **Com qual carta**: Spandam de 1 45 (13 delas com 0 de Vida), Fukurou 34 (11 com 0), Pudding 33, Iron Body Empty Tree
  29 (+3000 descartando 1), Yamakaji 16, Charlotte Daifuku 15, Kalifa 13.
- **Proteger Personagem**: 44 de 179 ataques a Personagens levaram Counter. O mais protegido foi o Teach de 8 (11 de
  20); Borsalino (5 de 36), Pudding (4 de 27) e Funkfreed (0 de 8) foram deixados morrer.

### Fontes externas

Lidas entre 10 e 12/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais
que jogo de simulador, e estatística com amostra declarada pesa mais que opinião. As seções pagas dos artigos japoneses
não foram lidas (onde diz "só a parte aberta").

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| ALI | Gianluca Di Clemente (canal Luigi Amato) | 01/12/2026 | vídeo de lista, presencial | 7-3 e 7-2 no fim de semana do Regional de Alicante (2-4 contra Buggy somando os dois dias) | https://www.youtube.com/watch?v=ZE6RyrO28N8 |
| PAW1 | Pawse Plays | 24/11/2026 | lista + 4 jogos (Gunko, Robin, Xebec, Luffy OP13-001) | joga Treasure Cups e loja; lista sem Buster Call (Zoro, Teach, Zehahahahaha!, Baby 5, Borsalino) | https://www.youtube.com/watch?v=_OaqCVvMtDQ |
| PAW2 | Pawse Plays, "Buster Call is win more" | 08/12/2026 | lista + 4 jogos (Gunko, Sabo, espelho, Enel) | "última campanha 4-1, perdi para um Rocks"; lista com Buster Call e pacote Big Mom | https://www.youtube.com/watch?v=sr8S8FK-Whw |
| KUZ | Kuzanity (vídeo, AMA no Reddit e respostas no tópico do espelho) | 08/11, 13/11 e 04/12/2026 | lista + replays; fórum | diz ser 5º no ranking do OPlayTCG e 19-5 com a lista; a comunidade contestou em peso; vídeo é de antes do lançamento | https://www.youtube.com/watch?v=IdK8U6gYJQc |
| AKE | AkemiTCG | 07/12/2026 | lista + 4 jogos (Rosinante, Imu, Buggy, Teach preto) | nenhuma; admite erros; perdeu para Imu e Teach | https://www.youtube.com/watch?v=sjYN4aZh1Kg |
| VV | The Vv Theory, "Early BY Spandam Testing" | 18/11/2026 | lista + 5 jogos de simulador | nenhuma; lista sem Buster Call, com Stussy e Zoro | https://www.youtube.com/watch?v=X90tweOWRQA |
| PROB | Johnny TCG, "OP18 Spandam Is Going To Be A PROBLEM" | 08/11/2026 | lista + 2 jogos (Gunko, Luffy verde) | nenhuma; primeira semana de simulador | https://www.youtube.com/watch?v=wRzzmNP9XBs |
| HOWG | John Piece TCG, "How Good is OP18 Spandam?" | 06/11/2026 | lista + 4 jogos; previsões | nenhuma; palpite de começo de formato | https://www.youtube.com/watch?v=hW3A5fEsWro |
| OPG | The OP Grinder | 19/11/2026 | replay comentado por espectador (Spandam vence Gunko) | não joga o deck | https://www.youtube.com/watch?v=vuSj78VB530 |
| WEBSIM | OPTCG Web Sim, "Spandam OP-18 Guide" | ranking de 8 a 22/11/2026 | estatística, 3.010 jogos de jogadores | amostra declarada; antes do banimento de 27/11 | https://optcgwebsim.com/learn/spandam-op18-guide |
| SHO | Shonen TCG: "How to Beat Buggy" (28/11), "How to Beat Xebec" (30/11), "Matchup Chart" (29/11), "Tier List" (24/11, rev. 01/12) | nov/2026 | dados de seis a oito torneios online + leitura de carta | os autores dizem que **não jogaram** os confrontos | https://www.shonentcg.com/blog/how-to-beat-buggy-op18 · https://www.shonentcg.com/blog/how-to-beat-xebec-op18 · https://www.shonentcg.com/blog/op-18-matchup-chart |
| OPD | opdecks.xyz, matriz de vitórias | 10/12/2026 | estatística do TCG Match Making, 8.889 jogos de Spandam | não publica jogos por confronto | https://www.opdecks.xyz/winmatrix |
| OPGG | onepiece.gg | 30 dias até 08/12/2026 | estatística de torneios, 196 partidas | 18 e 24 partidas por confronto aberto | https://onepiece.gg/meta/op18-079-spandam/ |
| PORTAL | tcg-portal.jp, wiki do deck | 09 a 11/12/2026 | wiki de um editor | sem credencial; sem partidas | https://tcg-portal.jp/onepiece/deck-guides/103 |
| RUSH | カードラッシュ | 07/12/2026 | página-resumo de loja | sem autor; texto quase igual ao do PORTAL | https://cardrush.media/onepiece/articles/101 |
| PROS | note do PROS: artigo do Spandam (20/11, previsão) e artigo "Buggy contra Spandam" de Wf (11/12, só a parte aberta) | nov e dez/2026 | artigos pagos | Wf: campeão da final do CS 2024 WAVE1, vice do World Final 2024 | https://note.com/pros_02/n/n75a91f8d2a3a · https://note.com/pros_02/n/ne5ae0fcd5a94 |
| WAP | わっぽん | 02/12/2026 | artigo de lista e confrontos, jogos reais de loja | 4 títulos de Flagship; 3 Standard Battle seguidos com a lista; avisa que não mediu taxa por confronto | https://note.com/no3b48/n/naf4f60b12746 |
| SAKA | さかのこ (só a parte aberta) | 10/12/2026 | relato do campeão | 12-0 no Regional de Tóquio (06/12) e 5-0 no Flagship da véspera | https://note.com/sakanokoiwachan/n/nad6ec06dd174 |
| NOZ | のぞう | 13/11, reescrito depois do lançamento | regras e decisão do Buster Call | sem resultado próprio; apoiado em Q&A oficial | https://note.com/nozou_labs/n/nc9e8dbd9c04d |
| ANN | あんにん (só a parte aberta) | 21/11, atualizado 07/12 | artigo pago | declara escrever com IA sobre estatística do OPlayTCG | https://note.com/annin0809/n/nee1af84f3858 |
| NEMU | ねむかつ (só a parte aberta) | 25/11, adendos até 05/12 | artigo pago | 100+ partidas casuais, 85% de vitória (ele avisa que o nível dos oponentes infla) | https://note.com/nemukatsu_blog/n/n6e46645a6c3d |
| GLAB | ONE PIECE CARD 海外デッキ研究室 (só a parte aberta) | 27/11/2026 | artigo pago | o autor declara a lista **não testada** | https://note.com/op_global_lab/n/n5da5fb939350 |
| RED | r/OnePieceTCG, dez tópicos (o nome do tópico vai em cada citação) | 09/11 a 07/12/2026 | fórum | quase sempre sem credencial; os pontos de cada comentário estão em `notas/forum.md` | "Spandam matchup": https://www.reddit.com/r/OnePieceTCG/comments/1yak2hd/spandam_matchup/ · "GY Robin": https://www.reddit.com/r/OnePieceTCG/comments/1ya8mbi/how_to_beat_spandam_as_gy_robin/ · "Xebec vs Spandam": https://www.reddit.com/r/OnePieceTCG/comments/1xvo162/xebec_vs_spandam/ · AMA do Kuzanity: https://www.reddit.com/r/OnePieceTCG/comments/1xv1olw/hi_im_kuzanity_inventor_of_zehahaha_spandam_and/ · "leader deck": https://www.reddit.com/r/OnePieceTCG/comments/1xs5bv0/op18_spandam_leader_deck/ · "Deck build": https://www.reddit.com/r/OnePieceTCG/comments/1yepn4t/op18_spandam_deck_build/ · "deck help": https://www.reddit.com/r/OnePieceTCG/comments/1y4ckuw/op18_spandam_deck_help/ · "Tech for franky": https://www.reddit.com/r/OnePieceTCG/comments/1yeegmn/tech_for_franky_against_spandam/ · "How Franky can defeat": https://www.reddit.com/r/OnePieceTCG/comments/1yc52v1/how_franky_can_defeat_spandam/ · "Mirror Match": https://www.reddit.com/r/OnePieceTCG/comments/1ycer34/spandam_mirror_match/ |
| ZAN | Mirko Zanelli (canal TestingHillTCG), lado do Gunko | 04/12/2026 | entrevista | "1x Regional Champion, 4th at the European Championship Finals"; testou contra "Gianluca" | https://www.youtube.com/watch?v=10kzybxgpQk |
| ACRE | AcreageTCG, lado do Buggy | 11/12/2026 | guia roteirizado | sem resultado próprio; "over 200 games" analisados | https://www.youtube.com/watch?v=sFbsCHI80dg |
| NIGHT | NightingaleTCG, lado do Sabo | 16/11/2026 | lista + 2 jogos contra Spandam (1 a 1) | nenhuma; antes do banimento; "I've made a lot of mistakes" | https://www.youtube.com/watch?v=xn8Yohc71ZY |
| MEZZO | Mezzotcg (Spandam) contra FudzChronicTCG (Robin) | 26/11/2026 | 2 jogos casuais | nenhuma; "I misplayed so many times" | https://www.youtube.com/watch?v=DgfPexY_S6A |
| SIMON | SimonyapsTCG, "Rocks vs The Meta", lado do Rocks | 05/12/2026 | guia rápido falado | ranqueadas de simulador ("top 200") | https://www.youtube.com/watch?v=8z_LnX1Ng8c |

Outras fontes lidas, que entram nos capítulos e não nos confrontos: TCGP (TCGplayer, artigo de lista), TRADE
(tradecard.jp, guia do deck), BANDAI (página oficial e Q&A das cartas), YUYU (遊々亭, artigo de lista). Os links e as notas
de cada uma estão em `docs/pesquisa-externa/op18-spandam/notas/`.

## Revisão

O guia foi revisado duas vezes pelo dono do projeto.

**Primeira revisão, em 04/12/2026**, sobre o rascunho escrito só com a amostra dos nossos torneios:

1. **Quem começa**: em segundo, porque as melhores jogadas são de custo par (cabem com a habilidade do Líder) e porque
   já se faz uma Vida no primeiro turno.
2. **Líder: atacar ou ativar**: o Líder geralmente só ataca quando está mais para fechar o jogo; no resto, ativa para
   ganhar Vida. É o contrário da leitura do rascunho, que via o Líder atacar mais até o T10.
3. **Descarte**: depende do confronto. Contra o Luffy verde a Kalifa é a peça mais importante (o [Trigger] dela pode
   virar o Líder); contra amarelo, o Rob Lucci de 8 (o [On Play] que manda Vida do oponente para o lixo).
4. **[Trigger]**: recusar o das cartas de Counter +2000 e dos buscadores; aceitar o resto. Raro: no turno de 10 DON!!
   sem Rob Lucci na mão, recusar o [Trigger] de um Lucci sem alvo bom.
5. **Buster Call**: só quando não há mais volta contra o que o oponente tem em campo.
6. **Lista**: a média está certa. O que pode mudar é tech: a Stussy de custo 9 preta e o Rob Lucci de custo 4 que
   aumenta poder.
7. **Mulligan**: com a Pudding, a mão fica; sem ela, depende do confronto, e a revisão ainda não sabia dizer.
8. **Matchups**: contra o Sabo, virar com o [Trigger] a carta que protege de remoção; contra Buggy e Xebec, aceitar o
   [Trigger] sem medo de ele negar.

**Segunda revisão, em 12/12/2026**, sobre o rascunho com a pesquisa externa. Onde as duas divergem, vale a segunda:

1. **Líder nos turnos de 4 e 6 DON!!** (`lider-ativar-ou-atacar`): "Como é um deck que joga com as cartas da vida faz
   sentido usar a habilidade dele todo turno. E como o campeão mostrou pra gente que joga assim, faz sentido seguir as
   recomendações dele." O guia ficou com a habilidade em todo turno. Dois trechos a conferir: a parte aberta do artigo
   do campeão do Regional de Tóquio diz que a habilidade não é para todo turno contra deck em que é preciso bater (quem
   ativa sempre é o jogador do Regional de Alicante), e a resposta não diz o que fazer quando a carta do turno gasta
   todos os DON!! (o plano manteve Kalifa ou Jabra em 6 e Kaku em 7, como na primeira revisão).
2. **Buster Call** (`plano-buster-call`): "Isso. Vamos seguir assim." Vira plano contra Xebec e Gunko com 1 ou 2 de
   Vida, sem carta de proteção no campo do oponente e com o Counter da volta na mão (12000 contra a Gunko, 14000 contra
   o Xebec). Troca o ponto 5 da primeira revisão nesses dois confrontos; nos outros, ele continua valendo.
3. **[Trigger] do Spandam de 1 e do Fukurou** (`trigger-spandam-de-1`): "Não, pois o Spandam é tech exatamente pra você
   utilizar o trigger que melhor convir naquele momento. Sim, ativa o trigger com o Fukurou também." Os dois se aceitam.
   Troca a parte do ponto 4 da primeira revisão que mandava recusar o [Trigger] das cartas de Counter +2000 (as duas
   cartas de Counter +2000 com [Trigger] são essas); continua valendo recusar o dos buscadores e o caso raro do Rob
   Lucci.
4. **Mulligan sem Pudding** (`mulligan-sem-pudding`): "Isso." Fica a mão com uma carta "CP" para o Líder e a Kalifa (em
   segundo) ou o Kaku (começando); troca-se só a mão de cartas de custo 7 ou mais, Vice-Almirantes e Buster Call. Fecha
   o ponto 7 da primeira revisão.
5. **Ordem do descarte** (`descarte-ordem`): "Pode seguir essa recomendação aí mesmo. Segurar Kalifa e descartar
   primeiramente as cartas repetidas de custo alto. Buster call normalmente é descartado como primeiras escolhas."
   Completa o ponto 3 da primeira revisão, que continua valendo por confronto.
6. **Lista** (`lista-tech`): "Vale colocar como melhor lista e recomendada já que ganhou um regional. E deixar as nossas
   como variantes." A lista de referência passou a ser a campeã do Regional de Tóquio; a média das nossas listas virou
   variante. Troca o ponto 6 da primeira revisão. A resposta não comenta a tabela de tech.
7. **Buggy** (`matchups-buggy`): "Queimar vida com Lucci." A pergunta sobre começar ou ir em segundo contra ele não foi
   respondida: o guia continua com "em segundo" e marca o trecho como em aberto.
8. **Sabo** (`matchups-sabo`): "Isso. tudo vai depender de quão cheio o descarte do oponente está." Não bater na Vida
   até ter o campo e ganhar Vida todo turno; com o Zoro em campo, aceitar ou não os [Trigger] de remoção depende de
   quantas cartas ele tem no lixo.

Não houve observações além das respostas. Os trechos que o rascunho marcava para conferir e que não viraram pergunta
seguem como estavam, com a marca **(em aberto)**: quando baixar o Rob Lucci de 8, os conselhos sobre o Enel e a leitura
do confronto com o Karoo. As outras notas de confronto que nenhuma das duas revisões comentou seguem como leitura do
rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida (e qual [Trigger] foi
recusado), e com quanta Vida o Buster Call foi jogado. Nenhum número da amostra é da lista de referência: os nossos
jogadores usavam a variante da média.
