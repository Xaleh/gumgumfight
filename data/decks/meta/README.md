# Decks do meta (Bot do Time)

Cada deck desta pasta é um deck pronto do grupo **"Decks do meta"** (coluna `deck_group = 'meta'` na tabela
`decks`), carregado a cada início do servidor como os Starter Decks de `data/decks/`. É com estes decks que o
**Bot do Time** (nível `team`, `docs/plano-bot-time.md`) joga por padrão.

Por deck, três arquivos com o mesmo nome:

| Arquivo | O que é | Quem escreve |
|---|---|---|
| `<id>.json` | A lista (`DeckList`: `id`, `name`, `leader`, `cards`), como os Starter Decks | o Time, a partir do guia |
| `<id>.md` | O **guia** do deck em prosa: plano de jogo, mulligan, cartas-chave, matchups | o Time |
| `<id>.profile.json` | O **perfil** do deck que o bot lê (`DeckProfile`, `packages/engine/src/bot/profile.ts`): arquétipo, curva, mulligan, papéis das cartas, pesos e matchups | gerado do guia pelo agente (`npm run bot:agent -w @gumgum/server -- profile <id>`) e revisado pelo Time |

Só o `.json` entra no banco pela semente; o guia e o perfil são lidos do disco pelo servidor (seção "Sala do Tempo" e o
planejador do bot). O que o Dev salva pela tela fica na tabela `meta_profiles`, **por cima** destes arquivos (o
deploy troca a pasta `data/`): quando o guia e o perfil estiverem prontos, copie-os para cá e faça o commit. Deck sem
perfil joga com os pesos padrão do `hard`.

Quando o bot joga um deck que não é desta pasta (o deck de um jogador escolhido para o bot), ele usa o perfil do
primeiro deck do meta (em ordem de id) com o mesmo Líder: o "G Shanks" de um jogador joga com o perfil de
`op17-green-shanks`. As cartas do perfil que o deck não tem simplesmente não pesam.

As listas aqui são **pontos de partida**: substitua pela lista do guia quando ele chegar.

## Guia escrito a partir de um torneio

O guia do Law (`op14-law.md`) é o modelo: cada afirmação cita a amostra (decisões gravadas nos replays do top 8 de um
torneio, tiradas com `npm run decisions -w @gumgum/server -- --tournament <id> --split 8 --bot none`), os matchups
vêm do TCG Matchmaking, e a **lista de referência é a média das listas** do Líder nos torneios encerrados, cada uma
pesando pelas vitórias que fez. O dono do projeto revisa o guia antes de ele virar a lista e o perfil do bot. O que o
guia pede e o perfil ainda não expressa fica anotado no campo `notes` do perfil (item D10 do roadmap).

## Rascunhos de guia (`drafts/`)

Um guia novo (ou a versão nova de um guia) entra primeiro como **rascunho**, na pasta `drafts/`, e o Time não o vê:

| Arquivo | O que é |
|---|---|
| `drafts/<id>.md` | O texto do rascunho |
| `drafts/<id>.json` | `leader`, `name`, `round` (o dia do rascunho, `AAAA-MM-DD`), `pack` (o pacote do meta de origem, ou `null`) e `questions` (`[{ "id": "mulligan", "text": "…" }]`): os pontos que o dono do projeto precisa conferir |

O dono do projeto (perfil Dev) responde os pontos e marca o guia como revisado na Oficina da seção "Sala do Tempo",
bloco "Rotina do meta". **Publicar** é mover o texto, já com as respostas aplicadas, para `<id>.md` nesta pasta e apagar os dois
arquivos de `drafts/`; a lista e o perfil do bot só são escritos depois dessa revisão. O fluxo inteiro está em
[`docs/plano-rotina-do-meta.md`](../../../docs/plano-rotina-do-meta.md).
