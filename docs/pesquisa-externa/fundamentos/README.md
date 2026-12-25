# Pesquisa externa: fundamentos do jogo

As outras pastas de `docs/pesquisa-externa/` são de um deck cada. Esta é do que vale para **qualquer** deck: os
conceitos do One Piece Card Game e o jeito de pensar de quem joga bem (tempo, vantagem de cartas, quando defender, a
ordem do turno, a leitura do oponente). É o terceiro item do que o bot precisa entender, pela direção de 22/12/2026
([`plano-bot-competitivo.md`](../../plano-bot-competitivo.md), fase 2b), e é também pauta para o conteúdo do
@gumgumfight.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | Os conceitos em palavras nossas (parte 1), onde cada um toca o bot, com o que já existe e as hipóteses a medir (parte 2), e as ideias de conteúdo (parte 3) |
| `notas/<fonte>.md` | Uma ficha por fonte: o que ela diz, na ordem em que diz, com o minuto, a credencial de quem fala e o que foi conferido na nossa base |

## Fontes

| Sigla | Fonte | Data | Formato do jogo | Peso |
|---|---|---|---|---|
| DIAMOND-1 | Diamond OPTCG, ["How to Become the Final Boss of Your Locals"](https://www.youtube.com/watch?v=kc4ijkN8v0E) (vídeo, 14 min) | 23/12/2026 | depois do ST38 | Conselho geral para jogador novo, sem número de amostra. Credencial dita no vídeo: carreira competitiva em outro jogo e coaching de One Piece Card Game |

## Como entra uma fonte nova

1. **Ficha em `notas/`.** A transcrição é lida inteira. Legenda automática estraga nomes: toda carta citada é
   conferida na base (`GET /api/cards`), e o que não der para achar fica `[nome incerto]`. Separar `[regra]`,
   `[exemplo]` e `[opinião]`. Número de fora leva a fonte e a amostra, ou a marca `[não conferido]`.
2. **`sintese.md`.** O conceito novo ganha uma linha na parte 1; o que a fonte repete ganha a sigla na coluna
   "Fonte" (duas ou mais fontes pesam mais que uma). As partes 2 e 3 só mudam se a fonte acrescentar alguma coisa.
3. **Nada muda sozinho.** Esta pasta não altera perfil, guia, lista nem código do bot. O que estiver na parte 2 é
   hipótese até ser medido; o que estiver na parte 3 é pauta até o dono do projeto escolher.

## Limites

- **Ninguém aqui jogou as posições.** São conselhos dos outros, lidos e organizados.
- **Uma fonte só, até 25/12/2026**, e voltada a iniciantes. A parte 2 da síntese diz, conceito a conceito, o que o
  vídeo confirma do plano do bot e o que é hipótese nova.
- **Conselho para gente não é regra para o bot.** O plano do bot continua sem regra "se X faça Y": um conceito só
  entra como valor, como conta ou como desempate, e depois de medido.
