# IA e bots nos TCGs: síntese

O que as fontes dizem sobre bots treinados, "coach" de IA e o efeito disso nos simuladores, e onde cada ponto toca o
GumGum Fight. Até 26/12/2026 há uma fonte só, PAVEL-1 (`notas/pavel-ai-break-tcgs.md`): um dono de simulador
falando de **outros jogos**, com números próprios e sem método. Tudo abaixo é mapa de ideias, não medida.

- **Parte 1:** as ideias do vídeo.
- **Parte 2:** o bot. O caminho dele e o nosso.
- **Parte 3:** o produto. O que o simulador já tem de cada ideia e o que falta.
- **Parte 4:** ideias de conteúdo.

## Parte 1. As ideias

| # | Ideia | Em uma frase | Tipo |
|---|---|---|---|
| A1 | Especialista antes do generalista | Um bot que pilota um deck só é muito mais fácil de fazer forte que um que joga qualquer deck | relato |
| A2 | A computação manda | Com muita computação o bot treinado passa de 80% contra gente; sem ela, não | relato, sem números de custo |
| A3 | A dificuldade está no turno do oponente | Quanto mais decisão o jogo dá a quem defende, mais difícil o bot. O One Piece é posto no grupo difícil | opinião |
| A4 | O teto do generalista | 80% a 85% contra gente é o que ele diz ter ou esperar; 95% só no especialista | relato, sem amostra |
| A5 | Nota da jogada na hora | O bot avalia cada jogada logo depois de feita e mostra a melhor | protótipo dele |
| A6 | Resumo da partida | Os momentos decisivos e o que dava para fazer melhor | protótipo dele |
| A7 | Perfil de habilidade | Depois de muitas partidas, a nota do jogador por área, comparada com os outros | protótipo dele |
| A8 | Desafios sob medida | Desafios gerados para as áreas fracas do jogador | ideia, não feita |
| A9 | Erro ou azar | Separar a qualidade das decisões da qualidade da mão e das compras | protótipo dele |
| A10 | Deck contra um meta dado | Pedir ao bot a lista que ganha de 3 a 10 decks escolhidos, não "o melhor deck" | opinião |
| A11 | O time afia o bot | O bot melhora com o retorno contínuo dos melhores jogadores; time divide custo e guarda o bot privado | opinião |
| A12 | Bots nas filas | Bots de terceiros nas filas são o maior problema de quem mantém simulador | relato |
| A13 | Chance de vitória ao vivo | A porcentagem mudando a cada jogada, na transmissão | ideia |
| A14 | Jogar a partir da mesa | O espectador continua a partida do turno decisivo, por um QR code | ideia |
| A15 | Simuladores demais | Muitos simuladores dividem a comunidade | opinião |

## Parte 2. O bot

O bot dele é **treinado** (aprende jogando, com muita computação). O nosso é **busca com avaliação**: uma busca em
feixe dentro do turno, pesos ajustados à mão e por imitação, e o conhecimento de cada deck num perfil
([`plano-bot-competitivo.md`](../../plano-bot-competitivo.md)). O treino aparece no nosso plano só no fim: a fase 3
(professor e aluno) e a fase 4 (uma rede pequena treinada em rodadas de auto-jogo), que está "sem data" e é
descrita como a parte mais incerta.

| Ideia | Onde estamos | O que o vídeo acrescenta |
|---|---|---|
| A1 Especialista | O perfil por deck já é o nosso "especialista", mas só nos pesos; a busca é a mesma para todos | Um argumento para a fase 3 começar **estreita**: um deck, ou um confronto, antes dos pesos gerais |
| A2 Computação | A simulação roda na máquina do dono do projeto; sessão na nuvem só até 5% do uso semanal (plano, seção 8) | Nada que dê para dimensionar: ele não diz quanto gastou |
| A3 Turno do oponente | É onde o nosso bot erra: nas 10 partidas de gente, deixou passar 46 de 63 ataques ao Líder tendo Counter (plano, seção 5.2) | Confirma que a defesa é a parte difícil do jogo para um bot, não um defeito só nosso |
| A4 O teto | A medida que temos contra gente: 1 vitória em 10, num confronto, contra um jogador (22/12/2026) | Uma referência de onde um bot treinado diz chegar, em jogos mais simples. Não é meta nossa |
| A11 O time afia | É o desenho de hoje: o Bot do Time é privado, os replays do dono do projeto viram posições de teste, e o D16 liga os relatórios do Time ao bot | Confirma o desenho |

**A leitura para o plano.** O vídeo não muda as decisões do plano (seção 2: busca primeiro, pesos aprendidos
depois, sem IA decidindo na partida). O que ele dá é uma ordem para quando a fase 3 chegar:

