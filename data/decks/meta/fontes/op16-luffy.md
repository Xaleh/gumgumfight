# Monkey.D.Luffy Verde/Azul (OP16): a lista e como jogar

**O deck quer encher o campo de Personagens Impel Down, baixar o máximo de atacantes num turno e agredir no
seguinte.** São muitos corpos de 2 que compram carta ao entrar, o Buggy de 5 que baixa um Prisoner de graça e o
Líder que devolve 2 DON!! por turno enquanto o campo é só de Impel Down. O fechamento é a Hancock de 7, com
[Unblockable], e o Brook no turno do letal.

> **Revisado pelo dono do projeto em 07/12/2026** (rascunho de 07/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-07`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do TORNEIO GUMGUM FIGHT: FERIADÃO NA GRAND LINE
> (#7, 3-2). Amostra: 11 jogos (5 vitórias), em 11 partidas gravadas nos torneios do pacote, com 1.055 decisões;
> 1 replay do pacote não pôde ser refeito. Torneios do pacote: TORNEIO GUMGUM FIGHT: FERIADÃO NA GRAND LINE
> (encerrado em 07/12/2026, 28 jogadores), Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de
> teste (30/11/2026, 11 jogadores). Os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. **A amostra é
> muito pequena** (11 jogos, quase todos de um jogador): quase tudo aqui é "o que estes jogadores fizeram", não um
> padrão do deck. Onde está marcado **(leitura)** é interpretação do rascunho que a revisão não comentou. Os sete
> pontos do rascunho (os Prisoner, o Brook, quem começa, o mulligan, o Let's Go!!, o Prisoner como Counter e os
> confrontos) foram conferidos na revisão (seção "Revisão", no fim). A lista (`op16-luffy.json`) e o perfil do bot
> (`op16-luffy.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo: a revisão diz que a melhor curva do deck é a par, e o guia lê isso como ir em segundo.
- Segure a mão que tem Luffy de 1, Mr.1 ou Mr.2: eles fazem campo cedo e repõem a mão ao entrar.
- Mantenha só Impel Down em campo e ative o Líder em todo turno, para desvirar até 2 DON!!.
- Baixe o máximo de atacantes num turno e agrida no seguinte. O alvo é a Vida; Personagem, só no meio do jogo.
- Defenda pouco com 4 e 3 de Vida e passe a defender com 2 ou menos. O Prisoner pode ir de Counter.
- Feche com a Hancock de 7. O Brook entra só no turno do letal, e o Let's Go!! só vai como [Main] quando dá o
  letal e a mesa favorece; senão, é Counter.

## Lista de referência (a do 7º do Feriadão, com 8 Prisoner)

**A lista de referência é a de melhor colocação** (a do 7º do FERIADÃO NA GRAND LINE, 3-2), com **8 Prisoner of
Impel Down**, 1 Ivankov e 1 Hancock de 7 (revisão). É a coluna "Melhor lista" da tabela abaixo; a coluna "Qtd" é
a média, que ficou de fora. Em relação à média: +4 Prisoner of Impel Down; −1 Ivankov, −1 Hancock de 7, −1 I Know
You're Strong e −1 Electrical Luna.

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 7:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (FERIADÃO NA GRAND LINE · #7 3-2).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Monkey.D.Luffy | OP16-034 | 1 | +1000 | 4 | 4 |
| 4 | Domino | EB05-025 | 2 | +1000 | 2,86 | 4 |
| 4 | Mr.1(Daz.Bonez) | OP16-054 | 2 | +1000 | 4 | 4 |
| 4 | Mr.2.Bon.Kurei(Bentham) | OP16-055 | 2 | não tem | 4 | 4 |
| 4 | Mr.3(Galdino) | ST30-014 | 2 | +2000 | 3,43 | 4 |
| 2 | Boa Hancock | EB05-028 | 4 | +1000 | 1,71 | 2 |
| 4 | Crocodile | OP16-045 | 4 | não tem | 3,43 | 4 |
| 2 | Emporio.Ivankov | OP16-026 | 4 | +1000 | 1,86 | 1 |
| 4 | Mr.3(Galdino) | OP16-056 | 4 | +1000 | 3,71 | 4 |
| 4 | Buggy | OP16-048 | 5 | +1000 | 4 | 4 |
| 1 | Brook | OP15-032 | 6 | +1000 | 0,71 | 1 |
| 4 | Prisoner of Impel Down | OP16-042 | 6 | +2000 | 4 | 4 (8 na lista) |
| 2 | Boa Hancock | OP16-032 | 7 | não tem | 1,86 | 1 |
| 1 | Demon Aura Nine Sword Style Asura Blades Drawn Dead Man's Game | OP12-037 | 1 (Evento) | [Counter] +3000 | 0,71 | 1 |
| 1 | I Know You're Strong... So I'll Go All Out from the Very Start!!! | OP13-040 | 1 (Evento) | [Counter] +3000 | 0,57 | 0 |
| 3 | Let's Go!! To the Navy Headquarters!! | OP16-038 | 1 (Evento) | [Counter] +3000 | 3 | 3 |
| 1 | Electrical Luna | OP08-036 | 3 (Evento) | não tem | 0,29 | 0 |
| 1 | Gravity Blade Raging Tiger | OP06-058 | 7 (Evento) | não tem | 0,71 | 1 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Luffy de 1 (4), Mr.1 (4), Mr.2 (4), Buggy de 5 (4), Prisoner
  of Impel Down (4, ver abaixo), Mr.3 de 4 (3,71).
- **Prisoner of Impel Down**: a carta pode ter qualquer número de cópias, e as duas listas do dossiê jogam **8**.
  A lista média corta em 4 (o máximo de uma carta comum) e completa as 50 com cartas de pouco peso: Electrical
  Luna (0,29) e I Know You're Strong (0,57), que a melhor lista não usa. **A lista de melhor colocação, com 8
  Prisoner, fecha 50 cartas sem elas** (e com 1 Ivankov e 1 Hancock de 7 no lugar de 2). A revisão escolheu essa.
- **Brook** (OP15-032) é Straw Hat Crew e não Impel Down: com ele em campo, a habilidade do Líder (que pede só
  Personagens Impel Down) não funciona (pelo texto das cartas). **Fica na lista** (1 cópia), para o turno do letal
  (revisão; ver "Fim de jogo").
- **Ficaram de fora** (média pesada de cópias): Jinbe OP16-027 (0,57) e Monkey.D.Luffy ST30-012 (0,57), as duas da
  outra lista do dossiê.

## Começo de jogo: a curva par e o campo cedo

**Vá em segundo (leitura da revisão).** A resposta diz que a melhor curva do deck é a **par**, para aproveitar o
turno de baixar o máximo de atacantes e agredir no seguinte. Quem joga em segundo tem 2, 4, 6, 8 e 10 DON!! nos
seus turnos; por isso o guia e o perfil leem a resposta como "ir em segundo". A resposta não diz isso com essas
palavras. Na amostra, começando, 3-2; em segundo, 2-4. Quem ganhou a escolha começou em 2 de 5 vezes. O pacote não
traz o global separado por quem começa.

**Luffy de 1, Mr.1 e Mr.2 seguram a mão** (revisão): fazem campo cedo, colocam pressão no oponente e repõem a mão
comprando carta ao entrar. A resposta não diz quais mãos se trocam; o perfil, sem nenhuma das três, usa o critério
padrão dos Personagens baratos. Na amostra, as mãos mantidas tinham mais cartas de custo 2 ou menos (2,8 em média)
que as trocadas (1,7).

Os primeiros turnos são dos corpos baratos e dos buscadores:

- **Mr.1**, **Mr.2** e **Domino** foram as jogadas dos 5 turnos de 3 DON!!: Mr.1 (4), Mr.2 (2) e Domino (2).
- **Luffy de 1** é buscador: depois dele, os jogadores pegaram Mr.2 (7), Prisoner (6) e Mr.3 de 4 (4).
- **Domino** também busca: depois dele, pegaram Luffy de 1 (5), Mr.1 (4) e Buggy de 5 (3).

## Meio de jogo: o Líder desvira 2 DON!! e o campo enche

A habilidade do Líder: "[Activate: Main] [Once Per Turn] Se os únicos Personagens no seu campo são do tipo {Impel
Down}, desvire até 2 dos seus DON!!." Ative em todo turno: na amostra ela saiu em todos os turnos registrados do
turno 3 ao 11 (59 ativações). Na prática, são 2 DON!! a mais por turno **(leitura)**.

> **Baixe num turno, agrida no seguinte.** O deck quer baixar o máximo de atacantes num turno e agredir no turno
> seguinte (revisão).

As cartas que enchem o campo:

- **Crocodile** (4, [Blocker]) devolve à mão, ao entrar, um Personagem de custo 2 ou mais para baixar um Impel Down
  de custo 2 ou menos. Nas escolhas depois dele aparecem Mr.1 (14), Domino (6) e Mr.2 (6). **(leitura)** É o laço
  de devolver e baixar de novo os de 2 que compram carta ao entrar. Foi a jogada de 4 DON!!: 5 vezes em 6 turnos.
- **Buggy de 5** compra 1 ao entrar e baixa um Prisoner da mão: em 12 das 14 escolhas depois dele, o alvo foi o
  Prisoner. No turno do oponente, dá [Blocker] a um Prisoner.
- **Mr.3 de 4** vai para o lixo para comprar 2, e um Personagem do oponente de custo 9 ou menos não ataca. Foi
  ativado 8 vezes; alvos: Alvida (5), Teach (2), Shiki (1).

Gaste o DON!! do turno: a sobra no fim do turno ficou de 0 a 0,6, e só 1 turno passou sem baixar nada (com 10
DON!!).

## Fim de jogo: Hancock de 7, Brook e Let's Go!!

O fechamento é a Hancock de 7 (9000, [Unblockable], e um Personagem do oponente não pode ser virado). Ela entrou
com 8 e 9 DON!!.

> **O Brook só entra no turno do letal.** Baixe o Brook quando há possibilidade de letal (revisão). Vale pesar se
> ele entra antes de atacar com o resto da mesa.

A sequência do Brook, pela revisão:

- **Ao entrar**, o Brook vira uma carta do oponente: um DON!! ativo, para tirar um Counter ou um Blocker possível,
  ou o Estágio do Franky, se o Estágio for defensivo.
- **A habilidade dele** manda o Brook para o lixo e desvira outro atacante. Na amostra ele foi ativado 2 vezes, as
  duas na Hancock de 7.
- **O Líder** então desvira mais DON!!, que vão para o Personagem que ataca de novo.

> **Let's Go!! depende da partida.** Com letal possível e a mesa favorável ao Evento, jogue como [Main]; senão,
> use como Counter (revisão).

Como [Main], o Let's Go!! To the Navy Headquarters!! vira 6 DON!! e, com 5 Impel Down de nomes diferentes, desvira
o Líder e todos os Personagens. Foi jogado assim 1 vez, com 9 DON!!; como Counter (+3000), 5 vezes.

## Plano de turnos para treinar

1. **3 DON!! (começando): um corpo de 2.** Mr.1, Mr.2 ou Domino, para fazer campo cedo.
2. **4 DON!!: Crocodile.** Devolva à mão um Personagem de custo 2 ou mais e baixe um Impel Down de custo 2 ou
   menos. Ative o Líder, como em todo turno, para desvirar até 2 DON!!.
3. **5 DON!! (começando): Buggy de 5.** Compre 1 e baixe um Prisoner da mão. O turno chega a 2,6 ataques.
4. **6 DON!!: mais atacantes.** Mr.3 de 4, Luffy de 1, Hancock de 4 ou Ivankov. O turno chega a 2,5 ataques.
5. **7 DON!! (começando): Mr.1, Buggy de 5 ou Ivankov.** O turno chega a 3,4 ataques.
6. **8 DON!!: Hancock de 7.** Com 9000 e [Unblockable], é o fechamento do deck. Buggy de 5, Mr.2 e Luffy de 1
   também saíram neste turno.
7. **10 DON!!: feche o jogo.** Buggy de 5 (o mais jogado), Mr.3 de 4, Crocodile ou Hancock de 7. Com letal
   possível, entram o Brook e, se a mesa favorece, o Let's Go!! como [Main].

## Ataque: Vida ou Personagens

Ataque a Vida: foram 123 ataques no Líder e 23 em Personagens (16%). Bata em Personagem no meio do jogo, com o
oponente em 4 e 3 de Vida (17 de 74 ataques), e quase nunca no fim.

- **Alvos que apareceram**: Charlotte Pudding (4), Wang Zhi, Don Marlon, Luffy OP14-013 e Kid & Killer (2 cada).
- **Quem ataca**: o Líder em 54 ataques; depois Mr.1 (17), Hancock de 7 (12), Mr.2 (11), Prisoner (11), Luffy de 1
  (10) e Buggy de 5 (8).
- **Onde vai o DON!!**: Líder (32), Mr.1 (20), Luffy de 1 (15), Crocodile (12) e Mr.2 (12).
- **Mr.1** com DON!! e 5 cartas na mão vai a 5000.
- **Luffy de 1** ganha +1000 por Personagem de nome diferente.
- **Mr.2**, ao atacar, fica com o poder do Líder do oponente.

## Defesa: Counter, bloqueio e Trigger

**Defenda pouco com 4 e 3 de Vida** (3 Counters em 14 ataques e 3 em 16) e passe a defender com 2 ou menos (24 de
40).

> **O Prisoner pode ir de Counter.** Com 8 cópias, as compras e os buscadores do deck, é bem possível achar outro
> até o turno do Buggy de 5 (revisão).

- **Quanto pagar**: defenderam 1000 em 54% das vezes (13 de 24), 2000 em 5 de 10, 3000 em 5 de 12, 4000 em 2 de 9
  e 5000 em 3 de 8.
- **Com qual carta**: Prisoner of Impel Down (14, 8 delas com 0 de Vida) e Buggy de 5 (10) foram os Counters mais
  usados.
- **Let's Go!!** fica de Counter quando não dá o letal (revisão; ver "Fim de jogo").
- **Blockers usados**: Crocodile (9) e Prisoner, com o [Blocker] do Buggy de 5 (3).
- **Proteger Personagem**: Buggy de 5 (6 de 8), Crocodile (4 de 12) e Hancock de 7 (2 de 3) foram protegidos. Mr.1
  (2 de 16) e Luffy de 1 (0 de 3) foram deixados.
- **Trigger**: as cartas da lista média com [Trigger] são Domino (4), Gravity Blade Raging Tiger (1) e Electrical
  Luna (1). Na amostra, a pergunta da carta da Vida apareceu 32 vezes e a resposta foi "sim" em 2. O arquivo não
  registra qual carta saiu da Vida.

## Detalhes que decidem

- **O Brook e a habilidade do Líder**: todo o deck é Impel Down, menos o Brook e os Eventos. **(leitura)** Baixar o
  Brook desliga a habilidade enquanto ele estiver em campo; a ativação do Brook (ele vai para o lixo e desvira um
  Personagem de custo 8 ou menos) resolve isso no mesmo turno.
- **Mr.3 de 2** (ST30-014) vira e dá até 2 DON!! virados a cada Personagem de 6000 de base. Foi ativado 3 vezes, em
  Prisoner e Crocodile.

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos). Com menos de 30 jogos, a
leitura fica "poucos jogos":

