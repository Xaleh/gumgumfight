# Decks do meta (Bot do Time)

Cada deck desta pasta é um deck pronto do grupo **"Decks do meta"** (coluna `deck_group = 'meta'` na tabela
`decks`), carregado a cada início do servidor como os Starter Decks de `data/decks/`. É com estes decks que o
**Bot do Time** (nível `team`, `docs/plano-bot-time.md`) joga por padrão.

Por deck, três arquivos com o mesmo nome:

| Arquivo | O que é | Quem escreve |
|---|---|---|
| `<id>.json` | A lista (`DeckList`: `id`, `name`, `leader`, `cards`), como os Starter Decks | o Time, a partir do guia |
| `<id>.md` | O **guia** do deck, em formato de artigo (ver "O formato do guia"): versão curta, lista, começo, meio e fim de jogo, plano de turnos, confrontos | o Time |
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

## O formato do guia (artigo)

O guia é escrito para ser **lido de cima a baixo por quem vai jogar o deck**: primeiro o que fazer, na ordem em que a
partida acontece, e só no fim os números que sustentam o texto. A Sala do Tempo mostra o guia como um artigo (uma
coluna de leitura, com a carta do Líder, a lista com as imagens e os confrontos em cartões), e cada parte abaixo tem
um desenho próprio. As seções, nesta ordem:

| Parte do `.md` | O que é | Como aparece |
|---|---|---|
| `# Nome do deck: a lista e como jogar` | O título | (o cabeçalho usa o nome do deck) |
| Um parágrafo antes de qualquer `##`, com a primeira frase em **negrito** | A ideia do deck em três ou quatro linhas | A abertura, em letra maior |
| `> **Revisado ... / Rascunho ...**` (citação antes de qualquer `##`) | De onde saiu a amostra, a data, a fila dos confrontos | "Sobre este guia", no pé |
| `## Versão curta` | De 4 a 6 itens: o que o jogador precisa lembrar na mesa | A caixa de destaque do topo, com as cartas que seguram a mão inicial (do perfil) |
| `## Lista de referência (...)` | A tabela da lista e as notas (núcleo, onde o campeão foge da média, tech, o que ficou de fora) | As cartas com imagem, a curva e o Counter; a tabela fica recolhida em "Ver a lista em tabela" |
| `## Começo de jogo: ...` | Quem começa, o mulligan, os primeiros turnos | Capítulo |
| `## Meio de jogo: ...` | A habilidade do Líder e as cartas que fazem o deck andar | Capítulo |
| `## Fim de jogo: ...` | Como o deck fecha | Capítulo |
| `## Plano de turnos para treinar` | A sequência ideal, um passo por DON!! do turno | Passos numerados |
| `## Ataque: ...` e `## Defesa: ...` | Vida ou Personagens; Counter, bloqueio e Trigger | Capítulos |
| `## Detalhes que decidem` | Descarte, regras de carta, erros comuns (quando o deck tem) | Capítulo |
| `## Confrontos` | A tabela "Confronto \| Vitórias \| Leitura" e a lista "Como jogar cada um" | Cartões por Líder adversário |
| `## Os números da amostra` | As tabelas completas (mulligan, curva por DON!!, ataque e Counter por Vida) | Recolhido no fim |
| `## Revisão` | O que o dono do projeto decidiu em cada ponto | Recolhido no fim |

Os títulos depois dos dois-pontos são do deck ("Começo de jogo: achar a Bonney de 5"). O guia no formato antigo
(Plano de jogo, Quem começa, Mulligan, Curva...) continua abrindo, com os capítulos na ordem do texto.

Convenções do texto, que a tela reconhece:

- **Destaque**: uma citação que começa por um título em negrito com ponto ou dois-pontos
  (`> **O poder sai de quem não vai mais usá-lo.** Quem deu o poder já tinha atacado...`) vira uma caixa de destaque.
  Use para a regra de bolso de um capítulo, uma ou duas por capítulo no máximo.
- **Passos**: uma lista numerada em que todo item começa por um título em negrito
  (`1. **5 DON!!: Bonney de 5.** Compre 2, baixe...`) vira os passos numerados do plano de turnos.
- **Item de lista**: comece pelo nome da carta ou pelo assunto em negrito (`- **Cavendish** com 5000 ou mais ganha Rush`).
- **Carta citada**: o nome de uma carta no texto abre a carta (imagem e efeito) ao passar o ponteiro e, no toque, a
  carta grande. A tela acha a carta pelo número (`OP09-118`), pelo nome inteiro, por uma palavra do nome que só uma
  carta tem ("Bonney", "Urouge") ou pelo apelido com o custo ("Bonney de 5", "Law de 9"); em caso de dúvida entre
  duas cartas, vale a que está na lista do deck. Por isso: carta **de fora da lista** (de um oponente, a que ficou
  de fora) leva o número na primeira vez que aparece (`Buggy de 5 (OP16-048)`), e duas versões da mesma carta na
  lista levam sempre o custo. Nome que serve para mais de uma carta fica como texto comum.
- Os números ficam no texto só quando explicam a decisão ("9 de 10 vezes"); a tabela inteira vai para "Os números da
  amostra". Interpretação continua levando **(leitura)**.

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