- **Hipótese E1, especialista de um confronto.** Em vez de ajustar os pesos gerais com o professor, ajustar primeiro
  os pesos de **um** confronto, o das 10 partidas de gente (Luffy OP18-022 contra Xebec OP17-039). É o menor
  problema em que dá para ver se o aprendizado corrige o defeito de valor que os pesos à mão não corrigiram (o D20
  e a versão do D21 que passa nos testes de posição ficaram em 50,0% na régua). *Como medir:* as posições de gente primeiro (`npm run bot:diagnose -- --defesa`),
  a régua depois, e uma série nova do dono do projeto no fim. *Limite:* um especialista de confronto pode decorar o
  oponente simulado; por isso a série contra gente é a medida que vale.
- **O que não dá para tirar do vídeo:** se o treino funciona no One Piece Card Game, quanto custa e que técnica
  usar. Ele não descreve nenhuma das três coisas, e os jogos em que mediu são, pela conta dele mesmo, mais simples.

## Parte 3. O produto

É aqui que o vídeo mais rende: quase tudo o que ele chama de "coach" o simulador já tem começado. Conferido no
código e no roadmap em 26/12/2026.

| Ideia | O que o GumGum Fight já tem | O que falta |
|---|---|---|
| A6 Resumo da partida | **Pronto** (B1, fase 1): "Analisar a partida" no replay, marcadores na linha do tempo, a jogada sugerida e a precisão por jogador ([`plano-analise-partida.md`](../../plano-analise-partida.md)) | O botão direto na tela de fim de partida (B1, fase 3) |
| A5 Nota na hora | Nada, por decisão: a análise só roda em partida terminada | Possibilidade P1 |
| A7 Perfil de habilidade | Os marcadores já têm tipo (`AnalysisTag`: ataque fatal perdido, Counter desperdiçado ou que faltou, bloqueio, alvo do ataque, turno encerrado cedo, [Trigger]). A fase 2 do B1 prevê a precisão média por partida e por Líder | Juntar os tipos ao longo das partidas: possibilidade P2 |
| A8 Desafios sob medida | Desafio do dia com editor, níveis e um analisador que joga todas as linhas (B4, B4.1, B4.2) | Gerar o desafio a partir do erro do próprio jogador: possibilidade P3 |
| A9 Erro ou azar | A precisão das decisões (B1). A mão de teste calcula as chances de uma mão (B2). A análise do mulligan está prevista (B1, fase 3) | A conta das compras e o cartão que junta as três: possibilidade P4 |
| A10 Deck contra um meta | Sugestões de cartas pelas estatísticas (C3). A Sala do Tempo simula um torneio com a distribuição de Líderes de um evento. A régua mede duas versões do bot | Possibilidade P5 |
| A13 Chance de vitória | O diagnóstico do bot calcula a chance por turno com partidas simuladas | Não é confiável hoje (ver P6) |
| A14 Jogar a partir da mesa | O Sandbox já abre **o começo de qualquer turno de um replay**, a partir do arquivo `.json` (`SandboxReplay.tsx`). O trecho do replay em vídeo ou GIF existe (F2) | O link direto para a posição: possibilidade P7 |
| A11 Bot privado do time | O Bot do Time. A versão pública (B3, treino de matchup para todos) está no roadmap, sem data | — |
| A12 Bots nas filas | Não conferi se a fila tem alguma defesa contra contas automatizadas | Pergunta em aberto, abaixo |

### Possibilidades

Nenhuma é card. São o que o vídeo sugere, lido contra o que já existe.

- **P1. Nota na hora, só no treino.** A regra da análise (só partida terminada, só o que o jogador sabia) protege o
  jogo entre pessoas. Contra o bot e no Sandbox não há quem proteger: um "modo treino" poderia mostrar o marcador
  logo depois da jogada. *Custo a medir:* a análise leva até 150 ms por busca; cabe entre jogadas.
