# Saint Gunko Roxo/Preto (OP18): a lista e como jogar

**O Gunko é um deck de lixo (trash): os Holy Knights voltam do lixo para o campo, e cada volta alimenta o Líder
(compra 2, descarta 1).** Os primeiros turnos montam o lixo e a mão, o jogo começa no Shamrock de 8, que entra com
7 DON!! graças ao Abyss Pentagram, e termina com o campo largo: 3,5 ataques por turno com 10 DON!!. O Líder tem
5000 de poder e 4 de Vida.

> **Rascunho para revisão (14/12/2026).** Pesquisa externa em cima do guia revisado em 04/12/2026. A pergunta é a do
> piloto do Spandam: o que os guias, vídeos, fóruns e estatísticas de fora acrescentam ao que os nossos torneios
> mostraram? Foram lidas 19 fontes: quatro jogadores com resultado em torneio presencial (entre eles o campeão do
> Regional de Peoria, de 06/12, numa entrevista em vídeo), vídeos de guia com partidas de simulador, a página
> oficial, cinco artigos japoneses (três só na parte aberta), três tópicos de fórum e dois sites de estatística; a
> tabela está em "Fontes externas", no fim. Como ler as marcas: **(revisão)** é decisão sua de 04/12 e continua
> valendo como regra; **(externo: SIGLA)** é ponto que veio de fora, com a sigla da fonte; **(pelo texto da carta)**
> é dedução conferida no texto da carta, sem jogo por trás; **(ponto a conferir)** é onde uma fonte de fora discorda
> da revisão ou propõe regra nova, e a regra da revisão fica até você decidir; **(leitura)** continua sendo
> interpretação do rascunho de 04/12 que a revisão não comentou. Os números sem marca são os dos nossos torneios
> (pacote `2026-12-04`: 25 jogos, 14 vitórias, de 7 jogadores, em 24 partidas gravadas, com 2739 decisões; os
> matchups do TCG Matchmaking, fila `LWS1BillionBounty`); todo número de fora leva a fonte e a amostra. Nenhuma fonte
> de fora foi jogada por nós. Boa parte da estatística de fora é de antes do banimento de 27/11/2026, e isso vai dito
> onde pesa. A síntese por capítulo e por confronto e as notas de cada fonte estão em
> `docs/pesquisa-externa/op18-gunko/`. A lista (`op18-gunko.json`) e o perfil do bot (`op18-gunko.profile.json`)
> **não mudam** com este rascunho; só mudam depois da sua revisão. As sete perguntas cobrem as divergências que mais
> mexem no texto; os outros trechos marcados **(ponto a conferir)** podem ser respondidos no campo de observações.

## Versão curta

- Vá em segundo na grande maioria dos confrontos; comece contra o Buggy, o Law e os Luffy.
- O Gunko de 1 ou o Abyss Pentagram seguram a mão; o Shamrock só segura com 2 ou mais buscadores.
- Monte o lixo e a mão nos primeiros turnos e baixe o Shamrock com 7 DON!!, com o Abyss Pentagram em campo. O
  Cerberus volta para a mão para dar [Rush], [Banish] ou [Unblockable] a ele.
- No descarte, os Killingham de preferência; nunca o Shamrock nem o Gunko de 10, a não ser com muitas cópias deles
  na mão.
- Use Counter desde a primeira Vida, sempre que o ataque pede uma carta só.
- Ataque a Vida: com o oponente em 1 ou 0 de Vida ninguém atacou Personagem, e o campo largo chega a 3,5 ataques
  por turno com 10 DON!!.

## Lista de referência (média das listas, com as trocas da revisão)

Parte da média das 7 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 18:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #3 5-1). A revisão mudou três contagens: **6 Sleeptids** (a média
tinha 4), **2 Saint Gunko de 10** (tinha 3) e **nenhum St. Topman Warcury** (tinha 2). A vaga que sobrou ficou com
**1 Gamma Knife**, a carta de fora com mais peso na média e a que a revisão cita contra o Buggy.

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Saint Gunko | OP18-084 | 1 | não tem | 4 | 4 |
| 4 | Cerberus | OP18-085 | 1 | +2000 | 4 | 4 |
| 1 | Yamato | OP17-074 | 3 | +1000 | 1,33 | não usa |
| 4 | Saint Killingham | OP18-064 | 5 | +1000 | 4 | 4 |
| 4 | Saint Killingham | OP18-083 | 5 | +1000 | 4 | 4 |
| 4 | Saint Sommers | OP18-088 | 6 | +2000 | 3,61 | 4 |
| 4 | Saint Shamrock | OP18-119 | 8 | não tem | 3,67 | 4 |
| 6 | Sleeptids | OP18-093 | 9 | +2000 | 4 | 4 |
| 2 | Saint Gunko | OP18-065 | 10 | não tem | 2,39 | 3 |
| 4 | Mamaragan | OP15-078 | 0 (Evento) | [Counter] +1000 | 2,61 | 4 |
| 4 | I'm Late, I'm Very Late!! | OP18-095 | 1 (Evento) | não tem | 3,67 | 4 |
| 4 | I'll Make the Call | OP18-096 | 1 (Evento) | [Counter] +4000 | 4 | 4 |
| 1 | Gamma Knife | OP05-077 | 2 (Evento) | não tem | 0,61 | — |
| 4 | Abyss Pentagram | OP18-097 | 1 (Estágio) | não tem | 3,67 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Killingham OP18-064 (4), Killingham OP18-083 (4), Gunko
  de 1 (4), Cerberus (4), Sleeptids (4), I'll Make the Call (4), I'm Late (3,67), Abyss Pentagram (3,67),
  Shamrock (3,67), Sommers (3,61). As listas de fora repetem o mesmo núcleo de cerca de 40 cartas; nas 118 listas
  do onepiece.gg, Abyss Pentagram, I'll Make the Call, Sommers, Cerberus, os dois Killingham e o Gunko de 1 estão em
  todas, com 4 cópias (externo: KAILA, ONEGG, SHONEN-L). "O deck todo gira em volta dos Shamrock" (externo: VAMP),
  e nenhuma lista pública vence sem ele (externo: SHONEN-L).
- **Ficaram de fora da média** (média pesada de cópias): Gamma Knife OP05-077 (0,61; voltou com 1 cópia pela
  troca da revisão), Sugar EB05-034 (0,44),
  Lightning Dragon OP15-077 (0,33), Monkey.D.Luffy OP05-119 (0,28), Ripley EB05-047 (0,22), St. Marcus Mars
  OP13-091 (0,22), The Five Elders Are at Your Service!!! OP13-096 (0,22), Slow-Slow Beam Sword OP07-076
  (0,17).
