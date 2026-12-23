# Tempo no One Piece Card Game: o que o bot precisa saber

Este documento registra os conceitos de "tempo" (ritmo, iniciativa, uso dos recursos do turno) que um
jogador de TCG usa sem pensar e que o bot heurístico antigo (`packages/engine/src/bot/simple.ts`) não
tinha. Cada conceito aponta para o termo da função de avaliação (`packages/engine/src/bot/evaluate.ts`)
ou para a parte do planejador (`packages/engine/src/bot/planner.ts`) que o representa, e para o teste
de posição que o cobre (`packages/engine/test/bot-positions.test.ts`).

A arquitetura em uma frase: o bot **simula** as jogadas com o próprio motor (`applyAction`) e compara
os resultados por uma **função de avaliação**; os conceitos abaixo entram como termos dessa função ou
como regras de quais linhas a busca explora. Nada aqui é regra fixa do tipo "se X, faça Y".

## 1. Os recursos do turno: DON!!

No OPTCG o DON!! é o tempo em estado puro: a cada turno você ganha 2, e cada DON!! não usado no turno é
tempo perdido. Usos, em ordem do que um jogador bom considera:

1. **Jogar na curva.** Baixar um Personagem do custo que o DON!! permite, todo turno, é a base: o
   tabuleiro é o que converte DON!! em dano nos turnos seguintes.
2. **DON!! em quem ataca.** Sobrou DON!!: +1000 em cada ataque. Anexar em quem **não** vai atacar
   neste turno não vale nada (os DON!! voltam para a área de custo na Renovação).
3. **DON!! guardado para a defesa.** Eventos [Counter] custam DON!! no turno do oponente. Fechar o
   turno com 0 DON!! ativo e um Evento [Counter] na mão é jogar fora a carta.
4. **DON!! −X** (devolver ao deck de DON!!) é custo permanente: aquele DON!! não volta mais.

| Conceito | Onde está | Teste |
|---|---|---|
| Anexar só em quem ataca | `planner.ts`: `candidateMoves` gera "anexar k DON!! e atacar" como jogada composta; `attachDon` solto só no Líder | `anexa DON!! e ataca no mesmo turno` |
| DON!! anexado sem ataque não vale | `evaluate.ts`: `donReady` só conta no meio do próprio turno e em carta que ainda pode atacar; no fim do turno vale zero | `não gasta DON!! em quem não pode atacar` |
| Guardar DON!! para Evento [Counter] | `evaluate.ts`: `handCounterEvent` só é somado se `playCost ≤ donActive` | `guarda DON!! para Evento [Counter]` |
| DON!! −X custa de verdade | `evaluate.ts`: `don` (2200 por DON!! em campo) | `simulation.test.ts` (sem travar) |

## 2. Vida como recurso, não como placar

Levar dano cedo não é ruim: cada carta de Vida que sai **vai para a mão** (e pode ter [Trigger]). O
jogador que gasta dois Counters para proteger a quinta Vida perde duas cartas para ganhar uma. O
cálculo muda conforme a Vida cai: com 1 ou 2 de Vida cada ponto é a partida.

Por isso a Vida entra na avaliação por **tabelas**, não por "1 Vida = N pontos" — uma para a própria Vida
(`life`) e outra para a do oponente (`lifeOpp`). A do oponente saiu da otimização em auto-jogo (seção 9); a
própria, do ajuste por imitação dos 4 primeiros dos torneios (seção 11), que a baixou de
11 450 / 19 300 / 25 450 / 29 150 / 33 800:

| Vida | própria: acumulado | o último ponto vale | do oponente: acumulado | o último ponto vale |
|---|---|---|---|---|
| 5 | 25 802 | 4 150 | 64 700 | 3 150 |
| 4 | 21 652 | 4 199 | 61 550 | 4 450 |
| 3 | 17 453 | 3 582 | 57 100 | 5 100 |
| 2 | 13 871 | 4 878 | 52 000 | 14 600 |
| 1 | 8 993 | 8 993 | 37 400 | 37 400 |
| 0 | 0 | — | 0 | — |

A assimetria é a principal lição da otimização: **as duas últimas Vidas do oponente valem quase três
vezes** o que as mesmas Vidas valem para o bot. Com o oponente em 2 ou 1, o bot joga para fechar a
partida (DON!! nos ataques ao Líder, ataques extras para drenar os Counters) em vez de trocar
Personagens; com o oponente em 5 ou 4, cada acerto vale pouco mais que a carta que ele ganha (~1 600),
e tirar um Personagem caro continua sendo melhor.

Na defesa, uma carta com Counter +1000 na mão vale ~2 600, e a carta que sai da Vida, 2 900: com 5 a 2 de
Vida, perder um ponto custa de 3 600 a 4 900 e devolve uma carta, então o bot só defende quando o resto do
turno do oponente (seção 3a) torna o acerto perigoso; com 1 de Vida, defende com o que precisar. Os 4 primeiros
dos torneios defendem o Líder com 2 de Vida em 42 a 50% das vezes em que a mão bastava, e com 3 em 17 a 50%; a
tabela anterior fazia o bot defender 67 a 72% e 54 a 61%.

| Conceito | Onde está | Teste |
|---|---|---|
| Não contar com Vida alta | `evaluate.ts`: `life[]` + `handCard` | `com 5 de Vida deixa o ataque passar` |
| Fechar a partida | `evaluate.ts`: `lifeOpp[]` | `conta com o Blocker do oponente` |
| Defender com Vida baixa | idem | `com 1 de Vida usa Counter`, `com 2 de Vida e nenhum outro atacante do oponente deixa passar` |
| Bloquear para salvar o Líder no fim | `planner.ts`: `decidePending` simula cada bloqueio | `bloqueia com Vida baixa` |

## 3. Vantagem de cartas e pressão

Cada ataque ao Líder força o oponente a escolher: perder Vida (ganhando a carta) ou gastar Counter
(perdendo cartas). Atacar quando a **mão dele está pequena** é quando o ataque tem mais chance de
passar; atacar quando a mão dele está cheia pode ser bom mesmo assim, se o objetivo é **drenar** os
Counters antes do turno decisivo.

A mão do oponente é escondida, então o bot não simula o Counter dele; ele desconta um **risco**:

```
risco = P(ele consegue o Counter) × P(ele quer gastar) × (valor do acerto − valor do ataque falhar)
```

- `P(consegue)` (`counterAbility`): cada carta escondida tem Counter com chance `counterCard` (0,72; é
  +2000 com `counterBig`, 0,2) e **as cartas somam**: margem de +1000 contra 5 cartas é quase certa de ser
  coberta; +4000 contra 1 carta, impossível. Os valores vêm da composição dos decks prontos (49% das cartas
  têm +1000, 15% +2000), puxados para cima porque quem joga guarda os Counters na mão.
- `P(quer)` (`counterWill`) cresce quando o alvo é o Líder com pouca Vida (0,38 com 4 ou mais, 0,55 com 3,
  0,75 com 2, 0,85 com 1) ou um Personagem caro, e cai a cada 1000 a mais que ele teria de cobrir
  (`counterStack`: gastar duas cartas por uma Vida é raro com Vida alta, normal com Vida baixa). A tabela do
  Líder veio dos replays (seção 11): quando a mão bastava, as pessoas defenderam 78% com 1 de Vida, 68% com 2,
  48% com 3 e 33 a 36% com 4 ou mais; a tabela anterior (1, 0,9, 0,5, 0,25) era otimista com Vida baixa e
  pessimista com Vida alta.
- **Ataque fatal**: ele defende sempre que pode, e para sobreviver basta parar **um** dos acertos da linha.
  O risco do ataque que venceria é a chance de ele cobrir o acerto **mais barato** da linha, com a mão que
  tinha naquele momento (cada acerto anterior lhe deu uma carta da Vida). Antes, cada ataque era avaliado
  sozinho e o bot apostava a partida num terceiro ataque "70% de chance de passar" contra 5 cartas na mão.
- "Falhar" ainda tira uma carta da mão dele, então o risco raramente anula um ataque com margem.
- Uma vitória **provável** vale `winCap` (120 000, mais ou menos uma partida inteira de material) vezes a
  chance de passar, e não `win` (10 milhões): com `win`, 5% de chance de vencer agora valia mais que
  qualquer posição, e o bot jogava o turno inteiro fora em ataques que o oponente parava com uma carta.
  A posição que sobra quando o ataque fatal é parado é avaliada no fim do turno, como as outras linhas.

| Conceito | Onde está | Teste |
|---|---|---|
| Atacar com margem quando a mão dele é grande | `planner.ts`: `counterAdjust`; `candidateMoves` oferece k, k+1 e k+2 DON!! | `prefere margem contra mão cheia` |
| Mão do oponente é custo, a própria é valor | `evaluate.ts`: `handCardOpp`, `handCardBase` + `handCounter` | `avaliação: carta na mão` |

## 3a. Defesa: quantos ataques ainda vêm

Decidir um Counter olhando só o ataque da vez é o erro que um humano explora: gastar as duas cartas no
primeiro ataque e morrer no terceiro, ou guardar tudo e levar o ataque fatal. No turno do oponente, a
avaliação soma a **ameaça** do que ainda falta (`incomingHits` / `incomingThreat` em `evaluate.ts`):

1. Atacantes do oponente que ainda podem atacar (em pé, sem enjoo de invocação) e o DON!! ativo dele,
   distribuído para alcançar o Líder do bot com o máximo de ataques.
2. A melhor defesa do bot: cada [Blocker] em pé para o ataque mais caro de cobrir; os Counters da mão
   (impressos e Eventos [Counter] que o DON!! ativo paga) param os mais baratos.
