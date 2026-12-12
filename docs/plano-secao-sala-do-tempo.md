# Plano: a seção "Sala do Tempo" (a casa do treino do Time)

> Status: **fase 1 (a tela) pronta** (03/12/2026) e **fase 2 (torneio expresso) pronta** (04/12/2026); falta a fase 3
> (guias mais ricos).
> Item D14 do [roadmap](roadmap.md).
> Não confundir com [`plano-sala-do-tempo.md`](plano-sala-do-tempo.md), que é o desenho do **torneio simulado** (um dos
> modos que passa a morar aqui).

## 1. O que é

O menu "Bot do Time" vira **"Sala do Tempo"**: um lugar só para o treino do Time. Tudo o que hoje está espalhado (o
nível Time no treino contra o bot da tela inicial, o botão da Sala do Tempo na lista de torneios, a tabela de decks
do meta com o guia em texto corrido) vem para cá.

| Pergunta | Resposta |
|---|---|
| Quem entra? | Quem tem a marca **Time** (`users.team`) e o Dev. Admin sem a marca não entra. |
| Quem dá a marca? | **Só o Dev** (Administração → Usuários). |
| Quem atualiza a seção? | **Só o Dev**: editar guia e perfil, gerar o pacote do meta, revisar rascunhos, tratar os relatórios. O Time lê, joga e marca as jogadas do bot. |
| E quem não é do Time? | Não vê o menu, não vê as salas na lista de torneios, e o servidor recusa as rotas. |

## 2. A tela

Visual: uma **sala branca a perder de vista** (chão claro com linhas em perspectiva, horizonte, uma ampulheta), com
arte original em CSS e SVG. Nada de material da Toei ou da Bandai além das imagens das cartas. A seção segue o tema do
app: no claro, a sala branca; no escuro, a mesma sala à noite (azul fundo, com o brilho dourado no horizonte). O que
se move segue a opção "Animações": a areia da ampulheta, o balanço dela e o piso que corre são enfeites e valem só em
`full`; a entrada das portas e das áreas vale em `full` e `soft`; em `off` nada se move.

A entrada é um **saguão** com as portas da seção (cada porta com o ícone num vão em arco); cada porta abre uma área, e
"← Sala do Tempo" traz de volta.

| Porta | O que tem | Quem vê |
|---|---|---|
| **Treino** | Jogar contra o Bot do Time: o seu deck, o deck do meta do adversário (ou sorteio entre eles), quem começa e as regras. | Time |
| **Torneio simulado** | As salas abertas e em andamento, e "Nova sala" (o formulário que estava na lista de torneios). | Time |
| **Torneio expresso** | Um torneio de treino só seu: o deck, o número de rodadas e "Começar". O campo é o meta do momento; a rodada seguinte sai quando a sua mesa termina. | Time |
| **Guias** | Um cartão por deck do meta (guia pronto ou em preparo), com a arte do Líder. O cartão abre o **guia visual**. | Time |
| **Relatórios** | As partidas em que o Time marcou jogadas do bot, com o pacote para análise. | Time (o Dev marca como usado e pede a revisão) |
| **Oficina** | Rotina do meta (pacote, agenda, rascunhos para revisar) e o editor de guia e perfil de cada deck. | Dev |

### O guia visual

Em vez do markdown num bloco de texto corrido, o guia abre como um **artigo** (10/12/2026): uma coluna de leitura,
do que fazer na mesa até os números da amostra, com as imagens das cartas. O formato do texto está em
[`data/decks/meta/README.md`](../data/decks/meta/README.md), "O formato do guia"; o guia no formato antigo abre no
mesmo desenho, com os capítulos na ordem do texto.

- **Cabeçalho**: a carta do Líder, a etiqueta "Guia do deck" com o tempo de leitura, o nome do deck, o arquétipo, se
  prefere começar e o resumo do plano, com o botão "Treinar contra este deck" (leva ao treino com ele já escolhido
  como adversário).
- **Versão curta**: a caixa de destaque do topo, com os itens da seção "Versão curta" do guia e as cartas que seguram
  a mão inicial (do perfil). Guia sem a seção mostra "Em resumo": as cartas da mão inicial e o plano por DON!! do
  turno, do perfil.
