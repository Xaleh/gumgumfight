# Síntese da pesquisa externa: Nico Robin Verde/Amarelo (EB05-010)

Escrita em 14/12/2026 a partir das quatro notas do pesquisador (`notas/fontes-en.md`, `notas/fontes-jp.md`,
`notas/stats.md`, `notas/forum.md`), em cima do guia revisado em 11/12/2026 (`data/decks/meta/fontes/eb05-robin.md`,
pacote `2026-12-09`). O texto de toda carta citada foi conferido na nossa base (`card.py`, inclusive o atributo).
Onde a carta desmente a fonte, está dito. O que é conclusão minha a partir do texto das cartas vem marcado
**(pelo texto da carta)**.

Pesos usados depois das siglas: *várias fontes* (3 ou mais independentes), *duas fontes*, *uma fonte*, *só visto em
partida* (o autor fez, não recomendou). Ordem de peso das fontes: jogador com resultado presencial falando do próprio
deck (CAPY, APOLLO); estatística com amostra declarada (SHONEN, ONEPIECEGG, KAIHEI-FRANKY e KAIHEI-BUGGY nos números);
listas de torneio sem comentário (GUMGUM); jogador de simulador com jogos reais (KAIZOKU, KAIZOKU-18, PECAN); wiki ou
artigo sem credencial (TCGPORTAL, PROS, BANDAI); fórum (RED-1, RED-2). KAIZOKU e KAIZOKU-18 são o mesmo autor e contam
como uma fonte quando dizem o mesmo.

Avisos que valem para o arquivo todo:

- **Quase tudo é do formato anterior.** CAPY, KAIZOKU, BANDAI, PROS, RED-1, RED-2 e a maior parte do SHONEN são do
  EB-05, antes do OP18. APOLLO fala de Knoxville (formato anterior) e testa o OP18. PECAN, KAIZOKU-18 e NOBLE são do
  OP18 antes do banimento de 27/11. Só depois do banimento: as três listas do GUMGUM, o KAIHEI-FRANKY e parte da
  janela do ONEPIECEGG (que mistura antes e depois).
- **GUMGUM é o site gumgum.gg**, de listas de torneio de fora, sem relação com o nosso projeto.
- **Erros de fonte conferidos no texto da carta**: o [Trigger] da You're the One Who Should Disappear. (OP06-115) só
  vale com 0 de Vida ("If you have 0 Life cards"), e não com 2 ou menos, como escreve o KAIHEI-BUGGY; o TCGPORTAL dá
  certo. O Silvers Rayleigh (OP14-108) tem atributo Slash, não Wisdom: o KAIHEI-BUGGY erra ao dizer que ele entra
  no desvirar do Líder; ele não é desvirado e o K.O. dele não dá Vida. O Saint Killingham (OP18-064) não vira
  Personagem, como dizem PECAN e KAIZOKU-18: ele impede de atacar um Personagem de poder-base 7000 ou menos e um de
  5000 ou menos até o fim do turno seguinte. A KAIZOKU-18 diz que, sem a Charlotte Linlin, o [Trigger] da Charlotte
  Pudding "não acha nada": pelo texto, ele pega qualquer carta Big Mom Pirates, e a lista dele tinha Sweet 3 Generals
  e outras Pudding.

## Fontes usadas

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| BANDAI | Bandai, Recommended Decks | 06/11/2026 | lista oficial comentada | nenhuma de torneio; receita oficial, anterior ao OP18 | https://en.onepiece-cardgame.com/feature/deck/deck_114.php |
| KAIZOKU | Car D. Kaizoku | 05/11/2026 | guia + 4 partidas ranqueadas no simulador | criador de conteúdo; formato anterior; estatística "da semana" sem número de jogos | https://www.youtube.com/watch?v=2jK1_zOKtAE |
| CAPY | DaCapybara, entrevista com "Natty Tank" | 04/11/2026 | entrevista de lista | dois torneios de loja seguidos, 8-0 com o deck (formato anterior) | https://www.youtube.com/watch?v=HAsMIVoGQpE |
| APOLLO | Atrocious TCG, entrevista com "Apollo" | 19/11/2026 | lista, confrontos e prévia do OP18 | top 16 no Regional de Knoxville (formato anterior); OP18 em começo de teste | https://www.youtube.com/watch?v=q_BMIGasu6U |
| PECAN | Straw Hat Pecan | 25/11/2026 | lista OP18 + 4 partidas no simulador | nenhuma; o autor pede "grão de sal" | https://www.youtube.com/watch?v=QC57FKK0o50 |
| KAIZOKU-18 | Car D. Kaizoku | 26/11/2026 | lista OP18 + 4 partidas ranqueadas | criador de conteúdo; antes do banimento | https://www.youtube.com/watch?v=S6RCDUfVW3s |
| NOBLE | NobleAstaTCG | 25/11/2026 | 1 partida casual (perdeu) | nenhuma; terceira vez com o deck | https://www.youtube.com/watch?v=CJeIGxIMTxo |
| TCGPORTAL | TCG PORTAL, wiki do deck (editor "kinari") | editada 08 e 09/12/2026 | guia escrito + dados de 5 listas de top | não diz que joga; cita Q&A oficial e 46 resultados japoneses | https://tcg-portal.jp/onepiece/deck-guides/97 |
| PROS | TCG攻略note PROS (só a parte aberta) | 02/11/2026 | nota paga, tipo Big Mom | mídia de estratégia; formato anterior | https://note.com/pros_02/n/n712c028a3990 |
| KAIHEI-FRANKY | 海兵C, lado do Franky (só a parte aberta) | 14/12/2026 | guia do oponente + estatística | diz ter 6 títulos de Flagship; números do OPTCGMeta com amostra | https://note.com/onepi_kaiheic/n/na7291c81a50f |
| KAIHEI-BUGGY | 海兵C, lado do Buggy (só a parte aberta) | 29/11/2026 | guia do oponente + estatística | idem; tem dois erros de texto de carta | https://note.com/onepi_kaiheic/n/n4fcece761a9e |
| JP-CS | 竜のしっぽ | ~26/11/2026 | partida de CS de loja, Robin contra Buggy | sem comentário útil | https://www.youtube.com/watch?v=e__lZqv3SpA |
| SHONEN | Shonen TCG ("Kai Tanaka", redação) | 30/10/2026, atualizado 21/11 | artigo com estatística | Limitless Play: 13, 18 e 17 listas com placar; simulação de mão de 100.000 jogos | https://www.shonentcg.com/blog/eb-05-nico-robin-deck-guide |
| ONEPIECEGG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneios | 68 listas, 298 partidas; mistura antes e depois do banimento | https://onepiece.gg/meta/eb05-010-nico-robin/ |
| GUMGUM | gumgum.gg (site de listas de fora, sem relação com este projeto) | 05 a 11/12/2026 | três listas de torneio presencial | top 8 do Regional de Montreal; 1º de 39 numa Flagship japonesa; top 4 do Championship de Singapura | https://gumgum.gg/one-piece/decklists/leader/EB05-010/nico-robin/OP18 |
| RED-1 | r/OnePieceTCG, "How strong is GY Robin currently and into op18" | ~10/11/2026 | fórum | nenhuma declarada | https://www.reddit.com/r/OnePieceTCG/comments/1xsr2rj/how_strong_is_gy_robin_currently_and_into_op18/ |
| RED-2 | r/OnePieceTCG, "GY Robin List" | ~09/11/2026 | fórum | três usuários dizem ter vencido evento de loja ou Heroines | https://www.reddit.com/r/OnePieceTCG/comments/1xrypi3/gy_robin_list/ |

