# Plano: rotina do meta (guias e Bot do Time atualizados toda semana)

> Status: **fases 1 e 2 implementadas** (o pacote semanal no servidor e a revisão do guia no app). As fases 3 e 4
> estão desenhadas aqui e ainda não existem. Itens do [roadmap](roadmap.md): D13 (rotina) e D14 (seção Sala do Tempo).

## 1. O problema

A cada coleção (e a cada semana) o meta muda. Para o Time treinar contra o que se joga de verdade, cada Líder do meta
precisa de três coisas em `data/decks/meta/`: o **guia** (`<id>.md`), a **lista** (`<id>.json`) e o **perfil do bot**
(`<id>.profile.json`). No piloto (Law e Xebec) isso foi feito à mão, um Líder por vez: baixar os replays, rodar os
scripts do dossiê, calcular a lista média, escrever o guia, esperar a revisão, escrever o perfil, medir no auto-jogo.
É trabalho demais para repetir toda semana para 8 Líderes.

## 2. O desenho

Três atores, cada um com a sua parte:

| Quem | Quando | O que faz |
|---|---|---|
| **Servidor** | Toda semana (padrão: segunda, 01h de Brasília) | Monta o **pacote do meta**: escolhe os Líderes, refaz os replays e entrega, por Líder, o dossiê das decisões, a lista média, os confrontos e a composição de Counter. Fica no banco. |
| **Sessões agendadas do Claude Code** | Toda noite, 02h de Brasília | Uma baixa o pacote novo e escreve os **rascunhos dos guias** num PR. Outra olha os guias que o dono revisou e faz a lista, o perfil e a medição, em outro PR. Quem as cria é o [despachante](rotina-do-meta-despachante.md), só quando há o que fazer. Usam a assinatura do Claude: não há conta de API. |
| **Dono do projeto (Dev)** | Quando quiser | Aprova os PRs e **revisa cada guia no app** ("Revisar no guia", na Oficina): responde os pontos a conferir, cada um no capítulo de que fala, e marca como revisado. |

O ciclo de um guia:

```
pacote (servidor) → rascunho do guia (sessão, PR) → "não revisado" no app (só o Dev vê)
   → o Dev responde os pontos e marca "revisado" → na noite seguinte: lista + perfil + medição (sessão, PR)
   → publicado para o Time
```

Regra que vem do piloto e continua valendo: **a lista e o perfil do bot só são mexidos depois que o guia foi
revisado**. Antes disso, o deck do meta pode existir só com a lista média (o bot joga com os pesos do `hard`).

### Quais Líderes entram

- **Houve torneio na semana** (Standard, público, encerrado nos últimos 7 dias): os Líderes do **top 8** de cada
  torneio. O dossiê usa todas as partidas gravadas desses torneios com o Líder.
- **Não houve torneio**: o **meta semanal**: os 8 Líderes mais jogados e os 8 mais vitoriosos (com um mínimo de
  partidas: 1% do total, e nunca menos de 10). A fonte é a fila semanal do Standard no TCG Matchmaking (a de 1 bilhão
  ou mais, se existir); sem ela, as partidas do próprio site nos últimos 7 dias. O dossiê usa as partidas de torneio e
  da ranqueada do site com o Líder nos últimos 30 dias (até 40 por Líder).

## 3. Fase 1: o pacote do meta (implementada)

Código em `apps/server/src/meta/`:

| Arquivo | O que tem |
|---|---|
| `pack.ts` | `buildMetaPack(db, opções)`: escolhe os Líderes e monta o pacote. Só lê o banco. |
| `dossier.ts` | `buildDossier`: o texto do dossiê de um Líder a partir das decisões do extrator (`decisions/extract.ts`). |
| `lists.ts` | `averageList` (lista média) e `counterMix` (composição de Counter). |
| `store.ts` | Tabela `meta_packs`: grava, lista e lê. Guarda os últimos 12 pacotes. |
| `schedule.ts` | A agenda (`scheduleMetaPack`) e o gerador (`metaPackRunner`), que roda o CLI num processo à parte. |
| `routes.ts` | `/api/meta-pack`: listar, ler e mandar gerar. |
| `../meta-pack-cli.ts` | `npm run meta:pack -w @gumgum/server`: o que o processo à parte roda; também serve à mão. |

### O que o pacote traz (`MetaPack`)