3. `threatHit` por ataque que passa mesmo assim, e `lethal` se nem a defesa completa salva o Líder.

Assim a escolha "Counter agora ou guardar" compara as duas linhas já contando o resto do turno.

No planejamento do próprio turno (`defenseOrPlan` em `planner.ts`) só o **ataque fatal na mesa** pesa
(`lethalPlan`, 60 000): encerrar o turno com o oponente tendo mais acertos que a Vida do bot aguenta,
contando os Blockers em pé e os Counters da mão, é o erro que qualquer humano castiga. O resto da ameaça
(ataques que passam sem matar) fica de fora: ali ela deixava o bot passivo — guardando Blockers e cartas
na mão em vez de pressionar — e ele perdia mais do que ganhava (seção 9).

**A mecânica do deck (D20).** Até 22/12/2026, a defesa da conta era só Blocker e Counter da mão, e o ataque, um por
atacante. Contra gente isso errava dos dois lados: o Xebec quase não tem Counter impresso e se defende com o campo
(Newgate +3000 no Líder, Charlotte Linlin +1000, Shiki −3000 no Personagem atacante), e o Líder do Luffy OP18 ataca
duas vezes com 3 DON!! anexados. `mechanics.ts` lê isso do texto das cartas, sem nome de carta no código:

- **Defesa do campo** (`fieldDefenses`): habilidades `[On Your Opponent's Attack]` e "When your Leader … is
  attacked" que dão +poder ao Líder ou −poder ao atacante, com o custo (cartas da mão, com o filtro do descarte, e
  DON!!). `[DON!! xN]` e `[Your Turn]` ficam de fora; "Once Per Turn" usada no turno fica de fora, e volta na conta do
  turno seguinte. Custos que a conta não entende (devolver DON!!, tirar Vida…) deixam a habilidade de fora.
- **Atacar de novo** (`attacksAgain`): `[When Attacking]` que deixa o atacante em pé, com o DON!! anexado que pede. Na
  conta, o atacante leva esse DON!! se couber e vira dois ataques.
- **Compra** (`drawSources`): as habilidades de campo que compram a cada turno, marcando as que dependem de uma
  condição. Ainda não pesa em nada; é para o relógio do D21.

Na defesa, `incomingHits` usa as defesas do campo antes do Counter da mão (o descarte sai das cartas sem Counter
primeiro). O peso `fieldMechanics` liga a conta (1) e está **desligado** (0): medida em 22/12/2026, sozinha ela não
mudou nada. Na régua, 50,0% (47,7% a 52,3%, 120 partidas). Nas 548 decisões de defesa das partidas de gente
(`data/replays-gente/`), o bot segurou com Counter os mesmos 7 de 51 ataques ao Líder que a mão segurava, e aceitou
menos as habilidades do campo (46 de 152 contra 51; o Newgate, 16 de 27 contra 22): vendo mais defesa no campo,
ele se acha mais seguro e guarda as cartas. Contar direito não basta enquanto a carta na mão valer mais que a Vida
contra um deck que fecha a partida em dois turnos; isso é o relógio do D21, que parte desta conta.

**O relógio (D21).** `clock.ts` conta em quantos turnos cada lado fecha a partida, 4 turnos à frente, sem busca:
- **Ataque.** A cada turno do atacante entram o Líder e os Personagens dele, mais um corpo novo por turno enquanto
  houver mão e espaço. O ataque usa 60% do DON!! do turno, distribuído como em `incomingHits`, e conta o ataque duplo
  do D20. Os +poder temporários acabam: os "during this turn" no primeiro turno, os outros a partir do segundo.
- **Defesa.** Os Blockers seguram os ataques mais caros de cada turno. A defesa do campo do D20 entra uma vez por
  turno, paga com descarte. O resto sai do Counter da mão, que cresce com meia carta por turno e com cada Vida que
  vira carta. A mão escondida do oponente conta pelo Counter provável do deck dele (`handguess.ts`), e as compras do
  próprio bot pela composição que falta sair.
- **O relógio.** O defensor deixa passar os ataques mais caros até a Vida acabar e cobre os outros, dos mais
  baratos. O relógio é o último turno em que o Counter acumulado cobre o que sobra, mais a fração do turno seguinte.

Na avaliação, `clockKill` e `clockDie` pesam o quanto o bot está perto de fechar e de cair. O peso é quadrático, de
modo que o último turno conta mais. Com isso, a Vida e a carta na mão passam a valer pelo que fazem com o relógio.
`--pesos` no modo `--defesa` do diagnóstico mede um valor nas posições de gente, e `TEAM_WEIGHTS` separa os pesos do
Time dos outros níveis.

**Medido e não adotado (22/12/2026).** Os dois pesos estão em 0, também no Time:

- **A primeira versão** (os dois pesos em 2500, o Blocker segurando um ataque por turno) fez 56,7% contra o Time
  (51,5% a 61,9%, 240 partidas). Reconferida com outra semente e sem parada antecipada, fez 52,1% (49,1% a 55,1%,
  800 partidas): a primeira medida foi inflada pela parada antecipada, que para quando uma versão abre vantagem. E
  quebrava 9 testes de posição.
  - Nos níveis normal e difícil, apagava a diferença entre as personalidades.
  - Deixava de bloquear com 1 de Vida para "guardar" o Blocker.
  - No plano do Xebec, voltava a descartar o Newgate com a Buckin na mão, o defeito relatado na rodada 4.
- **A versão que passa nos testes** (só no Time; o Blocker só no primeiro turno; a defesa dos Personagens da mão a
  partir do segundo turno; `clockDie` em 1000) fez 50,0% (46,2% a 53,8%, 320 partidas). Nas posições de gente,
  segurou 5 de 51 ataques com Counter (contra 7) e aceitou 51 habilidades de campo de 152.

Como termo da avaliação, o relógio puxa contra o que os testes de posição guardam: o Counter guardado vale mais que
a carta de custo alto, e o Blocker vale mais que a Vida. O relógio continua como medida, para o D22 escolher o plano
de jogo pela corrida.

Nos replays, a conta mostrou o que a tabela não via. No turno 8 da partida 1, o Xebec do bot tinha 12 cartas na
mão e só 6000 de Counter nelas. Com 2 de Vida, a conta dava 1,5 turno até cair, com ou sem Counter. A defesa dele
era o campo (Newgate, Linlin), e a mão era combustível.

| Conceito | Onde está | Teste |
|---|---|---|
| Blocker em pé e Counter na mão seguram o ataque fatal | `evaluate.ts`: `incomingHits` | `ameaça: o Blocker em pé e o Counter na mão seguram o ataque fatal do oponente` |
| A defesa do campo e o ataque duplo lidos das cartas | `mechanics.ts`; `evaluate.ts`: `incomingHits` | `bot-mechanics.test.ts` (D20) |
| O relógio dos dois lados | `clock.ts`; `evaluate.ts`: `clockValue`, `clockKill`, `clockDie` | `bot-clock.test.ts` (D21) |

## 4. Personagem virado é uma janela

Só se ataca Personagem **virado** (ou o Líder). Um Personagem que atacou fica virado até a Renovação
do dono: ele é a janela para removê-lo. Efeitos de "virar 1 Personagem do oponente" só valem se o
ataque vem **no mesmo turno**; virar e não atacar é o erro clássico do bot antigo.

No bot novo isso sai da simulação: a linha "ativar efeito de virar → atacar o virado → K.O." pontua o
Personagem removido; a linha "só virar" pontua zero (e paga o custo por ação).

A busca em feixe tem um ponto cego: cada passo guarda só as melhores linhas pela avaliação **daquele
momento**, e um acerto no Líder pontua na hora enquanto uma carta jogada só vale o que põe em campo. Dois
remendos em `planTurn`:

- **Linhas "tudo no Líder"** (`allOutLines`): antes do primeiro ataque, o bot também simula a linha inteira
  "cada atacante com o DON!! que precisa para alcançar o Líder, o que sobra por cima" (nas duas ordens, com e
  sem o DON!! extra). Sem isso, o feixe enchia de K.O.s e cartas jogadas e a linha de quatro acertos era cortada
  antes do fim (teste `acha o ataque fatal com vários atacantes pequenos`). Note que "quatro acertos contra 3 de
  Vida e a mão vazia" não é vitória garantida: cada acerto dá uma carta ao oponente, e o modelo de Counter
  (seção 3) conta com elas — a linha vale pelo que tem de chance de passar.
- **Reserva no feixe**: no máximo `SIBLINGS` (2) variantes da mesma jogada (o mesmo ataque com mais ou menos
  DON!!) por passo, e a melhor linha de cada número de cartas jogadas fica no feixe mesmo fora das primeiras.
  Sem a reserva, com 7 DON!! e duas cartas na mão o bot nunca via a linha que baixa as duas antes de atacar. Do lado defensivo, o
Personagem que atacou fica **exposto** ao contra-ataque, e a avaliação desconta parte do valor dele
quando o oponente consegue alcançá-lo.

| Conceito | Onde está | Teste |
|---|---|---|
| Virar e atacar | `planner.ts`: busca em feixe (a linha inteira é avaliada no fim) | `vira o Personagem e o ataca` |
| Atacar Personagem virado quando o K.O. compensa | `evaluate.ts`: `fieldCardValue` (custo, poder, palavras-chave) | `prefere K.O. de Personagem caro a dano no Líder com Vida alta` |
| Exposição do atacante | `evaluate.ts`: `exposed` | `avaliação: Personagem virado exposto` |

## 5. Blocker e Rush