- **Sleeptids**: a carta diz que o deck pode ter qualquer número de cópias, e as 7 listas da amostra usam de 5 a
  7. A lista média do pacote cortava em 4; **a revisão pôs 6**, tirou os 2 St. Topman Warcury ("pode cortar") e
  baixou o Gunko de 10 (Blocker) para 2. O Yamato (1) ficou. As listas de fora vão de 5 a 6: 6 é a contagem mais
  comum no onepiece.gg, e o campeão do Regional de Peoria joga 5 mas diz que "queria jogar 6, mas não cabe"
  (externo: ONEGG, TH-MZ, BANDAI, RUSH, VAMP).
- **Gunko de 10**: as listas de fora vão de 1 a 4. Um jogador de 500 jogos põe 1 ou 2, porque ele é "péssimo contra
  Buggy" (externo: KAILA); o campeão de Peoria e um campeão regional europeu jogam 1 (externo: VAMP, TH-MZ).
- **Gamma Knife** (Evento de 2: DON!! −1, −5000 em um Personagem do oponente): entrou com 1 cópia na vaga que
  sobrou das trocas. A escolha é da rotina, não da revisão **(leitura)**; ela vem da resposta sobre o Buggy. Os
  jogadores com torneio jogam 3 ou 4, com 1 ou 2 Sugar: "Gamma Knife e Sugar são os verdadeiros flex", para tirar o
  corpo que ataca ou o Blocker e trocar o campo contra Buggy, Franky e Xebec (externo: VAMP, TH-MZ, MOSES-B). A Gamma
  é a mais forte das duas e pode ser usada cedo; a Sugar tem Counter +2000. A regra de um jogador: Gamma Knife
  enquanto a lista tiver até 25 cartas sem Counter, e Sugar acima disso (externo: KAILA, MOSES-B) (ponto a
  conferir).
- **Yamato e I'm Late**: o campeão de Peoria joga 4 Yamato e nenhum I'm Late. O Yamato põe 1 DON!! a mais e, com o
  Estágio, adianta o Shamrock em um turno; Gunko de 1, Mamaragan e a compra do Líder bastam para achar as peças
  (externo: VAMP, ANNIN). A receita oficial joga 4 Yamato e 3 I'm Late (externo: BANDAI). Um jogador de 500 jogos põe
  o Yamato "se e só se houver espaço" e vê o Mamaragan como a opção de consistência (externo: KAILA). As outras
  listas lidas não têm Yamato e têm 3 ou 4 I'm Late (ponto a conferir).
- **St. Marcus Mars**: 1 cópia nas listas de Peoria, da 6-0 de uma copa online e na oficial. Ele sai do lixo pelo
  Gunko de 10 (é Celestial Dragon de 5000) e dá K.O. em custo base 5 ou menos, como a Charlotte Linlin de 5
  (OP17-049) do Xebec e a Sanji & Pudding (EB02-035) do Franky (externo: VAMP, KAILA, BANDAI; pelo texto da
  carta). Para um campeão regional europeu, com um só Gunko de 10 ele não vale (externo: TH-MZ) (ponto a conferir).
- **Flex nas listas da amostra**: Saint Gunko de 10 (1 a 3 cópias), Saint Sommers (2 a 4), Mamaragan (2 a 4),
  Sugar EB05-034 (0 a 2), Gamma Knife (0 a 3).
- Uma lista usa 1 Monkey.D.Luffy de 10 (OP05-119); ficou fora da média. Fora daqui ele é visto como finalizador
  surpresa, que ainda liga a ativação do Líder com 12000 (externo: KAILA, KAIZ).
- **Five Elders no lugar do I'm Late**: manda o resto para o lixo e acha Celestial Dragons, mas não acha o Cerberus
  nem é achado pelo Gunko de 1; "4 ou 0" (externo: KAIZ, KAILA; pelo texto da carta). O I'm Late é "um pouco mais
  consistente" (externo: KAIZ).
- **Mamaragan**: "nunca é ruim"; o uso principal é Counter com compra no começo (externo: KAILA, VAMP). Trocá-lo
  por Lightning Dragon "perde a linha de Counter" (externo: SHONEN-L).
- **Listas de fora**: a do campeão do Regional de Peoria (06/12/2026, presencial) tem 4 Gunko de 1, 4 Cerberus,
  4 Yamato, 1 Yamato EB05-046, 1 Sugar, 3 Killingham OP18-064, 4 Killingham OP18-083, 1 St. Marcus Mars, 3 Sommers,
  4 Shamrock, 5 Sleeptids, 1 Donquixote Doflamingo OP14-069, 1 Gunko de 10, 3 Mamaragan, 4 I'll Make the Call,
  3 Gamma Knife e 4 Abyss Pentagram, sem I'm Late (externo: VAMP, ANNIN). A 6-0 da ChinoizeCup #141 (25/11/2026,
  online, 78 jogadores) troca Yamato e Gamma Knife por 2 Sugar, 2 Ripley e 1 Mars (externo: SHONEN-L). A de um
  campeão regional europeu tem 4 Gamma Knife, 2 Sugar, 6 Sleeptids, 1 Gunko de 10 e 2 Sommers (externo: TH-MZ).

**Tech por confronto** (cartas de fora da lista, ou além das cópias dela, que as fontes indicam):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Gamma Knife (mais cópias) | OP05-077 | DON!! −1: −5000 num Personagem do turno; o [Trigger] dá 1 DON!! ativo | Buggy (Alvida, Mihawk), Franky, Xebec, Luffy ST10-002 | VAMP, TH-MZ, MOSES-B, KAILA |
| Sugar | EB05-034 | Com 7 DON!! ou mais, DON!! −2: −4000 num Personagem; Counter +2000 | Buggy, Franky, Xebec, Enel; ajuda a ficar em 6 DON!! contra o Luffy ST10-002 | TH-MZ, MOSES-B, KAIZ, KAILA |
| St. Marcus Mars | OP13-091 | Sai do lixo pelo Gunko de 10; K.O. em custo base 5 ou menos; com 7 no lixo, Blocker que não sai por efeito | Xebec (Linlin de 5), Franky (Sanji & Pudding), Law, decks verdes | VAMP, KAILA, BANDAI, RUSH |
| Donquixote Doflamingo | OP14-069 | DON!! −3: até 3 Personagens de custo 7 ou menos não viram no próximo turno; 10000 liga o Líder | Xebec, Franky, espelho; nada contra Buggy e Luffy ST10-002 | VAMP, KAILA |
| Charlotte Linlin | ST34-004 | DON!! −4: 1 Vida e o poder de base de um Personagem do oponente vai a 0 | Luffy ST10-002 | MOSES-RP; KAILA acha que não vale a vaga |
| Yamato | EB05-046 | Blocker de 8000 se o oponente tem corpo de 8000 de base; com 10 no lixo, o Líder vai a 7000 de base | Robin EB05-010 e decks fora do meta | VAMP (evento de um dia) |
| Roronoa Zoro | OP17-095 | Troca a remoção de um Personagem seu por 3 cartas do lixo; Counter +2000 | Spandam, Xebec (Gloriosa) | KAIZ, MODATAKO; contra ele: a Alvida o desliga (RED-2, RED-3) |
| Ripley | EB05-047 | Descartando 1, joga do lixo um Personagem de custo 2 ou menos, o que dispara a compra do Líder (pelo texto da carta) | Geral, consistência | SHONEN-L, MOSES-B (trocou por Gamma Knife e Sugar) |
| The Five Elders Are at Your Service!!! | OP13-096 | Olha 3, pega um Celestial Dragon e manda o resto ao lixo | Geral, no lugar do I'm Late | KAIZ, BANDAI, RUSH |
| Lightning Dragon | OP15-077 | DON!! −1: compra 1 e um Personagem virado de 6000 ou menos não desvira | Espelho (Killingham) | KAIZ, RUSH |

