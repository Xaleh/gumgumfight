# Monkey.D.Luffy Verde/Azul (OP16): a lista e como jogar

**O deck quer encher o campo de Personagens Impel Down, baixar o máximo de atacantes num turno e agredir no
seguinte.** São muitos corpos de 2 que compram carta ao entrar, o Buggy de 5 que baixa um Prisoner de graça e o
Líder que devolve 2 DON!! por turno enquanto o campo é só de Impel Down. O fechamento é a Hancock de 7, com
[Unblockable], e o Brook no turno do letal.

> **Revisado pelo dono do projeto em 16/12/2026** (rascunho de 14/12/2026; a primeira revisão é de 07/12/2026).
> Pesquisa externa em cima do guia revisado em 07/12/2026. A pergunta: o que
> os guias, vídeos, artigos e estatísticas de fora acrescentam ao que os nossos torneios mostraram? Foram lidas 22
> fontes: dois vídeos (uma lista comentada com três partidas de simulador e uma entrevista com um top 8 de Regional),
> a descrição de uma partida do lado do Buggy, dez páginas japonesas (guias de jogadores com resultado, guias de
> loja, uma wiki de dados e uma lista campeã), três artigos em inglês, a lista oficial da Bandai e cinco sites de
> estatística e de listas; outras oito (três tópicos do Reddit e cinco guias japoneses pagos) não abriram. **Quase
> todo o conselho de fora é do formato anterior** (OP16 e OP17), quando o deck era o mais jogado; do OP18 há um vídeo
> com três partidas de simulador, a estatística de ladder e listas sem comentário. A tabela está em "Fontes externas",
> no fim. Como ler as marcas: **(revisão)** é decisão do dono do projeto (a seção "Revisão", no fim, diz de qual
> das duas revisões); **(externo: SIGLA)** é ponto que veio de fora, com a sigla da fonte; **(pelo texto da carta)** é
> dedução conferida no texto da carta, sem jogo por trás; **(em aberto)** é divergência entre as fontes e o guia que
> a revisão não comentou; **(leitura)** continua sendo interpretação do rascunho de 07/12 que a revisão não
> comentou. Os números sem marca são os dos nossos torneios (pacote `2026-12-07`:
> 11 jogos, 5 vitórias, quase todos de um jogador, com 1.055 decisões; os matchups do TCG Matchmaking, fila
> `LWS1BillionBounty`); todo número de fora leva a fonte e a amostra. Nenhuma fonte de fora foi jogada por nós. A
> síntese por capítulo e por confronto e as notas de cada fonte estão em `docs/pesquisa-externa/op16-luffy/`. As
> sete perguntas do rascunho foram respondidas na segunda revisão (seção "Revisão"); três delas mudaram o plano:
> **começar** em vez de ir em segundo, **defender cedo** com a Vida alta em vez de guardar a mão, e a lista, com 2
> Hancock de 7 e 2 Gum-Gum Rain. A lista (`op16-luffy.json`) e o perfil do bot (`op16-luffy.profile.json`) saíram
> deste guia.

## Versão curta

- Comece (revisão). Começando, o turno de 5 DON!! é o do Buggy de 5 com o Prisoner (externo: AGRE, TCGP, TRUS). A
  primeira revisão foi lida como ir em segundo; a segunda trocou para começar.
- Segure a mão que tem Luffy de 1, Mr.1 ou Mr.2: eles fazem campo cedo e repõem a mão ao entrar. Troque a mão que só
  tem cartas de custo alto e não tem jogada do turno de 3 DON!! em diante (revisão).
- Mantenha só Impel Down em campo e ative o Líder em todo turno, para desvirar até 2 DON!!.
- Baixe o máximo de atacantes num turno e agrida no seguinte, sem deixar o campo todo virado no turno do oponente
  (externo: TCGP, AGRE, YUYU). Os de 2 atacam quando é para ganhar tempo ou quando vão ser trocados pelo Buggy de 5 +
  Prisoner no turno seguinte (revisão). O alvo é a Vida; Personagem, só no meio do jogo.
- Defenda os ataques cedo e fique em 2 ou 3 de Vida com a mão ainda boa (revisão, seguindo as fontes de fora). O
  Prisoner pode ir de Counter.
- Feche com a Hancock de 7. O Brook entra só no turno do letal, e o Let's Go!! só vai como [Main] quando dá o
  letal e a mesa favorece; senão, é Counter.

## Lista de referência (a do 7º do Feriadão, com as trocas da revisão)

