# Ms. All Sunday Azul (OP18): a lista e como jogar

**O deck troca Personagens: quando um Baroque Works seu com 3000 de base ou mais sofre K.O., você compra 1 e o
oponente descarta 1.** Buscadores e Personagens de custo baixo com DON!! pressionam cedo, o Mr.4 &
Miss.MerryChristmas limpa as ameaças e o Mr.0 & Ms. All Sunday fecha ou estabiliza a mesa. É o deck desta rodada
que mais bate em Personagem: 34% dos ataques.

> **Rascunho para revisão (14/12/2026).** Pesquisa externa em cima do guia revisado em 04/12/2026. A pergunta: o
> que os guias, vídeos, fóruns e estatísticas de fora acrescentam ao que os nossos torneios mostraram? Foram lidas
> 17 fontes: dois sites de estatística (o ranking de um simulador, com 3.247 jogos, e um site de torneios), duas
> listas vencedoras (um 1º lugar de loja no Japão e um 4º lugar de 121 numa copa online), dois vídeos de lista com
> partidas de simulador, sete guias e artigos (duas lojas, uma wiki, o site oficial, um guia em inglês e dois
> artigos japoneses pagos lidos só na parte aberta, um deles feito com IA), dois vídeos japoneses de teoria e dois
> tópicos de fórum. Nenhuma é de jogador com resultado presencial falando do próprio deck, e quase toda a
> estatística é de antes do banimento de 27/11. A tabela está em "Fontes externas", no fim.
> Como ler as marcas: **(revisão)** é decisão sua de 04/12 e continua
> valendo como regra; **(externo: SIGLA)** é ponto que veio de fora, com a sigla da fonte; **(pelo texto da
> carta)** é dedução conferida no texto da carta, sem jogo por trás; **(ponto a conferir)** é onde uma fonte de fora
> discorda da revisão ou do guia, ou propõe regra nova, e o texto do guia fica até você decidir; **(leitura)** é
> interpretação do rascunho de 04/12 que a revisão não comentou. Os números sem marca são os dos nossos torneios
> (pacote `2026-12-04`: 9 jogos, 3 vitórias, de 3 jogadores, em 9 partidas com 787 decisões; confrontos do TCG
> Matchmaking, fila `LWS1BillionBounty`); todo número de fora leva a fonte e a amostra. Nenhuma fonte de fora foi
> jogada por nós. A síntese por capítulo e por confronto e as notas de cada fonte estão em
> `docs/pesquisa-externa/op18-all-sunday/`. A lista (`op18-all-sunday.json`) e o perfil do bot
> (`op18-all-sunday.profile.json`) **não mudam** com este rascunho; só mudam depois da sua revisão. As oito
> perguntas cobrem as divergências que mais mexem no texto; os outros trechos marcados **(ponto a conferir)** podem
> ser respondidos no campo de observações.

## Versão curta

- Vá em segundo, por enquanto (revisão).
- Segure a mão que tem uma carta-chave: Mr.0 & Ms. All Sunday, Mr.1 & Miss Doublefinger, Mr.2 de 5 ou Mr.4 &
  Miss.MerryChristmas.
- Deixe os corpos de custo 2 morrerem sem Counter e ofereça-os ao ataque: o K.O. deles rende a compra e o descarte
  do Líder.
- Pressione cedo com buscadores e corpos baratos com DON!!; do meio para o fim, limpe as ameaças com o Mr.4 &
  Miss.MerryChristmas e feche ou estabilize com o Mr.0 & Ms. All Sunday.
- Use Counter no Líder desde a Vida cheia, mas em menos da metade dos ataques.
- Contra Buggy, Spandam, Xebec e Law, faça controle de mesa: o campo do oponente o menor possível.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 5:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #47 2-4).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Mr.3(Galdino) | OP09-056 | 1 | +1000 | 4 | 4 |
| 4 | Mr.1(Daz.Bonez) | OP16-054 | 2 | +1000 | 3,6 | 4 |
| 3 | Mr.2.Bon.Kurei(Bentham) | OP16-055 | 2 | não tem | 2 | não usa |
| 2 | Mr.1(Daz.Bonez) | OP18-047 | 2 | +2000 | 2 | 2 |
| 3 | Mr.4 & Miss.MerryChristmas | OP18-051 | 2 | +1000 | 2,8 | 3 |
| 4 | Mr.8 & Ms. Monday | OP18-054 | 2 | +2000 | 4 | 4 |
| 1 | Boa Hancock | EB05-028 | 4 | +1000 | 1,4 | 1 |
| 4 | Crocodile | OP16-045 | 4 | não tem | 3,2 | 2 |
| 3 | Mr.3(Galdino) | OP16-056 | 4 | +1000 | 3,4 | 4 |
| 4 | Mr.2.Bon.Kurei(Bentham) | OP18-049 | 5 | +1000 | 4 | 4 |
| 4 | Mr.3 & Miss.Goldenweek | OP18-050 | 5 | +1000 | 4 | 4 |
| 4 | Mr.5 & Miss.Valentine | OP18-052 | 5 | +2000 | 4 | 4 |
| 4 | Mr.1 & Miss Doublefinger | OP18-048 | 6 | não tem | 4 | 4 |
| 4 | Mr.0 & Ms. All Sunday | OP18-046 | 9 | não tem | 4 | 4 |
| 2 | I Pray For Your Success. | OP18-059 | 0 (Evento) | [Counter] +3000 | 2,8 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Mr.3 de 1 (4), Mr.0 & Ms. All Sunday (4), Mr.1 & Miss
  Doublefinger (4), Mr.2 de 5 (4), Mr.3 & Miss.Goldenweek (4), Mr.5 & Miss.Valentine (4), Mr.8 & Ms. Monday
  (4), Mr.1 OP16-054 (3,6). As listas de fora confirmam o núcleo: no simulador, 4 Mr.0 em todas as 30 listas mais
  jogadas (1.255 jogos) e 4 Mr.8, 4 Doublefinger, 4 Mr.3 de 1, 4 Goldenweek e 4 Mr.2 de 5 em 92% a 99% delas
  (externo: SIM).
- **Ficaram de fora** (média pesada de cópias): Mr.7 & Miss.Father'sDay OP18-053 (0,8). Lá fora ela está em 71%
  das 30 listas mais jogadas do simulador, quase sempre com 2 cópias (externo: SIM).
- **São só 3 listas, com peso total 5** (a de melhor colocação, segundo o pacote, fez 2-4): é a lista menos
  confiável desta rodada. **A revisão confirmou a média como lista de referência** ("vamos com essa"): é a do
  deck do meta.