## Começo de jogo: montar o lixo e a mão

**Vá em segundo na grande maioria dos confrontos** (revisão). **Comece contra o Buggy, o Law e os Luffy**
(revisão: "Luffy e Buggy escolher ir primeiro"; a resposta não diz quais Luffy, e os dois piores confrontos são o
ST10-002 e o OP13-001). Na amostra, começando 7-6 e em segundo 7-5; quem ganhou a escolha preferiu ir em segundo
em 6 de 9 vezes. As fontes de fora confirmam: "basicamente, vá em segundo", "para ter mais consistência", e o deck
"vai melhor em segundo" num simulador (15.000 jogos antes do banimento, sem número) (externo: RUSH, TH-MZ, KAIZ).
Em segundo também contra Xebec, Spandam, Franky e o espelho (externo: KAILA, MODATAKO, RED-2, TH-MZ). Começar contra
o Buggy (externo: TH-MZ, MOSES-B, KAILA, VAMP) e contra o Luffy ST10-002 (externo: MOSES-RP). Um campeão regional
europeu também começa contra os decks azuis, inclusive a Ms. All Sunday, e joga "um pouco aggro" (externo: TH-MZ)
(ponto a conferir).

> **O que segura a mão.** O Gunko de 1 ou o Abyss Pentagram seguram a mão (revisão). O Shamrock só segura a mão
> com muito buscador: 2 ou mais (revisão). As fontes procuram o Gunko de 1 primeiro (externo: RUSH, KAIZ, KAILA,
> MOSES-B) e trocam "com força" atrás das cartas do começo, não do Shamrock (externo: KAILA, VAMP). Um jogador
> japonês com títulos de Flagship fica com o Shamrock sozinho, num texto de antes do OP-18 (externo: MODATAKO)
> (ponto a conferir).

Trocaram a mão em 11 dos 25 jogos; quem manteve venceu 10 de 14, quem trocou venceu 4 de 11. **Trocaram mão pesada
sem jogada de custo baixo** (as médias por faixa de custo estão em "Os números da amostra").

- **O que fica, para um jogador de 500 jogos**: Gunko de 1 com Estágio ou I'm Late; Gunko de 1 com 4 cartas ruins,
  salvo mão injogável; mais fraca, Estágio com I'm Late; Estágio com Killingham OP18-083 e Sleeptids. Pela conta
  dele (em segundo, 44 cartas desconhecidas, 10 Holy Knights de custo 6 ou menos no deck), o Gunko de 1 manda ao
  menos um deles para o lixo em 65,8% das vezes, acha Gunko de 1 ou Estágio entre as 4 cartas em 51,3%, e uma das
  duas coisas em 87,1% (externo: KAILA).
- **Carta de tech segura a mão só junto com outra coisa** (externo: VAMP, MOSES-B). O campeão de Peoria trocou mão
  com Shamrock e 2 Gamma Knife porque não tinha o que trazer do lixo (externo: VAMP).

Os turnos iniciais montam o lixo e a mão, com três cartas:

- **Abyss Pentagram** (Estágio de 1) compra 1, manda 2 do topo para o lixo e barateia os Holy Knights em 1. Foi a
  carta mais jogada no turno de 3 DON!!: 8 vezes em 13 turnos. **Baixe o Estágio antes do Gunko de 1**: o que ele
  compra e manda ao lixo decide o que o Gunko de 1 vai pegar (externo: KAILA, MOSES-B).
- **I'm Late** busca. Pegou Shamrock (17), I'll Make the Call (15), os dois Killingham (15 cada), Sleeptids (13) e
  Gunko de 1 (13).
- **Gunko de 1** olha 4, pega 1 e manda o resto para o lixo. Em segundo, com ele no turno 1, no turno 2 ele já vira
  4 DON!! e traz um Holy Knight do lixo (externo: RUSH, KAIZ).

Nos turnos de 4 e de 5 DON!! não baixaram nada em 13 de 23 turnos. As fontes usam esses turnos para começar a
reanimação:

- **Com 4 DON!!, o Gunko de 1 traz o Killingham OP18-083, que traz o Sleeptids** (externo: BANDAI, KAIZ, RUSH).
- **Sem o Sleeptids no lixo, resolva o Líder primeiro**: quando o Killingham OP18-083 sai do lixo, a compra 2 e
  descarte 1 do Líder e o efeito do Killingham disparam juntos; você escolhe a ordem. Resolva o Líder, descarte um
  Sleeptids e só então o Killingham o traz (externo: KAILA, MODATAKO, KAIZ).
- **Killingham preso na mão**: ative o Líder sem ter corpo de 8000 só para descartá-lo (não ganha DON!!) e traga-o
  pelo Gunko de 1 (externo: KAIZ, KAILA, MODATAKO). O descarte é o custo da ativação, e o DON!! é que depende do
  corpo de 8000 (pelo texto da carta). Na amostra, a ativação quase não aparece antes desse corpo (ponto a conferir).
- **Não traga Gunko de 1 nem Cerberus pelo Gunko de 1 ou pelo I'll Make the Call**: pagar 4 ou 3 DON!! por eles é
  caro; os alvos são os dois Killingham e o Sommers (externo: KAILA).
- **Yamato** põe 1 DON!! a mais: começando, Yamato no turno 2 deixa o Sommers dar K.O. já no turno 3, com 6 DON!! no
  campo (externo: ANNIN; pelo texto da carta).

## Meio de jogo: o Shamrock e a volta dos Holy Knights

**O jogo começa no Shamrock de 8** (9000), baixado com 7 DON!! graças ao Abyss Pentagram: saiu em 9 dos 12 turnos
de 7 DON!! e em 11 dos 14 de 8. No turno em que entra, a habilidade dele joga do lixo um Holy Knight de custo 6 ou
menos (40 ativações).

