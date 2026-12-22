# Plano: Bot do Time em nível competitivo

> Status: proposto em 11/12/2026. Itens do [roadmap](roadmap.md): D17 (régua) e D18 (placar contra o Time) feitos em
> 14/12/2026; D19 (busca de dois turnos) medido em 17/12/2026 e **não adotado** (seção 5.1). Em 22/12/2026, as partidas
> do dono do projeto contra o bot (seção 5.2) abriram a fase 2b (seção 5a, cards D20 a D23), que vem antes das fases 3
> e 4.
> Continua o [`plano-bot-time.md`](plano-bot-time.md) e o [`bot-tempo.md`](bot-tempo.md); não substitui nenhum dos dois.

## 1. O problema

O Bot do Time joga melhor que o `hard`, mas não ganha de jogadores (premissa do dono do projeto; não há medida
disso hoje, e a primeira entrega do plano é ter essa medida). Os guias e os perfis melhoraram o que o bot **sabe** de
cada deck. O que falta não é mais conhecimento por deck, são dois limites da arquitetura:

1. **O bot só enxerga o próprio turno.** O planejador (`packages/engine/src/bot/planner.ts`) faz busca em feixe até o
   fim do turno e avalia a posição ali. O que o oponente faz depois não é simulado. Quase tudo o que está parado no
   D10 é desse tipo: guardar Counter para o turno seguinte, bater em Personagem ou na Vida conforme o confronto, não
   baixar o Xebec de 10 quando isso habilita o Newgate de 10 do Law, a ordem dos ataques por causa de Trigger. O
   perfil não tem campo para isso, e um termo novo na avaliação para cada caso não escala.
2. **A régua não distingue uma versão boa de uma ruim.** Desde a rodada 3, toda mudança saiu "dentro do ruído"
   ([`bot-tempo.md`](bot-tempo.md), seções 9 e 13). A rotina mede perfis em séries de 80 partidas, que só enxergam
   diferenças de ±11 pontos (intervalo de 95%). Uma melhoria real de 5 pontos passa despercebida, e uma piora de 5
   pontos também. Sem régua, nenhuma abordagem (busca, pesos, IA) consegue ser dirigida.

O que **não** é problema, conferido em 11/12/2026:

- **Cobertura de cartas**: nas 12 listas de `data/decks/meta`, nenhuma carta tem efeito parcial ou manual
  (`automationStatus` sobre as cartas de `GET /api/cards`).
- **Custo do auto-jogo**: Law x Xebec no nível Time, a 100 ms por decisão, levou cerca de 13 s por partida num núcleo
  (contêiner da sessão na nuvem). Uma série de 1.500 partidas são cerca de 5,4 horas-núcleo.
- **Mais busca dentro do turno**: feixe 16 em vez de 6 e relógio maior já foram medidos e não ajudam
  ([`bot-tempo.md`](bot-tempo.md), seção 9).

## 2. Decisões

| Decisão | Escolha | Por quê |
|---|---|---|
| IA (LLM) decidindo jogadas na partida | **Não.** | O custo no modelo mais barato seria baixo, mas a latência, o erro em conta de ataque e de Counter e a falta de repetição continuam (seção 7). Sem repetição não há régua. |
| Onde ganhar força | **Busca que simula a resposta do oponente**, depois pesos aprendidos. | É o limite 1. Roda em CPU, sem custo por partida. |
| Bot do Time público | **Não vai ser público** (dono do projeto, 11/12/2026). | O relógio pode subir para 2 a 3 s por turno sem pensar em fila pública. A busca nova e os pesos aprendidos ficam só no nível `team`. |
| Onde roda a simulação | **Na máquina do dono do projeto** (seção 8). | A regra dele: sessão noturna só se custar até 5% do uso semanal. No ritmo de desenvolvimento das fases 1 e 2, passa disso. |
| Regras "se X faça Y" | **Continuam fora.** | Vale o que o `plano-bot-time.md` decidiu: valores e busca, não regras por deck. |
| Informação escondida | **O bot continua sem espiar.** | Regra 3 do roadmap. A mão do oponente é sorteada do deck provável (`handguess.ts`), nunca lida. A informação completa dos replays serve para análise fora da partida (seção 6). |

## 3. O desenho

```
replays de gente ──┐
                   ├──▶ posições ──▶ PROFESSOR ──▶ rótulos ──▶ ajuste dos pesos (por deck)
auto-jogo do meta ─┘    (busca lenta de dois turnos,                │
                         mãos sorteadas, fora da partida)           ▼
                                             RÉGUA: 1.500 partidas pareadas + testes de posição
                                                                    │ passou
                                                                    ▼
                                             PR com a linha da medição (o merge é do dono do projeto)
                                                                    │
                                             PLACAR contra o Time: a medida que importa no fim
```