| Confronto | Vitórias | Leitura |
|---|---|---|
| Saint Gunko OP18-060 | 56% (41) | favorável |
| Rocks.D.Xebec OP17-039 | 48% (58) | equilibrado |
| Buggy OP09-042 | 38% (32) | desfavorável |
| Luffy & Ace ST30-001 | 71% (7) | poucos jogos |
| Luffy ST10-002 | 61% (23) | poucos jogos |
| Franky OP18-021 | 50% (18) | poucos jogos |
| Ms. All Sunday OP18-041 | 50% (8) | poucos jogos |
| Enel OP15-058 | 48% (21) | poucos jogos |
| Nico Robin EB05-010 | 43% (14) | poucos jogos |
| Spandam OP18-079 | 41% (17) | poucos jogos |
| Luffy OP13-001 | 38% (26) | poucos jogos |
| Sabo OP13-004 | 36% (11) | poucos jogos |
| Luffy OP18-022 | 33% (9) | poucos jogos |
| Law OP14-001 | 23% (13) | poucos jogos |

Nos torneios do pacote (vitórias-derrotas): 2-1 contra Spandam, 1-2 contra Buggy, 1-1 contra Xebec, 1-1 contra
Law, 0-1 contra Luffy OP18-022.

Como jogar:

- **Buggy (38%, 32 jogos) e Xebec (48%, 58 jogos)**: agredir para deixá-los desconfortáveis quando começarem a
  baixar os Personagens caros que costumam baixar (revisão). 1-2 contra o Buggy e 1-1 contra o Xebec na amostra.

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Buggy (38%, 32 jogos)**: o único confronto desfavorável com amostra global razoável.
- **Gunko (56%, 41 jogos)**: favorável no global; nenhum jogo na amostra.
- **Xebec (48%, 58 jogos)**: o confronto mais jogado, equilibrado.
- **Law (23%, 13 jogos)**: o pior número, mas com poucos jogos.
- Na amostra não há jogos suficientes contra nenhum Líder para dizer como jogar o confronto.