**A lista de referência é a de melhor colocação** (a do 7º do FERIADÃO NA GRAND LINE, 3-2), com **8 Prisoner of
Impel Down** e 1 Ivankov (primeira revisão), e as trocas da segunda revisão: **+1 Hancock de 7, −1 Mr.3 de 2**
(como as listas de OP18 de fora) e **+2 Gum-Gum Rain (OP02-068), −1 Demon Aura e −1 Gravity Blade**, que viram tech.
É a coluna "Qtd" da tabela abaixo; "Média" é a média das nossas listas e "Melhor lista", a do 7º sem as trocas.

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 7:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (FERIADÃO NA GRAND LINE · #7 3-2).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Monkey.D.Luffy | OP16-034 | 1 | +1000 | 4 | 4 |
| 4 | Domino | EB05-025 | 2 | +1000 | 2,86 | 4 |
| 4 | Mr.1(Daz.Bonez) | OP16-054 | 2 | +1000 | 4 | 4 |
| 4 | Mr.2.Bon.Kurei(Bentham) | OP16-055 | 2 | não tem | 4 | 4 |
| 3 | Mr.3(Galdino) | ST30-014 | 2 | +2000 | 3,43 | 4 |
| 2 | Boa Hancock | EB05-028 | 4 | +1000 | 1,71 | 2 |
| 4 | Crocodile | OP16-045 | 4 | não tem | 3,43 | 4 |
| 1 | Emporio.Ivankov | OP16-026 | 4 | +1000 | 1,86 | 1 |
| 4 | Mr.3(Galdino) | OP16-056 | 4 | +1000 | 3,71 | 4 |
| 4 | Buggy | OP16-048 | 5 | +1000 | 4 | 4 |
| 1 | Brook | OP15-032 | 6 | +1000 | 0,71 | 1 |
| 8 | Prisoner of Impel Down | OP16-042 | 6 | +2000 | 4 | 8 |
| 2 | Boa Hancock | OP16-032 | 7 | não tem | 1,86 | 1 |
| 2 | Gum-Gum Rain | OP02-068 | 0 (Evento) | [Counter] +3000 | 0 | 0 |
| 3 | Let's Go!! To the Navy Headquarters!! | OP16-038 | 1 (Evento) | [Counter] +3000 | 3 | 3 |
| 0 | Demon Aura Nine Sword Style Asura Blades Drawn Dead Man's Game | OP12-037 | 1 (Evento) | [Counter] +3000 | 0,71 | 1 |
| 0 | I Know You're Strong... So I'll Go All Out from the Very Start!!! | OP13-040 | 1 (Evento) | [Counter] +3000 | 0,57 | 0 |
| 0 | Electrical Luna | OP08-036 | 3 (Evento) | não tem | 0,29 | 0 |
| 0 | Gravity Blade Raging Tiger | OP06-058 | 7 (Evento) | não tem | 0,71 | 1 |

- **As trocas da segunda revisão**: a Hancock de 7 vai a 2, como nas listas de OP18 com resultado (externo:
  OPDECKS, RUSH-FS, AGRE, OPTCGWS), e sai 1 Mr.3 de 2. A Gum-Gum Rain entra no lugar da Demon Aura e do Gravity
  Blade, que viram tech (revisão). A resposta diz "a Demon Aura e ou Gravity Blade": o guia tirou as duas e pôs 2
  Gum-Gum Rain, porque a resposta fala em deixar "essas cartas" como tech **(leitura)**. A Gum-Gum Rain é Evento de 0
  do tipo Impel Down (os buscadores acham) e, no Counter, descarta 1 carta da mão por +3000: joga fora a carta sem
  Counter que sobra no fim (Crocodile, Mr.2, Hancock de 7). O [Trigger] dela devolve à mão um Personagem de custo 2
  ou menos (pelo texto da carta).

- **Núcleo** (média pesada de 3,5 cópias ou mais): Luffy de 1 (4), Mr.1 (4), Mr.2 (4), Buggy de 5 (4), Prisoner
  of Impel Down (4, ver abaixo), Mr.3 de 4 (3,71). As listas de fora têm o mesmo núcleo, com Crocodile e Domino em
  4 (externo: STCG-1, OPDECKS, RUSH-FS, AGRE, OPTCGWS).
- **Prisoner of Impel Down**: a carta pode ter qualquer número de cópias, e as duas listas do dossiê jogam **8**.
  A lista média corta em 4 (o máximo de uma carta comum) e completa as 50 com cartas de pouco peso: Electrical
  Luna (0,29) e I Know You're Strong (0,57), que a melhor lista não usa. **A lista de melhor colocação, com 8
  Prisoner, fecha 50 cartas sem elas** (e com 1 Ivankov e 1 Hancock de 7 no lugar de 2). A revisão escolheu essa.
  Oito é o número de quase todo mundo lá fora: "oito é o mínimo", "não corte Prisoner por tech" (externo: ADAM, TRUS,
  STCG-1, OPDECKS, RUSH-FS, AGRE; médias de 8,64 no RUSH e 8,7 no PORTAL).
- **Brook** (OP15-032) é Straw Hat Crew e não Impel Down: com ele em campo, a habilidade do Líder (que pede só
  Personagens Impel Down) não funciona (pelo texto das cartas). **Fica na lista** (1 cópia), para o turno do letal
  (revisão; ver "Fim de jogo"). Lá fora ele está em 88% das 326 listas de torneio do OP16 e em 69% dos jogos do
  ladder do OP18 (externo: STCG-1, OPTCGWS). Três fontes do formato anterior jogam 2, para ter o letal da Hancock
  sem depender do Let's Go!! (externo: ADAM, ROI, ONEH); a lista campeã mais recente do OP18 não joga nenhum
  (externo: OPDECKS).
- **Ficaram de fora** (média pesada de cópias): Jinbe OP16-027 (0,57) e Monkey.D.Luffy ST30-012 (0,57), as duas da
  outra lista do dossiê. As fontes também se dividem nas duas: o Jinbe é "um Mr.1/Mr.2 com 2000 de Counter" para uns
  e "só um corpo" para outros; o Luffy de 4 (ST30-012) é "caro demais" para um e golpe a mais contra o Spandam para
  outro (externo: TRUS, RUSH-FS, ADAM, TCGP, AGRE).
- **Electrical Luna e I Know You're Strong** ficaram fora da lista da revisão, e as fontes concordam: a Hancock de 7
  e o Mr.3 de 4 já fazem o congelamento; o Gravity Blade "tira em vez de adiar"; o I Know You're Strong só serve
  contra a Gunko (externo: TCGP, ADAM, AGRE, BANCHI).

**+1 Hancock de 7, −1 Mr.3 de 2, como as listas de fora.** As listas de OP18 com resultado jogam 2
Hancock de 7 e 3 Mr.3 de 2 (externo: OPDECKS, três campeãs de loja; RUSH-FS; AGRE; OPTCGWS, "top list"). "Muita
gente cortava esta carta; discordo fortemente; nunca vou ter menos que duas" (externo: AGRE). No formato anterior, de
1 a 4 Hancock de 7 (externo: TRUS, ADAM, ROI, ONEH, BANCHI). A primeira revisão escolheu a lista com 1; a segunda
aceitou a troca (revisão).

As variantes de fora (todas do OP18; só a do AGRE e a estatística do OPTCGWS são de depois do banimento de 27/11):

- **1º no Standard Battle da cardshop Starch (26/11/2026, 6 jogadores)**: 3 Mr.3 de 2, 2 Ivankov, 2 Hancock de 7,
  **sem Brook**, 4 Let's Go!!, 1 Gravity Blade, sem Demon Aura (externo: OPDECKS, GUMGUM). É a mais recente com
  resultado.
- **1º no EGB da Cardbox (11/11) e no Meetup Battle da Function cards (14/11)**: 3 Mr.3 de 2, sem Ivankov, 1 Brook,
  2 Hancock de 7, 3 Let's Go!!, 1 ou 2 Gravity Blade, sem Demon Aura, mais 1 Gum-Gum Rain (OP02-068) ou 1 Gum-Gum
  Twin Jet Pistol (OP16-039) (externo: OPDECKS).
- **1º numa Flagship de 17 jogadores (20/11/2026)**: 2 Jinbe no lugar de 2 Mr.3 de 2, sem Ivankov, 2 Hancock de 7,
  4 Let's Go!! e 1 Gum-Gum Rain no lugar de Demon Aura e Gravity Blade (externo: RUSH-FS).
- **A do vídeo de simulador (02/12)**: 3 Mr.3 de 2, 2 Hancock de 7, sem Ivankov, 2 Let's Go!!, 2 Gravity Blade, 2
  Diable Jambe Flambé Shot (OP18-040), sem Demon Aura (externo: AGRE).
- **No ladder do simulador** a lista mais usada (24 jogadores, 75 jogos, 47%) é quase a nossa, com 2 Let's Go!! e 1
  Gum-Gum Rain no lugar do terceiro (externo: OPTCGWS).

**Tech por confronto** (cartas de fora da lista que as fontes indicam; texto conferido em cada uma). A Gum-Gum Rain,
que abria a tabela, entrou na lista (revisão); a Demon Aura e o Gravity Blade saíram da lista e viraram tech
(revisão):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Gravity Blade Raging Tiger | OP06-058 | Manda 2 Personagens de custo 6 ou menos ao fundo do deck | Newgate de 6 (Xebec), Mihawk de 6 (Buggy), Gunko (menos o Shamrock), Bonney de 5 (Law); não serve contra Enel | AGRE, ADAM; OPDECKS (1 campeã com 2) |
| Demon Aura Nine Sword Style Asura Blades Drawn Dead Man's Game | OP12-037 | Evento de 1, [Counter] +3000; uma fonte o joga no último turno para deixar o oponente com 1 DON!! | Versão mais agressiva; Luffy OP13-001 | AGRE, ABYSS |
| Diable Jambe Flambé Shot | OP18-040 | Evento de 4: K.O. num Personagem virado de custo 7 ou menos; com o Líder, "sai por 2". Não é Impel Down | Shiki (Xebec), Mihawk de 6 depois que bloqueia ou ataca (Buggy), forçar a proteção do Franky; inútil contra Gunko | AGRE; OPTCGWS (lista com 2: 33% em 30 jogos) |
| Mr.3(Galdino) | OP16-037 | De 2, Impel Down: ao entrar vira um Personagem do oponente de custo 5 ou menos | Criar o alvo virado da Flambé Shot | AGRE (testou e tirou); PORTAL (33% das listas); ONEH |
| Monkey.D.Luffy | ST30-012 | Luffy de 4: [Rush] por 1 DON!! e, ao atacar, vira um [Blocker] do oponente | Spandam (o golpe a mais), Buggy e Gunko com 1 ou 2 Blockers | AGRE; contra: ADAM, TCGP |
| Gum-Gum Twin Jet Pistol | OP16-039 | Evento de 1, Impel Down: [Double Attack] a um Luffy (o Líder) e vira até 2 Personagens de custo 3 ou menos | Law (campo baixo); turno do Let's Go!! | AGRE; OPDECKS (1 campeã) |
| Gum-Gum Jet Culverin | OP11-061 | Fundo do deck num Personagem de custo base 4 ou menos | Enel (Reiju, Franky); espelho | TCGP, ABYSS (formato anterior) |
| Crocodile | ST30-010 | Crocodile de 6, [Blocker]: um Personagem virado do oponente não desvira | Blockers | TRUS (formato anterior) |

- **Gloriosa (OP17-046) e Miss Buckingham Stussy (OP17-054)** aparecem em duas listas de fora, mas não são Impel Down
  (pelo texto da carta): em campo, desligam o Líder, como o Brook. Quem testou a Gloriosa a tirou: "pode ficar presa
  no campo e arruinar o jogo" (externo: AGRE, ONEGG, OPTCGWS).
- **Demon Aura**: as listas campeãs do OP18 não a jogam (externo: OPDECKS, RUSH-FS); o vídeo do OP18 prefere o
  Brook, porque "geralmente se precisa virar uma coisa só", e acha a Demon Aura válida numa versão mais agressiva
  (externo: AGRE). Ela está em 62% dos jogos do ladder e em 81,8% das listas do OP17 (externo: OPTCGWS, RUSH).

## Começo de jogo: começar e fazer campo cedo

> **Comece.** Ganhando a escolha, o deck começa (revisão de 16/12/2026). Começando, o turno de 5 DON!! é o do Buggy de
> 5 com o Prisoner.

A primeira revisão disse que "a melhor curva desse deck é na curva par", e o guia de 07/12 leu isso como ir em
segundo. Perguntada de novo, com as fontes de fora na frente, a revisão respondeu: "Então vamos alterar pra começar."
Na amostra, começando, 3-2; em segundo, 2-4. Quem ganhou a escolha começou em 2 de 5 vezes. O pacote não traz o
global separado por quem começa.

As fontes de fora dizem o contrário, "ir em segundo", com todas as letras: "basicamente, vá em segundo", "ir em
segundo é o ideal" (externo: RUSH, TCGP, AGRE, BANDAI, ROI, TRUS). O motivo delas é o primeiro turno: com 2 DON!!,
baixe um de 2, ative o Líder para desvirar 2 e baixe outro de 2 ou o Luffy de 1, e são "dois atacantes no turno 1"
(externo: AGRE, BANDAI, RUSH, TCGP). A regra do guia é a da revisão. Começando, o plano é o Buggy de 5 com Prisoner no
turno de 5 DON!!, ou o Crocodile se não houver Buggy: "o Buggy é basicamente o único jeito de vencer indo primeiro"
(externo: AGRE, TCGP, TRUS). Contra o Enel OP15-058, as fontes de fora que mandam começar (um top 4 de CS e um top 8 de
Regional, os dois no formato anterior) concordam com a regra (externo: TRUS, ADAM).

**Luffy de 1, Mr.1 e Mr.2 seguram a mão** (revisão): fazem campo cedo, colocam pressão no oponente e repõem a mão
comprando carta ao entrar. As fontes de fora seguram as mesmas três; o núcleo de 12 cartas está na mão de 5 em 76% das
vezes e em 94% com a troca (externo: RUSH, ADAM, STCG-1, STCG-2). Na amostra, as mãos mantidas tinham mais cartas de
custo 2 ou menos (2,8 em média) que as trocadas (1,7).

> **Troque a mão sem jogada até o turno de 3 DON!!.** A mão que só tem cartas de custo alto, sem jogada do turno de 3
> DON!! em diante, volta para o deck (revisão de 16/12/2026).

A pergunta era se, começando, a mão sem Buggy de 5 e sem carta que o ache se troca, como fazem três fontes de fora
("estou fazendo mulligan duro por formas de achar o Buggy"; "perder o Buggy no 5 é das coisas que mais odeio no deck;
então faço mulligan por ele") (externo: AGRE, ADAM, TRUS). A resposta não fala do Buggy de 5: dá a regra pelo custo.
O guia fica com ela, e a troca atrás do Buggy de 5 segue **(em aberto)**. O Luffy de 1, o Domino e o Ivankov buscam
Impel Down e acham o Buggy (pelo texto da carta).

Os primeiros turnos são dos corpos baratos e dos buscadores:

- **Mr.1**, **Mr.2** e **Domino** foram as jogadas dos 5 turnos de 3 DON!!: Mr.1 (4), Mr.2 (2) e Domino (2). As fontes
  baixam o **Mr.2 antes do Mr.1**: o Mr.2 não tem Counter e o Mr.1 tem, e o Mr.2 ataca copiando o Líder do oponente,
  "sempre pedindo 2000" (externo: ADAM, TRUS, TCGP, ONEH). Contra Líder que sobe de poder, o Mr.2 se guarda para
  quando ele subir (externo: TRUS, AGRE, TCGP).
- **Luffy de 1** é buscador: depois dele, os jogadores pegaram Mr.2 (7), Prisoner (6) e Mr.3 de 4 (4). Baixe-o com
  nomes diferentes no campo, porque o bônus dele conta os nomes (externo: AGRE, BANDAI); "se você não joga quatro, não
  vai ganhar" (externo: ADAM).
- **Domino** também busca: depois dele, pegaram Luffy de 1 (5), Mr.1 (4) e Buggy de 5 (3). Baixe os de 2 que compram
  antes do buscador, para ter a chance de comprar um Luffy de 1; o próprio autor diz "acho" (externo: AGRE).
- **Crocodile no turno de 4 DON!! em segundo** é "a carta que quero no turno 2 indo em segundo" (externo: ROI, TRUS,
  AGRE). Sem Crocodile, o Ivankov é a jogada desse turno (externo: TRUS, BANCHI).

## Meio de jogo: o Líder desvira 2 DON!! e o campo enche

A habilidade do Líder: "[Activate: Main] [Once Per Turn] Se os únicos Personagens no seu campo são do tipo {Impel
Down}, desvire até 2 dos seus DON!!." Ative em todo turno: na amostra ela saiu em todos os turnos registrados do
turno 3 ao 11 (59 ativações). Na prática, são 2 DON!! a mais por turno **(leitura)**. Lá fora a leitura é a mesma:
"todo Impel Down de 2 sai de graça uma vez por turno", ou "a carta que você joga custa 2 a menos"; o cuidado é a
ordem, porque os DON!! precisam estar virados para desvirar (externo: STCG-2, AGRE). Os 2 DON!! também podem virar
carta (Mr.1, Mr.2, Mr.3 de 4) em vez de ataque (externo: TRUS).

> **Baixe num turno, agrida no seguinte.** O deck quer baixar o máximo de atacantes num turno e agredir no turno
> seguinte (revisão).

As fontes de fora pedem o mesmo cuidado com o turno do oponente: "se todos os seus estão deitados no turno dele, ele
pode limpar a mesa"; tenha um plano para repor ou proteger os de 2 antes de virar o campo para atacar, porque o
oponente sabe do Let's Go!! (externo: YUYU, AGRE, BANCHI). Ver "Ataque".

As cartas que enchem o campo:

- **Crocodile** (4, [Blocker]) devolve à mão, ao entrar, um Personagem de custo 2 ou mais para baixar um Impel Down
  de custo 2 ou menos. Nas escolhas depois dele aparecem Mr.1 (14), Domino (6) e Mr.2 (6). **(leitura)** É o laço
  de devolver e baixar de novo os de 2 que compram carta ao entrar. Foi a jogada de 4 DON!!: 5 vezes em 6 turnos.
  As fontes confirmam o laço e acrescentam a ordem: **ataque primeiro com o de 2**, baixe o Crocodile, devolva o de 2
  e baixe de novo. Ele compra outra carta e volta em pé, então o oponente não pode trocar nele (externo: TCGP, ADAM,
  ONEH, TRUS, AGRE). Também dá para devolver o Mr.3 de 2 ou a Hancock de 4 e usar de novo (externo: AGRE).
- **Buggy de 5** compra 1 ao entrar e baixa um Prisoner da mão: em 12 das 14 escolhas depois dele, o alvo foi o
  Prisoner. No turno do oponente, dá [Blocker] a um Prisoner. Para as fontes, é o centro do deck e "o jeito número 1
  de reconstruir o campo" (externo: ROI, TRUS, AGRE). "Se você baixa dois pequenos no 3 e depois Buggy + Prisoner, em
  90% dos confrontos você ganha, porque eles não removem duas coisas de uma vez" (externo: ADAM).
- **Mr.3 de 4** vai para o lixo para comprar 2, e um Personagem do oponente de custo 9 ou menos não ataca. Foi
  ativado 8 vezes; alvos: Alvida (5), Teach (2), Shiki (1). Dá para atacar com ele e depois ativar (externo: BANDAI).
  "É o seu mais um turno", e dá ao deck "mais resistência do que parece" (externo: AGRE, TRUS, ROI). Com 9 ou 10
  DON!!, a Hancock de 7 trava um atacante, o Líder desvira 2 e o Mr.3 de 4 trava o segundo (externo: AGRE, TCGP,
  RUSH). "Não dependa demais dele" (externo: AGRE).
- **Hancock de 4** (EB05-028): com 9 ou mais cartas na mão do oponente, ele descarta 4 (pelo texto da carta). Saiu 2
  vezes, no turno de 6 DON!!. Uma fonte do OP18 a chama de "devastadora": Xebec e Buggy compram muito e chegam a 9
  cartas, e o Líder do Sabo tem 4000 e é fácil levá-lo a 9 atacando; mesmo sem baixar, **guarde uma na mão**, porque
  o oponente joga em volta dela (externo: AGRE).
- **Mr.3 de 2** (ST30-014) dá até 2 DON!! virados a até 2 Personagens de 6000 de base: Prisoner, Buggy de 5,
  Crocodile e Brook (pelo texto da carta). "Paga o próprio custo e o de outro" (externo: AGRE, ADAM, STCG-2).

Gaste o DON!! do turno: a sobra no fim do turno ficou de 0 a 0,6, e só 1 turno passou sem baixar nada (com 10
DON!!).

## Fim de jogo: Hancock de 7, Brook e Let's Go!!

O fechamento é a Hancock de 7 (9000, [Unblockable], e um Personagem do oponente não pode ser virado). Ela entrou
com 8 e 9 DON!!. Pelo texto da carta, ela não trava Personagem chamado Monkey.D.Luffy (ver o confronto com o Luffy
OP13-001).

> **O Brook só entra no turno do letal.** Baixe o Brook quando há possibilidade de letal (revisão). Vale pesar se
> ele entra antes de atacar com o resto da mesa.

A sequência do Brook, pela revisão:

- **Ao entrar**, o Brook vira uma carta do oponente: um DON!! ativo, para tirar um Counter ou um Blocker possível,
  ou o Estágio do Franky, se o Estágio for defensivo.
- **A habilidade dele** manda o Brook para o lixo e desvira outro atacante. Na amostra ele foi ativado 2 vezes, as
  duas na Hancock de 7.
- **O Líder** então desvira mais DON!!, que vão para o Personagem que ataca de novo.

As fontes de fora jogam a mesma linha: com a Hancock em campo, o Brook vira um DON!! do oponente, a Hancock ataca com
4 DON!! (13000), o Brook vai para o lixo e desvira a Hancock, o Líder volta a funcionar e a Hancock ataca de novo com
13000 a 15000 [Unblockable] (externo: AGRE, ROI, ABYSS). Uma fonte diz quando o Brook rende mais: "quando o tabuleiro
foi limpo ou um Let's Go!! só não fecha"; ela também virou o Blocker do oponente com ele (externo: ABYSS). Outra
combina o Brook com o Mr.3 de 2: o Mr.3 dá 4 DON!!, o Brook se descarta e desvira o Mr.3, que dá mais 2 (externo:
ADAM). Lembre: com o Brook em campo, o Líder não ativa; um juiz confirmou numa partida de torneio (externo: ADAM).

> **Let's Go!! depende da partida.** Com letal possível e a mesa favorável ao Evento, jogue como [Main]; senão,
> use como Counter (revisão).

Como [Main], o Let's Go!! To the Navy Headquarters!! vira 6 DON!! e, com 5 Impel Down de nomes diferentes, desvira
o Líder e todos os Personagens. Foi jogado assim 1 vez, com 9 DON!!; como Counter (+3000), 5 vezes. Lá fora é o
mesmo: "até 12 ataques" quando dá, e Counter de +3000 quando não dá, "risco baixo" (externo: RUSH, ADAM, TCGP,
BANCHI).

- **O turno antes do letal**: não ataque com todos; deixe Impel Down em pé para chegar ao turno seguinte com os 5
  nomes, e, com duas cópias de um nome, ataque com uma só (externo: ONEH, TCGP, BANCHI).
- **O quinto nome**: com só 4 nomes diferentes, o Mr.3 de 2 (ou o Ivankov baixando um de 2) faz o quinto e paga o
  resto; depois do Let's Go!! o Mr.3 de 2 desvira e dá DON!! de novo, porque não tem limite por turno (externo: ADAM,
  TCGP, ROI; pelo texto da carta).