| Fase | Entrega | Card | Como se sabe que funcionou |
|---|---|---|---|
| 1 | **Régua**: medição pareada que enxerga 5 pontos, e o **placar** do bot contra o Time | D17, D18 | Duas versões iguais dão 50% ±2,5; uma versão sabidamente pior é reprovada; o placar mostra a linha de base |
| 2 | **Busca de dois turnos** (protótipo e decisão) | D19 | Vence o Time atual na régua, sem quebrar teste de posição |
| 2b | **Entender o confronto**: a mecânica dos dois decks lida das cartas, o relógio de 3 a 4 turnos e o plano de jogo escolhido a cada turno, com o plano por confronto vindo dos guias (seção 5a) | D20 a D23 | Cada passo vence o Time atual na régua e muda as decisões das posições de gente; no fim, uma nova série de partidas do dono do projeto |
| 3 | **Professor e aluno**: a busca lenta rotula posições e os pesos são ajustados para concordar com ela | a criar | Concordância sobe em posições reservadas e a régua confirma |
| 4 | **Avaliação aprendida** (rede pequena sobre os termos do `evaluateTerms`) | a criar | Só se a fase 3 estagnar |

## 4. Fase 1: a régua e o placar

### 4.1 Régua (D17)

Um comando no servidor, na linha do `meta:bench` que já existe (`apps/server/src/meta/bench.ts`), para comparar
**duas versões do bot** e não só um perfil:

```bash
npm run bot:regua -w @gumgum/server -- --a <versão A> --b <versão B> --cards cartas.json
```

- **Versão** é um json pequeno: nível, pesos por cima dos padrões, perfil ligado ou não, e as opções novas do
  planejador (na fase 2, a busca de dois turnos).
- **Partidas pareadas.** Para cada semente e cada par de decks do meta, quatro partidas: A com o deck X contra B com
  o deck Y, as versões trocadas de deck, e cada uma começando uma vez. O confronto entre os decks e a vantagem de
  quem começa se cancelam dentro do quarteto; o que sobra é a diferença entre as versões.
- **Resultado com intervalo.** Taxa de vitória de A com intervalo de 95% calculado sobre os quartetos, e parada
  antecipada (teste sequencial: 50% contra 55%) quando a diferença já está decidida. O teto padrão é 1.500 partidas
  (±2,5 pontos).
- **Orçamento por número de simulações, não por relógio.** Hoje a busca para por tempo (`timeBudgetMs`), então a mesma
  série dá resultados diferentes em máquinas diferentes e com vários núcleos ocupados. A régua usa um teto de
  simulações por decisão, para a série repetir em qualquer máquina.
- **Vários núcleos.** As partidas são independentes: um processo por núcleo (`--jobs`).
- **Saída.** Uma linha pronta para o PR e uma linha em `docs/bot-regua-registro.md` (data, versões, decks, placar,
  intervalo, veredito), como o registro da rotina do meta.

A régua só entra em uso depois de passar em dois testes dela mesma: A contra A dá 50% dentro do intervalo, e o
`normal` contra o `team` é reprovado.

**Feita em 12/12/2026.** O comando existe (`apps/server/src/bot-regua-cli.ts` e `apps/server/src/regua/`), e o modo
de usar está no [`bot-tempo.md`](bot-tempo.md), em "Como medir". O que ficou diferente do desenho acima, ou mais
preciso:

- **O quarteto prende os decks aos lugares.** O deck X fica no lugar 0 e o Y no lugar 1 nas quatro partidas, com o
  mesmo embaralhamento; A e B é que trocam de lugar, e cada lugar começa uma vez. Assim as quatro partidas têm as
  mesmas cartas na mesma ordem, e não só os mesmos decks.
- **O teto de simulações é da busca do turno** (`maxSims` no planejador, padrão 800 na régua). É a única parte do bot
  que olhava o relógio. Sem corte, metade dos turnos do `team` faz até 106 simulações e 90% até 833; o relógio de
  600 ms cortava 11% dos turnos na máquina da medida, e o teto de 800 corta 10%.
- **A parada antecipada são dois testes de um lado só**, um para cada versão ("empata" contra "ganha 55%", 5% de erro
  de cada lado), olhados a cada quarteto a partir do 30º. Os vereditos: `A é melhor`, `B é melhor`, `nenhuma é 5
  pontos melhor`, e `inconclusivo` quando a série chega ao teto com o empate e os 5 pontos dentro do intervalo.
- **A contra A dá sempre 2 a 2 por quarteto**, porque as partidas se espelham. Isso prova que a régua não puxa para
  um lado, mas não mede o ruído. Para o ruído, a versão ganhou o campo `salt`, que muda só o desempate aleatório: a
  mesma versão com `salt` diferente tem a mesma força e joga partidas diferentes.

Os dois testes da régua, nos 14 decks do meta, semente 100 ([registro](bot-regua-registro.md)):

| Teste | Esperado | Resultado |
|---|---|---|
| `normal` (A) contra `team` (B) | B é melhor | A fez 34,2% dos pontos (26,2% a 42,1%) em 120 partidas: **B é melhor**, pelo teste sequencial, no primeiro quarteto em que ele podia decidir |
| `team` com `salt` 1 (A) contra `team` (B) | 50% dentro do intervalo | A fez 49,7% dos pontos (46,0% a 53,5%) em 380 partidas: **nenhuma é 5 pontos melhor**, pelo teste sequencial |

A mesma série com 1 e com 3 processos (`normal` contra `team`, 3 decks, 16 partidas) deu a mesma linha final.