- `id` (o dia local da execução, `AAAA-MM-DD`), `createdAt`, `source` (`tournaments` ou `meta`) e a janela.
- `tournaments[]`: os torneios da semana, com inscritos e o top 8 (colocação, Líder, vitórias e derrotas).
- `meta`: sem torneio, as duas listas (mais jogados, mais vitoriosos) e de onde vieram.
- `leaders[]`, um por Líder:
  - `reasons`: por que entrou ("top 8 do Semanal (#2)", "3º mais jogado (412 partidas)").
  - `sample`: quantas partidas, jogos, vitórias e decisões há na amostra, e quantos replays falharam.
  - `dossier`: o texto do dossiê. Seções: jogadores (só colocação e placar), listas, matchups na amostra, quem
    começa, mulligan, curva por DON!!, ataques por Vida do oponente, ativações, defesa do Líder (Counter e bloqueio
    por Vida e por margem), carta da Vida (Trigger), confirmações e escolhas de alvo. Nas escolhas de alvo, a ordem
    das cartas que uma busca manda para o fundo do deck fica numa linha à parte (não é carta que a busca pegou), e a
    escolha que veio do efeito de outra carta diz de qual (`→ efeito de …`).
  - `list`: a lista média (as 50 cópias de mais peso; cada lista pesa pelas vitórias; no empate vale a lista de
    melhor colocação num torneio de 20 ou mais), as cartas que ficaram de fora e de onde saiu (`tournaments`: listas
    dos torneios dos últimos 60 dias; `ranked`: listas da ranqueada; `none`).
  - `matchups`: os confrontos do Líder na fila semanal do TCG Matchmaking.
  - `deck`: o deck do meta que já existe para o Líder (id, se tem guia e perfil), ou null.
- `counters`: por Líder com lista de torneio, a fração do deck que serve de Counter e, dela, a de 2000 ou mais
  (os campos `counterCard` e `counterBig` do matchup no perfil do bot).
- `cards`: nome, categoria, custo, poder e Counter das cartas citadas.

O pacote **não leva nome nem conta de jogador**: só a colocação no torneio.

### Agenda

- `META_PACK_WEEKDAY` (0 = domingo … 6 = sábado; padrão `1`, segunda), `META_PACK_HOUR` (padrão `1`) e `META_PACK_TZ`
  (padrão `America/Sao_Paulo`). O pacote olha os sete dias anteriores: um torneio da noite de segunda entra no
  pacote da segunda seguinte (ou antes, pelo botão "Gerar o pacote agora").
- O servidor confere a cada 10 minutos. A janela dura 5 horas (um servidor reiniciado às 03h ainda gera).
- Se um torneio público do Standard ainda está em andamento, a rotina **espera ele encerrar**; na última hora da
  janela, gera com o que há.
- Uma tentativa por dia; se o pacote do dia já existe (o Dev gerou à mão), não gera outro.
- A geração roda num **processo à parte** (refazer os replays custa CPU e o servidor tem partidas em andamento).
- `META_PACK=off` desliga a agenda (o botão do Dev e o CLI continuam).

### Rotas

| Método | Rota | Quem |
|---|---|---|
| GET | `/api/meta-pack` | Dev ou senha do pacote |
| GET | `/api/meta-pack/:id` (`latest` ou `AAAA-MM-DD`) | Dev ou senha do pacote |
| POST | `/api/meta-pack/run` | Dev |

A **senha do pacote** é o `META_PACK_TOKEN` (24 caracteres ou mais; segredo, só no `deploy.env`), enviada no header
`X-Meta-Pack-Token`. É como a sessão agendada baixa o pacote sem ter uma conta. A senha só lê. O header é próprio
porque `Authorization: Bearer` é dos tokens de parceiro, que não leem estas rotas.

## 4. Fase 2: revisão do guia no app (implementada)

### Onde o rascunho fica

O rascunho chega pelo repositório (o PR da sessão agendada), numa pasta à parte dos decks do meta:

| Arquivo | O que é |
|---|---|
| `data/decks/meta/drafts/<id>.md` | O texto do rascunho (markdown), no formato do guia do Law. |
| `data/decks/meta/drafts/<id>.json` | `leader`, `name`, `round` (o dia do rascunho), `pack` (o pacote de origem, ou null) e `questions[]` (`id`, `text`): os **pontos a conferir**. |

Enquanto está em `drafts/`, o guia **não aparece para o Time**: `GET /api/bot/profiles` só lê `<id>.md` da pasta
dos decks do meta. O guia publicado de um deck continua no ar enquanto o rascunho novo dele espera a revisão.

### Estados

| Estado | O que significa | Quem muda |
|---|---|---|
| `draft` (não revisado) | O rascunho está em `drafts/` e o Dev ainda não marcou. | A sessão, ao abrir o PR do rascunho. |
| `reviewed` (revisado) | O Dev respondeu e marcou; espera a sessão. | O Dev, na tela. |
| publicado | O guia está em `data/decks/meta/<id>.md` e os dois arquivos do rascunho saíram. | A sessão, no PR da noite seguinte. |