- **Duas construções na amostra**: duas listas são de Baroque Works (as cartas OP18 da tabela); a terceira é de
  Impel Down (8 Prisoner of Impel Down, Buggy OP16-048, Boa Hancock OP16-032, Emporio.Ivankov), e das cartas que só
  ela usa nenhuma entrou na média. Mr.1 OP16-054, Mr.2 OP16-055 e Crocodile aparecem nas duas construções.
- **Onde a média foge da melhor lista**: 3 Mr.2 de 2 (OP16-055, que ela não usa), 4 Crocodile (ela usa 2), 3 Mr.3
  de 4 (ela usa 4) e 2 I Pray For Your Success (ela usa 4).
- **O motor de Impel Down é o padrão lá fora**: Mr.1 OP16-054, Mr.2 de 2 e Crocodile estão na lista mais jogada do
  simulador, nas duas listas vencedoras e no guia mais completo (externo: SIM, BOUNTY, PORTAL-WIN, OPDG). Os de 2
  compram ao entrar, batem 6000 com 1 DON!! e o Crocodile os rejoga; "comprar carta é muito mais importante do que
  fazer o oponente descartar" (externo: OPDG, CDK). Só as listas sem resultado (a oficial e a de uma loja que vende
  o deck) são toda Baroque Works (externo: BANDAI, MERC).
- **Variante da copa online** (4º de 121 no ChinoizeCup #136, 6-1, 16/11/2026, antes do banimento; é também a lista
  mais jogada do simulador, 46% em 391 jogos): +2 Mr.7 & Miss.Father'sDay, −1 Mr.2 de 2 e −1 Mr.4 (externo: GG,
  BOUNTY, SIM) (ponto a conferir).
- **Variante de Osaka** (1º lugar num Standard Battle de loja em 05/12/2026, depois do banimento; número de jogadores
  não informado): 4 Leo (OP15-052), 4 Mr.3 de 4, 3 Mr.4, 3 I Pray; sem Mr.1 OP18-047, 2 Mr.2 de 5, 2 Mr.2 de 2, 3
  Valentine (externo: PORTAL-WIN). A página não dá o motivo; o Leo faz contra a remoção sem K.O. o que o Mr.8 já faz.
- **Outras listas de fora**: um guia escrito e um vídeo de lista jogam 3 Mr.1 OP16-054, 2 Mr.4, 2 Boa Hancock e
  3 I Pray (externo: OPDG, CDK); o campeão de um Standard Battle de 22/11 jogou sem Mr.2 de 2 e sem Boa, com 4 Mr.1
  OP18-047, 4 Mr.4, 2 Mr.9 & Ms. Wednesday (OP18-055) e 1 Crocodile de 7 (OP09-046) (externo: ANNIN, texto feito com
  IA). O número de Mr.4 varia de 0 a 4; a maioria joga 2 (externo: SIM, GG, OPDG, RUSH).

**Tech por confronto** (cartas que as fontes indicam; o texto foi conferido):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Mr.7 & Miss.Father'sDay | OP18-053 | Counter +2000; ao entrar, arruma as 3 do topo; com o Mr.1 OP16-054 ou o Mr.2 de 2, compra a carta que deixou no topo. Dispara o Líder (3000 de base) | Geral: mais Counter de 2000 | SIM (71% das 30 listas mais jogadas), GG, BOUNTY, OPDG, CRB |
| Boa Hancock (2ª cópia) | EB05-028 | Com o oponente em 9 cartas ou mais na mão, ele descarta 4 (e escolhe quais) | Rocks.D.Xebec e Buggy | CDK, OPDG, OPCK; RUSH ("contra quem compra muito") |
| Leo | OP15-052 | Counter +2000; salva da remoção por efeito um Personagem seu de 7000 de base ou menos, mandando outro seu para o fundo. Não salva o Mr.0 (10000) | Remoção sem K.O. (Buggy de 10, Gloriosa, Gravity Blade) | PORTAL-WIN (4 cópias), PORTAL |
| Slave Arrow | OP07-056 | [Counter] +4000 devolvendo à mão um Personagem seu de custo 2 ou mais, para rejogar o efeito ao entrar; [Trigger]: compra 2 e põe 2 no fundo | Geral, no fim de jogo | RUSH (2 cópias), OPDG, CDK, OPCK |
| Crocodile de 7 | OP09-046 | Joga um Cross Guild ou Baroque Works de custo 5 ou menos; 7000 e Counter +1000, mas sem [Rush] | No lugar de um Doublefinger | OPDG, CDK, RUSH, MERC, ANNIN |
| Mr.9 & Ms. Wednesday | OP18-055 | Custo 3 que dispara o Líder; devolve à mão um Personagem de custo 2 ou menos do oponente | Fecha a cadeia Doublefinger → Valentine → custo 3 | BANDAI, MERC, ANNIN |
| Mr.Beans & Miss.Katherina | OP18-044 | Custo 3 que dispara o Líder; compra 1 e descarta 1 | Idem, começando | BANDAI, MERC, CRB; SIM (12% das listas) |
| Kaido de 10 | OP05-118 | Compra 4 se o oponente tem 3 de Vida ou menos | Fim de jogo, com o Líder já em 7000 | RJV |
| Perfume Femur | OP07-057 | +2000 a um Seven Warlords (o Mr.0 ou a Boa; o Líder não é) e o oponente não ativa [Blocker] contra ele | Parede de Blockers | OPCK |

Leo, Slave Arrow, Kaido de 10 e Perfume Femur não têm o tipo Baroque Works nem Cross Guild: o Mr.3 de 1, o Mr.2 de 5
e o Doublefinger não os acham nem os jogam (pelo texto da carta).

## Começo de jogo: ir em segundo e buscar as cartas-chave

**Vá em segundo** (revisão), por enquanto: a ideia é ir juntando mais dados sobre o deck. Na amostra, começando,
0-1; em segundo, 3-5. Quem ganhou a escolha começou 1 de 3 vezes. São 9 jogos, e o pacote não traz o global
separado por quem começa. Os dados de fora também não decidem: no simulador, quem ganhou o sorteio venceu 52% de
1.183 jogos e quem perdeu 48% de 1.267, e o sorteio quase não mudou o assento (externo: SIM); entre os 20% mais bem
avaliados, 49% começando e 47,8% em segundo (externo: CDK, 5.000 jogos). Duas fontes vão em segundo, pela curva de
2, 4 e 6 DON!! até o Doublefinger e porque o Mr.0 de 9 pesa começando (externo: RUSH, RJV); duas dizem que tanto
faz (externo: OPDG, PORTAL); uma loja que vende o deck manda começar (externo: MERC). Por confronto, só a Nico Robin
destoa: 86% de 57 jogos ganhando o sorteio, 60% de 50 perdendo (externo: SIM) (ponto a conferir).