- **Letal sem Let's Go!!**: com 5 Personagens em campo, baixe o Luffy de 1 no lugar de um Personagem que tem DON!!;
  os DON!! voltam e você ganha 1 (externo: TRUS).
- **Conte o letal**: se você sobrevive ao turno seguinte, pressione a mão do oponente; "muitas vezes Hancock e um
  campo largo bastam" (externo: TCGP).

## Plano de turnos para treinar

1. **3 DON!! (começando): um corpo de 2.** Mr.1, Mr.2 ou Domino, para fazer campo cedo. Em segundo, no turno de 2
   DON!!, as fontes já baixam dois de 2 com o Líder (externo: AGRE, BANDAI, RUSH, TCGP).
2. **4 DON!!: Crocodile.** Ataque com o de 2, devolva-o à mão com o Crocodile e baixe-o de novo, em pé (externo:
   TCGP, ADAM, ONEH, TRUS). Ative o Líder, como em todo turno, para desvirar até 2 DON!!.
3. **5 DON!! (começando): Buggy de 5.** Compre 1 e baixe um Prisoner da mão. O turno chega a 2,6 ataques.
4. **6 DON!!: mais atacantes.** Mr.3 de 4, Luffy de 1, Hancock de 4 ou Ivankov. O turno chega a 2,5 ataques.
5. **7 DON!! (começando): Mr.1, Buggy de 5 ou Ivankov.** O turno chega a 3,4 ataques.
6. **8 DON!!: Hancock de 7.** Com 9000 e [Unblockable], é o fechamento do deck. Buggy de 5, Mr.2 e Luffy de 1
   também saíram neste turno.