- **A ordem do turno do Shamrock**: baixe o Shamrock, ative o Líder (o Shamrock tem 9000 de base e dá o DON!!),
  baixe o Cerberus e dê [Rush], ataque, e só então use a habilidade do Shamrock para trazer o Holy Knight (externo:
  KAILA; a primeira metade também BANDAI e KAIZ). Com 5 Personagens no campo, trazer o Holy Knight antes faria o
  Cerberus mandar um Personagem bom para o lixo (externo: KAILA).
- **Cerberus** (custo 1) volta para a mão para dar [Rush], [Banish] ou [Unblockable] ao Shamrock: 78 ativações,
  todas no Shamrock. Com o Shamrock em campo, o DON!! do Líder sempre paga o Cerberus (externo: KAIZ; pelo texto da
  carta). Na maioria das vezes [Rush], às vezes [Banish] para pressionar, [Unblockable] para fechar (externo: KAIZ).
- **Cerberus um turno antes**: contra o Buggy e contra quem não tem remoção de corpo pequeno, com DON!! sobrando,
  baixe o Cerberus no turno anterior ao do Shamrock, para economizar 1 DON!! nele; se precisar de Counter, a
  habilidade o devolve à mão (externo: MOSES-B, MODATAKO) (ponto a conferir).
- **Gunko de 1** também ativa: virando 4 DON!!, joga do lixo um Holy Knight de custo 6 ou menos (34 ativações).
  A ativação não tem limite por turno (pelo texto da carta): com DON!! para isso, ela sai duas vezes no mesmo turno
  (externo: MODATAKO, KAIZ, VAMP).
- **O que voltou do lixo**: pelo Gunko de 1, o mais escolhido foi o Killingham OP18-083 (22) e depois o Sommers
  (13) e o Killingham OP18-064 (11); pelo Shamrock, os dois Killingham (20 e 17) e o Gunko de 1 (14).
- **Qual Killingham**: o OP18-083 é o mais forte no começo; no fim, poucos ataques fortes do oponente pedem o
  OP18-083 com Sleeptids, e campo largo pede o OP18-064 (externo: KAILA, MODATAKO, KAIZ). O Shamrock não traz o
  Cerberus do lixo, salvo para ter Counter na mão ou o último dano (externo: KAILA).
- **Sem Killingham no lixo no turno do Shamrock**: descarte um pela ativação do Líder ou, com 4 Personagens, use o
  Cerberus para empurrar para o lixo o Personagem que você quer trazer (externo: KAILA).

O Líder tem duas habilidades:

- **A automática**: "[Once Per Turn] Quando um Personagem é jogado do seu lixo, compre 2 e descarte 1." É o motor
  de cartas do deck. Ela não diz "no seu turno": vale também quando um [On K.O.] traz um Personagem de volta no turno
  do oponente (externo: ANNIN; pelo texto da carta).
- **A de ativar**: "[Activate: Main] [Once Per Turn] Descarte 1 carta: se você tem um Personagem de 8000 de base
  ou mais, adicione 1 DON!! ativo." Quase não aparece antes de haver um corpo de 8000 (6 ativações em 50 turnos
  do T3 ao T6). Do T7 ao T11, 39 de 61 turnos (64%). Na lista, só o Shamrock e o Gunko de 10 têm 8000 de base;
  Sleeptids e Yamato não contam (externo: ANNIN; pelo texto da carta).

> **O descarte certo.** Os Killingham de preferência; **nunca o Shamrock nem o Gunko de 10 (Blocker)**, a não ser
> que haja muitas cópias deles na mão (revisão). Nenhuma carta da lista joga do lixo o Shamrock ou o Gunko de 10:
> o Shamrock só volta pelo próprio [On K.O.] (pelo texto da carta; externo: ANNIN).

Quase não sobra DON!!: abaixo de 1 por turno em todas as faixas. DON!! anexado: 76 no Líder, 31 no Killingham
OP18-083, 29 no Shamrock, 21 no Killingham OP18-064 e 16 no Sommers.

- **Mão com 8 cartas ou menos** contra o Xebec e o Buggy: a Boa Hancock (EB05-028) faz descartar 4 de quem tem 9 ou
  mais (externo: SHONEN-X, MOSES-B; pelo texto da carta).

## Fim de jogo: campo largo, Cerberus de novo e Gunko de 10

No fim, o campo é largo: 3,5 ataques por turno com 10 DON!!. Nos 56 turnos de 10 DON!! da amostra:

- **Cerberus**, como volta para a mão, é jogado de novo: 28 vezes só nestes turnos.
- **Shamrock** continuou entrando: 18 vezes.
- **Gunko de 10** (11000, [Blocker]) traz do lixo um Celestial Dragon de 6000 ou menos: entrou 13 vezes. Com o
  Estágio ele custa 9: Gamma Knife ou Sugar, a ativação do Líder para recuperar 1 DON!! e o Gunko de 10 cabem no mesmo
  turno de 10 DON!! (externo: VAMP, KAIZ, KAILA). Ele não volta do lixo, porque não tem [On K.O.] (pelo texto da
  carta; externo: KAILA).

As fontes acrescentam:

- **O letal com o Cerberus três vezes**: com 10 DON!! e o Estágio, o Shamrock sai por 7 e traz o Cerberus do lixo;
  com os DON!! que sobram, o Cerberus é jogado de novo e o Shamrock fica com [Rush], [Banish] e [Unblockable]
  (externo: RUSH, RED-2; pelo texto da carta).
- **Ative o Líder mesmo sem precisar do DON!! agora**: Gunko de 10, Killingham OP18-064 e Mamaragan tiram DON!!, e
  sem a ativação você fica preso em 9 ou menos (externo: KAILA, BANDAI).
- **Dois Killingham OP18-064 no mesmo turno**, pelo Gunko de 1 duas vezes, travam até quatro corpos; contra decks de
  corpos baixos valem mais que Gunko de 10 com um Killingham (externo: KAIZ, MODATAKO, VAMP).
- **Guarde Eventos de [Counter] na mão** para a defesa do fim (externo: BANDAI).

## Plano de turnos para treinar

1. **3 DON!!: Abyss Pentagram.** Compre 1, mande 2 do topo para o lixo e deixe os Holy Knights custando 1 a menos.
   Sem ele, I'm Late ou Gunko de 1. Com os dois, o Estágio primeiro (externo: KAILA, MOSES-B).
2. **4 e 5 DON!!: lixo e mão.** Gunko de 1, I'm Late ou Yamato. São os turnos em que o deck muitas vezes não baixa
   nada. As fontes já reanimam aqui: o Gunko de 1 em campo traz o Killingham OP18-083, que traz o Sleeptids, e o
   Killingham preso na mão vai ao lixo pela ativação do Líder (externo: BANDAI, KAIZ, KAILA) (ponto a conferir).