> **A mão busca as cartas-chave.** São as quatro cartas abaixo (revisão). A resposta não diz quais mãos se trocam:
> o deck do meta segura a mão com uma delas e, sem nenhuma, usa o critério padrão dos Personagens baratos. As
> fontes de fora seguram a mão pelos buscadores e pela compra baratos (Mr.3 de 1, Mr.1 OP16-054, Mr.2 de 2, e o
> Crocodile para rejogá-los) e trocam a mão que só tem o Mr.0 sem nada pequeno (externo: OPDG, CDK, RUSH, MERC,
> PORTAL, RJV) (ponto a conferir).

- **Mr.0 & Ms. All Sunday** (9) compra 2, entrega DON!! virado ao Líder e aos Personagens e, no turno do oponente,
  descartando 1, deixa o Líder com 7000.
- **Mr.1 & Miss Doublefinger** tem [Rush] e põe mais um Baroque Works em campo.
- **Mr.2 de 5** busca no topo e entrega DON!!.
- **Mr.4 & Miss.MerryChristmas** limpa Personagens de custo baixo e médio do oponente, e é bom contra quem evita ou
  pune o K.O.

Na amostra, quem trocou a mão venceu 3 de 5 e quem manteve perdeu os 4. Com 9 jogos, e 5 deles contra Xebec e Law
(0-5), isso não vira critério. No simulador, os mais bem avaliados trocaram a mão em 48% dos jogos e ficaram com
79% das mãos com o Mr.1 OP16-054 (53 mãos), 76% com o Mr.3 de 1 (68) e 74% com o Mr.2 de 2 (27); as menos mantidas
tinham o Mr.1 OP18-047 (36% de 50) e o Mr.3 de 4 (42% de 65). Com o Mr.1 OP16-054 na mão inicial, 53% de 824 jogos
contra 48% de 2.296; é a única diferença acima de 2 erros-padrão, e a fonte avisa que pode ser acaso (externo:
SIM). Contra o Rocks, a Boa Hancock segura a mão (externo: OPDG; o CDK manteve a mão por ela).

Os primeiros turnos são dos corpos baratos:

- **Crocodile** (4, [Blocker]) foi a jogada mais comum dos 8 turnos de 4 DON!! (3 vezes), como no simulador (externo:
  SIM, 24% desses turnos entre os mais bem avaliados). Ele devolve um Personagem seu de custo 2 ou mais para a mão e
  joga um Impel Down de custo 2 ou menos: nas 10 vezes, o escolhido foi o Mr.1 OP16-054, que compra 1 ao entrar.
  **Ataque antes de devolver**: bata com o Mr.1 ou o Mr.2 de 2 e só depois devolva e rejogue (externo: OPDG, RJV).
- **Mr.8 & Ms. Monday** (2 vezes), **Mr.2 de 2** (2) e Mr.1 OP16-054 (1) foram as outras jogadas de 4 DON!!.
- **Em segundo, 2 DON!!: Mr.1 OP16-054 ou Mr.2 de 2**, que compram 1 e viram alvo do Crocodile no turno seguinte
  (externo: OPDG, CDK; SIM, 23% e 22% desses turnos). **Começando, 1 DON!!: Mr.3 de 1**, que busca um Baroque Works
  nas 4 do topo (externo: OPDG, CDK, MERC; SIM, 40%; 53% não baixam nada).
- **O Líder ataca desde o turno 2**: os mais bem avaliados atacaram com ele no turno 2 em 94% dos jogos e no turno 3
  em 91% a 94% (externo: SIM).
- **Troca de Personagem de 2**: com o Mr.1 de 2 em campo e um Mr.2 de 2 na mão, devolva o Mr.1 com o Crocodile e
  jogue o Mr.2, para tirar da mão a carta sem Counter e guardar a que tem (externo: RJV).

## Meio de jogo: o K.O. que compra carta e os corpos que trazem outros

A habilidade do Líder: "Quando um Personagem seu de tipo Baroque Works com 3000 de base ou mais sofre K.O., compre
1 e o oponente descarta 1 carta da mão." O Líder (5000 de poder, 5 de Vida) não ativa nada. A habilidade é passiva:
não há ativação para medir, e o arquivo não registra quantas vezes disparou. No simulador, disparou em 76% dos
jogos, 1,8 vez por jogo, 97% das vezes no turno do oponente; quem a disparou 5 vezes ou mais venceu 62% de 202 jogos,
e quem não a disparou, 40% de 779 (externo: SIM; a fonte avisa que isso mostra como os jogos foram, não que a
compra ganhou). Não tem limite por turno (pelo texto da carta; externo: PROS, MERC).

> **Ofereça os corpos de custo 2 ao ataque.** Deixe-os morrer sem Counter (revisão: "sim"): o K.O. deles rende a
> compra e o descarte do Líder. As fontes concordam: "você não precisa proteger todo Personagem; às vezes é melhor
> aceitar o K.O. do que gastar Counter" (externo: OPDG, PORTAL, RUSH).

- **Quem dispara** (tipo que inclui "Baroque Works" e 3000 de base ou mais, na lista média): Mr.1 OP18-047, Mr.4 &
  Miss.MerryChristmas e Mr.8 & Ms. Monday (os três de custo 2 e 3000), e os de custo 4 a 9, menos a Boa Hancock,
  que não é Baroque Works. O Crocodile é "Former Baroque Works" e dispara (pelo texto da carta; externo: OPDG, CDK).
- **Quem não dispara**: o Mr.1 OP16-054 (2000), o Mr.2 de 2 (1000) e o Mr.3 de 1 (2000). Contam o poder de base,
  não o do momento: o Mr.1 OP16-054 batendo 6000 continua sem disparar (externo: OPDG, MERC). Uma wiki japonesa diz o
  contrário do Mr.3 de 1 e o texto a desmente (externo: PORTAL).
- **O oponente bom não morde**: quem ignora a sua mesa e bate só no Líder desliga a habilidade (externo: OPDG, ANNIN,
  MERC, RUSH). Numa partida gravada, o jogador de Gunko não atacou nenhum Baroque Works (externo: RJV). As respostas
  de fora: a Mr.3 & Miss.Goldenweek trava o atacante e o Mr.0 põe o Líder em 7000 (externo: MERC); responda ao corpo
  que bate 7000 sozinho no Líder (externo: RJV); e os corpos de Impel Down, que não disparam, servem para levar o
  K.O. cedo e tirar a pressão do Líder (externo: OPDG) (ponto a conferir).