**O que a régua enxerga.** No teste de ruído, a nota dos quartetos variou com desvio de 0,19 (em partidas
independentes seria 0,25: o pareamento tira um quarto do ruído). Uma série até o teto, sem parada antecipada
(`team` com `salt` 1 contra `team`, semente 200), confirmou: A fez 49,3% dos pontos (47,5% a 51,1%) em 1.500
partidas e 375 quartetos, um intervalo de ±1,8 ponto, melhor que os ±2,5 do desenho. Na prática a série quase nunca
vai ao teto: uma diferença grande (o `normal` contra o `team`) se decide em 120 partidas, e duas versões de mesma
força em cerca de 400.

A tabela por deck que o comando imprime não serve para decidir: cada deck entra em perto de 108 partidas de cada
versão, e nessa série de duas versões de mesma força um deck (op17-xebec) mostrou 66% contra 81%. O veredito é o da
linha final.

**Tempo.** O `team` contra o `team` levou 4,4 s por partida com 4 processos no contêiner da sessão (17 s de um
núcleo por partida, mais que os 13 s medidos na seção 1 com um deck só). Dá perto de 8 minutos para uma diferença
grande e 30 minutos para "nenhuma é 5 pontos melhor"; a série até o teto levou 1h40 (4,0 s por partida). Com 8
processos, cerca da metade.

Os testes de posição (`packages/engine/test/bot-positions.test.ts`) continuam valendo como portão: a régua diz se a
versão ganha mais, o teste de posição diz se ela não desaprendeu um caso conhecido.

### 4.2 Placar contra o Time (D18)

A régua mede bot contra bot. O objetivo é bot contra gente, e isso precisa de número próprio:

- Vitórias e derrotas do Bot do Time contra os membros do Time nos últimos 30 dias, por deck do bot e por Líder do
  jogador, com a nota média dos relatórios. Fica na Oficina, só para o Dev.
- Se a partida de treino não guarda o nível do bot de um jeito consultável (hoje ele está no relatório e na
  marcação, não na tabela `matches`), passa a guardar.
- A meta de cada fase sai daqui. Primeiro a linha de base; a meta em número é do dono do projeto, depois de ver a
  linha de base.

**Feito em 14/12/2026.** O que ficou decidido na construção:

- **O nível fica na partida** (`matches.bot_level`). A sala do servidor grava o dela; o treino do navegador manda o
  nível, e o `team` só vale de quem é do Time; os torneios da Sala do Tempo (simulado e expresso) entram como `team`,
  porque é o único nível que eles usam.
- **As partidas antigas** receberam o nível só onde ele era sabido: as de torneio com bot e as que tinham nota,
  marcação ou relatório com o nível. Um treino antigo sem nenhuma delas fica de fora, porque o mesmo deck do meta
  podia estar no difícil. Por isso a linha de base enche nos 30 dias depois do deploy.
- **Quem conta** é quem é do Time hoje (a marca ou o Dev), não quem era na data da partida.
- **A taxa** é a do bot sobre as partidas com vencedor, com o intervalo de 95% de Wilson; os empates aparecem à
  parte. Abaixo de 20 partidas decididas a linha fica apagada: o intervalo ali passa de ±20 pontos.
- **A nota** de uma partida é a média das notas dadas a ela (1 a 5; a nota enviada com o relatório entra junto), e a
  do placar é a média das partidas com nota.

O auto-jogo tem um ponto cego conhecido: o bot pode ganhar de si mesmo e continuar perdendo para gente por um padrão
que só uma pessoa explora. O placar é o que pega isso.

## 5. Fase 2: busca de dois turnos (D19)

Hoje `planTurn` escolhe a linha de maior avaliação no fim do próprio turno. A mudança:

1. A busca em feixe roda como hoje e entrega as **4 a 6 melhores linhas** diferentes (não só a primeira).
2. Sorteiam-se **4 a 8 mundos**: a mão, o deck e a Vida do oponente saem do deck provável do Líder dele (`handModel`
   em `handguess.ts`, que já desconta o que o bot viu), e o próprio deck sai do `determinize` que já existe. Os
   mesmos mundos valem para todas as linhas.
3. Em cada mundo, depois de cada linha, **simula-se o turno do oponente** com o bot rápido (`normal`, com o perfil do
   Líder dele se houver), incluindo as defesas do bot nos ataques dele.
4. A posição é avaliada no começo do turno seguinte do bot. O valor da linha é a média dos mundos, e vence a maior.

O que isso dá sem regra nova: a linha que deixa o Líder exposto perde valor porque o oponente simulado ataca; a que
guarda Counter ganha porque a defesa simulada o usa; a que baixa a carta que habilita a resposta do oponente perde
porque a resposta acontece na simulação.

**Custo.** De 16 a 48 turnos do oponente simulados por turno do bot, uma vez por turno (o plano fica guardado, como
hoje). Estimativa: 1 a 2,5 s por turno. Cabe, porque o bot não vai ser público.

**Riscos, em ordem:**

- **Oponente simulado fraco demais** deixa o bot otimista. Mitigação: a defesa do oponente simulado usa as tabelas
  calibradas com os replays de gente (seção 3 do `bot-tempo.md`), e a medida contra o "humano fraco cuidadoso" entra
  junto da régua.
