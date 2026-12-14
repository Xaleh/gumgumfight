# Síntese das fontes externas: Monkey.D.Luffy Vermelho/Roxo (ST10-002)

Escrita em 14/12/2026 a partir das três notas do pesquisador (`notas/fontes-en.md`, `notas/fontes-jp.md`,
`notas/stats.md`). Duas partes: **por capítulo** do guia e **por confronto**. O texto de toda carta citada foi
conferido na nossa base (`card.py`) antes de afirmar o que ela faz; onde o texto desmente a fonte, está dito. Dedução
minha a partir do texto da carta vem marcada **(pelo texto da carta)**.

Pesos: *várias fontes* (3 ou mais independentes), *duas fontes*, *uma fonte*, *só visto em partida* (o autor fez,
não recomendou). Ordem de peso das fontes, da mais forte para a mais fraca: jogador com resultado em torneio
presencial falando do próprio deck; estatística com amostra declarada; jogador de simulador com jogos reais; wiki ou
artigo sem credencial; teoria de antes do lançamento; fórum; texto feito com IA ou sem ter jogado.

Avisos que valem para o arquivo todo:

- **Nenhuma fonte é de jogador com resultado presencial falando do próprio deck.** O mais forte são as listas de
  torneio sem comentário (top 4 do Victory Road em BOUNTY, vencedoras japonesas em CRUSH e SAIKYO), os resultados do
  regional de Kissimmee (META-K, sem lista) e a estatística do simulador com amostra declarada (META-A, META-B).
- **Os vídeos com jogos são de simulador**: JOHNNY (4 partidas, 3-1), SILVER (5 partidas, 3-2, antes do banimento
  de 27/11, já sabendo dele) e ZOKU (1 partida). Nenhum tem resultado de torneio.
- **MERCA é de antes do banimento** e diz que a parte do fim de jogo é "inferência a partir do texto das cartas".
  Entra só como registro. **CONTENDER parece gerado por máquina** e erra cartas; só vale onde outra fonte confirma.
- **PROS foi lido só na parte aberta** (a lista, o mulligan e o começo de jogo estão na parte paga).
- **Data do banimento**: as fontes japonesas falam de "改定 11/28"; as nossas notas, de 27/11. É o mesmo banimento
  (o par Luffy Vermelho/Verde e Bonney de 5). Todas as fontes dizem que ele abriu espaço para Líderes de 6000.
- **Os números do simulador** (META-A, META-B, BOUNTY) são de partidas online, quase todas melhor de 1. META-A é a
  janela de 29/11 a 13/12, depois do banimento; META-B é a semana de 23 a 29/11 (o banimento caiu no meio).

## Fontes usadas

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| BOUNTY | Bounty (equipe do app) | 04/12/2026 | artigo com lista de torneio e estatística | lista do top 4 do Victory Road regional (1.536 jogadores, 29/11); 13.781 jogos de simulador; 22 resultados de torneio de um "tracker" sem nome | https://www.bountytcg.app/en/blog/red-purple-luffy-st10-002-decklist |
| JOHNNY | Johnny TCG | 07/12/2026 | lista comentada e 4 partidas no simulador ranqueado | nenhuma de torneio; 3-1 no vídeo | https://www.youtube.com/watch?v=A4t4CEtpiuQ |
| SILVER | Silver OPTCG (espanhol) | 23/11/2026 | lista comentada e 5 partidas no simulador | nenhuma; testando para o regional de Alicante; 3-2 no vídeo | https://www.youtube.com/watch?v=UOKjogYBa_k |
| ZOKU | ZOKUCHI RECORDS | 20/11/2026 | 1 partida comentada (contra Rocks) e comentário da lista | canal de conteúdo; sem resultado | https://www.youtube.com/watch?v=coy47AJtHm8 |
| PORTAL | TCG PORTAL (wiki, editor "kinari") | editada em 12/12/2026 | wiki do deck, lista vencedora e contra-cartas | sem credencial; lista de Flagship vencedora de 06/12 (em imagem); 48 resultados registrados | https://tcg-portal.jp/onepiece/deck-guides/72 |
| CRUSH | カードラッシュ (equipe da loja) | 01/12/2026 | guia de loja, 4 listas vencedoras, tabela de confrontos | listas vencedoras de Flagship Battle EX e Extra Grand Battle de 28/11; confrontos sem amostra | https://cardrush.media/onepiece/articles/108 |
| PROS | TCG攻略note PROS (redação) | 26/11/2026 | artigo pago; só a parte aberta | "jogadores fortes", sem nome | https://note.com/pros_02/n/n832c1a80fc9b |
| SAIKYO | 最強デッキ構築くん | 23/11/2026 | lista vencedora sem comentário | Standard Battle (loja), tamanho não informado | https://onepiece.saikyo-cardgame.online/deck/76aaec5e-8ddd-48d0-8df9-61531f5563c4 |
| MERCA | メルカード (loja) | 19/11/2026 | artigo de loja (lista OP17.5) | nenhuma; antes do banimento; fim de jogo declarado como inferência | https://www.mercardop.jp/article-detail/118 |
| META-A | MetaHub (optcgwebsim) | 29/11 a 13/12/2026, lida em 14/12 | estatística de simulador por confronto e carta | 19.110 jogos do ST10; 15.620 listas vistas | https://optcgwebsim.com/meta/st10-002-monkey-d-luffy |
| META-K | MetaHub, página do torneio | 13/12/2026 | resultado de regional presencial | Kissimmee, 1.024 jogadores, 10 rodadas; listas do RP Luffy fechadas | https://optcgwebsim.com/tournaments/4d8b5dca |
| META-B | MetaHub, post semanal em r/OnePieceTCG | 01/12/2026 | estatística de simulador | 66.870 jogos de 23 a 29/11 | (post em r/OnePieceTCG) |
| BOUNTY-META | Bounty (equipe do app) | 25/11, atualizado 08/12/2026 | resultados de regional e copas online | top 8 do Victory Road (1.536 jogadores); 452 inscrições em 5 copas online | https://www.bountytcg.app/en/blog/op-18-meta |
| CONTENDER | tcgcontender | 01/12/2026 | guia escrito genérico | nenhuma; parece gerado por máquina; erra cartas | https://tcgcontender.com/onepiece/guides/play/english/monkeydluffy-st10-002 |
| RED-1 | r/OnePieceTCG, "Best curve for RP Luffy" | 25/11/2026 | fórum, 5 comentários | nenhuma | https://www.reddit.com/r/OnePieceTCG/comments/1y5g10g/best_curve_for_rp_luffy/ |
| RED-2 | r/OnePieceTCG, "Buggy players: how do you beat Red/Purple Luffy?" | 30/11/2026 | fórum, lado do Buggy | nenhuma | https://www.reddit.com/r/OnePieceTCG/comments/1y940ld/buggy_players_how_do_you_beat_redpurple_luffy_i/ |

