# Franky Verde/Roxo (OP18): guia do deck

> **Rascunho para revisão (10/12/2026).** Escrito pela rotina do meta a partir do pacote `2026-12-09`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #02 (#1) e top 8 do TORNEIO
> GUMGUM FIGHT: FERIADÃO NA GRAND LINE (#2). Amostra: 12 jogos (9 vitórias) de 3 jogadores, em 12 partidas
> gravadas nos torneios do pacote, com 1174 decisões; nenhum replay falhou. Torneios do pacote: 🗓️ TORNEIO GUMGUM
> MAROTO DO FERIADO (encerrado em 09/12/2026, 19 jogadores), Semanal NovaEraTCG #02 (08/12/2026, 11 jogadores),
> 📋 TORNEIO GUMGUM FIGHT: FERIADÃO NA GRAND LINE (07/12/2026, 28 jogadores). Os matchups vêm do TCG Matchmaking,
> fila `LWS1BillionBounty`. **A amostra é pequena** (12 jogos; 4 deles do campeão do Semanal, 4-0): leia os
> números como "o que estes jogadores fizeram", não como estatística.
>
> **Por que há rascunho novo**: o guia publicado (revisado em 04/12/2026) continua no ar. A lista média deste
> pacote difere da lista do deck em 5 cópias (+3 White Hobby Horse 1, +1 The Franky Family; −2 Shoot Down That
> Flag., −1 Luffy de 4, −1 Luffy de 6). Os confrontos globais são os mesmos do guia publicado. As decisões da
> revisão de 04/12 (um Estágio por vez, ir em segundo, o mulligan, o Spandam) estão mantidas aqui, marcadas como
> **(revisão de 04/12)**; os pontos a conferir são o que a amostra nova muda ou põe em dúvida. Onde está marcado
> **(leitura)** é interpretação da rotina, não dado. A lista (`op18-franky.json`) e o perfil do bot
> (`op18-franky.profile.json`) não mudam antes da revisão.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 7 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 21:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação num torneio de 20 ou mais (FERIADÃO NA GRAND LINE · #2 4-1). A coluna "No deck" é a lista
publicada (`op18-franky.json`).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista | No deck |
|---|---|---|---|---|---|---|---|
| 4 | Nami | EB02-017 | 1 | +1000 | 4 | 4 | 4 |
| 4 | Iceburg | OP18-061 | 2 | +1000 | 4 | 4 | 4 |
| 3 | Monkey.D.Luffy | PRB02-005 | 4 | +1000 | 2,1 | 0 | 4 |
| 4 | Sanji & Pudding | EB02-035 | 5 | não tem | 2,67 | 0 | 4 |
| 4 | Zoro & Sogeking | OP18-027 | 5 | não tem | 3,81 | 3 | 4 |
| 1 | The Franky Family | OP18-072 | 5 | +1000 | 1,71 | 4 | 0 |
| 1 | Monkey.D.Luffy | EB02-061 | 6 | não tem | 1,05 | 0 | 2 |
| 4 | Franky | OP18-034 | 6 | não tem | 4 | 4 | 4 |
| 4 | Mamaragan | OP15-078 | 0 (Evento) | [Counter] +1000 | 2,29 | 0 | 4 |
| 4 | Gum-Gum Giant | OP09-078 | 1 (Evento) | [Counter] +4000 | 3,48 | 2 | 4 |
| 2 | Shoot Down That Flag. | OP18-038 | 1 (Evento) | não tem | 2,29 | 0 | 4 |
| 4 | Thousand Sunny | OP18-075 | 5 (Estágio) | +3000 (pelo Líder) | 4 | 4 | 4 |
| 4 | Shark Submerge 3 | OP18-076 | 5 (Estágio) | +3000 (pelo Líder) | 4 | 4 | 4 |
| 3 | White Hobby Horse 1 | OP18-077 | 5 (Estágio) | +3000 (pelo Líder) | 2 | 3 | 0 |
| 4 | Mini-Merry | OP18-078 | 5 (Estágio) | +3000 (pelo Líder) | 3,71 | 4 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 1 (4), Iceburg (4), Franky de 6 (4), Thousand Sunny
  (4), Shark Submerge 3 (4), Zoro & Sogeking (3,81), Mini-Merry (3,71).
- **O que mudou em relação ao deck publicado**: entram 3 **White Hobby Horse 1** (o quarto Estágio: compra 1 e
  devolve 1 DON!! ao entrar; virado, dá [Rush: Character] a um Personagem Straw Hat) e 1 **The Franky Family**
  ([Blocker]; K.O. num Estágio seu para dar −3000 a um Personagem do oponente no turno em que entrou). Saem 2
  Shoot Down That Flag., 1 Luffy de 4 e 1 Luffy de 6. Com o White Hobby Horse 1, a lista passa de 12 para 15
  Estágios.
- **Duas construções na amostra** (as três listas do dossiê, por colocação do jogador):
  - A do **campeão do Semanal (4-0)** é quase a média: 2 The Franky Family e 3 Mini-Merry em vez de 1 e 4. Joga
    os 4 Luffy de 4, Sanji & Pudding, Mamaragan, Gum-Gum Giant e 3 White Hobby Horse 1.
  - A do **2º do Feriadão (4-1)**, a "melhor lista" da tabela, é outra: sem Luffy de 4, Sanji & Pudding,
    Mamaragan e Shoot Down That Flag.; com 3 Tom (OP18-070, traz 2 Estágios do descarte), 4 Charlotte Pudding
    (OP08-067), 2 Nico Robin (OP18-031), 4 The Franky Family, 3 Luffy de 9 (OP18-118) e 2 Shanks (OP17-022).
  - A média ficou entre as duas, e por isso a The Franky Family entrou com 1 cópia tendo média 1,71.
- **Ficaram de fora** (média pesada de cópias): Charlotte Pudding OP08-067 (1,14), Nico Robin OP18-031 (0,95),
  Tom OP18-070 (0,86), Monkey.D.Luffy OP18-118 (0,86), Shanks OP17-022 (0,67), Tony Tony.Chopper OP18-029 (0,43).
- **Composição de Counter** do pacote: 42% do deck serve de Counter e 21% é de 2000 ou mais. **(leitura)** A conta
  do pacote parece não contar os Estágios, que valem +3000 pela habilidade do Líder: com eles, seriam 15 cartas a
  mais de Counter grande.

## Plano de jogo

Deck de **Estágios**: o Líder (5000 de poder, 4 de Vida) joga da mão um Estágio de custo 5 ou menos pagando
DON!! −1, e todo Estágio na mão vale Counter +3000. Cada Estágio, ao entrar, compra 1 e devolve 1 DON!! virado.

- **Um Estágio em campo por vez** (revisão de 04/12): jogar um Estágio só quando não há nenhum, com prioridade para
  o **Shark Submerge 3** (defesa); o **Thousand Sunny** para finalizar, quando o oponente não tem defesa; a
  **Mini-Merry** por último. O **White Hobby Horse 1** é novo na lista e a revisão não o colocou nessa ordem.
- **Quais Estágios o Líder jogou** nesta amostra (escolhas depois da habilidade): Shark Submerge 3 (13), Thousand
  Sunny (12), Mini-Merry (4), White Hobby Horse 1 (2). A ordem da revisão aparece nos dados.
- **Ativações dos Estágios em campo**: Thousand Sunny 15 (desvirou Franky de 6 8 vezes, Zoro & Sogeking 3,
  Sanji & Pudding 2), Mini-Merry 6 (DON!! para o Líder 6, Zoro & Sogeking 5, Franky de 6 4), White Hobby Horse 1
  2 (as duas no Franky de 6). **(leitura)** Com o White Hobby Horse 1, o Franky de 6 ataca no turno em que entra.
- **Franky de 6** (joga da mão um Straw Hat ou Franky Family de custo 5 ou menos e, com um Estágio de custo 5 ou
  mais, vira um Personagem de custo 6 ou menos do oponente): jogado 8 vezes nos 8 turnos de 6 DON!!. O que ele
  trouxe: Zoro & Sogeking (12), Iceburg (7), Sanji & Pudding (5).
- **Iceburg de 2** (olha 5, pega até 2 Estágios ou cartas Water Seven) é a jogada de 4 DON!! (4 vezes em 6 turnos). As
  escolhas depois dele: Franky de 6 (13), Shark Submerge 3 (7), Thousand Sunny (7), Mini-Merry (6).
- **The Franky Family**: ativou 3 vezes (K.O. no próprio Estágio para dar −3000) e bloqueou 5 vezes.

## Quem começa

**Ir em segundo** (revisão de 04/12), apesar de o deck não ter tanta preferência.

Nesta amostra, começando, 4-2; em segundo, 5-1. Quem ganhou a escolha foi em segundo em 5 de 9 vezes (começou
em 4). O pacote não traz o global separado por quem começa. Os dois lados venceram; a amostra não desmente nem
confirma a revisão.

## Mulligan

Trocaram a mão em 6 dos 12 jogos (5 vitórias); mantiveram em 6 (4 vitórias).

- O **campeão do Semanal trocou 3 das 4 mãos** e venceu as 4.
- Por faixa de custo, as mãos trocadas tinham 1,0 carta de custo 2 ou menos; as mantidas, 1,3. As trocadas
  tinham 1 carta de custo 5 ou mais (Estágio ou Personagem: o arquivo não separa) em 5 de 6.
- **A regra da revisão de 04/12**: trocar só a mão com Estágios e nada mais; o Franky de 6 e o Iceburg seguram a
  mão. O arquivo não grava as cartas da mão, então não dá para conferir se as mãos trocadas eram "só Estágios".

## Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 6 | Charlotte Pudding OP08-067 (2), Iceburg (1) | 1,2 | 3 de 6 |
| 4 | 6 | Iceburg (4), Shoot Down That Flag. (1), Nami de 1 (1), Luffy de 4 (1) | 1,2 | 1 de 6 |
| 5 | 4 | Nico Robin OP18-031 (2), Zoro & Sogeking (2) | 1,0 | 0 de 4 |
| 6 | 8 | Franky de 6 (8), Shoot Down That Flag. (2), Nami de 1 (1) | 1,8 | 0 de 8 |
| 7 | 5 | Franky de 6 (2), Iceburg (2), Tom (1), Sanji & Pudding (1) | 2,0 | 1 de 5 |
| 8 | 10 | Franky de 6 (4), Zoro & Sogeking (4), Nami de 1 (2), The Franky Family (2) | 3,3 | 0 de 10 |
| 9 | 5 | Franky de 6 (3), Iceburg (2), Zoro & Sogeking (2) | 3,4 | 0 de 5 |
| 10 | 15 | Franky de 6 (5), Luffy de 9 OP18-118 (4), Tom (2), Shanks (2) | 3,6 | 2 de 15 |

- A tabela conta só as cartas pagas pelo custo; os Estágios que entram pela habilidade do Líder não aparecem.
- Sobra de DON!!: abaixo de 1 por turno, exceto com 9 DON!! (1,2).
- DON!! anexado: Líder 55, **Nami de 1 18**, Zoro & Sogeking 15, Franky de 6 12, Nico Robin OP18-031 8.
  **(leitura)** A Nami de 1 (2000) recebendo DON!! é ataque extra com o campo largo; no guia anterior ela tinha 15.

## Habilidade do Líder

"Todo Estágio na sua mão tem Counter +3000. [Activate: Main] [Once Per Turn] DON!! −1: jogue da mão um Estágio
de custo 5 ou menos."

- Ativada 33 vezes em 59 turnos do registro (56%). Por turno: T3 3 de 6, T4 0 de 6, T5 1 de 6, T6 3 de 6, T7 4
  de 6, T8 4 de 6, T9 3 de 5, T10 2 de 6. **Ninguém ativou no turno 4** (a jogada desse turno foi o Iceburg).
- **Estágio na mão como Counter**: 19 Counters no Líder foram Estágios (Thousand Sunny 5, Shark Submerge 3 5,
  Mini-Merry 5, White Hobby Horse 1 4), mais da metade dos 34 Counters da amostra.
- **A regra** (revisão de 04/12): um Estágio por vez, o Shark Submerge 3 primeiro; com um Estágio em campo, os
  outros ficam na mão como Counter +3000.

## Ataque: Vida ou Personagens

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 16 | 1 |
| 4 | 24 | 4 |
| 3 | 18 | 11 |
| 2 | 28 | 0 |
| 1 | 29 | 2 |
| 0 | 13 | 0 |

- No total: 128 ataques no Líder e 18 em Personagens (12% em Personagens).
- **Bate em Personagem com o oponente em 3 de Vida** (11 de 29 ataques, 38%); com 2 de Vida ou menos, quase só no
  Líder (2 de 72).
- Alvos: Prisoner of Impel Down OP16-042 (3), Buggy OP16-048 (3), Charlotte Pudding OP17-109 (2).
- Atacantes: Líder 55, Franky de 6 30, Zoro & Sogeking 23, Nami de 1 7, Sanji & Pudding 7, The Franky Family 7.

## Counter e bloqueio

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 20 | 8 | 1 | 11 |
| 3 | 20 | 9 | 1 | 10 |
| 2 | 12 | 6 | 1 | 5 |
| 1 | 11 | 5 | 0 | 6 |
| 0 | 9 | 6 | 1 | 2 |

- **Defende desde a primeira Vida**: Counter em 8 de 20 ataques com 4 de Vida e em 6 de 9 com 0. Diferente do
  guia anterior, aqui não cresce tanto com a Vida baixa (5 de 11 com 1 de Vida).
- **Por margem pedida**: 1000 em 70% (16 de 23), 2000 em 35% (6 de 17), 3000 em 67% (8 de 12), 4000 em 18% (2 de
  11), 5000 em 1 de 7. **(leitura)** A margem de 3000 é a do Estágio na mão: é a que mais se paga.
- **Com qual carta**: os Estágios 19, Mamaragan 4, Gum-Gum Giant 4 (só com 1 de Vida ou menos), Nami de 1 3,
  Charlotte Pudding OP08-067 2, Iceburg 2.
- **Bloqueio**: 4 no Líder, todos da The Franky Family (5 bloqueios no total), a única carta com [Blocker] da
  lista. Ela não estava no deck publicado.
- **Proteger Personagem**: o oponente atacou Personagens 27 vezes; 10 levaram Counter. Zoro & Sogeking foi
  protegido em 6 de 8; The Franky Family em 2 de 7; Franky de 6 em 1 de 4.

## Trigger

Cartas da lista média com [Trigger]: Shoot Down That Flag. (2). Na amostra, a pergunta da carta da Vida apareceu
32 vezes e a resposta foi "sim" em 2. O arquivo não registra qual carta saiu da Vida.

## Descarte

O **Gum-Gum Giant** pode descartar 1 carta, e o **Luffy de 6** troca Vida por mão. O arquivo não registra o que
foi descartado. Com a habilidade do Líder, cada Estágio jogado é um Counter +3000 a menos na mão: é o "descarte"
que importa neste deck **(leitura)**. Na lista do 2º do Feriadão, o **Tom** descarta 1 carta para trazer 2
Estágios do descarte, mas ele não está na lista média.

## Matchups

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos). Os números são os mesmos do
guia publicado:

| Confronto | Vitórias | Leitura |
|---|---|---|
| Buggy OP09-042 | 64% (285) | favorável |
| Luffy OP18-022 | 58% (72) | favorável |
| Espelho | 50% (140) | espelho |
| Nico Robin EB05-010 | 47% (100) | levemente desfavorável |
| Law OP14-001 | 45% (150) | levemente desfavorável |
| Saint Gunko OP18-060 | 43% (363) | desfavorável |
| Enel OP15-058 | 43% (185) | desfavorável |
| Luffy OP13-001 | 43% (232) | desfavorável |
| Rocks.D.Xebec OP17-039 | 42% (398) | desfavorável |
| Luffy ST10-002 | 39% (283) | desfavorável |
| Sabo OP13-004 | 38% (91) | desfavorável |
| Luffy & Ace ST30-001 | 36% (80) | desfavorável |
| Spandam OP18-079 | 31% (119) | desfavorável |
| Ms. All Sunday OP18-041 | 22% (64) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 2-1 contra Buggy, 1-1 contra Spandam, 1-1 contra Jewelry Bonney,
1-0 contra Luffy OP16-022, 1-0 contra Rocks.D.Xebec, 1-0 contra Karoo, 1-0 contra Yamato OP06-022, 1-0 contra
Shirahoshi.

Como jogar:

- **Spandam (31%, 119 jogos)**: muito ruim com as listas atuais (revisão de 04/12). Nesta amostra, 1-1: o campeão
  do Semanal venceu o Spandam, e o jogador de 1-4 perdeu. O pacote não traz como foi cada jogo.
- **Ms. All Sunday (22%, 64 jogos)**: atacar tudo antes dos 9 DON!! dela (revisão de 04/12, lida como a Ms. All
  Sunday). Sem jogo contra ela nesta amostra.
- **Buggy (64%)**: favorável no global; 2-1 na amostra.

As notas abaixo são **(leitura)**: o pacote não traz como jogar além dos resultados.

- **Xebec (42%) e Gunko (43%)**: os dois confrontos mais jogados no global, desfavoráveis; 1-0 contra o Xebec na
  amostra, nenhum jogo contra o Gunko.
- **O global continua ruim**: só Buggy e Luffy OP18-022 são favoráveis. A amostra (9-3) é melhor que o global,
  mas é de 12 jogos, e 5 deles contra Líderes que não estão na fila global (Jewelry Bonney, Karoo, Yamato,
  Shirahoshi, Luffy OP16-022).