Os corpos de 5 e 6 trazem outros, e dois Blockers seguram o campo:

- **Mr.1 & Miss Doublefinger** (6, [Rush]) joga um Baroque Works de custo 5 ou menos. Saiu em 4 dos 8 turnos de 6
  DON!!. No simulador disparou em 78% dos jogos, 74% deles no primeiro turno com 6 DON!! ou mais (externo: SIM): é o
  ponto-chave do deck, no turno 3 em segundo ou no 4 começando (externo: PROS).
- **A cadeia de três**: Doublefinger → Mr.5 & Miss.Valentine → Mr.8 & Ms. Monday põe 3 Personagens por 6 DON!!
  (externo: OPDG, CDK, MERC, PORTAL). Jogue o Doublefinger primeiro: a Valentine jogada da mão antes perde a cadeia
  (externo: MERC). Contra deck de remoção, abra vários no mesmo turno para ele não responder a mesa toda (externo:
  OPDG; CDK em partida contra o Enel).
- **Mr.5 & Miss.Valentine** (5) joga um de custo 3 ou menos.
- **Mr.2 de 5** busca e entrega 1 DON!! virado. Um jogador do deck o prefere no turno de 5 começando, "porque você
  não quer deixar de achar o Mr.0" (externo: RJV; SIM, 38% desses turnos).
- **Mr.3 & Miss.Goldenweek** (5, [Blocker]): um Personagem de custo 7 ou menos do oponente não ataca até o fim do
  próximo turno dele.
- **Mr.3 de 4** descarta a si mesmo para comprar 2, e um Personagem de custo 9 ou menos não ataca. Foram 5
  ativações. Ele trava o que a Goldenweek não alcança, como o Saint Shamrock (OP18-119), de custo 8 (externo: RJV,
  OPDG; pelo texto da carta).

> **A postura muda com a partida.** Buscadores e Personagens de custo baixo com DON!! pressionam cedo; do meio para
> o fim, o Mr.4 & Miss.MerryChristmas limpa as ameaças e o Mr.0 & Ms. All Sunday fecha ou estabiliza a mesa. O deck
> alterna entre agressão, controle de mão e mesa, e defesa, conforme o andamento (revisão). As fontes descrevem o
> mesmo: "deck de enxame mais controle", que assume o estilo que for a fraqueza do oponente (externo: CDK); "ritmo
> médio", agressivo, mas "incrivelmente defensivo quando chega a hora" (externo: RJV, PROS); "gastar DON!! em abrir
> mesa ou em remover é a decisão central do deck" (externo: PORTAL).

Baixe carta em todo turno: não houve nenhum turno sem baixar carta até 9 DON!!, e a sobra de DON!! foi
praticamente zero.

## Fim de jogo: Mr.4 & Miss.MerryChristmas limpa, Mr.0 & Ms. All Sunday fecha

As duas cartas do fim de jogo, uma para limpar a mesa e a outra para fechar ou estabilizar:

- **Mr.4 & Miss.MerryChristmas**, virando 5 DON!!, manda para o fundo do deck um Personagem de custo 6 ou menos e
  outro de 5 ou menos. Alvos na amostra: Charlotte Linlin de 5 (4), Newgate de 6 e Don Marlon. Só a partir de 7
  DON!! (2 para jogar e 5 para virar), mesmo saindo pelo Doublefinger (pelo texto da carta; externo: MERC). Com 7
  DON!!, é a linha de controle "se a mesa do oponente for ameaçadora demais" (externo: OPDG, CDK).
- **Mr.0 & Ms. All Sunday** (9, 10000) é o topo: compra 2 e entrega até 2 DON!! virados ao Líder e a cada
  Personagem. Saiu 7 vezes nos 20 turnos de 10 DON!!. Lá fora, ele desce no primeiro turno com 9 DON!! ou mais: no
  simulador, no turno 5 em 78% dos jogos em que saiu (externo: SIM); "o mais rápido que puder", porque o Líder de
  7000 "já economiza muito Counter" (externo: CDK, OPDG).

> **Mesa cheia antes do Mr.0.** Encha a mesa antes de jogá-lo, para os DON!! virados terem onde ir: quatro espaços,
> diz uma fonte (externo: CRB, PORTAL, OPDG). Não dê DON!! a quem não pode atacar por efeito do oponente; com vários
> travados, atrase o Mr.0 e desenvolva ou controle primeiro (externo: OPDG; CDK em partida contra o Enel) (ponto a
> conferir).

- **Segundo Mr.0**: compra 2 e é mais um atacante de 10000, mas a defesa não soma: a base do Líder "vira 7000", não
  9000 (pelo texto da carta; externo: OPDG, CDK). Com 10 DON!!, a alternativa é Mr.3 de 4 + Goldenweek, para "não
  morrer no troco" (externo: OPDG, CDK).
- **Fechar com o Mr.1 OP18-047**: o Líder fica sem bloqueio no turno em que ele entra. Antes de usá-lo como Counter,
  pense se vai precisar dele para o ataque final (externo: OPDG, RUSH, OPCK; pelo texto da carta). Fora ele, o deck
  quase não passa por Blocker (externo: CRB, PORTAL).
- **I Pray For Your Success com 10 DON!!**: vire 1 DON!! e descarte 1 Baroque Works para comprar 2 procurando o Mr.0;
  sobram 9 para jogá-lo (externo: OPDG, CDK; pelo texto da carta).
- **Padrão de derrota**: o Mr.0 removido ou a mesa toda travada (externo: CRB); "o deck é uma carta, o Mr.0", e a
  fraqueza é achá-lo (externo: RJV).

## Plano de turnos para treinar

1. **3 DON!! (começando): Mr.8 & Ms. Monday.** Foi a jogada do único turno de 3 DON!! da amostra. Lá fora, a do
   turno de 3 é o Mr.1 OP16-054 ou o Mr.2 de 2, que compram, depois do Mr.3 de 1 no turno de 1 (externo: OPDG, CDK;
   SIM, 26% e 17% desses turnos).
2. **4 DON!!: Crocodile.** Devolva à mão um Personagem de custo 2 ou mais e jogue um Impel Down de custo 2 ou
   menos; o escolhido da amostra foi sempre o Mr.1 OP16-054, que compra 1 ao entrar. Sem o Crocodile, Mr.8 & Ms.
   Monday ou Mr.2 de 2.