As respostas ficam no banco (tabela `guide_reviews`: `round`, `answers`, `notes`, `reviewed_at`). Elas valem só
para a **rodada** (`round`) em que foram dadas: quando chega um rascunho novo do mesmo deck, ele começa sem respostas
e como não revisado.

### Tela (só o Dev)

No alto da tela "Bot do Time", o bloco **Rotina do meta** (`MetaRoutine.tsx`):

- O último pacote (data, origem, quantos Líderes), a agenda, o aviso de que falta a senha do pacote, e os botões
  **Gerar o pacote agora** e **Atualizar**.
- **Guias para revisar**: um cartão por rascunho, com o estado. "Revisar" abre o texto, um campo de resposta para
  cada ponto e um campo de observações. **Salvar respostas** guarda sem mudar o estado; **Salvar e marcar como
  revisado** entrega para a sessão; **Voltar para não revisado** desfaz.

### Rotas

| Método | Rota | Quem |
|---|---|---|
| GET | `/api/meta-guides` (`?status=draft\|reviewed`) | Dev ou senha do pacote |
| PUT | `/api/meta-guides/:id` (`{ answers?, notes?, reviewed? }`) | Dev |

A sessão agendada lê `GET /api/meta-guides?status=reviewed` com a senha do pacote: cada guia vem com o texto do
rascunho, os pontos, as respostas e as observações.

O guia do Xebec, que esperava a revisão, foi o primeiro rascunho: foi de `op17-xebec.md` para `drafts/`, com os seis
pontos a conferir que estavam no fim do texto. Revisado em 03/12/2026, foi publicado pela sessão de 04/12/2026 (parte
B), com a lista média do pacote e o perfil do bot.

## 5. Fase 3: a sessão agendada (ligada; primeira rodada em 04/12/2026)

O que já está no repositório:

- [`rotina-do-meta-sessao.md`](rotina-do-meta-sessao.md): o **procedimento** que a sessão lê ao começar (ela começa
  do zero toda noite). Parte A: o pacote novo vira rascunhos de guia (com os pontos a conferir) num PR. Parte B: os
  guias revisados viram guia final, lista e perfil do bot, com a medição, em outro PR. Parte C (desde 04/12/2026,
  item D16): os relatórios das partidas contra o Bot do Time (jogadas marcadas, nota, comentário, e a partida refeita
  com a mão do bot) viram mudanças medidas no perfil do deck ou anotações no D10, num terceiro PR. Cada parte roda
  na sua sessão. Sem nada a fazer, nenhuma sessão é criada.
- [`data/rotina-do-meta/relatorios-tratados.json`](../data/rotina-do-meta/relatorios-tratados.json): os relatórios
  que a parte C já tratou. Entra pelo PR dela; com o merge, o relatório conta como usado na tela Relatórios e sai da
  fila (`GET /api/meta-reports`).
- [`rotina-do-meta-despachante.md`](rotina-do-meta-despachante.md): o **despachante**, que decide a cada noite quais
  sessões criar, e a cópia do pedido que a tarefa agendada manda para ele.
- [`rotina-do-meta-registro.md`](rotina-do-meta-registro.md): o **registro** dos pacotes que já viraram rascunho. É
  por ele (e pelos PRs abertos) que a rotina da noite seguinte sabe quais pacotes já foram tratados.
- A **medição no auto-jogo** (`apps/server/src/meta/bench.ts`): o script do piloto virou comando.

  ```bash
  npm run meta:bench -w @gumgum/server -- --deck op14-law --vs op17-xebec --games 80 --ms 100 --seed 100
  ```

  Bot contra bot no nível Time, cada semente jogada com cada lado começando. `--profile none` roda o deck sem o
  perfil: a mesma série com e sem o perfil, nas mesmas sementes, é a medida de um perfil novo. `--cards` aceita a
  lista de cartas baixada do site (`GET /api/cards`), para rodar sem o banco. Cerca de 9 segundos por partida a
  100 ms por decisão.

Ligada em 03/12/2026:

- A senha do pacote está no servidor (`META_PACK_TOKEN` no `deploy.env`) e no ambiente da sessão (o proxy a coloca
  no header `X-Meta-Pack-Token` dos pedidos ao site). As duas têm que ser iguais; ao trocar uma, troque a outra.
- A **tarefa agendada** "Rotina do meta (GumGum Fight)": todo dia, 02h de Brasília, uma sessão nova com o pedido de
  seguir `docs/rotina-do-meta-sessao.md`.

Trocada em 04/12/2026. Na primeira noite a sessão terminou em 45 segundos, sem PR: uma sessão criada direto pela
tarefa agendada nasce **sem repositório** (o envio da branch e o `gh` são recusados) e sem as ferramentas para
pedir um. Pedir no texto da tarefa que ela anexasse o repositório não resolveu. O desenho que ficou:

- A tarefa agendada **"Rotina do meta (GumGum Fight): despachante"** (todo dia, 02h de Brasília) acorda uma sessão
  fixa, a **"Rotina do meta: despachante (Sonnet)"**, que tem o repositório. Ela não faz o trabalho: confere o pacote mais
  novo, os guias revisados, os PRs abertos e o registro, e cria uma sessão nova para cada parte que tem o que
  fazer ("Rotina do meta: rascunhos `<data>`" e "Rotina do meta: publica `<data>`"), cada uma com o repositório e a
  sua branch. Sessão criada por outra sessão recebe o repositório. O detalhe, os cuidados (a sessão do despachante
  não pode ser arquivada) e a cópia do pedido estão em
  [`rotina-do-meta-despachante.md`](rotina-do-meta-despachante.md).
- A tarefa antiga ficou desligada, com "[desligada: trocada pelo despachante]" no nome. Não foi apagada porque
  apagar uma tarefa agendada apaga as sessões que ela criou.
- As sessões rodam sem conectores (usam só o `gh` e o site). Para pausar ou mudar o horário: a lista de tarefas
  agendadas do Claude Code.
- As partes rodam ao mesmo tempo, em PRs separados. Por isso só a parte A escreve no registro: duas sessões
  acrescentando linha no mesmo arquivo dariam conflito entre os PRs. A parte C tem a sua própria lista (a dos
  relatórios tratados).
- **Modelos**: o despachante roda no Sonnet 5.5 e as sessões de trabalho no Opus 5.5. Na primeira rodada as
  três rodaram no Fable 5.2 (herdado de quem as criou), o equivalente a uns US$ 19 a preço de tabela numa noite
  com as duas partes; a troca, no mesmo dia, é para a rotina pesar menos no limite da assinatura.

A primeira rodada do desenho novo foi disparada à mão em 04/12/2026 (manhã), com o pacote `2026-12-04` e o guia
revisado do Xebec: o despachante criou as duas sessões em menos de um minuto, sem pedir confirmação. As duas
fizeram o trabalho e enviaram as branches, mas pararam antes do PR: no contêiner delas (quase duas vezes mais
lento), `apps/server/test/daily-catalog.test.ts` passava de 60 s seguidos e o vitest saía com erro, com todos os
testes passando. O teste foi corrigido (#327) e os PRs #328 (rascunhos) e #329 (Xebec) foram abertos por outra
sessão, a pedido do dono do projeto.

O que falta: conferir a primeira noite sem ninguém disparar (05/12/2026) e medir quanto a rotina consome.

O merge continua com o dono do projeto: a sessão só abre o PR.

## 6. Fase 4: a seção "Sala do Tempo" (fase 1 pronta)

> O plano da seção, com as fases e o que já existe, está em
> [`plano-secao-sala-do-tempo.md`](plano-secao-sala-do-tempo.md). A lista abaixo é o pedido original.

O menu "Bot do Time" vira **"Sala do Tempo"**, a casa do treino do Time:

- Só entra quem tem o perfil Time, e **só o Dev** dá ou tira esse perfil.
- **Jogar contra o Bot do Time** sai da tela principal e vem para cá.
- **Torneio expresso**: contra bots do Time com os decks do meta do momento. O jogador escolhe só o número de
  rodadas; o resto é automático, como num torneio de verdade. A Sala do Tempo de hoje (torneio simulado) sai da
  seção de torneios e vem para cá.
- **Guias**: um cartão por deck, que abre o guia com apresentação visual (cartas, curva, confrontos), e não só texto.
- **Botões do Dev**: gerar o pacote, ver o estado da rotina, revisar os guias.
- Visual: uma sala branca e vazia, a perder de vista, com arte original (nada de material da Toei ou da Bandai além
  das imagens das cartas).

## 7. Limites conhecidos

- O dossiê depende de replays gravados: torneio sem partidas gravadas dá um dossiê vazio para o Líder (a lista média
  e os confrontos continuam valendo).
- Amostra de um torneio é pequena. O guia tem que dizer isso, como os do piloto dizem.
- O extrator ainda não grava as cartas da mão no mulligan (só a faixa de custo), o efeito que originou cada escolha
  de alvo, nem a carta que saiu da Vida ([roadmap](roadmap.md), D6).
- Quanto a rotina consome da assinatura por noite só se sabe medindo nas primeiras execuções. Numa noite com
  trabalho são três sessões (o despachante e uma por parte); numa noite sem nada, só o despachante acorda.
- A rotina depende de uma sessão fixa (o despachante). Se ela for arquivada ou perdida, a tarefa agendada dispara
  no vazio: [como refazer](rotina-do-meta-despachante.md).