- **É uma hipótese.** Em outros jogos de cartas com informação escondida é o que mais rende; aqui a tentativa
  anterior de pôr a ameaça do oponente no planejamento deixou o bot passivo, mas era um termo estático, não uma
  simulação. Por isso a fase 2 é um protótipo com decisão no fim: adota-se se vencer o Time atual na régua com o
  limite de baixo do intervalo acima de 50%; senão, vai para a tabela "o que foi medido e não melhorou" do
  `bot-tempo.md`, com o que se aprendeu.
- **Mundos sorteados não são o mundo real**: a média de decisões boas em cada mundo pode não ser a melhor decisão
  sem saber em qual mundo se está. É limitação conhecida da técnica; fica registrada e medida, não resolvida.

Os conceitos do D10 que dependem do turno do oponente viram **testes de posição** desta fase (por exemplo, o Xebec
de 10 contra o Law), em vez de termos novos na avaliação.

### 5.1 O protótipo e a medida (17/12/2026)

**Como ficou** (`packages/engine/src/bot/lookahead.ts`, ligado pela opção `lookahead` do planejador):

- As 6 melhores linhas diferentes da busca do turno que terminam na vez do oponente (ou com a partida decidida).
- 6 mundos, os mesmos para todas as linhas: a mão, a Vida e o deck escondidos do oponente saem do deck provável do
  Líder dele, menos as cópias que o bot já viu, com os Counters pesando mais na mão (`guessHold`). O deck provável
  passou a levar as definições das cartas (`DeckGuess.defs`), montadas só no servidor e na régua.
- O turno do oponente é jogado pelo bot heurístico (`simple.ts`) dos dois lados, até o começo do turno seguinte do
  bot. **Diferença do desenho:** o plano pedia o `normal`; com ele, as 36 simulações por turno custariam segundos a
  mais, e o heurístico já usa as tabelas de defesa calibradas com os replays.
- A posição é avaliada sem os termos de ameaça (`threat`, `threatHit`, `lethal`): no começo do turno do bot, a ameaça
  do próximo ataque do oponente ainda não conta, porque o bot joga antes. Com eles, um mundo em que o oponente
  montava um ataque fatal tirava dezenas de milhares de pontos de uma linha e decidia sozinho a escolha.
- **A troca exige folga.** Na primeira versão, a linha de maior média vencia; ela desfazia 3 testes de posição
  (guardar DON!! para o Evento [Counter], guardar a Buckin como combustível do Xebec, segurar o Decken sem alvo) por
  diferenças menores que o ruído dos 6 mundos. A versão medida só troca a melhor linha do turno por outra quando a
  diferença mundo a mundo passa de 2 erros-padrão (`pickLine`), e os 14 testes de posição da fase principal passam
  nos dois modos (difícil, e Time com dois turnos).
- Custo: na régua, a partida com um lado em dois turnos levou 5,0 s contra 4,0 s de Time contra Time (4 processos):
  o lado com dois turnos gasta cerca de 1,5 vez a CPU do Time.

**A medida** ([registro](bot-regua-registro.md)), nos 14 decks do meta, semente 100:

| Teste | Esperado | Resultado |
|---|---|---|
| `team` com dois turnos, 6 linhas e 6 mundos (A) contra `team` (B) | A é melhor, com o limite de baixo acima de 50% | A fez 51,3% dos pontos (48,6% a 53,9%) em 788 partidas: **nenhuma é 5 pontos melhor**, pelo teste sequencial. A trocou a linha do turno em 22% de 13.737 decisões |

**Decisão: não adotada.** O limite de baixo ficou abaixo de 50%, e o ganho, se existe, é menor que os 5 pontos que
pagariam o tempo a mais por turno. Vai para a tabela "o que foi medido e não melhorou" do
[`bot-tempo.md`](bot-tempo.md). O código fica: a opção é desligada por padrão e nenhum nível a liga, a régua a mede
com `"lookahead": { "lines": 6, "worlds": 6 }` no json da versão, e o professor da fase 3 parte dela.

**O que se aprendeu:**

- A busca troca a linha em 1 de cada 5 turnos e o resultado quase não muda: o turno simulado do oponente, jogado pelo
  heurístico, discorda da avaliação do fim do turno com frequência, mas não melhor que ela. O risco "oponente simulado
  fraco demais" da lista acima é a leitura mais provável: um oponente que ataca Personagens fracos, por exemplo, faz
  a linha que baixa um corpo de 2000 parecer boa.
- Sem a folga, a escolha virava sorteio: com 6 mundos, a diferença entre duas linhas parecidas é quase só ruído.
- Os próximos passos possíveis, cada um uma nova série na régua: o oponente simulado com o `normal` e o perfil do
  Líder dele (mais caro); mais mundos só nas decisões em que as linhas ficam perto; ou usar a busca só como professor
  (fase 3), fora da partida, onde o custo não pesa.