3. **6 DON!!: Mr.1 & Miss Doublefinger.** Com [Rush], ele joga junto um Baroque Works de custo 5 ou menos. Mr.3 &
   Miss.Goldenweek e Mr.2 de 5 também saíram neste turno, que chega a 2,0 ataques. Lá fora, o Doublefinger jogando
   o Mr.2 de 5 (externo: OPDG, CDK; SIM, Doublefinger em 63% desses turnos).
4. **8 DON!!: Mr.3 & Miss.Goldenweek.** O Blocker que trava um Personagem de custo 7 ou menos do oponente. Também
   saíram Crocodile, Mr.5 & Miss.Valentine e Mr.8 & Ms. Monday; o turno chega a 2,8 ataques. Do meio para o fim,
   o Mr.4 & Miss.MerryChristmas, virando 5 DON!!, limpa as ameaças. Lá fora, este turno é da cadeia Doublefinger →
   Valentine → Mr.8, que deixa a mesa cheia para o Mr.0; ou da Boa Hancock com o Crocodile contra o Rocks e o
   Buggy; ou do Mr.4 (externo: OPDG, CDK; SIM, Doublefinger em 24% e Mr.4 em 23% desses turnos) (ponto a conferir).
5. **10 DON!!: Mr.0 & Ms. All Sunday.** Compre 2 e entregue até 2 DON!! virados ao Líder e a cada Personagem. O
   turno chega a 3,0 ataques. Começando, ele sai no turno de 9 (externo: OPDG, CDK, SIM).

## Ataque: Vida ou Personagens

Foram 74 ataques no Líder e 38 em Personagens (34%). Com o oponente em 4 de Vida, o deck bateu mais em Personagem
(19) do que no Líder (18); com 3, 10 contra 16. Nenhuma fonte de fora dá número de alvo.

- **Alvos**: Captain John (13), Kyo (6), Bonney de 5 (5), Stussy de 3 (4). O Captain John virado obriga o oponente
  a atacá-lo, e 3 dos 9 jogos foram contra o Xebec: **parte desses 34% é do confronto, não do deck (leitura)**.
- **Fora do Xebec**, a revisão responde com a postura do deck (ver "Meio de jogo"): pressionar cedo e, do meio
  para o fim, limpar as ameaças e fechar ou estabilizar. A resposta não diz em números quando bater em Personagem
  ou na Vida.
- **Quem ataca**: Líder 44, Mr.1 & Miss Doublefinger 16, Mr.8 & Ms. Monday 14, Mr.1 OP16-054 10.
- **Onde vai o DON!!**: 33 no Líder, 15 no Mr.1 OP16-054, 8 no Mr.8 & Ms. Monday e 7 no Mr.1 & Miss Doublefinger.
  O Mr.1 OP16-054, com 1 DON!! e 5 ou mais cartas na mão, ganha +3000 no seu turno.
- **Ajuste o poder ao que ele tem**: contra o Franky, bata 6000 para o Stage dele ser gasto num 6000, não num 7000
  (externo: RJV); contra Blocker de 6000, não bata 5000 (externo: OPDG); contra o Rocks, 6000 nos Personagens para
  o Counter do Shiki de 7 (OP17-048), que só reduz Personagem, sair desajeitado (externo: CDK, em partida).
- **O DON!! do Mr.0** vai para chegar nos números que importam, e nada para quem está travado (externo: OPDG).

## Defesa: Counter, bloqueio e Trigger

**Use Counter desde a Vida cheia, em menos da metade dos ataques**: 8 de 19 com 5 de Vida, 6 de 18 com 4, 8 de 20
com 3. O uso passa da metade com 2 (12 de 21) e com 0 (7 de 10).

> **Counter com a Vida cheia.** No simulador, o deck quase não usa Counter com 5 de Vida: 0,15 carta por turno do
> oponente em 6.022 turnos, contra 0,77 com 4, 1,32 com 3 e 1,93 com 2 (externo: SIM). Um jogador do deck quer
> estar com 2 de Vida quando joga o Mr.0 e bloqueia "quando você for morrer, não antes" (externo: RJV). A regra
> acima saiu dos 9 jogos da amostra e a revisão não a comentou (ponto a conferir).

- **Quanto pagar**: defenderam 1000 em 61% das vezes (23 de 38), 2000 em 7 de 13, 3000 em 38% (12 de 32) e 4000 em
  1 de 7.
- **Com qual carta**: I Pray For Your Success (10; +3000 descartando 1; 5 delas com 0 de Vida) foi o Counter mais
  usado; depois Mr.3 de 1 (7), Mr.5 & Miss.Valentine (6), Mr.1 OP18-047 (5) e Mr.8 & Ms. Monday (5). No simulador,
  Mr.8 (3.403), Valentine (3.084), Mr.2 de 5 (2.180), Mr.1 OP18-047 (2.152) e, entre os eventos, I Pray (2.091)
  (externo: SIM).
- **Blockers**: Mr.3 & Miss.Goldenweek (8 bloqueios) e Crocodile (6); no simulador, a mesma ordem (externo: SIM,
  2.062 e 1.647). Cada Blocker de 3000 de base ou mais que morre bloqueando dá +1 carta para você e −1 para ele
  (externo: RJV, OPCK; pelo texto da carta).
- **Mr.0 & Ms. All Sunday** em campo, no ataque do oponente, descartando 1: a base do Líder Baroque Works vira 7000
  no turno. Não medi o uso. É "2000 de Counter grátis para cada ataque" (externo: CDK, RJV). O efeito pergunta a cada
  ataque do oponente: cuidado para não descartar um Counter sem querer (externo: RJV; pelo texto da carta, sem limite
  por turno). Guarde uma carta na mão para esse descarte, e conte os ataques e o DON!! do oponente antes de atacar
  com tudo: o Líder de 7000 não garante sobreviver (externo: OPDG, BOUNTY, CDK).
- **Alvida de 9 (EB05-021)**: ao atacar, anula o Mr.0 e o Líder volta a 5000 (externo: PROS, CRB, OPCK; pelo texto
  da carta). Se outro Personagem atacou antes e você já usou o Mr.0, o Líder fica com 7000 o turno todo (externo:
  CRB; o texto diz "durante este turno").
- **Proteger Personagem**: de 42 ataques a Personagens, só 9 levaram Counter. Crocodile (0 de 7) e Mr.8 & Ms.
  Monday (0 de 4) nunca foram protegidos; protegeram Mr.1 & Miss Doublefinger (4 de 6) e Mr.0 & Ms. All Sunday (2
  de 5).