- **[Blocker]** em pé protege o Líder e qualquer Personagem: o atacante tem que passar por ele (ou
  tirá-lo primeiro). Para o bot atacante, o modelo do oponente **bloqueia do jeito que mais prejudica**
  o bot (minimax de um nível em `opponentAnswer`), então a busca aprende a atacar o Blocker ou a
  atacar com margem para matá-lo.
- **[Rush]** ataca no turno em que entra: pressão imediata, e por isso vale um pouco mais no tabuleiro.

| Conceito | Onde está | Teste |
|---|---|---|
| Valor de Blocker em campo | `evaluate.ts`: `blocker` (+1500) | `avaliação: Blocker` |
| Oponente bloqueia na simulação | `planner.ts`: `opponentAnswer('block')` | `conta com o Blocker do oponente` |

## 6. Ritmo: quem está na frente simplifica

Quem está na frente (mais Vida, tabuleiro maior) quer trocar e atacar o Líder: cada troca encurta a
partida. Quem está atrás quer preservar Vida, tirar os atacantes do oponente e esperar o turno de virar
o jogo. A tabela de Vida côncava faz isso sozinha: com Vida alta o bot aceita trocas e ataques; com
Vida baixa, os mesmos pontos de Vida pesam mais que qualquer Personagem, e a avaliação passa a
preferir defesa.

Um caso especial é o **fim de jogo**: com o oponente em 0 de Vida qualquer acerto vence (a tabela dá
14 000 ao último ponto), então a busca encontra sozinha "tirar o Blocker e bater no Líder".

## 7. Carta na mão tem valor futuro

Uma carta não jogada não é zero: é a jogada do próximo turno e, se tem Counter, é defesa. Jogar um
[On Play] sem alvo só vale se o corpo em campo compensar a carta perdida; segurar a carta com [On Play]
para quando houver alvo é uma decisão que o bot novo toma pela comparação das linhas (jogar agora vs.
jogar outra coisa), não por regra.