7. **10 DON!!: feche o jogo.** Buggy de 5 (o mais jogado), Mr.3 de 4, Crocodile ou Hancock de 7. Com letal
   possível, entram o Brook e, se a mesa favorece, o Let's Go!! como [Main]. Hancock de 7 e Mr.3 de 4 no mesmo turno
   travam dois atacantes do oponente (externo: AGRE, TCGP).

Começando (a regra, revisão), os seus turnos são de 3, 5, 7, 9 e 10 DON!!; os passos de 4, 6 e 8 DON!! valem quando o
oponente ganha o dado e começa.

## Ataque: Vida ou Personagens

Ataque a Vida: foram 123 ataques no Líder e 23 em Personagens (16%). Bata em Personagem no meio do jogo, com o
oponente em 4 e 3 de Vida (17 de 74 ataques), e quase nunca no fim.

**Não exponha o campo todo de uma vez.** "O erro mais comum é atacar com tudo logo depois de baixar": vá o mais
largo possível mantendo os Personagens em pé e ataque quando vale (externo: TCGP). O vídeo do OP18 não ataca logo com
os de 2: monta, compra e ataca quando tem Blocker para defendê-los ou tantos Personagens que perder um não importa
(externo: AGRE). Um top 8 de Regional chama o deck de "deck de tempo" e ataca com o pequeno quando quer ganhar tempo
ou quando ele vai ser trocado pelo Buggy de 5 + Prisoner no turno seguinte (externo: ADAM, TCGP).

