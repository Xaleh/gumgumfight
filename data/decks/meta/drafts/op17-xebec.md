# Rocks.D.Xebec Azul (OP17): a lista e como jogar

**O Xebec é um deck de controle pela mão: o Líder ataca em todo turno e descarta para tentar comprar 2, e a mão
que ele repõe é o recurso do deck.** Quase nenhum Personagem tem Counter impresso; a defesa sai da mão, com dois
Eventos de custo 0. Os corpos crescem em ordem até o Xebec de 10, que compra 1 e baixa até 2 Rocks Pirates da mão,
e o jogo é longo: 27 dos 38 jogos da amostra chegaram ao turno 13 ou passaram dele.

> **Rascunho para revisão (14/12/2026).** Pesquisa externa em cima do guia revisado em 03/12/2026 (rascunho de
> 02/12/2026). A pergunta: o que os guias, vídeos, artigos japoneses, sites de estatística e listas vencedoras de fora
> acrescentam ao que o nosso torneio mostrou? Foram lidas 18 fontes: 4 vídeos (a entrevista com o campeão do Regional
> de Pomona, uma entrevista de confrontos e duas do lado do oponente, Franky e Gunko), 7 guias e artigos (dois guias de
> site, um guia de loja com a taxa de uso das listas japonesas, um artigo japonês com cálculo, a lista da primeira
> semana, uma tier list de previsão e a página oficial), 6 sites de estatística e resultados e as listas vencedoras de
> OP18; a tabela está em "Fontes externas", no fim. Como ler as marcas: **(revisão)** é decisão sua de 03/12 e continua
> valendo como regra; **(externo: SIGLA)** é ponto que veio de fora, com a sigla da fonte; **(pelo texto da carta)** é
> dedução conferida no texto da carta, sem jogo por trás; **(ponto a conferir)** é onde uma fonte de fora discorda da
> revisão ou propõe regra nova, e a regra da revisão fica até você decidir; **(leitura)** continua sendo a
> interpretação do rascunho de 02/12 que a revisão não comentou. Os números sem marca são os nossos: os 38 jogos do
> Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores; 10 jogadores com este Líder, o melhor em 8º com 4-1, o deck 16-22
> no torneio), a lista média do pacote do meta de 04/12/2026 e os matchups do TCG Matchmaking, fila "LW Standard
> 1Billion" (últimos 7 dias, jogadores de 1 bilhão ou mais). Todo número de fora leva a fonte e a amostra. Nenhuma
> fonte de fora foi jogada por nós, e a de mais peso do lado do Xebec (VAMP) é do formato anterior ao OP18. A síntese
> por capítulo e por confronto e as notas de cada fonte estão em `docs/pesquisa-externa/op17-xebec/`. A lista
> (`op17-xebec.json`) e o perfil do bot (`op17-xebec.profile.json`) **não mudam** com este rascunho; só mudam depois da
> sua revisão. As oito perguntas cobrem as divergências que mais mexem no texto; os outros trechos marcados **(ponto a
> conferir)** podem ser respondidos no campo de observações.

## Versão curta

- Jogue em segundo na maior parte das vezes. Comece contra o Buggy e contra o Law vermelho.
- Fique com a mão que joga os primeiros turnos: em segundo, Kyo, um Personagem de custo 4 e o Newgate; começando,
  Don Marlon, um Evento de custo 0 e a Linlin. Mão com muito Counter e sem jogada inicial é ruim.
- Ataque com o Líder em todo turno e descarte para tentar comprar 2. Ative o Líder antes do Newgate.
- Ataque a Vida; quem bate em Personagem é o Shiki.
- Defenda desde os 5 de Vida com os Eventos de custo 0: um Evento resolve, dois quase nunca. O Buckin é só
  Counter, nunca vai para a mesa.
- Com 10 DON!!, baixe o Xebec de 10: ele compra 1 e baixa até 2 Rocks Pirates da mão.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 11 listas de Xebec dos torneios Standard encerrados no site, como veio no pacote do meta de
04/12/2026. Cada lista pesa pelas vitórias que fez no torneio (lista sem vitória não entra), e entram as 50
cópias com mais peso. A última coluna é a lista de melhor colocação, a do 8º lugar do Semanal (4-1), que
era a lista de referência do rascunho.

| Qtd | Carta | Número | Custo | Counter | 8º lugar (4-1) |
|---|---|---|---|---|---|
| 3 | Buckin | OP08-051 | 1 | +1000 | 4 |
| 2 | Streusen | OP17-050 | 1 | não tem | não usa |
| 4 | Kyo | OP17-045 | 2 | não tem | 4 |
| 4 | Don Marlon | OP17-052 | 3 | não tem | 4 |
| 4 | Miss Buckingham Stussy | OP17-054 | 3 | não tem | 4 |
| 1 | Boa Hancock | EB05-028 | 4 | +1000 | não usa |
| 2 | Kaido | OP17-042 | 4 | não tem | 4 |
| 2 | Captain John | OP17-044 | 4 | não tem | 2 |
| 4 | Gloriosa | OP17-046 | 4 | não tem | 4 |
| 4 | Charlotte Linlin | OP17-049 | 5 | não tem | 4 |
| 4 | Edward.Newgate | OP17-040 | 6 | não tem | 4 |
| 4 | Shiki | OP17-048 | 7 | não tem | 4 |
| 4 | Rocks.D.Xebec | OP17-118 | 10 | +2000 condicional | 4 |
| 4 | There's No Authority in the World That Lasts Forever!!! | OP17-055 | 0 (Evento) | [Counter] +2000 | 4 |
| 4 | Rocks Pirates | OP17-056 | 0 (Evento) | [Counter] +2000 | 4 |

- **Núcleo** (média pesada de cópias): Stussy, Gloriosa, Linlin, Newgate, Shiki, Xebec de 10 e os dois
  Eventos (4,0 cada), Kyo (3,7) e Don Marlon (3,4). As listas de fora confirmam: as oito primeiras a 4 cópias em
  todas as listas, Kyo e Don Marlon perto de 4 (externo: CRUSH, 3,91 e 3,68 em cerca de 43 listas japonesas; ONEGG,
  4 em 100% de 160 decks).
- **Flex**: Buckin (2,9), Kaido (2,4), Captain John (2,2), Streusen (2,0) e Boa Hancock (0,8). Ficaram de fora
  da média: Jinbe OP14-049, Ganzui, Barbell e o Evento And That's When Somebody Makes Fun of Their Friend's
  Dream!!!!.
- **Da revisão**: a lista varia muito. O **Streusen** ajuda quando o deck tem cartas "não Rocks", para o
  Líder não falhar, mas é a carta mais substituível do deck. A **Boa Hancock** depende do meta: com decks que
  enchem a mão, é sempre uma boa opção; se dá para lidar com o meta sem problema com o tamanho da mão do
  oponente, outras opções podem entrar no lugar. Usar **no máximo 1 de "não Rocks"** (na média, a única carta
  sem o tipo Rocks Pirates é a cópia da Boa Hancock; o Buckin é Former Rocks Pirates). No meta de OP18 talvez
  caiba uma lista só de Rocks, ainda não testada.