**O passo seguinte: partidas de gente.** A régua é bot contra bot, e os dois lados erram do mesmo jeito; o que falta
contra gente pode ser outra coisa. O diagnóstico (`npm run bot:diagnose`, em `apps/server/src/diagnose/`; como usar no
[`bot-tempo.md`](bot-tempo.md)) refaz replays de partidas contra o Bot do Time e, em cada turno dele, compara a jogada
feita com as melhores linhas da busca por quatro lentes: o fim do turno, os dois turnos do D19, um oráculo que vê as
cartas reais do oponente e partidas simuladas até o fim. A linha que mais ganha nas partidas simuladas diz se o turno
foi decisivo, e a lente que já a preferia diz o que faltou: olhar à frente, saber a mão ou avaliar a posição. Com uma
série de partidas do mesmo confronto, o veredito que se repete diz qual caminho vale uma série na régua.

Um sinal já apareceu ao montar a ferramenta: numa partida de teste entre bots (Luffy OP16 contra o Law OP14 do bot),
no fim de dois turnos do bot, o turno seguinte do oponente foi simulado com cada combinação de bots. Com a defesa do
bot feita pelo heurístico, o bot perdeu nesse turno nas 4 simulações; com a defesa do `normal` ou do `hard`, sobreviveu
nas 6, qualquer que fosse o atacante. A lente de dois turnos do D19 defende com o heurístico, então pode estar
condenando linhas que se defendem bem. É uma posição só; se o padrão se repetir nas partidas de gente, a defesa
simulada é o primeiro ajuste do D19 a medir.

### 5.2 As partidas de gente (22/12/2026)

O dono do projeto jogou 10 partidas no mesmo confronto, o Luffy Verde (OP18-022) dele contra o Xebec Azul (OP17-039)
do Bot do Time, e ganhou 9. O diagnóstico e os replays mostraram:

- **A jogada do bot no próprio turno quase nunca é o problema.** Em 47 dos 57 turnos dele, nenhuma lente achou linha
  melhor. As partidas simuladas davam ao bot de 88% a 100% de chance no fim do turno 8, e a partida virou no turno 9
  do jogador em 7 das 9 derrotas. O oponente simulado (o `normal`) é fraco demais para ver o que o jogador faz.
- **O bot não defende enquanto tem Vida.** Com 1 de Vida ou mais, deixou passar 46 de 63 ataques ao Líder; em 44
  deles tinha Counter suficiente na mão (9,6 cartas em média). Nos turnos 3, 5 e 7 do jogador, defendeu 0 de 24.
  Chegou a 0 de Vida com 12 a 16 cartas na mão e gastou então cerca de 5.600 de Counter por ataque, sem aguentar.
  O `team` de hoje repete essas decisões nas mesmas posições; sem o perfil do Xebec, muda pouco.
- **O bot não usa a defesa do próprio deck.** O Xebec quase não tem Counter impresso: a defesa vem do Newgate (+3000
  no Líder, descartando 1), da Charlotte Linlin (+1000, descartando 1) e do Shiki (−3000 no atacante). O bot recusou a
  Linlin em 65 das 78 vezes em que ela foi oferecida no turno do jogador. A projeção de defesa (`incomingHits` em
  `evaluate.ts`) conta só os Blockers e o Counter da mão; nenhuma dessas habilidades entra.
- **O bot não sabe como o deck do oponente ataca.** Do deck do oponente, ele usa só a mão provável, para estimar o
  Counter escondido e o [Rush] (`handguess.ts`). Não sabe que o Líder do Luffy OP18 ataca duas vezes com 3 DON!!, que o
  Franky baixa um Chapéu de Palha da mão, nem quantos ataques esse deck monta em cada turno. Por isso trata a Vida como
  barata até o turno em que perde.

A leitura do dono do projeto, que vira a fase 2b: o Xebec é só o exemplo em que o defeito apareceu, e a correção
precisa valer para qualquer deck. Um jogador profissional entende a mecânica do próprio deck, sabe como cada deck do
meta joga e qual o melhor plano contra ele, e pensa em tempo e vantagem de cartas. O bot precisa das três coisas.

## 5a. Fase 2b: entender o confronto

O bot já tem os conceitos gerais como **pesos fixos**: DON!! bem usado, vantagem de cartas, a Vida como recurso que
vira carta ([`bot-tempo.md`](bot-tempo.md), seções 1, 2, 3, 6 e 7). Cada deck tem um arquétipo fixo (aggro, midrange,
controle, combo; `ARCHETYPE_WEIGHTS` em `profile.ts`) que vale para a partida inteira, seja qual for o oponente. O que
falta são três ligações:

| O que o profissional sabe | O que o bot tem | O que falta | Card |
|---|---|---|---|
| A mecânica do próprio deck e do deck do oponente, e como uma carta variante muda a dinâmica | O papel de cada carta, escrito à mão no perfil | Ler das cartas, para os dois decks, de onde vem a defesa, quantos ataques cabem num turno e de onde vem a compra | D20 |
| Tempo e vantagem de cartas pesam diferente conforme quem ganha a corrida | Pesos fixos | O **relógio**: quantos turnos o bot aguenta contra quantos ele leva para fechar, projetado 3 a 4 turnos à frente | D21 |
| O plano contra cada deck (agressivo na Vida, controle de campo, starve, stall, levar para o fim, fechar rápido, midrange) | O arquétipo fixo do deck | O **plano do confronto** no guia e no perfil, revisado pelo Time | D23 |
| Trocar de plano durante a partida | Nada: o arquétipo vale a partida inteira | O plano de jogo **escolhido a cada turno**, a partir do plano do confronto e do relógio | D22 |

