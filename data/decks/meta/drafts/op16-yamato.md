# Yamato Preto (OP16): a lista e como jogar

**O Yamato vive do descarte: os Yamato de 8 e o Momonosuke de 9 voltam do descarte para o campo e, pela habilidade
do Líder, entram com Rush.** O começo enche o descarte (Nami, Nico Robin, Kin'emon), o meio de jogo troca o Yamato de 6
por um Yamato de 8 que ataca na hora, e o fim de jogo traz o Momonosuke de 9, que puxa mais um Personagem do descarte.
Os turnos de 8 e 10 DON!! tiveram 4 ataques cada, em média. É um deck com muito Counter (84% das cartas) e nenhum
[Trigger].

> **Rascunho para revisão (14/12/2026).** Escrito pela rotina do meta a partir do pacote `2026-12-14` (torneios da
> semana). Este Líder entrou no pacote por: top 8 do 📋 TORNEIO GUMGUM FIGHT: A GRANDE FROTA (#4) e top 8 do 🗓️
> TORNEIO GUMGUM MAROTO DO FERIADO (#4). Amostra: 9 jogos (7 vitórias) de **um jogador só** (#4 4-1 no dossiê), em 9
> partidas gravadas nos torneios do pacote, com 984 decisões; nenhum replay falhou. **(leitura)** É o mesmo jogador
> nos dois torneios: 4-1 na Grande Frota e 3-1 no Maroto somam os 9 jogos e as 7 vitórias. Torneios do pacote: 📋
> TORNEIO GUMGUM FIGHT: A GRANDE FROTA (encerrado em 14/12/2026, 30 jogadores), 🗓️ TORNEIO GUMGUM MAROTO DO FERIADO
> (09/12/2026, 19 jogadores) e Semanal NovaEraTCG #02 (08/12/2026, 11 jogadores). Os matchups vêm do TCG Matchmaking,
> fila `LWS1BillionBounty`, e têm poucos jogos (5 ou menos por confronto). **A amostra é muito pequena** (9 jogos, um
> jogador): leia os números como "o que este jogador fez", não como estatística. Onde está marcado **(leitura)** é
> interpretação da rotina, não dado. Ainda não existe deck do meta deste Líder: a lista e o perfil do bot só são
> escritos depois da revisão.
>
> **Pesquisa externa (14/12/2026).** Em cima deste rascunho da rotina, que ainda não foi revisado, entrou uma pesquisa
> de fora: 27 fontes, entre elas 2 vídeos de lista com jogos no simulador no formato OP18, 1 vídeo de loja do lado do
> oponente, 3 tópicos de fórum, 10 artigos e guias japoneses (3 de jogadores com resultado em Flagship ou eliminatória
> de loja, 2 deles lidos só na parte aberta), 4 guias escritos em inglês, a página oficial e 6 sites de estatística e
> listas. Quase todo o material é do formato OP16 ou OP17: o deck saiu em junho de 2026, e do formato OP18 há só os 3
> vídeos, 1 tópico de fórum, 2 listas vencedoras de torneios pequenos, a participação no meta japonês e um número de
> vitória da ranqueada online. Nenhuma fonte traz taxa de vitória por confronto no OP18. A tabela está em "Fontes
> externas", no fim. Como ler as marcas: **(externo: SIGLA)** é ponto que veio de fora, com a sigla da fonte, e nenhum
> deles foi jogado por nós; **(pelo texto da carta)** é dedução conferida no texto da carta; **(ponto a conferir)** é
> onde uma fonte de fora discorda do que este rascunho leu ou propõe uma regra nova, e o texto mostra as duas posições
> até você decidir. Como não há revisão anterior deste deck, não há marca **(revisão)**. Os números sem marca continuam
> sendo os da nossa amostra; todo número de fora leva a fonte e a amostra. A síntese por capítulo e por confronto e as
> notas de cada fonte estão em `docs/pesquisa-externa/op16-yamato/`. A lista e o perfil do bot **não mudam** com este
> rascunho; as oito perguntas cobrem as divergências que mais mexem no texto.

## Versão curta

- Encha o descarte cedo: a Nami e o Kin'emon olham cartas e descartam o resto, e a Nico Robin troca um Personagem de
  custo 8 ou mais da mão por 2 cartas. É o descarte que alimenta o resto do jogo.
- A partir de 6 DON!!, o motor é o Yamato de 6: ative-o, descartando-o, para jogar um Yamato de 8 do descarte, que
  entra com Rush pelo Líder (32 ativações em 9 jogos).
- O Yamato OP16-097 devolve o Yamato de 6 do descarte para a mão e joga um Personagem de custo 2 ou menos: o ciclo se
  repete no turno seguinte.
- Com 9 ou 10 DON!!: Shinobu de 2 no Momonosuke de 5, que vira custo 25, e o Momonosuke de 5 traz o Momonosuke de 9
  do descarte, que traz mais um Personagem.
- Ataque a Vida; com o oponente em 3 de Vida, quase metade dos ataques foi em Personagem (21 de 47).
- As fontes de fora vão em segundo (externo: DEIG, OPDG, NOTE-K, RUSH, OPLAY) e usam cada peça antes que um
  [Trigger] do oponente a tire: o que já pode atacar ataca antes do combo, e o Yamato de 6 baixado da mão vira Yamato
  de 8 antes do primeiro ataque (externo: RED-1, PECAN, SUGI) (ponto a conferir).

## Lista de referência (média das listas, pesada pelos resultados)

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 10: cada
lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de melhor colocação
num torneio de 20 ou mais (📋 TORNEIO GUMGUM FIGHT: A GRANDE FROTA · #4 4-1), a do jogador da amostra.

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Nami | OP16-091 | 1 | +1000 | 4 | 4 |
| 4 | Nico Robin | OP16-092 | 1 | +1000 | 4 | 4 |
| 2 | Otama | OP16-081 | 2 | +2000 | 2,3 | 2 |
| 4 | Shinobu | OP16-087 | 2 | +2000 | 4 | 4 |
| 2 | Shimotsuki Ushimaru | OP16-088 | 2 | +1000 | 1,7 | 2 |
| 2 | Roronoa Zoro | OP17-095 | 2 | +2000 | 2,8 | 4 |
| 2 | Shinobu | EB05-042 | 4 | +2000 | 1,2 | 0 |
| 2 | Yamato | EB05-046 | 4 | +1000 | 2 | 2 |
| 4 | Kin'emon | OP16-082 | 4 | não tem | 4 | 4 |
| 4 | Kouzuki Momonosuke | OP16-084 | 5 | +2000 | 4 | 4 |
| 4 | Yamato | OP16-098 | 6 | +1000 | 4 | 4 |
| 4 | Yamato | OP16-096 | 8 | +1000 | 4 | 4 |
| 4 | Yamato | OP16-097 | 8 | não tem | 4 | 4 |
| 4 | Kouzuki Momonosuke | OP16-085 | 9 | +1000 | 4 | 4 |
| 4 | I've Come Here... To Cut Those Chains!!! | OP16-099 | 1 (Evento) | [Counter] +3000 | 4 | 4 |

- **Núcleo** (4 cópias na média e na melhor lista): Nami, Nico Robin, Shinobu de 2, Kin'emon, Momonosuke de 5,
  Yamato de 6, os dois Yamato de 8 (OP16-096 e OP16-097), Momonosuke de 9 e o I've Come Here... To Cut Those Chains!!!.
  São 40 das 50 cartas. As fontes de fora concordam: 4 de cada peça do combo desde o formato OP16, e "não mexa" na
  Shinobu de 2, no Momonosuke de 5, no Yamato de 6 nem nos dois Yamato de 8 (externo: LIM, EXB, RUSH, MERC, RED-3).
  Sobram uns 6 a 10 espaços para o meta (externo: RED-1, NOTE-K).
- **Onde a média e a melhor lista divergem**: a média troca 2 Roronoa Zoro por 2 **Shinobu de 4** (EB05-042: ao
  entrar, compra 2 e descarta 2). A lista do dossiê (a melhor lista) não tem a Shinobu de 4, mas o jogador baixou duas
  no turno de 4 DON!!: **(leitura)** ele usou mais de uma lista entre os dois torneios.
- **Nada ficou de fora**: as 3 listas somam exatamente estas cartas.
- **Todos os Personagens menos o Zoro são Land of Wano**, o tipo que o Líder e os efeitos de "jogar do descarte"
  pedem. O Zoro (Straw Hat Crew) entra pela proteção: se um Personagem seu seria removido por efeito do oponente, você
  pode pôr 3 cartas do descarte no fundo do deck no lugar; e ganha +3000 se há um Personagem de custo 12 ou mais
  (**(leitura)** o Momonosuke de 5 com a Shinobu de 2). Por não ser Land of Wano, o Yamato OP16-097 pode jogá-lo da
  mão, mas não devolvê-lo do descarte para a mão (pelo texto da carta).
- **Zoro, Shinobu de 4 e Yamato de 4 dividem as fontes** (ponto a conferir). As duas listas vencedoras do formato
  OP18 que achamos não têm Zoro (externo: GGG-18, ANNIN); no fórum, um jogador chama o Zoro de "obrigatório, pelo
  menos 2, com tanta remoção" e outro diz que atacar com ele só faz sentido contra deck sem remoção (externo: RED-1).
  A Shinobu de 4 é "utilidade se eu não acho o Kin'emon" para uns e "disputa o espaço de 4 com o Kin'emon, não vale"
  para outros (externo: RED-1, PECAN). O Yamato de 4 vai de 2 a 4 cópias (externo: RED-1, PECAN, DEIG, ANNIN, MERC).
- **Ground Death (OP14-096), a carta que a nossa lista não tem** (ponto a conferir). Está em quase toda lista de fora:
  4 na vencedora de 13/12/2026 (externo: GGG-18), 2 nos dois vídeos do OP18 (externo: DEIG, PECAN), média de 1,88 em
  8 listas de torneio do OP16 (externo: LIM), 3,0 e em todas as listas de uma loja japonesa no OP17 (externo: RUSH),
  3,5 nas listas premiadas do OP17 (externo: PORTAL-W), 2 ou 3 nos artigos de jogadores com resultado (externo:
  NOTE-K, NOTE-H) e 60% das 27 listas da comunidade (externo: EXB). A outra vencedora do OP18 não tem (externo: ANNIN).
  O texto: no [Main], vira 2 DON!! para anular o efeito de um Personagem de custo 5 ou menos no turno (3 DON!! no
  total, com o custo da carta); no [Counter], com 10 ou mais cartas no descarte, +4000 num Líder ou Personagem. As
  fontes usam o [Main] para tirar um [Blocker] na hora de fechar e o [Counter] para proteger também Personagem, o que
  o Chains não faz, e guardam 1 DON!! em pé para ele (externo: DEIG, NOTE-K, RED-3, PECAN).
- **Nenhuma carta tem [Trigger]**: a carta da Vida nunca foi aceita (0 de 38 vezes em que a pergunta apareceu). Das
  cartas que as fontes citam, só o Mahoroba (OP16-101) tem [Trigger] (devolve um Yamato do descarte para a mão) (pelo
  texto da carta).
- **Composição de Counter** do pacote: 84% do deck serve de Counter e 44% é de 2000 ou mais.

**Variantes de fora** (listas vencedoras do formato OP18):

| Lista | Torneio | O que muda em relação à nossa |
|---|---|---|
| Lista A (externo: GGG-18) | 1º lugar, torneio não oficial no Japão, 13/12/2026, jogadores não informados | +4 Ground Death, +2 Sanji de 2 (OP17-082); sem Zoro, Shinobu de 4 e Yamato de 4 |
| PirateParty (externo: ANNIN) | 1º lugar, loja cardshop Starch (Japão), 26/11/2026, jogadores não informados | +2 Shinobu de 4 (4), +2 Yamato de 4 (4), +2 Monkey.D.Luffy de 2 (OP16-095); 3 Momonosuke de 5 e 3 de 9; sem Otama e sem Zoro |

**Tech por confronto** (cartas de fora da lista que as fontes usam; texto conferido no `card.py`):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Ground Death | OP14-096 | [Main]: anula um Personagem de custo 5 ou menos (tira [Blocker]). [Counter]: +4000 com 10 no descarte | Geral; Rocks com Captain John (OP17-044); Enel; o Yamato de 4 do espelho | GGG-18, DEIG, PECAN, NOTE-K, NOTE-H, PROS-E, RUSH, LIM |
| Sanji de 2 | OP17-082 | Ao entrar, compra 2 e descarta 2: manda ao descarte o Yamato de 8 sem Counter; +3000 com um Personagem de custo 12 ou mais | Geral: conserta mão travada; o OP16-097 o joga da mão | GGG-18, RED-1, NOTE-K |
| Monkey.D.Luffy de 2 | OP16-095 | Ao entrar, dá [Unblockable] a um Personagem Land of Wano preto no turno: "um segundo Unblockable" | Para fechar contra [Blocker]; embaralha a conta de Counter do oponente | ANNIN, NOTE-H, NOTE-K, RUSH, EXB, LIM |
| Mahoroba | OP16-101 | +3000 no turno e, com 10 no descarte, K.O. num Personagem de custo 2 ou menos | Sabo OP13-004 e Luffy OP17-079, pelos custo 2 que secam a mão | NOTE-H |
| Portgas.D.Ace | OP16-094 | Uma vez por turno, dá 1 DON!! virado a um Land of Wano; ao sofrer K.O., o oponente descarta 2 | Jogada de 4 DON!! contra deck que reduz poder; "não busca carta" | NOTE-H; contra: NOTE-K, OPDG |
| Rebecca | OP05-091 | [Blocker]; ao entrar, devolve do descarte um Personagem preto de custo 3 a 7 (o Momonosuke de 5) | Deck agressivo; "contra tudo menos Mihawk" | NOTE-H, OPDG |
| Shirahoshi | OP05-082 | Vira e põe 2 do descarte no fundo do deck: o oponente com 6 ou mais na mão descarta 1; evita perder por fim do deck | Jogo longo. Não devolva ao deck os Yamato nem as peças do Momonosuke | NOTE-K |
| Perona | OP06-093 | Jogada de 4 DON!! com Counter +2000 quando falta o Kin'emon | Geral (formato OP16) | PROS-E, RUSH |
| Hallowed Glacier Slash | OP16-100 | [Counter] +3000; no [Main], reergue o Líder se um Personagem do oponente sofreu K.O. no turno | Substituto barato do Yamato de 4 | DEIG; contra: RED-3 |

## Começo de jogo: encher o descarte

**Quem começa não está decidido.** Nas 3 vezes em que a escolha foi dele, o jogador escolheu começar 1 vez e ir em
segundo 2; foi 3-1 começando e 4-1 em segundo. O global tem poucos jogos por confronto para separar.

> **As fontes de fora vão em segundo.** Em segundo o Kin'emon liga no Yamato de 6, sobra 1 carta a mais na mão e o
> Yamato de 6 sai com 6 DON!! no terceiro turno (externo: DEIG, OPDG, NOTE-K, RUSH). Na ranqueada online do formato
> OP18, o deck fez 47,5% em segundo (2.841 jogos) e 40,0% começando (2.420) (externo: OPLAY, pela ANNIN); no formato
> OP16, ir em segundo foi melhor em 19 de 28 confrontos, em 30.820 jogos (externo: TCGMM). As exceções que as fontes
> citam: contra o Enel OP15-058, começar (externo: SUGI, PROS-E); uma loja manda começar contra deck agressivo
> (externo: MERC) (ponto a conferir).

**Mulligan**: trocou a mão em 5 dos 9 jogos (5 vitórias) e manteve em 4 (2 vitórias). As mãos trocadas tinham, em
média, 2,0 cartas de custo 5 ou mais; as mantidas, 1,5. Cartas de custo 2 ou menos: 2,4 nas trocadas e 2,8 nas
mantidas. **(leitura)** A faixa de custo não separa as mãos; o arquivo não grava as cartas da mão, e com 9 jogos não
há regra a tirar.

- **O que as fontes mantêm**: Nami, Kin'emon e Nico Robin (externo: OPDG, RUSH, SUGI); o Yamato de 6 é a prioridade
  de um jogador com colocação em Flagship ("se você não joga um Yamato de 6 no turno 3, não há conversa") (externo:
  NOTE-K, TCGMM). Combinações que ficam: Nami e Kin'emon; Nico Robin e um Yamato de 8 para ela
  descartar; Kin'emon e Yamato de 6 ou Chains (externo: SUGI, MERC). A Shinobu de 2 e o Momonosuke de 5 não precisam
  estar na mão inicial (externo: MERC).
- **Onde elas discordam** (ponto a conferir): um guia manda devolver os Yamato de 8, o Momonosuke de 9 e o Ground
  Death (externo: OPDG); duas fontes ficam com o Yamato de 8 quando há Nico Robin para descartá-lo (externo: SUGI,
  MERC).

No turno de 3 DON!! o deck prepara o descarte: Nami (3 de 4 turnos) ou Nico Robin (2), com 1,8 DON!! no Líder, que
ataca. Em 1 dos 4 turnos o jogador não baixou nada.

- **Nami** (custo 1) olha 4 cartas, pega uma Land of Wano e **descarta o resto**. Pegou Nico Robin (3), o Chains (2),
  Momonosuke de 5 (2) e Momonosuke de 9 (2).
- **Nico Robin** (custo 1) descarta da mão um Personagem de custo 8 ou mais para comprar 2. Descartou o Yamato
  OP16-097 (4), o Momonosuke de 9 (3) e o Yamato OP16-096 (2): **(leitura)** é o jeito de pôr um Yamato de 8 no
  descarte para o Yamato de 6 trazer depois. As fontes dizem o mesmo e põem a meta do começo em ter 1 Yamato de 8 no
  descarte (externo: BANDAI, MERC, DEIG, NOTE-K). O Momonosuke de 9 também precisa estar lá para o fim de jogo
  (externo: PECAN, CREALM).
- **Kin'emon** (custo 4, vira custo 7 em campo) é a jogada de 4 e 5 DON!! (5 dos 9 turnos): olha 5 cartas, pega uma
  Land of Wano e descarta o resto. "Não há outra jogada de 4 ou 5 DON!! tão forte" (externo: RED-1, DEIG, SUGI). Ele
  tem 6000 e ataca no turno seguinte; um jogador admite ter esquecido (externo: BANDAI, DEIG). Com o Yamato de 6 já na
  mão, ele busca o Chains ou o Momonosuke de 5 (externo: PECAN, DEIG).
- **Shinobu de 4** e **Yamato de 4** também saíram no turno de 4 DON!! (2 e 1 vez). Três fontes só os baixam tarde,
  com 10 DON!! ou saindo do descarte, e usam como Counter até lá; outra os usa no 4 quando falta o Kin'emon (externo:
  RED-1, PECAN) (ponto a conferir).
- **O Yamato de 8 e o Momonosuke de 9 que vierem para a mão**: descarte pela Nico Robin ou dê como Counter, que eles
  voltam do descarte (externo: NOTE-K, MERC). Baixado da mão, o Yamato de 8 não ganha Rush (pelo texto da carta). O
  Yamato OP16-097 não tem Counter: não fica na mão para defender (externo: MERC; pelo texto da carta).

As escolhas que o dossiê registra depois de cada carta podem incluir outras escolhas do mesmo turno: leia os números
dos buscadores como aproximados.

## Meio de jogo: o Yamato de 6 traz o Yamato de 8 com Rush

O Líder (5000, 5 de Vida) não tem habilidade de ativar: todo Personagem Land of Wano jogado do descarte ganha [Rush]
no turno. O deck inteiro gira em torno disso. O Rush não tem limite por turno, e o que sai da mão não ganha Rush
(externo: ANNIN, MERC, PROS-0; pelo texto da carta). Regra de uma loja: decida a cada turno o que sai da mão e o que
sai do descarte; os Yamato de 8 saem, em princípio, do descarte (externo: MERC).

- **Yamato de 6** (OP16-098, 5000): ao entrar, compra 1 e descarta 1; e você pode descartá-lo do campo para jogar um
  Yamato preto de custo 8 do descarte. Foi baixado da mão só 8 vezes, mas ativado 32: **(leitura)** ele volta do
  descarte e é reusado turno após turno. Depois da ativação, o que entrou foi o Yamato OP16-097 (21) e o Yamato
  OP16-096 (12). Ele só joga Yamato de custo 8: não traz o Yamato de 4 (externo: RED-1, PECAN; pelo texto da carta).
  Baixado da mão, confira se há Yamato de 8 no descarte; se não houver, descarte um com o efeito de entrar (externo:
  SUGI, BANDAI).
- **Yamato OP16-097** (8000): ao entrar, devolve um Personagem Land of Wano de custo 6 ou menos do descarte para a mão
  e joga da mão um Personagem de custo 2 ou menos. Jogou Shimotsuki Ushimaru (13), Otama (9), Roronoa Zoro (3) e Nico
  Robin (3). **(leitura)** O que volta para a mão é, em geral, o Yamato de 6, e o ciclo recomeça.
- **Yamato OP16-096** (8000, Unblockable): ao sofrer K.O., joga um Yamato de custo 6 ou menos do descarte. É o
  Personagem que mais recebeu DON!! (27, mais que o Líder, com 24). Esse K.O. também joga o Yamato de 4 (pelo texto da
  carta; externo: PECAN).
- **I've Come Here... To Cut Those Chains!!!** (Evento de 1): no [Main], vira 6 DON!! para descartar 5 cartas do topo
  do deck e jogar um Land of Wano de custo 6 ou menos do descarte (com Rush). Saiu em 2 dos 4 turnos de 7 DON!! e em 4
  dos 5 de 8 DON!!; trouxe o Yamato de 6 (12) e o Kin'emon (5). Também é Counter de +3000 no Líder (5 vezes). Os 5 do
  topo ajudam a cavar as peças do combo (externo: RED-1). A regra de uma loja: mão grande e DON!! sobrando, [Main];
  mão pequena e Vida em perigo, Counter (externo: MERC). Contra Líder que ganha poder, como o Franky, um jogador o
  guarda para defender (externo: PECAN).
- **Otama** (custo 2): com um Personagem de custo 8 ou mais em campo, vira e dá −2000 num Personagem do oponente
  (6 ativações: Bonney EB05-001, Tashigi OP12-031, Law OP13-031, Kalifa OP18-100, Kaku OP18-099). A ordem: primeiro o
  Yamato de 8 ou o Momonosuke de 9, depois a Otama, depois o ataque; e só vale com ataques sobrando no turno (externo:
  MERC, SUGI). É "a única interação do deck com a mesa" e por isso há quem jogue 3 ou 4 (externo: RED-1, NOTE-K, OPDG).

> **O Yamato de 6 não fica em campo.** Ele entra, compra e descarta, e sai do campo para trazer um Yamato de 8 com
> Rush; o Yamato OP16-097 o devolve para a mão. **(leitura)** Para o ciclo andar, precisa haver um Yamato de 8 no
> descarte: é para isso que a Nico Robin, a Nami e o Kin'emon descartam.

> **Qual Yamato de 8 trazer.** O jogador da amostra trouxe mais o OP16-097 (21 contra 12). As fontes de fora puxam
> para o OP16-096: "tento armar o Unblockable o mais cedo possível; se dão K.O. nele, você ganha", e quem passou a
> priorizá-lo diz que começou a ganhar mais (externo: RED-1, RED-2). A regra que mais se repete: falta peça do próximo
> combo (Momonosuke de 5 ou Shinobu de 2), traga o OP16-097 e recupere a peça; senão, o OP16-096 (externo: RED-1,
> RED-3, BANDAI). Contra remoção fácil, o OP16-096; contra pouca interação, o OP16-097 (externo: OPDG). Contra os
> [Trigger] de K.O. do Spandam, o OP16-096 (externo: DEIG) (ponto a conferir).

- **O que o OP16-097 devolve** (ponto a conferir): o rascunho leu que, em geral, é o Yamato de 6. As fontes põem na
  frente a peça que falta ao combo do Momonosuke (Momonosuke de 5 ou Shinobu de 2); o Yamato de 6 só quando não há
  Chains, combo nem outro Yamato de 6; senão, uma carta de Counter +2000 (externo: SUGI, MERC, RED-1, RED-3, BANDAI).
- **O custo 2 que o OP16-097 joga**: [Blocker] (Ushimaru) com o Momonosuke de 9 contra deck agressivo; Nami ou Nico
  Robin para cavar; Otama para a mesa. "Não jogar também é escolha frequente": a Otama e o Luffy de 2 são Counter de
  2000 na mão (externo: NOTE-K, SUGI, MERC). Um Ushimaru só no descarte basta, porque o OP16-097 o reusa (externo:
  NOTE-K, PECAN).

## Fim de jogo: os dois Momonosuke

Com 9 ou mais DON!!, o fim de jogo junta os dois Momonosuke. O turno de 10 DON!! (21 turnos) teve 4,0 ataques em
média.

- **Shinobu de 2** (OP16-087): ao entrar, pode se descartar para comprar 1 e dar +20 de custo a um Momonosuke no
  turno. Saiu em 7 dos 21 turnos de 10 DON!!, e o alvo foi o Momonosuke de 5 (8 de 13 escolhas). O efeito é ao entrar:
  o Momonosuke de 5 vai para o campo **antes** dela (externo: NOTE-K, SUGI; pelo texto da carta).
- **Momonosuke de 5** (OP16-084, 0 de poder): com custo 20 ou mais, você pode descartá-lo do campo; com 9 ou mais
  DON!!, joga o Momonosuke de 9 do descarte (com Rush). Saiu em 7 dos 21 turnos de 10 DON!! e foi ativado 8 vezes. Os
  dois custam 7 DON!!, mas o efeito pede 9 DON!! no campo: começando, é o quinto turno (externo: SUGI; pelo texto da
  carta). A mão não diminui com o combo (externo: SUGI). Guarde-o e a Shinobu de 2 para o fim: dá para usá-los como
  Counter, mas gastar todos acaba com o combo (externo: MERC). Um jogador guarda mais Momonosuke de 5 que Shinobu de 2
  (externo: RED-1).
- **Momonosuke de 9** (OP16-085, 6000, [Blocker]): ao entrar, joga do descarte um Land of Wano de custo 6 ou menos que
  não seja Momonosuke (com Rush). Trouxe o Yamato de 6 (5 de 10) e o Kin'emon (3). Foi o [Blocker] mais usado (7). Com
  um Yamato de 8 do turno anterior vivo, dá para deixá-lo em pé como [Blocker] (externo: SUGI). Começando, há quem o
  baixe da mão com 9 DON!! (externo: OPDG).

> **A ordem do turno de 10 DON!!.** Momonosuke de 5, Shinobu de 2 nele (custo 25), ative o Momonosuke de 5 para jogar
> o Momonosuke de 9 do descarte, e com ele o Yamato de 6; ative o Yamato de 6 para um Yamato de 8. **(leitura)**
> Montada das escolhas registradas; o dossiê não grava a ordem dentro do turno, e o Momonosuke de 9 precisa já estar
> no descarte. As fontes acrescentam os ataques: **o Yamato de 6 que veio do descarte ataca antes de ser ativado**,
> porque a ativação não pede que ele esteja em pé, e o Yamato de 8 entra e ataca de novo (externo: BANDAI, RUSH, SUGI;
> pelo texto da carta). E ataque com o que já está em campo antes de começar o combo (externo: RED-1, PECAN).

- **O que se ganha**: Líder 5000, Yamato de 6 5000, Momonosuke de 9 6000 e Yamato de 8 8000, todos no mesmo turno
  (externo: DEIG, RED-3). Com 3 DON!! sobrando, um jogador iguala os ataques (6000, 6000, 6000 e 8000) contra deck com
  pouco Counter de 2000, ou faz degraus (5000, 5000, 7000 e 9000) com a Vida do oponente cheia, e guarda 1 DON!!
  (externo: SUGI). Outros deixam 1 ou 2 DON!! em pé para o Chains ou o Ground Death (externo: NOTE-K, RED-3, DEIG).
- **Fechar**: o OP16-096 não pode ser bloqueado; quem fecha contra [Blocker] usa também o Luffy de 2 (OP16-095) ou o
  [Main] do Ground Death (externo: RUSH, MERC, NOTE-K, ANNIN).

## Plano de turnos para treinar

1. **3 DON!!: Nami ou Nico Robin.** Encha o descarte, de preferência com um Yamato de 8, e o resto do DON!! no Líder,
   que ataca. Antes disso, com 1 e 2 DON!!, as fontes fazem o mesmo: Nami e Nico Robin (externo: OPDG, SUGI, RED-1).
2. **4 e 5 DON!!: Kin'emon.** Pega mais uma Land of Wano e descarta o resto; a Shinobu de 4 é a outra opção.
3. **6 DON!!: Yamato de 6.** Compre 1, descarte 1 e descarte o Yamato de 6 para jogar um Yamato de 8 com Rush. Baixado
   da mão, ative-o antes de atacar com o Líder, para um [Trigger] não tirá-lo antes; depois o Líder de 5000 e então o
   Yamato de 8: "o 5000 o oponente defende, e o 8000 passa" (externo: SUGI).
4. **7 e 8 DON!!: Chains e o ciclo.** O Chains joga o Yamato de 6 do descarte, que traz o Yamato de 8; o Yamato
   OP16-097 devolve o Yamato de 6 para a mão e joga um Personagem de custo 2. As fontes usam este turno para deixar o
   combo do Momonosuke pronto para o seguinte (externo: RED-1, RED-3).
5. **9 e 10 DON!!: os Momonosuke.** Shinobu de 2 no Momonosuke de 5, que traz o Momonosuke de 9, que traz o Yamato de
   6, que traz um Yamato de 8: todos com Rush. Repita o combo nos turnos seguintes (externo: RED-1, RED-3).

## Ataque: Vida ou Personagens

O padrão é a Vida (115 de 156 ataques, 74%), mas com o oponente em 3 de Vida quase metade dos ataques foi em
Personagem (21 de 47). Com 2 de Vida ou menos, quase só o Líder (9 de 69 em Personagem).

- **Alvos que apareceram**: Charlotte Pudding OP17-109 (4), Kid & Killer EB01-003 (3), Lilith OP07-111 (3), Usopp
  OP17-080 (3), Kaku OP18-099 (3) e a Bonney EB05-001 (2).
- **Quem ataca**: Líder (46), Yamato OP16-097 (30), Yamato OP16-096 (30), Yamato de 6 (15), Momonosuke de 9 (14) e
  Kin'emon (10).
- **(leitura)** Os atacantes grandes são os que entram do descarte com Rush: o deck ataca muito nos turnos em que
  revive.
- **O que as fontes dizem**: o básico é o Líder do oponente, porque com tantos Counter de 2000 o deck seca a mão dele
  (externo: RED-2, RED-3, SUGI). As exceções que citam: limpar os corpos pequenos de um deck de muitos custo baixo e
  bater num [Blocker] virado com 8000 (externo: RED-2, SUGI). O deck "não ataca corpos" de propósito: interage com a
  mesa pelo volume de ataques e pela Otama (externo: RED-3, PROS-0).
- **Sempre ataque com o Líder**, mesmo de 5000 contra quem defende de graça: às vezes o oponente quer a carta da Vida
  (externo: PECAN, SHONEN-1).
- **Antes do combo**: ataque primeiro com a mesa que já está em campo, para o caso de um [Trigger] mandá-la para o
  fundo do deck, e com o Sanji de 2 ou o Zoro de +3000 antes de ativar o Momonosuke de 5, que tira o custo 12 do campo
  (externo: RED-1, PECAN, NOTE-K; pelo texto da carta). O Yamato de 6 baixado da mão, que não ataca no turno, vira o
  Yamato de 8 antes do primeiro ataque, pelo mesmo motivo (externo: SUGI) (ponto a conferir).

## Defesa: Counter, bloqueio e Trigger

Com 5 de Vida, o jogador usou Counter em 5 dos 14 ataques em que podia; com 4, em 8 de 17; com 3, em 13 de 20; com 1,
em 8 de 11. Com 2 de Vida, bloqueou 4 dos 14 ataques.

- **Quanto pagar**: defendeu a maior parte dos ataques que pediam 1000 ou 2000 (20 de 28 e 10 de 14), poucos dos que
  pediam 3000 ou 4000 (3 de 10 e 3 de 13) e quase nenhum de 6000 ou mais (1 de 16). Um jogador do OP18 deixou passar
  um ataque de 12000: "um ataque grande é melhor que muitos ataques constantes" (externo: DEIG).
- **Guardar a mão**: a mão é defesa e também material do próximo turno; com Vida sobrando, tomar algum dano e guardar
  a mão rende mais no fim (externo: MERC). Outro jogador usa os Counter de 2000 depois de tomar o primeiro ou o
  segundo ataque (externo: RED-2). O deck chega ao fim de jogo com a mão cheia de Counter, e o oponente sente isso
  (externo: BRICK, PROS-0).
- **Com qual carta**: Momonosuke de 9 (7), Yamato de 6 (7), Roronoa Zoro (7), Yamato OP16-096 (7), Shinobu de 2 (6),
  Chains (5, +3000 no Líder) e Momonosuke de 5 (4). **(leitura)** O Yamato de 6 e o Yamato de 8 dados como Counter vão
  para o descarte, de onde o deck os traz de volta. Um guia japonês diz que o Yamato de 6 não tem Counter; tem +1000,
  e o jogador da amostra o usou 7 vezes (pelo texto da carta; externo: SUGI).
- **Yamato de 4** (EB05-046): no ataque do oponente, descartando 1 carta da mão, o Líder passa a 7000 de base se há 10
  ou mais cartas no descarte; com o oponente com um Personagem de 8000 de base ou mais, ele é [Blocker] de 8000. O
  dossiê não separa essa ativação das outras. A habilidade **não é uma vez por turno**: vale a cada ataque (externo:
  PECAN; pelo texto da carta). As fontes descartam para ela as cartas de Counter 1000 e os Yamato, que voltam depois
  (externo: DEIG), e chamam o efeito de "um Counter de 2000 permanente" que dificulta o oponente fechar (externo:
  DEIG, PECAN, RED-1). O ponto fraco: sai do campo fácil (externo: PECAN, RED-1).
- **Proteger Personagem**: o Yamato OP16-097 foi o mais atacado e o mais protegido (5 de 13). Shimotsuki Ushimaru (5
  ataques), Momonosuke de 9 (7) e Kin'emon (5) quase não foram protegidos. As fontes protegem o OP16-097, que não tem
  efeito ao sofrer K.O., e deixam o OP16-096 morrer, porque ele volta com o Yamato de 6 (externo: NOTE-K, RED-2).
- **Blockers usados**: Momonosuke de 9 (7) e Shimotsuki Ushimaru (5). O Ushimaru "segura os ataques de 7000 ou mais e
  poupa a mão" (externo: NOTE-H).
- **Trigger**: a lista não tem [Trigger].
- **O que vence este deck**, segundo as fontes: o Líder de 6000 ou mais na defesa, que pede DON!! em cada ataque de
  5000 (externo: PROS-0, NOTE-K, TCGMM); a pressão cedo, que gasta a mão antes de o descarte ficar pronto (externo:
  RUSH, MERC, TCGMM); a cura de Vida e os [Blocker], que aumentam os ataques necessários (externo: RUSH); e a mão
  travada sem Yamato de 6 cedo (externo: NOTE-K, NOTE-N, TCGMM).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos). Nenhum confronto tem jogos
suficientes para dizer o lado:

| Confronto | Vitórias | Leitura |
|---|---|---|
| Rocks.D.Xebec OP17-039 | 40% (5) | amostra pequena |
| Luffy ST10-002 | 0% (4) | amostra pequena |
| Enel OP15-058 | 33% (3) | amostra pequena |
| Luffy OP13-001 | 33% (3) | amostra pequena |
| Luffy OP18-022 | 100% (2) | amostra pequena |
| Franky OP18-021 | 50% (2) | amostra pequena |
| Buggy OP09-042 | 0% (2) | amostra pequena |
| Saint Gunko OP18-060 | 50% (2) | amostra pequena |
| Spandam OP18-079 | 0% (2) | amostra pequena |
| Nico Robin OP09-062 | 0% (1) | amostra pequena |
| Luffy OP17-079 | 0% (1) | amostra pequena |
| Sabo OP13-004 | 100% (1) | amostra pequena |
| Enel OP05-098 | 0% (1) | amostra pequena |

Nos torneios do pacote (vitórias-derrotas): 1-1 contra Trafalgar Law OP14-001, 1-0 contra Krieg OP15-001, Marco
OP08-002, Vegapunk OP07-097, Luffy OP18-022, Roronoa Zoro OP12-020 e Spandam, 0-1 contra Luffy OP17-079.

Números de fora: nenhum por confronto no formato OP18. No geral, o deck fez 44,0% em 5.261 jogos da ranqueada online
na semana antes de 04/12/2026, com 0,5% de uso (externo: OPLAY, pela ANNIN). No Japão, de 14/11 a 14/12/2026, é o 24º
deck, com 0,7% das 913 listas premiadas (externo: PORTAL). A tabela por confronto que existe é do formato OP16 (TCG
Matchmaking, 30.820 jogos, sem os jogos de cada confronto; começando / em segundo): Enel OP15-058 41,8% / 40,9%, Luffy
OP13-001 36,6% / 36,4%, Sabo 46,1% / 60%, Krieg 25% / 41,7%, Roronoa Zoro OP12-020 68,3% / 57,1% (externo: TCGMM).
Os Líderes mais jogados no Japão nesse mês, e por isso os confrontos mais prováveis: Rocks 15,9%, Buggy Azul 12,5%,
Luffy OP13-001 9,2%, Franky 7,9% e Spandam 6,7% (externo: PORTAL).

Como jogar cada um:

- **Law OP14-001**: 1-1. **(leitura)** A Bonney EB05-001 é carta do Law: a Otama deu −2000 nela 2 vezes e o jogador
  bateu nela 2 vezes, e ela é o motor do Law. Sem jogos suficientes para uma regra. As fontes de fora não cobrem o
  confronto (a parte paga da ANNIN cobre e não foi lida). O banimento de 28/11 proíbe a Bonney com o Luffy OP13-001 e
  com o Law OP01-002, não com este Law (externo: PORTAL).
- **Spandam**: 1-0 nesta amostra, 0 de 2 no global. **(leitura)** A Kalifa OP18-100 e o Kaku OP18-099, cartas do
  Spandam, levaram −2000 da Otama e ataques (o Kaku, 3). Dois vídeos do OP18, uma vitória e uma derrota (externo:
  PECAN, DEIG). Os [Trigger] dele mandam Personagem para o fundo do deck: ataque com a mesa antes de fazer o combo, e
  traga o OP16-096, que volta se sofrer K.O. (externo: PECAN, DEIG). Com 0 de Vida ele não joga o Buster Call
  (OP18-117), e o combo do Momonosuke dá ataques para tirar a última Vida (externo: PECAN). A derrota veio da cura de
  Vida e do Teach dele no fim (externo: DEIG). Vá em segundo: "negamos o segundo ao Spandam" (externo: DEIG).
- **Rocks.D.Xebec OP17-039 (40%, 5 jogos)**: as fontes se dividem, e são do formato OP17. Um jogador com colocação em
  Flagship passou de "levemente favorável" a "desfavorável" ("há mais jogadores de Rocks bons"); uma loja diz
  levemente favorável, pelos ataques com Rush antes de os grandes dele se juntarem (externo: NOTE-K, RUSH) (ponto a
  conferir). O Ground Death anula o Captain John (OP17-044), que, virado, obriga a atacar só nele (externo: PECAN,
  DEIG; pelo texto da carta). O Rocks tira o Yamato de 4 de campo com facilidade (externo: PECAN).
- **Luffy ST10-002 (0%, 4 jogos)**: o Líder vermelho e roxo tem 6000, e as fontes põem os Líderes de 6000 entre os
  piores confrontos, porque cada ataque de 5000 do Líder e do Yamato de 6 pede DON!! (pelo texto da carta; externo:
  PROS-0, NOTE-K). Num jogo gravado do OP18 contra o "Luffy RP" (vitória; o Líder identificado pela cor no texto da
  carta), o oponente pôs todo o DON!! no Líder para um ataque de 12000; o jogador deixou passar e baixou o Ushimaru para
  o caso de se repetir. O perigo é o Luffy de 10 (OP05-119), que dá turno extra (externo: DEIG).
- **Enel OP15-058 (33%, 3 jogos)**: desfavorável ou equilibrado em todas as fontes, todas do formato OP16 (externo:
  OPDG, SUGI, PROS-E, RUSH, TCGMM). Duas mandam começar (externo: SUGI, PROS-E). Ele pressiona cedo, tira Vida e
  Counter e impede o deck de explodir no fim (externo: TCGMM). O plano: Kin'emon, Chains e o combo do Momonosuke duas
  vezes; ataques de 6000, ou ataques de 5000 seguidos para ver se ele tem o Counter; o Yamato de 8 será removido, então
  tenha o próximo (externo: SUGI). O +4000 do Ground Death vale muito numa corrida de Vida (externo: PROS-E).
- **Luffy OP13-001 (33%, 3 jogos)**: desfavorável para um jogador com colocação em Flagship (o Luffy Vermelho/Verde,
  formato OP17) (externo: NOTE-K); 36% começando e em segundo no formato OP16 (externo: TCGMM).
- **Luffy OP17-079 (0%, 1 jogo)**: o Luffy preto de Elbaph é desfavorável para três fontes: os custo 2 de poder alto
  atacam e secam a mão antes do combo de 9 DON!! (externo: NOTE-H, RUSH, MERC). Defenda o mínimo enquanto a Vida
  deixa, guarde as peças do combo e use o [Blocker] do Momonosuke de 9 (externo: MERC). Um jogador que passou a
  eliminatória de loja virou o confronto com o Mahoroba (OP16-101), acertando um custo 2 por partida (externo: NOTE-H).
  Outro diz equilibrado: ruim começando, bom em segundo (externo: NOTE-K).
- **Sabo OP13-004 (100%, 1 jogo)**: difícil para o mesmo jogador, pelo mesmo motivo do Luffy de Elbaph, e com a mesma
  resposta, o Mahoroba (externo: NOTE-H). 46% começando e 60% em segundo no formato OP16 (externo: TCGMM).
- **Nico Robin OP09-062 (0%, 1 jogo)**: a Robin Roxa/Amarela do formato OP17 era favorável ou levemente favorável:
  pouca dependência de [Trigger]; pressione antes de a Charlotte Linlin começar a curar (externo: NOTE-K, RUSH; o
  Líder identificado pelo texto da carta).
- **Franky OP18-021 (50%, 2 jogos)**: no OP18, 1-1 num vídeo (externo: PECAN). As cartas de Estágio na mão dele valem
  Counter +3000 (pelo texto da carta): guarde o Chains para defender em vez de jogá-lo na curva; quando ele guarda
  Estágio para defender, tem menos para ciclar (externo: PECAN).
- **Buggy OP09-042 (0%, 2 jogos)**: as fontes não cobrem este Buggy (a parte paga da ANNIN cobre e não foi lida). O
  conselho de fórum "ataque a Vida sem parar, não a mesa" é do Buggy OP16-041, outro Líder (externo: RED-2).
- **Saint Gunko OP18-060 (50%, 2 jogos)**: só um jogo de loja do lado dele, sem plano; o jogador da Gunko contou a mão
  do Yamato "pura de Counter" no fim (externo: BRICK).
- **Os outros**: um jogo cada; sem jogos suficientes para dizer como jogar. As fontes não cobrem Luffy OP18-022, Enel
  OP05-098, Krieg, Marco nem Vegapunk.

Outros Líderes que as fontes citam (formatos OP16 e OP17): favoráveis, o Mihawk Verde e o Kaido Roxo (externo:
NOTE-K, RUSH, MERC, NOTE-N) e o Marshall.D.Teach OP16-080, que só redireciona um ataque por turno (externo: OPDG,
SHONEN-1; 78,7% em segundo, TCGMM); desfavoráveis, a Nami OP11-041, "o pior confronto" (externo: OPDG, RED-2,
PORTAL-W; 24% e 34%, TCGMM), a Hancock Azul/Amarela e o Ace Vermelho (externo: NOTE-K, RUSH). Contra o Karoo OP18-001,
uma vitória no OP18: tire cedo os Personagens com Banish e guarde Counter na mão (externo: PECAN).

## Os números da amostra

Tirados do dossiê do pacote `2026-12-14` (9 jogos de um jogador).

### Mulligan

| | Jogos | Vitórias | Custo 2 ou menos | Custo 3 | Custo 4 | Custo 5 ou mais | Eventos | Cartas com Counter |
|---|---|---|---|---|---|---|---|---|
| Trocou | 5 | 5 | 2,4 | 0 | 0,4 | 2,0 | 0,2 | 6,6 |
| Manteve | 4 | 2 | 2,8 | 0 | 0,5 | 1,5 | 0,2 | 4,8 |

Médias por mão. O arquivo grava a faixa de custo, não as cartas.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogou | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 4 | Nami (3), Nico Robin (2) | 1,0 | 1 de 4 |
| 4 | 5 | Kin'emon (2), Shinobu de 4 (2), Yamato de 4 (1) | 1,2 | 0 de 5 |
| 5 | 4 | Kin'emon (3), Momonosuke de 5 (1) | 1,0 | 0 de 4 |
| 6 | 5 | Yamato de 6 (3), Kin'emon (1), Nami (1) | 2,4 | 0 de 5 |
| 7 | 4 | Yamato de 6 (2), Chains (2) | 3,3 | 0 de 4 |
| 8 | 5 | Chains (4), Nami (1), Yamato de 6 (1), Nico Robin (1) | 4,0 | 0 de 5 |
| 9 | 4 | Momonosuke de 9 (2), Momonosuke de 5 (1), Shinobu de 2 (1), Yamato de 6 (1) | 3,0 | 0 de 4 |
| 10 | 21 | Momonosuke de 5 (7), Shinobu de 2 (7), Chains (6), Nami (3), Momonosuke de 9 (3) | 4,0 | 3 de 21 |

- Só as cartas baixadas da mão: o que voltou do descarte não entra na tabela.
- DON!! anexado: Yamato OP16-096 27, Líder 24, Yamato OP16-097 16, Momonosuke de 9 10, Kin'emon 4.
- DON!! sobrando: 0,7 ou menos em todas as faixas.
- Ativações: Yamato de 6 32, Momonosuke de 5 8, Otama 6.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 12 | 5 |
| 4 | 17 | 6 |
| 3 | 26 | 21 |
| 2 | 28 | 5 |
| 1 | 22 | 4 |
| 0 | 10 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Podia usar Counter | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|---|
| 5 | 14 | 14 | 5 | 0 | 9 |
| 4 | 18 | 17 | 8 | 1 | 9 |
| 3 | 22 | 20 | 13 | 1 | 8 |
| 2 | 14 | 8 | 4 | 4 | 6 |
| 1 | 17 | 11 | 8 | 4 | 5 |
| 0 | 5 | 3 | 3 | 0 | 2 |

Por margem pedida (defendidos / ataques): 1000: 20 de 28; 2000: 10 de 14; 3000: 3 de 10; 4000: 3 de 13; 5000: 4 de
9; 6000 ou mais: 1 de 16.

Ataques do oponente em Personagens: 38, com Counter em 7 e bloqueio em 2.

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. Quase todas são dos formatos OP16 e
OP17 (a coluna "Data" diz). As seções pagas dos artigos japoneses não foram lidas (onde diz "só a parte aberta").
PORTAL e PORTAL-W são duas páginas do mesmo site e contam como uma fonte só.

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| DEIG | Deighvyyd (YouTube) | 08/12/2026 (OP18) | lista comentada + 3 jogos no simulador (Luffy ST10-002, Spandam, Luffy verde/roxo) | criador de conteúdo; "lista vencedora de regional" só na descrição, não confirmada; 1 vitória, 1 derrota, 1 desconexão | https://www.youtube.com/watch?v=S7ygxn5zbhk |
| PECAN | Straw Hat Pecan (YouTube) | 23/11/2026 (OP18) | lista + 4 jogos no simulador (Franky 2, Spandam, Karoo) | criador de conteúdo; 3-1; primeira semana do formato | https://www.youtube.com/watch?v=2bpGiIj3io0 |
| BRICK | Brick City Tcg (YouTube) | 22/11/2026 (OP18) | jogo de loja, lado da Gunko | jogador de loja; transcrição em holandês, fragmentada | https://www.youtube.com/watch?v=ZJoktMWyI2o |
| RED-1 | r/OnePieceTCG, "Updated Black Yamato Decklists?" | 13/11/2026 (OP18) | fórum | jogadores de loja, sem credencial; um diz jogar só este deck | https://www.reddit.com/r/OnePieceTCG/comments/1xvg7hh/decklist_discussion_updated_black_yamato_decklists/ |
| RED-2 | r/OnePieceTCG, "Black OP16 Yamato Help" | 26/06/2026 (OP16) | fórum | um comentário 2º numa loja | https://www.reddit.com/r/OnePieceTCG/comments/1ug7wdv/black_op16_yamato_help/ |
| RED-3 | r/OnePieceTCG, "Black yamato deck build advice?" | 17/06/2026 (OP16) | fórum | um comentário vencedor de loja, sem lista | https://www.reddit.com/r/OnePieceTCG/comments/1u8121e/black_yamato_deck_build_advice/ |
| OPDG | OPDeckGuide, "Yamato OP16 Deck Guide" | sem data (OP16) | guia escrito com lista, mulligan, curva e confrontos | sem autor nem credencial | https://opdeckguide.com/deck-guides/yamato-op16/ |
| SHONEN-1 | Shonen TCG, "OP-16 Black Yamato Deck Guide" | 03/06, rev. 12/10/2026 (OP16) | guia escrito | redação, sem jogos; teve erros de regra corrigidos | https://www.shonentcg.com/blog/op-16-yamato-deck-guide |
| SHONEN-2 | Shonen TCG, "Black Yamato Matchups and Build" | 23/06, rev. 12/10/2026 (OP16) | guia de confrontos | só repassa a estatística da TCGMM | https://www.shonentcg.com/blog/op-16-black-yellow-yamato-deck-guide |
| BANDAI | página oficial, "RECOMMENDED DECKS (Black) Yamato" | lançamento do OP16 | receita oficial | oficial, teórica; o texto troca os dois Yamato de 8 | https://en.onepiece-cardgame.com/feature/deck/deck_106.php |
| CREALM | Cardsrealm, Pedro Braga | 12/06/2026 (OP16) | comentário de lista vencedora no Japão | o autor não jogou; dois erros de texto de carta | https://onepiece.cardsrealm.com/en-us/articles/one-piece-tcg-deck-tech-monoblack-yamato-op16 |
| NOTE-K | 鼠 (note) | 08/09/2026 (OP17) | artigo de lista, como jogar e confrontos | lista com colocação em Flagship (não diz qual) | https://note.com/karashime_4869/n/n748c042b89f3 |
| NOTE-H | ハンガーさん (note, só a parte aberta) | 12/09/2026 (OP17) | artigo pago | campeão da 3on3 Winter Cup; passou a eliminatória de loja com o deck | https://note.com/rikuatommy/n/n0d3efbbb894f |
| NOTE-N | のどか (note, só a introdução) | 12/07 a 13/10/2026 (OP16 e OP17) | artigo pago | 4 Flagships, 4 vezes 4-1 (declarado) | https://note.com/pure_hyena3762/n/n2d474144bfe2 |
| SUGI | すぎの (note) | 03/06/2026 (OP16) | roteiro de turnos, mulligan e prioridades | nenhuma declarada; texto detalhado e conferido no texto das cartas | https://note.com/tasty_hare970/n/n75c82b20b812 |
| MERC | loja mercardop | 18/11/2026 (lista OP17 + EB05) | artigo de loja | nenhuma; sem jogos próprios declarados | https://www.mercardop.jp/article-detail/116 |
| RUSH | Card Rush (redação) | 06/10/2026 (OP17) | resumo de loja com taxa de uso das cartas | loja; listas campeãs de Flagship do OP17 | https://cardrush.media/onepiece/articles/41 |
| ANNIN | あんにん (note, só a parte aberta) | 04/12/2026 (OP18) | artigo sobre lista vencedora | nenhuma; texto com cara de gerado em série; cita o OPlayTCG | https://note.com/annin0809/n/n0224749a4bf0 |
| PROS-E | PROS編集部 (note, só a parte aberta) | 04/07/2026 (OP16) | partida comentada contra o Enel roxo | site de guias | https://note.com/pros_02/n/ncb4139b9524d |
| PROS-0 | PROS編集部 (note, só a parte aberta) | 29/05/2026 (antes do lançamento) | teoria | site de guias; sem jogos | https://note.com/pros_02/n/n416e560881a0 |
| PORTAL-W | TCG PORTAL, wiki do deck | atualizado em 14/12/2026 | resultados de loja e listas | agregador; seções de jogo vazias; 76 colocações | https://tcg-portal.jp/onepiece/deck-guides/85 |
| PORTAL | tcg-portal.jp, análise do meta | 14/11 a 14/12/2026 (OP18) | participação no meta | 913 listas premiadas de torneios japoneses | https://tcg-portal.jp/onepiece/meta-analysis |
| GGG-18 | gumgum.gg (site de listas, sem relação com este projeto) | até 13/12/2026 (OP18) | listas de torneio | 2 listas: 1º de torneio não oficial no Japão; 12º de 14 numa loja | https://gumgum.gg/one-piece/decklists/leader/OP16-079/yamato/OP18 |
| LIM | Limitless One Piece, deck 104 | 20/06 a 25/07/2026 (OP16) | resultados de torneio presencial | 8 colocações; melhor, 5º numa Treasure Cup | https://onepiece.limitlesstcg.com/decks/104 |
| EXB | exburst.dev, arquétipo OP16-079 | atualizado em 10/12/2026 | listas da comunidade | 27 listas de construtor, formatos misturados | https://exburst.dev/opcg/archetypes/OP16-079 |
| TCGMM | TCG Matchmaking (pela cópia da OPDeckGuide e pelo r/OnePieceTCG) | 23/06/2026 (OP16) | ranqueada online | 30.820 jogos, 49,3%; sem jogos por confronto | https://opdeckguide.com/meta-analysis/Black-Yamato-op16-stats/ |
| OPLAY | OPlayTCG (números citados pela ANNIN) | 7 dias antes de 04/12/2026 (OP18) | ranqueada online | 5.261 jogos, 44,0%; fonte direta não aberta | https://note.com/annin0809/n/n0224749a4bf0 |