Os nomes dos jogadores das listas do GUMGUM, do SHONEN e do ONEPIECEGG estão em `notas/stats.md`.

## Parte 1: por capítulo

### Lista

**O que confirmam.** O núcleo da nossa lista é o de todo mundo: 4 Nami de 5 e 4 Charlotte Pudding em todas as listas
lidas [SHONEN, ONEPIECEGG, TCGPORTAL, GUMGUM, KAIZOKU, CAPY, APOLLO, PECAN] (*várias fontes*). O Shanks de 10 está em
100% das listas do ONEPIECEGG e do TCGPORTAL, com 3 cópias como o mais comum [ONEPIECEGG, TCGPORTAL, APOLLO, CAPY]
(*várias fontes*). A Nico Olvia OP09-106 subiu de 3 para 13 de 18 listas do fim de outubro ao começo de novembro, e
está em 88% das 68 listas [SHONEN, ONEPIECEGG] (*duas fontes*). A Nico Robin OP18-031 entrou em 8 de 17 listas do
OP18 ainda antes de legal [SHONEN] (*uma fonte*), e está em duas das três listas presenciais pós-banimento [GUMGUM].
A lista de exemplo do ONEPIECEGG (2º de 71 na ChinoizeCup #140, 24/11, antes do banimento) é a nossa média com 3
Lilith e 4 You'll Frighten Me... ♡ no lugar de 4 e 3: exatamente a "melhor lista" do nosso pacote [ONEPIECEGG].

**Onde as fontes de fora divergem da nossa média.**

- **Nico Robin de 6 com 4 cópias, não 3** [ONEPIECEGG, TCGPORTAL, GUMGUM, APOLLO, KAIZOKU, CAPY, BANDAI, PECAN]
  (*várias fontes*): 4 em 100% das 68 listas do ONEPIECEGG; média 4,0 nas 5 listas de top do TCGPORTAL; 4 nas três
  listas presenciais do GUMGUM. APOLLO: "ficaria surpreso se alguém não jogasse 4". Média das 13 primeiras listas do
  SHONEN: 3,69.
- **You'll Frighten Me... ♡ com 4** nas três listas presenciais do GUMGUM e na lista de exemplo do ONEPIECEGG (*duas
  fontes*). O TCGPORTAL dá média 2,0 nas listas japonesas e o KAIZOKU-18 joga 2: o número varia. O valor está no
  [Trigger] sem condição de Vida: "se vem na primeira Vida, não acho que dá para perder" [APOLLO]; o Counter "dá para
  jogar em volta" [APOLLO] (*uma fonte*).
- **Nojiko com 4** nas três listas do GUMGUM, em APOLLO, KAIZOKU, KAIZOKU-18 e CAPY (*várias fontes*); o mais comum
  no ONEPIECEGG é 3 (81% das listas), e no TCGPORTAL a média é 2,8. APOLLO quer 4 para ter sempre um corpo de
  [Trigger] e, contra Líder de 7000 ou 8000, a Nojiko na mesa (DON!! a mais) (*uma fonte*).
- **Trafalgar Law fora** nas três listas presenciais pós-banimento [GUMGUM] e na de Knoxville [APOLLO, que cortou
  por "cartas travadas demais" e porque o Borsalino já faz o papel e tem Counter]. A favor: CAPY joga 4 ("oito cópias
  de Robin": devolve um buscador e joga a Nami de novo), o TCGPORTAL dá 80% das listas com média 1,8, e o SHONEN
  registra a subida de 4 para 13 de 18 listas em novembro (*várias fontes dos dois lados*). É Slash: não é desvirado
  pelo Líder nem dá Vida no K.O. (pelo texto da carta; TCGPORTAL).
- **Megalo**: fora em duas das três listas do GUMGUM (Montreal e a Flagship japonesa), 4 na de Singapura; 3 é o mais
  comum no ONEPIECEGG (88% das listas). APOLLO o quer contra Rocks e para ter o que desvirar; com Crocodile &
  Mihawk (ST25-003) na mesa do Buggy ele vira só Counter [KAIZOKU, só visto em partida].
- **Baby 5**: fora em duas das três do GUMGUM; leitor do ONEPIECEGG diz que "a maioria corta a Baby 5 primeiro"
  (fórum). APOLLO joga 4 no lugar da Nico Olvia OP09-106: o +3000 no Líder "nunca foi necessário para ganhar", e o
  que importa é tirar cartas da mão do oponente (*uma fonte*). KAIZOKU-18 acha a Baby 5 talvez melhor que a Nami
  OP18-030 (*uma fonte*).
- **Borsalino**: o TCGPORTAL diz que não confirmou Borsalino em lista campeã japonesa (dado até 09/12); a lista 1ª de
  39 da Flagship japonesa de 11/12 tem 3, Singapura tem 4, Montreal 3 [GUMGUM]. CAPY o chama de "melhor carta impressa
  recentemente"; APOLLO joga 2 e diz que mais de 3 não precisa; PECAN o cortou com o pacote Big Mom (*várias fontes,
  divididas*). É Special com [Blocker]: não é desvirado e o K.O. não dá Vida [SHONEN, TCGPORTAL, KAIHEI-FRANKY]
  (*várias fontes*; pelo texto da carta).