A comparação das linhas não basta quando a alternativa é "não jogar nada": o corpo em campo vale mais que a
carta na mão (custo, poder), então o bot baixava um Vander Decken IX ("[On Play] descarte 1 {Fish-Man}: K.O. de
1 Personagem virado") como um 2000 vanilla, sem alvo, só para gastar o DON!! do turno, e perdia a remoção que
teria tirado um Personagem caro dois turnos depois. Por isso uma carta na mão cujo **efeito de entrada remove
algo do oponente** ([On Play] de Personagem ou Stage, [Main] de Evento: K.O., devolver à mão, pôr no fundo do
deck, descartar) vale o efeito guardado (`handEffect`, 3 000; metade para os efeitos que só preparam a remoção,
como virar ou −poder). Jogá-la com alvo troca esse valor pela remoção, que a simulação pontua; jogá-la sem alvo,
recusar o custo do efeito ou descartá-la como custo joga o valor fora, e a busca prefere baixar outra coisa. O
valor é fixo por enquanto (o efeito em si não é simulado fora do contexto); ajustá-lo é trabalho da próxima
rodada de pesos.

Duas outras coisas que uma carta na mão vale, vistas num deck de Rocks.D.Xebec que baixava a Buckin (custo 1,
2000, Counter +1000, efeito sem alvo no deck) no turno 1 "só para ter um Personagem em campo":

- **Combustível.** Com uma carta em campo cuja habilidade se paga descartando da mão (o Líder Xebec, Newgate,
  Shiki, Barbell, o Stage Fullalead: "You may trash 1 card from your hand: …"; `hasDiscardOutlet` olha o Líder, os
  Personagens e o Stage, fora [On Play] e [Trigger]), nenhuma carta da mão vale menos que `handFuel` (3 400): a
  saída a converte no efeito. É um piso, não um bônus: só as cartas baratas mudam de valor. A primeira versão
  (+1 000 por carta da mão, em toda a mão) deixava o bot passivo nos decks prontos com saída de descarte, e perdia
  44,5% contra a avaliação sem o termo (200 partidas); como piso, a Buckin passa a valer mais que o corpo dela em
  campo, e o resto da mão fica como estava.
- **Custo.** Uma carta de custo 6 na mão (Newgate) é a jogada de um turno inteiro e não se repõe; uma de custo 1
  vale pouco mais que o Counter impresso. Sem isso o bot descartava o Newgate (sem Counter) e guardava a Buckin
  (com Counter) ao pagar o Xebec. `handCost` (450 por ponto de custo, Personagens e Stages) entrou no valor da
  carta, e `handCardBase` caiu de 1 500 para 1 200 para a carta média valer quase o mesmo. É também a direção que
  os replays apontavam (seção 11): com Vida alta as pessoas gastam os Personagens baratos como Counter, e o bot
  valia toda carta da mão só pelo Counter impresso.

| Conceito | Onde está | Teste |
|---|---|---|
| Carta na mão vale | `evaluate.ts`: `handCardBase`, `handCost`, `handCounter`, `handSoftCap` | `avaliação: carta na mão` |
| Não jogar [On Play] sem alvo quando há alternativa | busca compara as linhas | `prefere a carta com efeito útil` |
| Remoção guardada na mão | `evaluate.ts`: `entryRemoval`, `handEffect`, `handEffectSoft` | `usa o efeito da carta de remoção quando há alvo, e a segura quando não há`, `avaliação: carta na mão com efeito de remoção` |
| Combustível das saídas de descarte | `evaluate.ts`: `hasDiscardOutlet`, `handFuel` | `num deck que descarta da mão, guarda a carta de custo 1 como combustível em vez de baixá-la` |

## 7a. O próprio deck: ordem desconhecida, composição conhecida

O bot decide pela visão do jogador, em que o próprio deck é uma fila de cartas escondidas. Simulando com ela,
um efeito que lê o topo do deck não vale nada: o Líder Rocks.D.Xebec ("[When Attacking] descarte 1 carta:
revele o topo do deck; se for {Rocks Pirates}, compre 2") custava uma carta e nunca comprava, e o bot recusava
sempre — abrindo mão da vantagem de cartas que é a razão de jogar o Líder. Um jogador de verdade não sabe a
ordem, mas sabe a lista: com 35 {Rocks Pirates} em 40 cartas, pagar 1 por 2 é lucro quase certo.

- A visão traz, só para o próprio jogador, a composição do que ele não vê (`PlayerState.unseen`: a lista do deck
  menos o que está à vista, com as definições dessas cartas). O oponente e os espectadores não recebem nada.
- Antes de simular, o planejador **sorteia um deck** com essa composição (`determinize`): cada carta escondida
  do deck recebe uma carta sorteada sem reposição. Todas as linhas da busca em feixe usam o mesmo sorteio.
- Uma pergunta paga ("pagar o custo?") ou uma escolha de opção decidida de verdade sai da **média de vários
  sorteios** (`decideSampled`, até 6): o valor esperado do efeito, e não o resultado de um deck só. Se os dois
  primeiros sorteios dão o mesmo resultado, o deck não pesa na decisão e os outros são pulados. O plano guardado
  do turno, que veio de um sorteio, não responde essas perguntas: elas são decididas de novo.

| Conceito | Onde está | Teste |
|---|---|---|
| Composição do próprio deck na visão | `view.ts`: `unseen` | `view.test.ts` (a do oponente nunca aparece) |
| Efeito que lê o topo vale o que o deck promete | `planner.ts`: `determinize`, `decideSampled` | `paga o custo do Líder quando o deck faz o efeito valer (Rocks.D.Xebec)` |

## 7b. Efeito que dura até o turno do oponente

A busca só olha o próprio turno (seção 8), então um efeito que vale **depois** dele não aparece em lugar nenhum:
a Jewelry Bonney EB05-001 ("[Activate: Main] [Once Per Turn] −1000 a 1 Líder ou Personagem do oponente com 6000
ou mais até o fim do próximo turno dele") ficava em campo sem nunca ser ativada, porque o −1000 só mudaria algo
se o bot atacasse o alvo neste turno; no fim do turno a avaliação não via diferença, e o custo por ação (30)
decidia contra. Um humano ativa sempre: é de graça, e o Líder do oponente ataca com 4000 no turno dele e é
nocauteado com um DON!! a menos no próximo.

Por isso um **modificador de poder que dura além do turno** ('nextOpponentTurn', 'untilYourNextTurn',
'endOfYourNextTurn') vale `powerMod` (800) por 1000 na carta em campo: o próprio soma, o do oponente desconta
(`lastingPowerMods` em `evaluate.ts`). Os "during this turn" ficam de fora: já valem na simulação dos ataques e
somem no fim do turno (o motor os apaga no `endTurn`, antes da avaliação da linha).

| Conceito | Onde está | Teste |
|---|---|---|
| −poder no oponente até o próximo turno dele | `evaluate.ts`: `lastingPowerMods`, `powerMod` | `usa a habilidade gratuita que enfraquece o oponente até o próximo turno dele (Jewelry Bonney)`, `avaliação: modificador de poder que dura até o próximo turno do oponente` |

## 7c. Personagem congelado até o turno seguinte

O mesmo ponto cego, com outro efeito: o Líder Shanks OP17-020 ("[Activate: Main] [Once Per Turn] descarte 1 carta
ou vire 1 DON!!: até 1 Personagem virado do oponente não desvira na próxima Renovação dele") nunca era usado. O
Personagem congelado passa o turno do oponente sem atacar nem bloquear e continua virado, ao alcance, no turno
seguinte do bot; nada disso aparece na simulação do próprio turno. Pior: o "não desvira" é **consumido** na
Renovação do oponente, que o motor executa dentro do mesmo `endTurn`, então no fim da linha nem o modificador
existia mais. O motor passou a registrar as cartas que ficaram viradas na Renovação (`GameState.refreshSkipped`,
zerado no fim do turno; vai na visão), e a avaliação desconta uma fração do valor do Personagem congelado:

- `frozenRested` (0,5): virado e não desvira (Shanks OP17-020, Arlong OP15-023): não ataca, não bloqueia, e segue
  virado para ser atacado;
- `frozenActive` (0,35): "cannot be rested" (Oden ST32-002): não ataca nem bloqueia, mas fica ativo, fora do alcance;
- `frozenNoAttack` (0,25): "cannot attack" (Stussy OP17-054): ainda bloqueia.

Só modificadores que duram além do turno contam. O próprio Personagem congelado desconta do próprio lado.

| Conceito | Onde está | Teste |
|---|---|---|
| Congelar o Personagem virado do oponente | `evaluate.ts`: `frozenFraction`; `engine/turn.ts`: `refreshSkipped` | `congela o Personagem virado do oponente com a habilidade do Líder (Shanks OP17-020)`, `avaliação: Personagem do oponente congelado até o turno seguinte vale menos` |

## 7d. Planos de jogo como gabarito

Um plano de jogo de um deck (como o Líder e a lista funcionam, o que fazer em cada fase) não vira regra no bot:
a arquitetura é busca + avaliação, e uma regra "se X, faça Y" para um deck quebra em outro. O que o plano dá é o
**gabarito**: monta-se o deck (`scripts`/rascunhos com as cartas da base), o bot joga partidas rastreadas com ele, e
cada decisão que foge do plano aponta um conceito genérico que falta na avaliação. Foi assim com o Shanks Verde de
OP17 (controle: buscar {Red-Haired Pirates}, congelar com o Líder, fechar com o Shanks de custo 10): a busca e o
Shanks de 10 já saíam certos; o Líder nunca era ativado, e a correção (7c) vale para todo efeito que congela. No
Rocks.D.Xebec (compra pelo Líder, sem Counter, defesa por Eventos e habilidades), o Líder, Shiki e Linlin já eram
usados como o plano pede; o que fugia era a escolha do descarte (7e).

## 7e. Qual carta descartar

O plano do Rocks.D.Xebec (OP17: quase sem Counter, compra pelo Líder, defesa pelos Eventos de custo 0 com
[Counter] +2000 e pelas habilidades) mostrou dois erros no descarte que paga o Líder:

- As candidatas de uma escolha pendente são cortadas em `maxChoices` (10), e a ordem era "as de maior valor
  primeiro", certa para alvos de dano ou de ajuda e errada para um descarte da própria mão: com 11 cartas na mão,
  a Buckin e os Eventos de custo 0 ficavam de fora, e saía um Newgate. Num descarte, as candidatas vão em ordem
  **crescente do valor na mão** (`handCardValue`, o mesmo da avaliação: custo, Counter, efeito guardado, piso de
  combustível).
- Um Evento [Counter] pagável valia um bônus fixo (`handCounterEvent`, 550) qualquer que fosse o +poder; os
  Eventos de +2000 por 0 DON!! são a defesa do deck e valem o +poder como um Counter impresso (`handCounter` por
  1000), além do bônus. O prêmio de remoção (`handEffect`) de um Evento vale metade: a remoção é o único uso da
  carta, e o prêmio só pesa no descarte e no Counter. Abaixo do piso de combustível a carta vale quase o piso (90%
  da distância até ele): entre duas que só servem de descarte, sai a que valia menos, e nenhuma passa à frente de
  uma carta que já valia mais que o piso (a Linlin de custo 5 não sai antes da Buckin).

| Conceito | Onde está | Teste |
|---|---|---|
| Descarte: as mais baratas primeiro | `planner.ts`: `pendingCandidates` | `num deck que descarta da mão…` (mão de 12 cartas, sem DON!!) |
| Evento [Counter] vale o +poder | `evaluate.ts`: `handCardValue` | `avaliação: carta na mão` |

## 7f. Mão cheia do oponente: a Vida dele vale menos

Na partida #903 (Shanks OP17-020 do bot contra Law OP01-002), o oponente estava com 2 de Vida e 12 cartas na mão
no turno 8. O bot foi com tudo na Vida (a tabela dava +52000 por levá-lo de 2 a 0) e deixou o campo dele
inteiro; dois turnos depois, perdeu para três atacantes. Com 12 cartas, deixar o oponente em 0 de Vida não o
deixa perto de perder: o último acerto esbarra nos Counters dele, e cada acerto ainda lhe dá uma carta. A busca
não era o problema: com feixe de 16 e 20 segundos, a linha de ataques na Vida continuava à frente da de
controle (o "Withdraw Now" que nocauteia dois Personagens).

Os dois últimos degraus de `lifeOpp` (de 2 para 1 e de 1 para 0) encolhem com a mão do oponente: cada carta
acima de `lifeOppHandFrom` (6) corta `lifeOppHand` (6%) desses degraus, até `lifeOppHandMax` (50%). Com 12
cartas, o corte é de 36%: levá-lo de 2 a 0 vale 33 mil em vez de 52 mil, e o K.O. de um Personagem caro virado
volta a competir. Com a mão pequena nada muda, e a linha fatal continua valendo a vitória (`win`): o corte mexe
só na posição que sobra quando o oponente não perde.

Medida (nível `hard`, decks prontos sorteados, assentos trocados): contra os pesos sem o corte, 135 x 105 (56%) em
240 partidas (`duel.ts`, sementes 1 a 4); contra o humano cuidadoso (`HUMAN=careful vs-human.ts 120`), 100 x 20
(83%), o mesmo da seção 10.

| Conceito | Onde está | Teste |
|---|---|---|
| Os últimos degraus de Vida do oponente dependem da mão dele | `evaluate.ts`: `lifeValue` (`lifeOppHand*`) | `com a mão do oponente cheia, controla o campo…` (12 cartas: ataca o Kid virado; 1 carta: vai na Vida) |

## 8. O que o bot ainda não sabe

- **Mão do oponente**: a mão real nunca, mas, com o deck provável do Líder dele, a composição provável das cartas
  escondidas (seção 13): o Counter que deve estar lá e o [Rush] que ele pode baixar. Sem deck provável, só o tamanho da
  mão e as cartas reveladas (`GameState.knownHand`, seção 12). O resto do que o deck provável diz (remoções, a carta
  que muda o turno dele) ainda não pesa em nada.
- **O próprio deck** entra por sorteio (seção 7a), mas a composição não é usada para mais nada: quantos Counters
  ainda há e os **[Trigger]s** prováveis não pesam em decisão nenhuma.
- **Sinergias de deck** além do que o texto das cartas faz quando simulado: só a defesa do campo e o ataque duplo
  na ameaça do próximo ataque (seção 3a, D20). Um deck de combo
  precisa de leitura de várias jogadas à frente que a busca de um turno não alcança.
- **Efeitos manuais (⚙)**: o bot só confirma; a simulação não aplica nada.
- **O turno seguinte**: o planejamento olha só o próprio turno. A ameaça do oponente entra apenas nas
  decisões de defesa (seção 3a); no planejamento ela deixou o bot pior (seção 9). Com o perfil do deck, a jogada
  prevista para o turno seguinte já na mão vale um bônus (`nextTurn`, seção 12): uma aproximação, não um
  planejamento de dois turnos.
- **Pesos**: otimizados em auto-jogo contra versões do próprio bot (seção 9). Um estilo de jogo muito
  diferente (um humano que segura Counters até o fim, por exemplo) pode explorar o que o auto-jogo não
  mostra: relatos de partidas reais são o melhor guia para a próxima rodada. O "humano fraco" de
  `scripts/human.ts` (seção 10) é a primeira tentativa de medir isso sem gente.
- **Desenvolver ou pressionar**: com o oponente em 2 de Vida e a mão cheia, a avaliação preferia três ataques
  com margem a baixar cartas e controlar o campo. Os dois últimos degraus de `lifeOpp` agora dependem do tamanho
  da mão dele (seção 7f); o resto das tabelas de Vida continua vindo do auto-jogo, em que a pressão paga.

## 9. Como os pesos foram ajustados (e o que não funcionou)

**Busca mais rápida.** O motor copiava o estado com `structuredClone` a cada jogada, incluindo o
histórico da partida, que cresce o jogo todo. `cloneState` (`engine/apply.ts`) faz a mesma cópia ~4× mais
rápido (preserva objetos compartilhados, como o `structuredClone`), e o planejador simula sem o
histórico e sem o checkpoint do "cancelar". Uma jogada simulada caiu de ~0,4 ms para ~0,1 ms — o
servidor também ganha, porque toda ação passa pelo `applyAction`.

**Pesos por auto-jogo (SPSA).** `scripts/tune-weights.ts` parte de `DEFAULT_WEIGHTS` e, a cada rodada,
perturba todos os pesos ao mesmo tempo (±20% em escala log), põe as duas versões para jogar entre si
(96 partidas no nível `normal`, decks prontos sorteados, assentos trocados) e move os pesos na direção
de quem venceu. Duas rodadas de 150 iterações (~29 mil partidas). O que mudou:

- **Fechar a partida**: as duas últimas Vidas do oponente passaram a valer ~3× (tabela da seção 2).
- **Mão do oponente vale menos** (2 500 → 1 600 por carta): forçar Counter cedo rende pouco.
- **A própria mão vale mais** (Counter impresso: 500 → 1 100 por 1000): o bot guarda mais Counters.
- **Modelo de Counter do oponente mais otimista para o atacante**: chance de uma carta cobrir +1000
  0,60 → 0,42, queda por +1000 0,12 → 0,34, vontade de defender pela metade. Na prática, o bot espalha
  mais ataques com margem pequena em vez de concentrar DON!! num só.
- **Exposição** (Personagem virado no fim do turno) pesa menos: atacar com tudo compensa.

Resultado contra o bot anterior (assentos e quem começa alternados, 10 decks prontos):

| Confronto | Partidas | Vitórias do bot novo |
|---|---|---|
| `normal` novo x `normal` anterior (rodada 1) | 400 | 55,8% |
| `hard` novo x `hard` anterior (rodada 1) | 400 | 53,8% |
| `hard` novo x `hard` anterior (rodada 2) | 400 | 57,8% |
| `hard` novo x `hard` anterior (rodada 2, sem o desconto de Counters gastos: o bot atual) | 400 | 60,0% |

**O que foi medido e não melhorou** (`hard` novo x anterior, 160–200 partidas cada; ±3,5% é ruído):

| Tentativa | Resultado | Leitura |
|---|---|---|
| Ameaça do oponente no planejamento do próprio turno (peso 0,25 / 0,5 / 1) | 47% / 49% / 37,5% | Deixa o bot passivo: guarda Blockers e cartas em vez de pressionar |
| Ameaça só na defesa | 52% | Neutra no auto-jogo; ficou por ser o raciocínio certo contra humanos |
| Só "o oponente tem ataque fatal no próximo turno" no planejamento | 50,5–51,8% (`normal`) | Neutra |
| Descontar, em cada ataque da linha, os Counters que o oponente já deve ter gastado nos anteriores | 44,7% (`hard` com x sem, 300) | Com o modelo de Counter otimizado, deixava as linhas de muitos ataques otimistas demais: o `hard` passou a perder do `normal` |
| Busca 2× mais rápida com o mesmo feixe | 48% | O feixe limita, não o tempo |
| Feixe 16 em vez de 6, 600 ms | 50,5% | Mais busca não ajuda: o gargalo é a avaliação |
| Pesos por regressão logística sobre 21 mil posições de 2000 partidas | 43–44% | Prevê melhor quem vence (AUC 0,83 contra 0,79) e joga pior: correlação não é decisão (ex.: "Personagem na mão" valia mais que em campo, e o bot parava de baixar os de custo 1) |
| Só as tabelas de Vida da regressão | 44% | Idem |
| A mecânica do deck lida das cartas na ameaça (D20): a defesa do campo e o ataque duplo em `incomingHits` | 50,0% (47,7–52,3%; `team` com x sem, régua, 120 partidas) | Nas partidas de gente, a mesma defesa com Counter (7 de 51) e menos habilidades de campo aceitas (46 contra 51 de 152): conta mais certa, mesma avaliação. Base do relógio do D21 ([plano](plano-bot-competitivo.md), seção 5a) |
| O relógio dos dois lados como termo da avaliação (D21): `clockKill` e `clockDie` | 1ª versão 56,7% (51,5–61,9%, 240) e, reconferida sem parada antecipada, 52,1% (49,1–55,1%, 800), quebrando 9 testes de posição; versão final 50,0% (46,2–53,8%, 320) | A conta guarda o Counter e o Blocker contra o que os testes pedem (a carta de custo alto, a Vida). Fica como medida para o D22 |
| Busca de dois turnos (D19): as 6 melhores linhas do turno passam pelo turno simulado do oponente em 6 mundos do deck provável dele, e a troca de linha exige folga de 2 erros-padrão | 51,3% (48,6–53,9%; `team` com x sem, régua, 788 partidas) | Troca a linha em 22% dos turnos e quase não muda o resultado, por 1,5 vez a CPU: o oponente simulado é o bot heurístico, que discorda da avaliação sem jogar melhor que ela ([plano](plano-bot-competitivo.md), seção 5.1) |

**Rodada 3 (decisões ruins contra humanos).** As mudanças desta rodada não saíram de otimização, e sim de
traços de partidas (`trace-game.ts`, `trace-human.ts`) em que o bot `hard` fazia o que um jogador fraco
castiga: apostar a partida num ataque fatal que o oponente parava com uma carta (seção 3), não achar o ataque
fatal com quatro atacantes pequenos (seção 4), encerrar o turno com o Líder ao alcance de um ataque fatal
(seção 3a) e nunca explorar a linha que baixa duas cartas antes de atacar (seção 4). Medidas, 200 partidas
cada, `hard` x `hard` anterior e contra o "humano fraco" (seção 10): o auto-jogo não distingue as versões
(50–54%, dentro do ruído), e o humano fraco perde para as duas (~83%). As correções ficam pelo raciocínio e
pelos testes de posição, não por uma medida: o que falta é o relato de quem joga contra o bot.

**Rodada 4 (efeitos desperdiçados).** Quatro relatos de partidas contra o `hard`: o bot baixava cartas com
[On Play] de remoção sem usar o efeito (Vander Decken IX como corpo vanilla), recusava habilidades do Líder que
só davam vantagem (Rocks.D.Xebec: pagar 1 carta para comprar 2), no mesmo deck baixava a Buckin no turno 1 em
vez de guardá-la como Counter e combustível do Líder, deixava a Jewelry Bonney em campo sem ativar o −1000 e nunca
usava o "não desvira" do Líder Shanks OP17-020 (a partir de um plano de jogo do deck, seção 7d) e, no plano do
Xebec, descartava um Newgate com a Buckin na mão (seção 7e). As causas e as correções estão nas seções 7, 7a, 7b,
7c e 7e: o efeito guardado passou a valer na mão (`handEffect`), o
próprio deck passou a ser sorteado pela composição conhecida, com as perguntas pagas decididas pela média dos
sorteios, a mão passou a valer o combustível das saídas de descarte (`handFuel`) e o custo das cartas
(`handCost`), e o modificador de poder que dura até o turno do oponente passou a valer (`powerMod`). Medidas,
`hard` novo x `hard` anterior, por etapa:

| Etapa | Auto-jogo (300 partidas) | Humano fraco (100 partidas) |
|---|---|---|
| Remoção guardada + sorteio do deck | 152 x 148 (50,7%) | 83% (anterior: 79%) |
| + combustível (+1 000 por carta) e custo (300): descartado | 138 x 162 (46,0%) | 81% |
| + combustível como piso (3 400) e custo (450) | 198 x 202 (49,5%; pesos novos x sem os dois termos, 400 partidas) | 82% |
| + modificador de poder duradouro (`powerMod`, Bonney) | 101 x 99 (com x sem o termo, 200 partidas) | 81% |
| + Personagem congelado (`frozen*`, Líder Shanks OP17-020) | 101 x 99 (com x sem o termo, 200 partidas) | 85% |
| + descarte em ordem crescente e Evento [Counter] pelo +poder (plano do Xebec) | 100 x 100 (novo x anterior, 200 partidas) | 82% |

Fora a versão descartada do combustível, tudo dentro do ruído, como nas rodadas anteriores: as situações são raras
nos decks prontos, e o que muda é o que a pessoa vê quando joga. Os testes de posição cobrem os casos. O custo é tempo: a decisão média subiu de ~45 ms
para ~65 ms (p95 de ~260 ms para ~295 ms), pelos sorteios nas perguntas pagas e nas escolhas de opção.

## 10. Humano fraco

`scripts/human.ts` é um oponente para medição (não é um nível do jogo): desenvolve e ataca como o bot
heurístico (`simple.ts`), mas defende como gente — segura o ataque fatal sempre que pode, usa Counter com
Vida baixa (com `HUMAN=careful`, em todo ataque ao Líder com 2 de Vida ou menos), bloqueia para salvar o
Líder no fim e protege Personagens caros. Serve para pegar o que o auto-jogo não pega: o bot contra quem não
deixa passar o ataque decisivo. O `hard` vence ~83% contra ele; um humano de verdade joga a fase principal
bem melhor que o `simple.ts`, então a medida é um piso, não um retrato.

## 11. Decisões de gente: o extrator dos replays

Toda partida gravada (contra o bot, online, ranqueada, torneio) guarda o replay completo (`matches.replay`: seed,
decks e ações), e o motor é determinístico: o servidor refaz a partida e reconstrói, em cada decisão, exatamente a
visão que o jogador tinha (`viewFor`), a mesma com que o bot decide. `apps/server/src/decisions/extract.ts` percorre
os replays e emite um registro por decisão de um lado humano:

- quem (perfil, conta, tier e recompensa na hora), a fila e o formato, se venceu;
- a situação: turno, Vida e mão dos dois lados, DON!! ativo, a batalha em curso (atacante, alvo, poderes e a margem
  que o Counter teria de cobrir) nas decisões de defesa;
- o tipo da decisão (`main`, `counter`, `block`, `lifeCard`, `selectTargets`, `option`, `confirm`, `mulligan`,
  `chooseFirst`), quantas ações legais havia e a escolha, descrita por números de carta;
- nas escolhas de alvo e nas confirmações, a pergunta do motor (`prompt`, ex.: `searchToHand`, `orderBottomCards`)
  e a carta cujo efeito a abriu (`source`); nas escolhas que são só a ordem das cartas (as que voltam para o fundo
  do deck numa busca, as do topo, a Vida), `arrange`;
- no Counter, quanto a mão podia dar (Counters impressos e Eventos [Counter] pagáveis) e quanto a carta usada deu,
  para separar "não quis" de "não tinha como";
- a escolha do bot (`hard` por padrão) na mesma visão, e se bate com a do humano.

E, por turno do lado humano (`<saída>-turnos.jsonl`), o turno inteiro: cartas jogadas, ataques, DON!! anexados e
DON!! que sobrou, ao lado do turno que o bot jogaria a partir da mesma posição inicial (com o oponente respondendo
como na simulação do planejador). Comparar clique a clique na fase principal é barulhento (o bot anexa DON!! e
ataca; a pessoa ataca e anexa em outra hora); o turno inteiro é o que responde "desenvolver ou pressionar".

Com `--tournament <id|latest>` o extrator lê só os jogos de um torneio e grava em cada registro a colocação final do
jogador (`placement`); `--split N` repete o resumo para os N primeiros e para o resto. O resumo também mostra o
mulligan por mão inicial (quantos Personagens de custo ≤ 3, humano x bot), a escolha de quem começa e, nos Counters
usados no Líder, o tipo e o custo da carta e se ela caberia no DON!! do próximo turno (a hipótese das "cartas
mortas" para a defesa com Vida alta).

```bash
# Numa cópia do banco (o backup diário da VPS, ~/backups/gumgum-<dia>.db, copiado por scp): só lê, não grava nada.
DB_PATH=/caminho/gumgum.db npm run decisions -w @gumgum/server -- --limit 500 --out decisoes.jsonl
DB_PATH=/caminho/gumgum.db npm run decisions -w @gumgum/server -- --tournament-top 4 --queue tournament
DB_PATH=/caminho/gumgum.db npm run decisions -w @gumgum/server -- --top 20 --queue ranked --bot none
DB_PATH=/caminho/gumgum.db npm run decisions -w @gumgum/server -- --tournament latest --split 8
# Na própria VPS, com o pacote de produção (sem o repositório):
DB_PATH=~/apps/gumgumfight/shared/gumgum.db node --disable-warning=ExperimentalWarning \
  ~/apps/gumgumfight/current/server/decisions-cli.mjs --limit 500 --out ~/decisoes.jsonl
```

O resumo no terminal responde às perguntas desta rodada: em que tipo de decisão o bot mais discorda das pessoas;
com que frequência um humano usa Counter ou bloqueia um ataque ao Líder, por Vida e por margem, e só quando a mão
bastava (é o que os parâmetros `counterWill`, `counterStack`, `counterCard` da seção 3 chutam hoje); o ataque fatal
(quantos a mão parava, quantos o humano e o bot pararam, e as posições em que o humano segurou e o bot passaria, para
reproduzir); e, nos turnos inteiros, quem joga mais cartas e quem ataca mais, também com o oponente em 2 de Vida ou
menos (o "desenvolver ou pressionar" da seção 8).

**Primeira rodada em produção (421 partidas, 32 mil decisões, 2 078 turnos, outubro de 2026).** O bot concorda com
as pessoas em 47% dos cliques da fase principal e 72% dos Counters.

- **Ataque fatal**: quando a mão bastava (135 casos), as pessoas seguraram 94% e o bot seguraria 99%; a diferença
  bruta (73% contra 54%) eram 54 casos de gente gastando Counter sem ter como parar o ataque. Um único caso em que
  o humano segurou e o bot passaria (+8000 com quatro cartas e 2 DON!!).
- **Defesa do Líder quando a mão bastava**, humano x bot: 1 de Vida 78% x 82%, 2 de Vida 68% x 70%, 3 de Vida
  48% x 55%, 4 de Vida 36% x 5%, 5 de Vida 31% x 4%. Só com Vida alta o bot destoa; os quatro primeiros dos torneios
  também defendem ~30% com 4 de Vida. Hipótese: Counter com cartas mortas (as que não vão jogar), que o bot avalia
  como qualquer outra carta da mão. Falta medir o custo da carta usada contra o DON!! disponível antes de mexer.
- **Modelo do oponente**: a tabela de `counterWill` foi recalibrada com esses números (seção 3).
- **Turnos inteiros**: por turno, as pessoas jogam mais cartas (1,13 contra 0,97 do bot), atacam mais (2,39 contra
  2,24) e anexam menos DON!! (1,65 contra 2,04): mais ataques com menos margem, enquanto o bot concentra DON!! em
  poucos ataques. Com o oponente em 2 de Vida ou menos, atacaram mais que o bot em 46% dos turnos e menos em 15%.
- **Quem começa**: as pessoas escolhem jogar primeiro em 49% das vezes; os quatro primeiros dos torneios, em 15%.
  O bot com busca passou a jogar segundo. O JSONL serve para o
resto: calibrar esses parâmetros por regressão, ou ajustar os pesos da avaliação para concordar com os melhores
colocados em vez de só por auto-jogo (seção 9). Partidas cujo replay não refaz (versão antiga, texto de carta que
mudou) são contadas e puladas.

**Torneio de 25/10/2026 (16 inscritos, 20 partidas, 3 699 decisões; os 8 primeiros fizeram 2 831).**

- **Ataque fatal**: quando a mão bastava, os 8 primeiros seguraram 86% e o bot seguraria 100%. O bot já defende
  melhor que as pessoas aqui.
- **Defesa do Líder quando a mão bastava, 8 primeiros x bot**: 1 de Vida 71% x 64%, 2 de Vida 50% x 72%, 3 de Vida
  50% x 53%, 4 de Vida 30% x 5%, 5 de Vida 23% x 18%. As duas diferenças da rodada anterior se repetem: com 2 de Vida
  os bons jogadores deixam passar mais que o bot, e com 4 defendem muito mais.
- **"Cartas mortas" descartadas como explicação**: nos Counters usados no Líder com 4 ou 5 de Vida, só 11% (15% nos 8
  primeiros) eram Personagens acima do DON!! do próximo turno. O que muda é o custo: 2,6 em média com Vida alta, 3,2
  com Vida baixa. Com Vida alta as pessoas gastam os Personagens baratos; o bot vale toda carta da mão pelo Counter
  impresso, sem olhar o custo.
- **Mulligan**: o bot concorda 88%. Com um único Personagem de custo até 3, as pessoas mantêm a mão 30% das vezes; o
  bot troca sempre. Amostra pequena (10 mãos) para mudar a regra.
- **Quem começa**: os 8 primeiros escolheram jogar primeiro em 14% das vezes, o que confirma o bot jogar segundo.
- **Turnos inteiros**: as pessoas jogam mais cartas (1,18 contra 1,01), anexam menos DON!! (1,90 contra 2,29) e
  sobram mais DON!! ativos (0,38 contra 0,08), com quase o mesmo número de ataques.

**Ajuste por imitação nesse torneio (608 posições de defesa): não adotado.** A concordância nas posições fora do
ajuste subiu de 66,1% para 69,4%, dentro do ruído de 121 posições (±4 pontos). Os pesos sugeridos
(`life` 0/12 424/17 861/24 467/28 230/32 706, `threatHit` 3 725) aproximaram o bot das pessoas com 2 de Vida (Counter
47% para 20%, humanos 27%) e o afastaram com 4 (11% para 0%, humanos 22%). Na conferência, 200 partidas cada:
auto-jogo 50,0%, humano fraco 80,0% (o bot atual faz 82%), humano fraco cuidadoso 82,5% (82%). Neutro em tudo, então
os pesos atuais continuam. A defesa com Vida alta não sai só dos degraus da Vida: deixar passar um ataque dá ao bot
uma carta que ele não vê, que vale `handCard` (2 900), mais que uma carta conhecida média (~2 400 pelos Counters dos
decks prontos). `--with-hand` inclui esse peso no ajuste para a próxima rodada, com mais posições (todos os
torneios encerrados, `--tournament-top`).

**Ajuste por imitação dos 4 primeiros de todos os torneios (578 posições, 17 partidas): adotado.** A concordância
nas posições fora do ajuste subiu de 60,9% para 67,0% (115 posições, ±4,5 pontos). O ajuste baixou a própria Vida
inteira (tabela da seção 2), `lethal` de 2 700 para 1 512 e subiu `threatHit` de 2 250 para 2 890. Defesa do Líder
com Counter, humano / bot anterior / bot ajustado: 2 de Vida 42% / 67% / 42%, 3 de Vida 17% / 61% / 17%; com 1, 4
e 5 de Vida nada mudou. Na conferência, 200 partidas cada: auto-jogo 50,0%, humano fraco 81,0% (o bot anterior faz
82%), humano fraco cuidadoso 82,0% (82%). Foi adotado porque é a terceira amostra com a mesma direção (os bons
jogadores defendem menos que o bot com 2 e 3 de Vida: 34% e 21% contra 62% e 56% em 22/10, 50% e 50% contra 72% e
53% no torneio de 25/10) e não piorou em nenhuma conferência. A defesa com 4 de Vida (pessoas ~30%, bot 5%)
continua: essa rodada rodou sem `handCard`, porque a opção `--with-hand` ainda não estava na VPS.

### Ajuste dos pesos por imitação (Fase 6 com dados de gente)

`apps/server/src/decisions/tune.ts` (CLI `npm run decisions:tune -w @gumgum/server`) guarda as posições em que
jogadores decidiram uma defesa (Counter, bloqueio) e procura, por SPSA, os pesos que fazem o bot escolher o mesmo que
eles na mesma visão. A nota de cada variação é a concordância com as pessoas, não a vitória contra outra versão do bot
(o ajuste da seção 9). Só entram os pesos que pesam na defesa: os degraus da própria Vida (`life`) e a ameaça do
próximo ataque (`threatHit`, `lethal`). Eles quase não mudam o próprio turno (a ameaça é zerada no planejamento, e a
própria Vida só cai lá por efeito de carta); os pesos da mão também mudariam quais cartas o bot joga e ficam de fora.

```bash
# Os 8 primeiros do último torneio (só lê o banco; ~15 min de CPU no nível difícil)
DB_PATH=/caminho/gumgum.db npm run decisions:tune -w @gumgum/server -- --tournament latest --placement 8
# Os 4 primeiros de todos os torneios encerrados, também com o valor da carta que sai da Vida
DB_PATH=/caminho/gumgum.db npm run decisions:tune -w @gumgum/server -- --tournament-top 4 --limit 500 --with-hand
```

Um quinto das posições fica de fora do ajuste e mede a concordância antes e depois sem viés; a saída mostra também a
defesa do Líder por Vida (humano, bot atual, bot ajustado) e o json dos pesos. O resultado é um candidato: imitar a
defesa dos melhores também imita os erros deles, então ele só vira padrão se não piorar no auto-jogo (`duel.ts`) nem
contra o humano fraco (`vs-human.ts`).

## 12. Bot do Time: o conhecimento do deck como valores

O Bot do Time (`docs/plano-bot-time.md`) joga os decks do meta com um **perfil** (`packages/engine/src/bot/profile.ts`,
`data/decks/meta/<id>.profile.json`), escrito a partir do guia do deck e revisado pelo Time. A arquitetura não muda: busca
+ avaliação; o perfil entra como termos e pesos, nunca como regra "se X faça Y". O que ele dá:

| Conceito | Onde está | Teste |
|---|---|---|
| Arquétipo: aggro vale mais as últimas Vidas do oponente e menos a exposição; controle vale mais a mão | `profile.ts`: `ARCHETYPE_WEIGHTS`, `profileWeights` | `perfil de deck: pesos` |
| Papel da carta: `engine` vale a mais em campo (e entra antes nas candidatas), `defense` vale a mais na mão, `fuel` vale a menos (sai primeiro no descarte) | `evaluate.ts`: `handCardValue`, `fieldCardValue`; `planner.ts`: `candidateMoves` | `a carta de defesa vale mais na mão…` |
| Carta guardada até o DON!! certo (o Xebec de 10, o Shiki de 7): vale `holdBonus` na mão enquanto a regra vale | `profile.ts`: `holding`; `evaluate.ts`: `handCardValue` | `a carta guardada vale o bônus…` |
| Mulligan pelo guia (as cartas que seguram a mão) | `profile.ts`: `keepHand`; `planner.ts`: `planAction` | `perfil de deck: mulligan` |
| Mulligan atrás da carta-chave (`needKeep`: sem ela, troca) e quem começa (`goFirst`), lidos do perfil | `profile.ts`: `keepHand`; `planner.ts`: `planAction` | `com needKeep, só a carta de keep…`; `perfil de deck: quem começa` |
| Descarte pago no meio da linha (o custo depois do "sim"): com perfil, sai a carta que vale menos na mão, não a mais barata | `planner.ts`: `discardByProfile` em `simulate` | `Lucky.Roux: o descarte é o Zoro ou o Law repetido…` |
| Confronto por Líder adversário: a chance de Counter escondido muda com o deck dele | `profile.ts`: `matchups` em `profileWeights` | `perfil de deck: pesos` |
| A curva do próximo turno: ter na mão a jogada prevista para o DON!! seguinte vale `nextTurn` | `evaluate.ts`: `nextTurnPlay` | `nextTurn: ter na mão a jogada prevista…` |
| Cartas da mão reveladas ficam lembradas enquanto estão na mão | `engine/messages.ts`: `log` (reveal) e `engine/apply.ts`: o começo de `applyAction`; `view.ts`: `visibleCards` | `knownHand: a carta da mão revelada…` |
| A explicação de cada decisão (termos que mais mudaram, alternativas), para o painel do treinador | `evaluate.ts`: `evaluateTerms`; `planner.ts`: `explain` | `painel do treinador: explicação das decisões` |
| Deck de jogador escolhido para o bot (o "G Shanks" da partida #903): joga com o perfil do deck do meta de mesmo Líder | `team/profiles.ts`: `profileFor`; `online/room.ts` e `GET /api/bot/profiles/:id?leader=` | `o bot joga o deck de um jogador com o perfil do deck do meta de mesmo Líder` |

O ciclo de refinamento é o mesmo das rodadas anteriores, com mais fontes: as **marcações do Time** (`bot_feedback`,
com a visão exata do bot na jogada) viram testes de posição; o extrator mede a concordância **por Líder**
(`--leader`); o `decisions:tune --profile <deck>` ajusta os `weights` do perfil por imitação; e o agente
(`npm run bot:agent`) escreve o rascunho do perfil a partir do guia e aponta, numa partida, onde o bot fugiu do plano.

## 13. A mão provável do oponente

O bot sabia só o tamanho da mão do oponente: todo deck tinha 72% de cartas com Counter, o Rocks.D.Xebec (quase sem
Counter) e um Law cheio de +2000 do mesmo jeito. Um jogador de verdade sabe o Líder e, pelo meta, a lista que esse
Líder costuma jogar: "ele já gastou três dos oito +2000", "esse deck tem quatro [Rush] de custo 5".

**De onde vem o deck provável** (`DeckGuess`, `packages/engine/src/bot/handguess.ts`; montado no servidor por
`apps/server/src/stats/handguess.ts`):

1. As listas das partidas de pessoas com o Líder nos últimos 60 dias (as mesmas das estatísticas "Por Líder", sem os
   torneios em andamento), com as cópias esperadas de cada carta (uma carta em 3 cópias em metade das partidas vale
   1,5). Só com partidas de pelo menos 3 jogadores e 20 partidas, e **sem as partidas do próprio oponente**: o deck
   provável nunca é a lista de quem está do outro lado.
2. Senão, o deck do meta (`data/decks/meta`) com o mesmo Líder; senão, um deck pronto (ou do All Blue) com ele.
3. Sem nenhum, nada muda: o modelo fixo da seção 3.

**O que o bot deduz** (`handModel`, uma vez por decisão, na visão): do deck provável saem as cartas desse oponente que
o bot já viu (campo, lixo, Vida aberta, cartas da mão reveladas). Cada carta escondida da mão é uma carta sorteada do
que sobra, com uma vantagem opcional para as que têm Counter (`guessHold`, razão de chances: quem joga guarda os
Counters e gasta as outras; 1,45 levaria os 64% de cartas com Counter dos decks prontos aos 72% do modelo fixo). O
padrão é 1, a composição pura, que saiu um pouco melhor na medida abaixo. O
Evento [Counter] conta pelo +poder só se o DON!! ativo dele paga o custo. O resultado é a chance de uma carta
escondida cobrir 0, 1, 2, 3 ou 4 mil, e os [Rush] que ainda podem estar lá.

**Onde entra:**

- **Ataque** (`oppCounterChance` em `planner.ts`, no lugar de `counterAbility` quando há deck provável): as cartas
  reveladas da mão contam pelo Counter delas, e as escondidas pela distribuição. Contra um deck sem Counter, o ataque
  fatal de 6000 contra 5000 com 5 cartas na mão passa a valer a tentativa; contra um deck cheio de +2000, o bot
  nocauteia o Personagem virado.
- **Defesa** (`rushFromHand` em `incomingHits`): na ameaça do próximo ataque dele, um [Rush] que cabe no DON!! entra
  como mais um atacante quando a chance de ele ter ao menos um na mão passa de `guessRush` (0,5); entra o mais provável
  (um [Rush] revelado conta com certeza). Com 1 de Vida e o oponente com quatro [Rush] por 20 cartas, o bot deixa o
  [Blocker] em pé em vez de usá-lo num K.O. — o ataque fatal do turno seguinte (Líder + [Rush]) é o que o `lethalPlan`
  pune.

| Conceito | Onde está | Teste |
|---|---|---|
| Deck provável sem as partidas do oponente | `stats/handguess.ts`: `expectedCopies`, `HandGuesses` | `handguess.test.ts` (servidor) |
| O que já saiu sai do deck provável; Evento [Counter] só com DON!! | `handguess.ts`: `handModel` | `tira do deck provável o que o bot já viu…` |
| Não lê a mão real | `handModel` só lê a visão | `não lê a mão real: trocar as cartas escondidas…` |
| Counter pelo deck do Líder dele | `planner.ts`: `oppCounterChance` | `contra um deck sem Counter vai no ataque fatal…`, `as cartas reveladas da mão contam…` |
| [Rush] provável na ameaça | `evaluate.ts`: `rushFromHand` | `o [Rush] provável entra na ameaça…`, `…com ele, fica em pé para bloquear` |

**Medida** (`packages/engine/scripts/duel-handguess.ts`: nível `hard`, decks prontos sorteados, assentos trocados, o
deck provável de cada lado é o deck pronto do Líder adversário):

| Versão | Auto-jogo, com x sem a estimativa | Humano fraco (`GUESS=1 vs-human.ts`), com x sem, 200 partidas |
|---|---|---|
| `guessHold` 1,45 | 197 x 203 (49,3%, 400 partidas) | 160 x 155 vitórias do bot (80% x 77,5%) |
| `guessHold` 1 (o padrão) | 206 x 194 (51,5%, 400 partidas) | 157 x 155 (78,5% x 77,5%) |
| `guessHold` 1,45 sem o [Rush] (`guessRush` 2) | 93 x 107 (46,5%, 200 partidas) | — |

Tudo dentro do ruído (±3,5 pontos no auto-jogo, ±4 contra o humano), como nas rodadas da seção 9: o ganho não
aparece nessas medidas. Nos decks prontos, a composição de cada deck fica perto da média que o modelo fixo já usa
(e o deck provável é exatamente o deck do oponente, o caso mais favorável à estimativa), e as posições em que ela
muda a decisão (deck quase sem Counter, Evento [Counter] sem DON!! para pagar, [Rush] que fecha a partida) são raras.
A parte do Counter sozinha, com a vantagem de 1,45, deixava o bot cauteloso demais: o mesmo que a seção 9 viu, o
modelo mais otimista para o atacante ganha no auto-jogo. A estimativa fica pelo raciocínio e pelos testes de posição;
o próximo passo é medir onde ela pesa de verdade: nos decks do meta (Rocks.D.Xebec, quase sem Counter) e nas partidas
de gente (o extrator da seção 11 com `--leader`).

## Como medir

```bash
npm run compare-bots -w @gumgum/engine -- 100 hard easy          # taxa de vitória e tempo por decisão
npm run compare-bots -w @gumgum/engine -- 100 hard normal st03-crocodile st04-kaido
npx vitest run test/bot-positions.test.ts -w @gumgum/engine        # testes de posição deste documento

# Comparar dois conjuntos de pesos (json parcial sobre DEFAULT_WEIGHTS), assentos trocados:
npx tsx packages/engine/scripts/duel.ts 1 200 hard '{"exposed":800}' '{}'
# Otimizar os pesos (retoma de onde parou; confira o resultado no hard com o duel antes de adotar):
npm run tune-weights -w @gumgum/engine -- tune.jsonl 150 96 normal
# Ver uma partida jogada a jogada (DBG=<turno> mostra a linha escolhida em cada decisão):
npx tsx packages/engine/scripts/trace-game.ts 3 hard hard st10-law st09-yamato
# Contra o "humano fraco" (seção 10): taxa de vitória do bot, e uma partida jogada a jogada
npx tsx packages/engine/scripts/vs-human.ts 200 hard
HUMAN=careful npx tsx packages/engine/scripts/vs-human.ts 200 hard
# Mão provável do oponente (seção 13): com x sem a estimativa, e contra o humano fraco com ela
npx tsx packages/engine/scripts/duel-handguess.ts 1 200 hard
GUESS=1 npx tsx packages/engine/scripts/vs-human.ts 200 hard
npx tsx packages/engine/scripts/trace-human.ts 5 hard st02-kid st01-luffy
```

### A régua: duas versões do bot frente a frente

Os comandos acima servem para olhar; para **decidir** se uma mudança do bot entra, a medida é a régua
([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 4.1). Ela compara duas versões do bot, A e B, nos decks
do meta, e diz qual é melhor com intervalo de 95%:

```bash
curl -sS https://gumgumfight.app/api/cards -o cartas.json            # as cartas, uma vez (não precisa do banco)
npm run bot:regua -w @gumgum/server -- --a minha-versao.json --b team --cards cartas.json
```

- **Versão**: um nível (`easy`, `normal`, `hard`, `team`), como o servidor o joga, ou um json. O json diz só o que
  muda: `{ "level": "team", "name": "exposto-800", "weights": { "exposed": 800 }, "planner": { "beamWidth": 12 } }`.
  Campos: `level`, `name`, `profile` (o perfil do deck; ligado no `team`), `handGuess` (o deck provável do oponente),
  `maxSims`, `weights` (por cima dos pesos padrão; os do perfil entram por cima), `planner` (`beamWidth`, `maxDepth`,
  `maxChoices`), `lookahead` (a busca de dois turnos do D19: `{ "lines": 6, "worlds": 6 }`, precisa do `handGuess`)
  e `salt`.
- **Quarteto**: quatro partidas com a mesma semente e os mesmos dois decks nos mesmos lugares (o mesmo
  embaralhamento nas quatro). A e B trocam de lugar, e cada lugar começa uma vez. O confronto dos decks, a compra e
  a vantagem de quem começa se cancelam; sobra a diferença entre as versões. Cada rodada passa por todos os pares de
  decks.
- **Resultado**: a fração dos pontos de A (vitória 1, partida sem fim meia), com intervalo de 95% calculado sobre os
  quartetos. O veredito é `A é melhor`, `B é melhor`, `nenhuma é 5 pontos melhor` ou `inconclusivo`.
- **Parada antecipada**: um teste sequencial ("empata" contra "ganha 55%", 5% de erro para cada lado) olha a série a
  cada quarteto, a partir do 30º, e para quando já decidiu. Sem decisão, a série vai até o teto (`--games`, padrão
  1.500 partidas) e o veredito sai do intervalo. `--ate-o-teto` desliga a parada.
- **Repete em qualquer máquina**: a busca do turno para por um teto de simulações (`maxSims`, padrão 800), não pelo
  relógio, e o desempate aleatório sai da semente. A mesma série dá o mesmo placar com qualquer `--jobs` (um
  processo por núcleo; o padrão são os núcleos menos um). O teto de 800 é onde o relógio de 600 ms do `team` corta a
  busca na máquina em que foi medido: sem corte, metade dos turnos faz até 106 simulações e 90% até 833.
- **Saída**: o placar de cada versão com cada deck, uma linha `FINAL RÉGUA ...` para colar no PR (com a busca de dois
  turnos, ela diz também em quantas decisões a versão trocou a melhor linha do turno por outra), e uma linha em
  [`bot-regua-registro.md`](bot-regua-registro.md) (`--sem-registro` não grava).
- **O ruído da régua**: a mesma versão dos dois lados dá sempre 2 a 2 por quarteto (as partidas se espelham). Para
  ver o ruído de verdade, compare a versão com ela mesma com `"salt": 1` no json: a força é a mesma, as partidas são
  outras, e o resultado tem de ficar em 50% dentro do intervalo.

Os testes de posição continuam valendo como portão: a régua diz se a versão ganha mais; o teste de posição, se ela
não desaprendeu um caso conhecido.

Medições de referência (ST01 x ST02, 100 partidas, assento e quem começa alternados):

| Confronto | Vitórias do primeiro | Antes desta rodada | Tempo por decisão do primeiro (p50 / p95) |
|---|---|---|---|
| hard x easy | 96% | 88% | 0,3 ms / 126 ms |
| normal x easy | 94% | 80% | 1,2 ms / 31 ms |
| hard x normal | 58% | 70% | 0,3 ms / 108 ms |

O `normal` foi quem mais ganhou com os pesos novos (a otimização joga nesse nível); a busca do turno
inteiro ainda dá ao `hard` a vantagem sobre ele, menor que antes. Contra o `hard` anterior, em 10 decks
prontos: **60%** (400 partidas).

O p50 baixo do `hard` vem do plano guardado: a busca roda uma vez por turno e as decisões seguintes
saem do plano enquanto a partida segue o previsto.

### O diagnóstico: onde o bot perdeu uma partida contra gente

A régua mede bot contra bot. Para ver o que falta contra gente, o diagnóstico refaz partidas reais contra o Bot do
Time e olha cada turno dele ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 5.1):

```bash
# Na mesa contra o bot, "⤓ Baixar replay" no fim de cada partida; os arquivos numa pasta, por exemplo replays/.
# Da raiz do repositório; o cartas.json é o mesmo da régua (os caminhos valem a partir de onde o comando roda).
npm run bot:diagnose -w @gumgum/server -- --cards cartas.json --out diagnostico-bot.md replays/
```

- **Linhas**: em cada turno do bot, as melhores linhas da busca do turno do `team` de hoje (`--linhas`, padrão 4) e
  a que ele jogou. Linhas com as mesmas jogadas viram uma só.
- **Lentes**, uma coluna cada: a nota da **busca**; a avaliação no **fim do turno**; os **dois turnos** do D19 (a
  média em `--mundos` mundos sorteados do deck provável do Líder do oponente, com o bot heurístico dos dois lados);
  o **oráculo** (o turno seguinte do oponente com as cartas reais dele, jogado pelo bot `normal` dos dois lados; só
  o diagnóstico sabe as cartas, o bot nunca espia); e a **vitória**, a chance do bot em `--simulacoes` partidas (padrão
  8) jogadas até o fim a partir da linha, com as cartas reais na ordem real, pelo bot `--nivel` (padrão `normal`).
- **Veredito do turno**: se a linha que mais ganha passa a jogada feita por `--folga` pontos (padrão 35), a lente que já
  a preferia diz o que faltou: a busca de hoje (`versao`), só os dois turnos (`olhar`: faltou olhar à frente), só o
  oráculo (`mao`: faltou saber a mão) ou nenhuma (`avaliacao`: a avaliação da posição, ou um plano mais longo).
- **O ruído**: com 8 partidas por linha, a chance de uma linha pode errar uns 35 pontos para cada lado. Um turno
  decisivo é um lugar para olhar a partida; o que conta é o veredito que se repete em várias partidas.
- **O lado do bot** é o jogador chamado "Bot" (o nome da mesa local), senão o lado 1; `--bot-seat` muda. O perfil e
  o deck provável saem de `data/decks/meta` pelo Líder; um Líder fora do meta usa a lista real como deck provável, e
  o relatório avisa.
- **Custo**: de 5 a 12 minutos por partida de 15 turnos num núcleo (medido com os padrões); as partidas rodam em paralelo
  (`--jobs`). `--nivel hard` deixa as partidas simuladas umas 5 vezes mais lentas.

**O modo de defesa** (`--defesa`, D20): em vez das linhas do turno, cada pergunta ao bot no turno do oponente
(Counter, bloqueio, habilidade de campo como a do Newgate) com o que ele fez na partida e o que o Bot do Time de hoje
faria na mesma posição. A partida segue o que aconteceu, então cada posição é a real. O resumo conta os ataques ao
Líder com Vida em que a mão segurava e quantos o bot segurou, e as habilidades de campo aceitas; o relatório lista
as decisões que mudaram. Leva menos de um minuto para as 10 partidas de `data/replays-gente/`, e é o primeiro filtro
de uma mudança na defesa, antes da régua:

```bash
npm run bot:diagnose -w @gumgum/server -- --defesa --cards cartas.json --out defesa-bot.md data/replays-gente/2026-12-22-op18-luffy-x-op17-xebec
```
