# Lim Verde/Roxo (OP09): a lista e como jogar

**A Lim é um deck de campo virado: o Líder faz todos os seus Personagens entrarem virados, e as cartas do deck
pagam por ter 2 ou 3 Personagens virados (comprar, virar o oponente, desvirar no fim do turno).** A forma
principal de baixar carta é a habilidade do Líder, que joga da mão um Personagem ODYSSEY de custo 5 ou menos, e o
topo é o Luffy de 9. A amostra é muito pequena: 9 jogos de 2 jogadores.

> **Revisado pelo dono do projeto em 04/12/2026** (rascunho de 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-04`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #01 (#5); top 8 do
> Torneiozinho de teste (#5). Amostra: 9 jogos (5 vitórias) de 2 jogadores, em 9 partidas gravadas nos
> torneios do pacote, com 832 decisões; 1 replay do pacote não pôde ser refeito. Torneios do pacote: Semanal
> NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de teste (30/11/2026, 11 jogadores), TORNEIO GUMGUM
> FIGHT: CAÇADA À RECOMPENSA (29/11/2026, 12 jogadores), Semanal Stop 27/11/2026 (27/11/2026, 9 jogadores). Os
> matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. **A amostra é muito pequena** (9 jogos de 2
> jogadores): quase tudo aqui é "o que estes jogadores fizeram", não um padrão do deck. A lista, quem começa, o
> mulligan, a ordem do Líder e os confrontos foram conferidos na revisão (seção "Revisão", no fim). Onde ainda
> está marcado **(leitura)**, é interpretação do rascunho que a revisão não comentou. A lista (`op09-lim.json`) e
> o perfil do bot (`op09-lim.profile.json`) saíram deste guia.

## Versão curta

- Comece sempre: começando, o deck fez 4-0 na amostra; em segundo, 1-4.
- A Lim de 3, a buscadora, segura a mão. As mãos trocadas não tinham nenhuma carta de custo 3 ou menos.
- Use a habilidade do Líder em quase todo turno para baixar um ODYSSEY de custo 5 ou menos. Com 4 DON!!, Sabo ou
  Doflamingo; o Mihawk também sai cedo.
- O foco é a Vida do oponente. A mão costuma ter muito Counter de 2000 para defender o campo.
- Contra amarelo e azul, tenha proteção contra remoção: a Nola, só no turno 1.
- O topo é o Luffy de 9: saiu em 5 dos 6 turnos de 9 DON!!.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 8:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #5 5-1).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Lim | OP10-037 | 1 | +1000 | 4 | 4 |
| 4 | Kikunojo | OP14-023 | 1 | +2000 | 2,5 | 4 |
| 4 | Nola | OP15-069 | 1 | +2000 | 2,5 | 4 |
| 4 | Nami | OP10-033 | 2 | +2000 | 4 | 4 |
| 3 | Lim | OP09-037 | 3 | não tem | 3,38 | 3 |
| 4 | Lim | EB03-037 | 4 | +2000 | 4 | 4 |
| 3 | Sabo | OP09-027 | 5 | +1000 | 3,38 | 3 |
| 4 | Donquixote Doflamingo | OP09-031 | 5 | +1000 | 4 | 4 |
| 3 | Edward.Newgate | OP10-024 | 5 | +1000 | 1,88 | 3 |
| 4 | Dracule Mihawk | OP10-029 | 5 | +1000 | 4 | 4 |
| 2 | Yasopp | OP17-031 | 5 | +1000 | 1,25 | 2 |
| 4 | Monkey.D.Luffy | OP18-118 | 9 | não tem | 4 | 4 |
| 2 | Demon Aura Nine Sword Style Asura Blades Drawn Dead Man's Game | OP12-037 | 1 (Evento) | [Counter] +3000 | 1,25 | 2 |
| 2 | I Know You're Strong... So I'll Go All Out from the Very Start!!! | OP13-040 | 1 (Evento) | [Counter] +3000 | 1,25 | 2 |
| 2 | Slow-Slow Beam Sword | OP07-076 | 2 (Evento) | [Counter] +2000 | 1,25 | 2 |
| 1 | Electrical Luna | OP08-036 | 3 (Evento) | não tem | 0,63 | 1 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Lim de 4 (4), Doflamingo de 5 (4), Mihawk de 5 (4), Nami
  (4), Lim de 1 (4), Luffy de 9 (4).
- **Ficaram de fora** (média pesada de cópias): Soul Franky Swing Arm Boxing Solid OP09-041 (1,5), Enel
  OP10-025 (1,5), Zoro & Sogeking OP18-027 (1,5), Nico Robin OP18-031 (1,5), Borsalino OP16-073 (0,75).
- **São só 3 listas, e duas construções diferentes.** A de melhor colocação (5-1) usa Kikunojo, Nola,
  Edward.Newgate de 5, Yasopp e quatro Eventos diferentes. A outra lista da amostra (2-4) usa, no lugar, Nico
  Robin OP18-031, Enel OP10-025, Zoro & Sogeking, Borsalino OP16-073 e Soul Franky Swing Arm Boxing Solid, todos
  com 4 cópias menos o Borsalino.
- A média seguiu a lista de melhor colocação: as 50 cartas acima são exatamente as dela.
- **Comum às duas**: Lim de 1, Nami de 2, Lim de 3, Lim de 4, Sabo, Doflamingo de 5, Mihawk de 5 e Luffy de 9.
- **O que a revisão disse da lista** (a resposta, como foi escrita): não testou as cartas novas de OP18, só o
  Luffy de 9, e gostou bastante; gostou muito da Nico Robin OP18-031, porque ela se desvira no fim do turno; não
  sabe do Zoro & Sogeking; sabe que o Enel cicla a mão, mas preferiu o Barba Branca (Edward.Newgate de 5) porque
  o meta tem muito Blocker pequeno. A resposta não diz se a Robin entra nem no lugar de quê: **a lista do deck do
  meta ficou a média acima** (a do 5-1), sem troca.

## Começo de jogo: começar e segurar a Lim de 3

**Comece sempre** (revisão). Com 4 DON!! no segundo turno, o deck precisa ter pelo menos uma carta de pé para usar
a habilidade do Líder; as cartas ODYSSEY geralmente precisam de alguma carta em jogo desvirada. Na amostra (9
jogos), começando o deck fez 4-0 e em segundo 1-4; quem ganhou a escolha começou nas 3 vezes.

> **A Lim de 3 segura a mão.** Ela é a buscadora (revisão). No turno de 6 DON!!, dá para baixá-la pelo custo e
> ainda usar a habilidade do Líder.

Trocaram a mão em 4 dos 9 jogos.

- **Mão sem carta barata foi trocada**: as 4 mãos trocadas **não tinham nenhuma carta de custo 3 ou menos**; as 5
  mantidas tinham em média 1,6.
- **Counter na mão**: a revisão lembra que a mão costuma ter muito Counter de 2000 para defender o campo.

Nos primeiros turnos, quase nada é pago pelo custo: a forma principal de baixar carta é a habilidade do Líder.

- **Turno de 3 DON!!**: não houve nenhuma carta "jogada" pelo custo (0 de 4 turnos).
- **Turno de 4 DON!!**: pelo custo saíram só a Lim de 1 (1) e o Kikunojo (1); em 3 de 5 turnos, nada.
- **Nola** entra só no turno 1, como proteção contra remoção contra amarelo e azul; baixada depois, morre fácil
  (revisão; a nota está em Confrontos).

## Meio de jogo: a habilidade do Líder e o campo virado

O texto do Líder (5000 de poder, 4 de Vida): "Os seus Personagens entram virados. [Activate: Main] [Once Per Turn]
Vire 3 DON!!: adicione 1 DON!! virado e jogue da mão um Personagem ODYSSEY de custo 5 ou menos."

**Use a habilidade do Líder em quase todo turno**: é a forma principal de baixar carta. Do T3 ao T8 do registro, o
Líder ativou em 24 dos 27 turnos.

> **Com 4 DON!!, Sabo ou Doflamingo.** O Sabo porque, no turno seguinte, com 3 cartas viradas ele compra uma ao
> atacar; o Doflamingo para a defesa (revisão).

- **Mihawk** sai bastante já no começo, mesmo só para dar 2 ataques de 7000, e deixa um corpo de 6000 no campo
  (antes a revisão o guardava para o fim do jogo).
- **Os Personagens de 5** (Doflamingo, Mihawk, Sabo, e Newgate de 5 ou Enel, OP10-025, conforme a lista) entram
  pelo Líder a partir do segundo turno **(leitura: o arquivo lista o que foi escolhido depois de ativar, sem
  separar)**.
- **O que escolheram depois de ativar** (89 escolhas): Doflamingo de 5 (13), Mihawk de 5 (10), Sabo (10), Lim de
  3 (10), Lim de 1 (9) e Enel (9).

As cartas que desviram no fim do turno:

- **Lim de 1** desvira um ODYSSEY.
- **Lim de 3** desvira a si com 3 ou mais virados.
- **Doflamingo** desvira a si com 2 ou mais virados, e tem [Blocker].
- **Kikunojo** também desvira no fim do turno.

O DON!! anexado foi 32 no Líder, 19 no Lim de 3, 17 no Doflamingo e 16 no Luffy de 9.

## Fim de jogo: o Luffy de 9

**O topo é o Luffy de 9** (10000; desvira 3 DON!! e impede um Personagem do oponente de ser virado): saiu em 5 dos
6 turnos de 9 DON!!, que tiveram 3,0 ataques por turno.

- **Com 10 DON!!** o deck faz 3,4 ataques por turno e anexa 4,0 DON!! por turno. O que mais jogaram: Luffy de 9
  (5), Zoro & Sogeking (4), Lim de 3 (2) e Nami (2).
- **A habilidade do Líder** aparece menos no fim: do T9 do registro em diante, 9 ativações em 21 turnos.

## Plano de turnos para treinar

1. **3 DON!!: a habilidade do Líder.** Vire os 3 DON!!: você adiciona 1 DON!! virado e joga da mão um ODYSSEY de
   custo 5 ou menos. Ninguém pagou carta pelo custo neste turno.
2. **4 DON!!: Sabo ou Doflamingo pelo Líder.** Tenha uma carta de pé para usar a habilidade. O Sabo compra no
   turno seguinte, ao atacar com 3 cartas viradas; o Doflamingo é a defesa. O Mihawk também serve, pelos 2
   ataques de 7000.
3. **6 DON!!: Lim de 3 e o Líder.** Baixe a Lim de 3 pelo custo, busque e ainda use a habilidade do Líder.
4. **9 DON!!: Luffy de 9.** Ele desvira 3 DON!! e impede um Personagem do oponente de ser virado.
5. **10 DON!!: Luffy de 9 e ataques.** Luffy de 9, Lim de 3 ou Nami pelo custo; o turno chega a 3,4 ataques.

## Ataque: Vida ou Personagens

**O foco é a Vida do oponente** (revisão). No total: 113 ataques no Líder e 16 em Personagens (12% em
Personagens).

- **Alvos de Personagem**: Newgate de 6 (2), Shiki (2), Boa Hancock (2), Kaido de 4 (2) e cópias únicas.
- **Atacantes**: Líder 45, Lim de 3 19, Doflamingo 16, Luffy de 9 15, Sabo 9, Nico Robin (OP18-031) 7 e Mihawk 6.
- **Sabo** compra 1 ao atacar com 3 ou mais Personagens virados.

## Defesa: Counter, bloqueio e Trigger

**O deck protege os Personagens mais que os outros decks**: 16 de 42 ataques a Personagens levaram Counter. Mihawk
(5 de 6) e Enel (5 de 7) foram os protegidos; Doflamingo, 2 de 9.

- **No Líder**: com 4, 3 e 2 de Vida usaram Counter em cerca de metade dos ataques (8 de 19, 8 de 15, 9 de 18).
  Com 1 de Vida tomaram os 5 ataques.
- **Quanto pagar**: defenderam 15 de 20 ataques que pediam 1000; dos que pediam 3000, 5 de 18.
- **Com qual carta**: Mihawk de 5 11, Sabo 5, Nami de 2 4, Lim de 4 4.
- **Blockers**: Doflamingo 8, Borsalino (OP16-073) 2.
- **Soul Franky Swing Arm Boxing Solid** (OP09-041; +2000 e, com 2 ou mais virados, desvira 2 Personagens): 6 dos
  10 alvos foram o Enel. Só uma das listas usa.
- **Trigger**: as cartas da lista média com [Trigger] são Slow-Slow Beam Sword (2) e Electrical Luna (1). Na
  amostra, a pergunta da carta da Vida apareceu 23 vezes e a resposta foi "sim" em 0. O arquivo não registra
  qual carta saiu da Vida.

## Detalhes que decidem

- **Quem entra virado não age no turno**: como o Personagem entra virado, ele não ataca nem bloqueia no turno em
  que entra; as cartas que desviram no fim do turno é que deixam o Doflamingo pronto para bloquear **(leitura)**.
- **Lim de 3** buscou Nami de 2 (4), Lim de 4 (3) e Doflamingo (3).
- **Eventos para travar**: o Electrical Luna ou o "mini Luna" servem para travar o oponente (revisão; a nota está
  em Confrontos, e a resposta não diz qual carta é o "mini Luna").

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Luffy OP13-001 | 100% (1) | amostra pequena |
| Luffy ST10-002 | 50% (2) | amostra pequena |
| Saint Gunko OP18-060 | 25% (4) | amostra pequena |
| Rocks.D.Xebec OP17-039 | 0% (4) | amostra pequena |
| Law OP14-001 | 0% (2) | amostra pequena |
| Ms. All Sunday OP18-041 | 0% (1) | amostra pequena |
| Luffy OP17-079 | 0% (1) | amostra pequena |
| Enel OP15-058 | 0% (1) | amostra pequena |

Nos torneios do pacote (vitórias-derrotas): 1-1 contra Buggy, 1-1 contra Rocks.D.Xebec, 1-1 contra Spandam,
1-0 contra Franky, 0-1 contra Nami, 1-0 contra Saint Gunko.

**O global quase não tem jogos deste Líder** (16 jogos no total, nenhum confronto com mais de 4): a tabela
acima não serve para dizer o que é favorável.

Na amostra, 1-1 contra Buggy, Xebec e Spandam. Como jogar, pela revisão:

- **Amarelo e azul**: tem que ter proteção contra remoção, senão o jogo acaba para a Lim. Por isso a Nola, usada
  só no turno 1 (baixada depois, morre fácil). A Nico Robin de OP18 seria uma boa opção agora. **(leitura)**: os
  Líderes amarelos e azuis do pacote são Xebec, Buggy e Ms. All Sunday (azuis), Spandam e Nico Robin EB05-010
  (com amarelo).
- **Em geral**: o foco é a Vida do oponente, e os Eventos servem para travar o oponente: o Electrical Luna (a
  revisão diz que geralmente coloca) ou o "mini Luna" (a resposta não diz qual carta é).
- **Enel roxo**: um confronto ruim demais.
- **Quem joga na curva de 2** deixa o jogo difícil, com o campo mais vulnerável: é preciso ter a Lim de 3 com
  outro ODYSSEY para ter mais campo.

## Os números da amostra

As tabelas dos 9 jogos da amostra, para conferir o que o guia diz.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 4 | nada | 1,5 | 4 de 4 |
| 4 | 5 | Lim de 1 (1), Kikunojo (1) | 1,2 | 3 de 5 |
| 6 | 4 | Lim de 3 (2), Lim de 1 (1), Zoro & Sogeking (1) | 2,0 | 0 de 4 |
| 7 | 5 | Zoro & Sogeking (2), Nico Robin (2) | 1,8 | 2 de 5 |
| 9 | 6 | Luffy de 9 (5) | 3,0 | 1 de 6 |
| 10 | 24 | Luffy de 9 (5), Zoro & Sogeking (4), Lim de 3 (2), Nami (2) | 3,4 | 10 de 24 |

A tabela conta só as cartas pagas pelo custo; o que entra pela habilidade do Líder não aparece nela. Por isso
"sem baixar nada" está alto.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 9 | 0 |
| 4 | 31 | 3 |
| 3 | 35 | 8 |
| 2 | 17 | 3 |
| 1 | 12 | 2 |
| 0 | 9 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 19 | 8 | 3 | 8 |
| 3 | 15 | 8 | 1 | 6 |
| 2 | 18 | 9 | 3 | 6 |
| 1 | 5 | 0 | 0 | 5 |
| 0 | 6 | 1 | 2 | 3 |

- **Por margem pedida**: 1000 em 15 de 20; 2000 em 2 de 5; 3000 em 5 de 18; 4000 em 2 de 8.
- **Com qual carta**: Mihawk de 5 11, Sabo 5, Nami de 2 4, Lim de 4 4.
- **Proteger Personagem**: 16 de 42 ataques a Personagens levaram Counter. Mihawk (5 de 6), Enel (5 de 7) e
  Doflamingo (2 de 9).

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Lista**: a resposta fala das cartas sem dizer qual lista usar: testou só o Luffy de 9 entre as cartas de
   OP18; gostou muito da Nico Robin OP18-031 (desvira no fim do turno); não sabe do Zoro & Sogeking; prefere o
   Edward.Newgate de 5 ao Enel, pelo meta de Blockers pequenos. A lista do deck do meta ficou a média (a do 5-1),
   sem troca; entrar com a Robin fica para a próxima revisão.
2. **Quem começa**: sempre começar; o segundo turno, com 4 DON!!, precisa de uma carta de pé para o Líder.
3. **Mulligan**: a Lim de 3 (buscadora) segura a mão; a mão costuma ter muito Counter de 2000.
4. **Líder**: com 4 DON!!, Sabo ou Doflamingo; o Mihawk também cedo, pelos dois ataques de 7000.
5. **Matchups**: contra amarelo e azul, proteção contra remoção (Nola no turno 1; a Robin de OP18 seria uma
   opção); foco na Vida do oponente e Eventos para travar (Electrical Luna); Enel roxo é muito ruim; contra a
   curva de 2, Lim de 3 com outro ODYSSEY. A resposta não diz qual carta é o "mini Luna".

O que os dados ainda não medem: o global deste Líder (16 jogos), quais cartas estavam na mão no mulligan e o
que o Líder baixou em cada turno separado do resto das escolhas.
