# Pesquisa externa: IA e bots nos TCGs

O que se diz, fora daqui, sobre bots treinados para jogos de cartas, "coach" de IA e o efeito disso nos simuladores.
Não é sobre um deck nem sobre como jogar: é sobre **como se constrói um bot forte e o que se faz com ele**. Serve a
três coisas: o plano do bot ([`plano-bot-competitivo.md`](../../plano-bot-competitivo.md)), as ideias de produto do
simulador e o conteúdo do @gumgumfight. A pasta irmã [`../fundamentos/`](../fundamentos/) guarda os conceitos do
jogo.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | As ideias (parte 1), o que elas dizem ao plano do bot (parte 2), o que o simulador já tem de cada uma e o que falta (parte 3) e as ideias de conteúdo (parte 4) |
| `notas/<fonte>.md` | Uma ficha por fonte: o que ela diz, com o minuto, a credencial de quem fala e o que ela não conta |

## Fontes

| Sigla | Fonte | Data | Jogos | Peso |
|---|---|---|---|---|
| PAVEL-1 | Pavel Kolev, ["AI Is About to Break Trading Card Games (Proof?)"](https://www.youtube.com/watch?v=ZAnmGz9Rpgc) (vídeo, 17 min) | 18/12/2026 | Cyberpunk TCG, Riftbound, Lorcana; uma frase sobre One Piece | Relato de quem mantém um simulador (Pixelborn). Taxas de vitória próprias, sem método, amostra nem custo |

## Como entra uma fonte nova

O método é o de [`../fundamentos/README.md`](../fundamentos/README.md), com um cuidado a mais: **número de bot sem
método não é medida**. Taxa de vitória de fora entra com quem mediu, contra quem, em quantas partidas e em que jogo,
ou com a marca de que a fonte não diz. Separar o que a fonte fez (`[afirmação]`), o que ela acha (`[opinião]`) e o
que ela só propõe (`[ideia]`).

## Limites

- **Uma fonte só, até 26/12/2026, e de outros jogos.** O que vale para o Cyberpunk TCG não vale por si para o One
  Piece Card Game, que o próprio vídeo põe entre os mais difíceis.
- **Nada aqui muda o plano do bot nem o roadmap.** A parte 2 da síntese traz uma hipótese; a parte 3, possibilidades.
  Viram card quando o dono do projeto escolher.