## Os números da amostra

As tabelas dos 11 jogos da amostra, para conferir o que o guia diz.

### Mulligan

Trocaram a mão em 6 dos 11 jogos (2 vitórias); mantiveram em 5 (3 vitórias).

- As mãos mantidas tinham mais cartas de custo 2 ou menos (2,8 em média) que as trocadas (1,7). Das 6 trocadas, 3
  tinham 2 ou mais cartas de custo 5 ou mais; das 5 mantidas, 1.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno |
|---|---|---|---|
| 3 | 5 | Mr.1 (4), Mr.2 (2), Domino (2) | 1,0 |
| 4 | 6 | Crocodile (5), Domino, Luffy de 1, Mr.3 de 4, Jinbe | 1,7 |
| 5 | 5 | Buggy de 5 (3), Crocodile (2) | 2,6 |
| 6 | 6 | Mr.3 de 4 (3), Luffy de 1 (2), Hancock de 4 (2), Ivankov (2) | 2,5 |
| 7 | 5 | Mr.1 (3), Buggy de 5 (2), Ivankov (2) | 3,4 |
| 8 | 5 | Hancock de 7 (3), Buggy de 5, Mr.2, Luffy de 1 | 2,4 |
| 9 | 5 | Hancock de 7 (2), Luffy de 1, Ivankov, Domino, Let's Go!! | 4,0 |
| 10 | 15 | Buggy de 5 (5), Mr.3 de 4 (3), Crocodile (3), Luffy ST30-012 (2), Hancock de 7 (2) | 3,6 |

