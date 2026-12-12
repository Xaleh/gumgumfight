# Nico Robin Verde/Amarelo (EB05): a lista e como jogar

**A Robin é um deck de Vida e [Trigger]: a Charlotte Pudding compra, a Nico Robin de 6 joga a Nami de 5 junto, e a
Nami põe carta na Vida.** O Líder (5000 de poder, 4 de Vida, atributo Wisdom) ganha 1 de Vida quando um Personagem
Wisdom sem [Blocker] sofre K.O. e desvira um Wisdom de 6000 ou menos para atacar de novo. Quase toda a lista tem
[Trigger] (37 de 50 cartas). O deck aguenta o jogo longo e fecha com o Shanks de 10.

> **Revisado pelo dono do projeto em 11/12/2026** (rascunho de 10/12/2026). Escrito pela rotina do meta a partir do
> pacote `2026-12-09` (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #02 (#5).
> Amostra: 14 jogos (7 vitórias) de 4 jogadores, em 14 partidas gravadas nos torneios do pacote, com 1408
> decisões; nenhum replay falhou. Torneios do pacote: 🗓️ TORNEIO GUMGUM MAROTO DO FERIADO (encerrado em
> 09/12/2026, 19 jogadores), Semanal NovaEraTCG #02 (08/12/2026, 11 jogadores), 📋 TORNEIO GUMGUM FIGHT: FERIADÃO
> NA GRAND LINE (07/12/2026, 28 jogadores). Os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. **A
> amostra é pequena** (14 jogos, nenhum jogador com mais de 5): leia os números como "o que estes jogadores
> fizeram", não como estatística. O dossiê junta jogos de torneios diferentes e mostra uma colocação por jogador
> (#5 2-2, #10 3-2, #11 2-2, #18 1-3). Os oito pontos do rascunho foram conferidos na revisão (seção "Revisão", no
> fim). Onde ainda está marcado **(leitura)**, é interpretação do rascunho que a revisão não comentou. A lista
> (`eb05-robin.json`) e o perfil do bot (`eb05-robin.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo.
- A Charlotte Pudding, a Nico Robin de 6 e a Nami de 5 são a mecânica do deck: são elas que seguram a mão.
- Com 4 de Vida ou mais, deixe passar e guarde o Counter para 3 de Vida ou menos, a não ser que o Personagem salvo
  faça diferença para achar o letal no turno seguinte. Personagem Wisdom sem [Blocker] que sofre K.O. vira Vida.
- O desvirar do Líder é, na maior parte das vezes, para atacar de novo, com a Nami de 5 ou a Nico Robin de 6.
- Aceite o [Trigger] só quando a condição dele está cumprida e ele faz diferença no momento.
- Contra os Luffy e o Sabo, segure o jogo com Vida, [Blocker] e remoção até o oponente ficar sem cartas, e só então
  ataque para fechar.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 13 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 26: cada
lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de melhor
colocação num torneio de 20 ou mais (FERIADÃO NA GRAND LINE · #10 3-2). A revisão aprovou a média como lista de
referência: é a do deck do meta.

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
| 3 | Nico Robin | EB05-016 | 6 | +1000 | 3,35 | 3 |
| 2 | Trafalgar Law | OP13-031 | 6 | não tem | 1,58 | 2 |
| 3 | Sweet 3 Generals | OP17-114 | 6 | +1000 | 2,27 | 3 |
| 3 | Shanks | OP17-022 | 10 | não tem | 2,73 | 3 |
| 1 | Charlotte Linlin | OP17-112 | 10 | não tem | 0,73 | 1 |
| 3 | You'll Frighten Me... ♡ | OP14-118 | 1 (Evento) | [Counter], sem poder | 2,73 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 5 (4), Charlotte Pudding (3,85), Nico Olvia OP09-106
  (3,73).
- **A média é quase a lista de melhor colocação**: a mesma, com 4 Lilith e 3 You'll Frighten Me... ♡ em vez de 3
  e 4.
- **47 Personagens e 3 Eventos** (You'll Frighten Me... ♡), nenhum Estágio. 37 das 50 cartas têm [Trigger].
- **Cartas sugeridas, de gosto** (revisão): o **Luffy de 9** (OP18-118) e a **Nico Olvia EB05-056** ficam como
  sugestão, porque usar ou não depende muito de quem joga. O Luffy de 9 é de uma lista só (2 cópias, a do jogador de
  2-2 em #11), mas saiu 3 vezes com 9 e 10 DON!! na amostra. A Nico Olvia EB05-056 descarta uma carta com [Trigger]
  para comprar 2; a lista do jogador de 1-3 (#18) joga 4 dela no lugar da Lilith, e 2 Charlotte Linlin.
- **Onde as listas divergem**: Borsalino vai de 0 a 4 cópias, e Megalo de 0 a 3.
- **Ficaram de fora** (média pesada de cópias): Silvers Rayleigh OP14-108 (0,73), Nico Olvia EB05-056 (0,46),
  Electrical Luna OP08-036 (0,31), Nico Robin P-111 (0,31), Mr.3(Galdino) ST30-014 (0,31), Nami EB03-053
  (0,15), Charlotte Praline EB05-053 (0,15), You Can Be My Samurai!! OP01-055 (0,15), Marshall.D.Teach OP16-119
  (0,15), Monkey.D.Luffy OP18-118 (0,15).
- **Composição de Counter** do pacote: 74% do deck serve de Counter e 41% é de 2000 ou mais.

## Começo de jogo: a Pudding e as três cartas da mecânica

**Vá em segundo** (revisão). Os jogadores escolheram ir em segundo em 7 das 8 vezes em que a escolha foi deles. Em
segundo, 6-5; começando, 1-2. O pacote não traz o global separado por quem começa.

> **O que segura a mão.** A Charlotte Pudding, para comprar cartas, e a Nico Robin de 6, para jogar a Nami de 5
> junto e fazer Vida. As três são as cartas principais da mecânica do deck (revisão).

Trocaram a mão em 8 dos 14 jogos (3 vitórias); mantiveram em 6 (4 vitórias). Toda mão mantida tinha carta de custo
3 (1 ou 2), e só 2 das 8 trocadas tinham; na lista, a carta de custo 3 é a Charlotte Pudding. As mãos trocadas
tinham, em média, 2,0 cartas de custo 5 ou mais; as mantidas, 0,8.

- **Charlotte Pudding de 3** (4000; ao entrar, descarta uma carta com [Trigger] para comprar 3) é a jogada de 4
  DON!! (9 vezes em 11 turnos). Foi o Personagem com mais DON!! anexado depois do Líder (30) e o 3º que mais
  atacou (41).
- **Nojiko de 2** (vira: dá 1 DON!! virado a um Wisdom ou Special): 13 ativações, no Líder 7.
- **Os buscadores**: a **Lilith** (cartas com [Trigger]) pegou Lilith (5), Charlotte Pudding (4) e You'll Frighten
  Me... ♡ (4); o **Atlas** (cartas Wisdom) pegou Baby 5 (4), Sweet 3 Generals (4) e Gloriosa (3). As escolhas
  registradas depois de cada carta podem incluir outras escolhas do mesmo turno.

## Meio de jogo: Nico Robin de 6, Nami de 5 e o desvirar do Líder

A habilidade do Líder: "[Once Per Turn] Quando um Personagem seu com o atributo Wisdom e sem [Blocker] sofre K.O.,
põe a carta do topo do deck no topo da Vida. [Activate: Main] [Once Per Turn] Desvira um Personagem seu com o
atributo Wisdom e 6000 de poder ou menos."

- **Nico Robin de 6** (EB05-016: ao entrar, no seu turno, joga da mão um Personagem Wisdom de custo 5 ou menos) é
  a jogada de 6 DON!! (7 vezes em 11 turnos); trouxe a Nami de 5 7 vezes. **(leitura)** São 11 DON!! de valor por
  6, e a Nami ainda põe 1 na Vida.
- **Nami de 5** (ao entrar, no seu turno, com Líder Wisdom, põe 1 carta do deck na Vida) e **Sweet 3 Generals**
  (vira 2 DON!!: compra 1 e põe 1 na Vida; −3000 em até 2 Personagens do oponente) põem carta na Vida; o
  **Borsalino** também, com 2 de Vida ou menos. Houve ataque ao Líder com ele em 6 de Vida.
- **Trafalgar Law de 6** (OP13-031: devolve um Personagem seu à mão para jogar outro de custo 5 ou menos virado;
  [Blocker] com 1 de Vida ou menos): depois dele, a escolha foi a Charlotte Pudding (7) e a Nami (3). **(leitura)**
  É para repetir o "ao entrar" da Pudding ou da Nami.

> **O desvirar é para atacar de novo.** Varia de partida para partida, mas na maior parte das vezes o Líder desvira
> um Personagem para atacar de novo e tirar cartas da mão do oponente ou da Vida. Entre a Nico Robin e a Nami, não
> faz tanta diferença qual desvirar (revisão).

O desvirar foi ativado 50 vezes em 84 turnos do registro (60%): quase nunca antes do turno 6 (1 de 3 no T3, 1 de 11
no T4) e quase sempre do T8 em diante (9 de 11 no T8, 9 de 11 no T10). Alvos: Nami de 5 (18), Charlotte Pudding
(12), Nico Robin de 6 (11), Gloriosa (4).

O DON!! que não paga carta vai para o Líder (41), a Charlotte Pudding (30), a Nami de 5 (18), o Luffy de 9 (9) e a
Gloriosa (7). Sobra de DON!!: abaixo de 1 por turno em todas as faixas.

## Fim de jogo: Shanks de 10 e o jogo longo

- **Shanks de 10** ([Rush]; desvira 2 DON!! e vira todos os Personagens do oponente) é o fecho. Saiu em 11 dos 39
  turnos de 10 DON!! e atacou 28 vezes.
- **Jogos longos**: 39 dos 84 turnos do registro foram com 10 DON!!, e houve jogo até o turno 22. Com 8 DON!! ou
  mais, o deck faz de 3,5 a 3,8 ataques por turno.
- Com 10 DON!!, além do Shanks, saíram Borsalino (8), Charlotte Pudding (5), Trafalgar Law (4), Gloriosa (4) e
  Charlotte Linlin (4). O Luffy de 9 (OP18-118), de fora da lista, saiu 2 vezes com 9 DON!!.

## Plano de turnos para treinar

1. **4 DON!!: Charlotte Pudding.** Descarte uma carta com [Trigger] e compre 3. Sem ela, Lilith ou Atlas para buscar.
2. **6 DON!!: Nico Robin de 6 com a Nami de 5.** A Robin joga a Nami da mão, e a Nami põe 1 carta na Vida. Sem a
   Robin, a própria Nami.
3. **8 DON!!: Sweet 3 Generals, Nami de 5 ou Trafalgar Law.** O Law devolve a Pudding ou a Nami para repetir o
   "ao entrar". Desvire um Wisdom pelo Líder para atacar de novo.
4. **10 DON!!: Shanks de 10.** Rush, vire o campo do oponente e ataque. Sem ele, Borsalino ([Blocker]) ou Charlotte
   Linlin.

Os jogadores foram em segundo: os turnos de DON!! par são os que mais aparecem.

## Ataque: Vida ou Personagens

No total: 177 ataques no Líder e 69 em Personagens (28% em Personagens), muito acima dos outros guias. Bateram em
Personagem com o oponente de 4 a 2 de Vida (cerca de um terço dos ataques); com 1 ou 0, quase só no Líder.

> **Controlar o campo depende do oponente.** Tentar controlar o campo é interessante se o deck do oponente não tem
> Personagens de poder muito alto, porque os ataques deste deck são, em geral, menores (revisão).

- **Alvos**: Crocodile & Mihawk ST25-003 (6), Alvida EB05-021 (6), Charlotte Pudding OP17-109 (5), Kid & Killer
  EB01-003 (5), Jewelry Bonney EB05-001 (5), Borsalino EB04-058 (4), Marshall.D.Teach OP16-119 (4).
- **Atacantes**: Líder 70, Nami de 5 49, Charlotte Pudding 41, Shanks 28, Nico Robin de 6 25, Gloriosa 10.

## Defesa: Vida, Counter e Trigger

**Com 4 de Vida ou mais, deixe passar; guarde o Counter até 3 de Vida** (revisão). A exceção: quando o turno voltar
para você, aquele Personagem a mais vai fazer diferença para achar o letal. Counter em 1 de 7 ataques com 5 ou 6 de
Vida e em 9 de 34 com 4; a partir de 3, defenderam metade.

- **O K.O. que dá Vida**: deixe os Personagens Wisdom sem [Blocker] sofrerem K.O. para ganhar Vida pelo Líder
  (revisão), com a mesma exceção. Os Wisdom sem [Blocker] da lista são quase todos os Personagens; Borsalino
  (Special, [Blocker]), Baby 5 (Special), Trafalgar Law, Sweet 3 Generals e os de 10 não contam. O oponente atacou
  Personagens 26 vezes; só 4 levaram Counter.
- **Com 1 de Vida, metade das vezes não havia como defender**: em 14 dos 27 ataques não havia Counter nem bloqueio
  possível.
- **Quanto pagar**: a margem de 1000 ou 2000 foi defendida em cerca de 6 de cada 10 ataques; a de 3000 ou 4000, em
  cerca de um terço; a de 5000 ou mais, pouco.
- **Com qual carta**: Nico Olvia OP09-106 20, Nico Robin OP18-031 14, Baby 5 13, Nojiko 11, Charlotte Pudding 10,
  Sweet 3 Generals 9, You'll Frighten Me... ♡ 8 (com 2 de Vida ou menos: um Personagem ativo do oponente não
  ataca).
- **Bloqueio**: 11 no Líder, todos com 2 de Vida ou menos: Borsalino 7 e Trafalgar Law 4 (que só ganha [Blocker]
  com 1 de Vida ou menos).

> **O [Trigger] depende do momento.** Muitos [Trigger] têm uma condição de Vida ou pedem outra carta na mão, e nem
> sempre a condição está cumprida. Veja sempre se compensa ativar o [Trigger] naquele momento e se ele fará
> diferença (revisão).

A pergunta da carta da Vida apareceu 82 vezes e a resposta foi "sim" em 32 (39%). O arquivo não registra qual carta
saiu da Vida. Os [Trigger] da lista:

- **Jogam Personagem**: Nami de 5 (descarta 1: com 2 de Vida ou menos, joga a si mesma), Sweet 3 Generals (joga a
  si mesmo), Nojiko (com 2 de Vida ou menos) e You'll Frighten Me... ♡ (os dois jogam da mão um Personagem com
  [Trigger] de 6000 ou menos).
- **Compram**: Nico Olvia (compra 3, descarta 2), Gloriosa (compra 2, descarta 1), Baby 5 (com Líder de duas
  cores, compra 2), Charlotte Pudding (olha 5, pega um Big Mom Pirates).
- **Buscam**: Atlas e Lilith ativam o próprio "ao entrar".
- **Remove**: Nico Robin de 6 (vira um Personagem do oponente de custo 6 ou menos).

## Detalhes que decidem

- **O descarte da Pudding**: a Charlotte Pudding descarta uma carta com [Trigger] da mão para comprar 3; os
  [Trigger] da Nico Olvia e da Gloriosa compram e descartam; o da Nami pede um descarte. O arquivo não registra o
  que foi descartado. **(leitura)** Com 37 [Trigger] na lista, quase toda mão tem o que a Pudding pede; a escolha
  é qual [Trigger] mandar para o descarte.
- **Vida acima de 4**: o deck põe carta na Vida pela Nami, pelo Sweet 3 Generals, pelo Borsalino, pela Charlotte
  Linlin e pelo Líder; houve ataque ao Líder com ele em 6 de Vida.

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

Como jogar cada um:

- **Luffy ST10-002, Luffy OP13-001 e Sabo (desfavoráveis)**: é uma corrida para ver quem é mais agressivo. Corra
  atrás das cartas que atrasam o jogo agressivo do oponente: faça Vida, ponha [Blocker] ou remova os Personagens
  dele até o gás acabar, e então parta para a agressão para fechar o jogo (revisão). Na amostra, 0-1 contra o
  ST10-002.

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Os confrontos bons são os mais jogados**: Enel, Buggy, Xebec e Spandam somam mais de 800 jogos no global, todos
  acima de 50%.
- **Spandam**: 54% no global, 1-2 na amostra (as duas derrotas são de jogadores diferentes).
- **Law**: 2-0 na amostra; 54% no global.
- **Ms. All Sunday (22%)**: o pior número, com 51 jogos.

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

## Revisão

Respostas do dono do projeto em 11/12/2026 aos pontos deixados em aberto no rascunho:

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

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, o que foi
descartado e quantas vezes o K.O. de um Wisdom deu Vida pelo Líder.