- **Trigger**: nenhuma carta da lista média tem [Trigger]. Na amostra, a pergunta da carta da Vida apareceu 39
  vezes e a resposta foi "sim" em 0. O arquivo não registra qual carta saiu da Vida. Não conte com virada pela Vida
  (externo: MERC).

## Detalhes que decidem

- **I Pray For Your Success**: como [Main], vira 1 DON!! e descarta 1 Baroque Works para comprar 2; como [Counter],
  descarta 1 para +3000. O [Main] só aceita Baroque Works; "use quando precisa de cartas" (externo: RJV; pelo texto
  da carta). São 18 cartas sem Counter na lista de fora, e o I Pray transforma qualquer uma em +3000 (externo: OPDG,
  CDK).
- **Mr.8 & Ms. Monday** descarta 1 para um Baroque Works não sair do campo por efeito. Vale uma vez por turno, no
  turno do oponente, e salva também o Crocodile e o Mr.0 (pelo texto da carta). Escolha qual Personagem você precisa
  manter (externo: OPDG).
- **Mr.0 & Ms. All Sunday** descarta 1 na defesa. O arquivo não registra o que foi descartado por nenhuma das três.
  Lá fora, descarta-se o tijolo da mão, e como Counter sai primeiro o Mr.2 de 2 (externo: RJV, em partida). Guarde
  na mão o que o Doublefinger vai abrir (externo: MERC).
- **Efeitos opcionais** foram recusados muitas vezes: a pergunta de confirmação teve "sim" em 36 de 66.
- **O que não é K.O.**: devolver à mão, mandar para o fundo do deck ou para o lixo por efeito não dispara o Líder
  (externo: OPDG, BOUNTY, PROS, RUSH, MERC). O Buggy de 10 (OP09-051), a Gloriosa (OP17-046), a Gravity Blade Raging
  Tiger (OP06-058) e o Buster Call (OP18-117) tiram sem disparar (pelo texto da carta). A Charlotte Linlin de 10
  (ST34-004) zera o poder base de um Personagem, e o K.O. depois disso não dispara (externo: PROS, RJV; pelo texto da
  carta). Um vídeo atribui isso à Linlin do Rocks, mas a Linlin azul do Rocks (OP17-049) não zera poder (pelo texto
  da carta).
- **Regras do Líder**: a compra é obrigatória, quem escolhe o descarte é o oponente, e você compra mesmo com o
  oponente sem mão (externo: MERC, citando o Q&A oficial). A Boa Hancock também deixa o oponente escolher o que
  descarta: acompanhe o tamanho da mão dele (externo: OPDG; pelo texto da carta).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Nico Robin EB05-010 | 78% (51) | favorável |
| Franky OP18-021 | 78% (64) | favorável |
| Luffy OP18-022 | 52% (33) | equilibrado |
| Luffy ST10-002 | 50% (129) | equilibrado |
| Sabo OP13-004 | 50% (40) | equilibrado |
| Espelho | 50% (26) | espelho |
| Saint Gunko OP18-060 | 49% (157) | equilibrado |
| Luffy & Ace ST30-001 | 49% (43) | equilibrado |
| Enel OP15-058 | 44% (79) | levemente desfavorável |
| Law OP14-001 | 41% (56) | desfavorável |
| Rocks.D.Xebec OP17-039 | 40% (223) | desfavorável |
| Luffy OP13-001 | 40% (87) | desfavorável |
| Spandam OP18-079 | 34% (58) | desfavorável |
| Buggy OP09-042 | 23% (109) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 0-3 contra Rocks.D.Xebec, 0-2 contra Law, 1-1 contra Spandam,
1-0 contra Marshall.D.Teach, 1-0 contra Jewelry Bonney.

Números de fora: o ranking do simulador (3.247 jogos de 8 a 23/11, antes do banimento de 27/11) fica a até 5
pontos dos nossos contra Xebec (38% de 383), Law (44% de 98), Luffy OP13-001 (42% de 163), Nico Robin (73% de 139)
e Luffy ST10-002 (55% de 172). Fica mais alto contra Buggy (35% de 290), Gunko (55% de 464), Enel (52% de 125) e
Spandam (41% de 182), e mais baixo contra Franky (66% de 117), Luffy OP18-022 (41% de 133), Sabo (36% de 91) e Luffy &
Ace (36% de 83) (externo: SIM). A leitura muda de lado em três: Gunko (favorável lá fora), Sabo e Luffy & Ace
(desfavoráveis lá fora) (ponto a conferir). A estatística de torneios tem 76 partidas e só dois confrontos com 10
ou mais, pequenos demais para ler (externo: GG).

Como jogar:

- **Buggy (23%, 109 jogos), Spandam (34%, 58 jogos), Xebec (40%, 223 jogos) e Law (41%, 56 jogos)**: controle de
  mesa, deixando o campo do oponente o menor possível (revisão). Na amostra, 1-1 contra o Spandam, 0-3 contra o
  Xebec e 0-2 contra o Law. Contra o Xebec, o Captain John virado absorve os ataques (13 ataques nele).
- **Buggy OP09-042**: todas as fontes o dão como o pior confronto; um vídeo japonês diz "não dá para ganhar"
  (externo: OPCK, PROS, CDK, OPDG, RUSH). Os grandes dele passam do custo do Mr.4 e das travas, o Crocodile & Mihawk
  (ST25-003) salva os Cross Guild da remoção, a Alvida de 9 anula o Mr.0 e o Buggy de 10 o manda para o fundo
  (externo: OPDG, PROS, PORTAL). O plano de fora: Boa Hancock, que "sozinha torna o confronto jogável" (externo:
  CDK, OPDG); não confiar no Mr.4 e usá-lo como Counter de 1000; atacar os Personagens de custo 5 ou mais de que o
  Buggy de 10 precisa, porque sem 5 deles em campo ele volta ao fundo (externo: OPDG; pelo texto da carta); o Mr.8
  salva o Mr.0 do Buggy de 10 uma vez (externo: PORTAL, CRB); bater primeiro com os Personagens e fechar com o Líder
  sem bloqueio pelo Mr.1 OP18-047 (externo: OPDG); bloquear a partir do segundo ponto de Vida (externo: CRB). O
  controle por custo pega pouco aqui (externo: OPDG, PROS) (ponto a conferir).
- **Spandam OP18-079**: os [Trigger] dele tiram Personagem para o fundo do deck e o Buster Call manda tudo para o
  lixo, sem K.O. e sem disparar o Líder (externo: PROS, RUSH; pelo texto da carta). Escolha a ordem de pisar nos
  [Trigger] e a hora de baixar o grande (externo: RUSH). Um usuário de fórum o tem como bom confronto, sozinho contra
  as outras fontes (externo: RED-1).