3. **6 DON!!: I'm Late ou Gunko de 1.** Busque o que falta com o I'm Late. O Gunko de 1, virando 4 DON!!, joga do
   lixo um Holy Knight de custo 6 ou menos. Contra o Buggy, é o turno de baixar o Cerberus antes (externo: MOSES-B)
   (ponto a conferir).
4. **7 DON!!: Shamrock.** Com o Abyss Pentagram em campo ele entra neste turno e joga do lixo um Holy Knight de
   custo 6 ou menos. A ordem: Shamrock, Líder, Cerberus com [Rush], ataque, e a habilidade do Shamrock por último
   (externo: KAILA, BANDAI, KAIZ).
5. **8 DON!!: Shamrock e Cerberus.** O Cerberus volta para a mão e dá [Rush], [Banish] ou [Unblockable] ao
   Shamrock.
6. **9 DON!!: Gunko de 10 ou Shamrock.** Cerberus e Gunko de 1 também saíram neste turno, que chega a 2,8
   ataques. Contra o Buggy, o Gunko de 10 não sai (externo: MOSES-B, KAILA) (ponto a conferir).
7. **10 DON!!: Cerberus de novo, Shamrock ou Gunko de 10.** O campo largo chega a 3,5 ataques por turno. O letal: o
   Shamrock traz o Cerberus do lixo e o Cerberus sai mais vezes (externo: RUSH).

## Ataque: Vida ou Personagens

O padrão é a Vida: 280 ataques no Líder e 57 em Personagens (17% em Personagens).

- **Quando bater em Personagem**: acontece com o oponente em 4 de Vida (28 de 91 ataques) e some no fim: nenhum
  ataque em Personagem com o oponente em 1 ou 0.
- **Alvos**: Kalifa (5), Alvida de 9 (5), Captain John (5), Zoro & Sogeking (4), Newgate de 6 (4), Bonney de 5 (3)
  e Mihawk de 6 (3).
- **Atacantes**: Líder 118, Shamrock 85, Killingham OP18-083 56, Killingham OP18-064 34 e Sommers 29.
- **Killingham OP18-064** ao entrar impede de atacar um Personagem de 7000 de base ou menos e outro de 5000 ou
  menos; **Sommers** ao entrar dá K.O. em um Personagem de custo base 4 ou menos. A remoção vem ao baixar, não
  do ataque **(leitura)**. As fontes somam a redução seguida de ataque: Gamma Knife na Alvida ou no Mihawk e o Líder,
  o Gunko ou o Shamrock acabam com ele (externo: VAMP, MOSES-B, KAIZ).
- **A Sugar não aumenta o alcance do Killingham OP18-064**: ele olha o poder de base, e o −4000 da Sugar não muda o
  poder de base (externo: RED-3; pelo texto da carta).
- **[Banish] depois do Shamrock** contra decks de [Trigger] (externo: RED-1, TH-MZ). O Sommers também derruba os
  Blockers de sacrifício, como a Gloriosa (OP17-046) (externo: RED-2).
- **Forçar o oponente a limpar o seu campo**: um comentarista diz que o Gunko vence assim, enquanto ataca a Vida
  (externo: RED-2); do lado do oponente, o conselho é o oposto, ignorar o campo do Gunko e correr (externo: FLOSS,
  RED-1).

## Defesa: Counter, bloqueio e Trigger

**Defenda desde a primeira Vida.** Com 4 de Vida, os jogadores usaram Counter em 51 de 82 ataques e bloquearam 9.
É o oposto do Law, que não usa Counter com a Vida cheia.

> **Counter "ferozmente".** A revisão confirma que é do deck, não hábito dos jogadores:
> **o deck deve usar Counter "ferozmente" sempre que o ataque pede uma carta só**. As fontes de fora dizem o mesmo:
> "todo ataque que pede uma carta de Counter deve ser defendido com uma carta", porque o Líder compra 2 por turno e
> você quer essas cartas no lixo; "não tome Vida como Gunko"; fique em 4 de Vida o máximo possível (externo: KAILA,
> RED-2, MODATAKO, RUSH).

- **Quanto pagar**: defenderam a grande maioria dos ataques que pediam 1000 ou 2000 (56 de 69 e 44 de 55), perto
  da metade dos que pediam 3000 ou 4000 (26 de 56 e 17 de 33) e menos dos que pediam 5000 ou 6000 (7 de 21 e 8
  de 25). Para o ataque que pede 2 cartas ou mais, deixe passar ou bloqueie com o Sleeptids, salvo quando quer
  atacar com ele (externo: KAILA); e bloqueie com o Sleeptids cedo, não tarde (externo: RED-2).
- **Com qual carta**: Sleeptids (43, 31 delas com 4 ou 3 de Vida), Cerberus (36), Sommers (27), I'll Make the Call
  (23) e Mamaragan (22, 12 com 4 de Vida) foram os Counters mais usados. Um Holy Knight preso na mão vira Counter
  quando o ataque pede só aquilo (externo: KAILA).
- **I'll Make the Call** dá +4000 com 10 ou mais cartas no lixo: 22 dos 23 usos foram com 3 de Vida ou menos.
- **Blockers usados**: Sleeptids (30), Gunko de 10 (14), St. Topman Warcury (5) e Yamato (4). Contra decks
  agressivos, o Gunko de 10 bloqueia de graça todo turno (externo: RED-2, MOSES-RP, KAIZ).
- **Proteger Personagem**: 17 de 84 ataques a Personagens levaram Counter. O Sleeptids foi atacado 30 vezes e
  nunca protegido; protegeram Gunko de 10 (4 de 15), Gunko de 1 (4 de 9) e Shamrock (3 de 6).
- **Exceções por confronto**: contra o Buggy, não tenha medo de gastar o DON!! que sobra em ataque, porque o +4000 do
  I'll Make the Call só importa no fim (externo: MOSES-B); contra o Luffy ST10-002, guarde o Mamaragan para o DON!!
  −2 do fim (externo: MOSES-RP).
- **Trigger**: a lista média só tem [Trigger] no I'm Late (4). Na amostra, a pergunta da carta da Vida apareceu 65
  vezes e a resposta foi "sim" em 2. O arquivo não registra qual carta saiu da Vida. A Gamma Knife também tem
  [Trigger] (1 DON!! ativo): numa partida, ele deixou dois Shamrock jogáveis (externo: VAMP; pelo texto da carta).

## Detalhes que decidem

- **Os dois descartes do Líder**: o automático (compra 2, descarta 1, a cada Personagem que volta do lixo) e o da
  ativação (descarta 1). O arquivo mistura os dois descartes. Tratar as duas habilidades separadamente é o conselho
  de um guia da lista vencedora de uma copa online (externo: BOUNTY-JA).
- **O que descartaram ao ativar** (51 escolhas): Killingham OP18-064 (8), Killingham OP18-083 (7), Gunko de 1
  (5), Abyss Pentagram, Shamrock e Gunko de 10 (4 cada). Fora daqui, o Estágio preso na mão e a Gamma Knife contra o
  Buggy também foram descartados para ganhar DON!! (externo: KAIZ, MOSES-B, só visto em partida).
