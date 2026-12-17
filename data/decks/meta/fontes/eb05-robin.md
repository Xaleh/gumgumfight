# Nico Robin Verde/Amarelo (EB05): a lista e como jogar

**A Robin é um deck de Vida e [Trigger]: a Charlotte Pudding compra, a Nico Robin de 6 joga a Nami de 5 junto, e a
Nami põe carta na Vida.** O Líder (5000 de poder, 4 de Vida, atributo Wisdom) ganha 1 de Vida quando um Personagem
Wisdom sem [Blocker] sofre K.O. e desvira um Wisdom de 6000 ou menos para atacar de novo. Quase toda a lista tem
[Trigger] (39 de 50 cartas). O deck aguenta o jogo longo e fecha com o Shanks de 10.

> **Revisado pelo dono do projeto em 16/12/2026** (rascunho de 14/12/2026; a primeira revisão é de 11/12/2026). Em
> 14/12/2026 o guia ganhou uma pesquisa externa, no método do piloto do Spandam: 17 fontes (vídeos de lista com
> partidas, duas entrevistas com jogadores de torneio presencial, a receita oficial da Bandai, artigos japoneses,
> dois deles escritos do lado do oponente, três sites de estatística e listas e dois tópicos de fórum), com a tabela
> em "Fontes externas", no fim, e o material em `docs/pesquisa-externa/eb05-robin/`. Quase todas são de antes do
> banimento de 27/11, e boa parte do formato anterior, sem as cartas do OP18. Como ler as marcas: **(revisão)** é
> decisão do dono do projeto (a seção "Revisão", no fim, diz de qual das duas revisões); **(leitura)** é
> interpretação do rascunho que a revisão não comentou; **(externo: SIGLA)** é ponto que veio de fora, com a sigla da
> fonte, e nenhum deles foi jogado por nós; **(pelo texto da carta)** é dedução conferida no texto da carta, sem jogo
> por trás; **(em aberto)** é divergência entre as fontes e o guia que a revisão não comentou. Os números sem marca
> são os dos nossos torneios: pacote `2026-12-09` (torneios da semana), 14 jogos (7 vitórias) de 4 jogadores, em 14
> partidas gravadas, com 1408 decisões; os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. Todo número de
> fora leva a fonte e a amostra. A lista de referência mudou na segunda revisão (sem o Trafalgar Law, com 4 Nico
> Robin de 6): os números da amostra são de jogadores que usavam a lista anterior, com 2 Law. A lista
> (`eb05-robin.json`) e o perfil do bot (`eb05-robin.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo; contra o Buggy, comece.
- A Charlotte Pudding, a Nico Robin de 6 e a Nami de 5 são a mecânica do deck: são elas que seguram a mão. A mão
  que só tem buscador (Atlas ou Lilith) também fica.
- Deixe a Vida descer até 2 e só então comece a defender, a não ser que o Personagem salvo faça diferença para
  achar o letal no turno seguinte. Personagem Wisdom sem [Blocker] que sofre K.O. vira Vida.
- O desvirar do Líder é, na maior parte das vezes, para atacar de novo, com a Nami de 5 ou a Nico Robin de 6; às
  vezes, para não perder todos os Personagens de uma vez. Ele confere os 6000 na hora: desvire primeiro e só depois
  ponha o DON!! no Personagem (pelo texto da carta).
- Aceite o [Trigger] só quando a condição dele está cumprida e ele faz diferença no momento.
- Contra os Luffy e o Sabo, segure o jogo com Vida, [Blocker] e remoção até o oponente ficar sem cartas, e só então
  ataque para fechar.

## Lista de referência (média das listas, sem o Trafalgar Law, com 4 Nico Robin de 6)

Média das 13 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 26: cada
lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso), com as trocas da segunda revisão. A coluna
"Melhor lista" é a de melhor colocação num torneio de 20 ou mais (FERIADÃO NA GRAND LINE · #10 3-2). A primeira
revisão aprovou a média como lista de referência; a segunda tirou os 2 Trafalgar Law para pôr a Nico Robin de 6
(revisão: "Tira Law pra colocar Robin"; "vamos seguir nos planos dos decks melhores do mundo"). A Robin de 6 vai a
4, como em todas as listas de fora; a vaga que sobra foi para o quarto You'll Frighten Me... ♡ **(leitura)**: as
três listas presenciais pós-banimento e a nossa melhor lista jogam 4, e a resposta não diz qual carta entra na
segunda vaga. É a lista do deck do meta.

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 3 | Atlas | EB05-050 | 1 | +1000 | 3,27 | 3 |
| 4 | Nico Olvia | OP09-106 | 1 | +2000 | 3,73 | 4 |
| 4 | Lilith | OP13-113 | 1 | +1000 | 3,46 | 3 |
| 3 | Nojiko | EB05-057 | 2 | +2000 | 3,23 | 3 |
| 4 | Charlotte Pudding | OP17-109 | 3 | +1000 | 3,85 | 4 |
| 2 | Megalo | EB04-018 | 4 | +2000 | 2 | 2 |
| 3 | Gloriosa | EB05-052 | 4 | não tem | 3,08 | 3 |
| 3 | Baby 5 | OP12-112 | 4 | +2000 | 2,38 | 3 |
| 3 | Nico Robin | OP18-031 | 4 | +1000 | 1,92 | 3 |
| 2 | Borsalino | EB04-058 | 5 | +1000 | 2,15 | 2 |
| 4 | Nami | EB05-055 | 5 | não tem | 4 | 4 |
| 4 | Nico Robin | EB05-016 | 6 | +1000 | 3,35 | 3 |
| 3 | Sweet 3 Generals | OP17-114 | 6 | +1000 | 2,27 | 3 |
| 3 | Shanks | OP17-022 | 10 | não tem | 2,73 | 3 |
| 1 | Charlotte Linlin | OP17-112 | 10 | não tem | 0,73 | 1 |
| 4 | You'll Frighten Me... ♡ | OP14-118 | 1 (Evento) | [Counter], sem poder | 2,73 | 4 |

Saíram da média (revisão): 2 Trafalgar Law (OP13-031, média 1,58; 2 na melhor lista).

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 5 (4), Charlotte Pudding (3,85), Nico Olvia OP09-106
  (3,73). Lá fora o núcleo é o mesmo: 4 Nami de 5 e 4 Pudding em todas as listas lidas, Shanks em todas, e a Nico
  Olvia OP09-106 em 88% das 68 listas de torneio (externo: ONEPIECEGG, SHONEN, TCGPORTAL, GUMGUM).
- **A média é quase a lista de melhor colocação**: a mesma, com 4 Lilith e 3 You'll Frighten Me... ♡ em vez de 3
  e 4. A lista de exemplo do ONEPIECEGG (2º de 71 numa ChinoizeCup online de 24/11, antes do banimento) é igual à
  nossa melhor lista (externo: ONEPIECEGG).
- **47 Personagens e 3 Eventos** (You'll Frighten Me... ♡), nenhum Estágio. 37 das 50 cartas têm [Trigger].
- **Cartas sugeridas, de gosto** (revisão): o **Luffy de 9** (OP18-118) e a **Nico Olvia EB05-056** ficam como
  sugestão, porque usar ou não depende muito de quem joga. O Luffy de 9 é de uma lista só (2 cópias, a do jogador de
  2-2 em #11), mas saiu 3 vezes com 9 e 10 DON!! na amostra. A Nico Olvia EB05-056 descarta uma carta com [Trigger]
  para comprar 2; a lista do jogador de 1-3 (#18) joga 4 dela no lugar da Lilith, e 2 Charlotte Linlin. Lá fora, a
  Nico Olvia EB05-056 é "uma mini Pudding" com Counter +2000, e o [Trigger] dela a joga (externo: CAPY, PECAN,
  KAIZOKU); o Luffy de 9 entraria no lugar da Linlin, para "parar um ataque e desvirar 3 DON!!" nos confrontos ruins
  (externo: APOLLO, em teste).
- **Onde as listas divergem**: Borsalino vai de 0 a 4 cópias, e Megalo de 0 a 3. Lá fora também: o TCGPORTAL não
  achou Borsalino em lista campeã japonesa até 09/12, mas a lista que venceu uma Flagship japonesa em 11/12 tem 3, e
  as de Montreal e Singapura têm 3 e 4 (externo: TCGPORTAL, GUMGUM). Megalo: 3 é o mais comum no ONEPIECEGG; duas das
  três listas presenciais pós-banimento não jogam nenhum (externo: ONEPIECEGG, GUMGUM).
- **Quatro Nico Robin de 6** (revisão): as fontes jogam 4, contra as 3 da nossa média: em 100% das 68 listas do
  ONEPIECEGG, média 4,0 nas cinco listas de top japonesas, 4 nas três listas presenciais pós-banimento; "ficaria
  surpreso se alguém não jogasse 4" (externo: ONEPIECEGG, TCGPORTAL, GUMGUM, APOLLO). As três listas presenciais
  pós-banimento também têm **4 You'll Frighten Me... ♡** e **4 Nojiko** (externo: GUMGUM); no ONEPIECEGG, o mais
  comum é 3 de cada, e no Japão a média de You'll Frighten Me... ♡ é 2,0 (externo: ONEPIECEGG, TCGPORTAL). A lista
  ficou com 4 You'll Frighten Me... ♡ e 3 Nojiko **(leitura)**; a quarta Nojiko é a troca mais próxima.
- **Trafalgar Law, agora variante** (revisão): saiu da lista. Nenhuma das três listas presenciais pós-banimento o
  joga, e o jogador de top 16 em Knoxville o tirou por deixar "cartas travadas demais": o Borsalino faz o papel e tem
  Counter (externo: GUMGUM, APOLLO). Quem quiser o Law: um jogador 8-0 em dois torneios de loja joga 4, "oito cópias
  de Robin", e ele está em 80% das listas de top japonesas, com média 1,8 (externo: CAPY, TCGPORTAL). A revisão
  preferiu seguir as listas pós-banimento.
- **O pacote Big Mom** (Charlotte Linlin, que deixa Pudding e Sweet 3 Generals com 8000 no seu turno) divide as
  fontes desde o lançamento; as listas presenciais pós-banimento usam 1 Linlin ou nenhuma, como a nossa média
  (externo: KAIZOKU, PROS, SHONEN, RED-1, RED-2, GUMGUM).
- **Atlas ou Lilith**: numa simulação de 100.000 mãos, a lista com 4 Lilith tem a Robin de 6 e a Nami juntas no
  primeiro turno de 6 DON!! em 63,5% a 69,8% das vezes, contra 53,0% a 57,5% da lista Big Mom (externo: SHONEN). A
  Nico Robin OP18-031 não tem [Trigger]: só o Atlas a busca (pelo texto da carta; externo: APOLLO, KAIZOKU-18).
- **Ficaram de fora** (média pesada de cópias): Silvers Rayleigh OP14-108 (0,73), Nico Olvia EB05-056 (0,46),
  Electrical Luna OP08-036 (0,31), Nico Robin P-111 (0,31), Mr.3(Galdino) ST30-014 (0,31), Nami EB03-053
  (0,15), Charlotte Praline EB05-053 (0,15), You Can Be My Samurai!! OP01-055 (0,15), Marshall.D.Teach OP16-119
  (0,15), Monkey.D.Luffy OP18-118 (0,15).
- **Composição de Counter** do pacote: 74% do deck serve de Counter e 41% é de 2000 ou mais.

**Variantes campeãs de fora**, depois do banimento de 27/11 (listas publicadas, sem comentário do jogador; externo:
GUMGUM):

- **Top 8 do Regional de Montreal (11/12/2026)**: a nossa média sem Megalo e sem Trafalgar Law, com 1 Lilith a
  menos e 1 a mais de Nojiko, Baby 5, Borsalino, Nico Robin de 6 e You'll Frighten Me... ♡.
- **1º de 39 numa Flagship japonesa (11/12/2026)**: sem Shanks, Charlotte Linlin, Megalo, Baby 5 e Law; com 2 Silvers
  Rayleigh, 2 I Know You're Strong... So I'll Go All Out from the Very Start!!! (OP13-040), 1 Brook (OP15-032) e 4
  de Sweet 3 Generals, Atlas e Nojiko. Não tem nenhum custo 10: o topo é o Sweet 3 Generals e a Robin de 6.
- **Top 4 do Championship de Singapura (05/12/2026)**: sem Nico Olvia OP09-106, Baby 5, Nico Robin OP18-031 e Law;
  com 4 Professor Clover (OP09-102), 4 Megalo, 4 Borsalino e 4 Sweet 3 Generals.

**Tech por confronto** (cartas de fora da lista que as fontes usam; texto conferido na nossa base):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Silvers Rayleigh | OP14-108 | Ao entrar e pelo [Trigger], com o oponente em 3 de Vida ou menos, K.O. num Personagem de poder-base 7000 ou menos. É Slash: o Líder não o desvira e o K.O. dele não dá Vida | Luffy OP13-001, Rocks, decks de "Elbaf" | APOLLO, CAPY, KAIZOKU, TCGPORTAL, GUMGUM |
| Professor Clover | OP09-102 | Counter +2000; com Líder Nico Robin, olha 3 e pega uma carta com [Trigger]; o [Trigger] faz o mesmo | Geral: consistência | TCGPORTAL, GUMGUM (4 em Singapura), CAPY |
| Nico Olvia | EB05-056 | Descarta 1 carta com [Trigger] para comprar 2; Counter +2000; o [Trigger] a joga | Geral: filtra a mão (sugestão da revisão) | CAPY, PECAN, KAIZOKU, TCGPORTAL |
| Monkey.D.Luffy de 9 | OP18-118 | Desvira 3 DON!! e um Personagem do oponente não pode ser virado até o fim do turno seguinte dele | Confrontos ruins, no lugar da Linlin (sugestão da revisão) | APOLLO (em teste) |
| I Know You're Strong... | OP13-040 | [Main] por 2 DON!!: 2 Personagens virados do oponente de custo 7 ou menos não desviram; [Counter] +3000 no Líder | Geral: o único Counter de 3000 | BANDAI, GUMGUM (2 na Flagship japonesa) |
| Brook | OP15-032 | Ao entrar, vira uma carta do oponente; descartado, desvira um Personagem seu de custo-base 8 ou menos | Geral: mais um ataque | GUMGUM (1 na Flagship japonesa) |
| Marshall.D.Teach | OP16-119 | Ao entrar, olha 3 e põe 1 na Vida; o [Trigger] anula um Personagem e dá K.O. em custo 5 ou menos | Geral, no turno de 8 | TCGPORTAL (3 e 4 em duas listas de Flagship), RED-1; KAIZOKU não gosta |
| Nami | OP18-030 | Wisdom de 6000 por 4, Counter +2000; −2000 se estiver virada no turno do oponente. Não tem [Trigger] | Geral: mais um alvo da Robin de 6 | PECAN, KAIZOKU-18 (sem certeza) |
| Camie | EB05-012 | Wisdom de custo 3: ao entrar, vira um Personagem do oponente de custo 6 ou menos | Campo do oponente | BANDAI |

## Começo de jogo: a Pudding e as três cartas da mecânica

**Vá em segundo** (revisão). Os jogadores escolheram ir em segundo em 7 das 8 vezes em que a escolha foi deles. Em
segundo, 6-5; começando, 1-2. O pacote não traz o global separado por quem começa. As fontes concordam, pelo mesmo
motivo: em segundo, o turno 3 já tem 6 DON!! e a Robin de 6 com a Nami sai no tempo; começando, só no turno 4
(externo: TCGPORTAL, SHONEN, CAPY). Na ranqueada de fora não há vantagem medida: 47,6% começando e 47,8% em segundo,
em 4.172 jogos (externo: KAIHEI-FRANKY). **Contra o Buggy, comece** (revisão), como dizem o jogador de top 16 em
Knoxville, que ganhou duas vezes dele ("você quer começar se ganhar no dado"), e a wiki japonesa ("indo primeiro e
saindo na frente, empata ou melhor") (externo: APOLLO, TCGPORTAL). O global contra o Buggy é 57% em 236 jogos, sem
separar quem começa.

> **O que segura a mão.** A Charlotte Pudding, para comprar cartas, e a Nico Robin de 6, para jogar a Nami de 5
> junto e fazer Vida. As três são as cartas principais da mecânica do deck (revisão). A mão que só tem buscador
> (Atlas ou Lilith), sem nenhuma das três, também fica (revisão), como fazem as fontes de fora, que devolvem só a mão
> sem nenhuma busca ou só com cartas grandes (externo: TCGPORTAL, SHONEN, CAPY, KAIZOKU).

Trocaram a mão em 8 dos 14 jogos (3 vitórias); mantiveram em 6 (4 vitórias). Toda mão mantida tinha carta de custo
3 (1 ou 2), e só 2 das 8 trocadas tinham; na lista, a carta de custo 3 é a Charlotte Pudding. As mãos trocadas
tinham, em média, 2,0 cartas de custo 5 ou mais; as mantidas, 0,8. Um jogador de simulador trocou duas mãos e disse
que devia ter ficado com a primeira: "eu sempre ganancio demais" (externo: KAIZOKU-18).

- **Charlotte Pudding de 3** (4000; ao entrar, descarta uma carta com [Trigger] para comprar 3) é a jogada de 4
  DON!! (9 vezes em 11 turnos). Foi o Personagem com mais DON!! anexado depois do Líder (30) e o 3º que mais
  atacou (41). Lá fora é a melhor abertura e boa atacante (externo: BANDAI, KAIZOKU, APOLLO, TCGPORTAL).
- **Gloriosa no turno de 4 DON!!**, sem a Pudding, para ter um atacante Wisdom de 6000 (externo: TCGPORTAL, KAIZOKU,
  APOLLO). Fora desse turno ela costuma entrar pela Robin de 6 (externo: APOLLO).
- **Nojiko de 2** (vira: dá 1 DON!! virado a um Wisdom ou Special): 13 ativações, no Líder 7. Começando, no turno de
  3 DON!!, Nojiko + Lilith, com o DON!! da Nojiko no Líder para bater com 6000 (externo: TCGPORTAL).
- **Os buscadores**: a **Lilith** (cartas com [Trigger]) pegou Lilith (5), Charlotte Pudding (4) e You'll Frighten
  Me... ♡ (4); o **Atlas** (cartas Wisdom) pegou Baby 5 (4), Sweet 3 Generals (4) e Gloriosa (3). As escolhas
  registradas depois de cada carta podem incluir outras escolhas do mesmo turno. Só o Atlas acha o Megalo, a Nico
  Robin OP18-031 e a Nami OP18-030, que não têm [Trigger]; só a Lilith acha o You'll Frighten Me... ♡ (pelo texto da
  carta; externo: KAIZOKU, APOLLO).
- **Personagem leve na mão vale Counter** (externo: TCGPORTAL). Contra o Rocks, porém, baixe o corpo em vez de
  atacar com o buscador, para ter sempre alguém na mesa (externo: APOLLO).

## Meio de jogo: Nico Robin de 6, Nami de 5 e o desvirar do Líder

A habilidade do Líder: "[Once Per Turn] Quando um Personagem seu com o atributo Wisdom e sem [Blocker] sofre K.O.,
põe a carta do topo do deck no topo da Vida. [Activate: Main] [Once Per Turn] Desvira um Personagem seu com o
atributo Wisdom e 6000 de poder ou menos."

- **Nico Robin de 6** (EB05-016: ao entrar, no seu turno, joga da mão um Personagem Wisdom de custo 5 ou menos) é
  a jogada de 6 DON!! (7 vezes em 11 turnos); trouxe a Nami de 5 7 vezes. **(leitura)** São 11 DON!! de valor por
  6, e a Nami ainda põe 1 na Vida. Lá fora é a jogada central de todas as versões (externo: BANDAI, KAIZOKU, CAPY,
  APOLLO, TCGPORTAL, SHONEN, PROS). Com 4 cópias na lista (revisão), ela aparece mais no turno de 6 e volta a
  aparecer no de 8 e 10. Ela também traz Gloriosa, Pudding ou Megalo; não traz Borsalino, Baby 5 nem Rayleigh, que
  não são Wisdom (pelo texto da carta; externo: CAPY). Sem a Robin, a Nami sozinha: melhor ganhar Vida
  e mesa do que travar (externo: TCGPORTAL).
- **Nami de 5** (ao entrar, no seu turno, com Líder Wisdom, põe 1 carta do deck na Vida) e **Sweet 3 Generals**
  (vira 2 DON!!: compra 1 e põe 1 na Vida; −3000 em até 2 Personagens do oponente) põem carta na Vida; o
  **Borsalino** também, com 2 de Vida ou menos. Houve ataque ao Líder com ele em 6 de Vida. O "ao entrar" da Nami, da
  Robin de 6 e do Sweet 3 Generals só funciona no seu turno: a Nami que sai pelo [Trigger] não cura (pelo texto da
  carta; externo: KAIZOKU, TCGPORTAL, NOBLE).
- **Sweet 3 Generals no turno de 8 DON!!**: com o campo do oponente virado, limpa a mesa; tire o poder primeiro e
  ataque depois. Uma fonte o chama de turno mais importante: "você normalmente ganha se toma o controle do campo"
  (externo: KAIZOKU, APOLLO, TCGPORTAL). Sem Personagem virado do oponente, rende pouco (externo: KAIZOKU-18).
- **Trafalgar Law de 6** (OP13-031, variante: saiu da lista na segunda revisão; devolve um Personagem seu à mão para
  jogar outro de custo 5 ou menos virado; [Blocker] com 1 de Vida ou menos): na amostra, que ainda o tinha, a
  escolha depois dele foi a Charlotte Pudding (7) e a Nami (3). **(leitura)** É para repetir o "ao entrar" da
  Pudding ou da Nami. As fontes fazem o mesmo (externo: KAIZOKU, KAIZOKU-18, CAPY, TCGPORTAL). O Megalo trazido
  pelo Law entra virado e não usa o "ao entrar" (Q&A oficial citada pelo TCGPORTAL; pelo texto da carta, o efeito
  pede virar o próprio Megalo).

> **O desvirar é para atacar de novo.** Varia de partida para partida, mas na maior parte das vezes o Líder desvira
> um Personagem para atacar de novo e tirar cartas da mão do oponente ou da Vida. Entre a Nico Robin e a Nami, não
> faz tanta diferença qual desvirar (revisão).

> **Desvirar para não perder tudo.** A depender da situação de jogo, compensa desvirar um Personagem para não perder
> todos de uma vez, já que a cura do Líder é uma só por turno (revisão). É o que fazem dois jogadores de simulador:
> com dois corpos virados, desviram um para que o oponente não mate os dois no mesmo turno (externo: PECAN, KAIZOKU;
> TCGPORTAL, KAIHEI-FRANKY para a cura).

- **Ordem dentro do turno**: o Líder confere os 6000 na hora de ativar. Ataque com o Wisdom, desvire, **só então**
  ponha o DON!! (da Nojiko ou da área de custo) e ataque de novo; com o DON!! antes, o Personagem passa de 6000 e não
  desvira. Um de 8000 que o oponente baixou para 6000 desvira (pelo texto da carta; externo: KAIZOKU, TCGPORTAL,
  SHONEN). Jogue a Nami antes de anexar, para ter o DON!! virado para o Líder (externo: KAIZOKU-18).
- **No turno da Linlin**, Pudding e Sweet 3 Generals viram 8000 de base e saem do alcance do desvirar: desvire antes
  de jogá-la, ou desvire um Wisdom que não ganhou poder. A linha "ataca com a Pudding, desvira pelo Líder, joga a
  Linlin" faz o segundo ataque sair com 8000 (externo: TCGPORTAL, KAIZOKU, KAIHEI-BUGGY; pelo texto da carta).

O desvirar foi ativado 50 vezes em 84 turnos do registro (60%): quase nunca antes do turno 6 (1 de 3 no T3, 1 de 11
no T4) e quase sempre do T8 em diante (9 de 11 no T8, 9 de 11 no T10). Alvos: Nami de 5 (18), Charlotte Pudding
(12), Nico Robin de 6 (11), Gloriosa (4).

O DON!! que não paga carta vai para o Líder (41), a Charlotte Pudding (30), a Nami de 5 (18), o Luffy de 9 (9) e a
Gloriosa (7). Sobra de DON!!: abaixo de 1 por turno em todas as faixas.

## Fim de jogo: Shanks de 10 e o jogo longo

- **Shanks de 10** ([Rush]; desvira 2 DON!! e vira todos os Personagens do oponente) é o fecho. Saiu em 11 dos 39
  turnos de 10 DON!! e atacou 28 vezes. Lá fora também é o fecho de quase todas as listas, porque passa pelos
  [Blocker] de mais de 6000 que travam os ataques do Líder (externo: BANDAI, KAIZOKU, CAPY, APOLLO, PECAN,
  KAIZOKU-18). Os 2 DON!! desvirados vão para o You'll Frighten Me... ♡ ou para um ataque maior (externo: KAIZOKU,
  CAPY). Com duas Nico Olvia OP09-106 na mão, o Líder ataca com 11000 ao lado do Shanks de 12000 (externo: PECAN).
- **Charlotte Linlin**: ao entrar, escolha entre curar e tirar a última Vida do oponente para a mão dele, para ele ter
  de defender todo ataque dali em diante (externo: KAIZOKU, APOLLO, RED-2). Nos jogos longos, "Linlin no Shanks" ou
  "Shanks no Shanks" (externo: APOLLO).
- **Para fechar**, ataques de Wisdom primeiro, para gastar o Counter do oponente, e o ataque grande por último
  (externo: TCGPORTAL). O deck vence deixando o oponente sem mão (externo: APOLLO, PECAN, KAIZOKU-18).
- **Jogos longos**: 39 dos 84 turnos do registro foram com 10 DON!!, e houve jogo até o turno 22. Com 8 DON!! ou
  mais, o deck faz de 3,5 a 3,8 ataques por turno.
- Com 10 DON!!, além do Shanks, saíram Borsalino (8), Charlotte Pudding (5), Trafalgar Law (4, hoje variante),
  Gloriosa (4) e Charlotte Linlin (4). O Luffy de 9 (OP18-118), de fora da lista, saiu 2 vezes com 9 DON!!.

## Plano de turnos para treinar

1. **4 DON!!: Charlotte Pudding.** Descarte uma carta com [Trigger] e compre 3. Sem ela, Lilith ou Atlas para buscar,
   ou a Gloriosa para ter um atacante Wisdom (externo: TCGPORTAL, KAIZOKU).
2. **6 DON!!: Nico Robin de 6 com a Nami de 5.** A Robin joga a Nami da mão, e a Nami põe 1 carta na Vida. Sem a
   Robin, a própria Nami.
3. **8 DON!!: Sweet 3 Generals, Nami de 5 ou outra Nico Robin de 6.** Desvire um Wisdom pelo Líder para atacar de
   novo, e só depois ponha o DON!! nele. O Sweet 3 Generals rende com o campo do oponente virado (externo: KAIZOKU,
   KAIZOKU-18); contra a Saint Gunko, que revive o que morre, ele não é a jogada (revisão). Sem o Law na lista
   (revisão), a segunda Robin de 6 com uma Nami repete a jogada de 6 **(leitura)**.
4. **10 DON!!: Shanks de 10.** Rush, vire o campo do oponente e ataque. Sem ele, Borsalino ([Blocker]) ou Charlotte
   Linlin.

Os jogadores foram em segundo: os turnos de DON!! par são os que mais aparecem. Começando, a Robin de 6 com a Nami
sai no turno de 7 DON!!: gaste os turnos antes em busca e só jogue as duas juntas (externo: TCGPORTAL, KAIZOKU).

## Ataque: Vida ou Personagens

No total: 177 ataques no Líder e 69 em Personagens (28% em Personagens), muito acima dos outros guias. Bateram em
Personagem com o oponente de 4 a 2 de Vida (cerca de um terço dos ataques); com 1 ou 0, quase só no Líder.

> **Controlar o campo depende do oponente.** Tentar controlar o campo é interessante se o deck do oponente não tem
> Personagens de poder muito alto, porque os ataques deste deck são, em geral, menores (revisão). As fontes vão na
> mesma linha: contra o Luffy OP13-001 e o Rocks, controlar o campo e bater nos Personagens; contra o Kaido Roxo,
> atacar o Líder (externo: APOLLO, KAIZOKU).

- **Agressivo desde cedo**: o deck faz vários ataques de 5000 e 6000 nos turnos 3 e 4, quando os outros ainda não
  ligaram, e o K.O. de um Wisdom cura, então os Personagens virados não preocupam (externo: BANDAI, RED-1, APOLLO).
  Mas "curar é ótimo, mas se você não tem Personagens, as coisas vão mal muito rápido" (externo: PECAN).
- **A Gloriosa ataca** em vez de ficar de pé para defender: se o oponente a mata, você cura (externo: KAIZOKU-18,
  que admite o erro de não ter atacado).
- **Alvos**: Crocodile & Mihawk ST25-003 (6), Alvida EB05-021 (6), Charlotte Pudding OP17-109 (5), Kid & Killer
  EB01-003 (5), Jewelry Bonney EB05-001 (5), Borsalino EB04-058 (4), Marshall.D.Teach OP16-119 (4).
- **Atacantes**: Líder 70, Nami de 5 49, Charlotte Pudding 41, Shanks 28, Nico Robin de 6 25, Gloriosa 10.

## Defesa: Vida, Counter e Trigger

**Deixe a Vida descer até 2 e só então comece a defender** (revisão: "gosto de deixar sempre ali no range de 2
vidas pra começar a defender"). A primeira revisão guardava o Counter até 3 de Vida; a segunda desce um degrau, como
as fontes de fora. A exceção continua: quando o turno voltar para você, aquele Personagem a mais vai fazer
diferença para achar o letal. Na amostra, que ainda seguia a regra antiga: Counter em 1 de 7 ataques com 5 ou 6 de
Vida, em 9 de 34 com 4 e em 23 de 45 com 3; com 2, em 20 de 41.

> **Descer a 2 de propósito.** O Borsalino, o [Trigger] da Nami de 5 e da Nojiko e o Counter do You'll Frighten
> Me... ♡ pedem 2 de Vida ou menos, e a Nami e o Líder repõem a Vida (revisão; pelo texto da carta). "3 ou 2 de Vida
> é provavelmente o ponto ideal", diz o jogador 8-0 em dois torneios de loja; "nós sempre tomamos, até 2", diz um
> jogador de simulador; com 3 de Vida ou menos, aceitar o ataque para ligar os [Trigger] e refazer a mesa é
> estratégia válida (externo: CAPY, SHONEN, KAIZOKU-18, BANDAI, TCGPORTAL).

- **O K.O. que dá Vida**: deixe os Personagens Wisdom sem [Blocker] sofrerem K.O. para ganhar Vida pelo Líder
  (revisão), com a mesma exceção. Os Wisdom sem [Blocker] da lista são quase todos os Personagens; Borsalino
  (Special, [Blocker]), Baby 5 (Special), Sweet 3 Generals e os de 10 não contam. O oponente atacou
  Personagens 26 vezes; só 4 levaram Counter. A cura é uma vez por turno: dois K.O. no mesmo turno dão 1 Vida só, e
  os oponentes que sabem disso matam dois de uma vez, ou não matam nenhum e batem só no Líder (pelo texto da carta;
  externo: TCGPORTAL, KAIHEI-FRANKY, KAIZOKU-18). Um Wisdom com o [Blocker] anulado por efeito cura (Q&A oficial
  citada pelo TCGPORTAL).
- **Gloriosa** (se você for tomar dano, pode descartá-la no lugar): é descarte, não K.O., e não cura. Vale com 0 de
  Vida e segura os dois danos de um [Double Attack] de uma vez (Q&A oficial citada pelo TCGPORTAL; externo: SHONEN,
  KAIZOKU). Quando usar divide as fontes: só no fim de jogo, quando vai morrer (externo: KAIZOKU); "praticamente
  duas Vidas" (externo: PECAN); do lado do Buggy, ela empurra o letal dele em um turno (externo: KAIHEI-BUGGY).
- **Com 1 de Vida, metade das vezes não havia como defender**: em 14 dos 27 ataques não havia Counter nem bloqueio
  possível.
- **Quanto pagar**: a margem de 1000 ou 2000 foi defendida em cerca de 6 de cada 10 ataques; a de 3000 ou 4000, em
  cerca de um terço; a de 5000 ou mais, pouco. A lista não tem Counter de 3000: um ataque de 7000 custa 2 cartas, e o
  oponente conta com isso (externo: KAIHEI-FRANKY).
- **Com qual carta**: Nico Olvia OP09-106 20, Nico Robin OP18-031 14, Baby 5 13, Nojiko 11, Charlotte Pudding 10,
  Sweet 3 Generals 9, You'll Frighten Me... ♡ 8 (com 2 de Vida ou menos: um Personagem ativo do oponente não
  ataca).
- **Bloqueio**: 11 no Líder, todos com 2 de Vida ou menos: Borsalino 7 e Trafalgar Law 4 (que só ganha [Blocker]
  com 1 de Vida ou menos, e saiu da lista). Sem o Law, o Borsalino é o único [Blocker] da lista e morre sem dar Vida
  (externo: KAIHEI-FRANKY, TCGPORTAL).

> **O [Trigger] depende do momento.** Muitos [Trigger] têm uma condição de Vida ou pedem outra carta na mão, e nem
> sempre a condição está cumprida. Veja sempre se compensa ativar o [Trigger] naquele momento e se ele fará
> diferença (revisão).

A pergunta da carta da Vida apareceu 82 vezes e a resposta foi "sim" em 32 (39%). O arquivo não registra qual carta
saiu da Vida. Os [Trigger] da lista:

- **Jogam Personagem**: Nami de 5 (descarta 1: com 2 de Vida ou menos, joga a si mesma), Sweet 3 Generals (joga a
  si mesmo), Nojiko (com 2 de Vida ou menos) e You'll Frighten Me... ♡ (os dois jogam da mão um Personagem com
  [Trigger] de 6000 ou menos). O You'll Frighten Me... ♡ não tem condição de Vida: "se vem na primeira Vida, não acho
  que dá para perder" (externo: APOLLO, KAIZOKU). Pela Nojiko, prefira jogar a Pudding, que não gasta carta boa
  (externo: APOLLO). A Nami e o Sweet 3 Generals que saem no turno do oponente entram sem o "ao entrar"; uma fonte
  ficou com o corpo de 6000 mesmo assim (externo: NOBLE, TCGPORTAL).
- **Compram**: Nico Olvia (compra 3, descarta 2), Gloriosa (compra 2, descarta 1), Baby 5 (com Líder de duas
  cores, compra 2), Charlotte Pudding (olha 5, pega um Big Mom Pirates). O da Gloriosa é "o melhor [Trigger] que
  existe" e conserta a mão travada (externo: KAIZOKU-18, CAPY). O da Pudding acha outra Pudding, o Sweet 3 Generals
  ou a Linlin (pelo texto da carta).
- **Buscam**: Atlas e Lilith ativam o próprio "ao entrar".
- **Remove**: Nico Robin de 6 (vira um Personagem do oponente de custo 6 ou menos). "Apareceu bastante" (externo:
  APOLLO); virar um Personagem que o oponente acabou de desvirar corta o segundo ataque dele (externo:
  KAIHEI-FRANKY).
- **Fora da lista**: o [Trigger] da You're the One Who Should Disappear. (OP06-115), de algumas listas antigas, só
  vale com **0 de Vida**, e não com 2 ou menos, como escreve uma das fontes (pelo texto da carta; externo:
  KAIHEI-BUGGY erra, TCGPORTAL acerta).

## Detalhes que decidem

- **O descarte da Pudding**: a Charlotte Pudding descarta uma carta com [Trigger] da mão para comprar 3; os
  [Trigger] da Nico Olvia e da Gloriosa compram e descartam; o da Nami pede um descarte. O arquivo não registra o
  que foi descartado. **(leitura)** Com 37 [Trigger] na lista, quase toda mão tem o que a Pudding pede; a escolha
  é qual [Trigger] mandar para o descarte. Lá fora: guarde uma carta com [Trigger] para a Pudding e não gaste a última
  como Counter se a Pudding está na mão (externo: SHONEN); não descarte a Nami nem a Robin de 6, e sim a Pudding ou a
  Linlin repetida (externo: PECAN); com dois Shanks na mão, um sai (externo: KAIZOKU).
- **Vida acima de 4**: o deck põe carta na Vida pela Nami, pelo Sweet 3 Generals, pelo Borsalino, pela Charlotte
  Linlin e pelo Líder; houve ataque ao Líder com ele em 6 de Vida.
- **Quem não é Wisdom** (atributo conferido na nossa base): Borsalino e Baby 5 (Special), Shanks, o Trafalgar Law
  da variante e o Silvers Rayleigh (Slash), Sweet 3 Generals (Slash e Strike), Charlotte Linlin (Special). O Líder
  não os desvira e o K.O. deles não dá Vida. Uma das fontes diz que o Rayleigh é Wisdom: não é (pelo texto da carta; externo:
  KAIHEI-BUGGY erra).
- **O que vence este deck**: a remoção que não é K.O. (fundo do deck, mão, virar), que não dá Vida; a redução de poder
  no turno, que o desvirar não desfaz; e o Líder de 7000 de base ou que se aumenta, porque o primeiro ataque é de 6000,
  o que "anula na prática" o desvirar. A resposta das fontes é a Nojiko ou a Nico Olvia OP09-106 no Líder e a Linlin com
  8000 (externo: TCGPORTAL, KAIZOKU, KAIZOKU-18, PROS, SHONEN, APOLLO).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Enel OP15-058 | 63% (170) | favorável |
| Buggy OP09-042 | 57% (236) | favorável |
| Law OP14-001 | 54% (89) | levemente favorável |
| Spandam OP18-079 | 54% (102) | levemente favorável |
| Franky OP18-021 | 53% (100) | levemente favorável |
| Rocks.D.Xebec OP17-039 | 52% (301) | equilibrado |
| Espelho | 50% (104) | espelho |
| Luffy OP18-022 | 50% (66) | equilibrado |
| Saint Gunko OP18-060 | 45% (312) | levemente desfavorável |
| Luffy ST10-002 | 31% (202) | desfavorável |
| Luffy & Ace ST30-001 | 30% (70) | desfavorável |
| Luffy OP13-001 | 30% (187) | desfavorável |
| Sabo OP13-004 | 25% (73) | desfavorável |
| Ms. All Sunday OP18-041 | 22% (51) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 1-2 contra Spandam, 2-0 contra Law, 1-1 contra Rocks.D.Xebec, 1-1
contra Buggy, 0-1 contra Marshall.D.Teach, 0-1 contra Luffy ST10-002, 1-0 contra Gecko Moria, 1-0 contra
Crocodile, 0-1 contra Edward.Newgate.

Números de fora: no geral, 48% em 298 partidas de torneio dos últimos 30 dias, antes e depois do banimento (externo:
ONEPIECEGG), e 47,7% em 4.172 jogos ranqueados no OPTCGMeta (externo: KAIHEI-FRANKY). Por confronto, os que têm
amostra batem com os nossos: Buggy 58% em 371 jogos, Franky 51,5% a 52,8% em 134 e 481 jogos (externo:
KAIHEI-BUGGY, KAIHEI-FRANKY). Destoam, com amostra pequena: Spandam 67% em 18 partidas e Luffy OP13-001 20% em 10
(externo: ONEPIECEGG), e a Saint Gunko, 5-15 em torneios online com cartas do OP18 antes de legais (externo:
SHONEN).

Como jogar cada um:

- **Luffy ST10-002, Luffy OP13-001 e Sabo (desfavoráveis)**: é uma corrida para ver quem é mais agressivo. Corra
  atrás das cartas que atrasam o jogo agressivo do oponente: faça Vida, ponha [Blocker] ou remova os Personagens
  dele até o gás acabar, e então parta para a agressão para fechar o jogo (revisão). Na amostra, 0-1 contra o
  ST10-002. As fontes dão o mesmo motivo para os três: Líder que chega a 7000 ou 8000 "deixa a Robin sem habilidade de
  Líder", e a saída é a Nojiko na mesa (DON!! a mais) e a Linlin com 8000 (externo: KAIZOKU, KAIZOKU-18, APOLLO,
  PROS).
  - **Luffy OP13-001**: as fontes dizem "Luffy Vermelho/Verde"; pelo par com a Bonney de 5 (EB05-001) e pelo texto do
    Líder, é este. O jogador de top 16 em Knoxville o tem como um dos dois piores (perdeu dois "muito apertados" e
    ganhou um). Ele joga Law e Bonney, que ficam virados, e o +2000 do Líder dele só vale para Straw Hat Crew; o plano
    é controlar o campo: Sweet 3 Generals, Shanks com 10 DON!! para virar tudo e bater nos Personagens, e o Silvers
    Rayleigh (OP14-108) para tirar ameaças antes que o Shanks dele vire o seu campo (externo: APOLLO; pelo texto da
    carta). A Bonney de 5 tira 1000 de quem tem 6000 ou mais (externo: KAIZOKU). É plano de mesa, não de Vida como o
    da revisão (em aberto).
  - **Sabo**: o Líder dele dá +1000 a tudo com um Personagem de custo 8 ou mais em campo, e o Yamato dele chega a 7000
    ou 8000 (externo: KAIZOKU, APOLLO; pelo texto da carta).

As notas do Buggy (quem começa) e da Saint Gunko são da segunda revisão; o resto das notas abaixo é **(leitura)**:
a revisão não as comentou.

- **Os confrontos bons são os mais jogados**: Enel, Buggy, Xebec e Spandam somam mais de 800 jogos no global, todos
  acima de 50%.
- **Enel OP15-058 (favorável)**: "este deck esmaga" (externo: APOLLO). O Enel não mata os seus Personagens, para não
  te curar, e guarda dois ataques grandes para o fim; o plano é deixá-lo sem mão e não baixar a Nojiko, que morre
  fácil; o Law dele chega a 9000 ou 10000 (externo: KAIZOKU-18). Contra [Blocker], o Shanks (externo: APOLLO).
- **Buggy OP09-042 (favorável)**: o próprio jogador de Buggy chama de desfavorável para ele (externo: KAIHEI-BUGGY).
  O Buggy de 10 (OP09-051) e a Gravity Blade Raging Tiger (OP06-058) mandam para o fundo do deck, que não é K.O. e
  não cura; o Mr.3 (Galdino) OP16-056 impede de atacar um Personagem de custo 9 ou menos, logo depois de você descer
  Robin + Nami (pelo texto da carta; externo: KAIHEI-BUGGY, TCGPORTAL). O plano: ir largo rápido, "pé no
  acelerador", e usar o Sweet 3 Generals para tirar cartas da mão dele ou o campo, para ele não descer os de custo 10
  (externo: APOLLO); "quando o Buggy fica sem cartas na mão, o deck não faz nada". A Nico Robin OP18-031 protege da
  remoção no turno dele: ela se desvira no fim do seu turno e chega ativa (pelo texto da carta; externo: APOLLO,
  PECAN). Com o Crocodile & Mihawk dele em campo, o Megalo vira só Counter (externo: KAIZOKU). Quem começa:
  **comece** se ganhar no dado (revisão), como os dois jogadores de fora (externo: APOLLO, TCGPORTAL).
- **Spandam**: 54% no global, 1-2 na amostra (as duas derrotas são de jogadores diferentes); 67% em 18 partidas de
  torneio lá fora (externo: ONEPIECEGG). O Rob Lucci (OP18-113) e o Jabra (OP18-103) jogam fora a sua Vida do topo:
  não é dano e não liga o [Trigger]; e o Rob Lucci costuma entrar logo depois que você cura (pelo texto da carta;
  externo: TCGPORTAL). A remoção dele sai dos [Trigger] no seu turno, e a Nico Robin OP18-031 só protege no turno do
  oponente: aqui ela não ajuda (pelo texto da carta; externo: PECAN).
- **Law**: 2-0 na amostra; 54% no global. As fontes de fora não cobrem o confronto.
- **Franky OP18-021 (levemente favorável)**: lá fora, 51,5% a 52,8% para a Robin (externo: KAIHEI-FRANKY). Escrito
  do lado dele: o Franky não mata os seus Personagens e bate só no Líder com 7000 ou mais, para acabar com a mão e a
  Vida antes dos custo 10; se mata, mata dois Wisdom no mesmo turno. O Franky OP18-034 vira, e o Zoro & Sogeking
  OP18-027 impede de virar, tudo seu de custo 6 ou menos. Os seus ataques de 6000 são o número ruim para ele: sem
  Counter de 2000 na mão, ele gasta duas cartas ou um Stage de +3000, e o Stage gasto na defesa trava o motor dele
  (externo: KAIHEI-FRANKY). A Nico Robin OP18-031 rende pouco aqui (externo: PECAN).
- **Rocks.D.Xebec OP17-039 (equilibrado)**: lá fora, 10-8 em duas janelas de torneios online e "levemente favorável"
  (externo: SHONEN, TCGPORTAL). A Miss Buckingham Stussy (OP17-054) impede dois dos seus 6000 de atacar, e o Shiki
  (OP17-048) tira 3000, que o desvirar não devolve (pelo texto da carta; externo: KAIZOKU). O Sweet 3 Generals é
  "provavelmente a carta número um" aqui; pegue-o cedo com 5000 e 6000 antes de ele ter Counter, mas baixe corpos
  para ter sempre alguém na mesa, porque a Gloriosa dele manda para o fundo do deck; o Megalo pesa (externo:
  APOLLO). Tenha uma coisa virada por vez e feche com o Shanks (externo: KAIZOKU, KAIZOKU-18).
- **Saint Gunko OP18-060 (levemente desfavorável)**: lá fora é pior: 5-15 em torneios online antes de as cartas do
  OP18 serem legais e "desfavorável" na wiki japonesa (externo: SHONEN, TCGPORTAL). Ele reanima do lixo sem parar, e
  o Saint Killingham (OP18-064) impede de atacar um Personagem de poder-base 7000 ou menos e um de 5000 ou menos (a
  Robin de 6 e a Pudding juntas) e volta do lixo (pelo texto da carta; externo: TCGPORTAL). O plano é **correr para
  fechar antes de a reanimação girar, sem gastar o turno de 8 DON!! com o Sweet 3 Generals**, que "não é a jogada",
  porque ela tem efeitos de "ao sofrer K.O." e revive (revisão: "Exatamente"; externo: APOLLO, KAIZOKU-18,
  TCGPORTAL, PECAN). As fontes que jogaram acrescentam: Robin de 6 + Nami no turno de 6, porque o Killingham só trava
  um dos dois; Shanks para virar os [Blocker]; Linlin para tirar uma Vida quando não dá para atacar. A Nico Robin OP18-031 divide as fontes:
  uma a busca primeiro, outra a trocou pelo Borsalino porque o Killingham a trava (externo: PECAN, KAIZOKU-18).
- **Espelho (50%)**: "à frente" na estatística de simulador de uma fonte, sem amostra (externo: KAIZOKU).
- **Ms. All Sunday (22%)**: o pior número, com 51 jogos. As fontes de fora não cobrem o confronto.

Outros Líderes, que só aparecem fora: o **Kaido Roxo** "provavelmente é um dos melhores" confrontos: os [Blocker] são
grandes, então ataque o Líder, cure quando puder e feche com o Shanks (externo: APOLLO, KAIZOKU). A **Nami
Azul/Amarela** é "provavelmente o confronto mais impossível que temos" (externo: RED-2, APOLLO). Contra o **Karoo
OP18-001**, os Personagens Animal e Alabasta dele ganham [Rush] e +1000 e chegam a 7000 (pelo texto da carta;
externo: NOBLE, uma partida perdida). Contra a **Nico Robin OP09-062**, 2-0 nas primeiras listas online (externo:
SHONEN).

## Os números da amostra

As tabelas dos 14 jogos da amostra, para conferir o que o guia diz.

### Mulligan

Trocaram a mão em 8 dos 14 jogos (3 vitórias); mantiveram em 6 (4 vitórias). Toda mão mantida tinha carta de custo
3; só 2 das 8 trocadas tinham. Cartas de custo 2 ou menos: 1,8 nas trocadas e 1,8 nas mantidas (não separam).
Cartas de custo 5 ou mais: 2,0 nas trocadas e 0,8 nas mantidas. O arquivo não grava as cartas da mão, só a faixa de
custo.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 3 | Nojiko (1), Charlotte Pudding (1) | 1,7 | 1 de 3 |
| 4 | 11 | Charlotte Pudding (9), Lilith (2), Atlas (1), Gloriosa (1) | 1,0 | 1 de 11 |
| 5 | 3 | Nami de 5 (1), Nico Robin OP18-031 (1), Gloriosa (1) | 1,3 | 0 de 3 |
| 6 | 11 | Nico Robin de 6 (7), Nami de 5 (3), Charlotte Pudding (1) | 1,9 | 0 de 11 |
| 7 | 3 | Nami de 5 (2), Lilith (1), Charlotte Pudding (1), Gloriosa (1) | 2,3 | 0 de 3 |
| 8 | 11 | Sweet 3 Generals (3), Nami de 5 (2), Trafalgar Law (2), Borsalino (1) | 3,5 | 0 de 11 |
| 9 | 3 | Luffy de 9 OP18-118 (2), Nico Robin de 6 (1) | 3,7 | 0 de 3 |
| 10 | 39 | Shanks (11), Borsalino (8), Charlotte Pudding (5), Trafalgar Law (4), Gloriosa (4), Charlotte Linlin (4) | 3,8 | 5 de 39 |

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 12 | 0 |
| 4 | 47 | 21 |
| 3 | 47 | 21 |
| 2 | 43 | 24 |
| 1 | 18 | 3 |
| 0 | 10 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 6 | 3 | 0 | 0 | 3 |
| 5 | 4 | 1 | 0 | 3 |
| 4 | 34 | 9 | 0 | 25 |
| 3 | 45 | 23 | 0 | 22 |
| 2 | 41 | 20 | 3 | 18 |
| 1 | 27 | 10 | 4 | 13 |
| 0 | 20 | 9 | 4 | 7 |

- **Por margem pedida**: 1000 em 61% (28 de 46), 2000 em 63% (12 de 19), 3000 em 35% (15 de 43), 4000 em 31% (5
  de 16), 5000 em 4 de 13, 6000 em 3 de 17, 8000 em 3 de 11.
- **Com qual carta**: Nico Olvia OP09-106 20, Nico Robin OP18-031 14, Baby 5 13, Nojiko 11, Charlotte Pudding 10,
  Sweet 3 Generals 9, You'll Frighten Me... ♡ 8, Nico Robin de 6 6, Atlas 6, Megalo 5.
- **Proteger Personagem**: o oponente atacou Personagens 26 vezes; só 4 levaram Counter (Borsalino 2 de 9, Nami de
  5 2 de 4; Trafalgar Law 0 de 5).

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. As seções pagas dos artigos japoneses
não foram lidas (onde diz "só a parte aberta"). "Formato anterior" é o do EB-05, antes das cartas do OP18.

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| CAPY | DaCapybara, entrevista com "Natty Tank" | 04/11/2026 | entrevista de lista | dois torneios de loja seguidos, 8-0 com o deck; formato anterior | https://www.youtube.com/watch?v=HAsMIVoGQpE |
| APOLLO | Atrocious TCG, entrevista com "Apollo" | 19/11/2026 | lista, confrontos e prévia do OP18 | top 16 no Regional de Knoxville (formato anterior); OP18 em começo de teste | https://www.youtube.com/watch?v=q_BMIGasu6U |
| SHONEN | Shonen TCG ("Kai Tanaka", redação) | 30/10/2026, atualizado em 21/11 | artigo com estatística | torneios online do Limitless (13, 18 e 17 listas, com placar); simulação de 100.000 mãos; sem jogador | https://www.shonentcg.com/blog/eb-05-nico-robin-deck-guide |
| ONEPIECEGG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneios | 68 listas, 298 partidas; mistura antes e depois do banimento; confrontos do meio atrás de paywall | https://onepiece.gg/meta/eb05-010-nico-robin/ |
| GUMGUM | gumgum.gg (site de listas de fora, sem relação com este projeto) | 05 a 11/12/2026 | três listas de torneio presencial, sem comentário | top 8 do Regional de Montreal; 1º de 39 numa Flagship japonesa; top 4 do Championship de Singapura | https://gumgum.gg/one-piece/decklists/leader/EB05-010/nico-robin/OP18 |
| KAIHEI-FRANKY | 海兵C, guia do lado do Franky (só a parte aberta) | 14/12/2026 | artigo pago + estatística | diz ter 6 títulos de Flagship; números do OPTCGMeta com amostra; não joga Robin | https://note.com/onepi_kaiheic/n/na7291c81a50f |
| KAIHEI-BUGGY | 海兵C, guia do lado do Buggy (só a parte aberta) | 29/11/2026 | artigo pago + estatística | idem; erra o [Trigger] da OP06-115 e o atributo do Rayleigh | https://note.com/onepi_kaiheic/n/n4fcece761a9e |
| KAIZOKU | Car D. Kaizoku | 05/11/2026 | guia + 4 partidas ranqueadas no simulador | criador de conteúdo; formato anterior; estatística da semana sem número de jogos | https://www.youtube.com/watch?v=2jK1_zOKtAE |
| KAIZOKU-18 | Car D. Kaizoku | 26/11/2026 | lista do OP18 + 4 partidas ranqueadas | o mesmo autor; antes do banimento | https://www.youtube.com/watch?v=S6RCDUfVW3s |
| PECAN | Straw Hat Pecan | 25/11/2026 | lista do OP18 + 4 partidas no simulador | nenhuma; o autor pede "grão de sal" | https://www.youtube.com/watch?v=QC57FKK0o50 |
| NOBLE | NobleAstaTCG | 25/11/2026 | 1 partida casual (perdeu) | nenhuma; terceira vez com o deck | https://www.youtube.com/watch?v=CJeIGxIMTxo |
| TCGPORTAL | TCG PORTAL, wiki do deck | editada em 08 e 09/12/2026 | guia escrito + uso das cartas em 5 listas de top | não diz que joga; cita Q&A oficial e 46 resultados japoneses | https://tcg-portal.jp/onepiece/deck-guides/97 |
| PROS | TCG攻略note PROS (só a parte aberta) | 02/11/2026 | artigo pago, versão Big Mom | mídia de estratégia; formato anterior | https://note.com/pros_02/n/n712c028a3990 |
| BANDAI | Bandai, Recommended Decks | 06/11/2026 | lista oficial comentada | receita oficial, sem jogos; anterior ao OP18 | https://en.onepiece-cardgame.com/feature/deck/deck_114.php |
| RED-1 | r/OnePieceTCG, "How strong is GY Robin currently and into op18" | ~10/11/2026 | fórum | nenhuma declarada; formato anterior | https://www.reddit.com/r/OnePieceTCG/comments/1xsr2rj/how_strong_is_gy_robin_currently_and_into_op18/ |
| RED-2 | r/OnePieceTCG, "GY Robin List" | ~09/11/2026 | fórum | três usuários dizem ter vencido evento de loja ou Heroines; formato anterior | https://www.reddit.com/r/OnePieceTCG/comments/1xrypi3/gy_robin_list/ |

Outra fonte lida, que não entrou no texto: JP-CS (竜のしっぽ, partida de CS de loja japonês contra Buggy, só legenda
automática, https://www.youtube.com/watch?v=e__lZqv3SpA). As notas de cada fonte estão em
`docs/pesquisa-externa/eb05-robin/notas/`.

## Revisão

O guia foi revisado duas vezes pelo dono do projeto.

**Primeira revisão, em 11/12/2026**, sobre o rascunho escrito só com a amostra dos nossos torneios:

1. **Lista**: a média pode ser a lista de referência. O Luffy de 9 (OP18-118) e a Nico Olvia EB05-056 ficam como
   cartas sugeridas, porque usar ou não vai muito do gosto de quem joga.
2. **Quem começa**: ir em segundo.
3. **Mulligan**: a Charlotte Pudding, para comprar cartas, e a Nico Robin de 6, para jogar uma Nami junto e fazer
   Vida: são as três cartas principais da mecânica do deck. A resposta não diz quais mãos trocar; o guia lê que a
   mão sem nenhuma das três (Pudding, Nico Robin de 6, Nami de 5) se troca.
4. **Desvirar do Líder**: varia de partida para partida, mas na maior parte das vezes é para atacar de novo e tirar
   cartas da mão do oponente ou da Vida. Não faz tanta diferença desvirar a Nico Robin ou a Nami.
5. **Counter com Vida alta**: sim, guardar o Counter até 3 de Vida e deixar os Personagens Wisdom sofrerem K.O.
   para ganhar Vida, a não ser que, quando o turno voltar, aquele Personagem a mais faça diferença para achar o
   letal.
6. **Ataque em Personagens**: controlar o campo é interessante se o deck do oponente não tem Personagens de poder
   muito alto, porque os ataques deste deck são normalmente menores. A resposta não cita alvos.
7. **Trigger**: muitos [Trigger] têm condição de Vida ou pedem outra carta na mão, e nem sempre a condição está
   cumprida. O ideal é sempre ver se compensa ativar o [Trigger] naquele momento e se ele fará diferença. A resposta
   não cita cartas.
8. **Luffy ST10-002, Luffy OP13-001 e Sabo**: uma corrida para ver quem é mais agressivo. Correr atrás das cartas
   que atrasam o jogo agressivo do oponente (fazer Vida, pôr [Blocker], remover Personagens) até o gás dele acabar,
   e depois partir para a agressão para fechar.

**Segunda revisão, em 16/12/2026**, sobre o rascunho com a pesquisa externa. Onde as duas divergem, vale a segunda:

1. **Quatro Robin de 6** (`lista-quatro-copias`): "Tira Law pra colocar Robin." Os 2 Trafalgar Law saíram e a Nico
   Robin de 6 foi a 4. A resposta não diz o que entra na segunda vaga nem fala do You'll Frighten Me... ♡ e da
   Nojiko; a rotina pôs o quarto You'll Frighten Me... ♡ (as três listas presenciais pós-banimento e a nossa melhor
   lista jogam 4) e deixou a Nojiko em 3. Troca o ponto 1 da primeira revisão na lista; as cartas sugeridas (Luffy
   de 9, Nico Olvia EB05-056) continuam.
2. **O Law** (`lista-law`): "Isso, vamos seguir nos planos dos decks melhores do mundo." O Law sai da lista e fica
   como variante; o passo de 8 DON!! do plano de turnos perdeu a opção do Law (a rotina pôs a segunda Robin de 6 no
   lugar, como leitura).
3. **Começar contra o Buggy** (`quem-comeca-buggy`): "Sim." Contra o Buggy, começar; nos outros confrontos, o
   ponto 2 da primeira revisão continua (em segundo).
4. **Mão só com buscador** (`mulligan-buscador`): "Sim, fica." A mão que só tem Atlas ou Lilith, sem Pudding, Nico
   Robin de 6 nem Nami de 5, fica. Completa o ponto 3 da primeira revisão: troca-se a mão sem nenhuma das três
   cartas da mecânica e sem buscador.
5. **Desvirar para defender** (`lider-desvirar-defensivo`): "Isso. A depender da situação de jogo compensa desvirar
   para não perder todos os personagens já que a habilidade da líder cura apenas 1x por turno." Entra como segundo
   uso do desvirar; o ponto 4 da primeira revisão (na maior parte das vezes, para atacar de novo) continua.
6. **Descer a 2 de Vida** (`counter-descer-a-2-de-vida`): "Gosto de deixar sempre ali no range de 2 vidas pra
   começar a defender." O guia leu como: deixar a Vida descer até 2 e começar a defender ali. Troca o "guardar o
   Counter até 3 de Vida" do ponto 5 da primeira revisão; a exceção do Personagem que faz diferença para o letal
   continua. A resposta não diz se, com 3 de Vida, ainda se defende o ataque que pede pouco Counter.
7. **Saint Gunko** (`matchups-gunko`): "Exatamente." Correr para fechar antes de a reanimação girar, sem gastar o
   turno de 8 DON!! com o Sweet 3 Generals.

Não houve observações além das respostas. O trecho que o rascunho marcava para conferir e que não virou pergunta
segue como estava, com a marca **(em aberto)**: o plano de mesa das fontes contra o Luffy OP13-001, contra o plano de
Vida da primeira revisão. As outras notas de confronto que nenhuma das duas revisões comentou seguem como leitura do
rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, o que foi
descartado e quantas vezes o K.O. de um Wisdom deu Vida pelo Líder. Nenhum número da amostra é da lista de
referência de agora: os nossos jogadores usavam a média, com 2 Law e 3 Nico Robin de 6.