- **Nesta página**: o índice, que pula para a lista e para cada capítulo.
- **Abertura**: o parágrafo antes da primeira seção, em letra maior.
- **Lista de referência**: um painel escuro com a curva de custo e a composição de Counter (+2000, +1000, sem
  Counter, Eventos), as cartas com a imagem e a quantidade, e as notas da lista; a tabela do texto fica recolhida em
  "Ver a lista em tabela".
- **Capítulos**: cada seção do guia (`##`) com o markdown renderizado (títulos, listas, tabelas, negrito). Uma
  citação que começa por um título em negrito vira uma **caixa de destaque**, e uma lista numerada com título em
  negrito em cada item vira os **passos numerados** (o plano de turnos). "Os números da amostra" e "Revisão" ficam
  recolhidos no fim, e a citação do começo do guia (de onde saiu a amostra) vai para "Sobre este guia", no pé.
- **Cartas citadas** (`components/cardMentions.ts` e `CardMentions.tsx`): o nome de uma carta no texto fica
  sublinhado; o ponteiro em cima mostra a carta com a imagem e o efeito, e o toque, o clique ou Enter abrem a carta
  grande. O mesmo vale para as cartas da lista. A tela acha a carta pelo número, pelo nome inteiro, por uma palavra
  do nome que só uma carta conhecida tem ou pelo apelido com o custo ("Bonney de 5"); entre duas cartas possíveis
  vale a que está na lista do deck, e nome que continua em dúvida fica como texto comum. As cartas conhecidas são as
  da lista e as citadas pelo número no guia (o servidor manda em `cards`, em `GET /api/bot/profiles/:id` e nos
  rascunhos de `/api/meta-guides`). O próprio Líder só abre pelo número, e "Líder Fulano" só aponta para carta de
  Líder. O popover não se mexe com a opção "Animações" desligada.
- **Confrontos**: o capítulo de matchups do guia, desenhado (`components/GuideMatchups.tsx`). A tabela "Confronto |
  Vitórias | Leitura" vira um cartão por Líder adversário: a arte, a porcentagem de vitórias com a barra e a marca dos
  50%, os jogos da amostra e a cor do lado (verde favorável, verde-amarelado levemente favorável, dourado equilibrado,
  laranja levemente desfavorável, vermelho desfavorável), com a contagem de cada lado no alto. A lista "Como jogar
  cada um" vira um trilho de cartões lado a lado, um por item, com rolagem na horizontal: a foto do Líder (dois
  Líderes num item, as duas fotos), o nome, a cor e a etiqueta do lado e a porcentagem. O cartão escolhido abre
  embaixo o banner nas cores do Líder (a arte da carta, o nome, o lado e os jogos; sem a cor do Líder, a cor do lado)
  e o texto de como jogar contra ele; escolher de novo o mesmo cartão fecha, e nenhum abre sozinho. A marca
  **(leitura)** vira a etiqueta "leitura" no banner. A entrada do banner e o cartão que levanta sob o mouse seguem a
  opção "Animações" (desligada, nada se mexe). O texto do guia que vem depois da lista ("Outros Líderes: ...") fica
  afastado do painel, depois de uma linha tracejada. O item acha o Líder pelo número da carta, pelo "espelho" ou
  pela palavra do nome que só um Líder da tabela tem ("Xebec", "Law vermelho", "Teach"). O texto do guia não muda: o
  resto do capítulo segue como markdown. Guia sem a tabela (ou sem o capítulo) mostra o bloco antigo: um cartão por
  Líder do perfil com a nota dele, na cor do lado que a nota diz.
- **Revisão do rascunho** (roadmap D15; `components/GuideDraftReview.tsx`): "Revisar no guia", na Oficina, abre o
  rascunho em capítulos (cartões com ícone e índice), com os confrontos em cartões, a arte do Líder, os destaques, os
  passos e as cartas citadas como no guia publicado. Cada ponto a
  conferir aparece no fim do capítulo de que fala, com o campo de resposta ali: o assunto sai do id do ponto
  ("quem-comeca" → Quem começa, "lider-vida" → Habilidade do Líder) ou, sem ele, do texto; no formato de artigo, o
  assunto cai no capítulo da fase de jogo que o cobre ("mulligan" → Começo de jogo, "counter" → Defesa); o que não tem capítulo vai
  para "Outros pontos a conferir". O capítulo "Pontos a conferir" do rascunho some, porque os pontos foram para os
  capítulos. As observações ficam no fim, e uma barra presa ao pé da tela mostra quantos pontos faltam, salva e marca
  como revisado. A rotina da noite lê as respostas como antes (`GET /api/meta-guides?status=reviewed`).