**D20. A mecânica dos dois decks, lida das cartas.** O motor já entende o texto das cartas (`abilities` nas
definições). Uma função lê, para um deck e uma posição, os recursos que o texto dá, sem nome de carta no código:

- **Defesa além do Counter impresso:** poder a mais no Líder ou num Personagem quando atacado (o Newgate), poder a
  mais pago com descarte (a Linlin), poder a menos no atacante (o Shiki), Counter condicional na mão (o Xebec de 10),
  Blockers, e quanto cada um custa (a carta descartada, a vez por turno).
- **Ataque:** quantos ataques cabem num turno com o DON!! dele (o Líder que volta a ficar em pé, como o do Luffy
  OP18; [Rush]; o Personagem que baixa outro da mão, como o Franky) e o poder de cada um.
- **Combustível:** de onde vem a compra e o que ela custa.

Os dois lados usam a mesma conta: o do bot com as cartas que ele vê, e o do oponente com a mão provável do deck dele
(`handguess.ts`), sem espiar. A projeção de defesa (`incomingHits`) passa a contar esses recursos. Uma carta variante
na lista muda a conta sozinha, porque a conta vem das cartas.

**D21. O relógio.** Com os recursos do D20, uma conta (não uma busca, que não cabe no tempo de uma jogada) projeta 3
a 4 turnos dos dois lados: quanto dano cada um consegue causar e quanto o outro consegue segurar em cada turno, com a
curva de DON!! e a mão provável. Daí saem dois números: em quantos turnos o bot fecha a partida e em quantos ele
morre. É o conceito de **tempo** dos jogadores: quem tem o relógio mais curto é o agressor, e para ele um turno vale
mais que uma carta; quem tem o relógio mais longo segura, e para ele uma carta vale mais que um turno. O valor da
Vida e o da carta na mão (tabelas `life` e `lifeOpp`, `handCard`) passam a depender da diferença entre os dois
relógios, no lugar de valerem o mesmo em qualquer confronto. No caso dos replays: com o Luffy OP18 do outro lado, a
Vida do bot vale mais cedo, porque o relógio do oponente encurta a cada Vida perdida.

**D22. O plano de jogo escolhido a cada turno.** Cada plano vira um conjunto de pesos, como os arquétipos de hoje:

| Plano | O que vale mais |
|---|---|
| Fechar rápido (corrida) | As últimas Vidas do oponente, os ataques extras, o DON!! no ataque ao Líder |
| Controle de campo | Tirar Personagens do oponente, o próprio campo, os Blockers |
| Starve | Fazer o oponente gastar a mão: ataques que forçam Counter, a mão dele pequena |
| Stall / levar para o fim | A própria mão e a própria Vida, a carta guardada para o fim de jogo |
| Midrange | O equilíbrio de hoje |

No começo de cada turno, o bot escolhe o plano pelo plano do confronto (D23) e pelo relógio (D21): o confronto diz o
ponto de partida, e o relógio diz quando trocar (o controle que ficou com o relógio mais curto passa a fechar; o
agressor que perdeu a corrida passa a segurar). Continua sem regra "se X faça Y": o plano muda o que vale mais, e a
busca do turno escolhe as jogadas. O arquétipo do perfil vira o plano de partida quando o confronto não diz nada.

**D23. O plano do confronto nos guias e nos perfis.** A seção "Confrontos" dos guias (`data/decks/meta/<id>.md`) ganha
uma estrutura fixa por Líder adversário: o plano de jogo em cada fase (começo, meio e fim), o que o deck dele quer
fazer e a ameaça principal, o que guardar contra ele, e quando trocar de plano. O conteúdo vem do que a rotina do
meta já junta (textos, vídeos, dados de torneio) e é revisado pelo Time, como os guias de hoje; o perfil ganha o
campo `plan` em `matchups`, que o D22 lê. Parte do D10 cabe aqui (a preferência entre atacar Vida ou Personagem em
cada confronto). Nenhum perfil muda antes da revisão do guia do deck.

**O D23 começado (22/12/2026).** Cada confronto de "Como jogar cada um" ganha linhas fixas: Ele quer, Começo, Meio,
Fim, Atacar, Guardar e Trocar de plano. "Começo", "Meio" e "Fim" abrem com uma de seis palavras (corrida, controle
de campo, secar a mão, segurar, jogo longo, midrange), e "Atacar" com Vida, Personagens ou os dois. É o que a
rotina passa para `matchups.<Líder>.plan` do perfil (`early`, `mid`, `late`, `attack`, `hold`); "Trocar de plano"
fica em texto, na `note`, até o D22 dizer o que precisa ler. O piloto é o rascunho do Xebec, que já esperava a
revisão; os outros guias entram pela rotina do meta, a cada rascunho novo.