> **O de 2 ataca para ganhar tempo.** Ataque com o de 2 quando quer ganhar tempo ou quando ele vai ser trocado pelo
> Buggy de 5 + Prisoner no turno seguinte (revisão de 16/12/2026: "seguir com a dica do top 8").

A regra de base continua a da primeira revisão, "baixe num turno, agrida no seguinte"; a dica do top 8 diz quando o
de 2 ataca antes disso. A resposta não comenta guardar Impel Down em pé no turno antes do Let's Go!!, que três fontes
pedem (ver "Fim de jogo").

- **Alvos que apareceram**: Charlotte Pudding (4), Wang Zhi, Don Marlon, Luffy OP14-013 e Kid & Killer (2 cada).
- **Quem ataca**: o Líder em 54 ataques; depois Mr.1 (17), Hancock de 7 (12), Mr.2 (11), Prisoner (11), Luffy de 1
  (10) e Buggy de 5 (8).
- **Onde vai o DON!!**: Líder (32), Mr.1 (20), Luffy de 1 (15), Crocodile (12) e Mr.2 (12).
- **Quanto pedir**: na dúvida, ataques de 5000 a 6000 em todos, para gastar cedo os Counters de 2000 do oponente,
  porque o último turno é "6000 em sequência" (externo: BANCHI, ONEH). Com 1 carta na mão do oponente, ataque pedindo
  2000 (externo: ABYSS).
- **Mr.1** com DON!! e 5 cartas na mão vai a 5000 de poder, e ataca com 6000 contando o DON!! (pelo texto da carta;
  externo: TCGP).
- **Luffy de 1** ganha +1000 por Personagem de nome diferente. Conta ele mesmo e o Brook; chega fácil a 5000, e a
  6000 no meio do jogo (externo: AGRE).
- **Mr.2**, ao atacar, fica com o poder do Líder do oponente.

## Defesa: Counter, bloqueio e Trigger

> **Defenda cedo e fique em 2 ou 3 de Vida com a mão boa.** O deck compra o bastante para defender os ataques cedo
> sem perder mão demais (revisão de 16/12/2026: "seguir com os guias").

A regra é a dos dois guias de fora (formato anterior): "fique saudável usando o ataque como defesa"; o deck compra o
bastante para defender os ataques cedo e ficar em 2 ou 3 de Vida sem perder mão demais, e com a Vida alta o oponente
tende a atacar o campo; "manter a vida alta vale muito neste deck", porque prepara o turno do Let's Go!! (externo:
TCGP, BANCHI). Um top 8 de Regional perdeu o único jogo de um dia por tomar Vida procurando o Brook (externo: ADAM).
Ela troca a leitura do guia de 07/12, que saiu dos nossos números: os nossos jogadores defenderam pouco com 4 e 3 de
Vida (3 Counters em 14 ataques e 3 em 16) e passaram a defender com 2 ou menos (24 de 40).

> **O Prisoner pode ir de Counter.** Com 8 cópias, as compras e os buscadores do deck, é bem possível achar outro
> até o turno do Buggy de 5 (revisão).

- **Quanto pagar**: defenderam 1000 em 54% das vezes (13 de 24), 2000 em 5 de 10, 3000 em 5 de 12, 4000 em 2 de 9
  e 5000 em 3 de 8.
- **Com qual carta**: Prisoner of Impel Down (14, 8 delas com 0 de Vida) e Buggy de 5 (10) foram os Counters mais
  usados. O Mr.3 de 2 também é Counter de 2000 (externo: ROI); para salvar um Prisoner atacado, o vídeo do OP18 daria
  os dois Mr.3 de 2 (externo: AGRE).
- **Let's Go!!** fica de Counter quando não dá o letal (revisão; ver "Fim de jogo").
- **Blockers usados**: Crocodile (9) e Prisoner, com o [Blocker] do Buggy de 5 (3).
- **Proteger Personagem**: Buggy de 5 (6 de 8), Crocodile (4 de 12) e Hancock de 7 (2 de 3) foram protegidos. Mr.1
  (2 de 16) e Luffy de 1 (0 de 3) foram deixados. "Os pequenos costumam ser shuriken": são descartáveis (externo:
  BANCHI).
- **O deck pode secar de Counter no fim**, porque gasta as cartas ao ciclar; Mr.3 de 4 e Gum-Gum Rain remediam
  (externo: ADAM). A Gum-Gum Rain, agora na lista, dá +3000 descartando a carta sem Counter da mão. Uma fonte perdeu para o Enel com 2 Counters de 2000 em 7 ou 8 cartas na mão (externo: ABYSS).
- **Trigger**: na lista de referência, as cartas com [Trigger] são Domino (4) e Gum-Gum Rain (2; o [Trigger] devolve à
  mão um Personagem de custo 2 ou menos, pelo texto da carta). Na lista média eram Domino, Gravity Blade Raging Tiger
  (1) e Electrical Luna (1). Na amostra, a pergunta da carta da Vida apareceu 32 vezes e a resposta foi "sim" em 2. O arquivo não
  registra qual carta saiu da Vida. O [Trigger] do Gravity Blade "quase nunca aparece" (externo: AGRE); nenhuma fonte
  fala em recusar [Trigger].

## Detalhes que decidem

- **O Brook e a habilidade do Líder**: todo o deck é Impel Down, menos o Brook e os Eventos. **(leitura)** Baixar o
  Brook desliga a habilidade enquanto ele estiver em campo; a ativação do Brook (ele vai para o lixo e desvira um
  Personagem de custo 8 ou menos) resolve isso no mesmo turno. As fontes confirmam (externo: ADAM, STCG-1, ABYSS), e
  uma acrescenta outra saída: empurrar o Brook com o sexto Personagem (externo: ONEH). **Gloriosa e Stussy**, que
  aparecem em listas de fora, também desligam o Líder (pelo texto da carta).
- **Mr.3 de 2** (ST30-014) vira e dá até 2 DON!! virados a cada Personagem de 6000 de base. Foi ativado 3 vezes, em
  Prisoner e Crocodile.
- **Cartas sem Counter no fim**: Crocodile, Mr.2 e Hancock de 7 não têm Counter; a Gum-Gum Rain, que entrou na
  lista (revisão), é como o deck as joga fora: descarta uma delas no Counter (externo: ADAM, BANCHI, TRUS). O Mr.1 só ganha o bônus com 5 cartas
  na mão, e no turno do Let's Go!! às vezes não há (externo: ROI, TRUS).
- **O Buggy de 7 (P-084)**, a promo do Buggy: com Líder Buggy, os Personagens de custo 3 e 4 não atacam (pelo texto
  da carta). Contra ela, Crocodile, Mr.3 de 4, Hancock de 4 e Ivankov não atacam; os de 2 e o Luffy de 1 atacam. A
  lista do Buggy tem 1 cópia; "a maioria cortou ou joga 1" (externo: AGRE).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos). Com menos de 30 jogos, a
leitura fica "poucos jogos":

