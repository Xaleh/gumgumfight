# Plano: a seção "Sala do Tempo" (a casa do treino do Time)

> Status: **fase 1 (a tela) pronta** (03/12/2026); faltam a fase 2 (torneio expresso) e a fase 3 (guias mais ricos).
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
| **Torneio expresso** | Fase 2. | Time |
| **Guias** | Um cartão por deck do meta (guia pronto ou em preparo), com a arte do Líder. O cartão abre o **guia visual**. | Time |
| **Relatórios** | As partidas em que o Time marcou jogadas do bot, com o pacote para análise. | Time (o Dev marca como usado e pede a revisão) |
| **Oficina** | Rotina do meta (pacote, agenda, rascunhos para revisar) e o editor de guia e perfil de cada deck. | Dev |

### O guia visual

Em vez do markdown num bloco de texto corrido:

- **Cabeçalho**: a carta do Líder, o nome do deck, o arquétipo, se prefere começar e o resumo do plano, com o botão
  "Treinar contra este deck" (leva ao treino com ele já escolhido como adversário).
- **Em resumo** (do perfil): as cartas que seguram a mão inicial e o plano por DON!! do turno.
- **Lista de referência**: as cartas com a imagem e a quantidade, a curva de custo e a composição de Counter
  (+2000, +1000, sem Counter, Eventos).
- **Confrontos**: um cartão por Líder adversário do perfil, com a arte dele e a nota de como jogar.
- **Capítulos**: cada seção do guia (`##`) vira um cartão com ícone (plano, mulligan, curva, Counter, Trigger,
  matchups...), com o markdown renderizado (títulos, listas, tabelas, negrito), e um índice para pular entre eles.

## 3. Fases (uma por PR)

1. **A tela** (este PR). O saguão e as portas Treino, Torneio simulado, Guias, Relatórios e Oficina. O nível Time sai
   do treino da tela inicial; o botão e os cards da Sala do Tempo saem da lista de torneios; a aba "Bot do Time" sai
   da Administração. A marca Time passa a ser dada só pelo Dev, e as ações de atualizar passam a ser só do Dev.
2. **Torneio expresso.** O jogador escolhe o deck e o número de rodadas; o servidor monta a sala com os decks do meta
   do momento (os de `data/decks/meta`, na proporção do último pacote do meta), inscreve, começa e gera cada rodada
   sozinho quando a mesa do jogador termina. Usa o motor do torneio simulado (`tournaments.chamber`), sem top cut e em
   melhor de 1.
3. **Guias mais ricos.** Os números do pacote do meta dentro do guia (curva por DON!!, confrontos com a taxa de
   vitória), as cartas citadas no texto com a imagem, e o desempenho de cada jogador do Time por Líder adversário.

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
- Web: o renderizador de markdown e os números do guia visual (curva, Counter).
- Ponta a ponta (`e2e/time-room.spec.ts`, desktop e celular): o Time abre a seção, vê as portas, abre um guia, chega
  ao treino e abre o formulário do torneio simulado; quem não é do Time (nem o admin sem a marca) não vê o menu nem
  entra pelo endereço; o Dev vê a Oficina (`e2e/meta-routine.spec.ts` revisa um rascunho por ela).

## 5. Limites conhecidos

- A arte é CSS e SVG: sem ilustração pintada. Uma ilustração original pode entrar depois como fundo do saguão.
- O guia visual tira a lista do deck (`data/decks/meta/<id>.json`) e os confrontos do perfil; deck sem perfil mostra
  só a lista e os capítulos.
- Quem era admin e treinava contra o Bot do Time sem a marca Time perde o acesso até o Dev dar a marca.
- O banco dos testes de ponta a ponta só tem as cartas do repositório (starters, OP01 e OP02): os decks do meta não são
  válidos lá, então o começo da partida de treino fica coberto pelos testes do servidor (sala do bot no nível `team`),
  e não pelo navegador.
