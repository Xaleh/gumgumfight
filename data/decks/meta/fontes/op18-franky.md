# Franky Verde/Roxo (OP18): a lista e como jogar

**O Franky é um deck de Estágios: o Líder joga da mão um Estágio de custo 5 ou menos pagando DON!! −1, e todo
Estágio na mão vale Counter +3000.** São 12 Estágios de custo 5 na lista, e cada um, ao entrar, compra 1 e devolve
1 DON!! virado. O deck segura o jogo tirando Personagens do oponente (o Franky de 6 vira um, a The Franky Family
tira −3000) até montar o campo, e fecha com muitos ataques pelo Thousand Sunny: 3,6 ataques por turno com 10 DON!!.
O Líder tem 5000 de poder e 4 de Vida.

> **Revisado pelo dono do projeto em 11/12/2026** (rascunho de 10/12/2026; a primeira versão do guia foi revisada
> em 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-09` (torneios da semana). Este Líder
> entrou no pacote por: top 8 do Semanal NovaEraTCG #02 (#1) e top 8 do TORNEIO GUMGUM FIGHT: FERIADÃO NA GRAND
> LINE (#2). Amostra: 12 jogos (9 vitórias) de 3 jogadores, em 12 partidas gravadas nos torneios do pacote, com
> 1174 decisões; nenhum replay falhou. Torneios do pacote: 🗓️ TORNEIO GUMGUM MAROTO DO FERIADO (encerrado em
> 09/12/2026, 19 jogadores), Semanal NovaEraTCG #02 (08/12/2026, 11 jogadores), 📋 TORNEIO GUMGUM FIGHT: FERIADÃO
> NA GRAND LINE (07/12/2026, 28 jogadores). Os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. **A
> amostra é pequena** (12 jogos; 4 deles do campeão do Semanal, 4-0): leia os números como "o que estes jogadores
> fizeram", não como estatística. O rascunho novo saiu porque a lista média do pacote diferia da lista do deck em
> 5 cópias; os seis pontos dele foram conferidos na revisão de 11/12 (seção "Revisão", no fim). As decisões da
> revisão de 04/12 (um Estágio por vez, ir em segundo, o mulligan, a Ms. All Sunday) continuam e estão marcadas
> **(revisão de 04/12)**. Onde ainda está marcado **(leitura)**, é interpretação do rascunho que nenhuma das
> revisões comentou. A lista (`op18-franky.json`) e o perfil do bot (`op18-franky.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo, apesar de o deck não ter tanta preferência.
- O Franky de 6 e o Iceburg seguram a mão; a mão só com Estágios se troca.
- Um Estágio em campo por vez: jogue um pelo Líder só quando não há nenhum, o Shark Submerge 3 primeiro. Os outros
  ficam na mão como Counter +3000.
- Segure o jogo tirando Personagens do oponente: o Franky de 6 vira um, e a The Franky Family, baixada no turno,
  tira −3000 de um deles para você remover batendo.
- Quando o campo estiver montado, feche com muitos ataques: o Thousand Sunny entra quando o oponente não tem
  defesa. A Mini-Merry vem por último.
- Use Counter desde a primeira Vida. A The Franky Family é o único [Blocker] da lista.

## Lista de referência (a lista do deck, com 2 The Franky Family)

A lista de referência continua a do deck publicado (revisão de 11/12: o deck do Franky não tem um padrão, e cada
jogador joga com a sua variação), com 2 **The Franky Family** no lugar de 2 Shoot Down That Flag. (revisão: "pelo
menos 2"). A coluna "Média" é a média das 7 listas deste Líder dos torneios Standard encerrados no site nos últimos
60 dias (peso total 21: cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor
lista" é a de melhor colocação num torneio de 20 ou mais (FERIADÃO NA GRAND LINE · #2 4-1).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Nami | EB02-017 | 1 | +1000 | 4 | 4 |
| 4 | Iceburg | OP18-061 | 2 | +1000 | 4 | 4 |
| 4 | Monkey.D.Luffy | PRB02-005 | 4 | +1000 | 2,1 | 0 |
| 4 | Sanji & Pudding | EB02-035 | 5 | não tem | 2,67 | 0 |
| 4 | Zoro & Sogeking | OP18-027 | 5 | não tem | 3,81 | 3 |
| 2 | The Franky Family | OP18-072 | 5 | +1000 | 1,71 | 4 |
| 2 | Monkey.D.Luffy | EB02-061 | 6 | não tem | 1,05 | 0 |
| 4 | Franky | OP18-034 | 6 | não tem | 4 | 4 |
| 4 | Mamaragan | OP15-078 | 0 (Evento) | [Counter] +1000 | 2,29 | 0 |
| 4 | Gum-Gum Giant | OP09-078 | 1 (Evento) | [Counter] +4000 | 3,48 | 2 |
| 2 | Shoot Down That Flag. | OP18-038 | 1 (Evento) | não tem | 2,29 | 0 |
| 4 | Thousand Sunny | OP18-075 | 5 (Estágio) | +3000 (pelo Líder) | 4 | 4 |
| 4 | Shark Submerge 3 | OP18-076 | 5 (Estágio) | +3000 (pelo Líder) | 4 | 4 |
| 4 | Mini-Merry | OP18-078 | 5 (Estágio) | +3000 (pelo Líder) | 3,71 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 1 (4), Iceburg (4), Franky de 6 (4), Thousand Sunny
  (4), Shark Submerge 3 (4), Zoro & Sogeking (3,81), Mini-Merry (3,71).
- **O que mudou em relação ao deck publicado**: entram 2 The Franky Family; saem 2 Shoot Down That Flag. A média
  deste pacote ia além: 3 **White Hobby Horse 1** (OP18-077) e 1 The Franky Family no lugar de 2 Shoot Down That
  Flag., 1 Luffy de 4 e 1 Luffy de 6 (5 cópias de diferença). A revisão manteve a lista publicada; o White Hobby
  Horse 1 fica como variação (ver "Meio de jogo").
- **Duas construções na amostra** (as três listas do dossiê, por colocação do jogador):
  - A do **campeão do Semanal (4-0)** é quase a média: 2 The Franky Family e 3 Mini-Merry. Joga os 4 Luffy de 4,
    Sanji & Pudding, Mamaragan, Gum-Gum Giant e 3 White Hobby Horse 1.
  - A do **2º do Feriadão (4-1)**, a "melhor lista" da tabela, é outra: sem Luffy de 4, Sanji & Pudding,
    Mamaragan e Shoot Down That Flag.; com 3 Tom (OP18-070, traz 2 Estágios do descarte), 4 Charlotte Pudding
    (OP08-067), 2 Nico Robin (OP18-031), 4 The Franky Family, 3 Luffy de 9 (OP18-118) e 2 Shanks (OP17-022).
- **Ficaram de fora da média** (média pesada de cópias): Charlotte Pudding OP08-067 (1,14), Nico Robin OP18-031
  (0,95), Tom OP18-070 (0,86), Monkey.D.Luffy OP18-118 (0,86), Shanks OP17-022 (0,67), Tony Tony.Chopper OP18-029
  (0,43).
- **Composição de Counter** do pacote: 42% do deck serve de Counter e 21% é de 2000 ou mais. **(leitura)** A conta
  do pacote parece não contar os Estágios, que valem +3000 pela habilidade do Líder.

## Começo de jogo: Iceburg e os buscadores

**Vá em segundo** (revisão de 04/12), apesar de o deck não ter tanta preferência. Nesta amostra, começando, 4-2; em
segundo, 5-1. Quem ganhou a escolha foi em segundo em 5 de 9 vezes. A amostra não desmente nem confirma a revisão.

> **O que segura a mão.** O Franky de 6 e o Iceburg seguram a mão; a mão só com Estágios se troca (revisão de 04/12,
> mantida em 11/12).

Trocaram a mão em 6 dos 12 jogos (5 vitórias); mantiveram em 6 (4 vitórias). O campeão do Semanal trocou 3 das 4
mãos e venceu as 4. As mãos trocadas tinham 1 carta de custo 5 ou mais (Estágio ou Personagem: o arquivo não
separa) em 5 de 6; o arquivo não grava as cartas da mão, então não dá para conferir se eram "só Estágios".

- **Iceburg** (custo 2) olha 5 e pega até 2 Estágios ou cartas Water Seven. É a jogada de 4 DON!! (4 vezes em 6
  turnos). As escolhas depois dele: Franky de 6 (13), Shark Submerge 3 (7), Thousand Sunny (7), Mini-Merry (6).
- **Nami de 1** e **Shoot Down That Flag.** também saíram nos turnos de 4 DON!!.
- **Zoro & Sogeking** é a jogada do turno de 5 DON!! (2 de 4; as outras 2 foram a Nico Robin OP18-031, de fora da
  lista).

## Meio de jogo: um Estágio por vez, o Franky de 6 e a The Franky Family

A habilidade do Líder: "Todo Estágio na sua mão tem Counter +3000. [Activate: Main] [Once Per Turn] DON!! −1: jogue
da mão um Estágio de custo 5 ou menos." Ativada 33 vezes em 59 turnos do registro (56%); ninguém ativou no turno 4
(a jogada desse turno foi o Iceburg).

> **Um Estágio em campo por vez.** Jogue um Estágio só quando não há nenhum em campo (não dá para ter dois), com
> prioridade para o Shark Submerge 3, sempre para a defesa. O Thousand Sunny fica para finalizar e a Mini-Merry vem
> por último. Com um Estágio já em campo, os outros ficam na mão como Counter +3000 (revisão de 04/12).

- **Quais Estágios o Líder jogou** nesta amostra: Shark Submerge 3 (13), Thousand Sunny (12), Mini-Merry (4),
  White Hobby Horse 1 (2). A ordem da revisão aparece nos dados.
- **Shark Submerge 3**: no ataque do oponente, vira e dá +1000 no Líder de 5000 ou menos e em até 2 Personagens.
- **Mini-Merry**: vira e entrega 1 DON!! virado a até 4 dos seus. 6 ativações: DON!! para o Líder 6, Zoro &
  Sogeking 5, Franky de 6 4.

> **Segurar o jogo tirando Personagens.** A ideia do deck é ir segurando o jogo, tirando Personagens do oponente,
> até montar um campo para atacar e finalizar com muitos ataques pelo Thousand Sunny (revisão de 11/12).

- **Franky de 6** (joga da mão um Straw Hat ou Franky Family de custo 5 ou menos e, com um Estágio de custo 5 ou
  mais, vira um Personagem de custo 6 ou menos do oponente): jogado nos 8 turnos de 6 DON!!. O que ele trouxe: Zoro
  & Sogeking (12), Iceburg (7), Sanji & Pudding (5).
- **The Franky Family** ([Blocker]; K.O. num Estágio seu para dar −3000 a um Personagem do oponente no turno em que
  entrou): ativou 3 vezes e bloqueou 5. A revisão gosta de pelo menos 2: ela diminui o poder do Personagem do
  oponente para removê-lo batendo.
- **White Hobby Horse 1** (variação, fora da lista de referência: compra 1 e devolve 1 DON!! ao entrar; virado, dá
  [Rush: Character] a um Personagem Straw Hat): a ideia dele é o controle, com o Personagem que entra atacando
  outro Personagem do oponente. Com o Franky de 6 faz sentido: o Franky vira um Personagem do oponente e abre espaço
  para bater com o [Rush: Character] (revisão de 11/12). Nas duas ativações da amostra, o alvo foi o Franky de 6.

O DON!! que não paga carta vai para o Líder (55), a Nami de 1 (18), Zoro & Sogeking (15) e o Franky de 6 (12).
**(leitura)** A Nami de 1 (2000) recebendo DON!! é ataque extra com o campo largo. Sobra de DON!!: abaixo de 1 por
turno, exceto com 9 DON!! (1,2).

## Fim de jogo: campo largo e o Thousand Sunny

O deck termina com campo largo e ataques repetidos: 3,3 ataques por turno com 8 DON!!, 3,4 com 9 e 3,6 com 10.

> **O Thousand Sunny é para finalizar.** Ele entra quando o oponente não tem defesa (revisão de 04/12).

- **Thousand Sunny** (DON!! −2 e vira para desvirar um Personagem Straw Hat de 7000 ou menos): 15 ativações,
  desvirando o Franky de 6 (8), Zoro & Sogeking (3) e Sanji & Pudding (2).
- **Luffy de 6** tem [Rush] se o oponente tem 5 ou mais DON!!; ao atacar, devolve 2 DON!! ativos para desvirar e
  põe 1 carta da sua Vida na mão. Ele ataca duas vezes e custa Vida.
- Com 10 DON!!, o Franky de 6 (5) continua a jogada mais comum; o Luffy de 9 (4), o Tom (2) e o Shanks (2) são da
  outra construção.

## Plano de turnos para treinar

1. **3 e 4 DON!!: Iceburg.** Olhe 5 e pegue até 2 Estágios ou cartas Water Seven. Sem ele, Shoot Down That Flag. ou
   Nami de 1. Pelo Líder, um Estágio quando não há nenhum em campo: o Shark Submerge 3 primeiro.
2. **5 DON!!: Zoro & Sogeking.** Um corpo grande para o campo (2 dos 4 turnos de 5 DON!!; os outros 2 foram a Nico
   Robin OP18-031, da outra construção).
3. **6 DON!!: Franky de 6.** Jogue da mão um Straw Hat ou Franky Family de custo 5 ou menos e, com um Estágio de
   custo 5 ou mais, vire um Personagem de custo 6 ou menos do oponente.
4. **7 e 8 DON!!: Franky de 6 ou The Franky Family.** Tire os Personagens do oponente: a The Franky Family, baixada
   no turno, dá −3000 a um deles para você remover batendo. O turno de 8 DON!! já tem três ataques.
5. **9 e 10 DON!!: fechar.** Franky de 6, Zoro & Sogeking ou Iceburg; com o campo montado e o oponente sem defesa, o
   Thousand Sunny para os ataques repetidos.

## Ataque: Vida ou Personagens

No total: 128 ataques no Líder e 18 em Personagens (12% em Personagens). Bateram em Personagem com o oponente em 3
de Vida (11 de 29 ataques, 38%); com 2 de Vida ou menos, quase só no Líder (2 de 72).

> **Tirar Personagens até montar o campo.** A ideia do deck é ir segurando o jogo, tirando Personagens do oponente,
> até montar um campo para atacar e finalizar (revisão de 11/12). A resposta não cita alvos.

- **Alvos**: Prisoner of Impel Down OP16-042 (3), Buggy OP16-048 (3), Charlotte Pudding OP17-109 (2).
- **Atacantes**: Líder 55, Franky de 6 30, Zoro & Sogeking 23, Nami de 1 7, Sanji & Pudding 7, The Franky Family 7.

## Defesa: Counter, bloqueio e Trigger

**Defenda desde a primeira Vida.** Counter em 8 de 20 ataques com 4 de Vida e em 6 de 9 com 0. Nesta amostra o uso
não cresce tanto com a Vida baixa (5 de 11 com 1 de Vida).

- **O mesmo Estágio serve de Counter**: 19 Counters no Líder foram Estágios (Thousand Sunny 5, Shark Submerge 3 5,
  Mini-Merry 5, White Hobby Horse 1 4), mais da metade dos 34 Counters da amostra.
- **Quanto pagar**: a margem de 1000 em 70% (16 de 23), a de 3000 em 67% (8 de 12) e a de 2000 em 35% (6 de 17);
  4000 ou mais, pouco. **(leitura)** A margem de 3000 é a do Estágio na mão: é a que mais se paga.
- **As outras cartas**: Mamaragan 4, Gum-Gum Giant 4 (só com 1 de Vida ou menos), Nami de 1 3, Iceburg 2.
- **Bloqueio**: 4 no Líder, todos da The Franky Family (5 bloqueios no total), a única carta com [Blocker] da
  lista.
- **Proteger Personagem**: o oponente atacou Personagens 27 vezes; 10 levaram Counter. Zoro & Sogeking foi
  protegido em 6 de 8; The Franky Family em 2 de 7; Franky de 6 em 1 de 4.
- **Trigger**: a lista só tem [Trigger] no Shoot Down That Flag. (2). A pergunta da carta da Vida apareceu 32 vezes
  e a resposta foi "sim" em 2. O arquivo não registra qual carta saiu da Vida.

## Detalhes que decidem

- **Estágio jogado é Counter a menos**: com a habilidade do Líder, cada Estágio jogado é um Counter +3000 a menos
  na mão: é o "descarte" que importa neste deck **(leitura)**.
- **A The Franky Family no turno em que entra**: o −3000 só vale se ela foi jogada no turno, e custa um Estágio seu
  em campo (K.O.). **(leitura)** Baixe, ative e ataque o Personagem enfraquecido no mesmo turno.
- **Descarte**: o Gum-Gum Giant pode descartar 1 carta, e o Luffy de 6 troca Vida por mão. O arquivo não registra o
  que foi descartado. Na outra construção, o Tom descarta 1 carta para trazer 2 Estágios do descarte.

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos). Os números são os mesmos da
versão anterior do guia:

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

Nos torneios do pacote (vitórias-derrotas): 2-1 contra Buggy, 1-1 contra Spandam, 1-1 contra Jewelry Bonney, 1-0
contra Luffy OP16-022, 1-0 contra Rocks.D.Xebec, 1-0 contra Karoo, 1-0 contra Yamato OP06-022, 1-0 contra
Shirahoshi.

Como jogar cada um:

- **Spandam (31%, 119 jogos)**: um jogo ruim, porque o deck depende de Personagens em campo e o Spandam remove com
  os [Trigger] que vêm da Vida. O plano é bater primeiro e desenvolver o campo depois, para não ser pego pelos
  [Trigger] durante os ataques (revisão de 11/12). Nesta amostra, 1-1.
- **Ms. All Sunday (22%, 64 jogos)**: atacar tudo antes dos 9 DON!! dela (revisão de 04/12, lida como a Ms. All
  Sunday: o Mr.0 & Ms. All Sunday custa 9). Sem jogo contra ela nesta amostra.

As notas abaixo são **(leitura)**: nenhuma das revisões as comentou.

- **Buggy (64%)**: favorável no global; 2-1 na amostra.
- **Xebec (42%) e Gunko (43%)**: os dois confrontos mais jogados no global, desfavoráveis; 1-0 contra o Xebec na
  amostra, nenhum jogo contra o Gunko.
- **O global continua ruim**: só Buggy e Luffy OP18-022 são favoráveis. A amostra (9-3) é melhor que o global, mas
  é de 12 jogos, e 5 deles contra Líderes que não estão na fila global.

## Os números da amostra

As tabelas dos 12 jogos da amostra, para conferir o que o guia diz.

### Mulligan

Trocaram a mão em 6 dos 12 jogos (5 vitórias); mantiveram em 6 (4 vitórias). Por faixa de custo, as mãos trocadas
tinham 1,0 carta de custo 2 ou menos; as mantidas, 1,3. As trocadas tinham 1 carta de custo 5 ou mais em 5 de 6.

### Habilidade do Líder por turno

Ativada 33 vezes em 59 turnos: T3 3 de 6, T4 0 de 6, T5 1 de 6, T6 3 de 6, T7 4 de 6, T8 4 de 6, T9 3 de 5, T10 2
de 6.

### Curva (por DON!! do turno)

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

A tabela conta só as cartas pagas pelo custo; os Estágios que entram pela habilidade do Líder não aparecem.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 16 | 1 |
| 4 | 24 | 4 |
| 3 | 18 | 11 |
| 2 | 28 | 0 |
| 1 | 29 | 2 |
| 0 | 13 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 20 | 8 | 1 | 11 |
| 3 | 20 | 9 | 1 | 10 |
| 2 | 12 | 6 | 1 | 5 |
| 1 | 11 | 5 | 0 | 6 |
| 0 | 9 | 6 | 1 | 2 |

- **Por margem pedida**: 1000 em 70% (16 de 23), 2000 em 35% (6 de 17), 3000 em 67% (8 de 12), 4000 em 18% (2 de
  11), 5000 em 1 de 7.
- **Com qual carta**: os Estágios 19, Mamaragan 4, Gum-Gum Giant 4, Nami de 1 3, Charlotte Pudding OP08-067 2,
  Iceburg 2.

## Revisão

Respostas do dono do projeto em 11/12/2026 aos pontos deixados em aberto no rascunho de 10/12:

1. **Lista (White Hobby Horse 1)**: "Pode continuar": o deck do Franky não tem um padrão, e várias pessoas jogam
   com variações que funcionam para cada uma. O guia lê que a lista publicada continua a de referência, e não a
   média.
2. **Lista (The Franky Family)**: o dono do projeto gosta de pelo menos 2 cópias: ela diminui o poder do
   Personagem do oponente para removê-lo batendo. O guia põe 2 no lugar de 2 Shoot Down That Flag., as cartas que
   a média deste pacote também tirou; a resposta não diz de onde tirar.
3. **Plano (White Hobby Horse 1)**: a ideia dele é o controle, com o Personagem que entra tentando remover outro do
   oponente. Com o Franky de 6 faz sentido, porque o Franky vira um Personagem do oponente e abre espaço para bater
   com o [Rush: Character]. A resposta não diz onde ele entra na ordem dos Estágios.
4. **Mulligan**: a regra de 04/12 continua (trocar só a mão com Estágios e nada mais; o Franky de 6 e o Iceburg
   seguram a mão).
5. **Ataque em Personagens**: a ideia do deck é ir segurando o jogo, tirando Personagens, até montar um campo para
   atacar e finalizar com muitos ataques pelo Thousand Sunny. A resposta não cita alvos.
6. **Spandam**: é um jogo ruim, porque o deck depende de Personagens em campo e o Spandam remove com os [Trigger]
   da Vida. O plano é bater primeiro e desenvolver o campo depois, para não ser pego pelos [Trigger] durante os
   ataques.

Continuam valendo as respostas de 04/12/2026: um Estágio em campo por vez, com o Shark Submerge 3 primeiro (defesa),
o Thousand Sunny para finalizar quando o oponente não tem defesa e a Mini-Merry por último; ir em segundo; e,
contra a "robin" (lida como a Ms. All Sunday), atacar tudo antes dos 9 DON!! dela.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, e quantos
Estágios havia na mão quando o Líder jogou um.