Procuradas e sem conteúdo aproveitável: HM94-A e HM94-B (vídeos de HM94GAMEZ sem legenda; só a descrição), TJAPAN
(listas de Alicante, 8-1, e de um torneio não oficial, só em imagem), LIMITLESS (só resultados até junho de 2025) e
FB-COLISEUM (vídeo do 2º lugar no Coliseum Final da Malásia, no Facebook, que não abriu). Os links estão no README.

## O que a conferência de carta achou

- **A habilidade do Luffy de 10 custa virar 1 DON!!** ("①"), e a Nico Robin custa 1. Depois do DON!! −10, com o Líder
  já usado no turno, não há DON!! para nenhuma das duas. É a explicação mecânica da revisão "não usar caso já tenha
  usado a habilidade do Líder" [PORTAL, PROS, JOHNNY, SILVER] **(pelo texto da carta)**.
- **A Nico Robin depois do Luffy de 10 só funciona com o oponente em 8 DON!! ou mais**: com Líder e Luffy, você fica
  com 2 DON!!, e a Robin pede 6 a menos que o oponente [PORTAL] **(pelo texto da carta)**. **Contra o Enel OP15-058,
  nunca**: o deck de DON!! dele tem 6 cartas, e o seu campo não chega a 0 depois do Líder **(pelo texto da carta)**.
- **Yamato e Mr.2.Bon.Kurei não são Straw Hat Crew** (Land of Wano; Former Baroque Works), e **o Gol.D.Roger também
  não** (Roger Pirates). Nami e Thousand Sunny só acham Straw Hat Crew; a Jewelry Bonney, Egghead ou Straw Hat Crew.
  Nenhum dos três buscadores acha Yamato, Mr.2 ou Roger, nem a Jewelry Bonney (Egghead e Bonney Pirates, e a Bonney
  exclui a si mesma), nem os Eventos [PORTAL] **(pelo texto da carta)**.
- **A contagem do guia-base sobre o que os buscadores pegaram não bate com as cartas**: o guia diz que o Thousand
  Sunny pegou Mr.2.Bon.Kurei (16) e Mamaragan (15), e que a Nami pegou Yamato (11) e Jewelry Bonney (11). Nenhuma
  dessas cartas é Straw Hat Crew. Vale conferir o que o arquivo grava nessa escolha.
- **O Garp OP13-016 acha custo 3 ou mais** com o Líder Luffy: Yamato, Uso-Hachi, Zoro-Juurou, Mr.2, Zoro de 7, Roger,
  Luffy de 10. Não acha Nico Robin, Nami, Jewelry Bonney, Sanji, Thousand Sunny nem os Eventos [JOHNNY, SILVER,
  PORTAL, CRUSH].
- **O Zoro de 7 ganha [Rush: Character], e só se o oponente tiver um Personagem de 8000 ou mais**: no turno em que
  entra, não ataca o Líder [PORTAL] **(pelo texto da carta)**.
- **O Sanji escolhe só Personagem Straw Hat de 6000 ou mais** (Zoro de 7, Luffy de 10), não o Líder [PORTAL].
- **O Teach Líder OP09-081 anula os nossos [On Play] até o fim do nosso turno seguinte**: Luffy de 10 (o DON!! −10 e
  o turno extra), Robin, Yamato, Mr.2, Zoro de 7, Roger e a busca de Nami, Bonney e Thousand Sunny **(pelo texto da
  carta)**. Explica os 11,6% de META-A. O **Teach OP09-093** (Personagem de 10) só anula o Líder se o Líder dele for
  Blackbeard Pirates; fora disso, é um [Blocker] de 12000 [PORTAL, que diz que ele não impede a rampa].
- **"Luffy Vermelho/Verde" defensivo com DON!!**, do SILVER, é o Luffy OP13-001 (vermelho e verde; vira DON!! para
  dar poder no ataque do oponente) **(pelo texto da carta)**. Não é o Luffy & Ace ST30-001, que ele cita à parte.
- **A Bonney de 5 do Law é a EB05-001**: [Activate: Main] uma vez por turno, −1000 num Líder ou Personagem de 6000 ou
  mais até o fim da End Phase seguinte do oponente [JOHNNY, PROS, CRUSH]. O nosso Líder de 6000 é alvo todo turno.
- **O Mr.3 do Buggy (OP16-056) impede de atacar um Personagem de custo 9 ou menos**: pega Zoro de 7 e Roger, não o
  Luffy de 10 [RED-2] **(pelo texto da carta)**.