## 3. Fases (uma por PR)

1. **A tela** (pronta). O saguão e as portas Treino, Torneio simulado, Guias, Relatórios e Oficina. O nível Time sai
   do treino da tela inicial; o botão e os cards da Sala do Tempo saem da lista de torneios; a aba "Bot do Time" sai
   da Administração. A marca Time passa a ser dada só pelo Dev, e as ações de atualizar passam a ser só do Dev.
2. **Torneio expresso** (pronta; seção 5). O jogador escolhe o deck e o número de rodadas; o servidor monta a sala com os decks do meta
   do momento (os de `data/decks/meta`, na proporção do último pacote do meta), inscreve, começa e gera cada rodada
   sozinho quando a mesa do jogador termina. Usa o motor do torneio simulado (`tournaments.chamber`), sem top cut e em
   melhor de 1.
3. **Guias mais ricos** (os confrontos em cartões prontos em 04/12/2026; o guia em formato de artigo e as cartas
   citadas no texto com a imagem, em 10/12/2026; o resto falta). Os números do pacote do meta dentro do guia (curva
   por DON!!, confrontos com a taxa de vitória) e o desempenho de cada jogador do Time por Líder adversário. Os
   doze guias publicados já estão no formato de artigo (o do Law foi o piloto).

## 4. Fase 1 em detalhe

### Servidor

- `isTeam` (`auth/store.ts`): a marca Time ou o perfil Dev (antes: a marca ou qualquer admin).
- `PUT /api/admin/users/:id/team`: só o Dev (antes: qualquer admin).
- `team/routes.ts`: salvar guia e perfil, gerar o perfil com o agente, revisar uma partida e marcar relatório ou
  correção como tratados passam a ser só do Dev.
- `GET /api/tournaments`: a lista comum deixa de trazer as salas do tempo. `GET /api/tournaments?chamber=1` traz só
  elas, para quem é do Time.

### Web

- `components/TimeRoom.tsx`: a tela (saguão e áreas), `components/TimeRoomGuide.tsx`: o guia visual, e
  `components/Markdown.tsx`: o renderizador de markdown (sem HTML cru).
- `App.tsx`: a tela `team` abre a seção (`area`: a área em que ela reabre); a partida de treino (`online.team`), o
  replay de um relatório e a página de uma sala (`Tournaments onChamberBack`) voltam para a seção ao sair.
- O torneio simulado deixa de se chamar "Sala do Tempo" na tela (o nome agora é da seção): `chamber.title`,
  `chamber.badge` e `chamber.newTitle` viram "Torneio simulado" nos seis idiomas.
- `Menu.tsx`: o treino contra o bot fica com Fácil, Médio e Difícil.
- `Tournaments.tsx`: sem o botão "Sala do Tempo" e sem os cards das salas; a página de cada sala continua a mesma.
- `Admin.tsx`: sem a aba "Bot do Time"; a caixa "Time" de cada conta só aparece para o Dev.
- Textos nos seis idiomas (`i18n/timeroom/`).

### Testes

- Servidor: quem entra (marca Time, Dev) e quem não (admin sem a marca); só o Dev dá a marca e edita; a lista de
  torneios sem as salas e a lista só delas.
- Web: o renderizador de markdown e os números do guia visual (curva, Counter); os confrontos lidos dos guias do Law,
  do Xebec e do rascunho do Gunko; na revisão, cada ponto dos rascunhos da rotina no capítulo certo; as partes do
  artigo (versão curta, lista, capítulos, o que fica recolhido) no guia do Law e num guia do formato antigo; todo
  guia publicado no formato de artigo (versão curta, fases, plano em passos, confrontos no fim); os
  destaques e os passos; e as cartas citadas no texto (número, nome, apelido com custo, o que fica sem marca)
  (`test/timeRoom.test.ts`).
- Servidor: os rascunhos de `/api/meta-guides` trazem os Líderes e as cartas que citam (`meta-pack.test.ts`).
- Servidor: o guia de um deck traz os Líderes do perfil, os da tabela do guia e o do próprio deck, e as cartas
  citadas pelo número (`team.test.ts`).