| Confronto | Vitórias | Leitura |
|---|---|---|
| Saint Gunko OP18-060 | 56% (41) | favorável |
| Rocks.D.Xebec OP17-039 | 48% (58) | equilibrado |
| Buggy OP09-042 | 38% (32) | desfavorável |
| Luffy & Ace ST30-001 | 71% (7) | poucos jogos |
| Luffy ST10-002 | 61% (23) | poucos jogos |
| Franky OP18-021 | 50% (18) | poucos jogos |
| Ms. All Sunday OP18-041 | 50% (8) | poucos jogos |
| Enel OP15-058 | 48% (21) | poucos jogos |
| Nico Robin EB05-010 | 43% (14) | poucos jogos |
| Spandam OP18-079 | 41% (17) | poucos jogos |
| Luffy OP13-001 | 38% (26) | poucos jogos |
| Sabo OP13-004 | 36% (11) | poucos jogos |
| Luffy OP18-022 | 33% (9) | poucos jogos |
| Law OP14-001 | 23% (13) | poucos jogos |

Nos torneios do pacote (vitórias-derrotas): 2-1 contra Spandam, 1-2 contra Buggy, 1-1 contra Xebec, 1-1 contra
Law, 0-1 contra Luffy OP18-022.

Números de fora: no ladder do OPTCG Web Sim (22/11 a 10/12/2026, quase todo depois do banimento de 27/11; 1.676
jogos do Líder, 46% de vitórias), os confrontos com 30 jogos ou mais deram Gunko 52% de 169, Xebec 44% de 163, Buggy
44% de 147, Franky 56% de 140, Spandam 36% de 115, Luffy ST10-002 50% de 113, Law 32% de 112, Robin 48% de 94, Enel
41% de 75, Luffy OP13-001 35% de 60, Sabo 35% de 51, Luffy OP18-022 54% de 48, Ms. All Sunday 31% de 42 e Luffy &
Ace 42% de 31 (externo: OPTCGWS). Com amostra bem maior, confirmam Law, Spandam, Luffy OP13-001 e Sabo como ruins e
Gunko e Franky como os melhores. Três dos nossos "poucos jogos" mudam de lado: Ms. All Sunday, Luffy & Ace e Luffy
OP18-022. Em torneio, o Líder fez 0,5% dos resultados do OP18 e nenhum top 32 no Regional de Pomona (08/11); o melhor
resultado recente é um 9º de 70 num torneio online de 08/12, com 4-2 e lista não publicada (externo: OPDECKS,
OPTCGWS, ONEGG).

Como jogar:

- **Buggy (38%, 32 jogos) e Xebec (48%, 58 jogos)**: agredir para deixá-los desconfortáveis quando começarem a
  baixar os Personagens caros que costumam baixar (revisão). 1-2 contra o Buggy e 1-1 contra o Xebec na amostra.
  A pausa para a Hancock de 4 entra no plano (revisão de 16/12/2026): se o Xebec tomar um ataque e ficar perto de 9
  cartas, **pare de atacar** para deixá-lo exposto à Hancock de 4; contra o Buggy, ataque para forçá-lo a ter a mão
  cheia no turno seguinte, pelo mesmo motivo. É o plano do vídeo do OP18, que ganhou dos dois e acha os dois
  confrontos muito bons para o Luffy (externo: AGRE).

As notas abaixo são **(leitura)** e **(externo)**: a revisão não as comentou. O Gravity Blade que elas citam saiu da
lista na segunda revisão e ficou como tech (ver "Lista de referência").

- **Buggy (38%, 32 jogos)**: o único confronto desfavorável com amostra global razoável. As fontes discordam do lado:
  o vídeo do OP18 acha favorável; um jogador de Buggy diz que é desfavorável ao Luffy, que "não tem como lidar com a
  Alvida, fora encadear Mr.3 de 4 e Hancock de 7" (externo: AGRE, BUGGY-MDB). O Buggy vira favorito se o Luffy não vê
  atacantes cedo, não vê Buggy de 5 + Prisoner, ou se o Buggy vê muitos buscadores que limpam os de 2 (externo: AGRE).
  O Mr.3 de 4 trava a Alvida de 9 (EB05-021), que anula o efeito de um Personagem ao atacar; a Flambé Shot pega o
  Mihawk de 6 (OP09-048) depois que ele bloqueia ou ataca; o Gravity Blade tira os dois Mihawk; o Brook vira o único
  Blocker (externo: AGRE; pelo texto da carta). O Crocodile & Mihawk (ST25-003) dele troca uma remoção por 1 carta da
  mão, uma vez por turno, e a lista dele tem 2 Gravity Blade (pelo texto da carta).
- **Gunko (56%, 41 jogos)**: favorável no global; nenhum jogo na amostra. "Atropele indo rápido"; o Gravity Blade
  tira tudo menos o Saint Shamrock (OP18-119), de custo 8; a Hancock de 7 com o Brook fecha bem; a Flambé Shot é
  inútil aqui (externo: AGRE).
- **Xebec (48%, 58 jogos)**: o confronto mais jogado, equilibrado. A Gloriosa (OP17-046) dele manda ao fundo um
  Personagem de custo 5 ou menos: tira um atacante e um nome do Luffy de 1 (pelo texto da carta; externo: AGRE).
  Começando, baixe nomes diferentes e busque sem pressa; no turno seguinte, Buggy de 5 + Prisoner e ataque com tudo;
  Gravity Blade no turno de 7 DON!! nos Edward.Newgate de 6 (OP17-040) se ele não tem proteção; a Hancock de 7 trava
  o Xebec de 10 (OP17-118) e o Mr.3 de 4 trava o Shiki (OP17-048) (externo: AGRE). O Kyo (OP17-045) dele troca
  qualquer remoção de Personagem por 2 cartas da mão (pelo texto da carta). Começando, "precisa vencer muito rápido";
  em segundo, você se desenvolve e vence devagar (externo: AGRE).
- **Law (23%, 13 jogos)**: o pior número, mas com poucos jogos; fora, 32% de 112. O Gravity Blade tirando as Bonney de
  5 (EB05-001) é "basicamente o único jeito de vencer" (externo: AGRE). O Twin Jet Pistol (OP16-039) vira até 2 de
  custo 3 ou menos do campo dele; vira, não tira (pelo texto da carta).
- **Spandam (41%, 17 jogos)**: "meio pesadelo", muita remoção; o Luffy de 4 (ST30-012) com [Rush] seria o golpe a
  mais (externo: AGRE). Contra quem limpa a mesa, uma fonte do formato anterior deixa virado o que é descartável para
  gastar a mão do oponente, rebaixa em pé com o Crocodile, aguenta 1 turno e joga o Let's Go!! (externo: BANCHI).
- **Luffy OP13-001 (38%, 26 jogos)**: "o problema" (externo: AGRE). O Líder dele ganha +2000 por DON!! que vira
  quando é atacado, e o Luffy de 9 (OP18-118) dele não é travado pela Hancock de 7, que não pega Monkey.D.Luffy (pelo
  texto da carta). O Let's Go!! é "basicamente o único jeito de vencer" (externo: AGRE). Uma fonte do formato anterior
  ataca com o Líder a 5000 e o resto a 7000, para ele segurar a mão com medo do Mr.1 e do Mr.2 com DON!!; quando ele
  gasta a defesa, para, baixa Hancock de 7 ou Crocodile e trava, e usa a Demon Aura no último turno para deixá-lo com
  1 DON!! (externo: ABYSS).
- **Luffy ST10-002 (61%, 23 jogos)**: fora, 50% de 113. O Mr.2 copia o Líder dele, de 6000; a Hancock de 7 com o
  Brook fecha, e o Brook vira o DON!! que ele usaria; o Luffy de 10 (OP05-119) dele dá um turno extra e "assusta
  muito", então bloqueie e dê 2000 para não tomar dano demais (externo: AGRE; pelo texto da carta).
- **Franky (50%, 18 jogos)**: fora, 56% de 140. Só uma carta de proteção, a "Robin"; a Flambé Shot a força e o Gravity
  Blade tira o resto (externo: AGRE). A carta não está na lista do Franky e não foi identificada.