- Sobra de DON!! no fim do turno: de 0 a 0,6. Só 1 turno sem baixar nada (com 10 DON!!).

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 13 | 0 |
| 4 | 21 | 8 |
| 3 | 36 | 9 |
| 2 | 31 | 5 |
| 1 | 15 | 1 |
| 0 | 7 | 0 |

- No total: 123 ataques no Líder e 23 em Personagens (16%).

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 14 | 3 | 0 | 11 |
| 3 | 16 | 3 | 4 | 9 |
| 2 | 18 | 10 | 2 | 6 |
| 1 | 10 | 5 | 0 | 5 |
| 0 | 12 | 9 | 0 | 3 |

- **Por margem pedida**: 1000 em 54% (13 de 24), 2000 em 5 de 10, 3000 em 5 de 12, 4000 em 2 de 9, 5000 em 3 de 8.
- **Com qual carta**: Prisoner of Impel Down 14 (8 delas com 0 de Vida), Buggy de 5 10, Let's Go!! 5, Mr.3 de 4 5,
  Mr.3 de 2 3, Mr.1 3.
- **Blockers usados**: Crocodile 9, Prisoner (com o [Blocker] do Buggy de 5) 3.
- **Proteger Personagem**: 21 de 62 ataques a Personagens levaram Counter. Protegidos: Buggy de 5 (6 de 8),
  Crocodile (4 de 12), Hancock de 7 (2 de 3). Mr.1 (2 de 16) e Luffy de 1 (0 de 3) foram deixados.