- **Rocks.D.Xebec OP17-039**: ele monta mão grande, e a Boa Hancock é "crucial": tente tê-la na mão inicial e jogue-a
  com ele de mão cheia (externo: OPDG; CDK em partida). Cedo, bata com o Mr.1 e o Mr.2 de 2 de 6000; o Mr.8 protege
  da Gloriosa; trave o Shiki de 7 com a Goldenweek ou a Linlin com o Mr.3 de 4; e use o Mr.0 para pressionar com o
  Líder de 7000 (externo: OPDG, CDK, RUSH). Um usuário de fórum diz que o confronto é perto de 50% com o Mr.4 nos
  Captain John, Linlin, Stussy e Gloriosa (externo: RED-1). O Kyo (OP17-045) salva qualquer Personagem dele da
  remoção por efeito, por 2 cartas da mão (pelo texto da carta).
- **Law OP14-001**: aggro rápido; "concentre-se em pressionar cedo", porque sobra menos tempo para montar a mesa
  (externo: OPDG, CDK).

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Franky (78%, 64 jogos) e Nico Robin (78%, 51 jogos)**: os dois confrontos favoráveis. Lá fora, bons (externo:
  CDK, SIM). Contra o Franky, bata 6000 para gastar o Stage, que na mão vale Counter +3000, e some ataques com o
  Doublefinger (externo: RJV, RUSH); uma loja o dá como um pouco desfavorável (externo: RUSH).
- **Gunko, Luffy ST10-002, Sabo, Luffy & Ace, Luffy OP18-022**: perto de 50%.
- **Saint Gunko OP18-060**: favorável para a maioria das fontes, inclusive um jogador de Gunko (externo: OPDG, CDK,
  RJV, RUSH, RED-1); um usuário de fórum o acha o mais difícil (externo: RED-1). O Mr.4 manda para o fundo o que ele
  reanimaria, como o Saint Killingham (OP18-064), que trava dois Personagens; o St. Topman Warcury (OP13-089) não
  sai por efeito com 7 cartas ou mais no lixo dele; o Mr.8 protege do Saint Sommers (OP18-088); o Mr.3 de 4 trava o
  Shamrock; e o Mr.0 cedo segura os ataques de 6000 (externo: OPDG, CDK, RJV, RED-1; pelo texto da carta).
- **Sabo OP13-004 e Luffy & Ace ST30-001**: aggro rápido, desfavoráveis lá fora; pressione cedo (externo: OPDG,
  CDK, SIM).
- **Luffy OP18-022**: não deixe o Gonbe (OP18-025) e o Chimney (OP18-028) na mesa: eles deixam o Líder dele em pé de
  novo (externo: RUSH; pelo texto da carta).
- **Enel OP15-058 (44%, 79 jogos)**: equilibrado para a maioria (externo: OPDG, CDK, PROS); "perco feio se não chego
  no 9" (externo: RJV). Abra a cadeia de três no mesmo turno, encadeie Goldenweek nos grandes, use o Mr.4 no Saint
  Killingham e, com dois Personagens travados, segure o Mr.0 (externo: OPDG; CDK em partida). O Senor Pink de 8
  (OP18-068), que impede um Personagem seu de virar, fica fora do alcance do Mr.4 (pelo texto da carta).
- **Luffy OP13-001 (40%, 87 jogos)**: ruim, "muito mais defensivo que a versão da Bonney de 5" (externo: CDK); um
  vídeo japonês diz o contrário, sem plano (externo: CRB).

Outros Líderes: contra o Karoo OP18-001 (48% de 89 jogos no simulador; externo: SIM), trave com o Mr.3 de 4 ou a
Goldenweek os que têm [Banish], como o Karoo de 3 (OP18-004) com 6000, mantenha Personagens na mesa desde cedo e
guarde o Mr.1 OP18-047 para fechar, porque ele tem vários Blockers (externo: OPDG, RUSH). Contra o Kaido OP17-058,
bom (66% de 67 jogos; externo: SIM, CDK, RED-1). Contra o Marshall.D.Teach OP09-081 (41% de 61 jogos; externo: SIM),
o Líder dele anula os seus [On Play] quando ativado: Doublefinger, Valentine, Mr.2 de 5 e Mr.0 (pelo texto da
carta). Na amostra, 1-0.

## Os números da amostra

As tabelas dos 9 jogos da amostra, para conferir o que o guia diz.

### Mulligan

Trocaram a mão em 5 dos 9 jogos. Quem trocou venceu 3 de 5; quem manteve perdeu os 4.

- As mãos mantidas eram leves (2,8 cartas de custo 2 ou menos, 0,8 de custo 5 ou mais); as trocadas eram pesadas
  (1,0 e 2,6).
- Com 9 jogos, e 5 deles contra Xebec e Law (0-5), isso não vira critério.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 1 | Mr.8 & Ms. Monday (1) | 1,0 | 0 de 1 |
| 4 | 8 | Crocodile (3), Mr.8 & Ms. Monday (2), Mr.2 de 2 (2), Mr.1 OP16-054 (1) | 1,3 | 0 de 8 |
| 5 | 1 | Mr.3 de 4 (1) | 2,0 | 0 de 1 |
| 6 | 8 | Mr.1 & Miss Doublefinger (4), Mr.3 & Miss.Goldenweek (2), Mr.2 de 5 (1), Crocodile (1) | 2,0 | 0 de 8 |
| 7 | 1 | Mr.3 & Miss.Goldenweek (1), Mr.1 OP16-054 (1) | 1,0 | 0 de 1 |
| 8 | 8 | Mr.3 & Miss.Goldenweek (3), Crocodile (2), Mr.5 & Miss.Valentine (1), Mr.8 & Ms. Monday (1) | 2,8 | 0 de 8 |
| 9 | 1 | Crocodile (1), Mr.8 & Ms. Monday (1) | 1,0 | 0 de 1 |
| 10 | 20 | Mr.0 & Ms. All Sunday (7), Mr.3 de 4 (3), Mr.1 & Miss Doublefinger (3), Mr.3 & Miss.Goldenweek (2) | 3,0 | 3 de 20 |

- Nenhum turno sem baixar carta até 9 DON!!, e sobra de DON!! praticamente zero.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 11 | 4 |
| 4 | 18 | 19 |
| 3 | 16 | 10 |
| 2 | 10 | 4 |
| 1 | 8 | 1 |
| 0 | 11 | 0 |