- **A "Stussy de 2" do Xebec** [JOHNNY, nome incerto]: a Miss Buckingham Stussy EB05-006 dá −4000, não impede ataque.
  A carta que "impede o ataque do Zoro-Juurou" não foi identificada.

# Parte 1: por capítulo

## Lista

**O que as fontes confirmam.** O núcleo é o mesmo em todas as listas: 4 Nico Robin, 4 Zoro de 7, 4 Yamato, 4
Thousand Sunny, 4 Gum-Gum Giant, 4 Nami, 4 Luffy de 10, 4 Mr.2, 4 Mamaragan. Em META-A, a Robin está com 4 cópias em
100% das 15.620 listas vistas; Zoro, Yamato, Sunny e Gum-Gum Giant em 98% a 99%; Nami 96%; Luffy de 10 93%; Mr.2 92%;
Mamaragan 81% [META-A; PORTAL e BOUNTY dizem o mesmo em 4 e 22 listas] *várias fontes*.

**Onde as listas mudam** (as vagas que a revisão confirmou com a média: 2 Zoro-Juurou, 2 Roger, 2 Sanji, 4 Uso-Hachi,
sem Garp):

- **Garp OP13-016 no lugar de Bonney e Zoro-Juurou.** A lista do top 4 do Victory Road (1.536 jogadores, 29/11) tem
  −1 Bonney, −1 Zoro-Juurou, +2 Garp [BOUNTY]. É a mesma lista nº 1 do simulador (51,0% em 2.110 jogos) [META-A].
  Uma vencedora do Extra Grand Battle de 28/11 usa 3 Garp e 2 Bonney, com 2 It's to Die For... OP08-076 [CRUSH]. No
  simulador, Garp está em 38% das listas (2 cópias em 25%) e em 30% das 30 melhores [META-A]. **Contra:** o Garp manda
  a Robin para o fundo e não a acha [JOHNNY, SILVER] *duas fontes, simulador*. **A favor:** acha Yamato e Mr.2, que os
  buscadores Straw Hat não acham, e o Roger [PORTAL, CRUSH; JOHNNY admite]. **Diverge da revisão** ("sem Garp").
- **Mais Roger e Sanji, sem Zoro-Juurou.** A vencedora do Flagship Battle EX de 28/11 (provavelmente o "5-0 no Japão"
  da BOUNTY) tem 4 Roger, 4 Sanji, 2 Uso-Hachi e nenhum Zoro-Juurou [CRUSH]; a vencedora de um Standard Battle de
  23/11, 4 Roger e nenhum Zoro-Juurou [SAIKYO]; a outra vencedora do Extra Grand Battle, 4 Sanji e 2 Uso-Hachi
  [CRUSH]. Pela curva, a vencedora do Flagship de 06/12 tem 3 cartas de custo 8 e 4 de custo 2 [PORTAL]. Nas 4 listas
  do último mês do PORTAL, Zoro-Juurou e Roger estão em 75%; nas 4 do CRUSH, Zoro-Juurou em 50%. No simulador, o
  Zoro-Juurou é a carta mais espalhada (4 em 24%, 2 em 23%, 1 em 19%, 3 em 14%) [META-A]. ZOKU diz que a rampa
  (12 cartas) "dá para reduzir um pouco, porque no fim não se usa" *uma fonte*. JOHNNY usa 3 Zoro-Juurou e diz o
  risco: é rampa "ao atacar", que não rende se ele sai antes. *Várias fontes (listas japonesas) apontam para mais Roger
  e Sanji; nenhuma explica a escolha.* **Diverge da média** que a revisão confirmou, sem fonte que dê o motivo.
- **Luffy OP09-119 (custo 9)** em 50% das 4 listas do PORTAL (média 2,5): devolve DON!! para comprar 1 e ganhar
  [Rush]; "cuidado com a ordem" porque reduz o DON!! a caminho do Luffy de 10 [PORTAL] *uma fonte*.
- **Monkey.D.Luffy ST31-004 (custo 7)** em 1 das 4 listas do CRUSH, 1 cópia. **Charlotte Linlin OP08-069** sugerida
  como troca, sem lista [CRUSH].
- **Variações menores**: 3 Bonney e 3 Zoro-Juurou [JOHNNY]; 3 Uso-Hachi e 3 Roger [SILVER]. O motivo da Bonney sobre o
  Garp e dos 12 buscadores (Nami, Bonney, Sunny) é juntar Luffy de 10 e Robin [SILVER, JOHNNY].
- **A taxa de vitória por carta no simulador fica entre 51% e 56%**: as diferenças são pequenas demais para dizer que
  uma escolha ganha mais [META-A].

**Resultados.** 8 RP Luffy entre os 32 primeiros do regional de Kissimmee (1.024 jogadores, 13/12), mais que qualquer
Líder; o melhor ficou no top 8 [META-K]. Top 4 em Victory Road [BOUNTY, BOUNTY-META, que dão nomes diferentes ao
jogador]. Nas 5 copas online de 16 a 24/11: 26 inscrições, 4 vagas no top 8, 60-48 em partidas [BOUNTY-META]. Tier
A, 52,4% em 19.110 jogos [META-A]; 51,5% em 13.781 [BOUNTY]; 52% em 9.239 [META-B]. Tier 4 e 4,5% de uso no Japão
[PORTAL]. **Rotação**: o Líder só tem impressão de Bloco 2 e sai do Standard em abril de 2027 [BOUNTY] *uma fonte*.

## Quem começa e mulligan

**Quem começa.** A revisão: em segundo, pela consistência; contra Law e Enel, começar.

- **Em segundo**: "de maneira geral queremos ir segundo" [SILVER] *uma fonte, simulador*. Em segundo, chega a 8 DON!!
  no turno 4 sem rampa e o Líder já ativa [MERCA] *uma fonte, fraca*.