- **P2. Perfil de habilidade pelos marcadores.** Contar, por jogador, quantos marcadores de cada tipo aparecem a cada
  100 decisões. As áreas do vídeo têm par nos nossos tipos e nos conceitos de
  [`../fundamentos/sintese.md`](../fundamentos/sintese.md):

  | Área (PAVEL-1) | Marcador nosso | Conceito (fundamentos) |
  |---|---|---|
  | Achar o ataque fatal | `lethal` | F8 |
  | Vantagem de cartas | `wastedCounter`, `missedCounter`, `badBlock`, `missedBlock` | F5, F6 |
  | Alvo do ataque | `attackLeader`, `attackCharacter` | F7, F9 |
  | Gestão de recursos | `endedEarly` | — |
  | Mulligan | não analisado ainda (B1, fase 3) | F4 |
  | Ordem das jogadas | sem marcador | F12 |

  *Depende de:* a análise guardada no servidor (B1, fase 2). A comparação com os outros jogadores ("nos 3%
  melhores") só vale com muitas partidas analisadas.
- **P3. O seu erro vira desafio.** Um marcador `lethal` é uma posição em que havia ataque fatal e o jogador não
  achou: é o formato "ache o letal" dos desafios. A posição sai do replay; o analisador dos desafios confere a
  solução e dá o nível. *Cuidado:* o replay tem as cartas do oponente; o desafio precisa mostrar só o que o desafio
  do dia já mostra.
- **P4. "Erro ou azar?" no resumo.** Três números por partida: a precisão das decisões (existe), a mão inicial
  contra a média das mãos do deck (prevista) e as compras contra o esperado (nova). *Cuidado:* a precisão é a
  opinião do bot, e o bot perde de gente; o cartão precisa dizer isso.
- **P5. A sua lista contra o meta.** Rodar uma lista do jogador contra os decks do meta, com o bot dos dois lados,
  e devolver a taxa por confronto. *Limite sério:* a régua já mostrou que bot contra bot não vê o que gente faz, e
  o bot joga cada deck com o perfil dele, não com a lista nova. Só faz sentido com o bot mais forte e com a amostra
  dita.
- **P6. Chance de vitória.** Não agora. O diagnóstico de 22/12/2026 dava ao bot de 88% a 100% no fim do turno 8 em
  partidas que ele perdeu no turno 9. Uma barra dessas na tela, hoje, estaria errada na frente do jogador.
- **P7. "Jogue a partir daqui."** Um link (ou QR code) que abre o Sandbox, ou uma partida contra o bot, numa posição
  de um replay. É a ideia do vídeo que o simulador está mais perto de entregar, porque o replay já guarda a mesa
  inteira. Serve aos torneios das lojas e ao conteúdo (parte 4). *Cuidado:* as regras de acesso do replay
  (`replayDenied`; em torneio, só depois do fim) valem para o link.

### Pergunta em aberto: bots de terceiros na fila (A12)

O vídeo diz que é o maior problema de quem mantém simulador. Não há sinal disso aqui, e não procurei: é uma pergunta
para o dono do projeto (se já viu contas com cara de automação na fila ou na ranqueada). Vale decidir antes de
precisar, porque a temporada da ranqueada (E3) aumenta o motivo para alguém automatizar uma conta.

## Parte 4. Ideias de conteúdo

Valem as regras do escritório de conteúdo: número só conferido, dado com fonte e período, e conteúdo de terceiros é
pesquisa (a ideia entra com crédito; fala, tela e vídeo deles não são reaproveitados).

| # | Ideia | Formato | O gancho do simulador | O que conferir antes |
|---|---|---|---|---|
| K1 | **"Erro ou azar?"** Você perdeu porque jogou mal ou porque ele comprou a carta? | Reel | "Analisar a partida" já existe: mostrar um replay com os marcadores e a jogada sugerida | Um replay com um erro claro, de alguém que autorizou ou anônimo |
| K2 | **"O simulador te mostra onde você errou"** | Carrossel de recurso | O passo a passo do botão no replay | As telas atuais, nos dois tamanhos |
| K3 | **"Você usaria um treinador de IA?"** | Enquete nos Stories | A resposta da comunidade diz se P1 a P4 interessam | Nada; é pergunta |
| K4 | **"Como o nosso bot pensa"**: ele não vê a sua mão | Carrossel de bastidor | A mão provável: o bot estima o Counter pelo deck do Líder, sem espiar | O texto conferido com `docs/bot-tempo.md`, seção 13 |
| K5 | **"A gente joga contra o bot para ele aprender"** | Reel de bastidor | As 10 partidas do Luffy contra o Xebec e o que elas mostraram | O dono do projeto decide quanto do bastidor do Bot do Time, que é privado, vai a público |
| K6 | **"Jogue a partir daqui"**: o turno decisivo de uma final | Reel com link | Depende de P7. Hoje dá para mostrar o Sandbox abrindo um turno do replay | A partida, a autorização e a mesa conferida |
| K7 | **"Aqui, bot é bot"** | Post de posição | O que o simulador promete sobre bots: quando você joga contra um, você sabe | A resposta da pergunta em aberto (A12) antes de prometer |

**Por onde começar.** K1 e K2 mostram um recurso que já está pronto e que o vídeo trata como novidade a caminho: é
o melhor argumento do simulador neste assunto. K3 custa quase nada e mede o interesse antes de qualquer trabalho de
produto.