- No total: 74 ataques no Líder e 38 em Personagens (34% em Personagens).

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 19 | 8 | 2 | 9 |
| 4 | 18 | 6 | 3 | 9 |
| 3 | 20 | 8 | 4 | 8 |
| 2 | 21 | 12 | 2 | 7 |
| 1 | 12 | 6 | 1 | 5 |
| 0 | 10 | 7 | 0 | 3 |

- **Por margem pedida**: 1000 em 61% (23 de 38), 2000 em 7 de 13, 3000 em 38% (12 de 32), 4000 em 1 de 7.
- **Com qual carta**: I Pray For Your Success 10 (+3000 descartando 1; 5 delas com 0 de Vida), Mr.3 de 1 7,
  Mr.5 & Miss.Valentine 6, Mr.1 OP18-047 5, Mr.8 & Ms. Monday 5.
- **Blockers**: Mr.3 & Miss.Goldenweek 8, Crocodile 6.

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. Nenhuma é de jogador com resultado
presencial falando do próprio deck. As seções pagas dos artigos japoneses não foram lidas (onde diz "só a parte
aberta").

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| SIM | OPTCG Web Sim, "Ms. All Sunday OP-18 Guide" | ranking de 8 a 23/11/2026 | estatística do simulador | 3.247 jogos de jogadores; "top-rated": 41 jogadores, 231 jogos; antes do banimento de 27/11 | https://optcgwebsim.com/learn/ms-all-sunday-op18-guide |
| GG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneios | 17 listas, 76 partidas; o site diz que é pouco para avaliar | https://onepiece.gg/meta/op18-041-ms-all-sunday/ |
| BOUNTY | Bounty (app), lista do ChinoizeCup #136 | 18/11/2026 | lista vencedora | 4º de 121, 6-1, torneio online de 16/11, antes do banimento | https://www.bountytcg.app/en/blog/op-18-ms-all-sunday-decklist |
| PORTAL-WIN | TCG Portal, resultado de loja | 05/12/2026 | lista vencedora, sem comentário | 1º lugar num Standard Battle em Osaka; número de jogadores não informado | https://tcg-portal.jp/onepiece/tournament-results/cmxh0zqd40040l9079a3ijnqb |
| PORTAL | TCG Portal, wiki do deck | atualizada em 14/12/2026 | wiki com dados de uso | Tier 4, 2,2% de uso, 21 resultados de loja no mês; dois erros de regra | https://tcg-portal.jp/onepiece/deck-guides/102 |
| CDK | Car D. Kaizoku | 27/11/2026 | vídeo de lista + 3 partidas de simulador (venceu as 3) | criador de conteúdo, parou de jogar presencial; números do simulador (top 20%, 5.000 jogos, antes do banimento) | https://www.youtube.com/watch?v=R588_ZRYEbU |
| RJV | real_joshua e Vampire Gaming (Jacobie) | 28/11/2026 | conversa + 2 partidas | Jacobie se diz jogador dedicado do deck, sem resultado citado | https://www.youtube.com/watch?v=mtudDC7M_R0 |
| OPDG | OPDeckGuide | 06/12/2026 | guia escrito completo | nenhuma; mesma lista e curva do CDK; sem amostra nos confrontos | https://opdeckguide.com/deck-guides/ms-all-sunday-op18/ |
| PROS | PROS編集部 (só a parte aberta) | 03/12/2026 | artigo pago | redação de site de estratégia; teoria | https://note.com/pros_02/n/n2cbb9948261c |
| RUSH | Card Rush Media | 27/11/2026 | guia de loja | sem resultado próprio | https://cardrush.media/onepiece/articles/100 |
| MERC | Mercard | 25/11/2026 | guia de loja que vende o deck pronto | nenhuma; lista sem o motor de Impel Down | https://www.mercardop.jp/article-detail/130 |
| CRB | Crazy Rabbit (足立先生) | 01/12/2026 | vídeo de conversa | sem resultado com o deck; transcrição traduzida e embaralhada | https://www.youtube.com/watch?v=1HICKlC18gs |
| OPCK | ONE PIECEカード研究所 | 23/11/2026 | vídeo de lista-modelo | um apresentador "já foi a finais"; antes do banimento, sem partidas | https://www.youtube.com/watch?v=gLx-KE7von4 |
| BANDAI | site oficial, "Recommended Decks" | 04/12/2026 | lista oficial comentada | fabricante; teoria | https://en.onepiece-cardgame.com/feature/deck/deck_117.php |
| ANNIN | あんにん (só a parte aberta) | 19/11, atualizado 01/12/2026 | artigo pago | declara escrever com IA; publica a lista do campeão de um Standard Battle de 22/11 | https://note.com/annin0809/n/n7dd1e9f9223d |
| RED-1 | r/OnePieceTCG, "How good is Op18 Ms. All Sunday?" | 21/11 a 12/12/2026 | fórum | um usuário diz ~60% em 15 a 20 partidas de simulador | https://www.reddit.com/r/OnePieceTCG/comments/1y22xwc/how_good_is_op18_ms_all_sunday/ |
| RED-2 | r/OnePieceTCG, "OP18 Ms. All Sunday Deck Guide" | 06/12/2026 | fórum | só divulga o OPDG; sem conteúdo técnico | https://www.reddit.com/r/OnePieceTCG/comments/1yefx1p/op18_ms_all_sunday_deck_guide/ |

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Lista**: a média é a lista de referência.
2. **Líder**: sim: deixar os corpos de custo 2 morrerem sem Counter e oferecê-los ao ataque.
3. **Atacar Personagem**: buscadores e Personagens de custo baixo com DON!! pressionam cedo; do meio para o fim,
   o Mr.4 & Miss.MerryChristmas limpa as ameaças e o Mr.0 & Ms. All Sunday fecha ou estabiliza a mesa; o deck
   alterna entre agressão, controle de mão e mesa, e defesa. A resposta não separa o que muda fora do confronto
   com o Xebec.
4. **Mulligan**: trazer as cartas-chave (Mr.0 & Ms. All Sunday, Mr.1 & Miss Doublefinger, Mr.2 de 5, Mr.4 &
   Miss.MerryChristmas). A resposta não diz quais mãos se trocam.
5. **Quem começa**: em segundo, e juntar mais dados com o tempo.
6. **Matchups**: contra os confrontos ruins, controle de mesa (o campo do oponente o menor possível). As outras
   notas não foram comentadas e seguem como leitura do rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, quantas vezes a habilidade do Líder
disparou, o que foi descartado, e quantas vezes o Mr.0 & Ms. All Sunday defendeu o Líder.
