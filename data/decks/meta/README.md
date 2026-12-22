# Decks do meta (Bot do Time)

Cada deck desta pasta é um deck pronto do grupo **"Decks do meta"** (coluna `deck_group = 'meta'` na tabela
`decks`), carregado a cada início do servidor como os Starter Decks de `data/decks/`. É com estes decks que o
**Bot do Time** (nível `team`, `docs/plano-bot-time.md`) joga por padrão.

Por deck, três arquivos com o mesmo nome:

| Arquivo | O que é | Quem escreve |
|---|---|---|
| `<id>.json` | A lista (`DeckList`: `id`, `name`, `leader`, `cards`), como os Starter Decks | o Time, a partir do guia |
| `<id>.md` | O **guia** do deck, em formato de artigo (ver "O formato do guia"): versão curta, lista, começo, meio e fim de jogo, plano de turnos, confrontos | o Time |
| `fontes/<id>.md` | A **versão interna** do guia: o mesmo texto com a origem, os números da amostra e a revisão do dono do projeto. O app não mostra | a rotina do meta, ao publicar |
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

## Duas versões de cada guia: a que o jogador lê e a interna

- **`<id>.md`, o guia público.** É o que a Sala do Tempo mostra. É escrito **em voz de jogador experiente
  explicando o deck**, e não como relatório: não fala de amostra, torneio, colocação, replay, rascunho, revisão,
  bot, perfil, rotina nem pacote, e não traz contagem ("9 de 10 vezes", "(14)", "83% dos turnos"). O que era
  número de contagem vira conselho ou frequência em palavras, fiel ao tamanho do número ("quase sempre", "na maior
  parte dos jogos", "pouco", "não há regra"). Ficam os números do jogo (custo, poder, DON!!, Vida, Counter, cópias)
  e a taxa de vitória da tabela de confrontos. Não tem a citação do começo, "Os números da amostra" nem "Revisão".
  A tabela da lista tem só Qtd, Carta, Número, Custo e Counter e é **a lista de verdade** (a do `<id>.json`), não a
  média. Em "Como jogar cada um", o parêntese do título diz o lado do confronto ("Buggy (desfavorável)"), não a
  porcentagem; na coluna "Leitura" da tabela, "amostra pequena" vira "poucos jogos".
- **`fontes/<id>.md`, a versão interna.** O mesmo guia com tudo o que o sustenta: a citação do começo (de onde saiu
  a amostra), a lista com a média e a melhor lista, cada afirmação com a contagem, as marcas **(leitura)**, as
  tabelas em "Os números da amostra" e a seção "Revisão". É a base da rotina do meta e do perfil do bot, e é o
  formato dos rascunhos (`drafts/`), que o dono do projeto revisa com os números na frente. O app não a mostra.

A versão interna também pode trazer **pesquisa externa** (guias, vídeos, fóruns e sites de estatística de fora),
como a do Spandam: cada ponto de fora leva **(externo: SIGLA)**, com a tabela das siglas em "Fontes externas", dentro
de "Os números da amostra"; **(pelo texto da carta)** marca a dedução conferida no texto da carta; a decisão do dono
do projeto leva **(revisão)** e continua sendo a regra; e a divergência que a revisão não comentou leva **(em
aberto)**. Número de fora sempre leva a fonte e a amostra. No rascunho, o trecho em que uma fonte discorda da
revisão leva **(ponto a conferir)** e, nos casos que mais mexem no texto, vira pergunta. No guia público nada disso
aparece: nem marca, nem sigla, nem nome de fonte. As fichas e as notas de cada fonte ficam em
`docs/pesquisa-externa/<id>/`.

Os dois têm os mesmos capítulos, os mesmos destaques e os mesmos passos do plano de turnos: o público é a versão
interna dita de outro jeito. **Nenhum conselho do guia público pode faltar na versão interna**, e nenhuma
frequência pode ser maior do que a contagem dela. O teste `apps/web/test/timeRoom.test.ts` barra as palavras de
processo e as contagens no guia público.

## O formato do guia (artigo)

O guia é escrito para ser **lido de cima a baixo por quem vai jogar o deck**: primeiro o que fazer, na ordem em que a
partida acontece. A Sala do Tempo mostra o guia como um artigo (uma coluna de leitura, com a carta do Líder, a
lista com as imagens e os confrontos em cartões), e cada parte abaixo tem um desenho próprio. As seções, nesta
ordem (a coluna "Só na interna" marca o que não vai para o guia público):

| Parte do `.md` | O que é | Como aparece | Só na interna |
|---|---|---|---|
| `# Nome do deck: a lista e como jogar` | O título | (o cabeçalho usa o nome do deck) | |
| Um parágrafo antes de qualquer `##`, com a primeira frase em **negrito** | A ideia do deck em três ou quatro linhas | A abertura, em letra maior | |
| `> **Revisado ... / Rascunho ...**` (citação antes de qualquer `##`) | De onde saiu a amostra, a data, a fila dos confrontos | "Sobre este guia", no pé | sim |
| `## Versão curta` | De 4 a 6 itens: o que o jogador precisa lembrar na mesa | A caixa de destaque do topo, com as cartas que seguram a mão inicial (do perfil) | |
| `## Lista de referência` | A tabela da lista (`Qtd \| Carta \| Número \| Custo \| Counter`) e as notas: núcleo, vagas de gosto, tech, outras opções. Na interna, o título diz o método entre parênteses e a tabela tem as colunas da média e da melhor lista | As cartas com imagem, a curva e o Counter; a tabela fica recolhida em "Ver a lista em tabela" | |
| `## Começo de jogo: ...` | Quem começa, o mulligan, os primeiros turnos | Capítulo | |
| `## Meio de jogo: ...` | A habilidade do Líder e as cartas que fazem o deck andar | Capítulo | |
| `## Fim de jogo: ...` | Como o deck fecha | Capítulo | |
| `## Plano de turnos para treinar` | A sequência ideal, um passo por DON!! do turno | Passos numerados | |
| `## Ataque: ...` e `## Defesa: ...` | Vida ou Personagens; Counter, bloqueio e Trigger | Capítulos | |
| `## Detalhes que decidem` | Descarte, regras de carta, erros comuns (quando o deck tem) | Capítulo | |
| `## Confrontos` | A tabela "Confronto \| Vitórias \| Leitura" (as mesmas linhas nas duas versões) e a lista "Como jogar cada um" | Cartões por Líder adversário; a lista, um trilho de cartões que abre o banner do Líder escolhido | |
| `## Os números da amostra` | As tabelas completas (mulligan, curva por DON!!, ataque e Counter por Vida) | Recolhido no fim | sim |
| `## Revisão` | O que o dono do projeto decidiu em cada ponto | Recolhido no fim | sim |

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
- **Como jogar cada um** (em "Confrontos"): um item por Líder adversário, `- **Nome (lado)**: o que decide o
  confronto, em uma ou duas frases.`, e embaixo dele as **linhas fixas do plano**, subitens com o rótulo em negrito,
  nesta ordem (as que o guia não sabe ficam de fora):

  | Linha | O que diz |
  |---|---|
  | `- **Ele quer:**` | O que o deck dele quer fazer e a ameaça principal (a carta, o turno, o combo) |
  | `- **Começo:**` | O plano até uns 5 DON!!: abre com a palavra do plano (abaixo), ponto, e o porquê |
  | `- **Meio:**` | O plano do meio do jogo, do mesmo jeito |
  | `- **Fim:**` | O plano do fim do jogo, do mesmo jeito |
  | `- **Atacar:**` | `Vida`, `Personagens` ou `os dois`, e depois o detalhe (a ordem, em quem) |
  | `- **Guardar:**` | As cartas a segurar contra ele, e para quê |
  | `- **Trocar de plano:**` | O sinal da mesa que muda o plano (a Vida dele, a mão, uma carta que apareceu) |

  As palavras do plano são estas, e só estas (a tela e a rotina leem a primeira palavra de "Começo", "Meio" e "Fim"
  e a passam para o campo `plan` do perfil):

  | Palavra | Plano | No perfil |
  |---|---|---|
  | `corrida` | Bater na Vida e fechar rápido | `race` |
  | `controle de campo` | Tirar os Personagens dele | `control` |
  | `secar a mão` | Trocar recurso até ele ficar sem carta (starve) | `starve` |
  | `segurar` | Defender e ganhar turnos até o deck dele parar (stall) | `stall` |
  | `jogo longo` | Chegar ao fim do jogo com Vida e mão, onde o seu deck é mais forte | `long` |
  | `midrange` | Campo e Vida conforme a mesa | `midrange` |

  Exemplo:

  ```markdown
  - **Law vermelho (favorável)**: o Law perde o fôlego antes de você.
    - **Ele quer:** a Bonney de 5 para comprar, e o Newgate de 10 (OP17-005) quando você tem um corpo de 10000.
    - **Começo:** secar a mão. Comece e bata no campo dele: cada Personagem que cai é recurso a menos.
    - **Fim:** jogo longo. Chegue ao fim com Vida saudável; ele fica sem cartas antes.
    - **Atacar:** Personagens, e a Gloriosa na Bonney.
    - **Guardar:** o Xebec de 10 fora da mesa: ele habilita o Newgate de 10 do Law.
  ```

  A tela mostra o item como um cartão e as linhas fixas em ordem, cada uma com o rótulo. O teste
  `apps/web/test/timeRoom.test.ts` barra "Começo", "Meio" e "Fim" sem uma palavra de plano, e "Atacar" sem o alvo.
  Na versão interna, cada linha leva as marcas de sempre (**(leitura)**, **(externo: SIGLA)**, a contagem). O
  guia no formato anterior (o item num parágrafo só) continua abrindo.
- Na versão interna, os números ficam no texto só quando explicam a decisão ("9 de 10 vezes"), a tabela inteira
  vai para "Os números da amostra" e a interpretação leva **(leitura)**. No guia público, nada disso aparece: a
  decisão da revisão é a regra do guia, e a leitura vira recomendação mais suave ("costuma valer", "em geral").

## Rascunhos de guia (`drafts/`)

Um guia novo (ou a versão nova de um guia) entra primeiro como **rascunho**, na pasta `drafts/`, e o Time não o vê:

| Arquivo | O que é |
|---|---|
| `drafts/<id>.md` | O texto do rascunho |
| `drafts/<id>.json` | `leader`, `name`, `round` (o dia do rascunho, `AAAA-MM-DD`), `pack` (o pacote do meta de origem, ou `null`) e `questions` (`[{ "id": "mulligan", "text": "…" }]`): os pontos que o dono do projeto precisa conferir |

O dono do projeto (perfil Dev) responde os pontos e marca o guia como revisado na Oficina da seção "Sala do Tempo",
bloco "Rotina do meta". **Publicar** é gravar o texto, já com as respostas aplicadas, em `fontes/<id>.md` (a versão
interna), escrever a partir dele o guia público `<id>.md` em voz de jogador e apagar os dois arquivos de `drafts/`; a lista e o perfil do bot só são escritos depois dessa revisão. O fluxo inteiro está em
[`docs/plano-rotina-do-meta.md`](../../../docs/plano-rotina-do-meta.md).
