# Monkey.D.Luffy Vermelho/Roxo (ST10): a lista e como jogar

**O Luffy quer chegar rápido a 10 DON!! para baixar o Luffy de 10, que dá um turno extra.** É um deck de rampa de
DON!!: o Yamato, o Mr.2.Bon.Kurei e a habilidade do Líder aceleram, o Zoro de 7 é o meio do jogo e o topo é o Luffy
de 10 com a Nico Robin de 1. O Líder tem 6000 de poder e 3 de Vida: ele ataca em todo turno, e o deck quase não
bate em Personagem e defende desde a primeira Vida.

> **Revisado pelo dono do projeto em 04/12/2026** (rascunho de 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-04`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #01 (#2). Amostra: 18
> jogos (12 vitórias) de 5 jogadores, em 16 partidas gravadas nos torneios do pacote, com 1562 decisões; 1
> replay do pacote não pôde ser refeito. Torneios do pacote: Semanal NovaEraTCG #01 (30/11/2026, 73
> jogadores), Torneiozinho de teste (30/11/2026, 11 jogadores), TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA
> (29/11/2026, 12 jogadores), Semanal Stop 27/11/2026 (27/11/2026, 9 jogadores). Os matchups vêm do TCG
> Matchmaking, fila `LWS1BillionBounty`. A amostra é pequena: leia os números como "o que estes jogadores
> fizeram", não como estatística. Quem começa, o mulligan, o Luffy de 10, o descarte, a lista e os confrontos
> com Law e Enel foram conferidos na revisão (seção "Revisão", no fim). Onde ainda está marcado **(leitura)**,
> é interpretação do rascunho que a revisão não comentou. A lista (`st10-rp-luffy.json`) e o perfil do bot
> (`st10-rp-luffy.profile.json`) saíram deste guia.

## Versão curta

- Jogue em segundo, pela consistência. Contra Law e Enel, comece.
- No mulligan, o Yamato e o Mr.2.Bon.Kurei seguram a mão; mão sem nenhuma carta de Counter se troca.
- Rampe até 10 DON!!: Yamato com 3 DON!!, Mr.2.Bon.Kurei com 4 e Zoro de 7 com 7 ou 8.
- Baixe o Luffy de 10 com a Nico Robin na mão.
- O deck ataca a Vida (175 dos 185 ataques foram no Líder) e defende desde a primeira Vida.
- No descarte, saem as cartas altas repetidas, o Thousand Sunny repetido e as cartas de rampa; o Gum-Gum Giant e
  os Counter de +2000 nunca saem.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 4 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 12:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #2 5-1).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Jewelry Bonney | EB04-002 | 1 | +1000 | 3 | 4 |
| 4 | Nico Robin | EB05-033 | 1 | +2000 | 4 | 4 |
| 4 | Nami | OP01-016 | 1 | +1000 | 3,75 | 4 |
| 2 | Sanji | ST21-003 | 2 | +2000 | 1,75 | 2 |
| 2 | Zoro-Juurou | OP05-067 | 3 | +1000 | 2,75 | 2 |
| 4 | Yamato | OP17-074 | 3 | +1000 | 4 | 4 |
| 4 | Uso-Hachi | ST18-001 | 3 | +2000 | 3,5 | 4 |
| 4 | Mr.2.Bon.Kurei(Bentham) | EB01-061 | 4 | +1000 | 4 | 4 |
| 4 | Roronoa Zoro | EB04-007 | 7 | não tem | 4 | 4 |
| 2 | Gol.D.Roger | P-107 | 8 | não tem | 2,5 | 2 |
| 4 | Monkey.D.Luffy | OP05-119 | 10 | não tem | 4 | 4 |
| 4 | Mamaragan | OP15-078 | 0 (Evento) | [Counter] +1000 | 4 | 4 |
| 4 | Gum-Gum Giant | OP09-078 | 1 (Evento) | [Counter] +4000 | 4 | 4 |
| 4 | Thousand Sunny | ST31-005 | 1 (Estágio) | não tem | 4 | 4 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Mr.2.Bon.Kurei(Bentham) (4), Roronoa Zoro (4), Nico Robin
  (4), Monkey.D.Luffy (4), Gum-Gum Giant (4), Mamaragan (4), Yamato (4), Thousand Sunny (4), Nami (3,75),
  Uso-Hachi (3,5).
- **Ficaram de fora** (média pesada de cópias): Monkey.D.Garp OP13-016 (0,75).
- **Onde as listas divergem**: Zoro-Juurou (média 2,75, mas a melhor lista usa 2), Gol.D.Roger (2,5 contra 2),
  Sanji de 2 (1,75) e Uso-Hachi (3,5). Uma das listas da amostra troca a Jewelry Bonney por Monkey.D.Garp
  OP13-016 e outra usa 2 Lightning Dragon; nenhuma das duas escolhas entrou na média.
- **A revisão confirmou a média** (2 Zoro-Juurou, 2 Gol.D.Roger, 2 Sanji, 4 Uso-Hachi, sem Garp): a lista acima é
  a do deck do meta.

## Começo de jogo: em segundo, com a rampa na mão

**Jogue em segundo** (revisão: "jogar em segundo, melhor consistência"). A exceção são Law e Enel, em que a revisão
manda começar (ver "Confrontos").

Na amostra, começando o deck fez 6-1 e em segundo 6-5, e quem ganhou a escolha começou em 5 de 9 vezes. O resultado
apontava para começar; a revisão decidiu pelo contrário, e a amostra (18 jogos) é pequena demais para contradizer.

O critério do mulligan é o da revisão:

> **Yamato e Mr.2.Bon.Kurei seguram a mão.** São a rampa do turno 3 e do turno 4. Mão sem nenhuma carta de Counter
> se troca (revisão).

- **Os buscadores** (Nami, Jewelry Bonney, Thousand Sunny) não foram citados pela revisão como cartas que seguram a
  mão.
- **A amostra não diz qual é o critério.** Trocaram a mão em 7 dos 18 jogos, e as mãos mantidas e as trocadas são
  quase iguais por faixa de custo (os números estão em "Os números da amostra").

Os primeiros turnos são da rampa e da busca:

- **Yamato** (custo 3) dá +1 DON!! virado.
- **Mr.2.Bon.Kurei** (custo 4) dá +1 DON!! ativo.
- **Thousand Sunny** (Estágio de 1) busca ao entrar e, virado, entrega 1 DON!! virado a um Luffy. Foi ativado 89
  vezes, 88 delas no Líder. Na busca, pegou Mr.2.Bon.Kurei (16), Nico Robin (15), Mamaragan (15) e Zoro de 7 (14).
- **Nami** pegou Thousand Sunny (15), Luffy de 10 (13), Yamato (11) e Jewelry Bonney (11).

Com a rampa, os turnos pulam de 4 DON!! para 7 ou 8: na amostra, só 5 turnos de 5 DON!! e 3 de 6, contra 14 de 4 e
23 de 8.

## Meio de jogo: o Zoro de 7 e a habilidade do Líder

**O meio do jogo é o Zoro de 7**: 9000, e +2000 no Líder até o fim do próximo turno do oponente. Saiu em 7 dos 11
turnos de 7 DON!! e em 11 dos 23 de 8.

A habilidade do Líder é a terceira peça da rampa: "[Activate: Main] [Once Per Turn] Com 0 DON!! ou com 8 ou mais
DON!! em campo, adicione 1 DON!! ativo."

- **Quando ela ativa**: do T3 ao T6 do registro foi ativada 1 vez em 36 turnos (não há a condição). Do T7 em diante,
  em 55 de 72 turnos (76%).
- **Os dois momentos**: **com 8 ou mais DON!!**, para chegar a 10 um turno antes; e **com 0 DON!!**, logo depois do
  Luffy de 10 devolver tudo **(leitura; o arquivo não separa os dois casos)**.

O DON!! anexado foi para o Líder (69), o Luffy de 10 (19), a Nico Robin (16) e o Zoro de 7 (14). Sobra de DON!!:
perto de zero até 6 DON!!; 0,5 a 1,1 por turno de 7 a 10.

## Fim de jogo: o Luffy de 10 com a Nico Robin

O Luffy de 10 devolve os 10 DON!!, manda os outros Personagens para o fundo do deck e dá um **turno extra**. O topo
do deck é ele com a Nico Robin de 1: nos 34 turnos de 10 DON!!, o Luffy de 10 foi baixado 19 vezes e a Robin 17.

> **Espere a Nico Robin na mão para baixar o Luffy de 10.** É a resposta da revisão, que também diz para "não usar
> caso já tenha usado a habilidade do Líder" (a resposta como foi escrita; ela não diz se é o Luffy de 10 ou a
> Robin que fica para depois quando o Líder já ativou no turno).

- **Nico Robin**, com 6 DON!! a menos que o oponente, compra 3, descarta 2 e repõe até 4 DON!! virados: é ela que
  refaz o campo de DON!! depois do Luffy de 10 **(leitura)**.
- **Ataques por turno**: 2,1 nos turnos de 10 DON!!.

## Plano de turnos para treinar

1. **3 DON!!: Yamato.** É a rampa do turno 3: +1 DON!! virado. Também saíram Zoro-Juurou, Thousand Sunny e Nami.
2. **4 DON!!: Mr.2.Bon.Kurei.** É a rampa do turno 4: +1 DON!! ativo. Também saíram Yamato, Thousand Sunny e Jewelry
   Bonney.
3. **5 DON!!: Nami ou Mr.2.Bon.Kurei.** Turno raro na amostra: com a rampa, o deck pula de 4 DON!! para 7 ou 8.
4. **7 DON!!: Zoro de 7.** 9000, e +2000 no Líder até o fim do próximo turno do oponente.
5. **8 DON!!: Zoro de 7 ou Roger.** Com 8 ou mais DON!! em campo, a habilidade do Líder adiciona 1 DON!! ativo.
6. **10 DON!!: Luffy de 10 e Nico Robin.** Espere ter a Robin na mão. O Luffy de 10 devolve os 10 DON!! e dá o turno
   extra.

## Ataque: Vida ou Personagens

O deck ataca a Vida: 175 ataques no Líder e 10 em Personagens (5% em Personagens). Quase não bate em Personagem: 10
ataques em 185, a menor fração dos oito rascunhos desta rodada.

- **O Líder ataca em todo turno**: 97 dos 185 ataques do deck; depois Zoro de 7 (30), Luffy de 10 (23) e Roger (12).
- **Alvos que apareceram**: Dracule Mihawk de 6 (2), Charlotte Linlin de 5 (2) e cópias únicas de outros seis.
- **Mr.2.Bon.Kurei de 4**, ao atacar, copia o poder de um Personagem do oponente: escolheu Crocodile & Mihawk (2),
  Mihawk de 6, Alvida de 9, Roger. Ataca quando o oponente tem um corpo grande em campo **(leitura)**.

## Defesa: Counter, bloqueio e Trigger

**O deck defende desde a primeira Vida**: com 3 de Vida usou Counter em 13 de 35 ataques; com 2, em 28 de 45; com 1,
em 17 de 27; com 0, em 16 de 18.

- **Quanto pagar**: defenderam 36 de 51 ataques que pediam 1000, 12 de 17 dos que pediam 2000 e 12 de 21 dos que
  pediam 3000; dos que pediam 4000, 4 de 9, e dos que pediam 5000, 4 de 12.
- **Com qual carta**: Gum-Gum Giant 20 (só com 2 de Vida ou menos: 5, 7 e 8), Uso-Hachi 16, Mamaragan 11 (9 deles
  com 3 ou 2 de Vida), Mr.2.Bon.Kurei 9, Yamato 8, Nico Robin 7, Zoro-Juurou 6.
- **Gum-Gum Giant** (+4000, DON!! −2, compra 2): além do Líder (20 alvos), protegeu Zoro de 7 (7) e Luffy de 10 (5).
- **Proteger Personagem**: 7 de 36 ataques a Personagens levaram Counter. Protegidos: Zoro de 7 (3 de 9) e Luffy de
  10 (2 de 4). O Yamato foi atacado 10 vezes e nunca protegido.
- **Blocker**: só o Yamato (10 bloqueios).
- **Trigger**: nenhuma carta da lista média tem [Trigger]. Na amostra, a pergunta da carta da Vida apareceu 42 vezes
  e a resposta foi "sim" em 0. O arquivo não registra qual carta saiu da Vida.

## Detalhes que decidem

A Nico Robin (compra 3, descarta 2) e o Gum-Gum Giant (pode descartar 1) pedem descarte, e o arquivo não registra o
que foi descartado. A ordem é da revisão.

**Saem primeiro** as cartas altas repetidas, o Thousand Sunny quando já há um em campo e as cartas de rampa (Yamato,
Mr.2.Bon.Kurei).

> **O Gum-Gum Giant e os Counter de +2000 nunca saem.** Os Counter de +2000 da lista são Nico Robin, Uso-Hachi e
> Sanji (revisão).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Nico Robin EB05-010 | 69% (202) | favorável |
| Luffy & Ace ST30-001 | 66% (174) | favorável |
| Saint Gunko OP18-060 | 65% (647) | favorável |
| Franky OP18-021 | 61% (283) | favorável |
| Luffy OP13-001 | 59% (406) | favorável |
| Buggy OP09-042 | 59% (512) | favorável |
| Rocks.D.Xebec OP17-039 | 52% (858) | equilibrado |
| Espelho | 50% (468) | espelho |
| Ms. All Sunday OP18-041 | 50% (129) | equilibrado |
| Sabo OP13-004 | 44% (187) | levemente desfavorável |
| Spandam OP18-079 | 42% (211) | desfavorável |
| Luffy OP18-022 | 34% (116) | desfavorável |
| Law OP14-001 | 22% (205) | desfavorável |
| Enel OP15-058 | 22% (358) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 2-2 contra o espelho, 1-2 contra Buggy, 2-1 contra
Rocks.D.Xebec, 3-0 contra Nico Robin, 1-1 contra Spandam, 1-0 contra Law, 1-0 contra Luffy OP17-079, 1-0
contra Franky.

Como jogar:

- **Law e Enel (22% cada, 205 e 358 jogos)**: os dois piores confrontos do pacote inteiro para este Líder. **Não
  há plano** (revisão): começar, ao contrário da regra geral, "e rezar". Na amostra há 1 jogo contra o Law
  (vitória) e nenhum contra o Enel.

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Luffy OP18-022 (34%)** e **Spandam (42%)**: desfavoráveis; na amostra, 1-1 contra o Spandam.
- **Gunko (65%), Robin (69%), Luffy & Ace (66%), Franky (61%)**: favoráveis.
- **Xebec (52%, 858 jogos)**: o confronto mais jogado, equilibrado. Na amostra, 2-1.
- **Buggy**: 59% no global, mas 1-2 na amostra.

## Os números da amostra

As tabelas dos 18 jogos da amostra, para conferir o que o guia diz.

### Mulligan por faixa de custo

O arquivo só guarda a mão por faixa de custo, e por faixa as mãos mantidas e as trocadas são quase iguais (mantidas:
1,5 carta de custo 2 ou menos, 1,1 de custo 3, 1,2 de custo 5 ou mais; trocadas: 1,6, 1,0 e 1,1).

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 7 | Zoro-Juurou (3), Yamato (2), Thousand Sunny (2), Nami (1) | 1,0 | 0 de 7 |
| 4 | 14 | Mr.2.Bon.Kurei(Bentham) (6), Yamato (4), Thousand Sunny (3), Jewelry Bonney (2) | 1,0 | 3 de 14 |
| 5 | 5 | Nami (3), Mr.2.Bon.Kurei(Bentham) (1), Thousand Sunny (1), Zoro-Juurou (1) | 1,6 | 1 de 5 |
| 6 | 3 | Thousand Sunny (2), Roronoa Zoro (1), Nami (1), Mr.2.Bon.Kurei(Bentham) (1) | 1,7 | 0 de 3 |
| 7 | 11 | Roronoa Zoro (7), Mr.2.Bon.Kurei(Bentham) (2), Thousand Sunny (2), Nami (2) | 1,5 | 1 de 11 |
| 8 | 23 | Roronoa Zoro (11), Gol.D.Roger (4), Jewelry Bonney (4), Nami (2) | 1,8 | 5 de 23 |
| 9 | 11 | Roronoa Zoro (5), Gol.D.Roger (4), Thousand Sunny (3), Nami (1) | 1,8 | 0 de 11 |
| 10 | 34 | Monkey.D.Luffy (19), Nico Robin (17), Thousand Sunny (3), Nami (3) | 2,1 | 3 de 34 |

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 14 | 1 |
| 4 | 21 | 0 |
| 3 | 36 | 2 |
| 2 | 48 | 5 |
| 1 | 40 | 2 |
| 0 | 16 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 3 | 35 | 13 | 4 | 18 |
| 2 | 45 | 28 | 4 | 13 |
| 1 | 27 | 17 | 1 | 9 |
| 0 | 18 | 16 | 1 | 1 |

**Por margem pedida**: 1000 em 71% das vezes (36 de 51), 2000 em 71% (12 de 17), 3000 em 57% (12 de 21), 4000 em 4
de 9, 5000 em 4 de 12.

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Quem começa**: em segundo, pela consistência. Contra Law e Enel, começar.
2. **Mulligan**: Yamato e Mr.2.Bon.Kurei seguram a mão; mão sem nenhum Counter se troca.
3. **Luffy de 10**: esperar a Nico Robin na mão, e não usar "caso já tenha usado a habilidade do Líder". A
   resposta não diz o que fica para depois quando o Líder já ativou no turno (o Luffy de 10 ou a Robin); o
   guia a registra como foi escrita.
4. **Descarte**: saem as cartas altas repetidas, o Thousand Sunny repetido e as cartas de rampa; o Gum-Gum Giant
   e os Counter de +2000 nunca saem.
5. **Lista**: a média está certa (2 Zoro-Juurou, 2 Gol.D.Roger, 2 Sanji, 4 Uso-Hachi, sem Garp).
6. **Matchups**: contra Law e Enel não há plano: começar e torcer. As outras notas de confronto não foram
   comentadas e seguem como leitura do rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, o que a Robin e o Gum-Gum Giant
descartaram e se o Líder ativou com 0 ou com 8 ou mais DON!!.