- **Sabo (36%, 11 jogos)**: a Hancock de 4 cedo (o Líder dele tem 4000 com 4 ou mais de Vida, e é fácil levá-lo a 9
  cartas) e o Let's Go!! como plano, porque ele quase não joga Loki (externo: AGRE). O Loki (OP17-119) dá K.O. em
  Personagens de custo somado 4 ou menos: dois de 2 de uma vez (pelo texto da carta).
- **Luffy OP18-022 (33%, 9 jogos)**: fora, 54% de 48. O Líder dele fica com 7000 em pé; numa partida, o Brook o virou
  e ele caiu para 5000 (externo: AGRE).
- **Enel (48%, 21 jogos)**: fora, 41% de 75. O confronto mais discutido do formato anterior, com as fontes divididas:
  28-52 em rodadas de torneio online do OP16; "não é tão ruim quanto dizem"; desfavorável contra remoção forte de
  tabuleiro; e um campeão de CS que ganhou todas (externo: STCG-1, ADAM, ROI, GABU). Começar (ver "Começo de jogo").
  A Hancock de 7 trava o Enel e um Blocker, o Mr.3 de 4 é "o único jeito de vencer", e o Gravity Blade não serve
  (externo: ADAM); outra fonte acha a Hancock de 7 fraca aqui (externo: BANCHI).
- **Luffy & Ace (71%, 7 jogos), Ms. All Sunday (50%, 8 jogos), Nico Robin (43%, 14 jogos)**: nenhuma fonte de fora
  traz plano. Fora, 42% de 31, 31% de 42 e 48% de 94 (externo: OPTCGWS).
- Na amostra não há jogos suficientes contra nenhum Líder para dizer como jogar o confronto.

Outros Líderes, todos do formato anterior: o Teach OP16-080 era o melhor confronto (79-45 em rodadas; ataque com
7000 antes, para evitar o [Trigger]); a Nami OP11-041, uma guerra de recursos em que o Let's Go!! é "lixo" (49-73);
o Kalgara, o pior (9-27) (externo: STCG-1, ADAM, TRUS). No espelho, vá o mais largo possível, com Luffy de 1 em 3 ou
mais; o Mr.3 de 4 vira Counter cedo, porque o espelho pune atacar (externo: ADAM, BANCHI).

## Os números da amostra

As tabelas dos 11 jogos da amostra, para conferir o que o guia diz.

### Mulligan

Trocaram a mão em 6 dos 11 jogos (2 vitórias); mantiveram em 5 (3 vitórias).

- As mãos mantidas tinham mais cartas de custo 2 ou menos (2,8 em média) que as trocadas (1,7). Das 6 trocadas, 3
  tinham 2 ou mais cartas de custo 5 ou mais; das 5 mantidas, 1.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno |
|---|---|---|---|
| 3 | 5 | Mr.1 (4), Mr.2 (2), Domino (2) | 1,0 |
| 4 | 6 | Crocodile (5), Domino, Luffy de 1, Mr.3 de 4, Jinbe | 1,7 |
| 5 | 5 | Buggy de 5 (3), Crocodile (2) | 2,6 |
| 6 | 6 | Mr.3 de 4 (3), Luffy de 1 (2), Hancock de 4 (2), Ivankov (2) | 2,5 |
| 7 | 5 | Mr.1 (3), Buggy de 5 (2), Ivankov (2) | 3,4 |
| 8 | 5 | Hancock de 7 (3), Buggy de 5, Mr.2, Luffy de 1 | 2,4 |
| 9 | 5 | Hancock de 7 (2), Luffy de 1, Ivankov, Domino, Let's Go!! | 4,0 |
| 10 | 15 | Buggy de 5 (5), Mr.3 de 4 (3), Crocodile (3), Luffy ST30-012 (2), Hancock de 7 (2) | 3,6 |

- Sobra de DON!! no fim do turno: de 0 a 0,6. Só 1 turno sem baixar nada (com 10 DON!!).

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 13 | 0 |
| 4 | 21 | 8 |
| 3 | 36 | 9 |
| 2 | 31 | 5 |
| 1 | 15 | 1 |
| 0 | 7 | 0 |

- No total: 123 ataques no Líder e 23 em Personagens (16%).

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 14 | 3 | 0 | 11 |
| 3 | 16 | 3 | 4 | 9 |
| 2 | 18 | 10 | 2 | 6 |
| 1 | 10 | 5 | 0 | 5 |
| 0 | 12 | 9 | 0 | 3 |

- **Por margem pedida**: 1000 em 54% (13 de 24), 2000 em 5 de 10, 3000 em 5 de 12, 4000 em 2 de 9, 5000 em 3 de 8.
- **Com qual carta**: Prisoner of Impel Down 14 (8 delas com 0 de Vida), Buggy de 5 10, Let's Go!! 5, Mr.3 de 4 5,
  Mr.3 de 2 3, Mr.1 3.