- **Quem volta depois do K.O.**: Shamrock, Sommers e Killingham OP18-083, ao sofrer K.O., voltam do lixo
  descartando 1 ou 2 cartas (o Killingham OP18-064 volta pagando DON!! −1). A amostra não mede quantas vezes
  voltaram. Na hora de escolher qual Personagem sacrificar, o DON!! −1 é "o preço mais barato" (externo: KAIZ).
- **Fundo do deck e volta à mão não são K.O.**: não ativam a volta, não põem a carta no lixo e não dão a compra do
  Líder. É o que fazem o Buggy de 10 (OP09-051), o Gravity Blade Raging Tiger (OP06-058) e a Gloriosa contra o
  Killingham (externo: KAIHEI-B, SHONEN-X, RUSH, ANNIN; pelo texto da carta).
- **A ordem, em todos estes descartes** (revisão): a do destaque "O descarte certo", no meio de jogo.
- **Erros comuns que as fontes citam**: descartar a carta errada na hora errada; estender demais e ter Blockers e
  reanimadores desligados pela Alvida (EB05-021) (externo: RED-2).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Rocks.D.Xebec OP17-039 | 60% (1166) | favorável |
| Sabo OP13-004 | 59% (208) | favorável |
| Franky OP18-021 | 57% (363) | favorável |
| Spandam OP18-079 | 56% (332) | levemente favorável |
| Nico Robin EB05-010 | 55% (312) | levemente favorável |
| Ms. All Sunday OP18-041 | 51% (157) | equilibrado |
| Espelho | 50% (1030) | espelho |
| Law OP14-001 | 49% (331) | equilibrado |
| Enel OP15-058 | 43% (470) | desfavorável |
| Luffy OP18-022 | 42% (166) | desfavorável |
| Luffy & Ace ST30-001 | 41% (204) | desfavorável |
| Buggy OP09-042 | 40% (743) | desfavorável |
| Luffy ST10-002 | 35% (647) | desfavorável |
| Luffy OP13-001 | 35% (594) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 4-2 contra Spandam, 2-2 contra Franky, 3-0 contra Rocks.D.Xebec,
0-2 contra Law, 1-1 contra Buggy, 1-1 contra o espelho, 1-0 contra Nico Robin, 0-1 contra Edward.Newgate,
1-0 contra Karoo, 0-1 contra Lim, 0-1 contra Sugar, 1-0 contra Jewelry Bonney.

Números de fora: nas seis ChinoizeCups #136 a #141 (16 a 25/11/2026, online, melhor de 1, quase tudo antes do
banimento de 27/11), o Gunko fez 157-138 contra outros Líderes, e o lado de cada confronto bate com o nosso em 11 dos
12 Líderes; a exceção é o Law, 5-3 em 8 jogos (externo: SHONEN-L). No onepiece.gg (30 dias até 14/12, misturando antes
e depois do banimento), 52% de 486 partidas, 10,9% das listas colocadas, venceu o Regional de Peoria e foi top 4 no
Tokyo CS S2 (externo: ONEGG). Um texto escrito com IA dá, de uma "ladder" que não diz qual é, Buggy 36% de 1.303,
Franky 44% de 1.146 e Spandam 58% de 1.197 (externo: ANNIN).

Como jogar:

- **Luffy ST10-002 e Luffy OP13-001 (35% cada, 647 e 594 jogos)**: os dois piores confrontos. Não há jogo
  contra eles na amostra. **Começar e atacar muito o Líder** (revisão). Lá fora, 5-12 contra o ST10-002 e 6-8 contra
  o OP13-001 (externo: SHONEN-L). Contra o **ST10-002**, as fontes também começam, mas o plano é outro: a Nico Robin
  (EB05-033) dele compra 3 e põe 4 DON!! se ele tem 6 DON!! ou mais a menos que você, e com isso o Luffy de 10
  (OP05-119) faz o turno extra sem perder o seguinte (pelo texto da carta). Fique em 6 DON!! (DON!! −4 a partir de 10
  com Gunko de 10, Mamaragan, Gamma Knife, Killingham OP18-064 ou Sugar), conte os Zoro e Roger dele, monte o máximo
  de Blockers (Killingham OP18-083 com Sleeptids, os dois Gunko de 10, pelo menos 3 no campo) e ataque todo turno
  com o Shamrock para tirar cartas da mão dele; com 5 DON!!, começando, baixe Sleeptids e Cerberus sem atacar, porque
  o Líder é de 5000 (externo: MOSES-RP, KAILA, TH-MZ) (ponto a conferir). Contra o **OP13-001**, três fontes dizem
  que o banimento de 27/11 o enfraqueceu, e que os números de antes contam pouco (externo: SHONEN-L, KAIZ, MODATAKO);
  o nosso número não diz o período. Nenhuma fonte dá plano contra ele.
- **Buggy (40%, 743 jogos)**: desfavorável; 1-1 na amostra. **Começar e atacar muito o Líder; se o Buggy virar um
  Personagem de 7000, reduzir com o Gamma Knife e tentar limpar** (revisão). Lá fora, 24-27 em copas online, 48,6% de
  35 jogos em papel e 41% de 210 no simulador, antes do banimento (externo: SHONEN-L, KAIHEI-B). As fontes confirmam a
  revisão: começar, ser o agressor, "quanto mais o jogo dura, pior para nós", todo Shamrock com [Rush] e indo no Líder,
  e o Shamrock tem de sair com 7 (externo: MOSES-B, KAILA, TH-MZ, VAMP). O Killingham OP18-064 trava a Alvida
  (EB05-021), duas vezes pelo Gunko de 1 (externo: VAMP, MOSES-B, RED-2). O Buggy de 10 (OP09-051) só fica no campo
  com 5 Personagens de custo 5 ou mais: conte os dele e derrube os pequenos com Sommers (externo: KAIHEI-B; pelo
  texto da carta). Regras novas: **nunca baixe o Gunko de 10**, que vira negação ou fundo de deck de graça (externo:
  MOSES-B, KAILA); **não gaste a Gamma Knife cedo**: ela vem no turno do Shamrock, no Mihawk (OP09-048) que bloqueia
  ou na Alvida que ataca (externo: MOSES-B, VAMP, TH-MZ); baixe o Cerberus um turno antes (externo: MOSES-B) (ponto
  a conferir).
