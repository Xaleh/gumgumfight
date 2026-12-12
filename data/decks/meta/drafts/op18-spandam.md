# Spandam Preto/Amarelo (OP18): a lista e como jogar

**O Spandam controla o jogo pela Vida: o Líder (5000 de poder, 4 de Vida) troca o próprio ataque por Vida.** Quase
toda carta do deck tem [Trigger] ou mexe na Vida, e tomar dano faz parte do plano. Os jogos são longos: 189 dos 366
turnos gravados foram com 10 DON!!. O fim de jogo é o Teach de 8, o Rob Lucci de 8 e, só quando não há mais volta, o
Buster Call.

> **Rascunho para revisão (12/12/2026).** Piloto de pesquisa externa em cima do guia revisado em 04/12/2026. A
> pergunta do piloto: o que os guias, vídeos, fóruns e estatísticas de fora acrescentam ao que os nossos torneios
> mostraram? Foram lidas cerca de 40 fontes (vídeos de lista com jogos, artigos japoneses, tópicos de fórum, três
> sites de estatística e guias escritos do lado do oponente); a tabela está em "Fontes externas", no fim. Como ler
> as marcas: **(revisão)** é decisão sua de 04/12 e continua valendo como regra; **(externo: SIGLA)** é ponto que
> veio de fora, com a sigla da fonte; **(pelo texto da carta)** é dedução conferida no texto da carta, sem jogo
> por trás; **(ponto a conferir)** é onde uma fonte de fora discorda da revisão ou propõe regra nova, e a regra
> da revisão fica até você decidir. Os números sem marca são os dos nossos torneios (pacote `2026-12-04`, 51
> jogos); todo número de fora leva a fonte e a amostra. Nenhuma fonte de fora foi jogada por nós: são relatos e
> estatísticas dos outros. As fichas por confronto, a síntese por capítulo e as notas de cada fonte estão em
> `docs/pesquisa-externa/op18-spandam/`. A lista (`op18-spandam.json`) e o perfil do bot
> (`op18-spandam.profile.json`) **não mudam** com este rascunho; só mudam depois da sua revisão. As oito perguntas
> cobrem as divergências que mais mexem no texto; os outros trechos marcados **(ponto a conferir)** podem ser
> respondidos no campo de observações.

## Versão curta

- Vá em segundo: as melhores jogadas do deck são de custo par e cabem com a habilidade do Líder no mesmo turno, e em
  segundo o deck já faz uma Vida no primeiro turno.
- No mulligan, a mão com a Pudding fica. Sem ela, depende do confronto, e o guia ainda não tem regra.
- O Líder geralmente só ataca quando é para fechar o jogo; no resto do tempo, vira para ganhar Vida.
- Tomar dano faz parte do plano: aceite o [Trigger] de quase tudo e recuse o das cartas de Counter +2000 e dos
  buscadores.
- O descarte do Líder depende do confronto: contra o Luffy verde a Kalifa não sai; contra os amarelos, o
  Rob Lucci de 8 não sai.
- Feche com o Teach de 8 e o Rob Lucci de 8. O Buster Call é só para quando não há mais volta contra o campo do
  oponente.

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
- **O que as listas de fora fazem diferente**: a campeã do Regional de Tóquio (12-0) tira Funkfreed, Blueno,
  Borsalino e Fukurou, põe 4 Ahiru e o pacote Big Mom (4 Sweet 3 Generals, 3 Charlotte Linlin) e mantém o Buster
  Call (externo: SAKA, NOZ). A de Alicante (7-3 e 7-2) vai na mesma linha, com Baby 5 (OP12-112) e sem Borsalino
  (externo: ALI). A versão sem Buster Call troca os Vice-Almirantes por Zehahahahaha!, 4 Teach de 8, Baby 5 e
  Roronoa Zoro (externo: PAW1). Sweet 3 Generals está em 12 de 14 listas de torneio (externo: OPD); no simulador, o
  pacote do Buster Call fez 53% de 1.685 jogos e as listas sem ele, 51% de 1.326 (externo: WEBSIM).

**Tech por confronto** (cartas de fora da lista que as fontes indicam):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Sweet 3 Generals | OP17-114 | No seu turno, por 2 DON!! a mais: compra 1, +1 Vida e −3000 em até 2 Personagens. Dá Vida sem gastar "CP" da mão | Xebec, Buggy, Enel | SAKA, ALI, WAP, AKE, PAW2 |
| Ahiru | EB05-051 | Vira Personagem de custo até a soma das duas Vidas; o [Trigger] joga a própria carta | Carta de proteção (Kyo (OP17-045), Zoro): Xebec, Sabo, espelho | SAKA, WAP, ALI, PAW2, PORTAL |
| Charlotte Linlin | OP17-112 | No seu turno, os seus Personagens de 4000 com [Trigger] batem de 8000; ao entrar, compra 1 e +1 Vida | Gunko (parede de Blockers), Xebec, Sabo | SAKA, ALI, WAP, PAW2 |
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
| Lilith | OP13-113 | Busca carta com [Trigger]; não acha Buster Call nem Vice-Almirante | Geral, no lugar de Blueno ou Funkfreed | WAP, PROS |
| Kumadori | OP18-101 | Atacante de 6000 por 4 DON!!, sem Counter. É "CP" | Geral: falta atacante de custo 4 e 5 | PROB, HOWG; WEBSIM (59% dos jogos) |

