# Monkey.D.Luffy Verde (OP18): a lista e como jogar

**O Luffy Verde é um deck de um atacante só: o Líder (5000 de poder, 5 de Vida), com 3 DON!! anexados, desvira ao
atacar e ataca de novo.** Quase todo o DON!! vai para ele, e os Personagens existem para desvirá-lo e protegê-lo: nos
10 jogos da amostra, 71 dos 98 ataques do deck foram do Líder. O Luffy de 9 é o topo, e o Twin Jet Pistol dá
[Double Attack] ao Líder.

> **Revisado pelo dono do projeto em 04/12/2026** (rascunho de 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-04`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #01 (#6); top 8 do
> Semanal Stop 27/11/2026 (#5). Amostra: 10 jogos (5 vitórias) de 2 jogadores, em 10 partidas gravadas nos
> torneios do pacote, com 826 decisões; 1 replay do pacote não pôde ser refeito. Torneios do pacote: Semanal
> NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de teste (30/11/2026, 11 jogadores), TORNEIO GUMGUM
> FIGHT: CAÇADA À RECOMPENSA (29/11/2026, 12 jogadores), Semanal Stop 27/11/2026 (27/11/2026, 9 jogadores). Os
> matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. **A amostra é muito pequena** (10 jogos de 2
> jogadores): quase tudo aqui é "o que estes jogadores fizeram", não um padrão do deck. Onde está marcado
> **(leitura)** é interpretação do rascunho que a revisão não comentou. Os seis pontos do rascunho (o Líder, a
> lista, quem começa, o mulligan, o Counter cedo e os confrontos) foram conferidos na revisão (seção "Revisão", no
> fim). A lista (`op18-luffy.json`) e o perfil do bot (`op18-luffy.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo.
- No mulligan, a mão precisa da Nico Robin de 4 ou do Zoro & Sogeking, ou de um buscador deles (a Nami de 1 ou o
  Shoot Down That Flag). Sem isso, troque.
- Com 3 DON!! no Líder, ele desvira ao atacar e ataca de novo. Desvire sempre que possível.
- No fim do turno, desvire o Líder de preferência com quem não sai de campo: Nico Robin de 4 e Luffy de 9.
- Na defesa, no geral, receba o primeiro dano; defenda desde a Vida cheia só contra deck agressivo.
- O Luffy de 9 é o topo, e o Twin Jet Pistol dá [Double Attack] ao Líder.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 8:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #6 5-1).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Nami | EB02-017 | 1 | +1000 | 4 | 4 |
| 4 | Gonbe | OP18-025 | 1 | +1000 | 3,5 | 4 |
| 4 | Sanji | OP18-026 | 2 | +2000 | 4 | 4 |
| 4 | Chimney | OP18-028 | 2 | +1000 | 3,5 | 4 |
| 4 | Monkey.D.Luffy | OP18-036 | 2 | +2000 | 4 | 4 |
| 2 | Roronoa Zoro | OP13-037 | 4 | +1000 | 1,25 | 2 |
| 4 | Nico Robin | OP18-031 | 4 | +1000 | 4 | 4 |
| 4 | Zoro & Sogeking | OP18-027 | 5 | não tem | 4 | 4 |
| 2 | Dracule Mihawk | OP12-030 | 8 | não tem | 1,25 | 2 |
| 4 | Monkey.D.Luffy | OP18-118 | 9 | não tem | 3,75 | 4 |
| 2 | Because the Side of Justice Will Be Whichever Side Wins!! | OP05-037 | 0 (Evento) | [Counter] +3000 | 1,25 | 2 |
| 3 | Demon Aura Nine Sword Style Asura Blades Drawn Dead Man's Game | OP12-037 | 1 (Evento) | [Counter] +3000 | 3,38 | 3 |
| 2 | Gum-Gum Twin Jet Pistol | OP16-039 | 1 (Evento) | não tem | 2,63 | 2 |
| 4 | Shoot Down That Flag. | OP18-038 | 1 (Evento) | não tem | 4 | 4 |
| 3 | Gum-Gum Giant Axe | OP18-039 | 1 (Evento) | [Counter] +2000 | 2,25 | 3 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 1 (4), Sanji (4), Zoro & Sogeking (4), Nico Robin
  de 4 (4), Luffy de 2 (4), Shoot Down That Flag (4), Luffy de 9 (3,75), Gonbe (3,5), Chimney (3,5).
- **Ficaram de fora** (média pesada de cópias): Kokoro OP18-024 (1), Roronoa Zoro OP16-035 (0,75), Franky
  OP18-034 (0,5), Megalo EB04-018 (0,38), Nami OP17-023 (0,25), Tony Tony.Chopper OP18-029 (0,25), Brook
  OP15-032 (0,13).
- **São só 3 listas, e duas construções diferentes na amostra.** A de melhor colocação (5-1) usa Gonbe, Chimney,
  Zoro de 4 e Mihawk de 8. A outra lista da amostra usa, no lugar, Nami OP17-023, Megalo, Franky OP18-034,
  Tony Tony.Chopper de 9 e Brook.
- A média seguiu a lista de melhor colocação: as 50 cartas acima são exatamente as dela.
- **A revisão confirmou a lista do 5-1 inteira**: é a do deck do meta.
- **Comum às duas**: Nami de 1, Sanji de 2, Luffy de 2, Nico Robin de 4, Zoro & Sogeking, Luffy de 9 e os
  Eventos Shoot Down That Flag, Demon Aura, Twin Jet Pistol e Giant Axe.

## Começo de jogo: achar a Nico Robin de 4 e o Zoro & Sogeking

**Vá em segundo** (revisão). Na amostra, começando, 1-1; em segundo, 4-4. Quem ganhou a escolha foi em segundo nas 3
vezes. São 10 jogos, e o pacote não traz o global separado por quem começa.

> **A mão fica com uma carta-chave ou um buscador.** A mão precisa da Nico Robin de 4 ou do Zoro & Sogeking, ou de
> como buscá-los (revisão): são as cartas-chave do deck, e a mão sem elas nem um buscador se troca. Os buscadores da
> lista que pegam os dois (Straw Hat Crew) são a Nami de 1 e o Shoot Down That Flag.

- **Gonbe e Chimney** não são buscáveis: a mão que abre com os dois e mais um buscador ou a Robin é boa, porque
  habilita a agressão do Líder (revisão).
- **O que a amostra mostra**: trocaram a mão em 3 dos 10 jogos e perderam os 3; quem manteve venceu 5 de 7. Por faixa
  de custo, as mãos mantidas e as trocadas são quase iguais (1,7 carta de custo 2 ou menos nas duas). **A amostra não
  mostra o critério.**

Os primeiros turnos:

- **Nico Robin de 4** foi a jogada de 5 dos 8 turnos de 4 DON!! da amostra.
- **Nami de 1** pegou Sanji (6), Gonbe (5) e Luffy de 2 (4).
- **Shoot Down That Flag** pegou Luffy de 9 (9), Zoro & Sogeking (5), Nico Robin de 4 (5), Sanji (5) e Twin Jet Pistol
  (5).

## Meio de jogo: o Líder com 3 DON!! ataca duas vezes

A habilidade do Líder: "[DON!! x3] [When Attacking] [Once Per Turn] Você pode desvirar este Líder. Se fizer isso, ele
não desvira na sua próxima fase de Refresh."

> **Desvire o Líder sempre que possível.** A habilidade só vale com 3 DON!! ou mais nele, e sempre que possível o
> Líder desvira, para não ficar travado sem atacar no turno seguinte (revisão). Para desvirá-lo no fim do turno,
> prefira quem não sai de campo: Nico Robin de 4 e Luffy de 9.

**O preço da habilidade**: quando o Líder desvira ao atacar, ele não desvira na próxima fase de Refresh. As cartas que
consertam isso desviram o Líder no fim do turno:

- **Nico Robin de 4** desvira uma carta Water Seven e 1 DON!!. Não precisa sair de campo.
- **Luffy de 9** (desvira 3 DON!!) é a outra carta que a revisão prefere, porque também não sai de campo.
- **Luffy de 2** descarta a si mesmo: compra 1 e desvira o Líder.
- **Gonbe**, se estiver virado no fim do turno, desvira o Líder.
- **Chimney** vira o Gonbe e a si mesma: desvira o Líder. Foi ativada só 2 vezes na amostra.

Os ataques por turno confirmam o segundo ataque: 1,0 até 5 DON!!; 2,4 com 6 DON!!; 2,8 com 8. O DON!! vai para o
Líder: 155 dos 173 DON!! anexados foram nele. Com 8 DON!!, 4,6 DON!! anexados por turno; com 10, 5,4.

**Zoro & Sogeking** é a jogada de 6 DON!!: saiu em 4 dos 8 turnos. Ele desvira 2 DON!! ao entrar e, no turno do
oponente, o Líder ativo com 3 ou mais DON!! fica com 7000 de base.

## Fim de jogo: Luffy de 9, Twin Jet Pistol e Demon Aura

O Luffy de 9 (desvira 3 DON!!) é o topo. Com 10 DON!!, o que mais jogaram foi Twin Jet Pistol (5), Demon Aura (4) e
Luffy de 9 (4), com 2,3 ataques por turno.

- **Twin Jet Pistol** (Evento de 1: um Luffy ganha [Double Attack]) foi jogado 11 vezes, sempre no Líder.
- **Demon Aura** como [Main] (vira 3 DON!!: vira até 2 Personagens ou DON!! do oponente) saiu 4 vezes com 10 DON!!;
  alvos: Borsalino (2), Crocodile, Kaku.
- **Mihawk de 8** e Luffy de 9 foram as jogadas dos 2 turnos de 9 DON!! da amostra, 1 vez cada.

## Plano de turnos para treinar

1. **3 DON!!: um buscador ou o Luffy de 2.** Nami de 1, Luffy de 2 ou Shoot Down That Flag. A Nami de 1 e o
   Shoot Down That Flag buscam a Nico Robin de 4 e o Zoro & Sogeking.
2. **4 DON!!: Nico Robin de 4.** Foi a jogada de 5 dos 8 turnos de 4 DON!!. Ela desvira uma carta Water Seven e
   1 DON!! e não sai de campo.
3. **6 DON!!: Zoro & Sogeking.** Desvira 2 DON!! ao entrar. Com 3 DON!! no Líder, ataque, desvire e ataque de novo: os
   ataques vão de 1,0 para 2,4 por turno.
4. **8 DON!!: Twin Jet Pistol no Líder.** O Líder ganha [Double Attack]. O Zoro & Sogeking também saiu neste turno.
5. **9 DON!!: Luffy de 9 ou Mihawk de 8.** O Luffy de 9 desvira 3 DON!! e é o topo.
6. **10 DON!!: Luffy de 9, Twin Jet Pistol ou Demon Aura.** O Demon Aura como [Main] vira até 2 Personagens ou DON!!
   do oponente. No fim do turno, desvire o Líder com quem não sai de campo.

## Ataque: Vida ou Personagens

A maior parte dos ataques vai no Líder do oponente: no total, 83 ataques no Líder e 15 em Personagens (15% em
Personagens).

- **Personagem, com o oponente em 3 de Vida**: 10 de 29 ataques; fora disso, 5 em 69.
- **Alvos**: Nami EB05-055 (3), Prisoner of Impel Down (2) e cópias únicas.
- **Zoro & Sogeking**, ao entrar, impede um Personagem de custo 6 ou menos de ser virado; **Megalo** (na outra lista)
  dá K.O. em um Personagem virado de 8000 ou menos.

## Defesa: Counter, bloqueio e Trigger

> **No geral, receba o primeiro dano.** Defender desde a Vida cheia só contra deck agressivo: depende do oponente
> (revisão). A resposta não diz quais confrontos são "agressivos".

**Na amostra, usou Counter desde a Vida cheia**: 10 de 20 ataques com 5 de Vida, 9 de 18 com 4, 12 de 21 com 3,
7 de 16 com 2, 6 de 11 com 1.

- **Quanto pagar**: defenderam mais os ataques que pediam 1000 (26 de 40) do que os que pediam 2000 (8 de 17) ou 3000
  (6 de 22); 5000 em 4 de 6.
- **Com qual carta**: Luffy de 2 (8), Demon Aura (7, +3000 no Líder), Sanji (7), Nico Robin de 4 (5) e Giant Axe (5,
  +2000 em um Luffy e, com o Líder ativo, compra 1) foram os Counters mais usados.
- **Bloqueio quase não existe**: 1 bloqueio (Mihawk de 8) em 90 ataques ao Líder.
- **Proteger Personagem**: 3 de 16. Protegidos: Zoro & Sogeking (2 de 4) e Nico Robin de 4 (1 de 4).
- **Trigger**: as cartas da lista média com [Trigger] são Because the Side of Justice (2), Twin Jet Pistol (2) e
  Shoot Down That Flag (4). Na amostra, a pergunta da carta da Vida apareceu 41 vezes e a resposta foi "sim" em 3. O
  arquivo não registra qual carta saiu da Vida.

## Detalhes que decidem

- **Sanji de 2** e **Nico Robin de 4** substituem a remoção de um Personagem por efeito (o Sanji indo para o lixo, a
  Robin virando); **Nami OP17-023** vira no lugar de um K.O.
- **Luffy de 2 sai de campo para desvirar o Líder**: ele se descarta para isso. Por isso a preferência da revisão por
  Nico Robin de 4 e Luffy de 9.
- **O registro não mostra o Líder desvirando**: a habilidade dispara no ataque, então o registro de "ativações por
  turno" está zerado. O que há é a escolha depois do ataque do Líder: em 15 das 18 vezes registradas, a escolha foi o
  próprio Líder **(leitura: é o "sim" para desvirar)**.

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Luffy ST10-002 | 66% (116) | favorável |
| Luffy & Ace ST30-001 | 64% (33) | favorável |
| Saint Gunko OP18-060 | 58% (166) | favorável |
| Nico Robin EB05-010 | 50% (66) | equilibrado |
| Espelho | 50% (24) | espelho |
| Sabo OP13-004 | 49% (39) | equilibrado |
| Ms. All Sunday OP18-041 | 48% (33) | equilibrado |
| Rocks.D.Xebec OP17-039 | 45% (194) | levemente desfavorável |
| Franky OP18-021 | 42% (72) | desfavorável |
| Enel OP15-058 | 40% (88) | desfavorável |
| Luffy OP13-001 | 38% (105) | desfavorável |
| Buggy OP09-042 | 35% (127) | desfavorável |
| Law OP14-001 | 26% (65) | desfavorável |
| Spandam OP18-079 | 25% (63) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 1-1 contra Nico Robin, 1-0 contra Nami, 1-0 contra Luffy
OP16-022, 1-0 contra Marshall.D.Teach, 0-1 contra Franky, 0-1 contra Spandam, 1-0 contra Perona, 0-1 contra
Luffy & Ace, 0-1 contra Law.

Como jogar:

- **Spandam (25%, 63 jogos)**: bater sempre na Vida antes de baixar cartas novas, para não ter problema com os
  [Trigger] da Vida dele, e jogar sem muitos Personagens em campo. Tirar proveito do Evento que dá [Double Attack]
  ao Luffy (o Twin Jet Pistol) (revisão). 0-1 na amostra.
- **Law (26%, 65 jogos)**: um confronto bem complicado. Não usar o Zoro & Sogeking quando a Bonney do Law estiver
  em campo: ela reduz o poder do Líder e isso volta no seu turno, deixando o Líder com 4000 (ou 3000, com duas
  Bonney). Remover a Bonney e controlar o campo (revisão). 0-1 na amostra.

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Buggy (35%), Luffy OP13-001 (38%), Enel (40%), Franky (42%)**: desfavoráveis.
- **Luffy ST10-002 (66%), Luffy & Ace (64%), Gunko (58%)**: favoráveis.
- **Xebec (45%, 194 jogos)**: o confronto mais jogado, levemente desfavorável.
- Na amostra, os 10 jogos foram contra 9 Líderes diferentes: não há dado de como jogar os outros confrontos.

## Os números da amostra

As tabelas dos 10 jogos da amostra, para conferir o que o guia diz.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 2 | Nami de 1 (1), Luffy de 2 (1), Shoot Down That Flag (1) | 1,0 | 0 de 2 |
| 4 | 8 | Nico Robin de 4 (5), Zoro de 4 (1), Nami de 1 (1), Gonbe (1) | 1,0 | 0 de 8 |
| 5 | 2 | Nico Robin de 4 (2) | 1,0 | 0 de 2 |
| 6 | 8 | Zoro & Sogeking (4), Nami de 1 (2), Twin Jet Pistol (2), Chimney (1) | 2,4 | 0 de 8 |
| 7 | 2 | Shoot Down That Flag (1), Zoro & Sogeking (1), Franky (1) | 2,5 | 0 de 2 |
| 8 | 8 | Twin Jet Pistol (3), Franky (2), Nami de 1 (1), Zoro & Sogeking (1) | 2,8 | 0 de 8 |
| 9 | 2 | Mihawk de 8 (1), Luffy de 9 (1) | 2,5 | 0 de 2 |
| 10 | 15 | Twin Jet Pistol (5), Demon Aura (4), Luffy de 9 (4), Zoro & Sogeking (1) | 2,3 | 3 de 15 |

- Sobra de DON!!: zero em quase todas as faixas. Nenhum turno sem baixar carta até 9 DON!!.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 6 | 0 |
| 4 | 17 | 3 |
| 3 | 19 | 10 |
| 2 | 21 | 1 |
| 1 | 6 | 0 |
| 0 | 14 | 1 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 20 | 10 | 0 | 10 |
| 4 | 18 | 9 | 0 | 9 |
| 3 | 21 | 12 | 0 | 9 |
| 2 | 16 | 7 | 1 | 8 |
| 1 | 11 | 6 | 0 | 5 |
| 0 | 4 | 1 | 0 | 3 |

- **Por margem pedida**: 1000 em 65% (26 de 40), 2000 em 47% (8 de 17), 3000 em 27% (6 de 22), 5000 em 4 de 6.
- **Com qual carta**: Luffy de 2 8, Demon Aura 7 (+3000 no Líder), Sanji 7, Nico Robin de 4 5, Giant Axe 5 (+2000 em
  um Luffy e, com o Líder ativo, compra 1), Nami OP17-023 4, Megalo 4.

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Líder**: a habilidade só vale com 3 DON!! ou mais nele, e sempre que possível o Líder desvira, para não
   ficar travado sem atacar no turno seguinte. Para desvirá-lo no fim do turno, preferir os Personagens que não
   saem de campo (Nico Robin de 4, Luffy de 9).
2. **Lista**: a do 5-1 inteira.
3. **Quem começa**: em segundo.
4. **Mulligan**: trocar a mão sem como buscar a Nico Robin de 4 e o Zoro & Sogeking (as cartas-chave). Gonbe e
   Chimney não são buscáveis: os dois com um buscador ou a Robin fazem uma boa mão.
5. **Counter cedo**: depende do oponente: contra deck agressivo vale defender; no geral, é melhor receber o
   primeiro dano.
6. **Matchups**: contra o Spandam, bater na Vida antes de baixar cartas novas, com poucos Personagens e o Evento
   de [Double Attack]; contra o Law, não usar o Zoro & Sogeking com a Bonney dele em campo, removê-la e controlar
   o campo. As outras notas não foram comentadas e seguem como leitura do rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, e quantas vezes
o Líder desvirou ao atacar (a habilidade dispara no ataque e o registro de ativações fica zerado).