- Ponta a ponta (`e2e/time-room.spec.ts`, desktop e celular): o Time abre a seção, vê as portas, abre um guia, chega
  ao treino e abre o formulário do torneio simulado; quem não é do Time (nem o admin sem a marca) não vê o menu nem
  entra pelo endereço; o Dev vê a Oficina (`e2e/meta-routine.spec.ts` revisa um rascunho no guia: o ponto do
  mulligan no capítulo Mulligan, os outros no fim, a carta citada no texto que abre no ponteiro e no toque, a barra
  de progresso, marcar e desmarcar). O guia do Law abre com a versão curta, o índice, a lista, os seis passos do
  plano de turnos e um destaque.

## 5. Fase 2 em detalhe: o torneio expresso

### O que o jogador vê

Na porta **Torneio expresso**: o seu deck (o último usado na seção já vem escolhido), o número de rodadas e o **campo**
(os decks do meta com a barra da fração de cada um, e de onde a fração saiu). "Começar o torneio" abre o evento já com
a primeira mesa pronta. Daí em diante a área mostra a campanha: uma bolinha por rodada (vitória, derrota, a de agora,
por vir), o placar, o próximo adversário (o Líder, o piloto e a campanha dele) e "Jogar a rodada N". Ao sair do jogo, a
tela volta para cá com a rodada seguinte; depois da última, o resultado fica em destaque (placar e colocação) e o
torneio entra no histórico. "Ver o evento" abre a página de torneio de sempre (classificação e mesas); "Abandonar"
encerra o evento.

### As decisões

| Pergunta | Resposta |
|---|---|
| Quantos jogadores? | **2^rodadas**: de 2 rodadas (4 jogadores) a 7 (128). É o tamanho em que o suíço termina com um invicto. |
| Que regras? | Standard com as cartas lançadas, suíço em **melhor de 1**, **sem top cut**. |
| E deck do meta com carta de spoiler? | Se algum deck do meta só vale com a próxima coleção, o evento liga os spoilers (senão ele ficaria de fora). |
| Que decks entram? | Só os de `data/decks/meta` que valem nas regras do evento. Sem nenhum, o torneio não abre. |
| Em que proporção? | Pela primeira medida do último pacote do meta que diz algo sobre algum deles: as partidas do Líder no **meta global** (a soma dos confrontos), as do **meta semanal**, ou as aparições no **top 8** dos torneios da semana. Sem pacote, ou sem nenhuma medida, partes iguais. |
| E o Líder que a medida não traz? | Fica com metade do menor peso: entra no evento, mas pouco. |
| Dois decks do meta com o mesmo Líder? | Dividem a fatia do Líder. |
| Mesa só de virtuais? | Decidida no sorteio, como no torneio simulado, com a taxa de vitória entre os Líderes do pacote (confrontos com 20 partidas ou mais; sem o par, 50%). |
| Quantos ao mesmo tempo? | **Um por conta.** Abrir outro com um em andamento devolve o que já está aberto. |
| O que fica guardado? | Os 20 últimos de cada conta; ao abrir um novo, os mais antigos saem. |
| E se o jogador abandonar? | O evento encerra na hora (não há mais ninguém para jogar) e entra no histórico como abandonado, sem colocação. |
| E o resultado lançado à mão? | Quem abriu é o organizador do evento e pode lançar o placar pela página do torneio; o relógio dos torneios gera a rodada seguinte em até 5 s. |

### Servidor

- `tournaments/express.ts`: `expressField` (os decks do meta jogáveis e a fração de cada um, por `packWeights`),
  `packMatchups` (a matriz de confrontos do pacote), `expressPreset` (o evento no formato de um preset do torneio
  simulado) e `runExpress` (inicia a rodada gerada e, com a rodada completa, gera a seguinte ou encerra).
- O torneio é um torneio simulado com `tournaments.chamber = '@express'` e o evento congelado em
  `tournaments.chamber_preset` (coluna nova): o pacote do meta pode mudar no dia seguinte sem mexer num torneio em
  andamento. O resto é o motor de `tournaments/chamber.ts`.
- `runExpress` é chamado ao criar, quando um jogo de torneio termina (`onTournamentGame`, em `app.ts`), quando o
  jogador abandona e a cada volta do relógio dos torneios (cobre o resultado lançado à mão).