## Começo de jogo: ir em segundo e abrir com a Pudding

**Vá em segundo** (revisão). Não só porque as melhores jogadas do deck são de custo par, o que deixa fazer a jogada e
a habilidade do Líder no mesmo turno, mas porque em segundo o deck já sai fazendo uma Vida no primeiro turno. A
revisão não citou exceção por confronto. Na amostra, em segundo o deck fez 17-10; começando, 12-12. Quem ganhou a
escolha foi em segundo em 16 de 25 vezes. No simulador, quem ganhou o sorteio venceu 55% de 1.463 jogos, contra 48%
de 1.403 (externo: WEBSIM). Contra o Buggy, dois jogadores preferem começar, e a estatística não decide: 24% de 127
jogos ganhando o sorteio, 19% de 112 perdendo (externo: WAP, AKE, WEBSIM) (ponto a conferir).

> **Tem Pudding, a mão fica.** A Charlotte Pudding segura a mão (revisão: "de um modo geral, tem Pudding, pode
> ficar"). Sem a Pudding, depende do que é bom naquele confronto, e a revisão diz que ainda não sabe o suficiente para
> opinar. As fontes costumam ficar com a mão que tem uma carta "CP" para o Líder e a Kalifa (em segundo) ou o Kaku
> (começando), e trocam a mão só de cartas altas, Vice-Almirantes e Buster Call (externo: PORTAL, WAP, KUZ) (ponto a
> conferir).

Na amostra, trocaram a mão em 27 dos 51 jogos; quem trocou venceu 17 de 27, quem manteve venceu 12 de 24. **Trocaram
mão pesada sem carta de custo 3**: as mãos mantidas tinham, em média, 0,8 carta de custo 3 e 2,4 de custo 5 ou mais;
as trocadas, 0,3 e 3,3. No simulador, os melhores ficaram com 82% das 73 mãos com Pudding (externo: WEBSIM).

- **Em segundo, 2 DON!!: a habilidade do Líder**, mesmo com Blueno ou Funkfreed na mão (externo: VV, AKE, BANDAI,
  YUYU; WEBSIM, 78% dos 128 jogos dos melhores). Blueno mais Funkfreed gastam os 2 DON!! e não sobra para a Vida.
- **Pudding** (descarta 1 carta com [Trigger]: compra 3) é a jogada dos primeiros turnos: saiu em 12 dos 24
  turnos de 3 DON!! e em 16 dos 27 de 4.
- **Blueno** (olha 4, pega uma carta "CP") pegou Kalifa (19), Kaku (14), Jabra (13) e Spandam de 1 (12). Começando,
  é a jogada do turno de 1 DON!! (externo: TRADE, VV, WAP).
- **Funkfreed** (descarta 1 "CP": compra 2; virado, dá +1000 a um Spandam) foi ativado 27 vezes, 26 no Líder.
- **O turno de 5 DON!!** é de quem começa: baixe a Pudding e depois ative o Líder, nessa ordem, para o Líder
  descartar o que sobrou das 3 cartas compradas (externo: ALI, VV, WAP, HOWG). Com uma só Pudding na mão, o jogador
  do Regional de Alicante a guarda para esse turno e ativa o Líder no de 3 (externo: ALI). Sem Pudding, é o turno em
  que o DON!! vai para o Líder ou para a habilidade dele **(leitura)**: não baixaram nada em 11 de 24 turnos, e o
  DON!! anexado médio sobe para 2,5.

## Meio de jogo: a habilidade do Líder e o que plantar na Vida

A habilidade do Líder: "[Activate: Main] Vire 2 DON!! e este Líder e descarte 1 carta de tipo "CP" da mão: ponha a
carta do topo do deck no topo da Vida." **Ela custa o ataque do Líder**: ele vira para ativar. Decida no começo do
turno e, se for ativar, ative antes de atacar: o Líder precisa estar em pé, e um [Trigger] do oponente pode virá-lo
no meio dos seus ataques (externo: NOZ, WAP, PROB, TRADE).

> **O Líder só ataca para fechar.** O Líder geralmente só ataca quando está mais para fechar o jogo; no resto do
> tempo, vira para ganhar Vida (revisão). É o contrário do que o rascunho leu nos números. As fontes se dividem: o
> jogador do Regional de Alicante ativa em todo turno possível (externo: ALI, AKE, PAW1); o campeão do Regional de
> Tóquio diz que contra deck que se fecha se ativa à vontade, mas contra deck em que é preciso bater a Vida a mais
> equivale a dar 1 carta ao oponente e jogar 2 DON!! atrás (externo: SAKA) (ponto a conferir).

Os números que o rascunho leu: na amostra, a habilidade foi ativada 177 vezes e o Líder atacou 182 vezes. Por turno do
registro, a habilidade saiu em 21% a 42% dos turnos até o T10 e em 50% a 71% do T11 ao T17 (16 de 23 no T11, 14 de 25
no T12): no começo o Líder mais atacou do que ativou; no fim, mais ativou do que atacou. A defesa chegou a ser
registrada com 8 de Vida. No simulador, em segundo, os melhores atacam com o Líder em 64% dos turnos de 4 DON!! e
66% dos de 6 (externo: WEBSIM, 128 jogos).

- **Kalifa** e **Kaku** põem uma carta "CP" da mão na Vida, no topo ou no fundo, virada para cima; a Kalifa compra 1
  antes. A Kalifa foi a carta que mais saiu nos turnos de 6 DON!! (9) e de 7 DON!! (12); o Kaku saiu 6 vezes no de 7.
- **Teach de 8** olha 3 cartas do topo do deck e põe 1 no topo da Vida, "CP" ou não: escolha o [Trigger] que o campo
  pede (externo: TCGP, AKE, RED).
- **Jabra**, ao sofrer K.O., põe 1 carta do topo na sua Vida e descarta 1 da Vida do oponente. Saiu 8 vezes no
  turno de 6 DON!!; costuma entrar quando a Kalifa não veio (externo: WAP, HOWG).
- **Rob Lucci de 8** descarta 1 da Vida do oponente ao entrar e ao sofrer K.O., sem [Trigger] e sem dar a carta a
  ele. Foi a carta que mais saiu no turno de 8 DON!! (7), como no simulador (externo: WEBSIM, 33% desses turnos);
  começando, sai no de 9. O jogador do Regional de Alicante quase nunca o baixa: "todo Personagem que você joga
  precisa curar você" (externo: ALI) (ponto a conferir).
- **O que plantar** depende do campo do oponente: contra uma peça de custo 8 ou menos, Jabra, Kaku ou Rob Lucci de
  8, que mandam para o fundo do deck; contra a carta de proteção ou um atacante a parar, Kalifa ou Iron Body Empty
  Tree, que viram (externo: NOZ, PORTAL, KUZ, ALI). Contra atacante de custo 6 ou menos, costuma ser o Fukurou
  (externo: NOZ, TRADE). Só carta "CP" é plantada por Kalifa e Kaku e paga o Líder.
- **Spandam de 1** na Vida deixa escolher na hora qual [Trigger] da mão usar; guarde um Jabra, Kaku ou Rob Lucci de 8
  para ele copiar (externo: VV, AKE, KUZ, WAP).
- **No topo, quase sempre**: o [Trigger] sai no próximo golpe e o oponente tem de pensar na ordem dos ataques
  (externo: KUZ, AKE, TCGP, TRADE). Um autor japonês sem resultado declarado sugere o fundo para a carta de que se
  precisa depois, quando o oponente repete ataques grandes numa Vida baixa (externo: NOZ).
- **Ative o Líder antes de plantar**, para a carta escolhida por Kalifa, Kaku ou Teach de 8 ficar por cima da carta
  cega do Líder (externo: WAP, AKE, PROB, PAW1). **Contra Banish, inverta**: plante antes e ative depois, para a
  carta cega cobrir a carta boa e o oponente gastar um ataque antes de chegar nela. É a regra de um jogador de
  torneios de loja (externo: PAW2).

## Fim de jogo: Teach de 8, Rob Lucci de 8 e o Buster Call

O fim de jogo é o Teach de 8, o Lucci e o Buster Call. No turno de 10 DON!!, o que mais jogaram foi Teach de 8 (32),
Borsalino (29), Rob Lucci de 8 (20) e Kalifa (16), com 2,2 ataques por turno. Uma carta de custo 8 e a habilidade do
Líder cabem no mesmo turno: Teach de 8 mais Líder são duas Vidas (externo: PROS, PORTAL, PROB, HOWG, WAP).

- **Teach de 8** (10000; olha 3 e põe 1 na Vida) aparece no turno de 8 DON!! (3) e é a carta que mais saiu no de 9 (6).
- **Buster Call** descarta a Vida inteira. Saiu 11 vezes na amostra, sempre com 10 DON!!; os Vice-Almirantes
  escolhidos foram os cinco, quase sempre todos (de 8 a 10 escolhas de cada um). A amostra não mede com quanta Vida
  ele foi jogado; no simulador, 374 de 430 usos foram com 1 ou 2 de Vida (externo: WEBSIM).
- **As regras**: com 0 de Vida ele não faz nada (Q&A oficial Q1539). Não é K.O.: não ativa Jabra nem Rob Lucci de 8.
  A sua Vida descartada não ativa [Trigger]. Os Vice-Almirantes vêm só do deck ou do lixo: o que está na mão não
  entra, então gaste-o cedo como Counter. Só o Momonga ataca no turno (externo: NOZ, PORTAL, AKE, KUZ).
- **Antes de usar, confira**: 1 de Vida ou mais; se há carta de proteção no campo dele (Zoro, Kyo, Crocodile & Mihawk
  (ST25-003)), que salva os Personagens dele (externo: PAW2, WAP, HOWG, KUZ); o Counter na mão para o que passa pelo
  Yamakaji, 12000 contra a Gunko e 14000 contra o Xebec (externo: ALI); e o turno seguinte, em que Borsalino mais o
  Líder levam de volta a 2 de Vida (externo: KUZ).

> **Buster Call só quando não há mais volta.** O Buster Call é só para quando não há mais volta contra o que o
> oponente tem em campo (revisão). O jogador do Regional de Alicante e um jogador japonês com títulos de Flagship o
> usam como plano contra Xebec, Gunko e campos de custo 9 (externo: ALI, WAP) (ponto a conferir).

## Plano de turnos para treinar

A sequência é a de quem vai em segundo (2, 4, 6, 8 e 10 DON!!); cada passo diz o que muda para quem começa.

1. **2 DON!! (em segundo): a primeira Vida.** Em segundo, o deck já sai fazendo uma Vida no primeiro turno: ative o
   Líder, descartando 1 carta "CP", e ponha a carta do topo do deck no topo da Vida. Começando, o turno de 1 DON!! é
   do Blueno (externo: TRADE, VV, WAP).
2. **3 e 4 DON!!: Pudding.** Descarte 1 carta com [Trigger] e compre 3. Com 4 DON!!, o Blueno e o Funkfreed também
   saíram. Começando com uma só Pudding, guarde-a para o turno de 5 e ative o Líder no de 3 (externo: ALI).
3. **5 DON!!: o turno do Líder.** Funkfreed, Blueno ou Pudding, se tiver; o DON!! vai para o Líder ou para a
   habilidade dele **(leitura)**. É turno de quem começa: com Pudding na mão, baixe a Pudding e depois ative o Líder
   (externo: ALI, VV, WAP, HOWG).
4. **6 DON!!: Kalifa ou Jabra.** A Kalifa põe uma carta "CP" da mão na Vida, virada para cima; o Jabra entra quando
   ela não veio. Quem começa não tem este turno: passa do de 5 para o de 7.
5. **7 DON!!: Kalifa ou Kaku.** Os dois põem uma carta "CP" da mão na Vida. Começando, é o turno do Kaku (externo:
   TRADE, WAP, HOWG; WEBSIM, Kaku em 41% e Kalifa em 23% desses turnos).
6. **8 e 9 DON!!: Rob Lucci de 8 ou Teach de 8.** O Lucci descarta 1 da Vida do oponente ao entrar; o Teach olha 3 e
   põe 1 na Vida. Começando, com 9 DON!!, costuma render mais o Kaku com a habilidade do Líder (externo: ALI, WAP).
7. **10 DON!!: Teach de 8, Borsalino ou Rob Lucci de 8.** O Líder vira para ganhar Vida e só ataca para fechar o jogo.
   O Buster Call fica para quando não há mais volta contra o campo do oponente.

## Ataque: Vida ou Personagens

A maior parte dos ataques vai no Líder do oponente: no total, 467 ataques no Líder e 136 em Personagens (23% em
Personagens).

- **Personagem, no meio do jogo**: bate em Personagem com o oponente em 4 ou 3 de Vida (93 dos 315 ataques, 30%); cai
  para 9 de 117 com o oponente em 1 ou 0.
- **Alvos**: Crocodile & Mihawk (10), Cavendish (8), Bonney de 5 (8), Stussy de 3 (7), Captain John (5), Koby (5).
- **Atacantes**: Líder 182, Teach de 8 63, Pudding 56, Kalifa 52, Rob Lucci de 8 50, Jabra 33, Kaku 27, Blueno 22.
  O Jabra costuma atacar primeiro, porque rende se sofrer K.O., e a Kalifa fica em pé (externo: PROB, VV).
- **Carta de proteção**: vire-a com o [Trigger] de Kalifa, Fukurou ou Iron Body Empty Tree e bata nela; depois os
  [Trigger] de fundo do deck passam (externo: PAW2, ALI, WAP, KUZ, HOWG).
- **Quando não bater na Vida**: contra Sabo e Enel, um jogador de torneios de loja só bate nela depois de ter o campo
  (externo: PAW2). Mas quem só ganha Vida não gasta os recursos do oponente (externo: KUZ, WAP, HOWG).
- **No espelho**, ataque antes de baixar o Personagem do turno, para ele não ir ao fundo do deck por um [Trigger]
  (externo: HOWG, PAW2, KUZ).
- **Sweet 3 Generals** (nas listas que usam): −3000 em até 2; alvos Kaido de 10, Shamrock, Killingham, Crocodile &
  Mihawk.

## Defesa: Counter, bloqueio e Trigger

**Tomar dano faz parte do plano**: com 5 de Vida tomaram 64 de 82 ataques; com 4, 115 de 145; com 3, 128 de 176. O
deck quase não defende com a Vida alta; com 2 de Vida o Counter passa a 55 de 160 e aparecem os bloqueios (11). No
simulador a curva é a mesma: 0,4 e 0,5 carta de Counter por turno do oponente com 5 e 4 de Vida, cerca de 1 com 3 e
1,5 com 2 ou 1 (externo: WEBSIM).

- **Com 1 de Vida ainda tomaram 46 de 75 ataques**: o deck repõe Vida (Líder, Borsalino com 2 de Vida ou menos, Jabra,
  Teach) e conta com o [Trigger] **(leitura)**.
- **Quanto pagar**: defenderam mais os ataques que pediam 1000 ou 2000 (68 de 164 e 50 de 117) do que os que pediam
  3000 (43 de 212) ou 4000 (10 de 54).
- **Com qual carta**: Spandam de 1 (45), Fukurou (34), Pudding (33) e Iron Body Empty Tree (29, +3000 descartando 1)
  foram os Counters mais usados. Com 0 de Vida, saíram 13 Spandam de 1 e 11 Fukurou.
- **Blockers**: Borsalino 31, Yamakaji 3. Contra Líder que não pode ser bloqueado no turno, como o do Buggy com o
  Mr.1 (OP18-047), só o Counter da mão defende (externo: ALI, WAP, KUZ).
- **Proteger Personagem**: o mais protegido foi o Teach de 8 (11 de 20); deixaram morrer Borsalino, Pudding e Funkfreed.
- **Contra Banish** (a Vida atingida vai para o lixo, sem [Trigger]): defenda com Counter e Blocker os ataques com
  Banish e tome na Vida os normais (externo: WAP, HOWG, PROS, PORTAL). Contra a Gunko, mande o Shamrock (OP18-119)
  para o fundo do deck em vez de dar K.O. nele (externo: WEBSIM, 52% de 196 jogos assim, 18% de 28 com K.O.).

O [Trigger] é a parte mais importante deste deck e a que o arquivo menos mostra. Cartas da lista média com [Trigger]:
Teach de 8 (3), Pudding (4), Kaku (4), Kalifa (4), Jabra (4), Spandam de 1 (4), Fukurou (4), Blueno (4),
Rob Lucci de 8 (4), Iron Body Empty Tree (2). Na amostra, a pergunta da carta da Vida apareceu 444 vezes e a resposta
foi "sim" em 279 (63%). O arquivo não registra qual carta saiu da Vida, nem quais foram os 165 [Trigger] recusados.

> **O que recusar na Vida.** Fora o [Trigger] das cartas de Counter +2000 e dos buscadores, geralmente se aceita todo
> o resto (revisão). Outro caso, raro: no turno de 10 DON!! sem um Rob Lucci na mão, o [Trigger] de um Lucci sem alvo
> bom se recusa, para ficar com ele e ter o que jogar. As fontes tratam o [Trigger] do Spandam de 1 como peça central
> do deck e plantam o Fukurou de propósito contra custo 6 ou menos (externo: PORTAL, VV, AKE, NOZ, TRADE) (ponto a
> conferir).

- **Spandam de 1**: o [Trigger] revela uma carta "CP" da mão, que não seja Spandam, e usa o [Trigger] dela. A carta
  revelada volta para a mão; só o Spandam vai para o lixo (Q&A oficial Q1537). O Teach de 8 não é "CP" e não serve.
  Com Jabra, Kaku ou Rob Lucci de 8 na mão, ele manda um custo 8 para o fundo do deck e a carta continua com você
  (externo: NOZ, HOWG, KUZ, WAP).
- **Teach de 8**: o [Trigger] anula um Personagem e depois dá K.O. em custo 5 ou menos; anula a carta de proteção e
  a tira do campo (externo: ALI, AKE, PAW2, RED).

## Detalhes que decidem

- **O descarte do Líder depende do confronto** (revisão): contra o Luffy verde, a Kalifa é a peça mais importante (o
  [Trigger] dela pode virar o Líder) e não sai; contra os amarelos, o Rob Lucci de 8 não sai (o [On Play] manda uma
  carta da Vida do oponente para o lixo). A revisão não deu uma ordem geral. As fontes descartam primeiro a cópia
  repetida de Jabra, Kaku e Rob Lucci de 8, depois a carta que não serve no confronto, inclusive o Buster Call, e
  guardam a Kalifa do próximo turno (externo: YUYU, VV, PROB, KUZ, WEBSIM) (ponto a conferir).
- **O que o Líder descartou na amostra** (173 escolhas depois de ativar): Kaku (37), Jabra (31), Rob Lucci de 8 (27),
  Kalifa (13), Buster Call (11), Iron Body Empty Tree (11), Spandam de 1 (10), Blueno (9).
- **Os outros descartes**: Charlotte Pudding (1 carta com [Trigger] para comprar 3), Funkfreed (1 "CP" para comprar 2)
  e Iron Body Empty Tree (1 carta para +3000). O arquivo não separa esses descartes. Funkfreed, Borsalino,
  Vice-Almirante e Buster Call não têm [Trigger] e não pagam a Pudding (pelo texto da carta).
- **Regras e erros comuns**: atacou com o Líder, perdeu a habilidade no turno. O efeito de K.O. de Jabra e Rob Lucci
  de 8 não ativa se eles vão para o fundo do deck, como faz o Buggy de 10 (OP09-051), ou saem pelo Buster Call. O
  [Trigger] de fundo do deck não diz "do oponente": dá para acertar um Personagem seu (externo: NOZ, PORTAL, PROB).
- **O que vence este deck**: a carta de proteção contra remoção (Zoro, Kyo, Crocodile & Mihawk), que troca cada
  [Trigger] por um custo; os corpos de custo 9 ou mais, fora do alcance do "custo 8 ou menos"; o Banish, que tira a
  Vida sem [Trigger]; o oponente que não ataca, ou que ataca antes de baixar; e a mão curta, porque cada Vida do
  Líder custa 1 carta, 2 DON!! e o ataque (externo: KUZ, HOWG, WAP, PORTAL, AKE, SAKA, RED).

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

Nos torneios do pacote (vitórias-derrotas): 4-4 contra o espelho, 3-3 contra Law, 1-5 contra Buggy, 2-4
contra Saint Gunko, 3-0 contra Rocks.D.Xebec, 2-1 contra Marshall.D.Teach, 1-1 contra Nico Robin, 1-1 contra
Luffy ST10-002, 2-0 contra Franky, 1-1 contra Lim, 2-0 contra Nami, 1-1 contra Ms. All Sunday, 1-0 contra
Kaido, 1-0 contra Enel, 1-0 contra Edward.Newgate, 1-0 contra Karoo, 1-0 contra Luffy EB02-010, 1-0 contra
Luffy OP18-022, 0-1 contra Perona.

Números de fora: o guia do OPTCG Web Sim (3.010 jogos de 8 a 22/11, antes do banimento de 27/11) fica a até 5 pontos
dos nossos em 12 dos 13 confrontos: Buggy 22% de 249 jogos, Xebec 42% de 359, Gunko 45% de 451, Robin 42% de 129,
Enel 58% de 149, Law 52% de 85, Luffy ST10-002 59% de 172, Ms. All Sunday 61% de 131, Franky 67% de 102, Luffy
OP18-022 73% de 107, Luffy OP13-001 77% de 168, Luffy & Ace 83% de 75 (externo: WEBSIM). Destoa o Sabo: 40% de 98
jogos lá, e 26,6% na matriz do opdecks, que não publica os jogos por confronto (externo: WEBSIM, OPD). Em torneio o
Buggy é ainda pior: 4% de 24 partidas e 1-10 em torneios online (externo: OPGG, SHO).

Como jogar:

- **Sabo OP13-004 (16%, 69 jogos)**: o Roronoa Zoro (OP17-095) salva da remoção qualquer Personagem dele por 3 cartas do
  lixo, sem limite por turno, e o Loki (OP17-119) fica com custo 18, fora do alcance dos [Trigger] de Jabra, Kaku e Rob
  Lucci de 8 (pelo texto da carta). Fique de olho nos [Trigger] que viram (Kalifa, Fukurou, Iron Body Empty Tree), para
  virar a carta que protege de remoção e bater nela (revisão). Um jogador de simulador manda não bater na Vida até ter
  mesa, curar todo turno e usar Buster Call só sem Zoro em campo (externo: PAW2). O [Trigger] do Teach de 8 costuma
  decidir: anula o Zoro e dá K.O. nele (externo: PAW2, NIGHT). Com o Zoro em campo ele guarda os [Trigger] de remoção;
  numa partida gravada do lado do Sabo, gastá-los esvaziou o lixo dele e o Zoro saiu (externo: PAW2, NIGHT) (ponto a
  conferir). Com Ahiru (EB05-051) na lista, ela vira o Zoro.
- **Buggy OP09-042 (21%, 237 jogos)**: o Crocodile & Mihawk (ST25-003) salva um Personagem dele da remoção por 1 carta
  da mão, uma vez por turno por cópia; com dois em campo, as fontes dão o jogo por perdido (externo: ACRE, VV, RED). A
  Alvida (EB05-021) e o Buggy de 10 (OP09-051) escapam dos [Trigger] pelo custo (externo: PROS, PORTAL). Aceite o
  [Trigger] sem medo de ele negar: a proteção custa carta da mão (revisão), e a segunda remoção do turno passa (pelo
  texto da carta). Guarde Counter para o Líder dele, que o Mr.1 (OP18-047) deixa sem bloqueio, como faz o jogador do
  Regional de Alicante (externo: ALI). Quem começa: em segundo (revisão); dois jogadores preferem começar e a
  estatística não decide (externo: WAP, AKE, WEBSIM) (ponto a conferir). Um vídeo manda queimar a Vida dele cedo com os
  Rob Lucci de 8; outro, só pressionar mesa e mão (externo: VV, AKE) (ponto a conferir). Com Sweet 3 Generals (OP17-114)
  na lista, a redução de poder pega os corpos de que ele precisa.
- **Rocks.D.Xebec OP17-039 (39%, 385 jogos)**: o Kyo (OP17-045) salva da remoção qualquer Personagem dele por 2 cartas
  da mão, sem limite por turno, e o Rocks.D.Xebec de 10 (OP17-118) escapa dos [Trigger] pelo custo (pelo texto da
  carta). Vá em segundo: no simulador, quem ganhou o sorteio venceu 48% de 181 jogos, e quem perdeu, 37% de 166
  (externo: WEBSIM). Aceite o [Trigger] sem medo de ele negar: cada proteção custa 2 cartas (revisão). Ponha Kalifa ou
  Fukurou na Vida para virar o Kyo e bater nele; costuma abrir caminho para a remoção (externo: ALI, PAW1). O [Trigger]
  do Teach de 8 anula o Kyo e dá K.O. nele (pelo texto da carta). Buster Call: só quando não há mais volta (revisão); o
  jogador do Regional de Alicante usa como plano e guarda 14000 de Counter para a volta, e a estatística não vê
  diferença entre usar e não usar (externo: ALI, WEBSIM) (ponto a conferir). Com Sweet 3 Generals ou Ahiru na lista, as
  duas costumam pesar (externo: ALI, WAP).
- **Saint Gunko OP18-060 (44%, 332 jogos)**: o Cerberus (OP18-085) dá [Banish] ao Saint Shamrock (OP18-119), que tira
  sem [Trigger] a carta que você plantou na Vida, e o Shamrock volta do lixo quando sofre K.O., por 1 carta da mão (pelo
  texto da carta). Vá em segundo: no simulador, quem ganhou o sorteio venceu 52% de 231 jogos, e quem perdeu, 38% de 196
  (externo: WEBSIM). Mande o Shamrock para o fundo do deck em vez de dar K.O.: 52% de 196 jogos contra 18% de 28
  (externo: WEBSIM, WAP). Cubra a carta plantada com outra e defenda com mão e Blocker os ataques com Banish (externo:
  PAW2, WAP). Um jogador de simulador cura todo turno e baixa a Kalifa em 6 DON!! (externo: PAW1). Buster Call: só
  quando não há mais volta (revisão); o jogador do Regional de Alicante atira no segundo Shamrock e guarda Counter para
  12000, e um campeão de Regional de Gunko joga para forçá-lo (externo: ALI, ZAN) (ponto a conferir). Com Teach de 10
  (P-100) na lista, ele anula os Blockers (externo: PAW2).
- **Nico Robin EB05-010 (46%, 102 jogos)**: o Líder dela ganha 1 Vida, uma vez por turno, quando um Personagem "Wisdom"
  sem [Blocker] dela sofre K.O.; fundo do deck não dá a cura (pelo texto da carta; externo: MEZZO). Prefira os [Trigger]
  de Jabra, Kaku e Rob Lucci de 8, e o Rob Lucci de 8 não sai no descarte contra amarelo (revisão). Ela bate três vezes
  por turno desde cedo; numa partida gravada, tirar logo os corpos pequenos e baixar a Kalifa em 6 DON!! segurou o
  começo, e o jogador não usaria Buster Call contra a versão com Shanks (OP17-022) (externo: PAW1).
- **Espelho (50%, 120 jogos)**: o que você baixa vai para o fundo do deck com os [Trigger] dele: ataque antes de baixar
  Personagem (externo: HOWG, PAW2, KUZ). Um jogador de simulador ataca com a Pudding para tirar os [Trigger] dele antes
  de baixar Jabra ou Teach de 8, e não desce de 3 de Vida (externo: KUZ). O Rob Lucci de 8 não sai no descarte contra
  amarelo (revisão). Levar o oponente a 0 de Vida impede o Buster Call dele (externo: KUZ, NOZ). Com Roronoa Zoro na
  lista, ele costuma ajudar (externo: PAW1, RED).
- **Enel OP15-058 (55%, 179 jogos)**: levemente favorável; 1-0 na amostra. Os conselhos externos (não atacar a Vida dele
  até limpar a mesa) são do Enel amarelo (OP05-098), não do OP15-058 da tabela, que na nossa base é roxo; sobre o roxo,
  só uma página de loja: equilibrado (externo: PAW2, RUSH) (ponto a conferir).
- **Law OP14-001 (57%, 110 jogos)**: favorável no global; 3-3 na amostra. O guia do Law registra que os jogadores de Law
  correm na Vida contra este deck (leitura). As fontes externas não cobrem o confronto.
- **Luffy ST10-002 (58%, 211 jogos)**: o Luffy de 10 (OP05-119) dá um turno extra. O jogador do Regional de Alicante não
  usa Buster Call aqui e baixa o Rob Lucci de 8 para queimar a Vida (externo: ALI). Um vencedor de Flagship diz que
  curar rende e manda contar o dano do turno extra (externo: WAP).
- **Ms. All Sunday OP18-041 (66%, 58 jogos)**: os Mr.0 & Ms. All Sunday (OP18-046), de custo 9, ficam fora do alcance
  dos [Trigger]. Um vencedor de Flagship limpou quatro deles com um Buster Call; na volta, o Líder dela ataca a 9000 sem
  bloqueio e a defesa sai só da mão (externo: WAP).
- **Franky OP18-021 (69%, 119 jogos)**: as fontes concordam: ruim para ele (externo: SAKA, ALI, RED). Ele defende com
  Stages, que valem Counter +3000 na mão, e ataca antes de baixar cartas. O plano que costuma valer: alongar o jogo com
  a Vida de Kalifa e Kaku e entrar com os grandes depois que os Stages saírem (externo: PORTAL, SAKA). Se ele baixar a
  Nola (OP15-069), que protege poder-base 7000 ou menos por 1 DON!!, costuma resolver virá-la com o [Trigger] da Kalifa
  ou do Fukurou (externo: KUZ, RED). Buster Call não tira Stage (externo: WAP).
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
(externo: PORTAL, AKE, RUSH, WEBSIM) (ponto a conferir). Contra o Imu OP13-079, com 7 cartas no lixo dele os Cinco
Anciões (St. Jaygarcia Saturn OP13-083 e os outros) não saem por efeito, nem por [Trigger] nem por Buster Call (pelo
texto da carta; externo: AKE). Contra o Marshall.D.Teach OP09-081, o Líder anula os [On Play] e a cura fica só com o
Líder Spandam; 51% de 70 jogos lá fora (externo: AKE, WEBSIM).

## Os números da amostra

As tabelas dos 51 jogos da amostra, para conferir o que o guia diz.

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
- **Por margem pedida**: 1000 em 41% (68 de 164), 2000 em 43% (50 de 117), 3000 em 20% (43 de 212), 4000 em 19%
  (10 de 54), 5000 em 28% (14 de 50), 6000 em 2 de 53.
- **Com qual carta**: Spandam de 1 45 (13 delas com 0 de Vida), Fukurou 34 (11 com 0), Pudding 33,
  Iron Body Empty Tree 29 (+3000 descartando 1), Yamakaji 16, Charlotte Daifuku 15, Kalifa 13.
- **Proteger Personagem**: 44 de 179 ataques a Personagens levaram Counter. O mais protegido foi o Teach de 8
  (11 de 20); Borsalino (5 de 36), Pudding (4 de 27) e Funkfreed (0 de 8) foram deixados morrer.

### Fontes externas

Lidas entre 10 e 12/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa
mais que jogo de simulador, e estatística com amostra declarada pesa mais que opinião. As seções pagas dos artigos
japoneses não foram lidas (onde diz "só a parte aberta").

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
(tradecard.jp, guia do deck), BANDAI (página oficial e Q&A das cartas), YUYU (遊々亭, artigo de lista). Os links e as
notas de cada uma estão em `docs/pesquisa-externa/op18-spandam/notas/`.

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