- **Começar**: "基本は先攻を選びます" [CRUSH], sem justificativa coerente com a carta (o Líder não ativa desde o turno
  1). No fórum, "always first" (13 votos) e "purple ramp decks generally want to go first"; uma resposta diz que em
  segundo é melhor em muitos confrontos [RED-1] *fórum*.
- **Depende**: com uma rampa, começando você tem 8 DON!! no turno 4 e o Líder leva a 9; em segundo, 9 e o Líder leva a
  10, mas esse 10 vem pelo Líder e não permite o pacote completo depois do Luffy de 10 [PORTAL].
- **Estatística**: no total, quase igual: 52,6% começando, 52,2% em segundo [META-A]. Por confronto, começar é melhor
  contra **Law (24% contra 14%), Enel OP15 (32% contra 18%), Buggy (68% contra 60%) e Sabo (71% contra 61%)**; em
  segundo é melhor contra **Xebec (62% contra 54%), Spandam (45% contra 34%), Luffy & Ace (65% contra 59%) e Franky
  (57% contra 55%)** [META-A; jogos por lado não publicados]. **Confirma a revisão** (segundo em geral, começar contra
  Law e Enel) e **acrescenta o Buggy e o Sabo** à lista de "começar". Do lado do Buggy, o fórum diz que o Buggy sempre
  começa contra nós [RED-2].

**Mulligan.** A revisão: Yamato e Mr.2 seguram a mão; mão sem nenhum Counter se troca.

- **Confirma**: Yamato e Mr.2 não são Straw Hat Crew; os buscadores não os acham, e por isso valem mais na mão inicial
  [PORTAL] **(pelo texto da carta)**. Rampa (Yamato, Mr.2) é prioridade [CRUSH, PORTAL].
- **Acrescenta**: a mão quer **busca e rampa** [PORTAL, CRUSH, CONTENDER] *várias fontes, nenhuma com jogo*. Troque a
  mão só de cartas altas, a sem busca e sem rampa e a que depende só da Robin [PORTAL]; "mulligan hands with only 7+
  cost cards" [CONTENDER].
- **Diverge**: SILVER trocou uma mão "sem buscador e sem nada do combo, **mesmo tendo Yamato**" *só visto em partida*.
  Ele manteve mão com Thousand Sunny, uma rampa e o Luffy de 10, e mão com Mamaragan e dois buscadores. Com a revisão
  (Yamato segura), a mão dele ficaria.
- MERCA manda "sempre manter" o Zoro-Juurou e diz que o Mr.2 é "importante em segundo" (com "とされています", diz-se)
  *uma fonte, fraca*.

## Começo de jogo

- **Thousand Sunny cedo**: o DON!! virado vai para o Líder todo turno e o ataque de 6000 vira 7000, o que "pesa no
  Counter do oponente", sobretudo no começo [JOHNNY, ZOKU] *duas fontes, simulador*. JOHNNY admite que baixar o Sunny
  e buscar no turno de 3 DON!! "também não seria jogada ruim".
- **Decida o que procurar antes do buscador**, para não mandar ao fundo o que precisa [PORTAL]. Nami antes da Bonney
  quando tiver as duas (5 cartas contra 4) [MERCA] **(pelo texto da carta: confere)**. Na busca, com duas Robin e um
  Luffy de 10 à vista, JOHNNY pegou a Robin, "porque mandar duas para o fundo seria muito ruim" *só visto em partida*.
- **Zoro-Juurou**: com 3 de Vida, a condição vale desde o primeiro ataque [BOUNTY] **(pelo texto da carta: "3 ou menos
  de Vida")**. JOHNNY o baixou no turno de 3 DON!! contra o Rocks com medo da remoção *só visto em partida*. RED-1 dá a
  curva Zoro-Juurou no 3, ataque com ele no 5 *fórum*.
- **Mr.2 no turno de 4 DON!!, Sunny no Líder, ataque de 8000** [JOHNNY] *só visto em partida*.
- **Defender pouco no começo**: com 3 de Vida, defender é importante, mas "defender demais gasta como Counter as cartas
  do turno extra" [PORTAL] *uma fonte*. A nossa amostra defende desde a primeira Vida (13 de 35 ataques com 3).

## Meio de jogo

- **7 DON!! é armadilha**: o Líder não ativa. Use rampa e os Counter de modo a não parar um turno em 7 [PORTAL, MERCA]
  *duas fontes, sem jogo* **(pelo texto da carta: 0 ou 8 ou mais)**.
- **A condição de 0 DON!! não serve no começo**: é para depois do Luffy de 10 [SILVER, PORTAL] *duas fontes*. Pelo
  texto da carta, a Fase de DON!! sempre põe DON!! antes da Fase Principal.
- **A rampa "ao entrar" fica** mesmo se o Personagem sair [PORTAL]; a do Zoro-Juurou não, porque é "ao atacar"
  [JOHNNY, BOUNTY].
- **Gum-Gum Giant e Mamaragan [Main] custam DON!! −2**: perto de 10, compare o valor de defender com o atraso do Luffy
  de 10 [PORTAL, MERCA] *duas fontes* **(pelo texto da carta)**.
- **Zoro de 7 em cima de Zoro de 7**: "a chave 100% é ter Zoro sobre Zoro para ser um 8000" [SILVER]; Líder de 9000
  com o DON!! do Sunny, "ataque de 9000 todo turno" [ZOKU]; contra o Law, Roger e Zoro alternados por alguns turnos
  [JOHNNY]. *Várias fontes, simulador.* O +2000 do Zoro dura até o fim da End Phase seguinte do oponente: um Zoro por
  turno deixa o Líder em 8000 nos dois turnos **(pelo texto da carta)**.
- **Roger com 9 DON!!**: ative o Líder primeiro para chegar a 10, e só então baixe o Roger, para o +2000 valer [PROS,
  PORTAL] *duas fontes*. O Roger também ativa se o oponente tiver 10 [PORTAL] **(pelo texto da carta)**. JOHNNY
  prefere o Zoro de 7 "na maioria das situações", mas um Líder de 8000 é "muito difícil" para muitos decks.
- **Mr.2 ao atacar**: copia o poder de um Personagem do oponente. Contra uma Nami de 2000, SILVER preferiu dois ataques
  de 7000 a um grande *só visto em partida*. No espelho, o Mr.2 do oponente copia o Zoro de 7 e precisa sair [JOHNNY].
  Bate com a leitura do guia-base.

## Fim de jogo

- **A ordem depois do DON!! −10**: habilidade do Líder (0 DON!!: +1 ativo), depois a do Luffy de 10 (vira 1, +1
  ativo), **e só então a Robin** [JOHNNY regra, SILVER, PORTAL, ZOKU, CRUSH] *várias fontes*. "Se você baixar a Robin
  antes de rampar com o Luffy, perde aquele DON!! a mais" [JOHNNY]. **(pelo texto da carta: confere; Robin antes deixa
  todos os DON!! virados e o Luffy não ativa.)** Depois da Robin, o Thousand Sunny dá DON!! ao Líder [ZOKU].