- Rotas (só o Time): `GET /api/tournaments/express` (o campo de agora, os limites de rodadas e os torneios da conta) e
  `POST /api/tournaments/express` (`{ deckId, rounds, name? }`). Os expressos ficam fora de `GET /api/tournaments` e
  também de `GET /api/tournaments?chamber=1` (a lista da porta Torneio simulado).

### Web

- `components/TimeRoomExpress.tsx`: a área (`Express`), o cartão da campanha (`RunCard`) e as contas da tela
  (`expressSteps`: a situação de cada rodada; `sharePercents`: as frações em porcentagens inteiras que somam 100).
- `App.tsx`: o jogo aberto pelo expresso (`online.team` com `tournament`) e a página do evento voltam para a área
  `express` da seção.
- A barra do campo cresce ao abrir (em `full` e `soft`) e a bolinha da rodada de agora pulsa (só em `full`); em `off`
  nada se move.
- Textos nos seis idiomas (`i18n/timeroom/`).

### Testes

- Servidor (`test/express.test.ts`): os pesos e os confrontos tirados do pacote, o campo, quem pode abrir, rodadas e
  deck inválidos, sem deck do meta, treino contra o bot desligado, a criação (os virtuais na proporção), um por conta,
  as listas sem o expresso, a rodada seguinte ao fim do jogo, o resultado lançado à mão e o abandono.
- Web (`test/timeRoom.test.ts`): `expressSteps` e `sharePercents`.
- Ponta a ponta (`e2e/time-room.spec.ts`, desktop e celular): sem deck do meta jogável a área avisa e não deixa
  começar; com três decks do meta de teste (`e2e/support/meta-decks-cli.ts`), o Time abre um torneio de duas rodadas,
  joga as duas mesas contra o Bot do Time e vê o resultado e o histórico.

## 6. Limites conhecidos

- A arte é CSS e SVG: sem ilustração pintada. Uma ilustração original pode entrar depois como fundo do saguão.
- O guia visual tira a lista do deck (`data/decks/meta/<id>.json`) e os confrontos do capítulo de matchups do guia
  (ou, sem a tabela, do perfil); deck sem perfil nem tabela mostra só a lista e os capítulos. Os cartões dependem do
  formato da tabela e da lista "como jogar" (o do guia do Law, que os rascunhos da rotina seguem).
- Todos os guias publicados estão no formato de artigo e em **voz de jogador** (10/12/2026): o texto que o Time lê
  não fala de amostra, torneio, revisão nem bot, e não traz contagens; a versão com os números e a revisão de cada
  guia fica em `data/decks/meta/fontes/`, que o app não mostra (ver o README da pasta). Os rascunhos, que só o Dev
  vê, continuam com os números, e viram as duas versões ao serem publicados.
- No guia público, "Sobre este guia", "Os números da amostra" e "Revisão" não aparecem (as seções não existem
  nele); a tela continua sabendo mostrá-las, para um guia que as tenha.
- A carta citada só é achada entre as cartas da lista e as citadas pelo número no guia: carta de fora sem número fica
  como texto comum, e um nome que também é o de um Líder adversário pode apontar para a carta do deck (no guia do
  Law, "Newgate" numa lista de oponentes abre o Newgate de 10 da lista).
- Na revisão, um ponto cujo id e texto não falam de nenhum capítulo (um nome de carta, como "buster-call") vai para
  "Outros pontos a conferir", no fim do guia.
- Quem era admin e treinava contra o Bot do Time sem a marca Time perde o acesso até o Dev dar a marca.
- O banco dos testes de ponta a ponta só tem as cartas do repositório (starters, OP01 e OP02): os decks do meta não são
  válidos lá, então o começo da partida de treino fica coberto pelos testes do servidor (sala do bot no nível `team`),
  e não pelo navegador. O teste do torneio expresso grava três decks do meta de teste (cópias de Starter Decks) e os
  tira no fim.
- No torneio expresso o virtual joga o deck do meta com o Bot do Time; deck do meta sem perfil joga com as regras
  gerais do bot, como no treino.
- A proporção do campo é a do pacote do meta do dia em que o torneio foi aberto; não há como escolher outro pacote
  nem editar as frações pela tela.
