# PAVEL-1: "AI Is About to Break Trading Card Games (Proof?)"

| | |
|---|---|
| Sigla | PAVEL-1 |
| Vídeo | [AI Is About to Break Trading Card Games (Proof?)](https://www.youtube.com/watch?v=ZAnmGz9Rpgc) |
| Canal | Pavel Kolev |
| Publicado | 18/12/2026, 17 min 31 s |
| Lido em | 26/12/2026, pela legenda automática em inglês (a única faixa do vídeo) |
| Jogos de que fala | Cyberpunk TCG, Riftbound, Disney Lorcana, o jogo de Naruto da Bandai (ainda não lançado). O One Piece Card Game aparece numa frase só |
| Credencial | Dita no vídeo: mantém o simulador Pixelborn (`play.pixelborn.app`), de vários jogos, e está há alguns meses construindo os bots e o "coach" de que fala, para uso próprio |
| Peso | Uma fonte, **números próprios sem método nem amostra**. Vale como mapa de ideias de produto e como relato de quem opera um simulador, não como medida |

**O que o vídeo não conta**, e que pesa na leitura: como os bots foram treinados (ele não descreve a técnica), quanto
de computação gastou, contra quantas pessoas e de que nível as taxas de vitória foram medidas, e em quantas
partidas. As telas do "coach" são mostradas como protótipo de uso privado. Nada foi conferido por nós.

A legenda automática erra nomes: "Riffbound"/"Rivbound" é Riftbound, "Workana" é Lorcana. `[nome incerto]` marca o
que não deu para resolver. `[afirmação]` é o que ele diz ter feito ou medido; `[opinião]` é previsão ou gosto;
`[ideia]` é proposta que ele mesmo diz não ter feito.

## 1. Simuladores demais (00:30 a 01:15)

- `[afirmação]` Antes, um jogo novo esperava um desenvolvedor fazer o simulador no tempo livre. Hoje saem dez
  simuladores na hora seguinte ao anúncio.
- `[opinião]` Isso divide a comunidade: no Cyberpunk TCG há três simuladores populares, e a base de jogadores, que
  há dois anos treinava num lugar só, ficou repartida.

## 2. O simulador privado e o "superbot" (01:15 a 06:00)

- `[afirmação]` Subir um motor privado ficou fácil. Com esforço, algum conhecimento e **muita computação**, treina-se
  um bot para jogar contra. "Com recursos suficientes", ele passa de 80% de vitórias contra gente.
- `[afirmação]` Dois caminhos (02:00):
  - **Especialista:** pilota um deck só. Muito mais fácil de treinar.
  - **Generalista:** joga bem qualquer deck. Muito mais difícil; é no que ele trabalha.
- `[opinião]` A dificuldade depende do jogo (02:25). O que pesa: o tamanho do conjunto de cartas e, mais ainda, os
  **pontos de decisão no turno do oponente**.

  | Jogo | O que ele diz |
  |---|---|
  | Magic e Yu-Gi-Oh | "pesadelo": conjunto enorme e décadas de interações |
  | Cyberpunk TCG | o mais fácil: uma coleção, e no turno do oponente só uma reação rápida durante o ataque |
  | Disney Lorcana | um pouco mais difícil: conjunto pequeno, quase nada no turno do oponente além de efeitos disparados |
  | Naruto (Bandai) | bem mais difícil pelas cartas escondidas que se ativam, mas com uma coleção só |
  | One Piece | "provavelmente por ali, junto do Naruto" (04:17). É tudo o que o vídeo diz do jogo |
  | Riftbound | o mais difícil da geração nova: conjunto pequeno, muitos pontos de decisão |

- `[opinião]` A computação é a parte crítica: com muita, dá certo mesmo sem saber o que se está fazendo (04:50).
- `[afirmação]` Os números dele (05:05), **sem amostra**:
  - generalista de Cyberpunk TCG: cerca de 85% de vitórias contra gente;
  - especialista num deck `[nome incerto: "BBG"]`, escolhido por ser difícil de pilotar: 95% contra jogadores
    acima da média;
  - Riftbound: a meta é um generalista perto de 80%; ele acha que hoje não dá para passar disso e que um
    generalista acima de 80% leva cerca de um ano.

## 3. O bot como treinador (06:00 a 10:15)

Para ele, é o assunto principal do vídeo: jogar contra o bot é o uso óbvio, e a virada é o bot virar **coach**.

1. `[afirmação]` **Nota da jogada na hora** (06:35). Logo depois de cada jogada, o coach diz quão boa ela foi e
   mostra as opções melhores que ficaram de fora, ou confirma que era a melhor. Mostra uma tela do protótipo de
   Riftbound.
2. `[afirmação]` **Resumo no fim da partida** (07:35): os momentos importantes, o que dava para fazer melhor em cada
   um, e o reconhecimento quando a jogada foi a melhor.
3. `[afirmação]` **Perfil de habilidade** (08:25): depois de centenas de partidas, uma tabela por área (gestão de
   recursos, vantagem de cartas, mulligan, ordem das jogadas, achar o ataque fatal), com a posição do jogador em
   cada uma ("você está nos 3% melhores em gestão de recursos; precisa treinar achar o ataque fatal").
4. `[ideia]` **Desafios sob medida** (09:02): o coach gera desafios mirando as áreas fracas do perfil. Ele diz que
   ainda não fez.
5. `[afirmação]` **Acabar com o "dei azar"** (09:17): medir, por partida, a qualidade das decisões, a da mão inicial
   e a das compras, para separar o erro da variância.

## 4. Montar deck com o bot (10:15 a 11:30)

- `[opinião]` Dá para jogar o conjunto inteiro de cartas no bot e pedir o melhor deck. Não ganharia torneio: o deck
  que vence quase nunca é o melhor no vácuo, é o melhor **para o meta daquele torneio**.
- `[opinião]` O bot brilha com restrição: dar 3, 5 ou 10 decks ("o meta da loja" ou o que se espera num regional) e
  pedir a lista que ganha deles. Antes disso, é preciso ter o melhor bot possível e saber treiná-lo e mantê-lo.

## 5. Times (11:30 a 12:45)

- `[opinião]` "Os times morreram, viva os times." Quem mais ganha com isso são os times competitivos:
  - o bot só fica afiado com um **ciclo contínuo de retorno dos melhores jogadores**, que acham os casos de borda,
    avaliam linhas e empurram o bot;
  - o time divide o custo da computação, compartilha dados de confronto e mantém o especialista privado.
- `[opinião]` Times que adotarem isso aumentam a distância para o jogador comum.

## 6. O lado ruim: bots nas filas (12:45 a 13:40)

- `[afirmação]` Como dono de simulador: "uma parte enorme" de quem está em qualquer simulador hoje são bots. Ele diz
  não entender por que as pessoas fazem isso.
- `[afirmação]` Manter os bots fora das filas, para gente jogar com gente, é **o maior desafio** dele como criador
  de simulador. Não diz como faz.

## 7. O que as editoras podem fazer (13:40 a 16:40)

- `[ideia]` **Chance de vitória ao vivo** na transmissão, como no pôquer, mudando a cada compra e a cada jogada.
- `[ideia]` **Final interativa:** num turno decisivo aparece um QR code; o espectador escaneia e joga a partida a
  partir daquela mesa. Ele diz que modelos já rastreiam as cartas durante o embaralhamento diante da câmera.
- `[opinião]` Balanceamento: testar coleção com bots é óbvio, mas jogo equilibrado demais fica estéril. O remédio é
  menos combo determinístico, vários caminhos para vencer e efeitos ousados que obriguem a arriscar.

## 8. Fecho (16:40 a 17:31)

- A pergunta que ele deixa ao público: você usaria um coach de IA que aponta os seus erros, ou isso tira a magia?
- `[nome incerto]` Fecha brincando sobre gastar 100 dólares na próxima coleção ou numa assinatura (a legenda diz
  "quote subscription").