- **O turno extra volta a 10**: Robin deixa 6; a Fase de DON!! leva a 8; Líder 9; Luffy 10 [SILVER, ZOKU; CRUSH diz
  9] *várias fontes*. Dá para baixar outro Zoro de 7 e ficar com 1 DON!! para o Gum-Gum Giant, ou emendar outro Luffy
  de 10: "se fizer o combo duas vezes seguidas, você arrebenta o oponente" [SILVER]; ZOKU repetiu o Luffy de 10 três
  vezes na partida.
- **Não baixe o Luffy de 10 no turno em que o Líder já ativou**: depois do −10 não sobra DON!! para a habilidade do
  Luffy nem para a Robin [PORTAL regra, PROS regra, JOHNNY comentário, SILVER regra com dúvida] *várias fontes*
  **(pelo texto da carta)**. **Resolve a ambiguidade da revisão**: o que fica para depois é o Luffy de 10. SILVER
  abre uma exceção: se chegou a 10 sem o Líder (com o Zoro-Juurou), "seria outra coisa". **Contra:** CONTENDER manda
  usar o Líder para chegar a 10 e então baixar o Luffy [CONTENDER] *uma fonte, a mais fraca*. PROS chama de "plano
  novo" baixar o Luffy de 10 **guardando a habilidade do Líder**.
- **A Robin depois do Luffy só funciona com o oponente em 8 DON!! ou mais** [PORTAL] **(pelo texto da carta)**. Contra
  o Enel OP15, nunca.
- **Ataque com os Personagens antes de baixar o Luffy de 10**, porque ele os manda para o fundo [PORTAL, MERCA]; jogue
  o Luffy no turno em que os ataques extras podem fechar, e conte a sua Vida antes, porque o campo some no turno
  seguinte do oponente [BOUNTY]; do lado do Buggy, a resposta é pôr Blockers descartáveis antes do turno extra
  [RED-2]. *Várias fontes.* Um golpe grande sozinho não fecha contra quem defende bem: reduza Vida e mão antes [PORTAL,
  SILVER].
- **Ordem do fundo do deck**: o Luffy de 10 deixa escolher a ordem [SILVER] **(pelo texto da carta: "in any order")**.
  O Thousand Sunny é Estágio e fica [PORTAL].
- **Sanji**: o ataque sem Blocker ajuda a fechar; "faz combo" com o Luffy de 10 [PORTAL, SILVER] *duas fontes*.
- **Letal com o Luffy**: SILVER errou um letal contra o Xebec por não contar o Luffy de 10 e mostra a conta (forçar 2
  cartas com o Roger, baixar o Luffy, bater e repetir no turno extra) *uma fonte, autocrítica*. MERCA dá uma lista de
  checagem (dois turnos fecham? os Blockers saem com Sanji ou Mamaragan? quantos Counter ele tem?) *fraca*.
- **Quando o Luffy de 10 não rende**: contra Líder que se defende com DON!! (Luffy OP13-001), "talvez renda mais a mesa
  larga": Zoros e Roger e bater grande; "limpar a minha própria mesa não faz sentido" [SILVER, com dúvida declarada]
  *uma fonte*.

## Ataque

- **O Líder ataca todo turno**, com 7000 (Sunny), 8000 ou 9000 (Zoro) [ZOKU, JOHNNY, SILVER] *várias fontes*. Bate com
  a amostra (97 dos 185 ataques).