- **Blockers usados**: Crocodile 9, Prisoner (com o [Blocker] do Buggy de 5) 3.
- **Proteger Personagem**: 21 de 62 ataques a Personagens levaram Counter. Protegidos: Buggy de 5 (6 de 8),
  Crocodile (4 de 12), Hancock de 7 (2 de 3). Mr.1 (2 de 16) e Luffy de 1 (0 de 3) foram deixados.

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. **Só as fontes marcadas (OP18) são do
formato atual**; as outras são do OP16 ou do OP17, quando o deck era o mais jogado e o meta era outro. As seções pagas
dos artigos japoneses não foram lidas (onde diz "só a parte grátis"). O "gumgum.gg" é um site de listas de fora, sem
relação com este projeto.

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| AGRE | Agre (YouTube), "GU Luffy Is A GREAT Meta Call In OP18!" | 02/12/2026 (OP18) | lista comentada + 3 partidas no simulador (Buggy, Luffy ST10-002, Xebec) | nenhuma de torneio; ganhou as três | https://www.youtube.com/watch?v=WOMq-KPYjMg |
| ADAM | Vampyr Gaming com Adam, "How To Play G/U Luffy" | 30/06/2026 (OP16) | entrevista com lista | top 8 do Regional do México (1º no suíço, 17 jogos); top 16 em Toronto | https://www.youtube.com/watch?v=Yxjax_ZAspE |
| TCGP | Joshua Calixto (TCGplayer), "Blue Green Luffy Deck Guide" | 17/07/2026 (OP16) | artigo-guia | criador de conteúdo; usa a lista do 1º de um Treasure Cup (10-0) | https://www.tcgplayer.com/content/article/Blue-Green-Luffy-Deck-Guide-One-Piece-Card-Game/b95e6516-819c-47d2-93d7-ccdd36caf43c/ |
| BUGGY-MDB | Maxwell D. Burton, "U Buggy vs UG Luffy" | 20/11/2026 (OP18) | partida de ladder, lado do Buggy | nenhuma; só a descrição abriu | https://www.youtube.com/watch?v=60xBZdCS1UU |
| BANDAI | Bandai, "Recommended Decks" | 12/06/2026 (OP16) | lista oficial comentada | fabricante; teoria, sem partidas | https://en.onepiece-cardgame.com/feature/deck/deck_103.php |
| OPTCGWS | OPTCG Web Sim, página do Líder | 22/11 a 10/12/2026 (OP18) | estatística de ladder | 1.676 jogos, 46% de vitórias; quase todo depois do banimento | https://optcgwebsim.com/decks/op16-022-monkey-d-luffy/ |
| OPDECKS | opdecks.xyz, página do Líder e 3 listas campeãs | 11/11 a 26/11/2026 (OP18) | listas de torneio de loja no Japão | agregador; 0,5% dos resultados do OP18 | https://www.opdecks.xyz/leader/monkey-d-luffy-op16-022 |
| ONEGG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneio | 5 listas, 28 partidas: o site diz que é pouco para avaliar | https://onepiece.gg/meta/op16-022-monkeydluffy/ |
| GUMGUM | gumgum.gg (site de listas de fora, sem relação com o projeto) | 16/11 a 26/11/2026 (OP18) | listas de torneio | 4 listas; só a tabela abriu | https://gumgum.gg/one-piece/decklists/leader/OP16-022/monkey-d-luffy/OP18 |
| STCG-1 | Shonen TCG, "OP-16 Green Blue Luffy Deck Guide" | 04/06, revisto 19/10/2026 (OP16) | artigo com estatística de torneio | redação; 238 eventos, 326 listas | https://www.shonentcg.com/blog/op-16-luffy-deck-guide |
| STCG-2 | Shonen TCG, "OP-16 Impel Down Luffy Deck Guide" | 24/06, revisto 21/10/2026 (OP16) | artigo (lista da Bandai x listas de torneio) | redação; mesma base | https://www.shonentcg.com/blog/op-16-impel-down-luffy-deck-guide |
| RUSH-FS | Card Rush, lista campeã | 20/11/2026 (OP18) | lista de torneio, sem texto | 1º numa Flagship de 17 jogadores | https://cardrush.media/onepiece/decks/2286 |
| PORTAL | TCG Portal | atualizado 25/11/2026 | estatística + guia | wiki de dados; base de listas do OP17 | https://tcg-portal.jp/onepiece/deck-guides/82 |
| RUSH | Card Rush (redação), guia do deck | 06/10/2026 (OP17) | guia de loja + tabela de adoção | 11 listas de torneio | https://cardrush.media/onepiece/articles/39 |
| ROI | ろい (note; só a parte grátis) | 14/09/2026 (OP17) | guia pago | 1º numa Flagship; 4-1 no classificatório de loja | https://note.com/moneyzerodome/n/n5b7e589842ea |
| ONEH | ワンハッピー編集部 | 30/07/2026 (OP16) | guia de loja | lista do 1º da CS de Osaka; texto da redação | https://www.onehappy.co.jp/blog/blue-green-luffy/ |
| GABU | がぶ (note; só a introdução) | 26/07/2026 (OP16.5) | guia pago | 1º na CS de Osaka | https://note.com/clean_tulip152/n/n9d36e3187a21 |
| ABYSS | あび (note, inteiro) | 12/07/2026 (OP16) | relato de 9 partidas | 7-2 na CS de Fukuoka; 5 Flagships ganhas | https://note.com/abyss_but/n/n474542938c75 |
| BANCHI | ばんちき (note, inteiro) | 26/06/2026 (OP16) | guia grátis | top 8 em CS de Hiroshima com outros decks | https://note.com/akaban_vault/n/n8e9dc360e255 |
| TRUS | とらす (note; só a parte grátis) | 13/06/2026 (OP16) | guia pago | top 4 na CS de Hokkaido | https://note.com/trus_poke/n/nc56e26aeecb9 |
| YUYU | ぐでたま (遊々亭) | 29/05/2026 (lançamento) | apresentação de deck | teoria de antes do lançamento | https://yuyu-tei.jp/show/opc/content/26749 |

Lidas e sem nada a acrescentar: a matriz de confrontos do opdecks.xyz (não tem este Líder). Não abriram: três tópicos
do r/OnePieceTCG (um deles, de um jogador que se diz campeão várias vezes, só pelo que o STCG-1 cita) e cinco guias
japoneses pagos. As notas de cada fonte estão em `docs/pesquisa-externa/op16-luffy/notas/`.

## Revisão

O guia foi revisado duas vezes pelo dono do projeto.

**Primeira revisão, em 07/12/2026**, sobre o rascunho escrito só com a amostra dos nossos torneios:

1. **Lista (Prisoner)**: a lista de referência é a do 7º do Feriadão, com 8 Prisoner of Impel Down, 1 Ivankov e 1
   Hancock de 7 ("Isso").
2. **Lista (Brook)**: fica. Entra quando há possibilidade de letal: vira uma carta do oponente, vai para o lixo
   pela própria habilidade para desvirar outro atacante, e o Líder desvira mais DON!! para o ataque seguinte.
3. **Quem começa**: "a melhor curva desse deck é na curva par". O guia leu como ir em segundo **(leitura)**.
4. **Mulligan**: Luffy de 1, Mr.1 e Mr.2 seguram a mão. A resposta não dizia quais mãos se trocam.
5. **Let's Go!!**: depende da partida; como [Main] quando dá o letal e a mesa favorece, senão como Counter.
6. **Prisoner como Counter**: vale usar; com 8 cópias e os buscadores, outro aparece até o turno do Buggy de 5.
7. **Matchups**: contra Buggy e Xebec, agredir para deixá-los desconfortáveis quando começarem a baixar os
   Personagens caros.

**Segunda revisão, em 16/12/2026**, sobre o rascunho com a pesquisa externa. Onde as duas divergem, vale a segunda:

1. **Quem começa** (`quem-comeca`): "Então vamos alterar pra começar." O deck passa a começar; troca o ponto 3 da
   primeira revisão. A resposta não fala do Enel à parte: começar vale para ele também.
2. **Mulligan** (`mulligan-buggy`): "Troca a mão caso só tenha cartas de custo alto e não dê pra fazer jogadas pelo
   menos no turno de 3 DONs pra frente." Completa o ponto 4 da primeira revisão. A pergunta era sobre trocar a mão
   sem o Buggy de 5 começando; a resposta dá a regra pelo custo e não fala do Buggy de 5: o guia fica com a regra do
   custo, e a troca atrás do Buggy de 5 segue **(em aberto)**.
3. **Hancock de 7** (`lista-hancock-de-7`): "Sim." Entra 1 Hancock de 7 e sai 1 Mr.3 de 2: a lista fica com 2 e 3.
4. **Tech** (`lista-tech`): "Eu colocaria a Gum-Gum Rain e tiraria a Demon Aura e ou Gravity Blade e deixaria essas
   cartas como tech." A lista tirou as duas e pôs 2 Gum-Gum Rain **(leitura)**: o "e ou" deixa aberto tirar só uma
   (e pôr 1 Gum-Gum Rain, como as listas de fora); o guia leu "essas cartas como tech" como as duas fora da lista. A
   Demon Aura e o Gravity Blade ficam na tabela de tech; a Diable Jambe Flambé Shot não foi comentada e segue como
   tech.
5. **Counter com a Vida alta** (`counter-vida-alta`): "Vamos seguir com os guias." Defender os ataques cedo e ficar em
   2 ou 3 de Vida com a mão ainda boa, como os dois guias de fora; troca a leitura de 07/12 ("defenda pouco com 4 e
   3 de Vida").
6. **Ataque dos de 2** (`ataque-de-2-cedo`): "Vamos seguir com a dica do top 8." O de 2 ataca quando é para ganhar
   tempo ou quando vai ser trocado pelo Buggy de 5 + Prisoner no turno seguinte; "baixe num turno, agrida no
   seguinte" continua como a regra de base.
7. **Buggy e Xebec** (`matchups-buggy-xebec`): "Sim." A pausa para a Hancock de 4 entra no plano: parar de atacar o
   Xebec perto de 9 cartas na mão e atacar o Buggy para forçá-lo a encher a mão. Completa o ponto 7 da primeira
   revisão.

Não houve observações além das respostas. As outras notas de confronto, que nenhuma das duas revisões comentou, seguem
como leitura do rascunho e como pesquisa externa.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, e a amostra
deste Líder é muito pequena (11 jogos, quase todos de um jogador). Nenhum número da amostra é da lista de referência
de agora: os nossos jogadores usavam a lista com 1 Hancock de 7, 4 Mr.3 de 2, Demon Aura e Gravity Blade.