- **Pacote Big Mom (Linlin)**: debate aberto desde o começo. A favor de mais Big Mom: KAIZOKU (4 Linlin, Oven,
  Daifuku; "não é obrigatório"), PROS ("ir ao extremo", lista com Linlin e corpos de 4000), RED-1 (pouca Big Mom como
  reserva). Contra: RED-1 ("vai contra o kit da Líder"), SHONEN (construiria a versão Lilith; Big Mom para loja "cheia
  de campos de 7000"), KAIZOKU-18 (tirou a Linlin no OP18), PECAN e RED-2 (3 Linlin é demais). As listas presenciais
  pós-banimento usam 1 Linlin (Montreal, Singapura) ou nenhuma (Flagship japonesa) [GUMGUM] (*várias fontes*). A nossa
  média (1 Linlin) bate com elas.
- **Atlas ou Lilith**: SHONEN simula 100.000 mãos: Robin de 6 e Nami juntas no primeiro turno de 6 DON!! em 69,8%
  (começando) e 63,5% (em segundo) com a lista Lilith, contra 57,5% e 53,0% com a Big Mom (*uma fonte, simulação*).
  KAIZOKU: o Atlas acha o Megalo, a Lilith acha os Eventos e o Sweet 3 Generals; "argumento dos dois lados". A Nami
  OP18-030 e a Robin OP18-031 não têm [Trigger]: só o Atlas as busca [KAIZOKU-18, APOLLO] (*duas fontes*; pelo texto
  da carta).
- **Variantes campeãs pós-banimento** [GUMGUM] (*uma fonte*, listas sem comentário):
  - top 8 do Regional de Montreal (11/12): sem Megalo e sem Law, −1 Lilith; +1 Nojiko, Baby 5, Borsalino, Robin de 6
    e You'll Frighten Me;
  - 1ª de 39 na Flagship japonesa (11/12): sem Shanks, Linlin, Megalo, Baby 5 e Law; com 2 Silvers Rayleigh
    (OP14-108), 2 I Know You're Strong... (OP13-040), 1 Brook (OP15-032), 4 Sweet 3 Generals, 4 Atlas, 4 Nojiko: uma
    lista sem nenhum custo 10;
  - top 4 do Championship de Singapura (05/12): sem Nico Olvia OP09-106, Baby 5, Robin OP18-031 e Law; com 4
    Professor Clover (OP09-102), 4 Megalo, 4 Borsalino, 4 Sweet 3 Generals.
- **Tech citada** (texto conferido):
  - Silvers Rayleigh OP14-108: 3 em Knoxville [APOLLO], 3 em CAPY, 4 em duas listas campeãs japonesas [TCGPORTAL], 2
    na Flagship de 11/12 [GUMGUM]. Ao entrar, com Líder de duas cores e o oponente com 3 de Vida ou menos, K.O. num
    Personagem de poder-base 7000 ou menos; o [Trigger] faz o mesmo (pelo texto da carta). Contra Luffy
    Vermelho/Verde e "Elbaf" [APOLLO, CAPY, KAIZOKU] (*várias fontes*).
  - Professor Clover OP09-102: Counter +2000; com Líder Nico Robin olha 3 e pega uma carta com [Trigger]
    [TCGPORTAL, GUMGUM, CAPY] (*várias fontes*).
  - Nico Olvia EB05-056 (já sugestão da revisão): "mini Pudding", Counter +2000, o [Trigger] a joga [CAPY, PECAN,
    KAIZOKU, TCGPORTAL] (*várias fontes*).
  - Luffy de 9 OP18-118 (já sugestão da revisão): APOLLO trocaria a Linlin por ele, "parar um ataque e desvirar 3
    DON!!" nos confrontos ruins (*uma fonte*, em teste).
  - Marshall.D.Teach OP16-119: 3 a 4 em duas listas campeãs de Flagship [TCGPORTAL]; KAIZOKU não gosta (carta morta
    na mão); RED-1 o põe no turno de 8 (*várias fontes, divididas*).
  - Nami OP18-030 (custo 4, 6000, Counter +2000, Wisdom; −2000 se estiver virada no turno do oponente): PECAN e
    KAIZOKU-18 jogam 4, sem certeza de que é boa (*duas fontes*, mesmo período).
  - I Know You're Strong... OP13-040 (BANDAI 3, Flagship japonesa 2) e Camie EB05-012 (BANDAI 4) (*duas fontes*).
  - Humandrill ST12-004, Charlotte Oven OP17-102 (Special: não dá Vida), Nico Robin de 7 EB03-055 [TCGPORTAL, APOLLO,
    NOBLE] (*uma fonte cada*).

### Quem começa e mulligan

- **Ir em segundo** confirma a revisão [TCGPORTAL, CAPY, SHONEN] (*várias fontes*). O motivo dado é o mesmo: em
  segundo, o turno 3 tem 6 DON!! e a Robin de 6 com a Nami sai no tempo; começando, só no turno 4 [TCGPORTAL, SHONEN].
  CAPY começou uma vez no dia, na final, e "não foi ruim". Indo primeiro, o TCGPORTAL manda gastar os primeiros turnos
  em busca e só jogar Robin + Nami com as duas na mão; no turno de 3 DON!!, Nojiko + Lilith e o DON!! da Nojiko no
  Líder para bater com 6000 (*uma fonte*). Estatística: KAIZOKU (50% começando, 50% em segundo, sem amostra);
  KAIHEI-FRANKY (ranqueada OPTCGMeta, 4.172 jogos: 47,6% começando, 47,8% em segundo) (*duas fontes*: não há vantagem
  medida). Nosso pacote: 6-5 em segundo, 1-2 começando.
- **Exceção contra o Buggy** (diverge da revisão, que não deu exceção): APOLLO "quer começar se ganhar no dado", e a
  diferença é grande; TCGPORTAL: "indo primeiro e saindo na frente, empata ou melhor; indo segundo, cuidado redobrado"
  (*duas fontes*, uma com resultado presencial).
- **Mulligan**: as fontes ficam com a mão que tem buscador (Atlas ou Lilith) acima de tudo [TCGPORTAL, SHONEN, CAPY,
  KAIZOKU] (*várias fontes*). TCGPORTAL: ideal se vier junto Robin de 6 ou Nami; devolver mão sem nenhuma busca, ou
  só com cartas grandes. SHONEN: mantém mão com Atlas, Lilith ou Robin de 6. KAIZOKU: Pudding (melhor começo) e os
  buscadores. A revisão diz que as três cartas da mecânica são Pudding, Robin de 6 e Nami; o guia leu que a mão sem
  nenhuma das três se troca. As fontes ficariam com uma mão só de buscador (**diverge da leitura do guia**).
  KAIZOKU-18 trocou duas mãos e disse que devia ter ficado com a primeira: "eu sempre ganancio demais" (*só visto em
  partida*).

### Começo de jogo

- **Charlotte Pudding** é a melhor jogada cedo [BANDAI, KAIZOKU, APOLLO, TCGPORTAL] (*várias fontes*): aumenta a
  mão e ataca. APOLLO: mantenha a mão grande com a Pudding para achar Shanks e Linlin.
- **Atlas e Lilith** no turno de 1 ou 2 DON!! [KAIZOKU, TCGPORTAL, BANDAI] (*várias fontes*).
- **Gloriosa no turno de 4 DON!!** como alternativa à Pudding, para ter um atacante Wisdom [TCGPORTAL, KAIZOKU,
  APOLLO] (*várias fontes*). APOLLO: fora do turno de 4 ela só entra pela Robin de 6, "não é incrível".
- **Personagens leves ficam na mão como Counter** [TCGPORTAL] (*uma fonte*); contra Rocks, KAIZOKU guardou a Pudding
  como Counter (*só visto em partida*). Mas contra Rocks, APOLLO manda baixar o corpo em vez de atacar 5000 + 5000 com
  o buscador, para ter sempre alguém na mesa (*uma fonte*).

### Meio de jogo

- **O desvirar confere os 6000 na hora de ativar** [KAIZOKU, TCGPORTAL, SHONEN] (*várias fontes*; pelo texto da
  carta). Ordem: ataque com o Wisdom, desvire pelo Líder, **só então** ponha o DON!! (da Nojiko ou da área de custo) e
  ataque de novo; se o DON!! vier antes, o Personagem passa de 6000 e não desvira [TCGPORTAL, SHONEN]. Um de 8000 que
  o oponente baixou a 6000 desvira [KAIZOKU]. KAIZOKU-18: jogue a Nami antes, para ter o DON!! virado para o Líder
  (*só visto em partida*).
- **Robin de 6 e Nami no turno de 6 DON!!** [BANDAI, KAIZOKU, CAPY, APOLLO, TCGPORTAL, SHONEN] (*várias fontes*).
  Sem a Robin, a Nami sozinha: melhor ganhar Vida e mesa do que travar [TCGPORTAL]. A Robin também pode trazer
  Gloriosa, Pudding ou Megalo; não traz Rayleigh, Borsalino, Baby 5 nem Law, que não são Wisdom [CAPY] (pelo texto
  da carta). BANDAI: os melhores alvos da Robin são a Nami e a Gloriosa.
- **Nami e Robin de 6 só fazem o "ao entrar" no seu turno**: a Nami que sai pelo [Trigger] no turno do oponente não
  cura [KAIZOKU, TCGPORTAL, NOBLE] (*várias fontes*; pelo texto da carta: "[Your Turn] [On Play]"). O mesmo vale
  para o Sweet 3 Generals [TCGPORTAL].
- **Law**: devolve a Nami para curar de novo, ou a Pudding para comprar de novo; o Personagem entra virado [KAIZOKU,
  KAIZOKU-18, CAPY, TCGPORTAL] (*várias fontes*). Megalo trazido pelo Law entra virado e não usa o "ao entrar" (Q&A
  oficial citada pelo TCGPORTAL; pelo texto da carta, o efeito pede virar o próprio Megalo).
- **Sweet 3 Generals no turno de 8 DON!!** [KAIZOKU, APOLLO, KAIZOKU-18] (*várias fontes*). KAIZOKU chama de "o turno
  mais importante": com o campo do oponente virado, limpa a mesa; "você normalmente ganha se toma o controle do campo".
  TCGPORTAL: tire a força primeiro, ataque depois. Ressalva: sem Personagem virado do oponente, ele rende pouco, e
  falta ao deck um atacante de 8 DON!! que não dependa dele [KAIZOKU-18] (*uma fonte*).
- **Desvirar para defender** (acréscimo à revisão, que diz "na maior parte das vezes para atacar de novo"): PECAN
  desvira um de dois corpos virados para que o oponente não mate os dois; KAIZOKU, contra Rocks, tenta "ter só uma
  coisa virada por vez" (*duas fontes*, simulador). Base de regra: a cura do Líder é uma vez por turno, e dois K.O.
  no mesmo turno dão 1 Vida só [TCGPORTAL, KAIHEI-FRANKY] (*duas fontes*; pelo texto da carta). O KAIHEI-FRANKY
  ensina o Franky a matar dois Wisdom no mesmo turno.
- **Ordem com a Linlin**: no turno da Linlin, Pudding e Sweet 3 Generals viram 8000 de base e saem do alcance do
  desvirar; use o desvirar num Wisdom que não ganhou poder [TCGPORTAL, KAIZOKU] (*duas fontes*). O KAIHEI-BUGGY mostra
  a linha "ataca com a Pudding, desvira pelo Líder, joga a Linlin, e o segundo ataque sai com 8000" (*uma fonte*;
  pelo texto da carta, funciona: os 6000 são conferidos ao desvirar).

### Fim de jogo

- **Shanks de 10 é o fecho** [BANDAI, KAIZOKU, CAPY, APOLLO, PECAN, KAIZOKU-18, RED-1, RED-2] (*várias fontes*). BANDAI:
  o Líder ataca em sequência, mas [Blocker] de mais de 6000 atrapalha, e o Shanks passa por eles. Os 2 DON!!
  desvirados vão para o You'll Frighten Me ou para um ataque maior [KAIZOKU, CAPY]. "Linlin no Shanks" ou "Shanks no
  Shanks" nos jogos longos [APOLLO]. CAPY venceu dois jogos do dia com o Shanks; com 3 cópias, "porque você compra
  muito".
- **Nico Olvia OP09-106 no turno do Shanks**: Shanks vira os [Blocker], os 2 DON!! vão para o Líder com +3000 e o
  Líder ataca com 11000 ao lado do Shanks de 12000; "pega as pessoas de surpresa" [PECAN] (*uma fonte*). KAIZOKU: o
  +3000 na Robin de 6 tem de vir depois do desvirar se ela vai atacar duas vezes (pelo texto da carta, a Olvia só dá
  poder ao Líder Nico Robin; a frase do KAIZOKU não bate com o texto).
- **Linlin**: escolha entre curar e tirar a última Vida do oponente para a mão dele, para ele ter de defender todo
  ataque dali em diante [KAIZOKU, APOLLO, RED-2] (*várias fontes*).
- **Fechar**: ataques duplos de Wisdom primeiro para gastar o Counter do oponente, o ataque grande por último
  [TCGPORTAL] (*uma fonte*). Deixar o oponente com pouca mão e fechar com Shanks [PECAN, KAIZOKU-18, APOLLO]: "quando o
  Buggy fica sem cartas na mão, o deck não faz nada" (*várias fontes*).

### Ataque

- **Agressivo desde cedo** [BANDAI, APOLLO, RED-1] (*várias fontes*): vários ataques de 5000 a 6000 nos turnos 3 e 4,
  quando os outros decks ainda não ligaram (RED-1). BANDAI: "dá para atacar com agressividade sem se preocupar com os
  Personagens virados serem atacados", porque o K.O. de Wisdom cura.
- **Controlar o campo** (confirma a revisão, que condiciona ao oponente não ter poder muito alto): contra Luffy
  Vermelho/Verde e Rocks, controlar o campo e bater nos Personagens [APOLLO, KAIZOKU] (*duas fontes*); contra Kaido
  Roxo, "o rosto é o lugar" (ataque o Líder) [APOLLO]; contra Luffy Verde/Azul com mão de ~20 cartas, KAIZOKU foi no
  campo (*só visto em partida*). PECAN: "curar é ótimo, mas se você não tem Personagens, as coisas vão mal muito
  rápido".
- **Atacar com a Gloriosa** em vez de deixá-la de pé: "se matam, eu curo" [KAIZOKU-18, admite erro] (*só visto em
  partida*).

### Defesa e [Trigger]

- **Com quanta Vida começar a defender** (o ponto mais forte contra a revisão). A revisão: com 4 ou mais, deixe passar;
  guarde o Counter até 3 e defenda a partir daí. As fontes também deixam passar com a Vida alta, mas vão além:
  - SHONEN: "fique em 3 de Vida de propósito", porque Borsalino, o [Trigger] da Nami e o You'll Frighten Me pedem 2 ou
    menos, e a Nami e o Líder repõem (artigo de redação);
  - CAPY: toma Vida "com bastante liberdade" no começo; "3 ou 2 de Vida é provavelmente o ponto ideal" (jogador 8-0);
  - BANDAI e TCGPORTAL: com 3 de Vida ou menos, aceitar o ataque de propósito para ligar os [Trigger] e refazer a
    mesa é estratégia válida;
  - KAIZOKU-18: "nós sempre tomamos, até 2, normalmente"; KAIZOKU tomou dano de propósito para chegar a 2 e poder usar
    o You'll Frighten Me (*só visto em partida*).
  (*várias fontes*). O ponto em comum: as fontes descem de propósito a 3 ou 2, e a revisão começa a defender em 3.
- **O K.O. que dá Vida** confirma a revisão [BANDAI, CAPY, SHONEN, RED-1] (*várias fontes*): o oponente é incentivado
  a atacar o seu campo, e cada K.O. de Wisdom sem [Blocker] cura, uma vez por turno. Por isso decks como o Franky e
  o Enel Roxo **não matam** os seus Personagens e batem só no Líder [KAIHEI-FRANKY, KAIZOKU-18] (*duas fontes*).
- **Gloriosa**: ao descartá-la em vez de tomar dano, não é K.O. e não cura [SHONEN, TCGPORTAL, KAIZOKU] (*várias
  fontes*). Q&A oficial: salva mesmo com 0 de Vida e absorve os dois danos de um [Double Attack] de uma vez
  [TCGPORTAL]. Quando usar: KAIZOKU, só no fim de jogo, quando vai morrer; CAPY nunca precisou; PECAN, "é
  praticamente duas Vidas"; KAIHEI-BUGGY, do lado do Buggy, diz que ela empurra o letal em um turno (*várias fontes*).
- **Counter previsível**: a lista não tem carta de Counter +3000 (fora o Evento OP13-040 de algumas listas); um ataque
  de 7000 custa 2 cartas [KAIHEI-FRANKY] (*uma fonte*). Contra muitos ataques, a mão some rápido [TCGPORTAL].
- **Blocker**: o Borsalino é o único fixo e morre sem dar Vida; o Law só com 1 de Vida ou menos [TCGPORTAL,
  KAIHEI-FRANKY, CAPY] (*várias fontes*).
- **[Trigger]**: confirmam que depende da condição (revisão). Acréscimos:
  - You'll Frighten Me: o [Trigger] não tem condição de Vida [APOLLO, KAIZOKU] (*duas fontes*; pelo texto da carta);
    o Counter dele pede 2 de Vida ou menos e só para um Personagem **ativo** do oponente (pelo texto da carta);
  - Gloriosa: "o melhor [Trigger] que existe, compra 2 descarta 1, conserta a mão" [KAIZOKU-18, CAPY] (*duas fontes*);
  - Nojiko pelo [Trigger] joga a Pudding ("não perdemos carta"), a Gloriosa ou o Rayleigh [APOLLO, KAIZOKU-18] (*duas
    fontes*);
  - Robin de 6: o [Trigger] (virar um Personagem de custo 6 ou menos) "apareceu bastante" [APOLLO]; virar um
    Personagem que o oponente acabou de desvirar corta o segundo ataque dele [KAIHEI-FRANKY] (*duas fontes*);
  - a Nami que sai pelo [Trigger] não cura; NOBLE preferiu ter o 6000 na mesa a guardar a carta (*só visto em
    partida*);
  - a You're the One Who Should Disappear. (OP06-115), de algumas listas antigas, só tem [Trigger] com 0 de Vida
    [TCGPORTAL; o KAIHEI-BUGGY erra] (pelo texto da carta).
- **Vida que vai para o lixo não é dano** e não liga [Trigger]: Rob Lucci OP18-113 e Jabra OP18-103 do Spandam
  [TCGPORTAL] (*uma fonte*; pelo texto da carta).

### Descarte

- **Guarde uma carta com [Trigger] para a Pudding**; não use a última como Counter se a Pudding está na mão [SHONEN]
  (*uma fonte*).
- **O que descartar para a Pudding**: não a Nami nem a Robin de 6; sai a segunda Pudding ou a Linlin repetida [PECAN]
  (*só visto em partida*). Com dois Shanks na mão, descarte um, "só preciso de uma cópia" [KAIZOKU] (*só visto em
  partida*).
- A Gloriosa e a Nico Olvia EB05-056 pelo [Trigger] filtram a mão e as cartas travadas [CAPY, KAIZOKU-18] (*duas
  fontes*).

### Erros e regras

- Os 6000 do desvirar conferidos na hora de ativar; DON!! depois do desvirar [KAIZOKU, TCGPORTAL, SHONEN].
- Nami, Robin de 6 e Sweet 3 Generals: "ao entrar" só no seu turno [KAIZOKU, TCGPORTAL].
- Gloriosa não é K.O. e não cura; Borsalino, Baby 5, Law, Sweet 3 Generals, Shanks, Linlin e Rayleigh não são Wisdom
  [SHONEN, TCGPORTAL, KAIHEI-FRANKY] (pelo texto da carta, atributo conferido).
- Wisdom com [Blocker] anulado por efeito cura ao sofrer K.O. (Q&A oficial citada pelo TCGPORTAL).
- Cura uma vez por turno; não lote a mesa contra remoção em massa [TCGPORTAL].
- **Fraquezas** [TCGPORTAL, PROS, KAIZOKU, KAIZOKU-18, SHONEN] (*várias fontes*): remoção que não é K.O. (fundo do
  deck, mão, virar); redução de poder no turno, que o desvirar não desfaz; Líder de 7000 de base ou que se aumenta,
  porque o primeiro ataque tem de ser de 6000 (KAIZOKU: "anula na prática a habilidade"). Resposta: Nojiko ou Nico
  Olvia OP09-106 no Líder [TCGPORTAL, APOLLO], Linlin com 8000 [PROS, SHONEN].

## Parte 2: por confronto

Os nossos números são da tabela do guia (fila `LWS1BillionBounty`). A maioria dos números de fora é de antes do
banimento de 27/11 ou do formato anterior.

### Enel OP15-058 (nosso: 63% em 170, favorável)

- **Fora**: APOLLO "Enel Roxo: este deck esmaga"; KAIZOKU lista Enel Roxo entre os favoráveis (estatística sem
  amostra); KAIZOKU-18 venceu uma partida (*várias fontes*, sem amostra). Confirma.
- **O que ele faz**: "nunca vai matar seus Personagens porque não quer te curar"; faz dois ataques grandes até o fim
  de jogo; o Law dele vira 9000 a 10000 [KAIZOKU-18] (*só visto em partida*).
- **Plano**: matar de fome (tirar cartas da mão) e não baixar a Nojiko, que morre fácil [KAIZOKU-18]; contra
  [Blocker], Shanks [APOLLO] (*duas fontes*). O Enel Amarelo (OP05-098, outro Líder) é favorável para APOLLO e empate
  para o RED-1.

### Buggy OP09-042 (nosso: 57% em 236, favorável)

- **Fora**: KAIHEI-BUGGY, do lado do Buggy, cita 58% para a Robin em 371 jogos (OPTCGMeta, até 27/11) e chama o
  confronto de desfavorável para ele (*uma fonte, com amostra*; bate com o nosso). APOLLO: "super favorável se souber
  jogar", ganhou duas em Knoxville (formato anterior). TCGPORTAL: perto de 50/50. KAIZOKU: "à frente"; KAIZOKU-18:
  "acho que o Buggy é meu único problema do topo do meta" (*várias fontes, divididas*). RED-1: um jogador de Buggy
  perdeu para os dois últimos Robin com Shanks.
- **O que ele faz**: o Buggy de 10 (OP09-051) e a Gravity Blade Raging Tiger (OP06-058) mandam para o fundo do deck,
  que não cura nem é K.O. [KAIHEI-BUGGY, TCGPORTAL] (*duas fontes*; pelo texto da carta). O Mr.3 (Galdino) OP16-056
  impede um Personagem de custo 9 ou menos de atacar, usado depois de você descer Robin + Nami [TCGPORTAL]. O
  Crocodile & Mihawk (ST25-003) deixa o Megalo inútil [KAIZOKU, só visto em partida]. O jogador de Buggy conta o jogo
  "por quantas vezes ativou a cura" e teme You'll Frighten Me e Gloriosa no fim [KAIHEI-BUGGY].
- **Plano**: começar se ganhar o dado [APOLLO; TCGPORTAL] (*duas fontes*, contra a revisão). Ir largo rápido, "pé no
  acelerador", não deixar o campo num estado em que seja limpo; Sweet 3 Generals tira cartas da mão ou o campo para ele
  não descer os de custo 10 por 5 DON!! [APOLLO]. KAIZOKU matou a Alvida (EB05-021) com Sweet 3 Generals e ataques de
  6000 e fechou com Shanks (*só visto em partida*). Robin OP18-031 protege da remoção no turno dele [APOLLO, PECAN]
  (*duas fontes*; pelo texto da carta, ela se desvira no fim do seu turno e chega ativa ao turno dele).

### Law OP14-001 (nosso: 54% em 89, levemente favorável)

Nenhuma fonte de fora comenta.

### Spandam OP18-079 (nosso: 54% em 102, levemente favorável)

- **Fora**: ONEPIECEGG 67% em 18 partidas (*uma fonte*, amostra pequena).
- **O que ele faz**: Rob Lucci OP18-113 joga fora a Vida do topo ao entrar e ao sofrer K.O., e entra logo depois que
  você cura; Jabra OP18-103 faz o mesmo ao sofrer K.O.; jogar Vida fora não é dano, não liga [Trigger] [TCGPORTAL]
  (*uma fonte*; pelo texto da carta). A remoção dele sai dos [Trigger] no seu turno, então a Robin OP18-031 (que só
  protege no turno do oponente) não ajuda [PECAN] (*uma fonte*; pelo texto da carta).
- **Plano**: as fontes não dão plano. O guia do Spandam (piloto de 12/12) registra o lado de lá.

### Franky OP18-021 (nosso: 53% em 100, levemente favorável)

- **Fora**: KAIHEI-FRANKY, OPTCGMeta em 04/12: a Robin faz 52,8% em 481 jogos (página do Franky) e 51,5% em 134
  (página da Robin), "dentro do empate" (*uma fonte, com amostra*; bate com o nosso). PECAN venceu uma partida.
- **O que ele faz**: não mata os seus Personagens; bate só no Líder com 7000 ou mais para acabar com a mão e a Vida
  antes dos custo 10; se mata, mata dois Wisdom no mesmo turno. O Franky OP18-034 vira e o Zoro & Sogeking OP18-027
  impede de virar tudo seu de custo 6 ou menos; só Shanks e Linlin escapam. Ele conta a sua Vida pelos curadores que
  restam [KAIHEI-FRANKY] (*uma fonte*). PECAN: o Franky "só vira coisas", então a Robin OP18-031 rende pouco (*só
  visto em partida*).
- **Plano**: os 6000 são o número ruim para ele: Líder 5000 sem Counter de 2000 na mão precisa de duas cartas de 1000
  ou de um Stage de +3000, e gastar o Stage na defesa trava o motor dele [KAIHEI-FRANKY] (*uma fonte*). O [Trigger]
  da Robin de 6 corta o segundo ataque do Luffy EB02-061 dele.

### Rocks.D.Xebec OP17-039 (nosso: 52% em 301, equilibrado)

- **Fora**: SHONEN 10-8 em duas janelas (26/10 a 10/11 e 12 a 19/11), depois de 1-4 nas primeiras listas; TCGPORTAL
  levemente favorável (saldo positivo em torneios online de fora); APOLLO jogável, depende de habilidade; KAIZOKU
  desfavorável (estatística da semana, formato anterior) (*várias fontes*; ficam perto do nosso equilibrado).
- **O que ele faz**: a Miss Buckingham Stussy (OP17-054) impede dois dos seus 6000 de atacar; o Shiki (OP17-048) tira
  3000 e o efeito fica depois do desvirar [KAIZOKU] (pelo texto da carta). A Gloriosa dele manda Personagem para o
  fundo do deck [APOLLO, KAIZOKU-18]. Linlin e Newgate dele pedem duas cartas de Counter cada [APOLLO].
- **Plano**: Sweet 3 Generals é "provavelmente a carta número um contra Rocks" [APOLLO]; pegar o oponente cedo com
  5000/5000 ou 6000/6000 antes de ele ter Counter, mas baixar o corpo em vez de atacar com o buscador, para ter
  sempre alguém na mesa [APOLLO]; Megalo é importante [APOLLO]; ter só uma coisa virada por vez e guardar Counter
  [KAIZOKU, só visto em partida]; Shanks com 10 DON!! para controlar o campo [APOLLO, KAIZOKU, KAIZOKU-18] (*várias
  fontes*); Law devolve a Pudding para comprar de novo [KAIZOKU-18].

### Espelho (nosso: 50% em 104)

KAIZOKU: "à frente" no espelho (estatística sem amostra). RED-1: a Linlin "só é boa no espelho" (fórum).

### Luffy OP18-022 (nosso: 50% em 66, equilibrado)

Nenhuma fonte de fora identifica este Líder. As partidas contra "Luffy Verde/Azul" (KAIZOKU e KAIZOKU-18, ganharam
as duas com Shanks) não dão o número do Líder.

### Saint Gunko OP18-060 (nosso: 45% em 312, levemente desfavorável)

- **Fora**: SHONEN 5-15 em torneios online com cartas do OP18 antes de legais (12 a 19/11), o Líder que a Robin mais
  enfrentou; TCGPORTAL desfavorável (*duas fontes*, piores que o nosso). APOLLO "dá para vencer indo rápido" (teste);
  PECAN e KAIZOKU-18 venceram (simulador, uma partida cada).
- **O que ele faz**: reanima do lixo sem parar [TCGPORTAL, PECAN, KAIZOKU-18] (*várias fontes*). O Saint Killingham
  OP18-064 impede de atacar um Personagem de poder-base 7000 ou menos e um de 5000 ou menos (a Robin de 6 e a Pudding
  juntas) e volta do lixo ao sofrer K.O. [TCGPORTAL; pelo texto da carta]. Muitos [Blocker] [PECAN, APOLLO].
- **Plano**: fechar antes do ciclo de reanimação girar [TCGPORTAL, APOLLO] (*duas fontes*). Sweet 3 Generals "não é a
  jogada" [APOLLO, KAIZOKU-18] (*duas fontes*): ele tem efeitos de "ao sofrer K.O." e revive. Robin de 6 + Nami no
  turno de 6: o Killingham só trava um dos dois [APOLLO]. Shanks vira os [Blocker] [APOLLO, PECAN]. Linlin para tirar
  uma Vida quando não dá para atacar [APOLLO]. Busque primeiro a Robin OP18-031 [PECAN], mas o Killingham a trava e ela
  vira "um alvo a mais"; KAIZOKU-18 a trocou pelo Borsalino (*duas fontes, divididas*). Jogo longo; PECAN venceu com
  Shanks + Nico Olvia OP09-106 (12000 e 11000).

### Luffy ST10-002 (nosso: 31% em 202, desfavorável)

- **Fora**: KAIZOKU-18 avisa que o Luffy Vermelho/Roxo "vira 8000 de base, e a Robin basicamente não tem habilidade
  de Líder" (*uma fonte*). É a fraqueza dos Líderes que passam de 6000 [KAIZOKU, PROS, SHONEN, TCGPORTAL].
- **Plano**: Nojiko na mesa (DON!! a mais) ou o deck não faz ataques suficientes a tempo [APOLLO]; Linlin dá ataques
  de 8000 [PROS] (*duas fontes*). Confirma a revisão (segurar e fechar).

### Luffy & Ace ST30-001 (nosso: 30% em 70, desfavorável)

SHONEN: nas primeiras listas (19 a 22/10), Buggy, Luffy & Ace, Sabo e Rocks juntos deram 10-18 (*uma fonte*,
amostra pequena). Sem plano.

### Luffy OP13-001 (nosso: 30% em 187, desfavorável)

- **Fora**: ONEPIECEGG 20% em 10 partidas; KAIZOKU desfavorável (o mais jogado com o Rocks, formato anterior);
  APOLLO "um dos dois mais difíceis", perdeu dois "muito apertados" e ganhou um; SHONEN 8-6 contra "Luffy
  Vermelho/Verde" (26/10 a 10/11) (*várias fontes*). As fontes dizem "Luffy Vermelho/Verde"; pelo par com a Bonney e
  pelo texto do Líder (ver abaixo), é o OP13-001.
- **O que ele faz**: joga Law e Bonney, que ficam virados; o efeito do Líder dele não alcança a maioria deles
  [APOLLO] (pelo texto da carta: o +2000 é para o Líder ou Personagem Straw Hat Crew). A Bonney de 5 (EB05-001) tira
  1000 de quem tem 6000 ou mais [KAIZOKU]; o Shanks dele vira o seu campo [APOLLO].
- **Plano**: controlar o campo, virar tudo com Shanks e bater nos Personagens dele; Silvers Rayleigh tira ameaças
  antes; Sweet 3 Generals é uma das duas melhores cartas aqui [APOLLO] (*uma fonte, com resultado presencial*). Shanks
  com 10 DON!! para controlar o campo [APOLLO]. A revisão diz segurar o jogo com Vida, [Blocker] e remoção até o gás
  dele acabar e só então fechar: APOLLO concorda no controle, mas o plano dele é de mesa, não de Vida.

### Sabo OP13-004 (nosso: 25% em 73, desfavorável)

KAIZOKU: desfavorável, porque o Yamato dele chega a 7000 ou 8000 pela habilidade do Líder (estatística sem amostra).
APOLLO: difícil, Líder que vira 8000. SHONEN: dentro do 10-18 das primeiras listas. RED-2: um usuário diz ter vencido
Sabo (*várias fontes*; confirmam o desfavorável). Plano: o mesmo dos Líderes de 7000 ou mais (Nojiko, Linlin).

### Ms. All Sunday OP18-041 (nosso: 22% em 51, desfavorável)

Nenhuma fonte de fora comenta.

### Outros Líderes citados

- **Kaido Roxo** [Líder não identificado]: APOLLO "provavelmente um dos melhores": [Blocker] grandes, dois Queen param
  ataques; ataque o Líder, cure quando puder, ele trava; Linlin deixa a Pudding com 8000; fecha com Shanks. KAIZOKU
  venceu jogando agressivo e sem usar a proteção da Gloriosa (*duas fontes*).
- **Nami Azul/Amarela** [Líder não identificado]: "provavelmente o confronto mais impossível que temos" (RED-2);
  difícil para APOLLO (*duas fontes*, uma de fórum).
- **Karoo OP18-001**: NOBLE perdeu; os Personagens Animal e Alabasta dele ganham [Rush] e +1000 e chegam a 7000
  (*só visto em partida*; pelo texto da carta).
- **Nico Robin Roxa/Amarela OP09-062**: 2-0 nas primeiras listas (SHONEN).
- **Teach Preto/Amarelo, Boa Hancock, Rosinante, Luffy de Alabasta**: favoráveis na estatística da semana do
  KAIZOKU (sem amostra). Nosso pacote: 0-1 contra Marshall.D.Teach.
- **Bonney Vermelha/Amarela** [Líder não identificado]: difícil, "mas dá para segurar" (RED-2).
- **Zoro e Vivi** [Líderes não identificados]: PECAN venceu; contra a Vivi usou Sweet 3 Generals para tirar cartas
  da mão (*só visto em partida*).
- **Big Mom de outros decks**: vai bem (RED-2, um usuário com 1 evento vencido).

## O que os números gerais de fora dizem

- ONEPIECEGG (30 dias até 14/12, antes e depois do banimento): 48% em 298 partidas de 68 listas, 6,3% de presença.
- KAIHEI-FRANKY (OPTCGMeta, 04/12): ranqueada 47,7% em 4.172 jogos; 6,4% de uso em torneio pós-banimento.
- KAIHEI-BUGGY (OPTCGMeta, até 14/11): ranqueada 50,5% em 5.688 jogos.
- SHONEN (Limitless): 26-28-3 nas primeiras 13 listas; 45-37-1 nas 18 do EB-05; 41-45-1 nas 17 do OP18 pré-legal.
- TCGPORTAL: Tier 4 no Japão, 4,9% de uso, 7º Líder; PROS: Tier 2,5 no começo de novembro.
- Resultados presenciais pós-banimento citados: 3º no Regional de Utrecht (1.024 jogadores), 9º em Alicante
  (1.536), 3º no Championship de Singapura, top 8 em Montreal, 1º de 39 numa Flagship japonesa [ONEPIECEGG, GUMGUM].