- **Law (49%)**: começar (revisão, na resposta sobre quem começa). O Killingham OP18-064 trava a Bonney (EB05-001)
  e o Urouge (OP14-002) e, trocado por outro pelo Gunko de 1, trava a Bonney todo turno; o Mars entra depois da
  Bonney dele (externo: KAIZ, VAMP). As fontes não dizem quem começa: "depende" (externo: KAIZ).

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Xebec (60%, 1166 jogos)**: o confronto mais jogado e favorável; 3-0 na amostra. Lá fora, 30-24 em 54 jogos de
  copas online, e "a escolha" de um site de estatística para evento com muito Xebec (externo: SHONEN-X). Em segundo
  (externo: KAILA, MODATAKO, RED-2). O Shamrock, de custo 8 e 9000, fica fora do alcance da remoção dele (Gloriosa,
  Evento Rocks Pirates OP17-056, Stussy OP17-054, Jinbe OP14-049); não conte com a volta do Killingham, que a
  Gloriosa manda ao fundo do deck (externo: SHONEN-X; pelo texto da carta). Encha o campo e dê o máximo de ataques no
  Líder, com ataques de 6000 seguidos (externo: TH-MZ, MODATAKO, KAILA). O Killingham OP18-064 trava a Linlin de 5
  e o Don Marlon (OP17-052); Gamma Knife e Mamaragan no Newgate de 6 (OP17-040) e no Shiki (OP17-048), que leva o
  Gunko de 10 a 8000 (externo: KAILA, MODATAKO, RED-2). Não deixe a Vida cair a 1 (externo: MODATAKO).
- **Law (49%)**: equilibrado no global, mas 0-2 na amostra. Lá fora, 5-3 em 8 jogos (externo: SHONEN-L).
- **Spandam (56%)**: levemente favorável; 4-2 na amostra. Lá fora, 71% de 17 partidas e 5-3 (externo: ONEGG,
  SHONEN-L). Em segundo (externo: RED-2). [Banish] no Shamrock pelo Cerberus e **guarde um Shamrock na mão para
  depois da Buster Call**, que custa 4 cartas a ele (externo: TH-MZ, RED-2). Ataque com o Líder primeiro, para ele
  revelar os [Trigger]; contra a cura dupla, dois Shamrock com [Banish] (externo: KAIZ).
- **Espelho**: 1030 jogos no global, o segundo confronto mais comum. Em segundo, só no Líder, Killingham OP18-064 no
  lugar do OP18-083 com Sleeptids (o Shamrock dele ganha [Unblockable]) e Counter para 1 ou 2 ataques de 9000
  (externo: KAILA). A condição de vitória é "o relógio": saber quando ir agressivo e quando deixar o outro ir
  all-in (externo: TH-MZ).
- **Franky (57%)**: favorável no global; 2-2 na amostra. As fontes se dividem: 5-3 em copas online, equilibrado
  para um campeão regional europeu, desfavorável numa página de loja (externo: SHONEN-L, TH-MZ, RUSH). Em segundo,
  "o único confronto em que o dado importa mais"; Gamma Knife e Sugar nos corpos de 7000 (Sanji & Pudding);
  os Sleeptids, de custo 9, ficam fora do alcance da Zoro & Sogeking (OP18-027) (externo: TH-MZ, KAILA; pelo texto
  da carta).
- **Nico Robin EB05-010 (55%)**: 18-8 em copas online (externo: SHONEN-L). Contra decks de corpos baixos, dois
  Killingham OP18-064 no fim (externo: KAIZ); o Sommers mata as Gloriosas que ela guarda (externo: RED-2).
- **Ms. All Sunday (51%)**: 6-5 em copas online (externo: SHONEN-L). Cada K.O. de um Baroque Works dela compra 1 e
  faz você descartar 1: evite K.O. inúteis e mantenha o Shamrock (externo: RUSH; pelo texto da carta).
- **Enel OP15-058 (43%)**: desfavorável aqui e lá fora, 5-6 (externo: SHONEN-L, RUSH, KAIZ, TH-MZ). Começando,
  proteja a Vida com muito Counter; em segundo, Gamma Knife e Sugar para trocar e defesa nos turnos 1 a 3 (externo:
  TH-MZ).
- **Luffy OP18-022 (42%)**: 33% de 15 e 3-7 lá fora (externo: ONEGG, SHONEN-L). Remova primeiro os Personagens
  pequenos que ajudam o ataque do Líder (externo: RUSH).
- **Luffy & Ace ST30-001 (41%)**: campo largo com aumento de poder pede o Killingham OP18-064 (externo: KAILA).

Outros Líderes: o Karoo (OP18-001), 1-0 na amostra, é favorável para duas fontes: o Killingham trava os atacantes de
[Rush] e a Nefeltari Vivi de 2 (OP18-011) deve sair primeiro (externo: KAIZ, RUSH). Contra a Linlin amarela e os
decks que dependem de [Trigger], ataque com [Banish] depois do Shamrock; um jogador de Linlin fala em "quase 90% de
derrota" (externo: RED-1). Contra o Kaido roxo, sem resposta a Blocker, o Killingham OP18-083 com Sleeptids pesa
muito (externo: KAILA).

## Os números da amostra

As tabelas dos 25 jogos da amostra, para conferir o que o guia diz.

### Mulligan

As mãos mantidas tinham, em média, 1,1 carta de custo 2 ou menos e 1,8 de custo 5 ou mais; as trocadas, 0,5 e
2,4.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 2 | 2 | nada | 1,5 | 2 de 2 |
| 3 | 13 | Abyss Pentagram (8), I'm Late (4), Gunko de 1 (3), Yamato (2) | 1,0 | 3 de 13 |
| 4 | 12 | Gunko de 1 (2), Yamato (2), I'm Late (1), St. Topman Warcury (1) | 1,0 | 6 de 12 |
| 5 | 11 | I'm Late (2), Yamato (1), Abyss Pentagram (1), Killingham OP18-083 (1) | 0,9 | 7 de 11 |
| 6 | 13 | I'm Late (5), Gunko de 1 (5), Abyss Pentagram (3), Killingham OP18-083 (1) | 1,6 | 2 de 13 |
| 7 | 12 | Shamrock (9), Cerberus (4), Killingham OP18-083 (1), Abyss Pentagram (1) | 1,8 | 0 de 12 |
| 8 | 14 | Shamrock (11), Cerberus (7), Killingham OP18-083 (1), I'm Late (1) | 2,5 | 1 de 14 |
| 9 | 9 | Gunko de 10 (3), Shamrock (3), Cerberus (3), Gunko de 1 (2) | 2,8 | 0 de 9 |
| 10 | 56 | Cerberus (28), Shamrock (18), Gunko de 10 (13), I'm Late (4) | 3,5 | 5 de 56 |

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 6 | 2 | 0 |
| 5 | 28 | 3 |
| 4 | 63 | 28 |
| 3 | 63 | 14 |
| 2 | 60 | 12 |
| 1 | 37 | 0 |
| 0 | 27 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 82 | 51 | 9 | 22 |
| 3 | 83 | 49 | 17 | 17 |
| 2 | 52 | 29 | 9 | 14 |
| 1 | 45 | 23 | 12 | 10 |
| 0 | 15 | 7 | 4 | 4 |