## Revisão

Respostas do dono do projeto em 07/12/2026 aos pontos deixados em aberto no rascunho:

1. **Lista (Prisoner)**: a lista de referência é a do 7º do Feriadão, com 8 Prisoner of Impel Down, 1 Ivankov e 1
   Hancock de 7 ("Isso").
2. **Lista (Brook)**: fica. Entra quando há possibilidade de letal: vira uma carta do oponente, vai para o lixo
   pela própria habilidade para desvirar outro atacante, e o Líder desvira mais DON!! para o ataque seguinte.
3. **Quem começa**: "a melhor curva desse deck é na curva par". O guia lê como ir em segundo **(leitura)**.
4. **Mulligan**: Luffy de 1, Mr.1 e Mr.2 seguram a mão. A resposta não diz quais mãos se trocam.
5. **Let's Go!!**: depende da partida; como [Main] quando dá o letal e a mesa favorece, senão como Counter.
6. **Prisoner como Counter**: vale usar; com 8 cópias e os buscadores, outro aparece até o turno do Buggy de 5.
7. **Matchups**: contra Buggy e Xebec, agredir para deixá-los desconfortáveis quando começarem a baixar os
   Personagens caros. As outras notas não foram comentadas e seguem como leitura do rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, e a amostra
deste Líder é muito pequena (11 jogos, quase todos de um jogador).