**O D20 medido (22/12/2026).** A conta (`packages/engine/src/bot/mechanics.ts`, peso `fieldMechanics`) lê a defesa do
campo e o ataque duplo, com testes no Xebec e no Luffy OP18. Sozinha, não mudou nada: 50,0% (47,7% a 52,3%) na régua
em 120 partidas, e, nas 548 decisões de defesa das partidas de gente, os mesmos 7 de 51 ataques segurados com Counter,
com menos habilidades de campo aceitas (46 contra 51 de 152). Ficou desligada, como base do D21: com mais defesa na
conta, o bot se acha mais seguro e guarda as cartas, porque a avaliação ainda põe a carta na mão acima da Vida. O
erro dos replays está no valor, não na conta, e o relógio é o que muda o valor. As posições de gente viraram um
modo do diagnóstico (`npm run bot:diagnose -- --defesa`, em menos de um minuto), e as partidas ficam em
`data/replays-gente/`, sem o nome de quem jogou.

**O D21 medido (22/12/2026).** O relógio (`packages/engine/src/bot/clock.ts`) conta, 4 turnos à frente, em quantos
turnos cada lado fecha a partida. Como termo da avaliação (pesos `clockKill` e `clockDie`), não foi adotado:

- **A primeira versão** fez 56,7% (51,5% a 61,9%, 240 partidas). Reconferida com outra semente e sem parada
  antecipada, fez 52,1% (49,1% a 55,1%, 800 partidas). E quebrava 9 testes de posição: as personalidades, o bloqueio
  com 1 de Vida e o descarte do Newgate com a Buckin na mão.
- **A lição da régua:** uma série que para cedo exagera a vantagem de quem parou na frente. Para adotar, uma
  vantagem de parada antecipada passa a ser reconferida com outra semente, até o teto.
- **A versão que passa neles** fez 50,0% (46,2% a 53,8%, 320 partidas).

Nas partidas de gente, o relógio confirmou o que os replays sugeriam. O Xebec do bot tinha pouco Counter na mão
(6000 em 12 cartas no turno 8 da partida 1) e estava perdendo a corrida com ou sem Counter. A defesa dele era o
campo, e a mão, combustível. O relógio fica como medida, para o D22 escolher o plano de jogo pela corrida, em vez
de mexer no valor de cada carta.

**A ordem:** D20, depois D21 (que usa o D20) e, em paralelo, D23 (que é escrita e revisão); por último o D22, que
precisa dos dois. Cada passo é medido em três lugares:

1. **As posições de gente:** as posições dos replays do dono do projeto (seção 5.2) viram testes, sem o nome de quem
   jogou; o relatório diz quantas decisões mudaram e em que direção.
2. **A régua**, com os dois lados no nível `team` e os perfis do meta: adotado se vence o Time atual com o limite de
   baixo do intervalo acima de 50% e sem quebrar teste de posição.
3. **Uma nova série de partidas do dono do projeto** contra a versão nova, no fim do D22: a medida que importa.

**Riscos:**

- **A régua continua sendo bot contra bot.** Uma melhoria contra gente pode não aparecer na régua, como a defesa dos
  replays não apareceu. Por isso as posições de gente são o primeiro filtro, e a série de partidas do dono do projeto,
  o último.
- **O relógio é uma conta aproximada.** Efeitos que mudam o turno (remoção em massa, Trigger) ficam de fora no começo;
  o diagnóstico mostra onde ele erra.
- **O plano do confronto depende dos guias.** Um confronto sem guia revisado joga pelo arquétipo, como hoje.

## 6. Fase 3: professor e aluno, e os replays com todas as cartas

**Professor.** A busca da fase 2 com muito mais orçamento (mais linhas, mais mundos, 30 s por decisão), rodando fora
da partida. Ela rotula milhares de posições tiradas do auto-jogo entre os decks do meta e dos replays de gente.

**Aluno.** O bot que joga de verdade. Os pesos da avaliação (os gerais e os `weights` de cada perfil) são ajustados
para ele escolher o que o professor escolheu, com o SPSA de imitação que já existe (`decisions/tune.ts`). A
diferença para as rodadas anteriores é o volume: o ajuste por imitação dos 4 primeiros dos torneios tinha 578
posições; o professor gera quantas a máquina aguentar.

**Guias por confronto a partir dos replays.** Dá para fazer: o replay guarda semente, decks e ações, e o motor refaz
a partida inteira, com a mão, a Vida e o deck dos dois lados. O extrator ainda não emite as cartas da mão, o efeito
que abriu cada pergunta e a carta que saiu da Vida; isso já está pedido no D6 e não vira card novo. O limite é o
volume: um torneio semanal tem cerca de 20 partidas, e com 12 Líderes há 78 confrontos, então cada confronto recebe
menos de uma partida por semana. Por isso:

- o **volume** vem do auto-jogo do professor (a matriz inteira dos decks do meta);
- os **replays de gente** servem para validar (a concordância com o top 8, por Líder, em posições reservadas) e para
  calibrar como pessoas defendem;
- a análise de uma partida com todas as cartas à vista serve à sessão da noite para escrever o guia, com a amostra
  dita pequena quando for pequena. Ela não vira regra do bot: a melhor jogada sabendo tudo não é a melhor jogada sem
  saber.

**O papel do agente.** Nenhum agente precisa coletar dados durante as partidas: o replay já é o registro completo.
O agente continua onde está, na rotina da noite: lê onde o aluno discorda do professor, agrupa os erros em conceitos,
escreve o que muda no guia e abre o PR com a linha da régua.