- **Por margem pedida**: 1000 em 81% (56 de 69), 2000 em 80% (44 de 55), 3000 em 46% (26 de 56), 4000 em 52%
  (17 de 33), 5000 em 33% (7 de 21), 6000 em 32% (8 de 25).
- **Com qual carta**: Sleeptids 43, Cerberus 36, Sommers 27, I'll Make the Call 23, Mamaragan 22, Killingham
  OP18-064 18, Killingham OP18-083 11.

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. As seções pagas não foram lidas (onde
diz "só a parte aberta"). MOSES-B e MOSES-RP são do mesmo autor, e SHONEN-L e SHONEN-X da mesma redação: cada par
conta como uma fonte. O gumgum.gg, que o onepiece.gg e o vídeo KAIZ citam, é um site de listas de fora, não o nosso.

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| VAMP | Vampyr Gaming, entrevista com Andrew Jacobson | 07/12/2026 | vídeo de lista (entrevista) | campeão do Regional de Peoria (06/12, presencial, 768 jogadores segundo um post de loja), lista vencedora | https://www.youtube.com/watch?v=_EaDZ2w2czE |
| TH-MZ | TestingHillTCG com Mirko Zanelli | 04/12/2026 | conversa de lista e confrontos, sem partida | 1x campeão regional, 4º na final do Campeonato Europeu (dito pelo canal); transcrição truncada | https://www.youtube.com/watch?v=10kzybxgpQk |
| KAIZ | Car D. Kaizoku | 19/11/2026 | guia + 3 partidas de simulador | sem torneio; cita 15.000 jogos de simulador; antes do banimento | https://www.youtube.com/watch?v=ZY-K8CHIfg4 |
| BANDAI | site oficial | 04/12/2026 | receita com explicação | fabricante, sem resultado | https://en.onepiece-cardgame.com/feature/deck/deck_119.php |
| MOSES-B | MosesOPTCG, Gunko contra Buggy | 04/12/2026 | guia + 4 partidas de simulador | provável vencedor da ChinoizeCup #141 (online), não confirmado | https://www.youtube.com/watch?v=t4AYoUQJRwg |
| MOSES-RP | MosesOPTCG, Gunko contra Luffy ST10-002 | 09/12/2026 | guia + 3 partidas de simulador | idem | https://www.youtube.com/watch?v=uN_xykSU02I |
| KAILA | iKailaKai | 12/12/2026 | guia falado, sem partida | "mais de 500 jogos" de Gunko; sem torneio citado | https://www.youtube.com/watch?v=2vG3kJ2mapI |
| FLOSS | floss | 06/11/2026 | lado do oponente + 1 partida | antes do lançamento; nenhuma | https://www.youtube.com/watch?v=FJLVAZGvj5Q |
| RED-1 | r/OnePieceTCG, lado do oponente (Linlin) | 27/11/2026 | fórum | nenhuma | https://www.reddit.com/r/OnePieceTCG/comments/1y6pmx5/ |
| RED-2 | r/OnePieceTCG, "I apprently suck with Gunko?" | 09/12/2026 | fórum | nenhuma; jogos reais pós-banimento | https://www.reddit.com/r/OnePieceTCG/comments/1ygrufb/ |
| RED-3 | r/OnePieceTCG, "OP18 Gunko Deck Guide" | 28/11/2026 | fórum (comentários) | nenhuma | https://www.reddit.com/r/OnePieceTCG/comments/1y7vyor/ |
| ONEGG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneios | 486 partidas; mistura antes e depois do banimento; só 2 confrontos abertos | https://onepiece.gg/meta/op18-060-saint-gunko/ |
| SHONEN-L | Shonen TCG (redação), lista 6-0 e confrontos | 28/11/2026 | estatística + lista | 6 ChinoizeCups online, melhor de 1, quase tudo antes do banimento; "não jogamos" | https://www.shonentcg.com/blog/op-18-saint-gunko-decklist |
| SHONEN-X | Shonen TCG (redação), "How to Beat Xebec" | 30/11/2026 | estatística + leitura de carta | mesmos dados; "mesmo 54 jogos é amostra pequena" | https://www.shonentcg.com/blog/how-to-beat-xebec-op18 |
| RUSH | カードラッシュ (redação) | 27/11/2026 | artigo de loja | sem autor jogador, sem amostra | https://cardrush.media/onepiece/articles/104 |
| BOUNTY-JA | Bounty (equipe) | 17/11/2026 | lista vencedora com passo a passo | ChinoizeCup #136, online, antes do banimento | https://www.bountytcg.app/ja/blog/op-18-gunko-deck |
| MODATAKO | もだたこ太郎 (só a parte aberta) | 21/11/2026 | artigo pago | 9 Flagships, 45º no campeonato japonês 2025-26; texto aberto de antes do OP-18 | https://note.com/modatako/n/n9a2eca7e602f |
| ANNIN | あんにん (só a parte aberta) | 29/11, atualizado 13/12/2026 | artigo pago | escreve com IA; "ladder" de origem não dita | https://note.com/annin0809/n/n737a598719fd |
| KAIHEI-B | 海兵C (só a parte aberta) | 25/11/2026 | artigo pago, Gunko contra Buggy | 6 Flagships; números antes do banimento | https://note.com/onepi_kaiheic/n/n1dee39e927cc |

Não aberto: METAFY, dois guias pagos (um deles do convidado do TH-MZ), em
https://metafy.gg/guides/view/guide-op18-saint-gunko-fr-slash-en-CUiPzC8s9oR.

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Lista (Sleeptids)**: 6 Sleeptids, 2 Gunko de 10 (Blocker), e o St. Topman Warcury pode sair. A lista do
   deck do meta tira os 2 Topman; a vaga que sobra (a revisão não disse com o quê) ficou com 1 Gamma Knife.
2. **Quem começa**: em segundo na grande maioria dos confrontos; começar contra Buggy e Law (e contra os Luffy,
   pela resposta dos matchups).
3. **Mulligan**: o Gunko de 1 ou o Abyss Pentagram seguram a mão; o Shamrock só com 2 ou mais buscadores.
4. **Descarte**: os Killingham de preferência; nunca o Shamrock nem o Gunko de 10, a não ser com muitas cópias
   na mão.
5. **Counter cedo**: é do deck: usar Counter sempre que o ataque pede uma carta só.
6. **Matchups**: contra os Luffy e o Buggy, começar e atacar muito o Líder; contra o Buggy, o Personagem de 7000
   leva o Gamma Knife. A resposta diz "Luffy" sem dizer quais; as outras notas não foram comentadas e seguem como
   leitura do rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, o descarte do Líder separado do da
ativação, e quantas vezes os Holy Knights voltaram do lixo depois do K.O.