- **O Kaido subiu para 3 nas listas de fora** (externo: ONEGG, SHONEN-X, LISTAS): 3 cópias em 96% de 160 decks de
  torneio; Kaido em todas as 13 listas de um cup online de 25/11; 3 nas quatro listas vencedoras de OP18 lidas. No
  Japão a média é 2,56 (externo: CRUSH). O campeão do Regional de Pomona jogou 4 e 0 Captain John: "o Kaido é mais
  impactante que o John", −3000 sem descartar e Blocker de 6000 (externo: VAMP). A nossa média tem 2 **(ponto a
  conferir)**.
- **Captain John varia de 0 a 3** nas listas vencedoras (externo: LISTAS, MX-FORUM); no Japão, 2,87 em 91% das
  listas (externo: CRUSH). **Buckin** a 3 é o que as listas de fora usam (externo: CRUSH, SHONEN-X, LISTAS).
  **Streusen** vai de 0 a 3 (externo: LISTAS), e a **Boa Hancock** é 0 ou 1 (externo: SHONEN-X, 7 de 13 listas
  com 1; CRUSH, 19% das listas japonesas).
- **"Não Rocks": as listas vencedoras de OP18 cumprem o limite da revisão**, e cada uma escolhe uma carta diferente
  (externo: LISTAS, MX-FORUM): a do 2º lugar do Regional de Alicante (29/11, 1.536 jogadores) é **só Rocks**, a
  lista que a revisão ainda não tinha visto testada; a campeã do Regional de Utrecht (06/12, 1.024) usa 1 Jinbe
  (provavelmente o OP14-049; a fonte não dá o número); a campeã de um torneio japonês com 10-0 (12/12) usa 1
  Mr.3 (Galdino) (OP16-056); a campeã do CS de Miyagi (14/11) usa 1 Boa. Só a campeã de Pomona, do formato
  anterior, usa 2 Boa (externo: VAMP). Um autor japonês calcula o custo: com 2 cartas fora do tipo, o Líder acerta
  96% das vezes, e a chance de acertar os 7 ataques de um jogo cai para cerca de 75% (externo: NOTE-Y, cálculo sem
  jogos) **(ponto a conferir)**.