**Fase 4**, só se a fase 3 estagnar: trocar a soma de termos com pesos por uma rede pequena sobre os mesmos termos,
treinada em rodadas de auto-jogo. A regressão sobre posições que já foi tentada jogou pior (seção 9 do
`bot-tempo.md`) porque aprendia correlação de partidas jogadas por outra versão; o treino em rodadas, com o
professor como alvo, é o que corrige isso. É a parte mais incerta do plano e fica sem data.

## 7. Por que não IA na partida

Estimativa a preço de tabela (11/12/2026), com 150 decisões por partida e cerca de 4 mil tokens de entrada e 700 de
saída por chamada:

| Uso | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 |
|---|---|---|---|
| Uma chamada por decisão | US$ 0,11 | US$ 2,25 | US$ 4,50 |
| Uma chamada por turno, escolhendo entre linhas que a busca já validou | US$ 0,01 | US$ 0,20 | US$ 0,41 |

No modelo mais barato o custo por partida não é o bloqueio. Os bloqueios são outros: de 1 a vários segundos por
chamada, contra 150 decisões por partida; erro em conta exata de ataque fatal e de Counter, que a busca acerta; e a
mesma posição dando respostas diferentes, o que quebra os testes de posição e a régua (uma série de 1.500 partidas
custaria de US$ 15, no Haiku com uma chamada por turno, a milhares de dólares, no Opus com uma por decisão, e
muitas horas).

O único uso em partida que vale um experimento, **depois** da fase 2 e medido pela régua: o modelo escolhe, uma vez
por turno, entre as linhas que a busca já validou, lendo o guia do confronto. Fica anotado aqui, sem card.

## 8. Onde roda a simulação

A regra do dono do projeto: sessão noturna só se custar até 5% do uso semanal; acima disso, a máquina dele.

**O que foi medido** (sessões na nuvem de 05 a 11/12/2026, a preço de tabela, pelo `usage.cost_usd` de cada sessão):

| O quê | Custo |
|---|---|
| Noite de publicação da rotina (Opus 5.5, já roda auto-jogo de 80 partidas por série) | US$ 4,56 a 6,77 (média 5,60, 4 noites) |
| Noite de rascunhos da rotina (Opus 5.5) | US$ 3,24 e 3,73 |
| Despachante (Sonnet 5.5) | cerca de US$ 1,10 por dia |
| Todas as sessões na nuvem da semana | cerca de US$ 187 (rotina 37, sessões abertas à mão 150) |

A simulação em si não gasta tokens: é CPU do contêiner. O que gasta é a sessão existir, com o contexto relido a
cada passo. Uma sessão só para rodar a régua e escrever o resultado deve custar de US$ 4 a 6 no Opus 5.5 e a metade
no Sonnet 5.5.

| Frequência da régua em sessão noturna | Opus 5.5 | Sonnet 5.5 |
|---|---|---|
| 1 medição por semana | 2 a 3% | 1 a 2% |
| 2 medições por semana | 4 a 6% | 2 a 3% |
| Toda noite | 15 a 22% | 7 a 11% |

A porcentagem é sobre o que as sessões na nuvem consumiram na semana, não sobre o limite do plano, que não dá para
ler de uma sessão. Uso fora das sessões na nuvem não entra na conta.

**Conclusão.** No desenvolvimento das fases 1 e 2 cada ideia testada é uma medição, de 5 a 10 por semana: passa
dos 5% com folga. E a fase 3 (o professor rotulando posições) são dezenas de horas-núcleo, o que não cabe numa
sessão. Então:

- **A simulação roda na máquina do dono do projeto**, com `npm run bot:regua`. Precisa de Node 22.13 ou mais novo,
  `npm ci` e as cartas baixadas de `GET /api/cards`; não precisa do banco. Tempo medido com a régua pronta (seção
  4.1): com 4 processos, 8 minutos para uma diferença grande, 30 minutos para duas versões de mesma força e 1h40
  para uma série até o teto de 1.500 partidas; com 8 processos, cerca da metade. A busca de dois turnos deve multiplicar
  isso por até 3.
- **A sessão noturna não roda simulação nova.** A rotina do meta continua como está (as séries de 80 partidas dos
  perfis), e uma medição avulsa em sessão, de vez em quando, cabe nos 5%.
- O resultado entra no repositório pelo registro (`docs/bot-regua-registro.md`), que a sessão seguinte lê.

## 9. Riscos e o que rever depois

- **Ganhar no auto-jogo e não ganhar de gente.** É o risco principal, e o motivo de o placar (D18) vir na fase 1.
- **O bot previsível.** Com sementes e pesos fixos, um jogador aprende o padrão. O desempate aleatório entre linhas
  de valor quase igual já existe (`random`); rever a margem quando o placar tiver volume.
- **Medição presa a uma máquina.** A simulação depende do computador do dono do projeto estar ligado. Se virar
  gargalo, a alternativa a reavaliar é um job agendado fora da assinatura (por exemplo, no CI), com o custo dele.
- **Meta que muda toda semana.** A régua usa os decks de `data/decks/meta` do dia; um resultado antigo não vale para
  uma lista nova. O registro guarda a data e o commit das listas.
- **O que rever quando crescer**: se o Time aumentar e o relógio de 2 a 3 s pesar no servidor, o plano guardado por
  turno e o número de mundos são os dois botões.