- **Tirar a peça que estraga o plano, a qualquer custo**: o Mr.2 do oponente no espelho; a Bonney de 5 do Law (três
  ataques e o último DON!! ativo) [JOHNNY] *só visto em partida*. Diverge da regra da amostra ("quase não bate em
  Personagem"), que não é decisão da revisão.
- **Mamaragan [Main] como remoção**: vira Personagem de 5000 ou menos [BOUNTY]; contra o Law, virou um Blocker para
  abrir o ataque [JOHNNY]. É uso secundário [SILVER].
- **Guarde 1 DON!! (às vezes 2) para o Gum-Gum Giant** em vez de pôr tudo no ataque [JOHNNY, CONTENDER] *duas fontes*.

## Defesa e [Trigger]

- **Gum-Gum Giant é o Counter principal** [BOUNTY]. **Mamaragan é sobretudo defensivo**: +1000 que repõe a carta com 6
  DON!! ou menos, contra o ataque típico de 6000 com 1 DON!! no Líder [SILVER, ZOKU, BOUNTY] *várias fontes*. Salvou o
  espelho de JOHNNY (achou um Uso-Hachi).
- **Yamato**: "um Yamato no começo é mega importante" para bloquear o ataque grande [SILVER]; bloqueie com ele quando o
  oponente o tiraria de qualquer jeito [JOHNNY]; bloqueie com Yamato e guarde o Gum-Gum Giant [CONTENDER].
- **Com Líder de 8000**, dê +1000 para obrigar o oponente a gastar cartas [SILVER] *só visto em partida*.
- **Robin**: Counter +2000 ou guardar para o Luffy [PORTAL]; não a use como Counter quando precisa dela no turno
  seguinte [SILVER].
- **Uso-Hachi e Mamaragan [Main] viram dois "Blockers"** no fim (viram atacantes) [ZOKU] *uma fonte*.
- **[Trigger]**: nenhuma carta da lista tem. O It's to Die For (variante) tem.

## Descarte

A revisão: saem as cartas altas repetidas, o Thousand Sunny repetido e as cartas de rampa; o Gum-Gum Giant e os
Counter de +2000 nunca saem.

- **Confirma a rampa como descarte**: a rampa "no fim do jogo não se usa" [ZOKU].
- **Acrescenta**: na Robin, JOHNNY descartou o Estágio repetido e o Roger "quando está indo all-in" *só visto em
  partida*.
- **Refina**: JOHNNY guardou o Luffy de 10 e descartou uma Bonney (+1000) no Gum-Gum Giant e diz que foi erro, porque
  "todo +1000 de Counter conta" e não tinha DON!! para baixá-lo; contra o Luffy & Ace, descartou o Zoro de 7 e diz que
  deveria ter descartado o Luffy de 10 [JOHNNY, autocrítica duas vezes]. Quer dizer: o Luffy de 10 sai antes de um
  Counter de +1000 quando não dá para baixá-lo logo, mesmo sem ser repetido *uma fonte*.
- **Diverge**: ZOKU descartou um Gum-Gum Giant na Robin com mão de sobra *só visto em partida*. A revisão diz que o
  Gum-Gum Giant nunca sai.

## Erros e regras

- Tentar ativar o Líder com 7 DON!! [PORTAL, MERCA]; usar o Líder para chegar a 10 e baixar o Luffy [PORTAL, PROS,
  JOHNNY, SILVER]; Robin antes da habilidade do Luffy [JOHNNY]; baixar o Luffy de 10 sem poder fechar ou sem atacar
  antes com o campo [PORTAL, MERCA, BOUNTY]; gastar Gum-Gum Giant ou Mamaragan [Main] cedo, com Vida sobrando [MERCA].
- O Zoro de 7 não ataca o Líder no turno em que entra [PORTAL] **(pelo texto da carta)**.
- O Sanji não escolhe o Líder [PORTAL] **(pelo texto da carta)**.
- O Garp não acha Robin [JOHNNY, SILVER] **(pelo texto da carta)**.
- O Uso-Hachi vira por **custo** 5 ou menos, não por poder, e só com 8 DON!! ou mais [PORTAL] **(pelo texto da
  carta)**.

# Parte 2: por confronto

Nossos números: fila `LWS1BillionBounty` (global) e a amostra do pacote `2026-12-04`. Números de fora: META-A (janela
de 29/11 a 13/12, simulador), META-B (23 a 29/11), BOUNTY (simulador, sem jogos por confronto). As leituras do CRUSH
são de loja, sem amostra.

| Confronto | Nosso global | META-A | Começando / em segundo (META-A) | Outros números |
|---|---|---|---|---|
| Nico Robin EB05-010 | 69% (202) | 75,3% (898) | | Robin ganha cerca de 25% de 363 [META-B] |
| Luffy & Ace ST30-001 | 66% (174) | 62,3% (332) | 59% / 65% | |
| Saint Gunko OP18-060 | 65% (647) | 68,4% (1.834) | 69% / 68% | 64% [META-B]; 64,8% [BOUNTY]; Gunko ganha 36% de 1.107 [META-B] |
| Franky OP18-021 | 61% (283) | 56,1% (1.939) | 55% / 57% | 59% [META-B] |
| Luffy OP13-001 | 59% (406) | 60,3% (672) | | |
| Buggy OP09-042 | 59% (512) | 64,1% (1.608) | 68% / 60% | 64% [META-B]; 60,9% [BOUNTY] |
| Rocks.D.Xebec OP17-039 | 52% (858) | 57,5% (2.259) | 54% / 62% | 53% [META-B] |
| Espelho | 50% (468) | começando ganha 53% (624) | | |
| Ms. All Sunday OP18-041 | 50% (129) | 50,3% (475) | | |
| Sabo OP13-004 | 44% (187) | 66,5% (331) | 71% / 61% | |
| Spandam OP18-079 | 42% (211) | 38,4% (1.396) | 34% / 45% | 38% de 549 [META-B]; 39,3% [BOUNTY] |
| Luffy OP18-022 | 34% (116) | 28,0% (496) | | |
| Law OP14-001 | 22% (205) | 18,8% (1.256) | 24% / 14% | 20,8% [BOUNTY] |
| Enel OP15-058 | 22% (358) | 25,2% (958) | 32% / 18% | 22,8% [BOUNTY] |

**Leitura geral.** Os números de fora ficam do mesmo lado que os nossos em 12 dos 14 confrontos e com a mesma ordem
nas pontas (Law e Enel os piores; Robin, Gunko e Buggy os melhores) [META-A]. O Xebec passa de equilibrado (52%) a
levemente favorável (57,5%). Destoa o **Sabo**: 44% de 187 aqui, 66,5% de 331 lá. No regional de Kissimmee, os
dois piores confrontos (4 Enel, 1 Law) estavam no top 32, com 3 Buggy e 1 Robin [META-K].

### Law OP14-001 (22%; 18,8% de 1.256 no simulador)

- **Leitura de fora**: desfavorável em todas [META-A, BOUNTY, PROS, CRUSH, PORTAL; JOHNNY] *várias fontes*. BOUNTY o
  chama, com o Enel, de "os dois oponentes mais difíceis".
- **O que ele faz**: a Bonney de 5 (EB05-001) dá −1000 ao nosso Líder todo turno, o que tira a vantagem do Líder de
  6000 [PROS, CRUSH, JOHNNY] *várias fontes* **(pelo texto da carta)**. Espalha Personagens pequenos e ataca muitas
  vezes, com [Rush]; com 3 de Vida, a mão some antes do Luffy de 10 [PORTAL, CRUSH].
- **Plano das fontes**: começar (24% contra 14%) [META-A]; tirar a Bonney de 5 do campo a qualquer custo, Mamaragan
  para virar um Blocker e abrir o ataque [JOHNNY, vitória numa partida]; segurar o Líder em 8000 com Zoro de 7 e Roger
  até o turno extra [CRUSH, JOHNNY, que alternou os dois]; decidir cedo quais ataques tomar [PORTAL].
- **Diverge da revisão**: a revisão diz que **não há plano** ("começar e rezar"); as fontes propõem um. A parte de
  começar bate.

### Enel OP15-058 (22%; 25,2% de 958 no simulador)

- **Leitura de fora**: desfavorável [META-A, BOUNTY, CRUSH, PORTAL, CONTENDER] *várias fontes*.
- **O que ele faz**: ataca seguido desde cedo com os "sacerdotes" (神官), e os Eventos dele tiram rampa e Blocker
  [CRUSH]. Tem pouco DON!! no campo [PORTAL]: pelo texto do Líder, o deck de DON!! dele tem 6 cartas **(pelo texto da
  carta)**.
- **A Robin não funciona**: depois do Luffy de 10, você teria de ter 6 DON!! a menos que ele, e ele tem 6 no máximo
  [PORTAL] **(pelo texto da carta: nunca funciona)**.
- **Plano das fontes**: começar (32% contra 18%) [META-A]; tirar Vida e mão antes do Luffy de 10 e contar DON!! sem a
  Robin [PORTAL]; usar o Gum-Gum Giant para repor a mão sem devolver DON!! demais [CRUSH].
- **Diverge da revisão** ("não há plano"; "espere a Robin para o Luffy de 10"): aqui esperar a Robin não serve.

### Spandam OP18-079 (42%; 38,4% de 1.396 no simulador)

- **Leitura de fora**: desfavorável [META-A, META-B, BOUNTY, PORTAL, JOHNNY] *várias fontes*. Em segundo, 45%;
  começando, 34% [META-A].
- **O que ele faz**: os [Trigger] dele mandam muitos Personagens nossos para o fundo, mas não alcançam o Luffy de 10
  [JOHNNY] **(pelo texto da carta: custo 8 ou menos)**. O Rob Lucci OP18-113 tira 1 Vida do topo ao entrar e ao sofrer
  K.O., sem dano e sem [Trigger], "muito eficaz" contra 3 de Vida; o Jabra OP18-103, ao sofrer K.O., sobe a Vida dele e
  tira 1 nossa, o que deixa o RP Luffy sem vontade de matá-lo [PORTAL] **(pelo texto da carta)**.
- **Plano das fontes**: subir o Líder não basta; encurtar o caminho até o Luffy de 10 [PORTAL] *uma fonte*. A
  estatística aponta para ir em segundo, como a regra geral.

### Luffy OP18-022 (34%; 28,0% de 496 no simulador)

- Só o número [META-A]. Nenhuma fonte traz plano. HM94-B tem uma partida contra "Luffy Verde", sem legenda.

### Sabo OP13-004 (44%; 66,5% de 331 no simulador)

- **Números divergem**: favorável no simulador, levemente desfavorável no nosso global [META-A]. Começar 71%, em
  segundo 61% [META-A]. SILVER diz que o deck "não é tão forte" contra ele, sem jogo *uma fonte*.

### Ms. All Sunday OP18-041 (50%; 50,3% de 475 no simulador)

- **Leitura de fora**: equilibrado [META-A]; favorável para a loja [CRUSH].
- **Plano**: o Líder de 6000 e o Gum-Gum Giant seguram os ataques pequenos; atacar antes do reforço geral dela [CRUSH]
  *uma fonte, sem amostra*. HM94-B tem partida, sem legenda.

### Espelho (50%; começando ganha 53% de 624 no simulador)

- **Começar** ganha um pouco mais [META-A].
- **Plano**: a Robin é "carta incrível neste confronto"; o Mr.2 do oponente copia o Zoro de 7 e precisa sair, mesmo
  gastando o ataque grande nele [JOHNNY, vitória numa partida]. Ganhou achando Counter no Gum-Gum Giant e no Mamaragan.

### Rocks.D.Xebec OP17-039 (52%; 57,5% de 2.259 no simulador)

- **Leitura de fora**: levemente favorável [META-A, PROS, CRUSH, SILVER]; equilibrado [CONTENDER]. Na primeira semana,
  53% [META-B]. Em segundo, 62%; começando, 54% [META-A].
- **O que ele faz**: Gloriosa OP17-046 manda cartas ao fundo; o Edward Newgate de 6 (OP17-040) dá +3000 ao Líder
  dele; uma carta de 2 trava o ataque do Zoro-Juurou [JOHNNY, nome incerto]; ataque com −3000 [SILVER, ZOKU, nome
  incerto: "Shiki"].
- **Plano**: rampar antes e bater antes de o campo grande dele estar montado [CRUSH]; quando o Zoro-Juurou é travado,
  o Mr.2 cobre a rampa [JOHNNY]. JOHNNY e ZOKU venceram uma partida cada (ZOKU com três Luffy de 10); SILVER perdeu uma
  por um +2000 da última Vida, depois de errar o letal.

### Buggy OP09-042 (59%; 64,1% de 1.608 no simulador)

- **Leitura de fora**: favorável [META-A, META-B, BOUNTY, PROS, SILVER, CRUSH, CONTENDER, RED-2] *várias fontes*. "O
  pior confronto do Buggy no meta" [RED-2]. A amostra do pacote é 1-2.
- **Quem começa**: começando, 68%; em segundo, 60% [META-A]. O Buggy sempre começa contra nós, diz o fórum [RED-2].
- **O que ele faz**: põe Blockers descartáveis antes do turno extra; tira um Zoro de 7 antes do Luffy de 10; com 9
  DON!!, trava os nossos grandes com o Mr.3 OP16-056 (custo 9 ou menos; o Luffy de 10 escapa) **(pelo texto da
  carta)**; precisa dos corpos de 12000 para passar dos nossos aumentos [RED-2]. O Buggy de 10 (OP09-051) é dos poucos
  que alcançam o Luffy de 10, mas não cancela o turno extra já ganho [PORTAL].
- **Plano**: rampar antes e fazer o turno extra antes de ele baixar mais corpos grandes; bater antes da remoção dele
  [CRUSH]; tirar os Blockers antes do Luffy de 10 [RED-2, PORTAL]. BOUNTY-META manda treinar este confronto: o Buggy
  ocupou 4 das 8 vagas do top 8 de Alicante.

### Luffy OP13-001 (59%; 60,3% de 672 no simulador)

- **Leitura de fora**: favorável no simulador [META-A]; "difícil" para SILVER, que perdeu uma partida *só visto em
  partida*; desfavorável para CONTENDER *fraca*.
- **O que ele faz**: o Líder se defende virando DON!! no ataque do oponente **(pelo texto da carta)**; "este deck não
  morre nem que o banam" [SILVER].
- **Plano (com dúvida declarada)**: mais atacantes que o normal; Zoro sobre Zoro para o Líder ficar em 8000; talvez a
  mesa larga renda mais que o Luffy de 10, porque limpar a própria mesa "não faz sentido" [SILVER] *uma fonte*.

### Franky OP18-021 (61%; 56,1% de 1.939 no simulador)

- **Leitura de fora**: levemente favorável [META-A, META-B, CRUSH]. Em segundo, 57%; começando, 55% [META-A].
- **Plano**: Zoro de 7 e Roger contra os ataques seguidos; o Estágio dele defende bem, mas o turno extra gasta a mão
  dele [CRUSH] *uma fonte, sem amostra*. HM94-B tem partida, sem legenda.

### Saint Gunko OP18-060 (65%; 68,4% de 1.834 no simulador)

- **Leitura de fora**: favorável [META-A, META-B, BOUNTY, CRUSH, CONTENDER] *várias fontes*. Do lado dela, 36% de
  1.107 [META-B]. A Gunko venceu o regional de Kissimmee [META-K].
- **Plano**: rampar antes de ela trazer corpos grandes do lixo; Zoro de 7 e Roger para subir o Líder [CRUSH].

### Luffy & Ace ST30-001 (66%; 62,3% de 332 no simulador)

- **Leitura de fora**: favorável no simulador [META-A]; as duas partidas gravadas discordam: "confronto bem difícil"
  [JOHNNY, derrota por 1000] e "parece bem free" [SILVER, vitória por desistência]. Em segundo, 65%; começando, 59%
  [META-A].
- **O que ele faz**: muitos corpos rápido e pressão contra 3 de Vida; "I Know You're Strong..." (OP13-040) deixa dois
  Personagens virados de custo 7 ou menos sem desvirar (pegou os dois Zoro de 7); Dead Man's Game (OP12-037) vira os
  DON!! e impediu o Gum-Gum Giant [JOHNNY] **(pelo texto da carta: confere)**.
- **Plano**: nenhum explícito. JOHNNY se arrependeu de buscar o Zoro de 7 em vez de um Uso-Hachi: ficou sem Counter de
  +2000.

### Nico Robin EB05-010 (69%; 75,3% de 898 no simulador)

- O melhor confronto nos dois lados [META-A]; do lado dela, cerca de 25% de 363 [META-B]. Nenhuma fonte traz plano.

### Outros Líderes que as fontes citam

- **Marshall.D.Teach OP09-081 (Líder)**: 11,6% de 302 [META-A]. O Líder dele anula os nossos [On Play] até o fim do
  nosso turno seguinte, inclusive o DON!! −10 e o turno extra do Luffy de 10 **(pelo texto da carta)**. Não está na
  nossa tabela.
- **Enel OP05-098 (amarelo)**: 10% de 130 [META-A]. 1 no top 32 de Kissimmee [META-K]. Sem plano.
- **Rosinante OP12-061**: 39,6% (jogos não anotados) [META-A]; 2º lugar em Kissimmee [META-K].
- **Karoo**: 61,6% de 172 [META-A]. **Sugar**: 76,9% [META-A]. **Nami**: 76,5% [META-A]; a versão Thriller Bark ataca
  com 5000, o que não incomoda um Líder de 6000 a 8000; "os 9000 a Nami não gosta" [SILVER, vitória numa partida].
- **"Purple and L"** [JOHNNY, nome incerto; talvez o Enel roxo]: confronto ruim.