- **Variantes de fora** (o que muda em relação à nossa média):
  - **Utrecht, 1º lugar (06/12/2026)**: −2 Captain John, −1 Boa, +1 Kaido, +1 Streusen, +1 Jinbe (externo:
    MX-FORUM).
  - **Alicante, 2º lugar (29/11/2026)**: −1 Boa, +1 Kaido; só Rocks (externo: LISTAS; a página traz 46 cartas, e
    os 4 There's No Authority foram deduzidos pela contagem de tipos).
  - **TCG Nexus, Japão, 1º lugar com 10-0 (12/12/2026)**: −2 Streusen, −1 Boa, +1 Captain John, +1 Kaido, +1 Mr.3
    (Galdino) (externo: LISTAS).
  - **Pomona, 1º lugar (08/11/2026, formato anterior)**: −2 Captain John, +2 Kaido, +1 Boa, −1 Buckin (externo:
    VAMP, TCGP).
- **Listas de fora que cortam o Don Marlon** (externo: TIER1, YUYU, formato anterior e primeira semana) ou o John e
  a Stussy (externo: NOTE-Y, versão "para começar", um torneio de loja) vão contra 95% das listas japonesas, que
  usam o Don Marlon (externo: CRUSH).

**Tech por confronto** (cartas de fora da lista de referência que as fontes usam; o texto foi conferido):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Jinbe | OP14-049 | Custo 8, 10000. Ao entrar, por 2 DON!!: compra 2 e devolve à mão um Personagem de custo 7 ou menos | A fonte não diz; pelo texto da carta, alcança o custo 7, que a Gloriosa e o Rocks Pirates não pegam | MX-FORUM (Utrecht, 1º); SHONEN-X (2 de 13 listas) |
| Mr.3 (Galdino) | OP16-056 | Counter +1000. [Activate: Main] descartando a si mesmo: compra 2 e um Personagem de custo 9 ou menos não ataca | Metas com muitos corpos difíceis de custo 6 ou 9 (OPDG); pelo texto da carta, alcança a Alvida EB05-021, que a Stussy ao entrar não pega | LISTAS (TCG Nexus, 10-0); OPDG |
| Wang Zhi | OP17-041 | Blocker de 6000; ao entrar, descartando 1, manda para o fundo todos os Personagens de custo base 1 do oponente. É Rocks Pirates | Enel OP15-058 e mesas de custo 1 | CRUSH (16% das listas; carta do mulligan contra o Enel), TIER1, OPDG |
| And That's When Somebody Makes Fun of Their Friend's Dream!!!! | EB02-030 | [Counter] de custo 2: o Personagem que sofreria K.O. em batalha fica, descartando 1. Com o Captain John virado, cada ataque custa 1 carta. Não é Rocks Pirates e o Don Marlon não o traz (custo 2) | Decks que atacam muitas vezes por turno; último recurso | CRUSH (42% das listas), NOTE-Y, TIER1, YUYU, EDO |
| Ganzui | OP17-043 | Custo 5: o Líder fica com 6000 de poder-base até o fim do próximo turno do oponente; troca a remoção por 2 cartas | Luffy OP17-079 (ataques de custo 2 e Loki OP17-119) | NOTE-Y (3 cópias na versão "para começar"); CRUSH (12%) |
| Fullalead | OP17-057 | Palco: no ataque do oponente, virar e descartar 1 dá +1000. O Buckin o substituiu (1 carta em vez de 2 e 1 DON!!) | Quando o oponente mata Linlin e Newgate logo que entram | NOTE-Y, BANDAI |
| Gravity Blade Raging Tiger | OP06-058 | Evento de 7: manda até 2 Personagens de custo 6 ou menos para o fundo | Metas com muitos custo 6 | OPDG; CRUSH (5%) |

## Começo de jogo: em segundo, com a mão mais jogável

**Jogue em segundo, na maior parte das vezes** (revisão): é a melhor curva do deck, onde ele gera mais recursos e
chega mais rápido no Xebec de 10 (o "Boss"). Em alguns confrontos vale **começar**, para tirar a curva do
oponente; depende do rival:

- **Comece** contra o Buggy e contra o Law vermelho. No meta anterior, também contra "melancia miracle" e a Robin
  verde e amarela.
- **Em segundo** no espelho e no geral.

As fontes confirmam o segundo como regra e o espelho em segundo (externo: CRUSH, VAMP, EDO, TIER1). Para começar,
acrescentam o Enel OP15-058, para tirar a curva do Enel de 6 (externo: EDO, TIER1, formato anterior), e o Luffy
OP13-001, quando ele jogava a Bonney (externo: VAMP, antes do banimento de 27/11) **(ponto a conferir)**. Nenhuma
fala do Buggy nem do Law vermelho. **O oponente costuma dar o começo ao Xebec**: quase todos, menos o Kaido
OP17-058, escolhem ir em segundo contra ele (externo: NOTE-Y; GUNKO-M também vai em segundo "por consistência").

Os dados não fecham a questão: no torneio escolheram começar em 12 de 24 vezes; quem começou venceu 13 de 22 e
quem foi em segundo, 3 de 16. No global da temporada é o contrário: 51,3% começando (151.558 jogos) e 54,7% em
segundo (175.885).

**Olhe a curva e fique com a mão mais jogável no início** (revisão). Trocaram a mão em 22 dos 38 jogos; o arquivo
só traz a mão por faixa de custo.

- **Começando**: Don Marlon, um Evento de custo 0 e a Linlin já é uma mão boa. As fontes põem a Linlin como a
  prioridade começando (externo: OPDG) e chamam a mão com a jogada de 3, a Linlin e o Don Marlon com um Evento de
  "quase perfeita" (externo: VAMP).
- **Em segundo**: Kyo, um Personagem de custo 4 e o Newgate é a melhor mão. O Newgate é a prioridade em segundo
  (externo: OPDG); um guia de loja o põe como prioridade máxima em qualquer ordem (externo: CRUSH).
- **Por confronto**: em alguns você quer ver uma carta específica e faz o mulligan atrás dela. A revisão não disse
  quais; as fontes dizem: a **Gloriosa** contra quem tem um custo 5 importante (externo: CRUSH, OPDG, VAMP), o
  **Kyo** contra quem tem muita remoção por efeito (externo: CRUSH) e, com a carta na lista, o Wang Zhi contra o
  Enel (externo: CRUSH). A Stussy é quase sempre útil, mas várias cópias travam, e o Streusen não vale mulligan
  (externo: OPDG) **(ponto a conferir)**.

> **Mão que joga os primeiros turnos fica.** Mão com muito Counter e sem jogada inicial é ruim. Mão que joga os
> primeiros turnos, mesmo sem jogada de fim de jogo, é jogável: o deck compra muito e chega nas jogadas.

Nos primeiros turnos, baixe um corpo de custo baixo:

- **Kyo** é a jogada do turno de 3 DON!! (11 de 22). O Kyo de 4000 ataca com DON!! desde cedo. Ele protege o campo
  da remoção por efeito (externo: CRUSH, BANDAI, VAMP). Um guia da primeira semana manda não atacar com o Kyo, para
  não perdê-lo antes do fim (externo: YUYU); o campeão de Pomona diz que ele costuma atacar de 5000 (externo: VAMP),
  como na amostra.
- **Stussy** (5) e **Don Marlon** (4) são as outras jogadas de 3 DON!!.
- **Don Marlon** é a jogada de 4 DON!! de quem joga em segundo (5 de 16). Ele recuperou do lixo o Evento There's
  No Authority 12 vezes e o Evento Rocks Pirates 4. Com um Evento de custo 0, ele é "o combo" do segundo turno
  (externo: VAMP): ataque com o Líder descartando o Evento e baixe o Don Marlon para trazê-lo de volta; assim o
  Líder roda sem perder o Evento (externo: OPDG).
- **Gloriosa**, **Kaido** e **Captain John** são as outras jogadas de 4 DON!!.
- **Começando, a Linlin no turno de 5 DON!! decide** (externo: NOTE-Y, TIER1). Com só 4 cartas de custo 5, cerca
  de 1 jogo em 6 não tem custo 5 nesse turno (externo: NOTE-Y, cálculo).

## Meio de jogo: o Líder repõe a mão

**Ataque com o Líder em todo turno e descarte para tentar comprar 2.** Foi assim em 213 de 219 ataques do Líder
(97%), no começo, no meio e no fim, com a mão cheia ou com 3 cartas ou menos (27 de 28). A mão é o recurso, e o
Líder a repõe. As fontes dizem o mesmo: "sempre ataque com o Líder" (externo: EDO, VAMP, CRUSH). Um efeito do Líder
que falha custa 2 cartas: a descartada e a compra que não vem (externo: VAMP, NOTE-Y).

> **Líder antes do Newgate.** Ative primeiro o efeito do Líder, para ver o que comprou, e só depois o do Newgate
> (+3000 no Líder descartando 1): sabendo o que comprou, escolhe-se melhor o que descartar. Se o efeito do Líder
> falhar, você pode escolher não descartar com o Newgate, para não perder recurso (revisão).

**Não descarte só porque pode** (externo: VAMP, NOTE-Y, OPDG) **(ponto a conferir)**. Para o campeão de Pomona, "o
maior erro é descartar cartas de graça" com o Shiki e o Newgate; o Newgate "é armadilha" quando se descarta por 8000
no ataque do Líder sem precisar (externo: VAMP). Um autor japonês faz a conta: num jogo de 8 turnos há umas 23
chances de descarte (Linlin, Newgate, Shiki) para umas 10 cartas sem Counter a gastar; Newgate e Shiki usados no seu
turno e no do oponente gastam 4 cartas, e o turno repõe 2 (externo: NOTE-Y, cálculo). A revisão só fala do caso em
que o Líder falha.

Os corpos crescem em ordem: Kyo (2), Don Marlon ou Stussy (3), Linlin (5), Newgate (6) e Shiki (7).

- **Linlin** é a jogada de 5 DON!! (12 de 22); a outra é a Gloriosa (5). O oponente quase sempre escolhe deixar você
  comprar 2 (externo: TIER1, YUYU); se ele escolhe descartar 2 com 1 carta na mão, descarta 1 (externo: TIER1, Q&A
  oficial). No espelho, com a Boa, a Boa primeiro, para ele não poder escolher o descarte (externo: VAMP).
- **Newgate** é a jogada de 6 DON!! de quem joga em segundo (6 de 17) e a de 9 DON!! (6 de 20). O campeão de
  Pomona prefere a **Linlin ao Newgate** quase sempre: a Linlin dá o valor na hora e +1000 de defesa, e o Newgate
  virado vira o alvo número um do oponente; contra o Luffy OP13-001, "sempre a Linlin" (externo: VAMP). Os guias de
  site dão o Newgate como a peça mais forte do meio (externo: OPDG, CRUSH, TIER1, BANDAI) **(ponto a conferir)**.
- **Shiki** é a jogada de 7 DON!! (6 de 19) e a de 8 DON!! de quem joga em segundo (5 de 15). **Não baixe o Shiki
  sem alvo**: em pé e sem alvo, ele é um "presente" para a remoção do oponente (externo: EDO, VAMP); com 7 DON!!, é
  Shiki se houver Personagem virado do outro lado, senão Gloriosa ou Stussy (externo: OPDG).

As cartas que fazem o controle:

- **Stussy**, ativada (virar 3 DON!! e ela mesma: um Personagem do oponente não ataca): 21 usos, sempre no maior
  atacante do outro lado. Alvos: Xebec de 10 do espelho (8), Teach de 8 (3), Shanks de 10 (2), Luffy de 10 (2),
  Alvida (2) e Franky de 6 (2). É a carta que o campeão de Pomona "baniria": funciona como um Blocker de 5000 que o
  oponente precisa atacar (externo: VAMP).
- **Gloriosa**, ao entrar (um Personagem de custo 5 ou menos para o fundo do deck): Mr.3 & Miss.Goldenweek (5),
  Saint Killingham (4), Baby 5 (3) e a Linlin do espelho (3). Guarde a Gloriosa para o alvo que importa; muitos
  jogadores a gastam no turno de 5 sem alvo bom (externo: VAMP).
- **Captain John** (virar para comprar 1 e descartar 1; virado, o oponente só pode atacar ele): 17 ativações. Foi
  atacado 51 vezes e protegido com Counter em 20. Não use o efeito dele automaticamente: virado, ele fica exposto
  (externo: OPDG).
- **Kaido**, ao entrar, é um "mini Shiki" (−3000 sem descartar, só revelando 3 Rocks Pirates) e um Blocker de 6000;
  dois Kaido somam −6000 (externo: VAMP). Sem alvo que valha o −3000, entra como Blocker (externo: OPDG).

O DON!! anexado foi para o Líder (146) e depois para Kyo (61), Shiki (40), Linlin (26) e Stussy (26).

## Fim de jogo: o Xebec de 10

**Com 10 DON!!, baixe o Xebec de 10**: ele compra 1 e baixa até 2 Rocks Pirates da mão. Foi o mais jogado com 10
DON!! (28 vezes); depois dele, Gloriosa (17), Stussy (13), Newgate (9) e Shiki (7). Contra o Law vermelho, leia
antes a nota do confronto. As fontes de mais peso querem o Xebec de 10 o mais cedo possível, no turno 5 em segundo
(externo: CRUSH, TIER1), e no espelho "custe o que custar" (externo: VAMP). Duas fontes leves avisam: não baixe só
porque chegou a 10 DON!!; com a mesa já forte, guarde o Xebec de 10 como Counter (externo: OPDG) ou use a Stussy
ativada (externo: YUYU) **(ponto a conferir)**.

- **Quantas cartas ele baixa**: 2 em 14 das 28 vezes, 1 em 12, nenhuma em 2.
- **O mais comum**: Shiki sozinho (8), Kyo + Shiki (5), Linlin + Gloriosa (3) e Newgate sozinho (3). Kyo + Shiki é
  "a combinação premier" (externo: VAMP); os outros pares que as fontes usam são Linlin + Kaido e Newgate + Stussy
  (externo: TIER1, BANDAI, YUYU, OPDG) e Linlin + Captain John (externo: YUYU). Baixar um só corpo grande também é
  comum (externo: TIER1).
- **O Unblockable fecha o jogo**: o [Main] do There's No Authority custa virar 1 DON!! (pelo texto da carta);
  deixe 1 DON!! livre no turno do lethal (externo: OPDG). Na final de Pomona, com o Líder e dois Xebec de 10, "mesmo
  que ele pusesse um Blocker, eu tinha o Unblockable" (externo: VAMP).
- **O [Main] do Rocks Pirates** (virar 5 DON!!: devolver à mão um Personagem de custo 6 ou menos) tira um Blocker no
  turno do lethal (externo: VAMP); no espelho, guarde-o para o fim, com 2 Gloriosa (externo: EDO).

O jogo é longo: a mediana ficou no turno 14, e o jogo mais longo foi ao turno 22. Em melhor de 3 com tempo, o
Xebec fecha devagar: seja agressivo para não depender do jogo 3 (externo: VAMP).

## Plano de turnos para treinar

1. **3 DON!!: Kyo.** Baixe o Kyo; sem ele, a Stussy ou o Don Marlon. O Líder ataca e descarta para tentar
   comprar 2, como em todo turno. Com o Don Marlon, o Líder pode descartar o Evento que ele traz de volta (externo:
   OPDG).
2. **4 DON!! (em segundo): Don Marlon.** Ele recupera do lixo um dos dois Eventos de custo 0. As outras jogadas
   são Gloriosa, Kaido e Captain John.
3. **5 DON!!: Linlin.** A outra jogada é a Gloriosa, que manda um Personagem de custo 5 ou menos para o fundo do
   deck.
4. **6 DON!! (em segundo): Newgate.** Ative o Líder antes do +3000 do Newgate. As outras jogadas são Gloriosa e
   Linlin.
5. **7 DON!!: Shiki.** Ele dá −3000 num Personagem descartando um Rocks Pirates. Em segundo, com 8 DON!!, é o
   Shiki de novo, a Stussy ou a Gloriosa. Sem alvo para o Shiki, Gloriosa ou Stussy (externo: OPDG, EDO).
6. **9 DON!!: Newgate.** As outras jogadas são Gloriosa, Shiki e Kyo.
7. **10 DON!!: Xebec de 10.** Compre 1 e baixe até 2 Rocks Pirates da mão: o Shiki sozinho, ou Kyo e Shiki.

## Ataque: Vida ou Personagens

**O padrão é a Vida**: 73% dos ataques foram no Líder. Com o oponente em 2 a 4 de Vida, cerca de um terço vai em
Personagem; com 1 ou 0, tudo vai na Vida.

- **Shiki** ([Rush: Character], −3000 num Personagem descartando um Rocks Pirates) é quem mais bate em Personagem.
  O efeito vale também no ataque do oponente, uma vez por turno, e o −3000 dura o turno inteiro: use-o mesmo quando o
  Shiki vai morrer naquele ataque (externo: TIER1; pelo texto da carta). K.O. em batalha reduz os ataques do
  oponente (externo: BANDAI).
- **Alvos mais comuns**: Shiki do espelho, Captain John, Van Augur, Stussy, Zoro EB04-007, Alvida e Sabo.
- **Por confronto**: 40% dos ataques em Personagem contra o Teach e 33% no espelho; 12% contra o Franky e 17%
  contra a Robin. As fontes acrescentam: contra o Enel OP15-058, tirar o campo dele (externo: VAMP, EDO); contra o
  Luffy OP13-001, jogo de campo, com a Vida dele baixa (externo: VAMP).

## Defesa: Counter, bloqueio e Trigger

**Defenda desde os 5 de Vida.** Diferente dos outros decks, este usa Counter já com 5 de Vida (29%) e fica perto
de metade dos ataques daí em diante, porque o Counter custa 0. Quase nenhum Personagem tem Counter impresso: a
defesa são os dois Eventos de custo 0 (+2000 cada), a Gloriosa e o Kaido como [Blocker], o Newgate (+3000 no Líder
descartando 1) e a Linlin (+1000 descartando 1).

As fontes explicam por quê: o deck tem só cerca de 16 cartas de Counter, "mão grande, pouco Counter"; não tome de
graça os ataques de 5000 e 6000 do começo (externo: NOTE-Y). No espelho, Counter nas duas primeiras Vidas, para
nunca ficar com 9 cartas na mão contra a Boa do outro lado (externo: VAMP); nos confrontos de troca de campo,
Counter nos primeiros ataques (externo: EDO). O que o oponente faz contra isso: ataca muitas vezes desde cedo,
antes dos corpos grandes (externo: CRUSH), e faz cada ataque custar um Evento de +2000 (externo: SHONEN-X,
GUNKO-M). Ataques de 8000 (externo: NINJA) pedem +4000 ao Líder de 5000: um Evento não basta, e o Newgate só empata
(pelo texto da carta).

- **Quanto pagar**: um Evento resolve, dois quase nunca. Defenderam 61% dos ataques que pediam 1000 e 66% dos que
  pediam 2000; dos que pediam 3000, 34%, e dos que pediam 4000, 19%.
- **Com qual carta**: os Eventos There's No Authority (48) e Rocks Pirates (43), o Buckin (29) e o Xebec de 10
  (26). O Buckin sai primeiro; o Xebec de 10 só vira Counter quando a Vida aperta. Às vezes vale usar o Xebec de 10
  como Counter cedo, antes de baixar a Boa, que desliga o +2000 dele (externo: VAMP).
- **Eventos pelo efeito [Main]**: praticamente nunca (1 uso de cada em 38 jogos). Eles são guardados para o
  Counter.
- **Proteger Personagem**: Captain John, Stussy, Shiki, Kyo e Newgate foram os protegidos. **Nunca a Gloriosa**
  (0 de 38) e quase nunca o Kaido (3 de 21): os dois [Blocker] são para morrer. A Boa em campo não pode ser
  protegida pelos Eventos, que só valem para Rocks Pirates (externo: VAMP; pelo texto da carta).
- **Blockers usados**: Gloriosa 36, Kaido 15. Com 2 de Vida o bloqueio aparece mais (12 de 55).
- **Trigger**: nenhuma carta da lista de referência tem Trigger (nas listas dos torneios, só o Evento And That's
  When Somebody Makes Fun of Their Friend's Dream!!!!, que ficou fora da média).

> **Buckin é só Counter.** Ele nunca é jogado na mesa (revisão). Por isso não atrapalha o +2000 do Xebec de 10 na
> mão, que só vale se todos os seus Personagens em campo não têm Counter. Na lista média, a outra carta com
> Counter impresso é a Boa Hancock (1 cópia): em campo, ela desliga esse +2000. Uma fonte de fora explica o mesmo
> (externo: OPDG). Com **nenhum** Personagem em campo, o Xebec de 10 na mão também não tem o +2000 (externo: TIER1,
> Q&A oficial).

## Detalhes que decidem

**O que descartar com o Líder a cada turno** é, segundo a revisão, a parte mais difícil de jogar com o Xebec; a
revisão não deu uma ordem. A referência é o que os jogadores do torneio fizeram (a tabela do descarte por fase
está em "Os números da amostra"). Nenhuma fonte de fora dá uma ordem.

- **Quase nunca descartados**: o Xebec de 10 (6 em 264 descartes), o Buckin (11) e, do meio do jogo em diante, os
  Eventos (4 dos 13 descartes de Evento foram depois do turno 4).
- **Evento cedo, Personagem repetido depois** **(leitura)**: cedo, descartar um Evento é aceitável porque o Don
  Marlon o traz de volta; depois, descartam-se as cópias repetidas dos Personagens de custo baixo e médio, e os
  Eventos ficam para a defesa. A primeira metade é o "combo" do Don Marlon (externo: OPDG, VAMP).
- **A Boa pode ser descartada pelo Líder**: só o Shiki pede um Rocks Pirates (externo: VAMP; pelo texto da carta).

Duas habilidades de entrada dependem de ter alvo ou de ter a mão certa:

- **Stussy, ao entrar** (um Personagem de custo base 6 ou menos não ataca até o fim do próximo turno do
  oponente): em 7 de 26 vezes não havia alvo.
- **Kaido, ao entrar** (revelar 3 Rocks Pirates da mão para dar −3000): o alvo que mais apareceu foi o Zoro
  EB04-007 (3 vezes).

**Regras** (externo: TIER1, que cita o Q&A oficial):

- A carta revelada pelo Líder, se for Rocks Pirates, é uma das 2 compradas; se não for, volta para o topo do deck,
  virada para baixo.
- O efeito do Newgate quando o Líder é atacado vem antes do Blocker e do Counter.
- O Kyo não troca a remoção por cartas da mão com 0 ou 1 carta: ele pede 2 (pelo texto da carta).
- O Streusen põe as 2 cartas juntas, no topo ou no fundo.
- O Captain John perde o efeito para o Kaido de 10 (OP17-063) e para o Ground Death (OP14-096), que anulam
  Personagem de custo 6 ou menos e 5 ou menos (pelo texto da carta).

**Erros comuns**: descartar de graça com Shiki e Newgate (externo: VAMP); jogar sempre na curva, quando com 8 DON!!
dois Personagens (Newgate e Kyo, Linlin e Stussy) podem render mais que o Shiki (externo: OPDG).

## Confrontos

Global, "LW Standard 1Billion" (vitórias do Xebec; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Marshall.D.Teach OP09-081 | 73% (89) | favorável |
| Trafalgar Law OP14-001 | 62% (383) | favorável |
| Spandam OP18-079 | 61% (385) | favorável |
| Ms. All Sunday OP18-041 | 60% (223) | favorável |
| Luffy OP13-001 | 59% (654) | favorável |
| Franky OP18-021 | 58% (398) | favorável |
| Sabo OP13-004 | 58% (279) | favorável |
| Enel OP15-058 | 56% (599) | levemente favorável |
| Luffy OP18-022 | 55% (194) | levemente favorável |
| Espelho | 50% (1.434) | |
| Luffy ST10-002 | 48% (858) | equilibrado |
| Nico Robin EB05-010 | 48% (301) | equilibrado |
| Luffy & Ace ST30-001 | 48% (295) | equilibrado |
| Kaido OP17-058 | 46% (100) | levemente desfavorável |
| Buggy OP09-042 | 44% (826) | desfavorável |
| Saint Gunko OP18-060 | 40% (1.166) | desfavorável |

Na temporada inteira (fila OP17), os piores confrontos são o Mihawk OP14-020 (26% em 31.561 jogos) e o Luffy
OP17-079 (38% em 36.743).

No torneio: 3-0 contra Ms. All Sunday, 2-1 contra Karoo, 4-4 no espelho; 0-3 contra Gunko, 0-2 contra Spandam,
0-2 contra Buggy, 1-2 contra Franky e contra o Luffy ST10-002. Os resultados contra Spandam e Franky foram o
oposto do global.

Números de fora: nos cups online de 16 a 25/11 (simulador, melhor de 1, parte antes do banimento de 27/11), o
Xebec fez 44% contra o Gunko (54 jogos), 43% contra o Buggy (44), 53% contra o Luffy ST10-002 (34), 45% contra a
Robin (29), 57% contra o Luffy OP13-001 (23), 53% contra o Enel (19), 56% contra o Luffy & Ace (16), 54% contra o
Luffy OP18-022 (13), 67% contra o Spandam (12), 45% contra o Franky (11) e 38% contra o Sabo (8) (externo:
SHONEN-X). Em 30 dias de torneios, 71% contra o Spandam (32 partidas) e 36% contra o Rosinante OP12-061 (14)
(externo: ONEGG). Os números dos cups ficam a até 5 pontos dos nossos em 7 dos 11 confrontos; destoam o Spandam
(6 pontos acima), o Luffy & Ace (8 acima), o Franky (13 abaixo) e o Sabo (20 abaixo), todos com 16 jogos ou menos
lá fora.

Como jogar cada um. Buggy, espelho, Law e Teach vêm da revisão; Gunko e Franky não foram comentados e
continuam como **(leitura)** do rascunho. As linhas do plano (Começo, Meio, Fim, Atacar) dizem com as palavras de
plano do guia o que a revisão disse em texto; a palavra que a revisão não disse leva **(leitura)**:

- **Buggy (desfavorável)**: no geral é um confronto difícil para o Xebec (0-2 no torneio, em jogos curtos, turnos
  11 e 13). O Kyo segura o começo, e o resto é a Vida dele.
  - **Ele quer:** acumular mão e fechar com o Buggy de 10 (OP09-051). A Alvida (EB05-021) que nega: pelo texto da
    carta, anula ao atacar e tem custo 9, fora da Stussy ao entrar. Ela e o Buggy de 10 escapam da Gloriosa e do
    Evento Rocks Pirates (externo: SHONEN-X).
  - **Começo:** corrida **(leitura)**. Ir primeiro e dar play em 2 Kyo. O Captain John ajuda: com Kyo em campo, ele
    já complica para o Buggy. O Kyo protege do fundo do deck do Buggy de 10, se a Alvida não o anulou no turno
    (pelo texto da carta).
  - **Meio:** corrida. Caso ele jogue bem e não deite os Personagens cedo, pressionar muito a Vida dele.
  - **Atacar:** Vida, sempre que possível. Tomar cuidado com "gravity trigger": bater com os Personagens primeiro.
  - **Guardar:** a Stussy, para ativar na Alvida e ela não anular o Kyo (externo: VAMP); a Boa, decisiva porque ele
    acumula mão (externo: VAMP, TCGP).
  - **Trocar de plano:** se o Buggy deitar uma Alvida que nega, controle de campo: focar em tirar ela na porrada.
- **Espelho**: ganha quem controla o Shiki e a mão. Foi onde mais se usou Counter no Líder (33 de 49 vezes em que
  dava).
  - **Ele quer:** o mesmo que você: o Shiki batendo na volta, o Kyo em campo e o Xebec de 10.
  - **Começo:** controle de campo **(leitura)**. Ir em segundo. Gloriosa no turno de 4 DON!! no 3 dele, e depois
    ela bloqueia para proteger o seu Shiki (externo: VAMP). Kyo é essencial em campo.
  - **Meio:** controle de campo **(leitura)**. Não atacar com o Shiki primeiro: quem ataca com o Shiki primeiro
    recebe o Shiki batendo na volta e acaba perdendo recurso da mão ou o Personagem. Controlar a quantidade de
    cartas na mão é importante. A Stussy ajuda a controlar bem o jogo (ativada no Xebec de 10 do outro lado em 8
    dos 21 usos). As fontes confirmam o segundo e o controle do Shiki (externo: VAMP, EDO).
  - **Fim:** corrida **(leitura)**. Ganha quem tem 3 ou 4 atacantes no fim, e não um campo infinito (externo: EDO).
  - **Guardar:** Counter para as duas primeiras Vidas, por causa da Boa (externo: VAMP).
  - **Trocar de plano:** se a Gloriosa dele mandar o seu Kyo para o fundo, deixe ir sem descartar 2, e a Linlin
    também, com 6 cartas ou menos na mão (externo: VAMP).
- **Law vermelho (favorável)**: no geral é levar para o fim do jogo saudável de Vida, enquanto o Law perde o fôlego.
  - **Ele quer:** a Bonney: o Law vermelho é o único deck que ainda usa a Bonney EB05-001 (externo: TCGP). E o
    Newgate de 10 (pelo texto da carta, o OP17-005), que custa 6 quando o oponente tem um Personagem de 10000 ou mais
    e dá muita vantagem para ele.
  - **Começo:** secar a mão. Ir primeiro e "starvar".
  - **Meio:** secar a mão. Sempre bater no campo para tirar recurso dele.
  - **Fim:** jogo longo. Levar para o fim do jogo saudável de Vida.
  - **Atacar:** Personagens. Gloriosa na Bonney.
  - **Guardar:** o Xebec de 10: se você o baixar, habilita o Newgate de 10 do Law. Pelo texto da carta, o Jinbe
    OP14-049 (10000), se entrar na lista, também o habilita.
  - As fontes de fora não cobrem este confronto.
- **Teach (favorável)**: depende da cor. É para ser fácil.
  - **Ele quer:** o preto (OP09-081) anula o [On Play], mas o Líder segura a mão e os corpos já em campo atacam;
    escolha a hora de baixar os grandes vendo a mão dele (externo: CRUSH, um guia de loja que concorda com o lado).
    O amarelo e preto (OP16-080) tem Triggers.
  - **Começo:** corrida. Se for o preto, é só baixar Personagens e bater na Vida, sem segredo.
  - **Atacar:** os dois. Contra o preto, Vida. Contra o amarelo e preto, controlar o campo com Gloriosa e Shiki e
    tomar cuidado com a ordem dos ataques por causa dos Triggers. Na amostra: 40% dos ataques em Personagem contra
    o Teach, e a Stussy ativada em cima do Teach de 8.
  - **Guardar:** o Unblockable (o [Main] do There's No Authority) para o fim do jogo.
  - **Trocar de plano:** se for o amarelo e preto, controle de campo desde o começo.
- **Gunko (desfavorável)** **(leitura)**: 0-3 no torneio. As fontes confirmam o lado (44% em 54 jogos lá fora).
  - **Ele quer:** corpos na mesa e ataque no Líder, para gastar os Eventos, e Gamma Knife (OP05-077, −5000) e Sugar
    (EB05-034, −4000) para trocar com o Newgate e o Shiki (externo: GUNKO-M). Os corpos grandes dele passam do
    alcance da Gloriosa e da Stussy ao entrar (custo 6 ou menos). O Saint Shamrock (OP18-119, custo 8) só sai com
    −3000 ou a Stussy ativada, e volta do lixo quando sofre K.O. O Gunko segura a mão em 8 ou menos por causa da
    Boa (externo: SHONEN-X; pelo texto da carta).
  - **Atacar:** os dois **(leitura)**. A Gloriosa pega o Saint Killingham de 5, e não dá K.O., então ele não volta.
  - **Guardar:** a Stussy, para ativar no maior atacante.
- **Franky (favorável)** **(leitura)**: **as fontes discordam do lado**: o campeão do Regional de Alicante ganhou
  do Xebec 2-0 no top 16 e 2-1 na final (externo: NINJA), e nos cups online o Xebec fez 45% em 11 jogos (externo:
  SHONEN-X); no nosso torneio, 1-2 **(ponto a conferir)**. Nenhuma fonte dá o plano do lado do Xebec.
  - **Ele quer:** em segundo, baixa o Luffy PRB02-005 em todo jogo "para parar a Linlin" (externo: NINJA): pelo
    texto da carta, você vira 1 DON!! ativo no começo da Main, e com 5 DON!! sobram 4, então tenha uma jogada de 4
    na mão. O Zoro & Sogeking (OP18-027) trava um Personagem de custo 6 ou menos, que não pode ser virado: não
    ataca e, se for Blocker, não bloqueia (externo: NINJA; pelo texto da carta). Ele ataca de 8000, colando DON!!
    pelo Palco, e o Shark Submerge 3 (OP18-076) dá +1000 ao Líder e a 2 Personagens no seu turno: "contra os decks
    de curva, os primeiros ataques não fazem nada" (externo: NINJA).
  - **Começo:** corrida **(leitura)**. Quase só Vida (12% em Personagem).
  - **Atacar:** Vida **(leitura)**.
  - **Guardar:** Counter para o próprio Líder: muita defesa do Líder (Counter em 19 de 27) **(leitura)**.

Notas de fora para os confrontos que a revisão não comentou:

- **Spandam (favorável)**: os números de fora confirmam (67% de 12 e 71% de 32; externo: SHONEN-X, ONEGG). O nosso
  0-2 é o ponto fora. Cada [Trigger] de remoção dele custa 2 cartas ao Kyo (pelo texto da carta; um tópico de fórum,
  só o trecho da busca: externo: RD-SPANDAM).
- **Luffy OP13-001 (favorável)**: depois do banimento da Bonney com este Líder, as listas dele fizeram 3-7 contra o
  Xebec (externo: SHONEN-X, citando outro artigo). Do plano do campeão de Pomona, de antes do banimento, vale o que
  não depende da Bonney: Linlin no lugar do Newgate, Shiki só no fim, saindo do Xebec de 10 com o Kyo, a Boa contra
  a mão cheia dele e a Vida dele baixa, para ele não baixar o Shanks de 10 (externo: VAMP).
- **Sabo (favorável)**: as fontes se dividem. Fácil, com a Stussy no atacante principal (externo: EDO); o Xebec
  vence o Sabo (externo: EXPL); levemente desfavorável, em segundo, priorizando o Shiki porque a Linlin não segura
  os ataques de 6000 (externo: TIER1, formato anterior); 38% em 8 jogos (externo: SHONEN-X).
- **Enel (levemente favorável)**: favorável para várias fontes (externo: VAMP, EDO, TIER1, CRUSH, EXPL). Começar
  (externo: EDO, TIER1); a Stussy trava o Enel de 6, e "cada Stussy compra um turno": baixe pelo menos 2 (externo:
  TIER1, EDO, OPDG); a Gloriosa tira tudo dele (externo: EDO); corpos baratos que se repõem para trocar com os
  pequenos dele (externo: EDO); a Boa arrasa, porque ele fica sem mão (externo: VAMP).
- **Luffy & Ace (equilibrado)**: as fontes dizem bom: todos os corpos dele cabem na Stussy e na Gloriosa, e ele
  não tem Counter de +2000; Counter em tudo e trocar campo (externo: EDO; EXPL; SHONEN-X, 56% de 16).
- **Kaido OP17-058 (levemente desfavorável)**: depende do King. Sem o King, "90% de vitória"; com o King e o Kaido
  de 10 como Blocker, muito difícil (externo: EDO). O Evento Rocks Pirates devolve o King, que tem custo 6 (externo:
  VAMP; pelo texto da carta, se for o King EB04-031), e dois Kaido derrubam o Kaido de 10 virado (externo: VAMP).
  Aceite a abertura dele e retome com o Xebec de 10 (externo: CRUSH). É o único que, ganhando a escolha, começa
  contra o Xebec (externo: NOTE-Y).
- **Robin, Luffy ST10-002 e Luffy OP18-022 (equilibrado e levemente favorável)**: só os números de fora, que
  confirmam os nossos.

Outros Líderes: contra o **Luffy OP17-079**, o pior da temporada depois do Mihawk, o Loki (OP17-119) tira o
Captain John e os corpos grandes dele viram Blocker: monte o campo e crie um relógio, porque o jogo longo não vence
(externo: EDO, TIER1, EXPL); a Ganzui (OP17-043) segura os ataques de custo 2 (externo: NOTE-Y). Contra o **Mihawk
OP14-020**, em segundo, Kyo no 2, Kaido ou John no 4 e Newgate no 6 (externo: TIER1, antes do banimento do Mihawk).
Contra o **Rosinante OP12-061**, o Xebec fez 36% em 14 partidas de torneio (externo: ONEGG) e 56% em 9 jogos
online (externo: SHONEN-X). Contra **Pudding** e **Enel amarelo** o Xebec "sofre" (externo: EXPL); contra o Enel
amarelo, use o Unblockable e gaste a cura e a mão dele (externo: CRUSH).

## Os números da amostra

As tabelas dos 38 jogos do torneio, para conferir o que o guia diz.

### Quem começa e mulligan no bot

- **Quem começa**: o perfil joga em segundo sempre que ganha a escolha (`goFirst: false`); ele ainda não escolhe
  por confronto.
- **Mulligan**: o perfil segura a mão que tem uma jogada do começo, Kyo, Don Marlon ou Stussy (`mulligan.keep` com
  `needKeep`), e troca as outras. São 12 cópias em 50 cartas: 76% das mãos iniciais ficam. A Stussy entra por
  ser a segunda jogada mais comum do turno de 3 DON!! (5 de 22); a revisão não a cita. O perfil não muda o
  critério conforme começa ou não, nem por confronto.

### Curva (por DON!! do turno)

| DON!! | O que mais jogaram |
|---|---|
| 3 | **Kyo** (11 de 22), Stussy (5), Don Marlon (4) |
| 4 (em segundo) | Don Marlon (5 de 16), Gloriosa, Kaido, Captain John |
| 5 | **Charlotte Linlin** (12 de 22), Gloriosa (5) |
| 6 (em segundo) | Newgate (6 de 17), Gloriosa, Linlin |
| 7 | **Shiki** (6 de 19), Gloriosa, Newgate, Linlin |
| 8 (em segundo) | Shiki (5 de 15), Stussy, Gloriosa |
| 9 | Newgate (6 de 20), Gloriosa, Shiki, Kyo |
| 10 | **Xebec de 10** (28 vezes), Gloriosa (17), Stussy (13), Newgate (9), Shiki (7) |

### Descarte nos ataques do Líder

Cartas descartadas nos ataques do Líder (o arquivo junta o descarte do Líder com o do Newgate de +3000):

| Fase | Mais descartadas |
|---|---|
| Até o turno 4 | Don Marlon 7, There's No Authority 5, Kyo 5, Newgate 4, Rocks Pirates 4 |
| Turnos 5 a 8 | Don Marlon 16, Kyo 14, Linlin 12, Newgate 7, Captain John 6, Shiki 6, Kaido 6 |
| Turno 9 em diante | Kyo 17, Newgate 16, Linlin 14, Gloriosa 13, Shiki 12, Don Marlon 12, Captain John 10 |

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 42 | 5 |
| 4 | 77 | 36 |
| 3 | 112 | 50 |
| 2 | 69 | 45 |
| 1 | 43 | 2 |
| 0 | 26 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder com margem positiva, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 58 | 17 | 3 | 38 |
| 4 | 78 | 38 | 7 | 33 |
| 3 | 67 | 32 | 8 | 27 |
| 2 | 55 | 23 | 12 | 20 |
| 1 | 35 | 19 | 0 | 16 |
| 0 | 33 | 15 | 4 | 14 |

- **Por margem pedida**: 1000 em 61% das vezes (70 de 114), 2000 em 66% (47 de 71), 3000 em 34% (13 de 38),
  4000 em 19% (8 de 42), 5000 ou mais em 10% (6 de 61).
- **Com qual carta**: There's No Authority 48, Rocks Pirates 43, Buckin 29 (17 delas com 5 ou 4 de Vida),
  Xebec de 10 26 (19 delas com 3 a 1 de Vida), Boa Hancock 5.
- **Proteger Personagem**: 83 de 279 ataques a Personagens levaram Counter (30%). Protegidos: Captain John
  (20 de 51), Stussy (19 de 43), Shiki (12 de 37), Kyo (11 de 30), Newgate (7 de 17), Gloriosa (0 de 38) e Kaido
  (3 de 21).

### O deck no meta de fora

- **O mais jogado**: 14,8% do meta em 30 dias, 51% de vitória em 649 partidas de torneio (externo: ONEGG); o Líder
  mais inscrito nos cups online de 16 a 24/11, 15,9%, com 178-169 contando espelhos (externo: BOUNTY); 8,7% das
  entradas e Tier 2 desde 27/11, com 28 top 8 e 2 vitórias em 53 entradas (externo: EXPL); o mais jogado no Regional
  de Peoria (17% de 768), sem nenhum no top 8 (externo: MX-FORUM).
- **Resultados**: 1º e 2º no Regional de Utrecht (06/12, 1.024 jogadores), 2º no de Alicante (29/11, 1.536), 1º no
  CS de Miyagi (14/11), 1º num torneio japonês com 10-0 (12/12) e, no formato anterior, 1º no de Pomona (08/11,
  1.500+) (externo: MX-FORUM, BOUNTY, LISTAS, VAMP).

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. A seção paga do NOTE-Y não foi lida.
"Formato anterior" é antes do OP18 e do banimento de 27/11.

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| VAMP | Vampyr Gaming, entrevista com Kaden Kawakami (KStryder) | 12/11/2026 | vídeo: entrevista, lista, curva, mulligan, confrontos e 3 partidas; formato anterior | campeão do Regional de Pomona (08/11, 1.500+ jogadores, 10-1 no suíço, 2-0 em todo o top cut) | https://www.youtube.com/watch?v=_jPXRvhuj6k |
| EDO | TestingHillTCG, entrevista com Edoardo Valenti | 18/10/2026 | vídeo: confrontos comentados; formato anterior | joga desde OP1; coautor de um guia pago do Xebec; nenhum resultado com o deck | https://www.youtube.com/watch?v=y_uXCI5uPvw |
| NINJA | SkepasG, perfil de lista com Ninja1k (lado do Franky) | 30/11/2026 | vídeo: perfil de lista; OP18 | campeão do Regional de Alicante (29/11, 1.536) com Franky; 2-0 e 2-1 no Xebec no top cut | https://www.youtube.com/watch?v=EGR5BGWuiuk |
| GUNKO-M | TestingHillTCG, entrevista com Mirko Zanelli (lado do Gunko) | 04/12/2026 | vídeo: guia do Gunko; OP18 | 1 Regional vencido, 4º no Campeonato Europeu; o trecho do Xebec dura 1 minuto | https://www.youtube.com/watch?v=10kzybxgpQk |
| OPDG | OPDeckGuide (redação) | sem data ("Format 17.5") | guia de site; formato anterior | nenhuma; lista e confrontos em imagem, não lidos | https://opdeckguide.com/deck-guides/rocks-d-xebec-op17/ |
| NOTE-Y | 山川洋明 (Yamakawa Hiroaki), note (só a parte aberta) | 02/10/2026, atualizado até depois de 27/11 | artigo com cálculo de probabilidade | venceu uma Standard Battle de loja (16/10, 5-0) | https://note.com/pironeko/n/n41c7f7c3ea90 |
| CRUSH | カードラッシュ (redação) | atualizado em 04/12/2026 | guia de loja e taxa de uso das listas | sem jogador; uso de cerca de 43 listas do site | https://cardrush.media/onepiece/articles/86 |
| TIER1 | あき, ティアワンメディア | 09/09/2026, atualizado em 02/10/2026 | guia de site com Q&A oficial; formato anterior | nenhuma | https://tier-one-onepiece.jp/blog/blue-rocks/ |
| YUYU | じょーじ, blog do 遊々亭 | 03/09/2026 | lista comentada da primeira semana | jogador patrocinado, sem resultado citado | https://yuyu-tei.jp/show/opc/content/27405 |
| MASH | mash, note | 20/11/2026 | tier list de previsão | teoria, sem jogos | https://note.com/mash_one_record/n/ne72a5fb0e0cc |
| BANDAI | site oficial | lançamento do OP17 | lista recomendada | oficial, sem jogos | https://www.onepiece-cardgame.com/feature/deck/deck_112.php |
| SHONEN-X | Shonen TCG, "How to Beat Xebec in OP-18" | 30/11/2026 | estatística do lado do oponente | 6 cups online (16 a 25/11, simulador, melhor de 1, parte antes de 27/11); "não jogamos esses confrontos" | https://shonentcg.com/blog/how-to-beat-xebec-op18 |
| ONEGG | onepiece.gg | lido em 14/12/2026 (30 dias) | estatística de torneios | 160 decks, 649 partidas; matchups atrás de login | https://onepiece.gg/meta/op17-039-rocksdxebec/ |
| EXPL | OPTCG Deck Explorer | 14/12/2026 | tier list por resultado | 344 resultados de 25 torneios desde 27/11 | https://optcgdeckexplorer.com/tier-list/ |
| BOUNTY | Bounty (blog) | 25/11/2026 | relatório de resultados | top 8 de Alicante e 5 cups online (452 entradas) | https://bountytcg.app/en/blog/op-18-meta-first-results |
| TCGP | Joshua Calixto, TCGplayer | 02/12/2026 | artigo de listas | opinião; traz a lista de Pomona | https://www.tcgplayer.com/content/article/The-Best-Decks-in-the-One-Piece-Card-Game-Right-Now-October-2026/d486ae7e-7f1f-4e0c-991c-f668f98ed155/ |
| MX-FORUM | fórum OPTCG MX | 11/12/2026 | relato de regionais com listas | dados do Egman Events; lista de Utrecht por nome, sem número de carta | https://optcgmx.com/en/forum/topic/regionals-of-december-5-and-6-buggy-won-in-cdmx-xebec-in-utrecht-and-saint-gunko-1328 |
| LISTAS | opdecks.xyz e berrybinder.app | 14/11 a 12/12/2026 | listas vencedoras, sem comentário | Alicante 2º: https://berrybinder.app/meta/deck/d838b68d-63e1-4205-ba81-f1be2d938939 · Miyagi 1º: https://www.opdecks.xyz/deck/JP-OP18-blue-rocks-ikaruga-1st-place · TCG Nexus 1º: https://www.opdecks.xyz/deck/JP-OP18-blue-rocks-puttichai-1st-10-0 | ver a coluna anterior |
| RD-SPANDAM | r/OnePieceTCG, "Xebec vs Spandam" | dez/2026 | fórum | **não abriu**; só o trecho da busca | https://www.reddit.com/r/OnePieceTCG/comments/1xvo162/xebec_vs_spandam/ |

Não abriram e não entram no texto: outros cinco tópicos do r/OnePieceTCG (entre eles "How to beat Franky with
Rocks?"), o onepiece-card.com e o relatório de taxa de vitória do legrandplateau.com (403; o autor declara escrever
com IA). Os links estão em `docs/pesquisa-externa/op17-xebec/notas/`.

## Revisão

Respostas do dono do projeto em 03/12/2026 aos pontos deixados em aberto no rascunho:

1. **Quem começa**: em segundo na maior parte das vezes (melhor curva, mais recursos, chega antes no Xebec de
   10). Começar em alguns confrontos, para tirar a curva do oponente: Buggy e Law vermelho; no meta anterior,
   "melancia miracle" e a Robin verde e amarela.
2. **Mulligan**: ficar com a mão mais jogável no início. Começando: Don Marlon, um Evento de custo 0 e Linlin.
   Em segundo: Kyo, um custo 4 e o Newgate. Mão com muito Counter e sem jogada inicial é ruim; em alguns
   confrontos o mulligan é atrás de uma carta específica (a revisão não disse quais).
3. **Descarte**: ativar o Líder antes do Newgate; se o Líder falhar, pode-se não descartar com o Newgate. A
   ordem do que descartar com o Líder a cada turno é a parte mais difícil do deck e ficou sem uma regra: a
   tabela do torneio continua sendo a referência.
4. **Matchups**: Buggy, espelho, Law vermelho e Teach (preto, e amarelo e preto) foram reescritos pela revisão.
   Gunko e Franky não foram comentados e seguem como leitura do rascunho.
5. **Lista**: varia muito. O Streusen é a carta mais substituível; a Boa Hancock entra ou não conforme o meta.
   Nas observações: no máximo 1 de "não Rocks"; no meta de OP18 talvez uma lista só de Rocks, ainda sem teste.
   A lista de referência passou a ser a média das listas, que cumpre esse limite.
6. **Counter do Xebec de 10**: o Buckin nunca é jogado na mesa, é carta só de Counter. O bot conta com o +2000
   do Xebec de 10 na mão.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan e o descarte do Líder separado do
descarte do Newgate.
