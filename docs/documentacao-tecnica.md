# GumGum Fight — Documentação técnica do produto

> Documento de referência da arquitetura inteira: stacks, estrutura do código, banco de dados, cartas (oficiais e
> não oficiais), partidas, torneios, transmissão ao vivo, infraestrutura e capacidade da VPS. Os números de memória,
> CPU e banda foram **medidos** no pacote de produção (`npm run build:release`) na data abaixo; o modelo de
> capacidade usa esses números como base.
>
> Última revisão: 2026-10-08. Fonte da verdade é sempre o código; os caminhos citados são
> relativos à raiz do repositório.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Stacks e dependências](#2-stacks-e-dependências)
3. [Estrutura do repositório](#3-estrutura-do-repositório)
4. [Motor de regras (`packages/engine`)](#4-motor-de-regras-packagesengine)
5. [Backend (`apps/server`)](#5-backend-appsserver)
6. [Frontend (`apps/web`)](#6-frontend-appsweb)
7. [Banco de dados](#7-banco-de-dados)
8. [Cartas: aquisição e armazenamento](#8-cartas-aquisição-e-armazenamento)
9. [Partidas: o que é gravado, onde e em que formato](#9-partidas-o-que-é-gravado-onde-e-em-que-formato)
10. [Contas, perfis e sessões](#10-contas-perfis-e-sessões)
11. [Multiplayer online e transmissão ao vivo (espectador)](#11-multiplayer-online-e-transmissão-ao-vivo-espectador)
12. [Torneios](#12-torneios)
13. [Infraestrutura: build, CI/CD, VPS](#13-infraestrutura-build-cicd-vps)
14. [Capacidade: memória, CPU e banda (medições)](#14-capacidade-memória-cpu-e-banda-medições)
15. [Quando e como escalar a VPS](#15-quando-e-como-escalar-a-vps)
16. [Riscos e limites conhecidos](#16-riscos-e-limites-conhecidos)
17. [Apêndices](#17-apêndices)

---

## 1. Visão geral

O GumGum Fight é um simulador do **One Piece Card Game** que roda no navegador. O produto tem cinco partes:

| Parte | O que faz | Onde roda |
|---|---|---|
| **Motor de regras** | Aplica as regras do jogo: `applyAction(estado, ação) → novo estado`. Função pura, determinística, sem dependências. | No navegador (partida contra o bot, replays) **e** no servidor (partidas online, verificação de replays). |
| **Backend (API)** | Fastify + SQLite. Cartas, decks, contas, estatísticas, salas online, torneios. Em produção também entrega a interface compilada. | Um único processo Node na VPS, atrás do Nginx. |
| **Frontend** | React + Vite. Menu, construtor de decks, mesa de jogo, espectador, estatísticas, torneios, administração. | Navegador (SPA instalável como PWA: service worker com cache da casca e notificações). |
| **Importador de cartas** | Busca as cartas oficiais e os spoilers numa cadeia de fontes com prioridade (`CARD_SOURCES` / `SPOILER_SOURCES`: optcgapi.com, optcgleaks.com, cardkaizoku.com); normaliza e grava no SQLite. | CLI no servidor + sincronização periódica dentro do próprio processo da API. |
| **Deploy** | GitHub Actions monta um pacote autocontido, envia por SSH, ativa no pm2 com rollback automático. | GitHub + VPS (Hostinger, produção). |

Princípios que explicam várias decisões do código:

- **Zero serviços externos em tempo de execução.** Nada de Postgres, Redis, fila ou CDN própria. O banco é um
  arquivo SQLite aberto pelo SQLite embutido no Node (`node:sqlite`), sem módulo nativo. Imagens das cartas vêm
  direto dos sites de origem (optcgapi / optcgleaks), não passam pela VPS.
- **O servidor é a autoridade nas partidas online.** Ele guarda o estado completo e cada navegador recebe só a
  própria visão. Estatísticas só gravam o que o motor confirma ao refazer o replay.
- **Um processo, uma máquina.** Salas, filas e presença vivem na memória do processo Node. Isso define o caminho de
  escala (seção 15).

---

## 2. Stacks e dependências

### Linguagem e runtime

| Item | Versão | Observação |
|---|---|---|
| TypeScript | `^5.6.3` | `strict`, `target ES2022`, `moduleResolution: Bundler`, `noEmit` (`tsconfig.base.json`). |
| Node.js | **≥ 22.13** (`engines` no `package.json`) | Exigido por `node:sqlite` e `process.loadEnvFile`. A VPS usa Node 22 (NodeSource). |
| npm workspaces | `packages/*`, `apps/*` | Monorepo; o motor é consumido como pacote local `@gumgum/engine` direto do `.ts` (sem build). |

### Motor (`@gumgum/engine`)

Sem dependências de produção. Dev: `vitest ^3`, `tsx ^4.19`.

### Backend (`@gumgum/server`)

| Pacote | Versão | Papel |
|---|---|---|
| `fastify` | `^5.2.0` | HTTP, roteamento, `trustProxy: true` (fica atrás do Nginx). |
| `@fastify/static` | `^8.0.3` | Entrega `apps/web/dist` em produção (`/assets/*` com cache de 1 ano, resto `no-cache`). |
| `node:sqlite` | embutido no Node 22 | Banco SQLite síncrono, `journal_mode = WAL`, `foreign_keys = ON`. |
| `node:crypto` | embutido | Hashes (dono do navegador, sessões, listas), tokens, seeds de 128 bits, verificação RS256 do Google. |
| `tsx` | `^4.19.2` | Executa TS em desenvolvimento (`tsx watch`) e nos scripts. Em produção o servidor é um bundle `esbuild`. |

### Frontend (`@gumgum/web`)

| Pacote | Versão | Papel |
|---|---|---|
| `react`, `react-dom` | `^18.3.1` | UI. Estado só com hooks e dois Contexts (`SettingsProvider`, `AuthProvider`). |
| `vite` + `@vitejs/plugin-react` | `^5.4.11` / `^4.3.4` | Dev server com proxy `/api → 127.0.0.1:3001`; build com hash nos assets. |
| CSS | arquivo único `apps/web/src/styles.css` (~7.300 linhas) | Tema claro/escuro por `data-theme` no `<html>`. Fontes Google (`Bangers`, `Nunito`). |
| Google Identity Services | script `https://accounts.google.com/gsi/client` | Botão de login (carregado sob demanda). |

Não há roteador (react-router), gerenciador de estado nem biblioteca de componentes. O PWA é o
`manifest.webmanifest` (ícones, `display: standalone`) mais um service worker escrito à mão (`/sw.js`, sem Workbox; ver
[PWA](#pwa-instalação-tela-acesa-e-notificações)).

### Ferramentas de build, teste e deploy

| Ferramenta | Uso |
|---|---|
| `esbuild ^0.24` | Empacota `apps/server/src/{index,import-cards,seed-cli}.ts` em `release/server/*.mjs` (ESM, `--platform=node --target=node22`). |
| `vitest ^3` | Testes do motor (46 arquivos, ~440 casos, inclui simulações bot x bot) e do servidor (9 arquivos: API, auth, decks, online, spoilers, stats, torneios…). |
| `@playwright/test 1.63.0` | Testes de ponta a ponta no navegador (`e2e/`, `npm run e2e`): Chromium e WebKit (Safari do iPhone). |
| `concurrently`, `wait-on` | `npm run dev` sobe API e Vite; o Vite só sobe quando `/api/health` responde. |
| GitHub Actions | `.github/workflows/ci-deploy.yml`: typecheck, testes, build, smoke test do pacote, deploy por SSH. |
| pm2 | Mantém o processo no ar (`deploy/ecosystem.config.cjs`, modo `fork`, 1 instância, `max_memory_restart: 400M`). |
| Nginx + certbot | Proxy reverso, TLS (Let's Encrypt), gzip. |
| ufw, fail2ban, cron + `sqlite3` | Firewall (22/80/443), proteção do SSH, backup diário do banco. |
| systemd (`nginx.service.d`, `gumgum-watchdog.timer`) | Nginx tenta subir de novo a cada 10 s se falhar; watchdog por minuto reinicia o Nginx se `/api/health` parar de responder com o app no ar. |

---

## 3. Estrutura do repositório

```
gumgumfight/
├── package.json                 workspaces, scripts (dev, test, typecheck, build:release, cards:import, db:seed)
├── tsconfig.base.json
├── packages/engine/             motor de regras (TS puro)
│   ├── src/engine/              createGame, applyAction: o motor, um módulo por etapa (index.ts lista todos e reexporta a API)
│   │   ├── setup, apply, cancel, turn        criação e preparação, ações, cancelar a ação, fluxo de turno
│   │   ├── stack, triggers, battle           pilha de resolução, efeitos disparados (CR 8-6), batalha e dano
│   │   ├── effects, exec-step, costs         um passo de efeito por vez, o começo e o despacho de cada passo (execStep), custos
│   │   ├── steps/                            o que cada passo de efeito faz, por família: power, field, don, hand, deck, life, play, choice
│   │   ├── removal, zones, defeat, manual    K.O. e substituição, zonas/DON!!/Vida, derrota, ferramentas manuais
│   │   └── queries, conditions, options, table, messages, constants   consultas (custo, poder, filtros), condições, o que dá para fazer, quem é o oponente, textos, limites
│   ├── src/types.ts             CardData, GameState, Action, Pending, Frame, DSL de efeitos (1.400 linhas)
│   ├── src/actions.ts           legalActions, actingPlayer
│   ├── src/view.ts              viewFor (visão por jogador/espectador), apelidos, actionFromView
│   ├── src/rng.ts               mulberry32 (32 bits) e sfc32 (128 bits)
│   ├── src/replay.ts            REPLAY_VERSION, upgrade de replays antigos
│   ├── src/clip.ts              trecho do replay em vídeo/GIF: clipFrames (quadros só com o público), highlightedCard
│   ├── src/deck.ts              validateDeck, parse/format de listas
│   ├── src/handtest.ts          mão de teste do construtor: sorteio, mulligan e chances exatas (hipergeométrica)
│   ├── src/suggest.ts           sugestões de cartas do construtor: compara o deck com os números do Líder (lift, Deck médio)
│   ├── src/formats.ts           Standard / Extra Grand Battle / All Blue, banidas, rotação
│   ├── src/errata.ts, source-fixes.ts   correções de dados (errata oficial / erros da optcgapi)
│   ├── src/cards/parser.ts      texto da carta → habilidades (DSL) (3.180 linhas)
│   ├── src/cards/scripts.ts     scripts escritos à mão (62 cartas, prioridade sobre o parser)
│   ├── src/i18n/pt.ts, render.ts   tradução automática para português
│   ├── src/bot/simple.ts        bot heurístico (nível fácil)
│   ├── src/bot/evaluate.ts      função de avaliação do bot com busca
│   ├── src/bot/planner.ts       bot com busca (níveis normal e difícil)
│   ├── src/bot/personality.ts   estilos do bot (agressivo, controle, conservador): pesos e limiares
│   ├── src/bot/analysis.ts      análise da partida: cada decisão do replay contra a melhor jogada do bot
│   ├── src/bot/handguess.ts     a mão provável do oponente: deck provável do Líder dele − o que já saiu (D2)
│   ├── scripts/simulate*.ts     simulações bot x bot na linha de comando
│   └── test/                    46 arquivos de teste + fixtures
├── apps/server/                 API Fastify
│   ├── src/index.ts             entrypoint: abre o banco, seed, agenda sync de spoilers, listen
│   ├── src/app.ts               buildApp: rotas de cartas, decks, coverage, static; registra os módulos
│   ├── src/card-gaps.ts         lacunas do leitor para o Dev (diagnóstico, ranking das frases, cartas novas com ⚙)
│   ├── src/card-engine-texts.ts texto para o motor (Dev): prévia, gravar, apagar, histórico
│   ├── src/db.ts                schema SQLite (migrações idempotentes) e acesso a cards/decks/live_matches
│   ├── src/config.ts, env.ts, paths.ts   variáveis de ambiente e caminhos
│   ├── src/optcgapi.ts          mapeamento da optcgapi → CardData
│   ├── src/card-import.ts, import-cards.ts   CLI de importação
│   ├── src/card-sources/                     cadeia de fontes (optcgapi, punkrecords, optcgleaks, cardkaizoku) e resolução por carta
│   ├── src/card-cdn/                         CDN própria das imagens (Cloudflare R2, SigV4 sem SDK), index.json e
│   │                                         imagens oficiais da Bandai (official.ts: listas EN, Ásia e JP)
│   ├── src/spoiler-feed.ts, spoiler-sync.ts  optcgleaks + troca por cartas oficiais
│   ├── src/official-cards.ts, check-official.ts, check-translations.ts  scripts de conferência
│   ├── src/seed.ts, seed-cli.ts  decks prontos, cartas provisórias, traduções
│   ├── src/present.ts           ApiCard: i18n e remoção de imagens
│   ├── src/auth/                google.ts (JWKS/RS256), store.ts (users, sessions, roles), routes.ts
│   ├── src/partners/            API para parceiros: store.ts (api_tokens, oauth_clients, oauth_codes), tokens.ts (middleware Bearer, /api/tokens), oauth.ts, webhook.ts, matches.ts
│   ├── src/oauth-client-cli.ts  cadastro dos clientes OAuth (npm run oauth:client)
│   ├── src/decisions/           extrator de decisões dos replays (extract.ts), ajuste de pesos por imitação (tune.ts);
│   │                            CLIs decisions-cli.ts e decisions-tune-cli.ts (npm run decisions, decisions:tune)
│   ├── src/meta/                rotina do meta: pack.ts (pacote semanal), dossier.ts (dossiê por Líder), lists.ts (lista média,
│   │                            Counter), store.ts (meta_packs), schedule.ts (agenda e processo à parte), reviews.ts
│   │                            (rascunhos de guia em data/decks/meta/drafts e a revisão do Dev, guide_reviews), routes.ts,
│   │                            bench.ts (medição no auto-jogo); CLIs meta-pack-cli.ts e meta-bench-cli.ts (npm run
│   │                            meta:pack, meta:bench)
│   ├── src/regua/               régua do bot (D17): core.ts (versão do bot, quartetos pareados), stats.ts (intervalo e
│   │                            teste sequencial), run.ts (a série e o resultado em texto); CLI bot-regua-cli.ts
│   │                            (npm run bot:regua, um processo por núcleo)
│   ├── src/online/              room.ts (uma partida + relógio + mesa atrasada), lobby.ts (salas, filas, presença), routes.ts (HTTP + SSE), hands-delay.ts (atraso de quem vê as mãos)
│   ├── src/stats/               catalog.ts (tiers, Elo), derive.ts (refaz replay), store.ts (SQL), routes.ts,
│   │                            global.ts e global-routes.ts (meta global: TCG Matchmaking pela OPTCG Logpose API)
│   │                            handguess.ts (o deck provável de cada Líder para o bot deduzir a mão do oponente, D2)
│   ├── src/profiles/            perfil público do jogador: store.ts (SQL, regras do replay), routes.ts
│   ├── src/tournaments/         pairing.ts (suíço, chave), store.ts (SQL), chat.ts (chat do lobby), routes.ts
│   ├── src/push/                webpush.ts (VAPID + RFC 8291), store.ts (SQL), messages.ts (textos), routes.ts (Notifier)
│   ├── src/friends/             store.ts (código de amigo e amizades), routes.ts (lista, pedidos, status online e convite para sala privada ou mesa do Yonko)
│   ├── src/crews/               store.ts (bandos, passagens e a mini logo em memória), routes.ts (lista, criar, entrar, capitão, logo)
│   ├── src/leagues/             store.ts (liga, regras, torneios, ajustes, resultado final e troféus, SQL), points.ts (a classificação refeita dos fatos gravados), clock.ts (avisos e congelamento do fim), weekly.ts (torneio da semana), routes.ts
│   ├── src/monitor/             store.ts (erros agrupados e horas dos canais SSE, SQL), sse.ts (SseMetrics), routes.ts (onError, relato do navegador, painel)
│   └── test/                    9 arquivos de teste + fixtures da optcgapi/optcgleaks
├── apps/web/                    React + Vite
│   ├── src/App.tsx              seleção de tela (useState<Screen>, sem roteador)
│   ├── src/pageTurn.ts, screenTurn.ts   a dobra da virada de página (a conta e o desenho) e a tela virando como página
│   ├── src/api.ts               todos os fetches, header x-deck-owner, URLs de SSE
│   ├── src/auth.tsx, settings.tsx   contexts (login; configurações, inclusive o idioma `locale`)
│   ├── src/i18n/                idiomas da interface: index.ts (t/useT, plural), pt-BR.ts (chaves), en.ts, es.ts, ja.ts, fr.ts, de.ts, format.ts
│   ├── src/components/Flags.tsx bandeiras SVG do seletor de idioma
│   ├── src/audio.ts             efeitos e música (Web Audio); src/assets/audio/ com os MP3 e CREDITS.md
│   ├── src/game/useMatchAudio.ts   sons derivados das mudanças de estado da partida
│   ├── src/game/useGame.ts      partida local (motor + bot no navegador, undo, replay)
│   ├── src/clip/                trecho do replay (F2): draw.ts (quadro 1080 × 1920 em canvas), gif.ts (GIF sem
│   │                            dependências), record.ts (MediaRecorder MP4/WebM e GIF), plan.ts (tempos e limite)
│   ├── src/game/botWorker.ts    Web Worker do bot (botClient.ts pede a jogada; botMove.ts é a conta, também usada sem worker)
│   ├── src/game/analysisWorker.ts  Web Worker da análise da partida (useReplayAnalysis.ts pede; analysis.ts é a conta)
│   ├── src/game/preloadImages.ts   baixa antes, com o navegador ocioso, as imagens das cartas já visíveis
│   ├── src/hooks/useBoardSize.ts   mede a coluna da mesa (--bw/--bh, data-landscape/data-narrow) no lugar da container query
│   ├── src/game/useOnlineGame.ts   canal SSE, reconexão, fila de ações
│   ├── src/pwa.ts               service worker, convite de instalação, Wake Lock, inscrição nas notificações
│   ├── src/service-worker.js    fonte do /sw.js (o plugin em vite.config.ts preenche versão e arquivos)
│   ├── src/components/          Menu, DeckBuilder, GameScreen (as telas da partida: bot, online, replay, assistir, lição), table/ (a mesa: Table.tsx e os hooks e componentes dela), Board, Watch, Tournaments, Stats, Admin…
│   └── public/                  manifest, ícones, marca
├── data/
│   ├── cards/*.json             34 arquivos de cartas provisórias (750 cartas; ST01–ST36 parciais, OP01, OP02)
│   ├── decks/*.json             36 decks prontos (um por starter deck)
│   ├── spoilers/*.json                 coleções futuras e promos anunciadas (feed pela cadeia SPOILER_SOURCES)
│   ├── translations/pt.json     traduções revisadas (hoje vazio)
│   └── card-types.json          172 tipos conhecidos (para separar "Heart Pirates Supernovas")
├── deploy/                      bootstrap-hostinger.sh, setup-vm.sh, remote-deploy.sh, ecosystem.config.cjs, HOSTINGER.md
├── e2e/                         testes de ponta a ponta (Playwright): playwright.config.ts, serve.ts (servidor com banco
│                                temporário), support/ (textos pela chave do pt-BR, fixture de erros e de mais jogadores,
│                                contas de teste e spoilers novos no banco temporário, passos comuns, da fila online e do torneio),
│                                *.spec.ts (bot, boosters, fila online, torneio)
├── scripts/build-release.sh     monta release/
├── docs/rules/                  base de regras (CR v1.2.1), interações, divergências do motor, mapeamento da DSL
└── .github/workflows/ci-deploy.yml
```

Tamanho do código (linhas, sem testes): motor ≈ 14.400, servidor ≈ 5.600, web ≈ 12.400 (mais 7.300 de CSS).

---

## 4. Motor de regras (`packages/engine`)

### Modelo

- **Estado** (`GameState`, `types.ts:1200`): JSON puro, sem classes. Campos principais: `turn`, `firstPlayer`,
  `activePlayer`, `phase` (`mulligan | main | gameover`), `players` (dois; até quatro na mesa de Yonko: líder, personagens, stage, mão, deck, lixo,
  Vida, DON!! ativos/virados/no deck), `cards` (instâncias `uid → {cardId, owner}`), `defs` (definições das cartas
  usadas), `stack` (frames de efeito/batalha/dano), `pending` (decisão esperada: alvo, bloqueio, counter, carta de
  Vida, confirmação, opção, mulligan, quem começa), `modifiers`, `log`, `winner`, `winReason`, `actionCount`,
  `rng`/`rng128`.
- **`createGame(config)`** (`engine/setup.ts`): recebe `seed` (32 bits) ou `seed128` (4 inteiros), `players` (nome, deck,
  `isBot`), `cards: CardData[]`, `firstPlayer?`, `chooseFirst?`, `legacySetup?`. Embaralha com Fisher–Yates.
- **`applyAction(prev, action)`** (`engine/apply.ts`): clona o estado (sem clonar `defs`), aplica e devolve o novo;
  lança `IllegalActionError`. Nunca muda `prev`, então uma ação recusada não deixa rastro.
- **`legalActions(state, player)`** e **`actingPlayer(state)`** (`actions.ts`): usadas pela UI, pelo bot e pelo servidor.
- **Ações** (18 tipos): `mulligan`, `playCard`, `attachDon`, `detachDon`, `cancel`, `activate`, `attack`, `endTurn`,
  `choose`, `answer`, `counter`, `pass`, `option`, `concede`, `timeout` (só o servidor), `manual`/`manualDone`
  (`manual` só nos testes; recusada quando vem do jogador online) e `judge` (correção do Judge no modo manual de
  torneio: a mesma `ManualOp` de `manual`, pelo lado de `player`, fora da vez e com qualquer pendência, sem o
  `manualAllowed`; loga `log.judgeIntervention` com o nome `by` e apaga o `cancel`/`checkpoint` da jogada em andamento.
  Só o servidor a cria, pela rota do Judge; seção 12).
- **Determinismo**: o RNG vive dentro do estado. `mulberry32` (32 bits) nas partidas locais; `sfc32` (128 bits,
  seed do `crypto`) nas online, porque 32 bits poderiam ser descobertos por força bruta a partir da mão inicial.
- **Replays**: `REPLAY_VERSION = 17`; `upgradeReplayActions` insere respostas implícitas de versões antigas. Não há
  "verificador" no motor: verificar um replay é refazer a partida com `createGame` + `applyAction`. `ReplayCursor`
  navega por um replay (avançar, voltar, pular para a ação N): guarda o estado a cada 20 ações e refaz a partir do
  mais próximo; uma ação que o motor recusa encurta o replay (`failed`).

### Efeitos das cartas

1. `fixCard` aplica `SOURCE_FIXES` (117 correções de nome/tipo da optcgapi) e `ERRATA` (13 erratas oficiais).
2. Se existe script em `CARD_SCRIPTS[id]` (`cards/scripts.ts`, 62 cartas ST01–ST05), ele vale.
3. Senão `parseCard` (`cards/parser.ts`) traduz o texto em inglês para a DSL (`Ability { timing, steps: EffectStep[] }`,
   ~130 variantes de `EffectStep`). Uma linha só é automática se for entendida **por inteiro**.
4. `automationStatus(card)` ∈ `scripted | vanilla | auto | partial | manual`. `partial` e `manual` são as cartas com ⚙:
   jogáveis, mas o efeito pausa o jogo e segue sem aplicar; proibidas na ranqueada.
5. `diagnoseCard(card)` (ferramentas de Dev): para cada linha de `effectLines` e o [Trigger], se o leitor entendeu e,
   se não, `stage` (a parte do leitor que recusou: `clause`, `condition`, `search`, `cost`, `static`, `header`,
   `timing`, `keyword`, `empty`, `unknown`), `fragment` (o primeiro trecho recusado, de `diagnoseLine`/`diagnoseTrigger`)
   e `pattern` (`gapPattern`: números, nomes, tipos, atributos e cores trocados por marcadores, para juntar frases
   iguais de cartas diferentes). As linhas recusadas são as mesmas de `parseCard(card).unparsed` (teste em
   `diagnose.test.ts`).
6. **Texto para o motor** (`CardData.engineText = { text, trigger? }`, escrito pelo Dev): `forEngine(card)` troca
   `text`/`trigger` por ele antes de ler; `buildCardDef`, `automationStatus` e `diagnoseCard` usam `forEngine`, e o
   `CardDef` continua com o texto oficial (é o exibido). Sem `trigger` no texto para o motor, o leitor não vê [Trigger].
   O servidor põe o campo nas cartas em `listCards`/`getCards` (junção com `card_engine_texts`) só enquanto o hash do
   texto oficial for o de quando foi escrito; a tradução em português sai do texto para o motor.

### Visão por jogador (`view.ts`)

`viewFor(state, viewer, aliases, extra?)` devolve um `GameState` com: cartas fora de vista como `?`/`~` (com handle
de posição `~dono:zona:índice`), `defs` só das cartas visíveis, das reveladas ou citadas pelo nome no histórico (como
esse jogador o lê) e das do próprio deck, `seed`/`rng` zerados, `rng128`
e `checkpoint` removidos, passos de efeito do oponente esvaziados, `pending` do oponente sem opções, `log.secret` só
para o dono. Só o próprio jogador recebe `players[viewer].unseen`: a composição (id → quantidade) do que ele não vê
do próprio deck e da Vida virada para baixo (a lista dele menos o que está à vista), que o bot usa para sortear o
deck ao simular efeitos que leem o topo.
`viewer = null` é o espectador (nada de mão). Os uids reais (`c1, c2…`) seguem a ordem do deck, por isso o servidor
troca cada um por um apelido aleatório (`createAliases`, HMAC-SHA256 com salt da sala). `actionFromView` traduz de
volta a ação feita sobre a visão.

### Cenários e Sandbox de regras (`scenario.ts`, `sandbox.ts`)

`createScenario(config, spec)` monta uma partida já em andamento: cria a partida normalmente (decks, mulligans) e
redistribui as cartas do deck de cada jogador entre mão, Personagens, Stage, Vida, lixo e topo do deck, com os DON!!
somando o deck de DON!! do Líder. Serve às lições do tutorial e ao Sandbox de regras.

O Sandbox usa uma `SandboxSpec` (turno, de quem é a vez e, por lado, o Líder e as áreas do cenário):

- `parseSandboxSpec(raw)` lê a mesa vinda de fora (o JSON do link): só a forma e os limites (`SANDBOX_LIMITS`), e
  devolve a forma compacta, sem os valores padrão. `null` se não for uma mesa.
- `sandboxIssues(spec, cards)` lista o que impede a mesa (códigos `turn`, `leader`, `unknownCard`,
  `leaderOutOfPlace`, `notCharacter`, `notStage`, `tooManyCharacters`, `tooManyCards`, `tooManyDon`, `life`). O texto
  de cada código fica na interface (`sandbox.issue.*`).
- `sandboxDeck(side, cards)` monta o deck de 50 de um lado: as cartas citadas e cópias delas em rodízio (sem nenhuma,
  um Personagem da cor do Líder). Não segue as regras de construção: é só o estoque do `createScenario`.
- `sandboxConfig(spec, cards, names, seed)` dá a `GameConfig` (os dois lados humanos, só as cartas usadas) e
  `createSandbox(spec, config)` a mesa na Main Phase do jogador ativo.
- `replayTurnStarts(initial, actions)` refaz um replay (o roteiro já convertido) e devolve o começo de cada turno: o
  primeiro estado em que o jogador do turno age livre na Main Phase (depois da compra, dos DON!! e dos efeitos de
  começo de turno). Para na primeira ação que o motor recusar.
- `sandboxFromState(state)` transforma esse estado numa `SandboxSpec`: as áreas de cada lado, a Vida exata, o deck
  inteiro na ordem (em `deckTop`, então as compras seguintes são as da partida) e os DON!!. `lingering` avisa que
  havia efeitos em andamento que a mesa não descreve (modificadores com duração, "uma vez por turno" já usado,
  restrições, Vida virada para cima, turno extra…). Por isso `SANDBOX_LIMITS.zone` é o tamanho do deck (50).

A partida do Sandbox roda só no navegador (`useGame` no modo `sandbox`) e não é gravada: não decide resultado nem
recompensa, e a pessoa vê as duas mãos de propósito (joga os dois lados).

### Desafio do dia (`challenge.ts`)

`ChallengeSpec` descreve um desafio: o objetivo (`lethal`: o jogador 0 vence antes de passar a vez; `survive`: chega
vivo ao próprio turno), os decks, a semente, a mesa (`ScenarioSpec` de `scenario.ts`) e, no `survive`, o roteiro de
ataques do oponente. O oponente não sorteia nem usa o bot: na defesa, bloqueia e usa o Counter dos Personagens da mão
(do maior para o menor) só quando isso segura um ataque ao Líder dele; no ataque, faz o primeiro ataque do roteiro que
ainda é legal e então passa a vez. `defense` liga mais duas coisas no letal: `eventCounters` (os Eventos [Counter] que
dão poder, pelo valor de `eventCounterPower`, pagando os DON!! ativos; no empate, Personagem antes de Evento) e
`triggers` (ativa o [Trigger] das cartas de Vida). Com uma delas ligada, as escolhas dos efeitos do oponente seguem
`effectChoice`: alvo de ajuda é a carta atacada (senão o Líder), alvo de dano é o atacante (senão o Personagem mais
forte de quem resolve), descarte só o mínimo, custo opcional pago, a primeira opção nas opções. Uma jogada do oponente
que o motor recusar vira a resposta passiva. Assim a mesma lista de jogadas sempre dá o mesmo resultado. `intro` (o
enunciado livre por idioma) o motor não lê.
`runChallenge(início, spec, ações, traduzir)` aplica as jogadas do jogador (só as de jogo: nada de ferramentas manuais
ou desistência), com as do oponente entre elas, e para no fim do desafio ou na primeira jogada recusada.
`resolveMove`/`playMoves` jogam uma solução escrita por número de carta (usadas nos testes do catálogo); com duas
cópias da mesma carta na mesa, vale a que pode fazer a jogada, e `'ST04-011#2'` numa escolha é a segunda cópia.
`revealLife` abre a Vida de quem apanha no turno do desafio (a do oponente no letal, a de quem resolve no
"sobreviva"): `buildChallenge` a põe em `lifeFaceUp`, porque a carta que sai vai para a mão e conta como Counter.
`hint` e `explain` (dica e explicação por idioma) o motor não lê.

O analisador (`challenge-solver.ts`, `analyzeChallenge`) joga todas as linhas de quem resolve, com o oponente
respondendo pelas regras do desafio, e guarda cada mesa visitada (a chave é a mesa sem o histórico, em dois números de
32 bits). Devolve as decisões da linha mais curta (`steps`), as armadilhas no caminho (`traps`), a chance de resolver
ao acaso (`luck`), as soluções de fato diferentes (`plans`: conjuntos de jogadas sem contar DON!! nem a ordem, até
`PLAN_CAP`), a linha mais curta e o nível pela régua (`measuredLevel`). Duas podas tiram o que ninguém faria: DON!!
numa carta virada, e DON!! numa carta seguido de outra coisa que não seja mais DON!! nela ou a jogada dela (pôr o DON!!
antes da hora não ganha nada, e assim a ordem de espalhar os DON!! não multiplica as linhas). A busca é um gerador:
`analyzeChallenge` roda de uma vez, e `analyzeChallengeAsync` roda em fatias de 12 ms cedendo a vez, com tempo máximo,
para o servidor medir um desafio sem parar de atender as partidas. Passou do limite de mesas ou de tempo, a medida
sai com `complete: false` e sem nível.

No servidor (`apps/server/src/daily/`), a fila (`challenges.ts`, `allChallenges`) é o catálogo em código
(`catalog.ts`, com a solução e uma linha errada escritas por número de carta) seguido dos desafios montados na
Administração (tabela `daily_challenges`). O editor (`DailyEditor.tsx`) monta o `ChallengeSpec` no navegador
(`game/dailyEditor.ts`), joga na mesa com `runChallenge` (o oponente responde como no servidor) e manda a solução e a
linha errada como ações com os uids reais; `verifyChallenge` congela as listas dos dois decks, recusa cartas ⚙ na mesa
sem `allowManual`, monta a mesa com as cartas do servidor e exige que a solução resolva e a linha errada falhe. As
soluções nunca saem do servidor. Os textos do catálogo (enunciado, dica e explicação nos seis idiomas) ficam em
`catalog-texts.ts` e entram em `allChallenges`, que também aplica o nível corrigido e a aposentadoria marcados na
Administração (`daily_queue.level` e `retired`; `baseLevel` guarda o nível com que o desafio foi escrito).

A dica e a explicação só saem do servidor na hora certa (`unlocked`, em `routes.ts`): a dica para quem a pediu em
`POST /api/daily/hint` (só depois de uma tentativa terminada sem resolver; marca `daily_results.hinted`) ou já
resolveu, e a explicação para quem resolveu. O cartão da home (`brief`) nunca leva nenhuma das duas.

A ordem da fila (`store.ts`, `queueOrder`): primeiro os que ainda não saíram, na ordem manual (`daily_queue.position`)
e, sem ela, na da lista; depois os que já saíram, do mais antigo para o mais recente. Os que têm data fixa por vir ficam
fora, e os aposentados também (a não ser que só sobrem eles). `publish` usa o desafio fixado no dia, se houver, e
senão `pickForLevel`: o primeiro da fila no nível que o ritmo da semana pede (`WEEK_LEVELS`, `weekRhythm`: segunda e
terça Fácil, quarta a sexta Médio, sábado e domingo Difícil) ou, sem nenhum desse nível, o primeiro da fila.
Antes de publicar, a rota confere o desafio da vez (`stillSolves`, em `challenges.ts`): monta a mesa com as cartas do
servidor e joga a solução guardada; o que não resolve é pulado, com um aviso no log, e sai o seguinte.
`forecast` repete a mesma conta dia a dia para a Administração ver os próximos 60 dias. `challengeStats` soma os
números de cada desafio em todos os dias em que saiu, e `calibrate` diz o nível que eles indicam (a parte dos
jogadores que resolve de primeira: 60% ou mais é Fácil, menos de 25% é Difícil) a partir de `STATS_MIN_PLAYERS`.
A visão vai com apelidos de carta (HMAC com o segredo `daily` e o dia), e as jogadas voltam
traduzidas por `actionFromView`; com `revealHand`, a mão inicial do oponente entra como cartas visíveis (`extra`), e
com `revealLife` no letal a Vida inicial dele também (continua à vista depois de ir para a mão). A
cada pedido o servidor refaz a tentativa inteira a partir da mesa montada (guardada na memória por 10 minutos).

### Formatos (`formats.ts`)

`standard`, `egb` e `allblue` (`FormatId`: os que têm fila e selo no deck) e `free`, o Livre (`PlayFormat`: só
torneios, salas privadas e treino contra o bot), em que `cardLegality`/`formatIssues` aceitam tudo. `standard` e `egb`
são os oficiais (`OFFICIAL_FORMATS`): só eles têm ranqueada (`hasRanked`) e estatísticas. O `allblue` é o All Blue,
formato da comunidade: valem C, UC, R e promo (`ALL_BLUE_RARITIES`, lidas com `rarityCode`) e qualquer Líder; as
banidas, os pares e a rotação da Bandai não se aplicam (lista própria `ALL_BLUE_BANNED`, vazia). Como a regra depende
da raridade, `cardLegality(id, formato, agora, carta)` e `formatIssues(deck, formato, agora, catálogo)` recebem as
cartas, e carta sem raridade conhecida não vale (`rules.rarityUnknown`). Os decks prontos do All Blue
(`data/decks/allblue`) entram no banco com `deck_group = 'allblue'`. `PlayMode` =
formato + `spoilers` (`playMode` liga os spoilers no Livre); `countsInStats` diz se a partida entra nas estatísticas
(só Standard e EGB puros, sem spoilers). Banidas dos formatos oficiais (6 cartas, uma com `since: 2026-10-12`), 3 pares proibidos, rotação
do bloco ① em Standard (`/^(OP0[1-4]|ST0[1-9])-/`, exceto 20 ids). `validateDeck` confere 50 cartas, 4 cópias, cor do Líder e
regras especiais do Líder.

### Selado (`sealed.ts`)

Modo limitado (Pré-release): `openBoosters(cartas da coleção, seed, 6)` sorteia os boosters com o RNG do motor (seed de
32 bits ou as 4 palavras do sfc32) pelo `BoosterModel` da coleção (`boosterModelOf`: `BOOSTER_MODELS.early` para OP01 a
OP03, `.extra` para EB, `.main` para o resto): vagas fixas de C, UC e R, uma vaga de destaque (SR ou SEC com as chances de
`hits`, senão R) e o Líder no lugar de uma comum (`leaderChance`; com `leaderTakesHit`, Líder e destaque são fatias do
mesmo sorteio e não saem juntos; `leaderChancePerLeader` limita a chance nas coleções com poucos Líderes). Todo modelo dá
12 cartas (`boosterSize`), e `boosterOdds` devolve as chances que a tela mostra (`pack`, em `/api/sealed/sets`).
`boosterReady(cartas, modelo)` diz se a coleção está completa no banco; `validateLimitedDeck(deck, catálogo, cartas abertas)` confere
40 cartas (`LIMITED_DECK_SIZE`), Líder que saiu ou o de 6 cores, e nenhuma carta além das cópias abertas, sem cor e sem
limite de cópias; `autoBuildLimited` monta um deck por nota e curva de custo (o "Montar sozinho" e o deck do bot).
`createGame` aceita deck de 50 ou de 40. O formato da partida é `sealed` (`PlayFormat`, fora de `isPlayFormat`: só as
rotas do Selado o criam), com `PlayMode.sealedSet`; nele `cardLegality`/`formatIssues` aceitam tudo. O Líder de 6 cores
(`SEALED_LEADER_ID`) tem `CardDef.wild` (qualquer nome, tipo e atributo em `hasName`/`hasType`/`hasAttribute`, e também em
`typeIncludes`/`nameIncludes`, as condições "type includes"/"name includes") e é
`eventOnly` nos formatos de deck construído. No servidor (`sealed/store.ts`, `sealed/routes.ts`), a tabela
`sealed_pools` guarda dono, coleção, seed, boosters, deck e placar; nas salas, o `deckId` de um assento do Selado é
`sealed:<id>` e o deck é conferido contra as cartas abertas (`sealedDeckFor`, em `online/routes.ts`). **Pack Rush**
(`kind = 'rush'`): `openMixedBoosters` sorteia a coleção de cada booster entre as escolhidas, `rushKey` dá a chave
("OP01+OP05", gravada em `set_code` e usada como `sealedSet` da sala); `pack_sets` guarda a coleção de cada booster.
O Líder segue `poolRules` (`sealed/store.ts`): `LimitedRules.leaders = 'any'` (qualquer Líder do jogo; `anyLeaderAllowed`:
os de spoiler, só das coleções da chave) vale só nos drafts em que os boosters não trazem Líder, o Draft de Pack Rush
(`openDraftBoosters` com mais de uma coleção) e o Draft Cubo. No Selado, de uma coleção ou Pack Rush, e no Draft de uma
coleção, o Líder é um dos que saíram ou o de 6 cores, que vale em todos.

A busca e os filtros de cartas são um componente só (`apps/web/src/components/CardFilterBar.tsx`), usado no construtor
de decks e na montagem do Selado: `CardFilterBar` (a barra, com o painel de atalhos), `CardFilters` (o estado, guardado
por quem usa), `matchesCardFilters` (cores, categoria, custo, raridade, coleção e a busca de `cardSearch.ts`) e `useSearchAliases`
(nomes de cores e categorias no idioma em vigor). A raridade é comparada pelo código curto do motor (`rarityCode`:
"PR" e "P" são promo); o seletor mostra só as raridades que existem entre as cartas (`cardRarities`), sem o Líder,
e some quando há menos de duas (na escolha do Líder do construtor, por exemplo). O construtor acrescenta as caixas dele como `children`.

### Draft (`draft.ts`)

`openDraftBoosters` abre os boosters de todos os lugares (`DRAFT_SEATS = 8`, `DRAFT_ROUNDS = 4`; no Pack Rush, uma
coleção sorteada por rodada, igual para o pod). `DraftState` é o rodízio puro: cada lugar tem uma fila de boosters;
`draftPick` tira a carta do booster da frente e o põe na fila do vizinho (`draftPassTo`: o sentido inverte a cada
rodada), e a rodada seguinte abre quando todos os boosters acabam. `draftChoice` é a escolha dos bots e a automática
(`limitedScore` + bônus de raridade + acaso do RNG do motor; só um Líder). `draftPickSeconds(n) = 10 + 3n`.

No servidor, `DraftPods` (`draft/pods.ts`) guarda os pods em memória e em `draft_pods` (estado inteiro em JSON, para
voltar depois de um deploy com prazos novos). `advance` faz os bots e os lugares ausentes escolherem e dá prazo a quem
recebeu booster; `tick` (a cada segundo) escolhe por quem deixou o prazo acabar. Um lugar vira `away` depois de
`AWAY_AFTER_TIMEOUTS` prazos seguidos só se a pessoa não consulta o pod há `AWAY_UNSEEN_MS`; `touch` (toda consulta)
desfaz. `view` devolve a cada jogador só o booster da frente da própria fila. No fim, `finish` cria uma linha de
`sealed_pools` por pessoa (`kind = 'draft'`, `pod_id`, as escolhas por rodada no lugar dos boosters) e monta os decks
dos bots (`autoBuildLimited`), que ficam no pod para o treino (`podBotDecks`). Nas salas, `PlayMode.sealedPod` leva o
id do pod: `sealedDeckFor` só aceita deck com o mesmo `pod_id` (`sealedRoomIsDraft` / `sealedRoomNotDraft`).

### Draft Cubo (`cube.ts`)

O Cubo usa o lugar da coleção nos modos limitados com uma chave própria: `cubeKey('T1')` = `"CUBE:T1"` (`isCube`,
em `formats.ts`), que vai em `draft_pods`, `sealed_pools.set_code` e `PlayMode.sealedSet`. `openCubeBoosters` embaralha
a lista e a reparte (`packs[rodada][assento]`, o formato de `openDraftBoosters`), então nenhuma carta se repete no
pod; `cubeCardsNeeded(8, 4)` = 384. `pickCube(uso, cartas, formato)` escolhe a lista: por cor, o mínimo de cada faixa
de custo, depois as de maior uso dentro dos tetos (`DEFAULT_CUBE_SHAPE`: 70 por cor, 14 Eventos, 2 Stages), e os
tetos cedem se a cor não tem cartas usadas o bastante. `cubeEligible` deixa de fora Líder e carta com `needsManual`.
Em `draftChoice`, o quinto argumento (`usage`) troca o bônus de raridade pelo uso da carta.

No servidor, `draft/cubes.ts` lê `data/cubes/*.json` (`CubeFile`), fica com as cartas que o banco tem e que são
`cubeEligible`, e descarta o Cubo que não dá um pod (`cubes`, memo de 1 minuto; `currentCube` = `publishedAt` mais
recente; `setCubeDir` para os testes). `DraftPods.create(..., { cube: true })` abre o pod com a chave do Cubo em uso;
`begin` sorteia com `openCubeBoosters`; `poolRules` devolve `{ leaders: 'any', sets: [] }` para chave de Cubo, e
`botDeck` sem bots do pod tira 48 cartas do Cubo. A lista é gerada por `cube-cli.ts` (`npm run cube:build`), com
`draft/cube-source.ts`: `listTournaments` e `tournamentDecks` (API do Limitless, cache em disco só com as cartas de
cada deck, cabeçalho `ratelimit` respeitado), `sampleTournaments` (os maiores de cada trimestre) e `usageByCard`
(fração de decks por trimestre; a nota é a média dos `USAGE_BEST_QUARTERS` melhores).

### Mesa com mais de dois jogadores (Yonko)

O motor, a mesa local e a mesa online (fases 1 a 3 de `docs/plano-modos-de-jogo.md`, seção 4; o servidor está em
"Mesas do Yonko", na seção 11): replay, espectador e o bot com busca continuam de dois jogadores. As regras são as do manual do formato, resumidas em `docs/regras-yonko.md`, que traz também o que
é interpretação nossa. `createGame` aceita de 2 a `MAX_PLAYERS` (4) em `players`; `PlayerId` é o lugar (índice em
`players`) e a ordem dos turnos segue os lugares. Com mais de dois (`isMultiplayer`), o estado ganha `table`
(`TableRules`: `extraLife`, `curveChoice`, `eliminationDraw`; `YONKO_TABLE` é o do manual), `eliminated` (ordem de
queda), `turnsTaken` (ninguém ataca no próprio primeiro turno), `curve` (a largada de cada um) e `dealt`. Com dois,
nenhum desses campos existe e o caminho do código é o de sempre (`opponent(p)`, `untilTurn` numérico): uma partida
1x1 dá o mesmo estado que dava antes.

- **Deck**: `validateYonkoDeck` (`deck.ts`) é `validateDeck` com `size: 60` e `maxCopies: 1`.
- **Alvos**: `targetCandidates` com `side: 'opponent'` junta as cartas de todos os oponentes (`opponentSides`);
  `side: 'any'` são as cartas de toda a mesa. As auras `side: 'opponent'` e os eventos "do oponente" já comparavam
  dono com dono, então valem para todos os oponentes sem mudança.
- **Mão, Vida, DON!! e deck "do oponente"**: em `stepEffect`, um passo `eachOpponent` (lista explícita de tipos de
  passo) é trocado por uma cópia para cada oponente vivo, na ordem dos turnos, cada uma com `vs`. A cópia roda com
  esse oponente fixado (`withOpponent`), a condição `if` dela inclusive; os passos que ela insere e os efeitos que
  empilha herdam o oponente (`vs` nos passos, `focus` no frame). `opponentOf(state, p)` devolve o oponente fixado
  (`fixedOpponent`: a cópia em execução, o `focus` do frame ou o único oponente vivo).
- **DON!! do oponente** segue o texto da carta. Entram em `eachOpponent` os passos em que o oponente age
  (`opponentReturnsDon`, `opponentAddDon`, `skipRefreshDon` com `atMainPhase`…). Os que viram DON!! do oponente são
  um alvo: `restOpponentDon` pergunta, para cada DON!!, de qual oponente (`donTargetOpponent`, chave
  `engine.whoseDonToRest`); `skipRefreshDon` sem `atMainPhase` faz o mesmo (`engine.whoseDonSkipsRefresh`);
  `restDonOrCharacter` põe uma opção por oponente com DON!! (`engine.optRestDonOf`, memória `don:<id>`).
  `donMatchOpponent` compara com o oponente que tem mais DON!! em campo.
- **Condições**: `conditionHolds` sem oponente fixado vale se algum oponente cumpre (`anyOpponent`).
- **Batalha**: o defensor é o dono do alvo atual. Só ele usa Counter. Com `TableRules.bystanderCounter` (desligado
  por padrão), `stepBattle` percorre antes `battle.bystanders` (os oponentes do atacante que não são o defensor) e
  abre `counter` com `bystander` para quem tem Evento [Counter] pagável (`bystanderCounterOptions`). [On Your
  Opponent's Attack] é empilhado para todos os oponentes do atacante.
- **Durações**: `setExpiry` (em `addModifier`, `restrict`, `negateOnPlay`). Na mesa, `untilTurn` fica em `FAR_TURN` e
  `untilStartOf`/`untilEndOf` dizem de quem é o turno que encerra o efeito; `turnExpiries`, no começo de cada turno,
  remove os primeiros e converte os segundos no número do turno em curso.
- **Preparação**: `continueSetup` (largadas com a escolha `option`/`curve`, mãos, "at the start of the game",
  mulligans na ordem, Vida, primeiro turno); `refreshDrawDon` lê a largada no primeiro turno de cada um.
- **Eliminação**: `eliminate` substitui o antigo `defeat` (com dois jogadores, chama `gameOver` como antes).
  `removePlayer` marca `out`, esvazia as áreas, encerra a batalha e os frames/efeitos do jogador, corta as cartas
  dele das escolhas abertas dos outros e, se era a vez dele, deixa só um frame `endTurn` na pilha (o turno fecha
  pelo caminho normal). `locate` não encontra o Líder de quem saiu; `alivePlayers` é a lista para percorrer a
  mesa. O último a cair não é marcado `out`: a partida acabou e a mesa fica como estava. `concede` e `timeout`
  eliminam (e seguem com `run`) em vez de encerrar.
- **Deck**: `validateYonkoDeck` (60, uma cópia de cada, cor do Líder) e `yonkoTableDeck` (o deck que vai para a mesa:
  o de 60 como está, ou o de teste de `yonkoDeckFrom` a partir de um de 50). O resumo dos decks no servidor traz
  `yonko`/`yonkoCodes`, e o construtor tem o modo "Montar para o Yonko".
- **Visão**: as referências a cartas escondidas (`~lugar:zona:posição`) aceitam qualquer lugar (`actionFromView`).
- **Etiquetas de duração** (`status.ts`): `modifierUntilInfo` lê `untilStartOf`/`untilEndOf` e diz de quem é o turno
  que encerra o efeito.
- **Telas** (`apps/web`): `components/Yonko.tsx` (a sala) monta o `GameConfig` com `yonkoDeckFrom` (deck de teste de
  60 a partir de um deck comum) e as regras escolhidas; `game/useYonkoGame.ts` roda a partida no navegador
  (`createGame`/`applyAction`), faz os bots jogarem com `chooseSimpleBotAction` sobre a visão do lugar deles e
  entrega à mesa a visão de quem joga (`viewFor`); `components/YonkoTable.tsx` é a mesa, por clique ou arrastando
  (`useTableGestures`, o mesmo gancho da mesa de dois: as cartas levam `data-drag` `hand`/`attacker`, os DON!!
  ativos `data-drag="don"`, a mesa de quem joga `data-drop="field"`; não há reordenar a mão nem devolver DON!!
  anexado). A carta que sai da Vida de quem joga abre a janela `LifeReveal` (a carta, o [Trigger] e a escolha), e
  a pergunta de sim ou não do motor (`confirm`) abre a `AskEffect`, com o desenho e os textos da mesa de dois (as
  classes `.ask-*` e `askText`/`hasCost`, de `table/Prompt.tsx`), em qualquer largura de tela. As janelas da mesa
  levam `sheet-<tipo>`, nunca o tipo sozinho (`card` é a classe das cartas).
  Cada lugar é um
  playmat na cor do Líder, com as zonas marcadas do mesmo jeito que na mesa de dois (`.field-card`, `.pile`,
  `[data-hand-uid]` e as âncoras `data-anchor` de Vida, deck, descarte, mão, DON!! e `arena`): é isso que deixa a
  mesa usar `useBoardMotion` (`Motion.tsx`, com `root: '.yk'`) e `useMatchAudio`, que valem para qualquer número de
  lugares. A opção "Animações" (`full`/`soft`/`off`) vira a classe `anim-*` da mesa: `off` desliga o
  `useBoardMotion`, a faixa de troca de turno e toda animação e transição do CSS; os enfeites que se repetem só
  existem em `anim-full`. Os bots da mesa local esperam as animações (`motionWait`). O tamanho das cartas sai do
  tabuleiro (`useBoardSize`: `--cw` na mesa de quem joga, `--ow` nas dos oponentes). Os estilos ficam no fim de
  `styles.css` (prefixo `.yk-`), sempre no tema escuro; os textos em `i18n/yonko/`.
- **Diagnóstico**: `setOpponentProbe` avisa quando um passo consulta "o oponente" sem um fixado (um tipo de passo que
  `eachOpponent` ainda não conhece). `scripts/simulate-yonko.ts` usa isso e confere os invariantes por jogador.

### Tradução

`translateCardPt` monta o português a partir da DSL; o que o parser não entendeu passa por `translateToPt` (regras de
frase). Resultado `complete: boolean` → o servidor marca `i18n.pt.source = manual | auto | partial`.

### Bot (`bot/`)

Três níveis (`BotLevel`), escolhidos no menu "Contra o bot"; o servidor (treino transmitido, `queue: 'bot'`) usa o `hard`.
Todos decidem pela **visão** do jogador (`viewFor`): no navegador, `game/botMove.ts` monta a visão com `identityAliases`
e traduz a jogada de volta com `actionFromView`, como o servidor já fazia. A conta roda num **Web Worker**
(`game/botWorker.ts`, pedido por `game/botClient.ts`): a busca do `hard`/`team` leva até 250/600 ms (mais num
celular) e, na página, travava a tela no começo de cada voo das cartas. O plano guardado do bot vive no worker.
Sem worker (navegador antigo, arquivo indisponível, testes), a mesma conta roda na página, numa tarefa à parte.

- **`easy`** (`simple.ts`): heurístico (valor = custo × 1000 + poder): joga a carta mais cara, anexa DON!! até superar
  o Líder inimigo, ataca para K.O. de custo ≥ 3 ou o Líder, bloqueia/conta só quando vale a pena. Rápido (< 1 ms);
  é o bot dos testes de simulação (`sim.ts`) e do `simulate:all`.
- **`normal`** e **`hard`** (`planner.ts` + `evaluate.ts`): simulam as jogadas com `applyAction` e comparam pela
  função de avaliação (`evaluate`, pesos em `DEFAULT_WEIGHTS`). `normal` olha uma jogada à frente; `hard` faz busca
  em feixe sobre o turno inteiro (jogadas compostas "anexar k DON!! e atacar", linhas "tudo no Líder" para achar o
  ataque fatal, vaga reservada no feixe para a melhor linha de cada número de cartas jogadas, teto de 250 ms por
  busca) e guarda a linha escolhida para as decisões seguintes enquanto a partida seguir o previsto. As escolhas
  pendentes (bloqueio, Counter, carta da Vida, alvos, opções, "pagar X?") simulam cada resposta possível. O
  oponente, na simulação, bloqueia do jeito que mais prejudica o bot e nunca usa Counter (a mão dele é escondida):
  o Counter entra como um ajuste de probabilidade pelo tamanho da mão e pela margem do ataque (`counterAdjust`;
  as cartas escondidas somam, e um ataque fatal ele defende sempre que pode, parando o acerto mais barato da linha).
  Uma vitória provável vale `winCap` vezes a chance de passar, não `win`, para a posição que sobra se o ataque
  for parado continuar pesando.
- **Personalidade** (`personality.ts`, roadmap D3): eixo independente do nível, `BotPersonality` =
  `balanced | aggressive | control | cautious`, passado em `chooseBotAction(..., { personality })`. No `normal`/`hard`,
  `PERSONALITY_WEIGHTS[p]` entra por cima de `DEFAULT_WEIGHTS` (só pesos numéricos que já existem, como o perfil de
  deck); no `easy`, `SIMPLE_STYLES[p]` troca os limiares do `simple.ts` (Vida para Counter e bloqueio, custo do
  Personagem que vale salvar, custo a partir do qual o K.O. vem antes do Líder). O `team` ignora (o estilo sai do
  perfil). No navegador, `GameSetup.botPersonality` vai para o Worker (`BotRequest.personality`); no servidor,
  `POST /api/online/bot` valida `personality` (`invalidBotPersonality`) e guarda em `RoomData.botPersonality` (ausente =
  equilibrado; vai também em `info()`). Sem tabela nova.
- Para a simulação funcionar na visão, os frames de efeito **do próprio jogador** vão inteiros na visão (passos,
  escolhas, alvos, com uids apelidados); os do oponente seguem só com a carta de origem.
- O próprio deck é sorteado antes de simular (`determinize`, a partir de `unseen`): efeitos que leem o topo
  ("reveal 1 card from the top of your deck") valem o que o deck promete. As perguntas pagas e as escolhas de
  opção decididas de verdade saem da média de vários sorteios (`decideSampled`). Uma carta na mão cujo efeito de
  entrada remove algo do oponente vale o efeito guardado (`handEffect`), para o bot não a baixar sem alvo; com
  cartas em campo que se pagam descartando da mão, cada carta da mão vale o combustível (`handFuel`), e o custo de
  um Personagem conta no valor dele na mão (`handCost`): descarta-se a de custo 1, não a de custo 6. Um modificador
  de poder que dura até o turno do oponente vale no fim do turno (`powerMod`): o bot ativa o −1000 da Bonney. Um
  Personagem congelado até o turno seguinte ("não desvira": `GameState.refreshSkipped`, preenchido na Renovação;
  "cannot be rested"; "cannot attack") vale uma fração a menos (`frozen*`): o bot usa o Líder Shanks OP17-020.

**Nível `team` (Bot do Time)** (`docs/plano-bot-time.md`): o `hard` com mais feixe e relógio (`LEVELS.team`) e com o
**perfil do deck** (`bot/profile.ts`, `DeckProfile`): `profileWeights` monta os pesos a partir de `DEFAULT_WEIGHTS` ←
arquétipo (`ARCHETYPE_WEIGHTS`) ← `weights` do perfil ← confronto com o Líder adversário (`matchups`), e põe neles os
papéis das cartas (`roles`), as regras de guardar (`hold`) e a curva (`plan`), que a avaliação lê carta a carta
(`roleEngine`, `roleDefense`, `roleFuel`, `holdBonus`, `nextTurn`). O mulligan segue `mulligan.keep` (`keepHand`; com
`needKeep`, só a carta de `keep` segura a mão), quem começa segue `goFirst`, e o descarte pago no fundo de uma linha
simulada sai pelo valor da carta na mão com o perfil (`discardByProfile`), não pelo bot heurístico. O
planejador explica cada decisão de verdade pelo gancho `explain` (`BotExplanation`: a linha ou a resposta, a nota, os
termos de `evaluateTerms` que mais mudaram e as alternativas), que o servidor manda ao jogador do Time (evento SSE
`coach`) e o navegador guarda (`useGame.coach`). `GameState.knownHand` lembra as cartas da mão reveladas ao oponente
enquanto ficam lá (a visão as mostra; cada ação tira as que saíram).

**Mão provável do oponente** (`bot/handguess.ts`, roadmap D2, [`docs/bot-tempo.md`, seção 13](bot-tempo.md)): com
`PlannerOptions.handGuess` (`DeckGuess`: o deck provável do Líder adversário, com o Counter, o Evento [Counter] e o
[Rush] de cada carta), `chooseBotAction` calcula `handModel` na visão (o deck provável menos as cartas desse oponente
que o bot vê; `guessHold` favorece as cartas com Counter) e o põe em `weights.oppHand`. O risco de Counter dos ataques
passa a usar a distribuição (`oppCounterChance`/`counterChance`; as cartas reveladas da mão contam pelo valor) e a
ameaça do próximo ataque conta o [Rush] provável que cabe no DON!! dele (`rushFromHand` em `incomingHits`). Sem deck
provável, ou com o de outro Líder, tudo fica como antes. O deck provável vem do servidor (`stats/handguess.ts`,
`HandGuesses`): as listas das estatísticas do Líder (60 dias, ≥ 3 jogadores e ≥ 20 partidas, **sem as partidas do
próprio oponente**), senão o deck do meta ou o pronto de mesmo Líder; guardado por 1 h. As salas de bot o passam ao
bot (`botHandGuess` nas dependências da sala); o navegador o busca em `GET /api/bot/hand-guess` ao começar o treino.

**Análise da partida** (`bot/analysis.ts`, roadmap B1, [`docs/plano-analise-partida.md`](plano-analise-partida.md)):
`analyzeReplay(initial, actions)` refaz um replay **terminado** (senão `AnalysisError('notFinished')`) e, em cada decisão
com escolha de verdade (`isDecision`), chama `reviewDecision`, que monta a visão de quem decide (`viewFor` com
`identityAliases`) e pede ao planejador `scoreDecision`: na fase principal, a melhor linha da busca do turno (`searchTurn`,
a mesma do `planTurn`) contra a melhor continuação depois da jogada feita; numa escolha pendente, cada resposta simulada
como em `decidePending` (média de sorteios nas perguntas pagas e nas opções). A perda (`melhor − feita`) vira gravidade
(`ANALYSIS_LIMITS`), precisão (`accuracyOf`) e, nos marcadores, um tipo (`AnalysisTag`); `summarizeAnalysis` faz o resumo
por jogador. O sorteio usa um gerador fixo por decisão. No navegador, a `ReplayBar` pede a análise
(`useReplayAnalysis`), que roda no Web Worker `game/analysisWorker.ts` (sem worker, `runAnalysisInPage`, uma decisão por
tarefa) e mostra os marcadores na barra de busca e o cartão da decisão (`ReplayAnalysis.tsx`). Nada é gravado (fase 1).

Os conceitos de tempo que a avaliação representa e os testes de posição que os cobrem estão em
[`docs/bot-tempo.md`](bot-tempo.md). Medição: `npm run compare-bots -w @gumgum/engine -- 100 hard easy`; contra um
"humano fraco" que defende como gente (`scripts/human.ts`): `npx tsx packages/engine/scripts/vs-human.ts 200 hard`.

**Decisões de gente** (`apps/server/src/decisions/extract.ts`, CLI `npm run decisions -w @gumgum/server`): refaz os
replays gravados em `matches.replay` e emite um registro por decisão de um lado humano (a situação que ele via, as
ações legais, a escolha, por número de carta) com a escolha do bot na mesma visão (`viewFor`) e se concordam. Filtra
por fila, data, perfis de maior recompensa (`--top`) ou colocados nos torneios encerrados (`--tournament-top`, pela
classificação de `standings`). O resumo mostra a concordância por tipo de decisão, quem defende o Líder (humano x bot,
por Vida e por margem do ataque) e os pares de discordância na fase principal; `--out` grava o JSONL. Só lê o banco;
no pacote de produção é `release/server/decisions-cli.mjs`. `--tournament <id|latest>` restringe aos jogos de um torneio
(via `tournament_games.stats_match_id`) e grava a colocação final de cada jogador. `npm run decisions:tune -w
@gumgum/server` (`decisions/tune.ts`; no pacote, `decisions-tune-cli.mjs`) ajusta por SPSA os pesos de defesa do bot
(`life`, `threatHit`, `lethal`) para concordar com as defesas dessas pessoas
([`docs/bot-tempo.md`, seção 11](bot-tempo.md)).

---

## 5. Backend (`apps/server`)

### Ciclo de vida do processo (`index.ts`)

1. `env.ts` lê `.env` (só fora de produção).
   `watchProcess(db)` (`monitor/routes.ts`) escuta `uncaughtExceptionMonitor`: exceções e promessas rejeitadas sem
   tratamento ficam gravadas em `monitor_errors` antes de o processo cair (o comportamento de cair não muda; o pm2
   sobe de novo).
2. `openDb()` abre `DB_PATH` (padrão `apps/server/var/gumgum.db`; produção `~gumgum/apps/gumgumfight/shared/gumgum.db`),
   `PRAGMA journal_mode = WAL`, `foreign_keys = ON`, roda as migrações (`CREATE TABLE IF NOT EXISTS` + `ALTER` condicionais).
3. `seed(db)`: cartas provisórias de `data/cards` (nunca sobrescrevem cartas da API), spoilers de `data/spoilers`,
   decks prontos de `data/decks`, traduções de `data/translations`.
4. `scheduleSpoilerSync`: 15 s após subir e depois a cada `SPOILER_SYNC` horas (padrão 6).
   `scheduleMetaPack` (`meta/schedule.ts`; desligado com `META_PACK=off`): a cada 10 minutos confere se é o dia e a
   hora do pacote do meta (padrão: segunda, 01h de `America/Sao_Paulo`, janela de 5 horas) e se o pacote do dia ainda
   não existe; espera um torneio público do Standard em andamento encerrar (na última hora da janela, gera assim
   mesmo) e roda `meta-pack-cli` num **processo filho** (`spawnMetaPackCli`: o mesmo Node, o arquivo vizinho do
   `index`, achado por `cliPath` em `paths.ts`, que vale no `src/` e no pacote de produção). Uma tentativa por dia;
   o gerador (`metaPackRunner`) é o mesmo do botão do Dev e nunca roda dois ao mesmo tempo.
5. `buildApp(db)` e `listen(PORT, HOST)`. `SIGINT`/`SIGTERM` fecham o app (e os canais SSE) com limite de 1,5 s.

### Módulos e rotas

`app.ts` registra, nesta ordem: health/config, cartas, coverage, traduções pendentes, `registerBearerAuth` (hook
`onRequest` dos tokens de parceiros, antes de todas as rotas), `registerAuth`, `registerMonitorRoutes` (hook `onError`
de todas as rotas e o `SseMetrics` que vai para as rotas online e do Yonko; ver seção 13), decks,
`registerPushRoutes` (devolve o `Notifier`), `registerStatsRoutes` (que registra também as rotas do meta global,
`stats/global-routes.ts`), `registerPartnerMatchRoutes`,
`registerTokenRoutes`, `registerOAuthRoutes`, `registerOnlineRoutes` (devolve o `Lobby`; recebe o
`Notifier`), `registerFriendRoutes`, `registerCrewRoutes` e `registerLeagueRoutes` (bandos e liga por pontos),
`registerTournamentRoutes` (recebe o `Lobby` e o `Notifier`), `registerTeamRoutes` (Bot do Time) e
`registerMetaPackRoutes` (pacote do meta; recebe o `MetaPackRunner` que o `index.ts` também entrega à agenda),
`/api/matches`, e por fim o static + fallback para `index.html`. A tabela completa de rotas está no
[Apêndice B](#b-rotas-da-api).

### Identidade do cliente

- **Sem login**: o navegador gera `gumgum.owner` (24 bytes aleatórios em hex) e manda em **todo** fetch no header
  `x-deck-owner`. O servidor guarda só `sha256(token)` (`owner_hash`).
- **Com login**: o cookie `gg_session` identifica a conta; o dono passa a ser `user:<id>`.
- **Com token de parceiro** (`Authorization: Bearer ggf_…`, `partners/tokens.ts`): a conta dona do token, sempre como
  Player, limitada aos scopes do token e às rotas que declaram `config.scope`; cookie e `x-deck-owner` são ignorados.
  120 req/min por token (429). Detalhes na seção 10.
- Rate limit nas ações das salas (60 ações / 10 s por assento), nos emotes (1 / 3 s) e no chat (1 / 1,5 s e 10 / min por
  assento). O chat (`Room.chat`) limpa o texto (sem controle/quebras, até 120 caracteres) e censura palavrões em PT/EN
  (`online/profanity.ts`: palavra inteira, sem acentos, com trocas de letra por número/símbolo, repetição e soletrado) antes
  de repassar; nada fica gravado. As regras do texto e do ritmo ficam em `online/chat-rules.ts` (`chatText`, `chatPace`)
  e valem também para o chat do lobby do torneio (até 240 caracteres, por conta e por torneio; ver "Chat do lobby") e
  para o chat de quem assiste (até 200 caracteres, por conta e por sala; ver "Chat de quem assiste").
- **Tetos de salas** (`online/lobby.ts`, `DEFAULT_LIMITS`, conferidos em `lobby.admit` antes de criar sala, entrar numa,
  entrar na fila ou abrir treino contra o bot): 400 salas ativas no servidor (`ONLINE_MAX_ROOMS`, 503 acima), 100 salas de
  bot (`ONLINE_MAX_BOT_ROOMS`, 503; o menu cai para o treino no navegador), 16 salas ou lugares na fila por IP ao mesmo tempo (429) e 60 criações por IP a cada
  10 min (429). Os IPs ficam só em memória (nunca no banco). Partidas de torneio só passam pelo teto global.
- **Rate limit por IP no Nginx** (scripts de deploy): `/api/` com 30 req/s por IP, rajada de 100, e 64 conexões
  simultâneas por IP (os canais SSE contam). Acima disso, 429 antes de chegar ao app. Os IPs dos servidores de apps
  parceiros (`PARTNER_IPS` no `deploy.env`, `geo` + `map` em `gumgumfight-limits.conf`) ficam fora desse limite: para
  eles vale o limite por token do app.

### Limites de corpo

Fastify: `bodyLimit` padrão (1 MiB). Nginx: `client_max_body_size 2m`. O maior corpo enviado é o replay de uma
partida local (`POST /api/matches`, ~7–10 KB).

### Concorrência

Tudo roda num único event loop. **`node:sqlite` é síncrono**: cada consulta bloqueia o loop enquanto dura. As
consultas de estatísticas (`GROUP BY` sobre `match_seats`/`match_cards`) e o torneio completo são as potencialmente
longas; por isso as respostas de `GET /api/stats*` e `GET /api/tournaments/:id` ficam em cache (`cache.ts`,
`ResponseCache`): a entrada vale enquanto a versão global dos dados (`dataVersion`, incrementada por toda gravação de
partida, torneio ou nome de jogador) não muda, com TTL de segurança (30 s e 5 s), e sai com `ETag` +
`Cache-Control: private, no-cache`, então o navegador manda `If-None-Match` e recebe 304 sem corpo quando nada mudou.

---

## 6. Frontend (`apps/web`)

### Telas

`App.tsx` mantém `useState<Screen>`: `menu`, `builder`, `coverage` (Dev), `stats`, `admin` (Admin), `watch-list`,
`watch`, `tournaments`, `game` (contra o bot / replay), `online`, `profile` (perfil público, `PublicProfile.tsx`), `league`
(liga por pontos, `League.tsx`) e `crews` (bandos, `Crews.tsx`). As telas `online` e `watch` ficam em
`sessionStorage.gumgum.openMatch` para sobreviver a recarga. Parâmetros de URL, lidos uma vez e removidos com
`history.replaceState`: `?sala=CÓDIGO` (convite de sala privada), `?partida=<sala>` e `?torneio=<id>` (abertos ao tocar
numa notificação: a partida online, se ainda estiver em `/api/online/active`, ou a página do torneio; com
`&acesso=<código>`, o link de convite de um torneio privado, que fica no endereço enquanto a página está aberta), `?perfil=<id>`
(perfil público de um jogador; `profileLink.ts` só aceita um id `p-` + 12 hex), `?liga=<id>` (a liga; sem id, a que
está em andamento) e `?bando=<id ou código>` (a página de um bando, o convite de 8 letras ou, sem valor, a lista;
`crewLink.ts`) e `?sandbox=<mesa em base64url>` (abre o Sandbox de regras com a mesa do link; `game/sandboxLink.ts`).

**A tela vira como página** (`screenTurn.ts`): entrar em Aprender, Montar decks, Torneios e Estatísticas a partir do
menu, e voltar delas para o menu, troca a tela com a dobra de papel de `pageTurn.ts` (a mesma do gibi das lições, ver
`docs/tutorial.md`), em cerca de meio segundo e sem o dedo. No celular a tela inteira é a folha; a partir de 1000 px a
tela é um livro aberto e só a metade direita vira, por cima do meio. Vale só com as **Animações** completas (e sem o
sistema pedindo menos movimento): com as suaves e as desligadas, e em todas as outras trocas de tela (entrar numa
partida, numa lição, num torneio), a tela troca na hora. É o `flip` do `App.tsx` que decide, e só é chamado de cliques.
A dobra usa cópias paradas do `#root` (o que estava na tela e, onde a folha cobre, o que vai ficar), numa camada fixa por
cima do app (`.screen-turn`); onde a folha só descobre a tela nova não há cópia, e aparece a tela de verdade, que
continua carregando por baixo. Um `<canvas>` não viria na cópia: as cinco telas de hoje não têm nenhum.

**Sandbox de regras** (`components/Sandbox.tsx`, tela `sandbox`): editor da mesa; "Jogar" abre a tela `game` com
`GameSetup.mode = 'sandbox'` e `setup.sandbox` (a mesa). A mesa tem duas saídas: "Editar a mesa" (`back` da tela
`game`: o editor, com a mesa jogada) e "Sair do Sandbox" (`leave`: a tela de antes do editor, o menu ou o Aprender,
duas entradas atrás no histórico). O editor é uma tela só para o histórico (`sameScreen`), com qualquer mesa: a ida e
a volta entre ele e a mesa não empilham entradas. No modo `sandbox`
o `useGame` cria a partida com `createSandbox`, `human` é sempre quem tem de agir (`actingPlayer`), o desfazer volta
uma ação de qualquer lado, e o `GameScreen` abre as duas mãos e não grava a partida, não oferece replay nem relato.
"Mesa de um replay" (`components/SandboxReplay.tsx`) lê o mesmo .json de "Assistir replay" (`setupFromReplayText`),
lista o começo de cada turno (`replayTurnStarts`) e põe o turno escolhido no editor (`sandboxFromState`), com o lado A
sendo o primeiro jogador do arquivo. A Vida exata fica no editor como `lifeCards` (a de cima primeiro), com
"Sortear do deck" para voltar a só a quantidade.

O editor é desenhado como a mesa (`.sandbox-table`, sobre o tapete `--mat-*`): o lado B em cima, a faixa do turno no
meio e o lado A embaixo. Cada lado (`.sandbox-side.p0` / `.p1`) tem o painel de quem joga (`.sandbox-rail`: Líder,
Vida e DON!!, com os DON!! mostrados um a um, de `donDeckOf` no motor), o campo numa linha (`.sandbox-top`: as cinco
vagas de Personagem e o Stage; a vaga livre com "+" adiciona) e as pilhas em bandejas (`.sandbox-piles`). O que impede a
mesa e os botões ficam numa barra presa embaixo (`.sandbox-dock`). Até 760 px aparece um lado de cada vez (as abas
`.sandbox-tabs`; o outro lado continua no DOM, só escondido). A raiz leva `anim-full` / `anim-soft` / `anim-off`, e com
`anim-off` nada no editor faz transição.

### Dados no navegador

| Chave | Conteúdo |
|---|---|
| `localStorage.gumgum.owner` | token do dono dos decks/perfil (sem login) |
| `localStorage.gumgum.settings` | `{locale, images, confirmActions (desligado: a escolha de alvos sai sem o botão "Confirmar" e o Counter é usado no toque), quickCounter, shortcuts (atalhos de teclado na mesa, desligados por padrão; as teclas em `game/shortcuts.ts`, o que cada uma faz em `onShortcut` no `GameScreen.tsx`), animations (`'full' \| 'soft' \| 'off'`; o `true`/`false` antigo é migrado), replayCues, theme, opponentChat, sfxVolume, musicVolume, battleTrack (`'adventure' \| 'storm' \| 'lofi'`: a faixa da partida), keepAwake, notify, notifyMatches, notifyTournaments}` (`lang: 'pt'\|'en'` antigo é migrado para `locale`) |
| `localStorage.gumgum.installDismissed` | quando o convite de instalação foi dispensado ("Agora não" esconde por 30 dias) |
| Cache Storage `gumgum-<versão>` | casca do app guardada pelo service worker |
| `localStorage.gumgum.lastDecks`, `gumgum.format` | últimos decks e formato escolhidos |
| `localStorage.gumgum.watchHands`, `gumgum.watchChatOff`, `gumgum.statsFilters`, `gumgum.statsMin` | preferências de espectador e estatísticas |
| `sessionStorage.gumgum.openMatch` | partida/transmissão aberta |
| `sessionStorage.gumgum.lobbyChatSeen.<torneio>` | a última mensagem do chat do lobby que a pessoa já viu (a contagem de não lidas da barra do celular) |
| `localStorage.gumgum.sandbox` | última mesa montada no Sandbox de regras (`SandboxSpec`) |
| `localStorage.gumgum.balloonSpots` | onde o jogador deixou os balões de decisão da mesa: `{band?, pill?}` (o grupo da faixa central e o balão das perguntas), cada um `{x, y}` em fração da área onde o balão pode ficar; sem a chave, no lugar de origem (`game/movable.ts`, `components/table/Movable.tsx`) |

Nada de cache de cartas: o construtor baixa `GET /api/cards` inteiro toda vez que abre.

### Idiomas da interface (`src/i18n/`)

Seis idiomas, sem biblioteca externa: `pt-BR` (padrão e referência), `en`, `es`, `ja`, `fr`, `de`. Cada um é um arquivo
`src/i18n/<locale>.ts` exportando um objeto com **as mesmas chaves** de `pt-BR.ts` (`satisfies Messages`): faltar ou sobrar uma
chave em qualquer idioma é erro de `npm run typecheck`, que o CI roda. As chaves são `<tela>.camelCase`, agrupadas em seções
marcadas (`// ==== menu ====`): `menu`, `home`, `deck`, `card`, `online`, `watch`, `admin`, `reports`, `tour`, `stats`, `game`,
`board`, `dice`, `result`, `replay`, `ability`, `engine` (perguntas do motor), `log` (histórico da partida), `rules` (validação de
deck), `status` (estados das cartas), `errors` (erros do servidor), `labels`, `settings`.

- **Sintaxe das mensagens:** `{nome}` interpola um parâmetro; `{n|# carta|# cartas}` escolhe a forma pelo `Intl.PluralRules`
  do idioma (`one` | `other`; `#` vira o número formatado). Frases sempre inteiras, com parâmetros: nada de concatenar pedaços
  (a ordem das palavras muda em japonês e alemão).
- **Uso:** em componentes, `const t = useT()` (re-renderiza ao trocar o idioma); fora deles, `t()` do módulo (idioma em vigor).
  `tryT(chave)` devolve `undefined` quando a chave não existe: é como a interface trata o que vem **do motor** (`promptKey`/
  `promptParams`/`optionKeys` ao lado de `prompt`/`options` em `Pending`, `labelKey` em `Ability`) e **do servidor** (`errorCode`
  ao lado de `error` nas respostas 4xx/5xx; `api.ts` traduz `errors.<errorCode>` e cai no texto do servidor se não conhecer).
  Os textos em português do motor e do servidor continuam sendo gerados (replays, logs e clientes antigos).
- **Motor → interface:** cada texto que o motor gera em português ganha ao lado uma mensagem estruturada
  `Msg = { key, params?, parts? }` (`parts` = parâmetros que também são texto a traduzir, ex. a lista de custos, juntada por
  `log.listAnd`/`engine.cost.join`). Onde aparece:
  - `LogEntry.key/params/parts` (histórico, seção `log`; a linha secreta tem `secretKey…`, que `view.ts` só entrega ao dono);
    `LogEntry.cards` traz os ids das cartas que a linha cita pelo nome, na ordem do texto (`secretCards` na linha
    secreta): o nome sozinho não diz qual é a carta quando Líder e Personagem têm o mesmo nome, e é por esse campo
    que o histórico abre a carta certa (`resolveLogCard`, usado pelo `table/LogPanel.tsx`);
  - `GameState.winReasonKey/winReasonParams` (motivo do fim de jogo, `log.win*`);
  - `Pending.promptKey/promptParams/promptParts` e `optionKeys/optionParts` (perguntas de efeito, seção `engine`);
  - `Ability.labelKey/labelParams` (rótulos de habilidades roteirizadas);
  - `StatusInfo.textKey/untilKey/tagKey` (marcadores de estado nas cartas, seção `status`);
  - `DeckIssue`/`FormatIssue.code/params` e `parseDeckList().errorDetails` (validação de deck e formato, seção `rules`).
  `apps/web/src/game/engineText.ts` (`msgText`, `logText`, `winReasonText`) traduz isso na interface; sem chave, mostra o texto.
  Os avisos da mesa (`NOTICE_KEYS` em `table/useTableNotices.ts`) são decididos pela chave do log, com um regex de reserva para estados
  antigos. Ainda só em português: as recusas `IllegalActionError` do motor (a interface só oferece ações legais, então só
  aparecem em corridas) e os rótulos de "Escolha um" que vêm da DSL do leitor.
- **Carga:** `pt-BR` vai no bundle principal; os outros são chunks separados (`import()` em `loadLocale`), baixados ao escolher.
  `main.tsx` carrega o idioma salvo antes do primeiro render. `I18nProvider` (dentro do `SettingsProvider`) troca o dicionário,
  ajusta `<html lang>` e o `locale` do botão do Google.
- **Escolha e detecção:** `Settings.locale`, salvo em `gumgum.settings`; na primeira visita, `detectLocale()` lê
  `navigator.languages` (pt→pt-BR, en, es, ja, fr, de; outro → en). Seletor `LocaleSeg` só com bandeiras (SVG em `Flags.tsx`,
  porque emoji de bandeira vira letras no Windows), com o nome do idioma em `title`/`aria-label`; está em Configurações, no menu
  da partida, na barra superior (`LocaleButton`) e na gaveta ☰.
- **Datas e números:** `format.ts` (`fmtDateTime`, `fmtTime`, `fmtNumber`, `fmtBerries`…) usa o idioma em vigor.
- **Texto das cartas:** `cardText(def, locale)` dá a tradução automática/manual só em `pt-BR`; nos demais, o original em inglês.
  A tabela `card_translations` e `data/translations/<lang>.json` já aceitam outros idiomas, mas só `pt` é montado hoje.
- **CSS:** `html[lang=ja]` usa `word-break: keep-all` + `overflow-wrap: anywhere`; textos de alemão e francês são mais longos,
  por isso botões e segmentos usam `min-width: 0` e quebra onde cabe, e algumas chaves têm a forma curta `.Short`.

### Partida contra o bot

Roda **inteira no navegador** (`useGame.ts`): `createGame`, `applyAction`, `chooseBotAction` (no Web Worker do bot,
que pensa enquanto as cartas voam; a jogada sai depois do atraso ou quando a conta termina) com atrasos de 500–2000 ms
para parecer humano, undo com até 400 estados, replay `.json`. Ao começar (fora do `easy`), o menu busca o deck provável
do Líder de quem joga (`GET /api/bot/hand-guess`, `GameSetup.botHandGuess`) e o entrega ao worker: o bot deduz a mão da
pessoa por ele (seção 4, "Bot"); sem rede, joga com o modelo fixo. No fim, `POST /api/matches` envia `{mode, format,
seed, firstPlayer, chooseFirst, deckIds, decks, actions, botLevel}`; o servidor refaz e grava (seção 9).

Com login, a opção **Transmitir esta partida** troca o navegador pelo servidor: `POST /api/online/bot {deckId,
botDeckId, format, first}` abre uma sala `bot` (seção 11) e a mesa vira a de uma partida online. Se o servidor
responde 503 (transmissão lotada), o menu começa o treino no navegador e a mesa mostra o aviso (`GameSetup.notice`).

**Assistir replay** (`ReplayLoader.tsx` + modo `replay` do `useGame`): o `.json` vira um `GameSetup` com o roteiro já
convertido; com `decks` no arquivo (online e, desde o card 73, também os baixados no navegador) os decks não precisam
existir. O `useGame` usa um `ReplayCursor`; a `ReplayBar` (abaixo da mesa) avança, volta e pula. Pulos e a velocidade 8×
mudam a mesa sem animação. Nada é gravado em `matches`. A `ReplayBar` também pede a **análise da partida** (seção 4,
"Bot"): os marcadores ficam sobre a barra de busca e o cartão do marcador aparece quando a mesa está na decisão.

**Clique/seleção no replay** (`game/replayCue.ts` + `ReplayCue.tsx`): antes de cada ação do roteiro ser aplicada, a mesa
mostra o que o jogador tocou, para quem assiste ou audita ver a decisão e não só o resultado. O replay não grava cliques à
parte: cada `Action` já diz o que foi selecionado (`playCard.uid`, `attack.attacker/target`, `choose.uids`, `option.index`,
`answer.yes`, `counter.uid/target`…), e `describeReplayAction(estado, ação)` traduz a ação de volta para o gesto, com as
palavras dos botões e das cartas que o jogador viu ("Atacar Zoro com Nami", "Não usar Counter", "Trocar mão"). Na mesa, as
cartas e os DON!! envolvidos ganham um contorno (numerado na ordem dos cliques: DON!! → carta, atacante → alvo), um toque
animado no instante em que a ação cai (`useGame` expõe `replay.dueAt`) e uma legenda junto do elemento (ou do lado da mão de
quem agiu, nas respostas sem carta na mesa: opções, sim/não, encerrar turno). A `ReplayBar` repete a mesma frase por
escrito. Pausado (passo a passo), contorno e legenda ficam parados em "Próxima ação"; em 8× só a barra mostra. A
configuração `replayCues` ("Cliques no replay", em `settings.tsx`; também na folha de abrir o replay e no botão 👆 da
`ReplayBar`) desliga tudo.

### Layout da mesa (desktop)

No PC (`wide`, ≥ 1000 px) quem joga escolhe a mesa em Configurações › Layout da mesa, entre **quatro modelos prontos**
(`boardStyle`, em `settings.tsx`; tipos e medidas em `game/boardLayout.ts`). Não há ajustes por bloco: cada modelo tem
proporções fixas, conferidas para nenhuma zona sair da tela nem da própria área. Celular, tutorial,
replay embutido e visão do Streamer ficam sempre com a `Board.tsx`.

1. **Clássica** (`classic`, o padrão e a identidade do app): a `Board.tsx` deitada (`[data-landscape]`), cada lado
   numa faixa só (você = Vida · Stage · Líder · Deck, os cinco Personagens, os DON!!; o oponente espelhado), a mão
   embaixo e o painel lateral com a carta em detalhe e o histórico.
2. **Em pé** (`upright`): a mesa em pé (`UprightBoard.tsx`), como um playmat. Cada metade tem três fileiras: os cinco
   Personagens; a do Líder (Líder na coluna do meio, Stage ao lado); e a de DON!! (deck de DON!!, área de custo com
   os dez DON!! lado a lado, Descarte). A Vida ocupa uma ponta, na altura das duas primeiras fileiras; na outra ponta
   ficam os contadores de DON!! e o Deck. O oponente é a mesma mesa girada 180°. A sua mão fica embaixo de tudo, num
   leque cortado pela borda da tela (a carta sob o mouse sobe inteira), e a ponta da mão do oponente em cima; as
   faixas dos jogadores ficam junto das mãos e o painel lateral é o mesmo da clássica.
3. **Líder à frente** (`leader`): a mesma, com a fileira do Líder (Líder, Stage e Deck) junto do centro da mesa e os
   Personagens atrás dela, nas duas metades (`.leader-front` troca as duas fileiras na grade).
4. **Mão na lateral** (`side`): a mesma mesa, com a sua mão no canto de baixo à esquerda e a do oponente no canto de
   cima à direita, fora da mesa. A carta em detalhe fica na lateral esquerda (acima da sua mão) e o histórico na
   direita (abaixo da mão do oponente); não há painel lateral (`hasSidePanel`). Com muitas cartas, o leque do canto
   abre por cima da mesa enquanto o mouse está nele.

`uprightModel(style)` diz o que muda entre os três modelos da mesa em pé (`hand`: `bottom` ou `corner`;
`leaderFront`). `measureUpright` dá `rows`/`cols` em larguras de carta e as folgas fixas em px, e o CSS faz
`--cw = min((altura - fixedPx) / rows, (largura - fixedW) / cols, 150px)`: a altura é o que limita o tamanho das
cartas (a mesa tem 10 cartas de largura e cada metade 4,39 de altura; ver `UPRIGHT`, com os mesmos números do CSS
`.up-*`). A mesa ainda mede a própria caixa depois de renderizar e aperta a conta se algo passou (até quatro vezes),
sem `scrollHeight` (que contaria a carta erguida da mão). Com a mão embaixo, numa janela estreita a mesa cede o lugar
dos botões do canto (menu, histórico, Auto) indo um pouco para a direita. O markup das zonas é o mesmo da mesa
clássica (`LifeZone`, `DonRow`, `DeckPile`... exportados de `Board.tsx`), então as animações (`data-anchor`), a seta de
ataque e o arrasto (`data-drop`, `.don-row.bottom`, `.hand.bottom`) não mudam.

A tela de escolha (`BoardLayoutEditor.tsx`, em Configurações › Layout da mesa e no menu da partida) mostra a prévia
viva (a própria partida, ou uma de exemplo montada com `createScenario` a partir do primeiro deck pronto) e um cartão
por modelo, com o desenho dele (`ModelThumb`); a escolha só vale ao salvar. `parseStyle` lê o que está salvo: um valor
desconhecido volta à clássica, e quem tinha a mesa montada bloco a bloco de antes (`custom`, com o `boardLayout` dos
blocos) passa ao modelo mais parecido (a mão embaixo da mesa vira **Em pé**; senão, **Mão na lateral**). O teste
`e2e/board-layout.spec.ts` abre uma partida em cada modelo e falha se alguma zona sair da tela ou da própria metade.

### Partida online e espectador

`useOnlineGame.ts` abre um `EventSource` (`/events?t=<token>` para jogador, `/watch[?hands=1]` para espectador),
acumula `defs` e `log` incrementalmente, envia ações por `POST /action` com `seq = actionCount` numa fila de um por vez,
mostra relógio local (`clock.remaining` − tempo desde o último snapshot, descontada a espera da animação `clock.hold`). Reconexão: se o `EventSource` fecha e a
partida não acabou, espera 3 s, consulta `/api/online/active` (jogador) ou `/api/online/rooms/:id` (espectador) e
reabre; watchdog de 10 s reconecta se não chega nada há 50 s. Detalhes do protocolo na seção 11.

### Espera por oponente (fila e sala privada)

O estado da fila mora na raiz do app, não na tela inicial: `MainApp` (`App.tsx`) chama `useQueue`
(`components/OnlineMenu.tsx`) e entrega a busca aos componentes por contexto (`QueueProvider` / `useAppQueue`, em
`components/QueueDock.tsx`). As telas ficam num componente à parte (`Pages`, com `memo`), para a consulta à fila (a cada
1,5 s) não redesenhar a tela aberta; só quem lê o contexto (a tela inicial) redesenha.

- **`QueueDock`** desenha a busca por cima de qualquer tela, em três formas: a janela "Procurando oponente" (com o
  cartão de dicas, "Mão de teste", "Minimizar" e "Cancelar"), a pílula minimizada (presa embaixo; com ela aberta, o
  `#root` ganha um espaço no fim para o último conteúdo da página rolar por cima dela) e a folha da mão de teste.
  Trocar de tela minimiza. Nas telas de mesa (`queueChipInTable`: assistir, replay e treino) não há pílula solta, que
  encostaria nos controles da partida: a busca minimizada é a etiqueta `QueueChip`, dentro do canto da própria mesa
  (na barra do espectador, onde a etiqueta "Assistindo · N" encolhe para "👁 N", ou sob o botão do menu no replay).
  Como a mesa também é usada fora do app principal (replay embutido), a etiqueta lê o contexto sem
  exigir o provedor. A forma da busca (`view`) mora no `MainApp` e vai no mesmo contexto.
- **Quais telas mantêm a fila** (`queueScreens.ts`, `queuePolicy`): `keep` nas telas de navegar (`menu`, `stats`,
  `profile`, `learn`, `tournaments`, `watch-list`, `watch` e `game` em modo replay ou contra o bot); `leave` em `online` e
  `yonko-online` (o jogador já tem um lugar numa sala, e o servidor tirou o bilhete: `lobby.leaveQueue`); `ask` em todas
  as outras, inclusive uma tela nova ainda sem regra. O `setScreen` que as telas recebem passa por essa política: em
  `ask`, a tela pedida fica guardada até o "Sair da fila e abrir" (`QueueLeaveConfirm`).
- **Contra o bot na espera** (`game/botTraining.ts`): `queueTraining` monta o treino com o deck e o formato da busca, e
  a tela inicial usa as mesmas funções. A partida é local, sem sala no servidor: `createBotRoom` tiraria o bilhete da
  fila, então, com a busca aberta, a transmissão do treino fica desligada.
- **Aviso aos outros jogadores**: na primeira consulta com 10 s de espera (`QUEUE_CALL_MS`), o `Lobby` chama
  `onQueueWaiting` uma vez por bilhete, e `queueNotice` (`online/routes.ts`) manda o aviso `queue` por
  `notifier.callToQueue`. `takeQueueNoticeTargets` (`push/store.ts`) escolhe as inscrições
  (uma por hora, nenhuma das 22h às 8h no fuso do aparelho, `isQuietHour`) e marca `queue_sent_at`.
- **Partida encontrada**: o `onEnter` do `useQueue` toca o efeito `turn`, vibra (`navigator.vibrate`, onde existe) e
  abre a tela `online`. A recusa do servidor que encerra a busca aparece junto dos modos na tela inicial e, nas outras
  telas, num aviso (`QueueStopped`).
- **Cartão de dicas** (`components/WaitTips.tsx`, lógica em `waitTips.ts`): duas dicas de regra (`RULE_TIPS`, textos
  em `i18n/wait`, embaralhadas a cada espera) e um item de dados, em ciclo. Os dados vêm de duas consultas feitas uma
  vez ao abrir o cartão: `GET /api/stats?days=7` (os 3 Líderes mais jogados) e `GET /api/stats?mine=1&leader=&opponent=human`
  (o histórico com o Líder do deck: o total a partir de 5 partidas, e o melhor e o pior confronto entre os que têm 3
  ou mais). Sem resposta, o cartão fica só com as dicas.
- **Imagens do cartão**: a dica de regra leva a ilustração dela (`components/TipArt.tsx`: uma cena em SVG por chave
  de `RULE_TIPS`, o TypeScript falha se faltar alguma; arte original, de cores fixas sobre um fundo creme, só com
  números e termos do jogo que não se traduzem). O meta e o histórico levam a arte dos Líderes (`LeaderArt`), com o
  nome, as cores e a imagem que já vêm em `cards` nas respostas de `/api/stats` (`TipLeader`, em `waitTips.ts`).
- **Spoilers novos**: a terceira consulta do cartão é `GET /api/spoilers/recent` (as cartas ainda não lançadas que
  entraram no banco nos últimos 7 dias, até 40, da mais nova para a mais antiga, com `addedAt`). Havendo alguma, o
  `nextTip` alterna: um item do ciclo de dicas e dados, um spoiler, cada lista no seu contador. O item mostra a
  miniatura (`StaticCard`), o nome e há quantos dias do calendário do jogador a carta chegou (`daysAgo`); tocar abre o
  `StaticCardZoom`, e o temporizador para enquanto ele está aberto. A data vem de `cards.added_at` (seção 7): o feed de
  spoilers não traz o dia da revelação, então vale o dia em que a carta entrou neste servidor.
- **Mão de teste** (`components/WaitHandTest.tsx`): o `HandTestPanel` do construtor com o deck da espera
  (`GET /api/decks/:id`). Simulação local, sem relação com a mão da partida.
- **Sala privada à espera** (`OnlineWaiting`, em `Online.tsx`): o mesmo cartão e, quando a sala foi aberta pela tela
  inicial nesta aba, a mão de teste. O servidor não devolve o id do deck de quem espera, então o navegador guarda o par
  sala/deck em `sessionStorage.gumgum.roomDeck` (`roomDeck.ts`). A sala de torneio à espera tem só o cartão.
- **Animações** (`settings.animations`): em `full` e `soft` o cartão troca sozinho a cada 9 s, com uma entrada curta; a
  barrinha do tempo e o pulso do ponto da pílula, que se repetem, só existem em `full`; em `off` nada troca sozinho.

### Polling (todas as consultas periódicas)

Todas passam por `poll` (`apps/web/src/poll.ts`): a próxima consulta só é agendada quando a anterior termina (nunca
duas em andamento) e, quando falha, o espaçamento dobra a cada tentativa (até 8× o intervalo), voltando ao normal no
primeiro sucesso. Sem isso, cada tique durante uma queda do servidor empilhava um pedido pendente no navegador, e na
volta todos saíam de uma vez pela mesma conexão HTTP/2, estourando o `limit_conn` do Nginx (429) na hora em que o site
voltava (23/10/2026).

| Tela | Rota | Intervalo | Condição |
|---|---|---|---|
| Menu | `GET /api/online/stats` | 10 s | aba visível (`usePoll` pausa em `document.hidden`) |
| Menu | `GET /api/tournaments` | 60 s | aba visível |
| Menu (bloco "ao vivo") | `GET /api/online/live` | 15 s | aba visível |
| Menu (bloco meta) | `GET /api/stats?days=7` | 5 min | aba visível |
| Assistir partidas | `GET /api/online/live` | 5 s | sempre, enquanto a lista está aberta (cache no servidor + ETag/304) |
| Fila casual/ranqueada | `GET /api/online/queue/:ticket` | 1,5 s | enquanto está na fila, em qualquer tela (`MainApp`) |
| Página do torneio | `GET /api/tournaments/:id` | 5 s | torneio `running` (304 sem corpo quando nada mudou) |
| Partida online | `ping` SSE (servidor → cliente) | 20 s | canal aberto |

### Imagens

`<img src={cardImage(state, uid)} loading="lazy" referrerPolicy="no-referrer">`; se falhar, a carta é desenhada em HTML/CSS.
`cardImage` (`packages/engine/src/art.ts`) usa a arte alternativa da instância (`CardInstance.art`, preenchida por
`createGame` a partir de `DeckList.arts`) ou `def.imageUrl`. `viewFor` só copia `art` das cartas visíveis.
As URLs apontam para `https://optcgapi.com/media/static/Card_Images/<ID>.jpg` (oficiais) e
`https://images.optcgleaks.com/<set>/images/<id>.webp` (spoilers). **Esse tráfego não passa pela VPS.**

### Áudio

`audio.ts` (Web Audio API) tem dois canais com volume próprio, efeitos e música, ligados às configurações
`sfxVolume` e `musicVolume` (os dois começam em 20%). O primeiro toque ou tecla destrava o áudio (os navegadores exigem um gesto) e
pré-carrega os efeitos; a música só é baixada quando pedida e toca num `AudioBufferSourceNode` em loop (emenda
sem corte), com crossfade na troca. Com a aba escondida o contexto é suspenso; na volta, e a cada gesto enquanto não
estiver `running`, o `resume()` é tentado de novo, e a recusa do aparelho é engolida (no iPhone, com uma ligação em
curso ou outro app segurando o áudio, o WebKit rejeita com `InvalidStateError: Failed to start the audio device`).
Com o contexto suspenso os efeitos são descartados, para não tocarem todos juntos na volta. `game/useMatchAudio.ts` deriva os sons da diferença entre o estado anterior e o
novo da partida (como `Motion.tsx` faz com as animações), então valem para a partida contra o bot, online,
espectador e replay (mudos nos pulos e no replay em 8×); `App.tsx` toca a música do menu fora da mesa e a mesa troca
para a da partida: a faixa da configuração `battleTrack` (`BATTLE_TRACKS` em `audio.ts`), escolhida no `BattleTrackSeg`
(Configurações, menu da mesa e opções do Yonko). Mudar a faixa no meio da partida troca na hora; fora da mesa,
`audio.preview` toca a faixa escolhida no lugar da música do menu até as Configurações fecharem. Os arquivos (MP3) ficam em `assets/audio`, com a origem e a licença de cada um em
`assets/audio/CREDITS.md`: efeitos CC0 do Kenney e do OpenGameArt, quatro músicas ("Maré Mansa" no menu e as três
da partida, `battle-<faixa>.mp3`) geradas com o Eleven Music e cortadas em loop sem emenda por `scripts/audio/loop.py`
(acha o ponto de loop, funde a cauda, confere a emenda e grava o MP3 com o número exato de amostras), e as vinhetas do
resultado, escritas em MIDI por `scripts/audio/compose.py` e renderizadas com FluidSynth;
`scripts/audio/sfx.py` refaz a conversão dos efeitos.

### PWA: instalação, tela acesa e notificações

- **Service worker** (`src/service-worker.js` → `/sw.js`, registrado em `main.tsx`). O plugin `gumgum-service-worker`
  de `vite.config.ts` gera o arquivo na compilação com a versão (hash dos nomes do bundle) e a lista do precache
  (`index.html`, JS de entrada, CSS, imagens, ícones e manifest; os dicionários dos outros idiomas entram no cache quando
  usados, os áudios ficam com o cache HTTP). Página: rede primeiro, cópia guardada sem conexão. `/assets/*` e
  `/icons/*`: cache primeiro. `/api/*` nunca passa pelo cache. Versão nova: `skipWaiting` + `clients.claim` e os caches
  `gumgum-*` antigos são apagados. Em `npm run dev` o `/sw.js` é servido sem cache nenhum (só as notificações).
- **Instalação** (`components/Install.tsx`): `beforeinstallprompt` é guardado em `pwa.ts` (sem a mini barra do
  navegador) e vira o botão **Instalar**; no iPhone/iPad, instruções com o ícone de Compartilhar. A faixa aparece no
  menu inicial só em telas de toque e fora do app instalado (`display-mode: standalone`); a opção em Configurações
  sempre existe.
- **Tela acesa** (`useWakeLock` em `App.tsx`): `navigator.wakeLock.request('screen')` nas telas `game`, `online` e
  `watch` com `keepAwake` ligado; pedida de novo no `visibilitychange` (o navegador solta a trava em segundo plano).
- **Notificações** (desligadas por padrão). Ligar em Configurações pede `Notification.requestPermission()` (num toque),
  inscreve com `pushManager.subscribe` usando a chave VAPID de `/api/config` e manda a inscrição com o idioma e os
  tipos escolhidos (partidas, gente na fila, torneios, amigos e liga; `PUT /api/push/subscription`). `usePushSync` (em `App.tsx`) reenvia quando muda o idioma, a conta
  ou os tipos; desligar (ou a permissão revogada no navegador) cancela a inscrição aqui e no servidor. No `push`, o
  service worker não mostra o aviso se o app estiver visível (no Safari mostra sempre: o WebKit cancela inscrições que
  recebem push sem notificação, e o servidor já evita esses envios); no clique, foca a janela aberta e manda
  `gumgum:open` com o endereço, ou abre uma nova.

### Build

`vite build` → `apps/web/dist`: `index.html` + `assets/index-<hash>.js` (845 KB, **260 KB gzip**) +
`assets/index-<hash>.css` (127 KB, 28 KB gzip) + imagens locais (verso da carta 26 KB, DON!! 38 KB) + áudio
(46 efeitos, 340 KB ao todo, baixados no primeiro toque; músicas de 800 KB e 585 KB e três vinhetas de 33 a 46 KB,
baixadas quando tocam) + `public/`.

---

## 7. Banco de dados

### Tecnologia

- **SQLite**, arquivo único, via `node:sqlite` (`DatabaseSync`). `journal_mode = WAL` (leituras não bloqueiam escritas;
  cria `gumgum.db-wal` e `gumgum.db-shm` ao lado), `foreign_keys = ON`.
- Caminho: `DB_PATH`. Em produção `/home/gumgum/apps/gumgumfight/shared/gumgum.db`, fora da pasta do release, por
  isso sobrevive a deploys.
- **Migrações**: não há ferramenta; `db.ts` roda `CREATE TABLE IF NOT EXISTS` e `ALTER TABLE ADD COLUMN` quando a
  coluna não existe (`PRAGMA table_info`). Toda SQL fica em 4 arquivos: `db.ts`, `stats/store.ts`, `auth/store.ts`,
  `tournaments/store.ts` (o comentário do `db.ts` diz que uma migração para Postgres mexeria só neles), mais os
  `store.ts` dos módulos mais novos (`friends/`, `sealed/`, `monitor/`, `crews/`, `leagues/`), que trazem a própria migração.
- **Backup**: cron diário às 04:15 (`sqlite3 ... ".backup"`, 7 cópias rotativas em `~gumgum/backups/gumgum-<dia>.db`)
  mais o backup semanal da Hostinger. Restaurar = parar o pm2, copiar o arquivo, subir.
- **Transações**: `transaction(db, fn)` (BEGIN/COMMIT/ROLLBACK) nas gravações compostas (importar cartas, gravar
  partida, iniciar torneio, migrar dados do navegador para a conta).

### Tabelas (55)

| Tabela | Chave | Conteúdo | Quem escreve |
|---|---|---|---|
| `cards` | `id` (ex. `OP01-001`) | `set_code`, `name`, `category`, **`data` (JSON `CardData`)**, `provisional` (0/1), `source`, `raw` (JSON da API), `updated_at`, `added_at` (quando a carta entrou no banco pela primeira vez; as regravações não mexem nela, e é NULL nas cartas anteriores à coluna). Índice `cards_set`. | importador, seed, sync de spoilers; `added_at` é lida por `/api/spoilers/recent` |
| `set_releases` | `set_code` | Coleções que viraram oficiais pela lista oficial da Bandai no dia do lançamento e que a optcgapi ainda não publicou: `source` (domínio da lista), `released_at` | `syncSpoilers` (entra quando a lista torna oficial, sai quando a API publica) |
| `card_translations` | `(card_id, lang)` | `text`, `trigger` revisados à mão | seed (de `data/translations`) |
| `card_engine_texts` | `card_id` | Texto para o motor: `text`, `trigger`, `base_key` (hash do texto oficial quando foi escrito; diferente = não vale), `author_id`, `author_name`, `updated_at` | `PUT/DELETE /api/dev/engine-texts/:id` |
| `card_engine_text_history` | `id` | Cada gravação (`action = set`, com o texto) e remoção (`remove`) do texto para o motor, com quem e quando | idem |
| `card_gaps` | `card_id` | Cartas ⚙ (efeito parcial ou manual): `text_key` (hash do texto quando entrou), `first_seen`, `reviewed_at` (null = nova para o Dev). Na criação da tabela, as ⚙ que o banco já tinha entram como vistas | `recordCardGaps` (ao subir o servidor, na sincronização dos spoilers e no `cards:import`), `POST /api/dev/card-gaps/reviewed` |
| `card_images` | `source_url` | CDN própria (`card-cdn/`): endereço de origem da imagem → `object_key`, `hash` (o `?v=`), `lang`, `content_type`, `bytes`; `hash = rejected` = não era imagem | `mirrorCardImages` (importação, sincronização dos spoilers, `--images`) |
| `card_official_images`, `card_official_checks` | `(card_id, variant, region)`, `(region, series)` | Impressões vistas nas listas oficiais da Bandai (`image_url`, `lang`, `label`) e quando cada série foi consultada | `fillOfficialImages` (`card-cdn/official.ts`) |
| `card_local_images` | `object_key` | Imagens que vieram por fora (`--images-from`): `card_id`, `art_id`, `lang`, `hash`, `main` (1 = impressão base), `label`, `content_type`, `bytes`. Reaplicadas nas cartas em toda rodada da CDN | `importLocalImages` / `applyLocalImages` (`card-cdn/local.ts`) |
| `decks` | `id` (`st01-luffy`, `u-xxxxxxxx`) | `name`, `leader`, **`cards` (JSON `[{id,count}]`)**, `kind` (`builtin`/`user`), `owner_hash`, `updated_at` | seed (builtin), `POST/PUT /api/decks` |
| `users` | `id` (`u-` + 12 hex) | `google_sub` (único), `email`, `name`, `picture`, `role` (`player/streamer/organizer/admin/dev`), `playmat_logo` + `playmat_logo_type` + `playmat_logo_at` (logo de quem transmite no playmat; a versão em ms entra no endereço), `hands_delay_s` (atraso de quem vê as mãos, 0–600; null = 3 min), `created_at`, `last_login_at` | login Google, admin |
| `sessions` | `token_hash` | `user_id`, `created_at`, `expires_at` (60 dias) | login/logout |
| `players` | `id` (`p-` + 12 hex) | `owner_hash` (único: `sha256(navegador)` ou `user:<id>`), `name` (público, "Pirata XXXX"), `bounty` (Beries), `ranked_games` | primeira partida/consulta, ranqueada, `PUT /api/players/me` |
| `player_profiles` | `player_id` (FK `players`, `ON DELETE CASCADE`) | Perfil público: `visible`, `leaders`, `matches`, `replays` (0/1), `decks` (JSON com até 6 ids de decks do próprio jogador), `updated_at`. Sem linha = os padrões (visível, com Líderes e partidas, sem replays e sem decks) | `PUT /api/players/me/profile` |
| `deck_lists` | `hash` (16 hex) | `leader`, `cards` (JSON) — lista **exata** e imutável usada numa partida ou salva como versão de um deck | gravação de partida, `upsertDeck` |
| `deck_versions` | `(deck_id, hash)` `WITHOUT ROWID` (FK `decks`, `ON DELETE CASCADE`; `hash` → `deck_lists`) | Versões do deck (C2): cada lista que o deck já teve, `seq` (ordem das gravações) e `saved_at` (última vez que a lista passou a ser a do deck). Na criação, a lista atual de cada deck entra como versão | `upsertDeck` (só quando a lista muda: renomear não cria versão) |
| `matches` | `id` autoincrement | `seed`, `mode`, `deck0`, `deck1`, `winner`, `turns`, `reason`, `format`, `queue`, `first_player`, `bot_level` (nível do bot: `easy`, `normal`, `hard` ou `team`; vazio sem bot), **`replay` (JSON; nas online, com os `engineTexts` do começo da partida, para refazê-la depois com as mesmas regras)**, `created_at` | gravação de partida |
| `match_seats` | `(match_id, seat)` | tabela de **fatos** das estatísticas (uma linha por lado): `controller`, `player_id`, `deck_id`, `deck_hash`, `leader`, `opp_leader`, `opp_controller`, `tier`, `bounty_before/after`, `went_first`, `won`, `mulligan`, `format`, `queue`, `played_at`, `listed` (0 = fora das estatísticas: Livre ou spoilers). Índices `seats_dims`, `seats_matchup`, `seats_player`. | gravação de partida |
| `match_cards` | `(match_id, seat, card_id)` `WITHOUT ROWID` | `copies`, `opening`, `drawn`, `played` por carta do deck. Índice `match_cards_card`. | gravação de partida |
| `live_matches` | `id` (sala) | **`data` (JSON `RoomData`)**: tudo para refazer uma sala online após reinício (inclui `engineTexts`, os textos para o motor do começo da partida, para refazer e derivar as estatísticas com as mesmas regras) | lobby (a cada ação) |
| `yonko_tables` | `id` (mesa) | **`data` (JSON `YonkoTableData`)**: regras, lugares (com os decks), seed de 128 bits e ações de uma mesa do Yonko aberta ou em andamento, para refazê-la após reinício | `YonkoTables` (a cada mudança; apagada quando a mesa fecha) |
| `push_subscriptions` | `endpoint` | `p256dh`, `auth` (chaves do navegador), `owner_hash` (navegador), `user_id` (conta, se logado), `locale`, `matches`, `tournaments`, `friends`, `league`, `queue` (avisos escolhidos), `queue_sent_at` (ms do último aviso de gente na fila, para o limite de um por hora), `tz` (fuso do aparelho, nome IANA; null = conta como `America/Sao_Paulo`). Índices por dono e por conta. | `PUT/DELETE /api/push/subscription`; apagada quando o serviço de push responde 404/410 |
| `friend_codes` | `user_id` | `code` (único: 8 letras do alfabeto das salas, sem 0/O e 1/I), `created_at`. Nasce na primeira vez que a conta abre a lista de amigos | `GET /api/friends` |
| `friendships` | `(user_low, user_high)` (`user_low < user_high`) | Um par de contas: `requested_by` (quem pediu), `status` (`pending`/`accepted`), `created_at`, `accepted_at`. Recusar, cancelar ou desfazer apaga a linha. Índice por `user_high` | `/api/friends/*` |
| `crews` | `id` (`c-` + 10 hex) | Bandos (os times dos jogadores): `name`, `name_key` (sem acentos e em minúsculas; índice único só entre os ativos), `description`, `emblem` (símbolo da lista `CREW_EMBLEMS`), `color` (da paleta `CREW_COLORS`), `logo` (BLOB) + `logo_type` + `logo_at` (logo enviada; a versão em ms entra no endereço), `open` (1 = entra pela lista; 0 = só com convite), `code` (único: convite de 8 letras), `captain_id`, `created_at`, `disbanded_at` (NULL = ativo), `verified` (selo de bando de loja ou clube, dado pelo admin) e `store_id` (a loja parceira do bando verificado) | `/api/crews/*` |
| `crew_members` | `id` autoincrement | Passagens pelos bandos: `crew_id`, `user_id`, `joined_at`, `left_at` (NULL = ainda no bando). Índice único parcial `crew_members_active` (`user_id` com `left_at IS NULL`): uma conta, um bando por vez. A liga atribui os pontos ao bando da passagem em que a atividade caiu | `/api/crews/*` (entrar, sair, remover, desfazer) |
| `leagues` | `id` (`l-` + 10 hex) | Liga por pontos: `name`, `description`, `starts_on` e `ends_on` (AAAA-MM-DD, horário de Brasília, inclusive), `tournaments_planned` (NULL = sem número), **`rules` (JSON `LeagueRules`: pontos de cada atividade, `rankedWinsPerDay`, `crewTop`)**, `published` (0 = rascunho), `created_by`, `created_at`, `updated_at`, **`final` (JSON: o resultado congelado no fim, as 100 primeiras linhas de cada classificação; NULL = não terminou ou foi mexida depois)**, `organizer_id` (a conta Organizador responsável, liga de loja), `sponsor_id` (a loja parceira do cabeçalho) e **`weekly` (JSON `WeeklyTemplate`: o modelo do torneio da semana)**. A classificação ao vivo não é gravada | `/api/admin/leagues*` |
| `league_tournaments` | `(league_id, tournament_id)` `WITHOUT ROWID` | Torneios que contam para a liga (`ON DELETE CASCADE` dos dois lados), `added_at`, `auto` (1 = criado pelo torneio da semana). Índice por torneio | `POST/DELETE /api/admin/leagues/:id/tournaments` |
| `league_adjustments` | `id` autoincrement | Ajuste manual de pontos: `league_id`, `user_id` **ou** `crew_id` (`CHECK`: um dos dois), `points` (pode ser negativo), `reason`, `created_by`, `created_at` | `POST/DELETE /api/admin/leagues/:id/adjustments` |
| `league_trophies` | `(league_id, user_id, kind)` `WITHOUT ROWID` | Troféus do fim da liga: `kind` (`player` = pódio individual; `crew` = pontuou por um bando do pódio), `rank` (1 a 3), `points`, e o bando como era no fim (`crew_id`, `crew_name`, `crew_emblem`, `crew_color`). Índice por conta | `leagues/clock.ts` (congelamento); lido no perfil público |
| `league_notices` | `(league_id, key)` `WITHOUT ROWID` | Avisos da liga já mandados, cada um uma vez: `started`, `lastWeek`, `final`, `over:<conta>:<dia>`, `crew:<bando>:<dia>`, e `ranks` (as posições já foram anotadas), `sent_at` | relógio da liga |
| `league_ranks` | `(league_id, kind, id)` `WITHOUT ROWID` | A última posição vista de cada jogador (`player`) e bando (`crew`), para o aviso de ultrapassagem | relógio da liga |
| `server_keys` | `name` | `value`: par de chaves VAPID gerado na primeira vez (`vapid`), segredo do link do replay (`replay_link`) e dos apelidos de carta do Desafio do dia (`daily`) | servidor |
| `daily_schedule` | `day` (AAAA-MM-DD, horário de Brasília) | Desafio do dia publicado: `challenge_id` (id em `daily/catalog.ts`), `number` (único: o "#N"), `published_at`. Fixo depois de publicado | `GET /api/daily` (publica o próximo da fila na primeira consulta do dia) |
| `daily_results` | `(owner_hash, day)` | Resultado de cada dono (`user:<id>` ou navegador) no dia, a partir de quando abriu a mesa do desafio (linha com 0 tentativas; o cartão da home não conta): `attempts` (tentativas terminadas), `solved_at` (null = ainda não resolveu), `hinted` (pediu a dica antes de resolver), `updated_at`. Índice por dia. A sequência de dias seguidos e a taxa de acerto por desafio saem daqui | `POST /api/daily/play`, `POST /api/daily/hint` |
| `daily_challenges` | `id` (`a-` + 10 hex) | Desafio montado na Administração: `spec` (JSON `ChallengeSpec` com as listas dos dois decks congeladas), `solution` e `wrong` (JSON: ações com os uids reais da mesa montada), `note`, `created_by`, `created_at`. Entra na fila depois do catálogo, na ordem de criação | `POST /api/admin/daily/challenges` (depois de conferido); `DELETE` enquanto não saiu |
| `daily_queue` | `challenge_id` | Fila arrumada na Administração (catálogo e banco): `position` (ordem manual dos que ainda não saíram; NULL = depois deles, na ordem padrão) e `pinned_day` (único: o dia em que o desafio sai; uma data que passou sem publicação deixa de valer); `level` (nível corrigido pela Administração; NULL = o do desafio) e `retired` (1 = fora da fila automática, 0 = de volta, NULL = o padrão do desafio) | `PUT /api/admin/daily/queue`, `PUT /api/admin/daily/challenges/:id/pin`, `PUT /api/admin/daily/challenges/:id/meta` |
| `tournaments` | `id` (`t-` + 10 hex) | configuração, `status`, `round`, `organizer_id`; torneio simulado: `chamber` (id do preset de `data/chamber/`, ou `@express` no torneio expresso), `chamber_size` (jogadores do evento) e `chamber_preset` (JSON do evento congelado na abertura; só o expresso grava, NULL = o preset vem do arquivo) | organizador; `POST /api/tournaments/chamber` e `/express` |
| `tournament_players` | `(tournament_id, user_id)` | `name`, `deck_id`, **`deck` (JSON `DeckList` congelado)**, `seed`, `dropped` | inscrição, início, drop |
| `tournament_virtuals` | `(tournament_id, id)` | Sala do Tempo: `name`, `leader`, `deck_id`, `skill`, `seed` dos jogadores virtuais (`id` = `v:17`, usado em `tournament_matches`) | início da Sala do Tempo |

| `supporter_payments` | `id` (`apoiase:<conta>:<mês>` ou transação do Ko-fi) | `email`, `kind`, `tier`, `amount`, `currency`, `paid_at`, `user_id` | consulta à Apoia.se, webhook do Ko-fi |
| `pot_tournaments` | `month` | `tournament_id`: o torneio ligado ao pote do mês (inscrição só de Almirantes) | admin, pote |
| `pot_payouts` | `month`, `place` | `user_id`, `name`, `amount`, `paid_at`: prêmios do pote já pagos (Pix) | admin, pote |
| `tournament_quota` | `tournament_id` | `organizer_id`, `created_at`: torneios criados pela cota de apoiador (legado; a cota acabou) | criação de torneio |
| `tournament_invites` | `(tournament_id, user_id)` | `accepted_at`: quem aceitou o convite de um torneio privado (vê o torneio e pode se inscrever) | aceitar o convite; o organizador remove |
| `sponsors` | `id` (`sp-` + 8 hex) | `name`, `url`, `offer`, `placements`, `starts_at`, `ends_at`, `sort`, `logo` (BLOB), `logo_type` | admin |
| `tournament_matches` | `id` autoincrement | `round`, `stage` (`swiss`/`elim`), `table_no`, `p1`, `p2` (null = bye), `best_of`, `wins1`, `wins2`, `result`, `next_first`, `room_id`, `match_id`, `reported_by` | avanço de rodada, fim de jogo online, organizador |
| `api_tokens` | `id` (`tk-` + 12 hex) | `token_hash` (sha256, único), `user_id`, `client_id` (null = pessoal), `kind` (`personal/access/refresh`), `name`, `scopes`, `parent_id` (access → refresh), `expires_at`, `last_used_at`, `revoked_at`. Índice por conta. | `/api/tokens`, `/api/oauth/token`, revogações |
| `oauth_clients` | `id` (`sweetapp`) | `name`, `secret_hash`, `redirect_uris` (JSON, igualdade exata), `scopes`, `webhook_url`, `webhook_secret` (em claro: assina os avisos) | `oauth-client-cli.ts` |
| `oauth_codes` | `code_hash` | `client_id`, `user_id`, `scopes`, `redirect_uri`, `code_challenge` (S256), `expires_at` (5 min), `used_at`, `token_id` (refresh emitido; revogado se o code for reusado) | consentimento, `/api/oauth/token` |
| `global_stats_queues` | `queue` (chave da fila na OPTCG Logpose API, ex. `lw`) | `name`, `sort`, `last_modified` (do JSON na API), `fetched_at`, **`body` (JSON `GlobalSnapshot`: Líderes e matchups normalizados)** | sync do meta global (`stats/global.ts`) |
| `global_stats_history` | `(queue, day)` | `body` (JSON `[[leader, games, wins], …]`): resumo diário dos Líderes de cada fila, para a tendência | sync do meta global (um por dia) |
| `bot_feedback` | `id` autoincrement | Correções do Bot do Time: `match_id`, `user_id`, `kind` (`mark`/`rating`), `bot_level`, `bot_seat`, `bot_deck`, `leader`, `opp_leader`, `action_index`, `step` (o passo da linha marcado), `turn`, `bot_action` (JSON), `expected` (JSON), **`position` (JSON: a visão do bot na jogada)**, `rating`, `comment`, `status` (`open/test/fixed/dismissed`), `note`, `resolved_at/by` | `POST /api/bot/feedback`, admin |
| `bot_reports` | `id` autoincrement | Relatório de uma partida contra o Bot do Time (o texto que a mesa monta com os passos marcados como errados): `match_id`, `user_id`, `bot_level`, `bot_deck`, `leader`, `opp_leader`, `rating`, `marks`, **`report` (markdown)**, `used_at/by`, `created_at`; um por pessoa e partida (o reenvio substitui) | `POST /api/bot/feedback`, admin |
| `meta_profiles` | `deck_id` | Guia (`guide`, markdown) e perfil (`profile`, JSON `DeckProfile`) de um deck do meta salvos pela tela "Bot do Time", por cima dos arquivos de `data/decks/meta` (a semente); `updated_by`, `updated_at` | `PUT /api/bot/profiles/:id` |
| `meta_packs` | `id` (dia local da execução, `AAAA-MM-DD`) | Pacote do meta da rotina semanal ([`plano-rotina-do-meta.md`](plano-rotina-do-meta.md)): `created_at`, `source` (`tournaments`: Líderes do top 8 dos torneios da semana; `meta`: sem torneio, os do meta semanal), `leaders` (quantos) e **`body` (JSON `MetaPack`)**: por Líder, o dossiê das decisões, a lista média, os confrontos e o deck do meta que já existe; a composição de Counter por Líder; as cartas citadas. Sem nome nem conta de jogador. Ficam os 12 mais novos | `meta-pack-cli` (a agenda, `POST /api/meta-pack/run` ou à mão) |
| `guide_reviews` | `deck_id` (o id do rascunho) | Revisão de um rascunho de guia pelo Dev ([`plano-rotina-do-meta.md`](plano-rotina-do-meta.md), fase 2): `round` (a rodada do rascunho a que as respostas pertencem; respostas de outra rodada são ignoradas), `answers` (JSON `{ id do ponto: resposta }`), `notes`, `reviewed_at` e `reviewed_by` (NULL = não revisado), `updated_at`. O rascunho em si (texto e pontos) está em `data/decks/meta/drafts/` | `PUT /api/meta-guides/:id` |
| `monitor_errors` | `id` (impressão digital, 16 hex) | Erros do monitoramento (A2), agrupados: `source` (`server`/`web`), `kind` (`route`, `uncaught`, `rejection`, `window`, `promise`, `render`, `test`), `message`, `stack`, `url` (rota ou caminho, sem query), `status`, `release`, `user_agent`, `count`, `first_seen`, `last_seen`, `resolved_at` (null = aberto; o mesmo erro de novo reabre). Sem conta nem IP; no máximo 500 linhas (saem as mais antigas por `last_seen`). Índice por `last_seen` | hook `onError` (5xx), `watchProcess`, `POST /api/monitor/errors`; admin resolve e apaga |
| `monitor_sse_hours` | `(hour, channel)` `WITHOUT ROWID` | Canais SSE por hora (UTC, `AAAA-MM-DDTHH`) e canal (`online`/`yonko`): `opened`, `client_closed` (o navegador fechou: saída normal ou queda), `server_closed`, `reconnects` (o canal caiu e foi reaberto), `returns` (o mesmo lugar abriu de novo em até 2 min), `peak`, `seconds` (duração somada). Até 04/12/2026 `reconnects` somava as duas coisas. Somado a cada minuto (o deploy não zera a hora); 30 dias | `SseMetrics.flush` |
| `sqlite_sequence` | — | interna (autoincrement) | — |

Diagrama das relações principais:

```
users 1──n sessions            users 1──n tournaments (organizer_id)
users 1──1 friend_codes        users n──n users (friendships: user_low, user_high)
users 1──n crew_members n──1 crews (captain_id → users)
leagues 1──n league_tournaments n──1 tournaments      leagues 1──n league_adjustments (user_id | crew_id)
leagues 1──n league_trophies n──1 users                leagues 1──n league_notices, league_ranks
users 1──n api_tokens ──(client_id)──> oauth_clients 1──n oauth_codes
users 1──n tournament_players n──1 tournaments 1──n tournament_matches ──(match_id)──> matches
players (owner_hash = user:<id> | sha256(navegador))
matches 1──2 match_seats ──n match_cards
match_seats ──(deck_hash)──> deck_lists
decks 1──n deck_versions ──(hash)──> deck_lists
match_seats ──(player_id)──> players 1──1 player_profiles
decks (owner_hash → players.owner_hash, por convenção, sem FK)
cards (sem FK; decks e partidas referenciam por id textual)
```

### Tamanho em disco (medido)

| Item | Tamanho |
|---|---|
| Uma carta (`cards.data`) | ~450 B de JSON (735 cartas provisórias = 331 KB); com `raw` da API, ~2× |
| Uma partida completa (`matches.replay` + 2 `match_seats` + ~32 `match_cards`) | **~10 KB** (replay ≈ 6,7 KB médio, 9 KB máx.) |
| Uma sala online em andamento (`live_matches.data`) | 4–5,5 KB (cresce ~40 B por ação) |
| Banco de teste com 735 cartas, 36 decks e 70 partidas | 1,8 MB + WAL |

Estimativa: **100 mil partidas ≈ 1 GB**. O disco de 50 GB da VPS não é um limite realista no horizonte do produto; o
limite relevante é o tempo das consultas de estatísticas (seção 15).

---

## 8. Cartas: aquisição e armazenamento

### Onde cada informação fica

| Informação | Onde | Formato |
|---|---|---|
| Dados da carta (id, nome, categoria, cores, custo, Vida, poder, counter, atributos, tipos, texto, trigger, coleção, raridade, URL da imagem, notas, aliases, marca de spoiler) | `cards.data` | JSON `CardData` (`packages/engine/src/types.ts:14-41`) |
| Resposta original da API (para remapear sem baixar de novo) | `cards.raw` | JSON bruto da optcgapi |
| Origem e status | `cards.source` (`api:optcgapi.com`, `api:cardkaizoku.com`, `api:arquivo`, `fixture:<arquivo>.json`, `spoiler:<arquivo>.json`, `spoiler:feed:optcgleaks.com`, `spoiler:feed:cardkaizoku.com`), `cards.provisional` | texto / 0-1 |
| Tradução revisada | `card_translations` (`lang = 'pt'`) | texto |
| Tradução automática | **não é gravada**: calculada por `translateCardPt` a cada resposta, com cache em memória (até 20.000 entradas) | — |
| Efeito automatizado (DSL) | **não é gravado**: `buildCardDef` calcula a partir do texto (parser) ou de `CARD_SCRIPTS` em tempo de execução | — |
| Erratas e correções de fonte | código (`errata.ts`, `source-fixes.ts`), aplicadas ao ler e ao gravar (`fixCard`) | — |
| Imagem | **não é armazenada**: só a URL em `data.imageUrl`; o navegador baixa do site de origem | URL |
| Artes alternativas | `data.arts` (`CardArt[]`: `id` = nome do arquivo da imagem, `imageUrl`, `label`, `spoiler` = coleção do feed de spoilers de onde veio, se veio de um); a importação parcial junta às já gravadas (`keepArts`) | JSON |
| Arte escolhida no deck | `decks.arts` (número da carta -> `CardArt.id`), fora de `decks.cards` (não muda o `deckHash`) | JSON |
| Cartas provisórias (antes da primeira importação) | `data/cards/*.json` (750 cartas escritas de memória, `provisional: true`) | JSON `{set, title, provisional, note, cards: CardData[]}` |
| Tipos conhecidos | `data/card-types.json` (172) | JSON |

O que o navegador recebe (`ApiCard`, `present.ts`): `CardData` + `provisional` + `i18n.pt = {text, trigger, source}`;
com `CARD_IMAGES=off`, `imageUrl` e `arts` são removidos antes de sair.

### Cartas oficiais (optcgapi.com)

Fonte: `https://optcgapi.com/api` (`CARD_API_BASE`). Endpoints usados:

| Uso | URL |
|---|---|
| Starter deck | `/decks/ST-xx/` |
| Booster / extra / premium | `/sets/OP-xx/` (`EB-xx`, `PRB-xx`) |
| `--all` | `/allSetCards/`, `/allSTCards/`, `/allPromos/` |
| Sync de spoilers | `/allSets/`, `/allDecks/`, `/sets/<id>/`, `/decks/<id>/`, `/sets/card/<id>/` |

Fluxo do `npm run cards:import -- [coleções | --all | --file x.json] [--dry-run]` (`import-cards.ts`):

0. Monta a cadeia de `CARD_SOURCES` (padrão `optcgapi`; com `--file`, só a optcgapi) e busca cada fonte em sequência.
   Uma fonte que falha é pulada (com aviso); sem nenhuma, a importação aborta. Os passos 1 a 4 são os da optcgapi
   (`card-sources/optcgapi.ts` + `optcgapi.ts`); o Cardkaizoku (`card-sources/cardkaizoku.ts`) lê
   `https://cdn.cardkaizoku.com/manifest.json` → `cardData.current` (um JSON com todas as cartas).
1. Uma requisição por endpoint, **em sequência**, `fetch` nativo com `user-agent: gumgumfight-importer`. Sem retry nem
   atraso.
2. Monta o vocabulário de tipos (`data/card-types.json` + tipos citados nos textos).
3. `mapApiResponse` sobre **todas** as linhas de uma vez: agrupa por id (versões alternativas, reimpressões em starter
   deck), escolhe a linha primária (`card_image_id === id`), decide `power/cost/counter/life/colors/attributes` por
   maioria entre as linhas, escolhe o texto que o parser entende melhor, limpa nome (`(Parallel)`, `(025)`, `[Winner]`…),
   separa notas de errata (`notes`), `[Trigger]` (`trigger`), aliases ("Also treat this card's name as…"),
   divide tipos pelo maior tipo conhecido.
4. Ignora: DON!!, categorias desconhecidas, promos reimpressas de coleção (`set_name` com "promotion") e líderes só de
   evento (P-700/800/900). Sufixos `_r1`/`_p1` viram o número base.
5. `resolveChain` (`card-sources/chain.ts`) junta as fontes carta a carta: vence a primeira que tem a carta; campo vazio
   vem da seguinte; campos fracos da fonte (Cardkaizoku: custo, poder, contador, Vida, cores) vêm da seguinte quando ela
   tem a carta; o texto da vencedora só fica se `parseCard` não deixar mais habilidades sem entender que o da seguinte;
   imagem e artes da primeira fonte com imagem. Fonte que mistura spoilers (Cardkaizoku) só traz coleções confirmadas
   por outra fonte oficial ou pelo banco, e promos que outra fonte tem ou que estão à venda (`products` não vazio).
   Relatório (fonte por coleção, campos completados, divergências) no console e em `card-source-diff.json` ao lado do banco.
6. `upsertCards(provisional: false, source: 'api:<fonte vencedora>', raw, artOnly)` numa transação. Cartas oficiais
   **substituem** provisórias e spoilers; o inverso nunca acontece.
7. **Impressões de outra coleção** (`artOnly`): a resposta de uma coleção só traz as cartas antigas reimpressas nela com
   arte nova (SP) sem a impressão original (grupo sem linha `primary` nem `ownSet`). `mapApiResponse` devolve esses
   números em `artOnly`, com todas as artes em `arts`; `resolveChain` mantém a marca quando nenhuma fonte tem a carta
   inteira. No `upsertCards`, a carta que já é oficial só ganha as artes novas (`addArts`: dados, imagem e `source` não
   mudam); a que o banco não tem (ou só como provisória) entra inteira. Uma arte oficial nova tira as de spoiler
   (`CardArt.spoiler`) da carta, tanto no `addArts` quanto no `keepArts`.

Em produção a importação roda na VPS: manualmente (`node release/server/import-cards.mjs` com o `DB_PATH`
compartilhado) ou pelo input `import_sets` do workflow (`remote-deploy.sh` chama o importador depois do deploy).

### Cartas não oficiais

**Provisórias** (`data/cards`): copiadas de memória antes de a coleção ser importada; entram a cada início
(`seed`) com `provisional = 1` e são puladas quando a carta já veio da API.

**Spoilers** (coleções ainda não lançadas; hoje EB06 e OP19, `data/spoilers/<set>.json`):

- Arquivo: `{set, title, release, feed: true, source, url, cards: []}` (`feed: "optcgleaks"` dos arquivos antigos também liga). `cards` aceita cartas escritas à mão
  (mesmo `CardData`), com prioridade sobre o feed; cartas sem id válido (`/^[A-Z]+\d*-\d+$/`), nome ou categoria são
  ignoradas e logadas.
- Feed: `https://images.optcgleaks.com/<set>/<set>.json`. As cartas vêm do array `cards` (`unknown_id_cards` fica de
  fora). Mapeamento em `spoiler-feed.ts`: entidades HTML, aspas tipográficas, `<br>`, `NOTE:` → `notes`, `<Blocker>` →
  `[Blocker]`, imagem `https://images.optcgleaks.com/<set>/images/<image.id>.webp` (a "Base Art"),
  `spoiler: {source: 'optcgleaks.com', url}`. As outras imagens de `images` viram `arts` com `spoiler: '<SET>'`
  ("Alt-Art" → `label` "Alternate Art", "SP Alt-Art" → "SP"). `sp_cards` (cartas reimpressas na coleção com arte nova):
  a da própria coleção soma a arte à carta; as de outras coleções saem em `extraArts` e `syncSpoilerArts` as põe na
  carta já gravada (oficial ou não), sem mexer no resto. Uma rodada completa tira as artes de spoiler que o site não
  traz mais; com uma fonte fora do ar, nada sai.
- `refreshSpoilerFeeds`: busca a coleção em cada fonte de `SPOILER_SOURCES` (404 = a fonte não tem) e junta com
  `resolveChain`; pula a coleção se já há cartas oficiais dela (menos `P`, que sai carta a carta); resposta vazia ou
  qualquer fonte com erro não apaga nada; grava com `provisional = 1`, `source = 'spoiler:feed:<fonte vencedora>'` e
  `spoiler.source` da vencedora; `pruneSpoilers` (`spoiler:feed:%`) remove as que saíram de todas as fontes.
- `syncSpoilers`: pega as coleções com spoilers pendentes, procura em `/allSets/` e `/allDecks/`; se não listada, tenta
  `/sets/card/<primeiro id>/` e, achando, busca as demais uma a uma; promos pendentes buscam `/allPromos/`. 404 = "ainda
  não publicada". O que vier passa pela cadeia de `CARD_SOURCES` (as outras fontes só nas coleções que a API publicou)
  e é importado como oficial (`provisional = 0`); a etiqueta SPOILER some sem mexer nos decks (o número não muda).
- **Lista oficial no lançamento** (`officialList`; `CARD_RELEASE_SOURCE`, padrão ligado): para a coleção que a API não
  trouxe, com data de lançamento menor ou igual à data de hoje em Brasília (`brasiliaDate`) e ainda sem cartas
  oficiais. A data vem de `officialReleaseDates` (`<lista>/products/?subcategory=boosters&page=1`, e `decks` para os
  `ST`: o `datetime` do `<time class="newsDate">` de cada `<li class="linkListColBox">`, pelo código entre colchetes
  do título), consultada só enquanto há coleção em spoiler esperando; sem a página ou sem a coleção nela, vale o
  `release` do arquivo de spoilers (`SpoilerSyncResult.releases` traz as duas, e a rodada avisa no log quando
  divergem). Com a data vencida, `bandaiSource` (`card-sources/bandai.ts`) lê `<lista>/cardlist/` e a página `?series=<id>` da coleção;
  cada `<dl class="modalCol">` vira uma linha no formato da optcgapi (`parseListRows`: Vida do Líder, poder "-" de
  Personagem = 0, `[Trigger]` no fim do texto, "−" → "-", "(Alternate Art)"/"(SP)"/"(TR)" no nome das impressões
  `_p*`) e passa por `mapApiBodies`, como uma resposta da API. A camada da lista entra logo depois da optcgapi em
  `resolveChain` e a coleção fica em `set_releases`. Sem a CDN própria a fonte não traz imagem nem artes (a lista
  responde `Cross-Origin-Resource-Policy: same-site`) e `upsertCards(keepImage)` mantém as que a carta tinha. Coleções
  em `set_releases` continuam sendo procuradas na API (pela primeira carta oficial delas) e relidas da lista a cada
  rodada; quando a API publica, a importação dela vale e a linha sai. Tráfego por rodada: 1 ou 2 páginas de produtos
  enquanto há coleção em spoiler com lançamento por vir, e 2 requisições à lista de cartas (com 1 s entre elas)
  enquanto há coleção lançada esperando a API.
- Agendamento: dentro do processo da API, 15 s após subir e depois a cada `SPOILER_SYNC` horas (padrão 6, `off`
  desliga). Tráfego: ~2 requisições ao optcgleaks + 2 à optcgapi por rodada (mais uma por carta pendente quando a
  coleção aparece). Também executável à mão: `npm run cards:import -- --spoilers`.

### Conferência contra a lista oficial da Bandai

`npm run cards:check-official` faz scraping de `https://en.onepiece-cardgame.com/cardlist/` (uma requisição por série)
e compara nomes e tipos com a optcgapi; imprime entradas prontas para `SOURCE_FIXES`. `npm run translations:check`
traduz a base inteira e lista traduções parciais/suspeitas. Nenhum dos dois grava no banco.

---

## 9. Partidas: o que é gravado, onde e em que formato

### Três tipos de partida

| Tipo | Motor roda em | Gravação | `matches.mode` | `queue` |
|---|---|---|---|---|
| Contra o bot (navegador) | navegador | o navegador envia o replay em `POST /api/matches`; o servidor **refaz** com o motor e só grava o que confere (422 se não confere) | `bot` (ou `demo`) | sempre `casual` |
| Treino contra o bot transmitido | servidor | o próprio servidor grava ao terminar | `bot` | `casual` |
| Online (privada, casual, ranqueada, torneio) | servidor | o próprio servidor grava ao terminar (`finishMatch`, `online/routes.ts`) — **única origem da ranqueada e do torneio** | `online` | `casual`, `ranked`, `tournament` |

Nunca se grava `timeout` vindo do navegador (400), nem partidas que não chegaram a `gameover`, nem com mais de 5.000 ações.

### `matches` — a partida e o replay

```jsonc
// matches.replay (JSON), exemplo real (partida online/treino)
{
  "seed": 0,                                   // 32 bits (partidas locais) — 0 quando há seed128
  "seed128": [-1069289030, 968621512, 122305885, -1961103912],   // partidas online (sfc32)
  "chooseFirst": true,                         // o vencedor do dado escolheu quem começa
  "firstPlayer": 0,                            // quando não houve escolha (jogo 2+ de torneio, replays antigos)
  "legacySetup": true,                         // só partidas começadas antes do REPLAY_VERSION 9
  "decks": [ { "id": "st01-luffy", "name": "...", "leader": "ST01-001", "cards": [ { "id": "ST01-002", "count": 4 }, ... ] },
             { "id": "st02-kid",  ... } ],
  "actions": [ { "type": "mulligan", "player": 0, "redraw": false }, { "type": "playCard", "player": 0, "uid": "c7" }, ... ],
  "winner": 0, "reasonKey": "log.winNoLife"   // resultado, para quem lê o arquivo sem rodar o motor (partidas novas)
}
```

Colunas: `seed`, `mode`, `deck0`/`deck1` (id do deck salvo ou, se não houver, o hash da lista), `winner` (0/1/null),
`turns`, `reason` (texto, ex. "O líder de B recebeu dano sem cartas de Vida."), `format`, `queue`, `first_player`,
`bot_level`, `created_at`. Com `replay` + `cards` dá para **recalcular qualquer estatística** do zero.

`bot_level` (D18) é o nível do bot quando um dos lados é o bot: a sala do servidor grava o dela (sem nível, `hard`);
o treino do navegador manda `botLevel` em `POST /api/matches`, e o `team` só vale de quem é do Time (de outra conta
fica vazio). Uma nota ou marcação com o nível (`POST /api/bot/feedback`) completa a partida que ficou sem ele. Ao
criar a coluna, a migração (`migrateBotLevel`) deu o nível às partidas antigas onde ele era sabido: as de torneio com
bot (a Sala do Tempo joga sempre com o `team`) e as que tinham nota, marcação ou relatório com o nível. Índice
`matches_bot_level(bot_level, created_at)`: o placar do Bot do Time contra o Time (`GET /api/bot/scoreboard`) lê
por ele.

### `match_seats` — fatos para as estatísticas (uma linha por lado)

Exemplo real: `{match_id: 1, seat: 0, controller: 'human', player_id: 'p-f13af83f10ff', deck_id: 'st01-luffy',
deck_hash: '516c98a7693dc589', leader: 'ST01-001', opp_leader: 'ST02-001', opp_controller: 'bot', tier: 'east-blue',
bounty_before: 0, bounty_after: 0, went_first: 1, won: 1, mulligan: 0, format: 'egb', queue: 'casual',
played_at: '2026-10-08 14:57:55'}`. Todos os filtros da tela de estatísticas (formato, fila, oponente, tier, Líder,
matchup, ordem do turno, período, "só minhas") resolvem só nesta tabela, sem join.

### `match_cards` — desempenho por carta

Uma linha por carta do deck (menos o Líder): `copies` (no deck), `opening` (na mão mantida após o mulligan), `drawn`
(passou pela mão depois do mulligan), `played` (jogada da mão, inclui Counter, descontando `cancel`). Tudo é derivado
pelo servidor ao refazer o replay (`stats/derive.ts`), nunca informado pelo navegador.

### `deck_lists` — a lista exata

`hash = sha256("LEADER|4xOP01-016|…")[0:16]`. Guarda a lista no momento da partida, porque o deck salvo pode mudar
depois. `GET /api/stats/cards?deck=<hash>` usa essa chave.

### `deck_versions` — versões do deck (`decks/versions.ts`)

`upsertDeck` chama `recordDeckVersion`: se o hash da lista nova não é o da última versão do deck, grava a lista em
`deck_lists` e a versão (ou, se a lista já foi do deck antes, sobe o `seq` e o `saved_at` dela). `GET
/api/decks/:id/versions` junta essas versões com as listas que só aparecem em `match_seats` (`deck_id` do deck,
`controller = 'human'`, partidas de antes das versões), ordena pela data (`saved_at`, ou a primeira partida) e devolve,
da mais nova para a mais antiga (até 50, com `total`): `number`, `leader`, `cards`, `savedAt`, `firstPlayedAt`,
`lastPlayedAt`, `games`, `wins`, `losses`, `draws` (`matches.winner IS NULL`), `winRate`, `current` (hash igual ao da
lista salva agora) e `diff` (`deckListDiff` do motor contra a versão anterior: Líder trocado, cartas que entraram e
que saíram, com as cópias de antes e de depois).

### `players` — perfil e recompensa

Criado na primeira partida ou consulta. `bounty` só muda na ranqueada entre duas contas distintas:
`esperado = 1 / (1 + 10^((deles − meu) / 20000))`, `delta = round(2000 × (resultado − esperado))`, nunca abaixo de 0.
Tiers (`stats/catalog.ts`): East Blue 0–5.000, Paradise até 20.000, Novo Mundo até 50.000, Supernova até 100.000,
Shichibukai até 250.000, Yonkou acima. `tier` gravado em `match_seats` é o da hora da partida.

### `player_profiles` — perfil público (`profiles/`)

`GET /api/profiles/:id` (pública) monta a página aberta por `/?perfil=<id>`: o cartaz (`players`: nome, `bounty`,
tier, `ranked_games`, `created_at`), os Líderes mais jogados e o total (`match_seats` do jogador com `controller =
'human'`), as 10 partidas mais recentes e os decks escolhidos (`decks` com `kind = 'user'` e o mesmo `owner_hash`,
com as partidas de cada um). As seções desligadas vêm `null`; o dono recebe também `settings` e `mine: true`.

- **Fora de tudo**: partidas de torneio que ainda não terminou (a mesma condição de `hideLiveTournaments` nas
  estatísticas). Do oponente sai só `oppLeader` e `oppController`, nunca o nome nem o id.
- **Perfil escondido** (`visible = 0`) e id malformado ou inexistente respondem o mesmo 404 `profileNotFound`; o dono
  continua vendo a própria página.
- **Replay** (`GET /api/profiles/:id/matches/:m/replay`, o mesmo arquivo de `matchReplay`): só com `matches` e
  `replays` ligados no perfil do dono, numa partida dele que o perfil mostra, e contra um bot, contra o próprio dono ou
  contra alguém com `visible` e `replays` ligados (o replay traz a mão e o deck do oponente). Fora disso, 403
  `profileReplayHidden` (o campo `replay` da partida já diz se abre).

### `live_matches` — partidas online em andamento

`data` é o `RoomData` da sala (`online/room.ts`): `id`, `code`, `queue`, `format`, `createdAt`, `seats[]` (dono,
conta, nome, bounty, tier, deck congelado, **token do assento**, `bot`), `seed128`, `chooseFirst`, `aliasSalt`,
`actions[]`, `remaining[2]` (relógios em ms), `result`, `rematch`, `tournament`, `firstPlayer`, `replayVersion`.
É regravada a cada ação (`INSERT … ON CONFLICT DO UPDATE`) e apagada quando a sala é fechada pelo varredor. Ao
reiniciar, o processo novo lê a tabela, refaz cada partida com o motor e os navegadores reconectam; o tempo fora do ar
não conta para nenhum relógio. Salas que não puderem ser refeitas (motor mudou) são descartadas com log.

---

## 10. Contas, perfis e sessões

- **Login**: só Google Identity Services. O navegador recebe um ID token (JWT RS256) e envia em
  `POST /api/auth/google {credential}`. O servidor busca as chaves públicas em
  `https://www.googleapis.com/oauth2/v3/certs` (cache em memória pelo `max-age`, refetch no máximo 1×/60 s para `kid`
  desconhecido) e confere assinatura, `iss`, `aud = GOOGLE_CLIENT_ID`, `exp`/`iat` (tolerância 60 s), `sub`.
- **Sessão**: cookie `gg_session` (`HttpOnly; SameSite=Lax; Path=/; Secure` em HTTPS), 60 dias; no banco só
  `sha256(token)`. Login apaga a sessão anterior e as expiradas.
- **Perfis** (`users.role`): `player`, `streamer` (vê mãos ao assistir, com atraso, e troca a logo do playmat), `organizer` (tudo do `streamer`, e cria/gerencia torneios), `admin`
  (gerencia tudo, muda perfis), `dev` (admin + telas de desenvolvimento). `ADMIN_EMAILS` promove a admin no login com
  e-mail verificado. **Judge** não é perfil da conta: é um papel por torneio (`tournament_judges`, seção 12).
- **Migração do navegador para a conta** (`claimBrowserData`): no primeiro login, decks `user` do `owner_hash` do
  navegador passam para `user:<id>`; o perfil de estatísticas é fundido (partidas reapontadas, perfil do navegador
  apagado se a conta já tinha um).
- **Privacidade**: o nome da conta Google nunca aparece para outros; o nome público é o de `players.name`.
- **Time** (`users.team`): marca à parte do perfil e do plano (a sincronização da Apoia.se não a toca): joga contra o Bot do
  Time, entra na seção "Sala do Tempo" e envia correções (`isTeam`: a marca ou o perfil Dev; admin sem a marca não).
  Só o Dev dá ou tira a marca.
- **Plano de apoio** (`users.supporter_tier`, `supporter_until`, `supporter_source`, `supporter_public`): Grumete,
  Capitão ou Almirante (`apps/server/src/support/tiers.ts`). Vem da Apoia.se (`support/apoiase.ts`): o
  servidor consulta `GET https://api.apoia.se/backers/charges/<e-mail>` no login, em `POST /api/support/apoiase/sync`
  e a cada 6 h para quem tem plano de lá; o plano sai do valor pago no mês e vale até o dia 10 do mês seguinte. Também
  pode vir do webhook do Ko-fi (opcional, `POST /api/support/kofi`) ou ser dado à mão pelo admin.
  O que cada plano libera (cada um inclui os de baixo): Grumete (R$ 5), o uso de cartas de arte alternativa (AA) no
  construtor de decks; ao salvar (`POST`/`PUT /api/decks`), o servidor tira as artes novas de quem não tem o plano,
  mas mantém as que o deck já tinha (copiar um deck não leva as artes); com o apoio desligado, as artes ficam livres; Capitão (R$ 10), Estatísticas Pro
  (`/api/stats*` restringe a `queue=casual` sem o plano, salvo `mine=1`) e detalhamento dos decks (`/api/decks/:id/details`, `decks/details.ts`); Almirante (R$ 15),
  o torneio mensal premiado pelo pote (R$ 10 de cada apoio; ver `support/pot.ts` e `docs/apoio/README.md`). A cota de torneios dos apoiadores (públicos ou privados) foi removida: `tournament_quota` fica só como legado
  (torneios antigos da cota seguem geridos por quem os criou; ninguém mais cria torneio pelo plano). A inscrição
  antecipada de 48 h dos Almirantes também saiu; a coluna `tournaments.priority_until` é apagada na migração.
  Admins têm todos os benefícios. Sem nenhuma variável `SUPPORT_*`, nada disso é exigido (estatísticas abertas).
- **Lojas parceiras** (`sponsors`, logo em BLOB validado pelos bytes, só PNG/JPEG/WebP): `GET /api/sponsors`,
  cadastro em `/api/admin/sponsors`. O prêmio anunciado e a loja patrocinadora de um torneio (`tournaments.prize`,
  `sponsor_id`) são campos só do admin (seção "Prêmio e loja" do formulário). `tournaments.official` é o selo do antigo
  torneio do time (Torneio da Tripulação): ninguém mais o marca, e só os torneios de antes o mostram. Partidas de torneio
  só entram nas estatísticas de todos depois que o torneio termina (as de torneio privado, nunca).

### API para parceiros (`partners/`)

Um app parceiro age em nome do usuário com um **token de acesso** em `Authorization: Bearer` (a terceira identidade,
ao lado do cookie e do `x-deck-owner`). Visão de usuário, rotas e scopes estão no `README.md` ("API para parceiros");
aqui, o desenho:

- **Tokens** (`store.ts`): prefixo legível + 32 bytes aleatórios em base64url (`ggf_pat_` pessoal, `ggf_at_` access,
  `ggf_rt_` refresh, `ggf_cs_` client_secret, `ggf_whs_` webhook_secret); no banco só `sha256`. Pessoal: sem validade,
  até 10 ativos por conta. OAuth: access 1 h (`parent_id` = o refresh), refresh 90 dias renovado a cada uso.
- **Middleware** (`tokens.ts`, hook `onRequest` global, só em `/api/*` com esquema `Bearer`; `/api/internal/*` tem o
  próprio Bearer): acha o token pelo hash; 401 `invalid_token` se não existe, revogado, expirado, é refresh ou a conta
  sumiu; **allowlist** pelo `config.scope` da rota (sem ele, 403 `token_not_allowed`; faltando o scope, 403
  `insufficient_scope`); janela deslizante de 120 req/min por token em memória (429 + `Retry-After`); preenche
  `req.apiAuth` (`{ token, user (role forçado a player), scopes }`), que `registerAuth().viewer` consulta antes do
  cookie; `last_used_at` é gravado no máximo 1×/min por token. O logger do Fastify tem `redact` em
  `req.headers.authorization`.
- **Rotas liberadas** (`config: { scope }`): `profile` → `/api/auth/me` (resposta reduzida), `/api/players/me`;
  `decks:read` → `GET /api/decks` (`mine=1` filtra por dono; os decks de quem pede trazem a lista `cards`), `GET /api/decks/:id` e `GET /api/decks/:id/versions` (os próprios e os prontos);
  `decks:write` → `POST/PUT/DELETE /api/decks` (o `PUT` aceita `expectedUpdatedAt`/`If-Unmodified-Since` e responde
  409 `deck_conflict` com a versão atual; o resumo dos decks ganhou `deckHash`); `matches:read` →
  `GET /api/players/me/matches` (`matches.ts`: `match_seats` por `player_id`, `since`, `cursor` = `match_id`, até 100),
  `GET /api/matches/:id` (resumo com `seats[].cards` de `match_cards`; o lado do oponente vem `null` fora de torneio
  encerrado), `GET /api/matches/:id/replay`, `POST /api/matches/:id/replay-link`; `stats:read` → `/api/stats*`.
- **Tela "Apps conectados"** (`/api/tokens`, só com cookie): lista tokens pessoais e apps autorizados (um por
  `client_id` com refresh ativo), cria (`{ name, scopes }`) e revoga (um app = todos os tokens dele para a conta).
- **OAuth** (`oauth.ts`): `GET /oauth/authorize` confere `client_id` e `redirect_uri` (igualdade exata; erro = página
  HTML sem redirecionar), `state`, `S256` e os scopes (erro = volta com `?error=`), e responde o `index.html` com
  `X-Frame-Options: DENY`; o `App.tsx` abre a tela `OAuthConsent` nesse caminho, que usa `GET/POST
  /api/oauth/consent` (cookie). `POST /api/oauth/token` (form ou JSON; cliente no corpo ou em Basic; 10/min por
  cliente): `authorization_code` confere code (hash, 5 min, uso único, mesmo cliente e `redirect_uri`,
  `sha256(code_verifier)` em base64url = `code_challenge`) e emite o par; reuso do code revoga o refresh gravado em
  `oauth_codes.token_id`; `refresh_token` revoga o antigo (e os access dele) e emite outro; refresh já revogado
  derruba toda a cadeia do cliente naquela conta. `POST /api/oauth/revoke` sempre 200.
  Cadastro de clientes: `npm run oauth:client -- add|list|secret|webhook|remove` (`oauth-client-cli.ts`, também no
  pacote de produção).
- **Webhook** (`webhook.ts`, `WebhookDispatcher`): chamado com o `matchId` depois de `recordMatch` (`finishMatch` em
  `online/routes.ts` e `POST /api/matches`). Para cada lado humano com conta, os clientes com `webhook_url` que a
  conta autorizou com `matches:read` recebem `POST` com o evento (`match.finished`, `id` `evt-…`, `userId`, `matchId`,
  `queue`, `format`, `won`), `X-GGF-Timestamp` e `X-GGF-Signature` (`sha256=` + HMAC-SHA256 do segredo sobre
  `<timestamp>.<corpo>`). Depois da resposta, timeout 5 s, `redirect: 'manual'`, só https em produção; sem 2xx, tenta
  de novo após 1 e 10 min (em memória) e desiste com log. `app.webhooks.idle()` espera as entregas (testes).
- **Replay embutido** (`replay-link.ts`): `POST /api/matches/:id/replay-link` usa a mesma regra de
  `GET /api/matches/:id/replay` (`replayDenied` em `reports/routes.ts`) e devolve `/replay/<id>?t=<token>&embed=1`
  (+ `lang`, `layout`). Token `<exp base 36>.<HMAC-SHA256 base64url de "replay:<id>:<exp>">`, 1 h, segredo em
  `REPLAY_LINK_SECRET` ou `server_keys` (`replay_link`, gerado na primeira vez); conferido com `timingSafeEqual`.
  `GET /api/replay/:id?t=` (sem `config.scope`: Bearer recebe 403) confere o token,
  fecha torneio em andamento (403 `replayTournamentRunning` mesmo com link válido) e responde
  `{ replay, cards, origins }` com só as cartas usadas. `GET /replay/:id` entrega o `index.html` com
  `frame-ancestors 'self' <REPLAY_EMBED_ORIGINS>` e `Referrer-Policy: no-referrer`; um hook `onSend` em `app.ts` põe
  `frame-ancestors 'none'` + `X-Frame-Options: DENY` em toda resposta que não definiu a própria CSP. No web,
  `embed.ts` lê o endereço e os comandos, `main.tsx` pula o service worker e aplica o `lang` do link,
  `ReplayEmbed.tsx` monta a partida (`setupFromReplay` com as cartas recebidas) e a
  `GameScreen` recebe `embed` (`bare` esconde menu, sair e baixar; `layout` liga a visão do Streamer em pé ou lateral;
  `useEmbedBridge` faz o postMessage `seek/play/pause` ↔ `ready/pos/ended`, conferindo `e.source === parent` e a origem).
- **Nginx**: `PARTNER_IPS` no `deploy.env` tira os IPs dos parceiros do limite por IP (`geo`/`map` nos scripts de
  deploy); o limite real passa a ser o por token.
- Testes: `apps/server/test/partners.test.ts` (tokens, allowlist, conflito, log, rate limit, partidas, OAuth completo,
  webhook, link do replay embutido e CSP), `apps/web/test/deeplink.test.ts` (o `?deck=` do construtor,
  `apps/web/src/deeplink.ts`) e `apps/web/test/embed.test.ts` (endereço `/replay/<id>` e comandos postMessage).

---

## 11. Multiplayer online e transmissão ao vivo (espectador)

### Arquitetura

```
 navegador (jogador A)        navegador (jogador B)        navegadores (espectadores, até 100 por sala)
   │ POST /action {t,seq}       │ POST /action                 │
   │ SSE /events?t=tokenA       │ SSE /events?t=tokenB         │ SSE /watch[?hands=1]
   ▼                            ▼                              ▼
 ┌──────────────────────────── Nginx (TLS, proxy_buffering off, read_timeout 90 s) ─────────────────────────┐
 │                                                                                                          │
 │   processo Node (Fastify)                                                                                 │
 │   ┌──────────── Lobby (memória) ────────────┐    ┌────────── Room (memória, 1 por partida) ───────────┐  │
 │   │ rooms: Map<id, Room>                    │    │ data: RoomData (seats, seed128, actions, relógios) │  │
 │   │ codes: Map<código, id>  (salas privadas)│    │ state: GameState completo (autoridade)             │  │
 │   │ queue: Entry[]  (casual/ranked)         │───▶│ aliases (uid real ⇄ apelido aleatório)             │  │
 │   │ presence: Map<ownerHash, lastSeen>      │    │ conns: Set<Connection> (jogadores + espectadores)  │  │
 │   │ sweeper a cada 30 s                     │    │ timer do relógio, timer do bot                      │  │
 │   └─────────────────────────────────────────┘    └──────────────────┬─────────────────────────────────┘  │
 │                                                                     │ save() a cada ação                 │
 │                                                            SQLite `live_matches` (sobrevive a reinício)  │
 └──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

Não há WebSocket: o transporte é **SSE** (`text/event-stream`) do servidor para o navegador e **POST** para as
ações. Isso atravessa Nginx e Nginx Proxy Manager sem configuração especial (`X-Accel-Buffering: no`, `ping` a cada
20 s abaixo do `proxy_read_timeout`). Cada partida é uma instância de `Room`; não há threads nem workers.

### Tipos de sala (`RoomQueue`)

| Fila | Como nasce | Observações |
|---|---|---|
| `private` | `POST /api/online/rooms` gera código de 6 letras (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`) e link `/?sala=CÓDIGO`; o segundo entra com `/rooms/join` | Revanche (os dois pedem → sala nova, assentos trocados); espera no máximo 30 min |
| `casual` / `ranked` | `POST /api/online/queue` devolve um `ticket`; o navegador consulta `GET /queue/:ticket` a cada 1,5 s; quem para de consultar por 2 min sai da fila (o celular pausa a página em segundo plano; fechar a página sai na hora, pelo `pagehide`). O par formado se repete nas consultas por 2 min (resposta perdida na rede); falha de rede não interrompe a busca, e quem saiu da fila volta para ela sozinho | Pareamento por ordem de chegada, mesmo formato. Casual: quem escolhe um Líder (`leader` no POST; lista em `GET /api/online/leaders?format=`) só forma par com ele no primeiro minuto e tem prioridade sobre ele; a escolha vale para os dois lados. Ranqueada: só conta Google, deck sem ⚙, diferença de bounty ≤ 2.000 + 400/s de espera |
| `bot` | `POST /api/online/bot` (**só com login**, 401 sem conta) | Treino transmitido. O servidor joga o assento do bot a partir da **visão do bot** (sem espiar), com 700 ms de pausa e 800–2.000 ms aleatórios nas decisões escondidas. `first` (0 = jogador, 1 = bot) vira `firstPlayer`; sem ele, sorteio com escolha. `ONLINE_BOT_ROOMS=off` desliga |
| `tournament` | `POST /api/tournaments/:id/matches/:m/play` | Uma sala por jogo da série; `firstPlayer` definido (quem perdeu o anterior) |

### Ciclo de uma partida

1. **Início** (`Room.start`): `seed128` de 4 inteiros do `crypto`, `createGame`, apelidos HMAC. Grava em `live_matches`.
2. **Snapshot inicial**: ao conectar, a conexão recebe `state` com `room` (resumo), `view` (`viewFor`), `defs`
   (definições das cartas que ela ainda não recebeu), `log` (linhas novas), `lastAction`.
3. **Ação**: `POST /rooms/:id/action {t, seq, action}`. O servidor confere token → assento, `action.player === seat`,
   `seq === state.actionCount` (409 "A mesa mudou" se desatualizado; `concede` não precisa), rate limit (60/10 s),
   traduz apelidos (`actionFromView`), aplica (`applyAction`), empilha em `data.actions`, regrava `live_matches`,
   **faz broadcast** (um `state` por conexão, cada um com a própria visão).
4. **Relógio**: 17:30 por jogador, corre só para `actingPlayer`. Um `setTimeout` por sala agenda o próximo vencimento
   (tempo ou abandono: 2 min sem conexão do jogador da vez, `Room.abandonMs`). Vencimento aplica a ação `timeout`.
   **Partidas de torneio não têm o limite de 2 min** (`abandonMs` = `RoomTournament.disconnectMs`, o tempo que o
   organizador marcou, ou null: sem derrota automática); ver "Oponente desconectado" nos torneios. A sala guarda
   desde quando cada jogador está sem conexão, seja a vez de quem for (`gone`, em memória).
   **Espera da animação**: a cada jogada o servidor calcula quanto a mesa leva animando a passagem de um estado ao
   outro (`motionHoldMs`, `packages/engine/src/motion.ts`: as mesmas contas do plano de `Motion.tsx`, só pelo estado)
   e o tempo de quem fica na vez só volta a contar depois disso (`Room.since` no futuro; `clock.hold` diz quanto
   falta). Vale igual para os dois, com ou sem animação, e sai do estado, não do navegador: ninguém ganha tempo
   desligando a animação nem pedindo mais espera. A `timeline` guarda a espera de cada ação (4º valor) para a mesa
   atrasada (`lateClock`).
5. **Fim**: `phase === 'gameover'` → `finishMatch` refaz o replay (`deriveMatch`), grava em `matches`/`match_seats`/
   `match_cards`/`deck_lists`, atualiza bounty na ranqueada, avisa o torneio (`reportFromGame`). A sala fica 15 min para
   tela de resultado, replay (`GET /replay`, só depois do fim) e revanche; depois o varredor apaga sala e linha.
6. **Reinício do servidor**: `lobby.restore` lê `live_matches`, refaz cada sala (`createGame` + replay das ações),
   relógios recomeçam do valor salvo; navegadores reconectam (o `EventSource` reconecta sozinho em 2 s, `retry: 2000`;
   se o servidor responde com erro enquanto sobe, o app confere a sala e reabre o canal).
7. **Notificações** (`RoomDeps.onEvent` → `roomNotice` em `online/routes.ts` → `Notifier`): `start` avisa quem esperava
   na sala (nunca quem acabou de entrar: `start(by)`) e `turn` avisa quando `actingPlayer` passa para um jogador
   humano, no máximo uma vez a cada 30 s por assento (`TURN_NOTICE_MS`). Só recebe quem está longe do app: sem
   conexão com a sala ou com o app fora da tela, informado pelo navegador em `POST /rooms/:id/focus {t, visible}` a cada
   `visibilitychange` e a cada conexão do SSE (o estado fica só em memória).

### Amigos e convite direto (`friends/`)

- Só entre contas Google. Cada conta tem um código de amigo (`friend_codes`) e o link `/?amigo=CÓDIGO`; a amizade
  é uma linha de `friendships` por par (pedido pendente → aceito). Pedir de volta a quem já pediu aceita na hora.
- **Status**: `Lobby.presenceOf(user:<id>)` responde `playing` (lugar numa sala em andamento, contra alguém ou o bot),
  `online` (sinal do menu, que vem de `GET /api/online/stats` ou `GET /api/friends`, nos últimos 30 s; sala de espera;
  fila) ou `offline`. As mesas do Yonko entram junto (`YonkoTables.presenceOf`): `playing` na partida em andamento
  enquanto a pessoa não saiu dela, `online` na sala de espera com o canal aberto. Só amigos aceitos recebem o status,
  e nunca a sala nem o código.
- **Convite**: na folha, **Convidar** abre a escolha do formato por cima dela (`InvitePicker`, em `Friends.tsx`; as
  opções são `InviteOption`, montadas no `Menu.tsx`): 1 contra 1 nas regras
  da Sala privada e em cada `PLAY_FORMATS`, e a mesa do Yonko. No 1 contra 1, o navegador cria a sala privada com
  `POST /api/online/rooms` (deck equipado e regras do formato escolhido) e
  chama `POST /api/friends/:id/invite`. O servidor exige o token do lugar 0 **e** que a conta seja a de quem criou,
  guarda o convite em memória (até 20 por pessoa, 30 min, só enquanto a sala espera e os dois são amigos) e manda o
  push da categoria `friends` com `/?convite=CÓDIGO`. Tocar no aviso (ou em **Entrar** na faixa da tela inicial)
  chama `POST /api/online/rooms/join` com o deck equipado, passando pela confirmação do deck se ela estiver ligada.
- **Convite para o Yonko**: o mesmo `POST /api/friends/:id/invite`, com `{ tableId, token }` de uma mesa em espera em
  que a conta tem lugar (qualquer lugar, não só o de quem criou: o código da mesa já está à vista de todos). Pela
  folha, o navegador usa a mesa em que a pessoa já espera (`GET /api/yonko/active`) ou cria uma com o deck e as
  regras guardados (`gumgum.yonko.deck` e `gumgum.yonko.rules`); pela sala de espera, o painel `TableFriends` chama
  a rota para a mesa aberta. O convite (`kind: 'yonko'`) vale enquanto a mesa espera com lugar vago e some para quem
  já sentou nela; chamar quem já está sentado responde 200 sem aviso. O push leva `/?yonko=CÓDIGO&convite=1`
  (`friendLink.ts` lê como convite; sem o `convite`, `/?yonko=` continua sendo o link da mesa, que abre a entrada do
  Yonko). Tocar no aviso ou em **Entrar** chama `POST /api/yonko/tables/join` com o deck do Yonko, sem a confirmação
  do deck: a sala de espera mostra o deck e a partida só começa depois do "Estou pronto".
- **Foto**: `GET /api/friends` traz `me` (apelido e foto, como os amigos me veem) e, em cada amigo aceito e em quem
  mandou um convite, `picture`: o endereço da foto enviada no jogo (`customPictureOf`), ou null. A foto do Google
  nunca sai daqui. `GET /api/users/:id/picture` abre para o dono, os amigos aceitos e os admins. No navegador,
  `FriendAvatar` desenha o círculo (foto ou inicial numa cor de carta, aro do status).
- **Busca**: com `FRIEND_SEARCH_MIN` amigos ou mais, a folha e o painel `TableFriends` mostram o campo de busca
  (`friendSearch.ts`: todas as palavras da busca no apelido, sem acentos nem maiúsculas). É só no navegador: a lista
  inteira já veio em `GET /api/friends`.
- Pedido de amizade e aceite também geram push (`friends`, `/?amigos=1` abre a folha). Endereços lidos em
  `apps/web/src/friendLink.ts`; a folha e a faixa em `components/Friends.tsx`.

### Bandos e liga por pontos (`crews/`, `leagues/`)

Plano e fases em [`plano-bandos-e-liga.md`](plano-bandos-e-liga.md).

- **Bando** (`crews`): o time dos jogadores ("Time" já é a equipe do projeto, `users.team`). Só contas: quem cria é o
  capitão; entra-se pela lista (bando aberto) ou pelo convite (`code`, 8 letras, `/?bando=CÓDIGO`); uma conta, um
  bando por vez (índice único parcial em `crew_members`); até 50 membros. Capitão e admins editam, removem, passam o
  posto, trocam o código e desfazem. Se o capitão sai, assume o membro mais antigo; se era o último, o bando é desfeito
  (`disbanded_at`) e o nome fica livre. Nome com 3 a 24 letras, único sem acentos nem maiúsculas (`name_key`), sem
  palavrões (`online/profanity.ts`); 3 criações por conta a cada 24 h (em memória).
- **Mini logo**: `crewBadges(db)` monta em memória o bando atual de cada conta (uma consulta, refeita só quando
  `crewVersion` muda) e `crewBadgeOf` / `crewBadgeOfOwner` a entregam às rotas que mostram nomes: torneio (inscritos,
  mesas, classificação), amigos, perfil público e liga. Toda gravação nos bandos também sobe o `dataVersion`, para o
  cache da página do torneio refletir a troca. A logo enviada (`PUT /api/crews/:id/logo`, data URL conferida pelos
  primeiros bytes com o `readImage` das fotos, até 128 KB) é **pública** (`GET /api/crews/:id/logo`, `immutable` com
  `?v=`): ela acompanha o nome em telas sem login.
- **Liga** (`leagues`): só `isAdmin` cria, edita, publica e apaga (`/api/admin/leagues*`); o rascunho responde 404 para
  os outros. A situação (`upcoming`/`running`/`finished`) sai das datas no fuso do desafio do dia (UTC−3).
- **Classificação derivada** (`leagues/points.ts`, `computeLeague`): nada é gravado. As atividades saem de
  `tournament_players`/`tournament_matches` dos torneios marcados e terminados (`standings` dá o campeão, o vice e o
  3º/4º; `tournamentParticipants` tira quem só levou W.O.; vice a partir de 4 jogadores, 3º/4º a partir de 8),
  `daily_results` do período (com o bônus a cada 7 dias seguidos) e `match_seats` do período (humano x humano, filas
  `ranked` e `casual`, que junta a partida rápida e a sala privada, com o teto de vitórias por dia e a primeira partida do dia; índice `seats_played`), mais os
  `league_adjustments`. Só donos `user:<id>` pontuam. Cada atividade tem um instante (`at`), e é ele que escolhe a
  passagem de `crew_members` que recebe os pontos pelo bando; com `crewTop`, contam só os N que mais pontuaram.
  Empates dividem a posição (1, 1, 3). Bando desfeito sai da classificação de bandos.
- **Cache**: `registerLeagueRoutes` guarda a tabela de cada liga por 15 s, ou até `leaguesVersion()` ou
  `crewsVersion()` mudarem. Uma partida ou um desafio novo aparece em até 15 s; uma edição do admin, na hora.
- **O que cada um vê**: as classificações e as regras são públicas; o extrato de atividades (`me.events`) só vai para
  a própria conta; os ajustes (com o alvo) só para admins. A classificação mostra o nome público de jogador.
- **Mini logo na mesa** (fase 2): `RoomDeps.crewOf` / `YonkoDeps.crewOf` (`crewBadgeOf`) põem `crew` em cada jogador do
  resumo da sala online e da mesa do Yonko; o replay gravado (`finishMatch`) e o de `Room.replay()` guardam `crews` (o
  bando no fim da partida), e `matchReplay` os devolve. O chat do lobby (`chatView`) e o kit (`RecapPlayer.crew`) também.
  No navegador, `TableCrews` (contexto do React) leva os bandos por assento até a faixa do nome (`PlayerBanner`) e à
  mesa do Yonko; o motor não sabe de bandos.
- **Relógio da liga** (`leagues/clock.ts`, `leagueTick`, a cada 10 min; `tickMs: 0` nos testes, que chamam
  `app.leagueTick()`): em cada liga publicada em andamento manda "começou" (nos 2 primeiros dias) e "última semana" (a
  7 dias do fim, ligas de 14+ dias) para `{ everyone: true }` (todas as inscrições com `league = 1`), e compara as
  posições com `league_ranks` para "você foi ultrapassado" (quem estava entre os 10 primeiros) e "seu bando subiu" (ao
  pódio; aos membros de agora), um por pessoa ou bando por dia. Numa liga encerrada, `ensureFinal` congela
  (`freezeLeague`: `leagues.final` e `league_trophies`) e o aviso do resultado sai uma vez para cada linha do resultado
  congelado. A página também chama `ensureFinal` (quem abre a liga antes da próxima volta já vê o pódio). Toda
  gravação de admin na liga (`updateLeague`, torneios, ajustes) apaga o congelamento, que é refeito sem novo aviso.
- **Convite de amigos para o bando** (`POST /api/crews/:id/invite`): qualquer membro, só amigos aceitos fora do bando,
  20 por hora por conta e o mesmo amigo a cada 6 h (em memória); push da categoria `friends` com `/?bando=<código>`.
- **Torneio da semana** (fase 3, `leagues/weekly.ts`): `weeklyTick` roda no começo de cada volta do relógio da liga.
  Em cada liga publicada em andamento ou por começar, com o modelo ligado, sem torneio do modelo aberto e abaixo do
  número de torneios previsto, calcula o próximo dia e hora (`nextOccurrence`, Brasília, dentro do período e a pelo
  menos `MIN_LEAD_MS` = 1 h), valida o formulário guardado com `parseInput` (o mesmo de `POST /api/tournaments`),
  cria o torneio (`createTournament`, com `checkIn` e `autoStart`, a loja da liga como `sponsorId`) em nome do
  Organizador responsável (ou de quem salvou o modelo, se ainda tiver o perfil) e o marca com `auto = 1`. Salvar o
  modelo (`PUT /api/leagues/:id/weekly`) roda uma volta na hora.
- **Liga de loja** (fase 3): o admin define `organizer_id` (precisa de `createsTournaments`) e `sponsor_id`
  (`PUT /api/admin/leagues/:id/shop`). O responsável passa em `organizing` (admin ou ele) nas rotas do torneio da
  semana e dos torneios da liga, e nestas só vê, marca e tira os torneios que ele organiza; o resto das rotas de
  `/api/admin/leagues` continua só para admin. A página da liga traz `sponsor`, `organizer`, `weekly` (a visão
  pública) e, para quem cuida dele, `weeklyTemplate`.
- **Bando verificado** (fase 3): `PUT /api/crews/:id/verified` (admin). `badgeOf` acrescenta `verified: true` à mini
  logo quando é (ausente nos outros), e a página do bando traz `store` (a loja parceira, `publicSponsor`).

### Eventos SSE (servidor → navegador)

| Evento | Payload | Quando |
|---|---|---|
| `state` | `{room, view, defs, log: {from, entries}, lastAction}` | ao conectar e a cada ação (**todas** as conexões da sala) |
| `presence` | `{connected: [bool, bool], spectators}` | alguém conecta/desconecta |
| `emote` | `{seat, emote}` | emote de um jogador (lista fixa de 8) |
| `chat` | `{seat, text}` | mensagem do chat já censurada (todas as conexões, espectadores também) |
| `spectatorChat` | `{id, userId, name, crew, text, at}` | mensagem do chat de quem assiste (só espectadores; nunca os assentos) |
| `spectatorChatLog` | lista de mensagens | ao conectar como espectador: as últimas mensagens do chat de quem assiste |
| `dice` | `{seat, vx, vy}` | lançamento do dado do sorteio (só animação) |
| `rematch` | `{roomId, token?}` | revanche aceita (espectador recebe só o `roomId`) |
| `closed` | `{}` | sala cancelada/expirada (não reconectar) |
| `ping` | `{}` | a cada 20 s (keep-alive) |

`room` inclui: id, código, fila, formato, torneio (nome, fase, jogo, placar e, na sala de torneio, `awayNoticeMs` e
`abandonMs`), `status`, `you`, jogadores (nome, `crew` = a mini logo do bando, bounty, tier, Líder, conectado, `awayMs` = há quanto tempo está sem
conexão, bot), espectadores, `clock {remaining[2], running, total, awaySince, paused, hold}`, `result`, `rematch`. O
evento `presence` leva `connected[2]`, `away[2]` (os mesmos `awayMs`) e `spectators`; o navegador converte `awayMs`
para o próprio relógio (`useOnlineGame`: `awaySince`).

### Espectador ("transmissão")

- `GET /api/online/live` lista as salas `playing` das filas casual, ranqueada, torneio e bot (privadas só pelo código,
  `GET /api/online/watch/:code`; as mesas de um torneio privado ficam fora, e só as assiste quem vê o torneio), com
  Líderes, Vida, cartas na mão, turno, espectadores. A tela "Assistir" consulta a
  cada 5 s.
- `GET /api/online/rooms/:id/watch` abre o SSE do espectador com `viewFor(state, null)`: campo, lixo, Vida virada para
  cima, cartas reveladas e log público. Mãos, decks e Vida virada chegam como `?`.
- **As mãos na mesa de quem assiste** (visão do Streamer, no desktop; `WatchHand` em `Board.tsx`): cada mão é um leque
  de cartas **de verso** sempre na tela (dá para ver quantas cartas cada jogador tem, nunca quais), no lugar em que o
  leque abre para quem transmite: nas bordas esquerda e direita na mesa lateral e, na mesa em pé, só a ponta em cima e
  embaixo. Quem recebe as mãos (`?hands=1`, o Judge, o replay) vira as cartas para a frente pelo botão "Ver mão" ou
  clicando no leque (`useOpenHands`); a virada é uma transição CSS que respeita a opção "Animações" (`still`). Na mesa
  lateral as bordas ficam reservadas para os leques (`--fan-w`) e as zonas ficam mais juntas, perto do meio (espaços
  de 0,8 a 1 carta entre as colunas, fileira de Vida mais curta); as três caixas de cada jogador no HUD (faixa,
  contadores de DON!! e botão da mão) têm a mesma altura e a mesma curva.
- `?judge=1` (**Judge do torneio**, organizador ou admin, via `actsAsJudge`): entra em qualquer sala do torneio (até em
  espera) vendo as duas mãos **ao vivo**, sem atraso (`Connection.judge`, `lateDelay` = 0), com o log inteiro desde o
  começo (toda conexão nova recebe o log do 0). Fora de sala de torneio, `judge` é ignorado. Cada entrada vai para o log do servidor.
- `?hands=1` (**Streamer**, **Organizador**, **Admin** e **Dev**, via `seesHands`, **só onde `Room.handsAllowed`**: partida de torneio
  ou sala privada com `RoomData.showHands`, marcado por quem criou em `POST /api/online/rooms {showHands}` e mantido na
  revanche): `extra` = as duas mãos + a carta da Vida sendo olhada. Recusado (403) fora disso (`handsTournamentOnly`) e
  para quem joga a própria partida. A `Room` também garante a regra: sem `handsAllowed`, `hands` é ignorado ao
  conectar e nunca entra no `extra`. `room.handsAllowed` (e `handsAllowed` na lista) avisa jogadores e espectadores. Decks e Vida virada continuam escondidos. O atraso é o `hands_delay_s` da conta (padrão 3 min),
  nunca abaixo de `Room.minHandsDelay` (1 min; 0 em torneio com `live_hands`, ver abaixo).
- **Mesa atrasada** (`Connection.delay`, ms; `lateDelay` aplica as regras: jogadores e quem assiste sem as mãos sempre ao vivo, quem vê as duas
  mãos nunca abaixo de `MIN_HANDS_DELAY_MS` = 1 min, teto `MAX_DELAY_MS` = 10 min): a partida pode estar numa live, e
  o oponente não pode ver a mão do outro pela transmissão. **Mãos ao vivo** (`tournaments.live_hands`, opção do
  organizador no formulário do torneio, copiada para `RoomTournament.liveHands` ao abrir cada sala; `Room.handsLive`
  e `handsLive` no `room` e na lista): nessas partidas o mínimo cai a 0 (`Room.minHandsDelay`), vale o atraso
  escolhido pelo streamer e, sem atraso, as duas mãos saem da mesa ao vivo (`sendState`). Só em torneio: a sala
  privada liberada mantém o mínimo. `RoomData.timeline` guarda, para cada ação, o instante e o
  tempo dos dois jogadores logo depois dela (e `startedAt`, o começo). A sala mantém **uma mesa por atraso em uso**
  (`lates`: estado + quantas ações aplicadas + fila de eventos + timer), criada quando chega o primeiro espectador com
  aquele atraso (`createGame` + as ações com instante ≤ agora − atraso) e descartada quando sai o último. Um
  `setTimeout` aplica cada ação quando ela completa o atraso, e cada uma vira um `state` (as animações acompanham).
  Emotes, chat (o da partida e o de quem assiste), dados do sorteio e o aviso de revanche ficam em `recentEvents` (últimos 10 min, só em memória) e na
  fila de cada mesa, e saem com o mesmo atraso, depois das ações que vieram antes deles. No `room` dessa conexão,
  `status`, `result`, `rematch` e o relógio (`lateClock`, refeito da `timeline`) são os daquele momento, e `delay` é
  o atraso (0 ao vivo). As mãos dos dois só saem da mesa atrasada. Sala gravada sem `timeline` (de antes do campo, ou
  com as ações refeitas por uma versão nova do motor): as ações contam como feitas na hora em que a sala foi refeita,
  então a mesa atrasada nunca mostra o presente antes da hora.
- **Atraso das mãos** (`online/hands-delay.ts`, `users.hands_delay_s`): quem vê as mãos escolhe o atraso da própria
  mesa na tela "Assistir" (`GET`/`PUT /api/online/hands-delay { delayS }`, de 0 a 600 s; sem escolha, 3 min). A rota
  `/watch?hands=1` lê o valor ao abrir o canal (`handsDelayFor`), então a troca vale para as mesas abertas dali em
  diante. O modo transmissão (um link secreto com a mesa pronta para a fonte de navegador do OBS) foi aposentado: quem
  transmite compartilha a tela do app. A migração leva o `delay_s` da tabela `broadcasts` para a conta e apaga a tabela.
- **Logo de quem transmite no playmat** (mesa lateral da visão do Streamer): o centro do playmat mostra a logo do
  Uai Uai no Mi (`.lat-center::before`). Os perfis Streamer, Organizador, Admin e Dev trocam por uma logo própria no menu da
  partida (Playmat → Logo no playmat, `PlaymatLogoField` em `table/TableMenu.tsx`): o navegador reduz a imagem
  (`playmatLogo` em `picture.ts`: até 512 px no maior lado, PNG ou WebP com a transparência) e
  `PUT /api/auth/me/playmat-logo` guarda em `users.playmat_logo` (JPEG, PNG ou WebP, até 512 KB, tipo conferido
  pelos primeiros bytes). A logo é da conta e **só aparece na tela dela**: `User.playmatLogo` vem em `/api/auth/me`
  (null sem logo ou sem o perfil; a imagem fica guardada se o perfil voltar) e a `Table` põe a classe `custom-logo`
  e a variável `--lat-logo` na mesa lateral. Os outros espectadores e o replay embutido seguem com a padrão.
- **Espectador no app**: amplia cartas à vista, abre o descarte e o histórico; o botão **Balões** da faixa do espectador
  silencia o chat dos jogadores só para ele (`localStorage.gumgum.watchChatOff`).
- **Chat de quem assiste** (`Room.spectatorSay`, `POST /api/online/rooms/:id/spectator-chat { text }` → 201 com a
  mensagem): uma conversa só entre os espectadores da sala. Ler é de qualquer espectador, pelo canal `/watch`; escrever
  pede a conta (401 `loginRequired`), e o nome é o do perfil público (`ensurePlayer`), com a mini logo do bando da hora.
  **Os assentos nunca recebem** os eventos `spectatorChat*` (`Room.hears`), nem a conexão de espectador da conta que
  joga a sala (`Connection.noSpectatorChat`, marcado na rota `/watch`); a conta que joga
  também não escreve (403 `spectatorChatOwnMatch`). Motivo: quem assiste vendo as mãos comentaria a mão de um para o
  outro. O texto e o ritmo são os de `online/chat-rules.ts` (até `SPECTATOR_CHAT_MAX_LENGTH` = 200, por conta e por
  sala). A sala guarda as últimas `SPECTATOR_CHAT_HISTORY` (50) mensagens em memória (`spectatorLog`, nada no banco) e
  as manda a quem chega (`spectatorChatLog`); o `id` é único e crescente (parte do instante da mensagem), então o
  navegador junta o que chega duas vezes (`mergeSpectatorChat`, em `useOnlineGame.ts`). As mensagens passam por
  `emit`, como o chat da partida: ao vivo na hora e, na mesa atrasada, depois do atraso dela (quem chega atrasado
  recebe em `spectatorChatLog` só o que a mesa dele já mostrou); quem escreveu vê a própria mensagem na hora, pela
  resposta do envio. No web: `components/table/SpectatorChat.tsx` (a conversa e `useSpectatorChatUnread`, a conta das
  mensagens novas), a aba `chat` do painel de quem assiste (`TableSidePanels.tsx`, `Panel` em `table/shared.ts`) e, na
  tela estreita, a folha `chat` (`Sheet`). A conversa é por sala: na revanche e no jogo seguinte de uma série, recomeça.
- Limite **100 espectadores por sala** (429 acima). Espectadores não se identificam: entram só como número.
- Na revanche de sala privada, os espectadores seguem para a sala nova automaticamente.
- Cada espectador recebe o **mesmo volume** de dados que um jogador (um `state` completo por ação, ~9,5 KB), mas o
  custo de CPU é por **visão**, não por conexão (**fan-out compartilhado**, `Room.sendState`): a cada envio, as
  conexões são agrupadas pela visão (mesa ao vivo ou atrasada, assento, ponto de vista e mãos), e `viewFor`,
  `info` e a serialização rodam uma vez por grupo. Só `defs` e `log` (o que cada conexão ainda não recebeu) são
  montados por conexão, por concatenação de JSON já pronto; o canal SSE escreve o texto como está
  (`Connection.sendJson`). `presence` e os eventos fora do jogo também são serializados uma vez. 100 espectadores
  sem mãos custam o mesmo que 1.

### Segurança da partida

- Token do assento: 24 bytes aleatórios (base64url), só no navegador do jogador; vai na query do SSE e no corpo das ações.
- O navegador nunca recebe seed, RNG, mão do oponente ou ordem do deck. Ids das cartas são apelidos por sala.
- Decisões que dependem de informação escondida sempre abrem para o dono, mesmo com uma só resposta, para o tempo
  de resposta não vazar informação; o bot responde com atraso aleatório.
- Ações `manual`/`timeout`/`judge` vindas do cliente são recusadas (a `judge` só sai da rota do Judge, seção 12);
  `MAX_ACTIONS = 5000` por partida.

---

### Mesas do Yonko (`yonko/`)

A mesa de todos contra todos tem sala e rotas próprias, separadas do `Lobby`/`Room` de dois jogadores:
`yonko/table.ts` (`YonkoTable`: sala de espera, partida, relógio, bots e visões) e `yonko/routes.ts` (`YonkoTables`,
o mapa das mesas e dos códigos, e as rotas `/api/yonko/...`). O transporte é o mesmo (SSE `events?t=token` e POST com
o token no corpo); o evento `state` traz `room` (lugares, regras, `problem`, relógio, `player` = o `PlayerId` de quem
recebe), `view` (`viewFor` do lugar; null na espera), as definições e as linhas do registro que a conexão ainda não
tem, e `lastAction`.

- **Lugares:** `seats` (4, na sala de espera) e, na partida, `players` (os ocupados, na ordem dos lugares) com
  `seatOf`. O token identifica o lugar; bots não têm token. `tokenOf(ownerHash, userId)` devolve o lugar de quem já
  está na mesa (entrar de novo pelo código volta para ele).
- **Deck:** `tableDeck` lê o deck salvo e chama `yonkoTableDeck` com todas as cartas (relidas no máximo a cada
  minuto): o deck de 60 como está, ou o deck de teste (`test: true`).
- **Partida:** `start` sorteia `seed128` e o sal dos apelidos, grava os textos para o motor (`engineTexts`) e
  `rebuild` cria o jogo (`table` = as regras da mesa) e refaz as ações. O relógio (`remaining`, por jogador) só corre
  para a pessoa da vez; `tick` aplica `timeout` sem tempo ou depois de `YONKO_ABANDON_MS` sem conexão
  (`abandoned`). Bots jogam com `chooseSimpleBotAction` sobre a própria visão (`identityAliases`) e a jogada volta
  por `actionFromView`; sem pessoas na partida, sem espera.
- **Faxina:** `sweep` (a cada minuto) fecha espera e fim sem ninguém conectado há 30 minutos e partidas sem
  conexão há 6 horas. `reopen` (quem criou) volta a mesa terminada para a espera com os mesmos lugares.
- **No app:** `components/Yonko.tsx` (entrada: deck, regras, criar/entrar, mesa local), `components/YonkoOnline.tsx`
  (sala de espera e mesa online), `components/YonkoRules.tsx` (painel de regras), `game/useYonkoOnline.ts` (o canal
  e as jogadas) e `components/YonkoTable.tsx` (a mesa, comum à local e à online). A tela `yonko-online` fica em
  `sessionStorage` (recarregar volta para ela) e `/?yonko=CÓDIGO` abre a entrada com o código preenchido.

## 12. Torneios

### Modelo

- **`tournaments`**: `format` (`standard`/`egb`/`free`), `spoilers` (aceita cartas de spoiler; sempre 1 no `free`), `structure` (`swiss` | `single`), `rounds` (1–15 ou null =
  ⌈log₂ n⌉ no início), `swiss_best_of` (1 | 3), `top_cut` (2…64 | null), `bo3_from`/`bo5_from` (tamanho da fase a
  partir da qual a série é melhor de 3/5: 8 = quartas, 2 = final), `max_players` (2–256), `starts_at` (com
  `check_in`, hora do início automático), `check_in` (check-in, início automático e W.O. por ausência), `tolerance_min` (minutos para entrar na sala, 1–60), `status`
  (`registration → running → finished`), `round`, `round_at` (quando a rodada atual foi gerada), `round_wo` (a
  varredura de ausentes da rodada já foi feita), `round_started_at` (quando o organizador **iniciou** a rodada atual:
  as salas abrem e a tolerância conta daqui; null = pareamentos gerados, à espera do início), `auto_start` (com
  `check_in`: começa sozinho na hora marcada e as rodadas seguintes saem sozinhas; o padrão, e o organizador o liga ou
  desliga também com o torneio em andamento por `PUT …/auto`), `auto_hold_round` (sem uso: era a rodada que o início
  automático deixava à espera por pendências), `max_warnings` (warnings por
  jogador até o organizador ter de decidir a eliminação; null = sem regra), `checkin_notice` (`starts_at` cujo aviso de check-in já saiu por
  notificação), `late_entry` (inscrição atrasada liberada: `*` = qualquer um, ou o id da conta; null = fechada),
  `organizer_id`, `private` (torneio privado), `invite_code` (o código do link de convite; ver "Torneio privado") e
  `bracket` (a chave da primeira rodada montada pelo organizador no torneio privado em eliminação simples: JSON com
  as vagas em ordem, duas por mesa, null = bye; null na coluna = a chave sai do sorteio).
- **`tournament_players`**: `deck` é o `DeckList` **congelado** na inscrição (validado com `playableDeck` no formato),
  `seed` = ordem sorteada no início, `dropped`, `checked_in_at`, `warnings_reviewed_at` (o organizador decidiu manter o
  jogador depois do limite de warnings).
- **`tournament_judges`** (`tournament_id`, `user_id`, `added_by`, `added_at`): os Judges do torneio. **`tournament_calls`**:
  chamados de Judge (`match_id`, `room_id`, `game`, `opened_by`, `opened_at`, `resolved_by`/`resolved_at`, `note` = o
  relato do Judge ao organizador). **`tournament_warnings`**: `user_id`, `given_by`, `given_at`, `round`, `match_id`,
  `call_id` (o chamado de origem, se houver), `reason`, `revoked_at`/`revoked_by` (anulado pelo organizador).
  **`tournament_interventions`**: a auditoria do modo manual (`match_id`, `room_id`, `game`, `user_id`, `role` =
  `admin | dev | organizer | judge` no momento, `kind` = `manual_on | manual_off | judge_action | loss` (e `undo` nos
  registros antigos: o desfazer do Judge não existe mais), `payload` JSON (a ação `judge`/a resposta no lugar do jogador,
  ou `{ userId, name }` na derrota aplicada a um desconectado), `removed` JSON (as ações desfeitas, só nos antigos), `note`, `at`).
  **`tournament_chat`**: o chat do lobby (`user_id`, `name` e `role` = `organizer | judge | player` na hora da
  mensagem, `text` já censurado, `sent_at`, `removed_at`/`removed_by` da mensagem apagada, que fica na tabela).
- **`tournament_matches`**: uma linha por série (`best_of`, `wins1`, `wins2`, `result` ∈ `p1 | p2 | bye | none | loss`
  (`none` = derrota dupla: W.O. duplo ou lançada pelo organizador, os dois perdem; `loss` = derrota sem oponente da
  inscrição atrasada, o espelho do bye), nunca empate), `next_first` (quem perdeu começa o próximo jogo), `room_id`
  (sala do jogo atual), `match_id` (última partida em `matches`), `reported_by` (`game`, `bye`, `drop`, `noshow`,
  `late` ou id do organizador), `p1_in`/`p2_in` (quando cada jogador entrou na sala da série), `p1_ready`/`p2_ready`
  ("Estou pronto" de cada um, sinal para o organizador iniciar a rodada).

### Torneio privado

Qualquer um que cria torneios (Organizador, Admin ou apoiador pela cota) pode marcar **Torneio privado** no formulário
(`tournaments.private`; só muda com as inscrições abertas). O privado some para quem não foi convidado:

- **Quem vê** (`seesTournament`, em `tournaments/store.ts`): quem aceitou o convite (`tournament_invites`), quem está
  inscrito, os Judges, o organizador e quem administra o site. Para os outros, com ou sem login, o torneio não existe.
- **Convite**: o torneio ganha um código de 12 caracteres (`invite_code`, 72 bits) e o organizador copia o link
  `/?torneio=<id>&acesso=<código>` no painel "Convite" da página. Quem abre o link logado chama
  `POST /api/tournaments/:id/invite/accept { code }` (a página faz isso sozinha quando o `GET` responde 404) e entra em
  `tournament_invites`; sem login, a página pede a conta primeiro (o login por redirecionamento volta para o mesmo
  endereço). O parâmetro é `acesso` porque `convite` já é o convite de amigo para a sala privada (`friendLink.ts`).
  `POST …/invite/regenerate` troca o código (o link antigo para de valer; quem já aceitou continua) e
  `DELETE …/invites/:userId` tira a pessoa: ela deixa de ver o torneio e, com as inscrições abertas, a inscrição sai
  junto (com o torneio em andamento, quem está jogando sai pela lista de inscritos, e a rota responde 409).
- **A porta**: um gancho `onRequest` em `tournaments/routes.ts` responde `404 tourNotFound` em **toda** rota
  `/api/tournaments/:id…` (as dos ingressos também) para quem não vê o torneio; só a de aceitar o convite passa, e ela
  confere o código (comparação em tempo constante). Rota nova de torneio já nasce fechada.
- **Onde ele não aparece**: `GET /api/tournaments` (só para quem o vê), o painel do meta (`listFinished`/`listOpen`),
  a lista "Assistir" (`RoomTournament.private` tira a sala de `lobby.live`), as rotas de espectador pelo id da sala
  (`mayWatch`, em `online/routes.ts`: resumo, SSE, decks e chat de quem assiste), as estatísticas (as partidas são gravadas com `match_seats.listed = 0`, como as do Livre)
  e o perfil público dos jogadores (`NOT_LIVE_TOURNAMENT`, em `profiles/store.ts`). Quem tem o convite assiste às mesas
  pela página do torneio.
- **Ligas**: são públicas, então um torneio privado não entra em liga (`leaguePrivateTournament`), um torneio de liga
  não fica privado (`tourPrivateInLeague`) e o torneio da semana é sempre público.
- Editar um torneio público com inscritos para privado põe os inscritos em `tournament_invites`. Voltar a público
  guarda o código e a lista para a próxima vez.
- **Chave montada pelo organizador** (só privado + eliminação simples, com as inscrições abertas:
  `allowsManualBracket`, em `tournaments/store.ts`): no lugar do sorteio, o organizador grava a primeira rodada com
  `PUT /api/tournaments/:id/bracket { slots }`. `slots` são as vagas em ordem, duas por mesa (`slots[0]` x `slots[1]`
  é a mesa 1…), com o id do inscrito ou null (bye); como `singleNextRound` cruza os vencedores de mesas vizinhas, a
  ordem das mesas desenha a chave inteira. A chave tem de valer para os inscritos de agora (`bracketFits`, em
  `tournaments/pairing.ts`: tamanho 2^⌈log₂ n⌉, todos uma vez cada, nenhuma mesa vazia); senão, `409
  bracketOutOfDate` e o editor recomeça da chave ajustada. `DELETE …/bracket` volta ao sorteio; editar o torneio
  para público ou suíço também apaga a chave. Quem entra ou sai depois não invalida a chave: `fitBracket` a ajusta
  **sem sorteio** (quem saiu deixa a vaga; quem chegou entra no fim; com mesas demais, as últimas mesas de um jogador
  só se juntam; com mesas de menos, as últimas mesas cheias se desfazem), sempre com o mesmo resultado, de modo que o
  que o organizador vê no painel (`bracket: { manual, slots, changed }` no `GET` do torneio, só para quem gerencia) é
  o que `beginTournament` usa no início, à mão ou automático (`manualFirstRound`; a chave que valeu fica gravada e
  cada jogador fica com o `seed` da vaga que ocupa, na numeração de `bracketOrder`). `PUT …/bracket` aceita também
  `sides` (coluna `bracket_sides`): cada metade da chave com a sua numeração de cabeças de chave (`slotSeeds`,
  `sideSeed`); o `seed` gravado é sempre o da numeração única, e o número por lado é derivado. `manualBracket` no `GET` diz a todos, depois do início, que a chave
  não foi sorteada. Na tela: `components/TournamentBracket.tsx` (o painel e o editor de dois toques) e
  `tourBracket.ts` (as trocas).

### Judge, chamados e warnings

- **Judge** (`PUT /api/tournaments/:id/judges {player}` pelo apelido, `DELETE …/judges/:userId`; só quem gerencia): papel
  **só daquele torneio**. Um inscrito não vira Judge (`judgeIsPlayer`) e um Judge não se inscreve (`judgeCannotRegister`).
  `actsAsJudge` (`tournaments/store.ts`) = Judges da lista, o organizador (sem Judge escolhido, ele é o Judge) e admin/dev;
  nas rotas, `judged()` faz as vezes de `managed()` para o que o Judge pode fazer. O detalhe traz `isJudge` e `judges`.
- **Chamar o Judge** (`POST …/matches/:m/call {reason?, details?, logIndex?}`, por um dos jogadores, pelo Judge ou pelo
  organizador, com a sala em jogo). O jogador conta o que aconteceu com um toque (`reason` ∈ `CALL_REASONS`: `effect`,
  `choice`, `stuck`, `rules`, `conduct`, `other`; `disconnect` vem do aviso de oponente desconectado; `misclick`,
  "quero voltar a jogada", saiu da tela junto com o desfazer e fica só nos chamados antigos), um texto opcional e a jogada do problema, tocando numa
  linha do próprio histórico (`logIndex`: o log da visão tem as mesmas linhas, na mesma ordem); `Room.playAtLine` acha a
  jogada que gerou a linha e o chamado guarda `play`/`play_turn` e `play_text` (a jogada e as 3 seguintes em texto,
  como estavam ao chamar). Tudo opcional (cliente antigo chama sem nada).
  `Room.pause(by)` congela a sala (`RoomData.pause`, gravado em `live_matches`: sobrevive a reinício): o relógio de quem
  jogava para (`settle` não desconta, `schedule` não agenda), o abandono não conta, toda jogada é recusada (409
  `roomPaused`); **chat e emotes continuam**. `tournament_calls` ganha o chamado e os Judges + o organizador recebem a
  notificação (`judgeCallBody`, abre `?torneio=…&lobby=1`). `GET …/matches/:m/call` (Judge/organizador): o chamado
  aberto (`byName`, `byPlayer`, `reason`, `details`, `play`, `playTurn`) e quantas correções o Judge já fez na mesa desde
  então (`fixes`, das intervenções). `POST …/matches/:m/resume {outcome?, note?}` (só Judge/organizador): `Room.resume()` volta
  o relógio de onde parou, recomeça do zero a contagem do abandono (onde ela existe) e fecha o chamado com o desfecho
  (`outcome` ∈ `CALL_OUTCOMES`: `no_issue`, `app_fixed`, `app_unfixed`, `rules`, `conduct`, `disconnect_back`, `other`;
  `other` pede a `note`; `disconnect_loss` fecha sozinho quando o Judge aplica a derrota e `misclick` é dos chamados antigos) e a nota.
  **Chamado de ajuste da plataforma**: com erro do app (`APP_OUTCOMES`; também quando a correção do Judge termina a
  partida, como `app_fixed`), `fixTicket` (`tournaments/calls.ts`) monta o texto (desfecho, relato do jogador, a jogada
  apontada com a pergunta, as opções e o histórico, as seguintes, o que o Judge corrigiu, a nota) e a carta
  suspeita, guardados em `tournament_calls.fix`. Como `match_reports` precisa da partida gravada (o replay),
  `fileFixReports` cria o relato (`source = 'judge'`, `play`, `reporter_id` = o Judge; um por Judge e partida, um segundo
  chamado soma o texto) assim que o jogo da sala do chamado está em `tournament_games` (ao fechar o chamado e em
  `reportFromGame`) e grava `report_id`. O relato aparece em Administração → Relatos de partidas e na aba Relatos do
  torneio, com "⚖ Chamado de ajuste (Judge)", "Jogada #N" e "📜 Jogadas" (aberta na jogada).
  Web: "Chamar o Judge" abre `CallJudgeSheet` (`Judge.tsx`); o painel do Judge mostra o chamado (`CallBox`, com
  "📜 Ver a jogada", que abre a lista de jogadas destacando a apontada) e o desfecho em botões, com o sugerido marcado
  (`suggestedOutcome`: depois de corrigir a mesa, `app_fixed`; num chamado por oponente desconectado,
  `disconnect_back`). O lobby mostra o motivo; as Ocorrências, o motivo, a jogada, o desfecho e o relato aberto. Resultado
  lançado, derrota dupla ou desistência numa partida com sala pausada (`releaseRoom`) retoma a sala e fecha o chamado.
  A mesa atrasada desconta as pausas no relógio (`RoomData.pauses`, `lateClock`).
- **Warnings** (`POST …/players/:userId/warnings {reason, matchId?}`, Judge ou organizador; motivo obrigatório; nunca a
  si mesmo): valem o torneio inteiro; o jogador é avisado (`warningBody`). A contagem é pública; os motivos, só para
  Judge, organizador e o próprio jogador. `warningStatus`: com `max_warnings`, ao atingir o limite o jogador fica com
  decisão **pendente** (`warningsPending` no detalhe) e **`next` recusa (409 `warningsPending`)** até o organizador
  **manter** (`POST …/players/:userId/warnings/keep` → `warnings_reviewed_at`; um warning novo pede decisão de novo),
  **anular** um warning (`DELETE …/warnings/:id`) ou **eliminar** (`drop`). Só o organizador elimina; o Judge relata.
- **Oponente desconectado** (só nas salas de torneio, `queue === 'tournament'`; a Sala do Tempo é contra o bot e segue
  com os 2 min). A sala não aplica mais a derrota sozinha: com o oponente sem conexão há `AWAY_NOTICE_MS` (30 s,
  `room.tournament.awayNoticeMs`), a mesa de quem ficou troca o aviso "desconectou" por um com o botão
  **⚖ Chamar o Judge** (`OpponentAway` em `Online.tsx`), que abre o chamado na hora com `reason: 'disconnect'` (a partida
  pausa; os Judges recebem `judgeCallAwayBody`, com o nome de quem saiu). O painel do Judge mostra quem está fora e há
  quanto tempo (`AwayPlayers` em `Judge.tsx`, pelo `awaySince` de `useOnlineGame`) e ele decide: **esperar** (pausada,
  o relógio do jogador não corre; retomada, corre) ou **aplicar a derrota** (`POST …/matches/:m/loss {userId, note?}`,
  Judge ou organizador: `Room.judgeLoss(seat)` encerra o jogo com `timeout`/`abandoned` do jogador, solta a pausa, a
  auditoria ganha a intervenção `loss`, o chamado aberto fecha com `disconnect_loss` e o jogador recebe
  `judgeLossBody`). `judgeLoss` só aceita com o jogador ainda sem conexão (409 `playerBackOnline`) e só em sala de
  torneio (`judgeLossTournamentOnly`). É a derrota **no jogo**: numa série, o resultado entra como o de qualquer jogo.
  **Opção do organizador** (`tournaments.disconnect_min`, `disconnectMin` no formulário: vazio, o padrão, ou 1 a 30
  minutos; 400 `invalidDisconnectMin`): com um tempo marcado, a sala leva `disconnectMs` e o jogador que ficar esse
  tempo desconectado **na própria vez** perde o jogo sozinho (o mesmo mecanismo do abandono das outras filas); o aviso
  e a decisão do Judge continuam valendo antes disso.
- **Derrota por decisão do Judge** (`POST …/matches/:m/game-loss {userId, note}`, Judge ou organizador; `note` com 3+
  letras, senão 400 `gameLossReasonRequired`): o jogador perde o jogo em andamento esteja ele conectado ou não.
  `Room.judgeLoss(seat, judge)` (com o nome público de quem decidiu) não confere a conexão e encerra o jogo com
  `{ type: 'timeout', player, judge }`: o motor escreve `log.winJudgeLoss` ("{judge} (Judge) aplicou a derrota a
  {player}.") e o replay mostra "Derrota aplicada pelo Judge" (`replay.judgeLoss`/`replay.judgeDecision`). A auditoria
  ganha a intervenção `game_loss` (`payload`: `{ userId, name, opponent }`, `note`: o motivo, `game`: o jogo da
  série), que as Ocorrências mostram como "aplicou a derrota a X no jogo N (decisão do Judge)" com o motivo embaixo; o
  chamado aberto fecha com o desfecho `game_loss` (como `disconnect_loss`, não se escolhe ao retomar) e o jogador
  recebe `judgeGameLossBody` com o motivo. Web: botões **🏳 Derrota: {nome}** no painel (`GameLoss` em `Judge.tsx`),
  com o campo do motivo, a confirmação e o aviso de que não há volta. É a derrota **no jogo**: a série segue.
  **Match loss** (`POST …/matches/:m/match-loss {userId, note}`, mesmo handler `judgeDecisionLoss`, mesmas regras):
  `Room.judgeLoss(seat, judge, true)` anota `tournament.matchLoss = seat` na sala (exposto em `info().tournament.matchLoss`
  só com o jogo encerrado, para a mesa atrasada não adiantar o fim) e encerra com `{ type: 'timeout', player, judge,
  match: true }` (`log.winJudgeMatchLoss`, `replay.judgeMatchLoss`). O fim do jogo passa por `reportFromGame` (síncrono,
  soma a vitória); se a série ainda não fechou, a rota grava o placar com o oponente nos jogos que faltavam
  (`setMatchScore`, o placar do jogador fica como estava). Intervenção `match_loss` (`payload` com `wins`, o placar final
  p1/p2), desfecho `match_loss` no chamado, aviso `judgeMatchLossBody`. Web: numa série (`bestOf > 1`) o formulário da
  derrota mostra "A derrota vale: só este jogo / a partida inteira"; `seriesAfter` (`Online.tsx`) dá a série por
  decidida com `matchLoss`, então a tela de fim não oferece o próximo jogo.
- **Modo manual** (enquanto nem toda carta faz exatamente o que deveria): quem responde pela partida corrige a mesa e
  responde no lugar do jogador, para ele não perder por falta de automação. **Não há desfazer**: a rota `…/undo` e
  `Room.judgeUndo` saíram (pedido dos organizadores: jogada feita não volta). **Quem**: Admin e Dev em qualquer torneio, o
  organizador no dele e os Judges da lista só no torneio deles (`judged()`), sempre com o torneio em `running` e a
  partida da rodada atual em jogo (`liveMatch`): a permissão do Judge acaba sozinha quando o torneio termina ou quando ele
  sai da lista. Só em partidas de torneio (`Room.enterManual` recusa as outras filas, `manualTournamentOnly`), e **os
  jogadores não confirmam nada**: a decisão é de quem está no modo manual.
  - `POST …/matches/:m/manual {on, note?}`: `Room.enterManual` pausa a sala se ainda não estava (com um chamado aberto
    pelo Judge) e grava `RoomData.manual = {by, name, at}` (sobrevive a reinício; `room.manual` vai para todos, a faixa
    "X está corrigindo a mesa"). `on: false` (`leaveManual`) sai, e a partida continua pausada; `resume` também sai.
  - `GET …/matches/:m/plays` (**não** precisa do modo manual nem pausa a mesa; os jogadores recebem 403): `Room.plays()`
    devolve **todas** as jogadas, para conferir o que cada jogador fez e escolheu:
    `plays[]` = `{count, turn, player, action, pending, lines, by?}` (`action` com os uids reais; `pending` = a pergunta
    aberta antes dela, completa: as opções que havia, as cartas vistas, a carta da Vida; `lines` = as linhas do log que
    ela gerou, com as secretas; `by` = o Judge que respondeu no lugar do jogador, de `RoomData.answeredBy`), o `pending`
    de agora, `names` e `cards`/`defs` (uid → número e o texto só das cartas citadas). **Nunca vai a seed** (com ela daria
    para prever o deck). As jogadas são registradas pela própria mesa, enquanto ela anda (`rebuild` e `commit`), e não
    refeitas depois: refazer a partida com as cartas como estão no banco naquele momento podia dar outra mesa (uma carta
    corrigida no meio do jogo) e o motor recusava uma jogada gravada ("Aguardando o outro jogador.").
  - `POST …/matches/:m/judge-action {seq, player, op | action, note}`: `Room.judgeAct` aplica `{type:'judge', player, op, by}`
    ou, no lugar do jogador, a resposta à pergunta aberta (`JUDGE_ANSWERS`): `choose {uids}` (alvos, bloqueador),
    `answer {yes}` (sim/não, carta da Vida), `option {index}`, `pass` (Counter), `manualDone` ou `endTurn`. As cartas vêm
    pelo apelido da visão do Judge, pela posição de uma carta virada (`~0:life:2`) ou pelo uid de `plays` (as opções de
    uma escolha podem estar no deck). A resposta fica marcada em `RoomData.answeredBy` (posição → nome). Se a correção
    terminar a partida, a sala sai da pausa e o chamado fecha.
  - `seq` é a versão da mesa que o Judge viu (409 `boardChanged` se mudou); `note` é obrigatória (≥ 3 caracteres,
    `manualNoteRequired`) nas correções. Tudo vai para `tournament_interventions`.
  - Web: painel do Judge (`Judge.tsx`) com "📜 Jogadas e escolhas" sempre à mão (`JudgePlays.tsx`, `PlaysSheet`: da mais
    recente para a mais antiga, por turno, com a pergunta, as opções com ✔ no que foi escolhido, as cartas vistas, as
    linhas do log e o aviso quando uma escolha não gerou linha nenhuma; filtro por carta/jogador e "só escolhas"; o texto
    de cada jogada é o `describeReplayAction` dos replays, sobre o pedaço do estado que veio em `plays`), o guia
    "O que posso fazer como Judge?" e o "🛠 Modo manual" (`ManualTools`): um motivo só para tudo, "No lugar de"
    (`OnBehalf`, conforme o `pending` de `plays`) e as ferramentas por lado (comprar, embaralhar, DON!!) e por carta (mover, K.O., virar,
    ±1000, dar DON!!). Quem é Judge/organizador e abriu a mesa como espectador comum (lista "Ao vivo") vê
    "⚖ Entrar como Judge" na faixa do espectador. Na página do torneio, cada jogo gravado tem "📜 Jogadas" para o Judge
    e o organizador (o replay gravado refeito no navegador, `playsFromSetup`).
- **Ocorrências** (`GET …/incidents`, Judge/organizador): chamados (com nota), warnings e intervenções do Judge na mesa
  (`interventions`: modo manual e derrotas aplicadas; quem, com que papel, o quê, `removedCount` nos desfazer antigos, nota), com nomes.

### Início das rodadas e lobby

- **Duas etapas**: `start`/`next` **geram** a rodada (pareamentos à vista, `round_started_at = null`; jogadores marcam
  "Estou pronto" em `PUT …/matches/:m/ready {ready}`); `POST …/rounds/begin` **inicia** (todas as salas abrem ao mesmo
  tempo: `play` recusa antes, 409 `roundNotStarted`; a tolerância do W.O. conta daqui). `{begin: true}` em `start`/`next`
  faz as duas de uma vez. Notificações: na geração, oponente da rodada (`roundBody`); no início, "a rodada começou"
  (`roundStartBody`/`roundStartDeadlineBody`). O detalhe traz `roundStartedAt`, `tables` e `readyTables`.
- **Lobby** (`GET /api/tournaments/:id/lobby`, sem cache, leve): as mesas da rodada em cartões (jogadores, placar,
  `result`/`winner`, `room`, `paused`, `ready`, `present`) e, antes do início, os inscritos com `checkedIn`. **Só para
  Judge/organizador** (`viewer.judge`): `remaining`/`running` (relógio de cada jogador, de `Room.clock()`), `connected`,
  quem abriu o chamado (`call.byName`), `calls` (salas pedindo presença) e `warningsPending`. Jogadores recebem `null`
  nesses campos: nunca veem o relógio dos outros.

### Ingressos (`tickets/`)

Torneio com ingresso (`tournaments.ticketed`): a inscrição e o lobby são só de quem tem ingresso ou está na lista de
convidados. O ingresso é um produto da loja Shopify do organizador; o site só recebe os avisos (webhooks) que a loja
manda, assinados. Fluxo para o usuário: README, "Torneio com ingresso (Shopify)".

- **Arquivos**: `tickets/shopify.ts` (assinatura do aviso, leitura do pedido e do reembolso, link de compra, consulta do
  produto), `tickets/store.ts` (SQL e regras: de quem é cada ingresso), `tickets/config.ts` (o ingresso no formulário do
  torneio), `tickets/routes.ts` (rotas). A trava fica em `tournaments/routes.ts` (`ticketAccess` na inscrição,
  `lobbyAllowed` no lobby e no chat). No web, `TournamentTickets.tsx` e `i18n/tickets/`.
- **Tabelas**: `ticket_stores` (`owner_id`, `name`, `domain`, `secret` = segredo dos webhooks colado pelo organizador,
  `link_key` = chave do servidor para o código da conta, `last_event_at`/`last_topic` = último aviso válido);
  `tickets`, uma linha por unidade comprada (`code` único, `store_id`, `order_id`, `order_name`, `line_item_id`, `unit`,
  `product_id`, `variant_id`, `email`, `buyer_id` = quem comprou, `holder_id` = quem joga com ele, `tournament_id` = onde
  foi usado, `revoked_at`; `UNIQUE (store_id, line_item_id, unit)` torna o reenvio do aviso inócuo);
  `tournament_guests` (`tournament_id`, `email`). Em `tournaments`: `ticketed`, `ticket_store_id`, `ticket_product_id`,
  `ticket_variant_id`, `ticket_url`, `ticket_title`.
- **Aviso da loja**: `POST /api/tickets/shopify/:storeId`, num escopo do Fastify que recebe o corpo cru (a assinatura é
  `X-Shopify-Hmac-Sha256` = HMAC-SHA256 do corpo, em base64, com o segredo da loja). Assinatura errada: 401; certa:
  sempre 200. `orders/paid` cria os ingressos das linhas cujo produto é o ingresso de algum torneio da loja
  (`isTicketLine`: o resto do pedido não é guardado); `orders/cancelled` e `refunds/create` os revogam (a inscrição feita
  com eles cai se o torneio está em `registration`; em `running`, o jogador fica e `revokedEntrants` o marca, com aviso
  no celular ao organizador e aos Judges, `ticketRevokedBody`). Outros tópicos só marcam a loja como ligada.
- **De quem é o ingresso**: o link de compra é `https://<loja>/cart/<variante>:1?attributes[gumgumfight]=<conta>.<hmac>`
  (cart permalink do Shopify; o atributo volta em `note_attributes`). Sem o código, vale o e-mail do pedido contra o
  e-mail verificado de uma conta, na hora ou no login seguinte (`afterLogin` → `claimByEmail`). Comprou com outro
  e-mail: o ingresso fica sem dono e o organizador passa o código (`redeemCode`, 8 tentativas a cada 10 min por conta).
  Não há resgate por número do pedido + e-mail: os dois são fáceis de saber para quem não comprou. O comprador
  fica com uma unidade (`settleBuyer`); as outras ficam sem `holder_id` e o código delas aparece para ele.
- **Uso**: a inscrição nova marca `tickets.tournament_id` (`useTicket`; o convidado da lista não gasta ingresso);
  cancelar a inscrição ou apagar o torneio antes do início solta (`releaseTicket`, `releaseTournamentTickets`).
- **Produto**: o organizador cola o link da página; o servidor lê `https://<loja>/products/<handle>.js` para achar o id
  do produto e a variante. O endereço vem do usuário: só https, domínio público (o DNS é resolvido e endereços
  internos são recusados, `isPrivateAddress`), sem seguir redirecionamentos, e da resposta só saem os ids e o título.
  O número da variante, informado direto, dispensa a consulta.
- **Resposta do torneio**: `ticket` (`{ title, url, store, online }` ou null), `myTicket` (`{ has, guest, spare, buyUrl }`),
  `lobbyAllowed` e, para quem gerencia, `ticketStoreId`/`ticketProduct`; em cada inscrito, `ticketRevoked` (só para o
  organizador e os Judges). `GET …/tickets` traz também `revokedPlayers`.

### Chat do lobby (`tournaments/chat.ts`)

Uma conversa por torneio, mostrada no lobby (`LobbyChat.tsx`; a resposta do lobby traz `chat: true`). A Sala do Tempo
não tem (`hasLobbyChat`: `chat: false` e as rotas respondem 404 `lobbyChatOff`).

- **Rotas**: `GET /api/tournaments/:id/chat` (pública) devolve `{ rev, post, moderate, max, messages }`, com as últimas
  `LOBBY_CHAT_WINDOW` (100) mensagens não apagadas (`{ id, userId, name, role, text, at }`); `post` diz se quem pede pode
  escrever (`ok`) ou por que não (`login`, `participants`, `closed`) e `moderate`, se pode apagar as mensagens dos
  outros. `POST …/chat { text }` (201) e `DELETE …/chat/:messageId` devolvem a conversa já atualizada.
- **Quem escreve** (`chatRole`): o organizador (`organizer`), um Judge da lista (`judge`), um inscrito, mesmo eliminado ou
  desistente (`player`), e um Admin/Dev que não seja nenhum dos três (`judge`). Os outros recebem 403
  `lobbyChatParticipantsOnly`. O nome é o do perfil público na hora da mensagem. **Quem apaga**: o autor, um Judge ou
  quem gerencia o torneio (403 `lobbyChatCannotRemove`); a mensagem ganha `removed_at`/`removed_by` e some da conversa.
- **Texto e ritmo**: os do chat da partida (`online/chat-rules.ts`), com até `LOBBY_CHAT_MAX_LENGTH` (240) caracteres;
  o ritmo é por conta e por torneio, em memória.
- **Aberto até quando** (`lobbyChatOpen`): durante as inscrições e o torneio, e por `LOBBY_CHAT_AFTER_MS` (2 h) depois de
  `finished_at`; depois disso, 409 `lobbyChatClosed` (ler e apagar continuam valendo).
- **Consulta**: o lobby não tem canal aberto com o servidor, então a tela consulta o chat a cada 2,5 s (`poll`). A
  conversa de cada torneio fica pronta em memória (`LobbyChat.feed`) com uma versão `rev`, refeita só quando alguém
  escreve ou apaga (o prefixo sorteado ao subir impede que um reinício repita uma versão antiga). O ETag é
  `rev:post:moderate`: a consulta sem novidade sai como 304 e custa só a sessão, o torneio e o papel de quem pede. As
  gravações do chat **não** mexem em `dataVersion` (não invalidam o cache das outras respostas).
- **Tela**: a partir de 1100 px o chat é uma coluna ao lado das mesas; abaixo disso, uma barra presa embaixo com a
  última mensagem e a contagem das que chegaram com ela fechada (o que já foi visto fica em
  `sessionStorage.gumgum.lobbyChatSeen.<torneio>`). A resposta de um envio já traz a conversa, e uma consulta que
  saiu antes do envio é descartada (`epoch`), para a mensagem não sumir e voltar. Sem animações.

### Check-in e relógio (`tournaments/clock.ts`)

Torneio com `check_in = 1` (exige `starts_at`): `tournamentTick` roda a cada 5 s no servidor (`registerTournamentRoutes`;
com relógio injetado nos testes não roda sozinho e é chamado por `app.tournamentTick()`).

- **Check-in** (`POST /api/tournaments/:id/checkin`): aberto de `starts_at − 30 min` até o início, só para inscritos.
- **Início automático** (só com `auto_start`; sem ele, **o organizador dá o start mesmo com a hora atingida**): em
  `starts_at` (até 1 h depois, se o servidor estava fora do ar; passado isso, o organizador começa à mão), com ≥ 2
  inscritos, `beginTournament` sorteia e grava a rodada 1 entre **todos** os inscritos e `startRound` já a inicia.
- **Rodadas seguintes sozinhas** (também só com `auto_start`): com o torneio `running` e todas as partidas da rodada
  atual com resultado (`roundComplete`), o relógio chama `advanceRound` (a mesma lógica de `POST /next`: suíço, top
  cut, próxima fase ou `finishTournament`) e `startRound` na hora. **Nada segura o torneio além do organizador desligar
  o início automático**: relatos do torneio não resolvidos (`match_reports`), chamados de Judge abertos
  (`tournament_calls`) e warnings à espera da decisão do organizador (`pendingWarnings`) não impedem a rodada (o
  organizador pode estar jogando ou ter saído); `autoPending` os conta e, se houver algum, a rodada sai assim mesmo e o
  organizador e os Judges recebem o aviso `autoPendingBody` (ou `autoPendingFinishedBody`, no encerramento), numa
  notificação à parte (`tag` `tour-<id>-pending`) para não tomar o lugar da do pareamento. `GET /api/tournaments/:id`
  devolve `autoPending` (para Judge e organizador). O `POST /next` à mão continua travado por warnings pendentes. Sem
  `auto_start`, o relógio não gera rodadas.
- **Ligar e desligar** (`PUT /api/tournaments/:id/auto {on}`, só o organizador; `canToggleAuto` no detalhe): vale
  antes do início e com o torneio em andamento, só com `check_in` (é o relógio desses torneios que gera as rodadas) e
  fora da Sala do Tempo. Ligar com a rodada gerada e à espera do start (`round_started_at` null) já a inicia.
- **W.O. por ausência**: `round_started_at + tolerance_min` depois de cada rodada **iniciada**, cada partida pendente com placar 0 x 0 é
  conferida: presença = entrou na sala (`p1_in`/`p2_in`, gravado em `play`) ou, na rodada 1, fez check-in. O ausente
  perde (`reported_by = noshow`) e, na segunda derrota por ausência no torneio (`NO_SHOW_LIMIT`, contada por
  `noShowCount` nas partidas `noshow` que ele perdeu), sai (`dropped`); os dois ausentes = `result = none`, e a
  ausência conta para os dois. A sala em espera é fechada (`lobby.closeIfWaiting`, com o desfecho no aviso `closed`:
  `{ ended: { winner, reason } }`, que a tela de espera mostra a quem estava nela). A varredura roda uma vez por
  rodada (`round_wo`), então o organizador pode zerar/corrigir depois sem que o W.O. volte. Na chave, `singleNextRound` dá bye a quem avançaria contra uma mesa sem
  vencedor; sem ninguém para avançar, `next` encerra.
- **W.O. à mão e vencedor sem jogo** (Judge ou organizador): `POST /matches/:matchId/decide` (`{ winner, noShow?,
  note? }`) fecha uma partida pendente da rodada atual sem jogo em andamento (com jogo, 409 `matchPlayingUseJudge`: a
  derrota é aplicada na sala); `noShow` só vale para quem não está na sala e conta como ausência. `POST
  /rounds/noshow` dá o W.O. a todos os que ainda não entraram na sala (aqui o check-in da rodada 1 não é presença:
  `absentSides(..., strict)`) e devolve `{ tables, players, removed }`. Os dois gravam a intervenção (`walkover` ou
  `winner`). O lobby (`GET /lobby`) marca `missing` por lado e soma `missing: { tables, players }` para quem é Judge,
  e aceita `?q=` (Judge): a busca pelo e-mail e pelo nome da conta é feita no servidor e só os ids voltam (`search`).
- **Ausência por inatividade** (só salas `tournament`; `INACTIVE_MS` = 5 min, ou `TOURNAMENT_IDLE_SECONDS`): a sala
  guarda o último sinal de vida de cada assento (uma jogada, ou `POST /api/online/rooms/:id/activity`, que o navegador
  manda no máximo a cada 20 s quando o jogador da vez toca na tela) e desde quando a mesa espera quem está na vez.
  Passado o tempo sem sinal, `Room.idle` marca o assento (`room.idle = { seat, ms }` no estado, para os dois e para o
  Judge) e o evento `idle` sai uma vez: notificação ao jogador e ao organizador e Judges (`idleNotice`). Nada pausa;
  uma jogada, um toque dele ou a pausa do Judge desfazem. O lobby do Judge lista as mesas em `idles` (e `idle` na
  mesa), e `POST /matches/:matchId/loss` aceita o ausente por inatividade além do desconectado (intervenção `loss`
  com `payload.idle`). Só em memória: reiniciar o servidor recomeça a contagem.
- **Mesa final**: a sala de torneio terminada dura `TOURNAMENT_FINISHED_TTL_MS` (1 h). Com a série decidida
  (`Room.seriesOver`), a visão dos dois assentos e do Judge passa a incluir as mãos, a Vida e o topo de cada deck
  (`finalCardsOf`); o resto segue fechado (`sealed`). `POST /matches/:matchId/final` devolve o assento de quem jogou
  (ou só a sala, para o Judge) enquanto a sala existe (`finalRoom` na mesa do lobby).
- **Notificações** (para quem ligou os avisos de torneios): check-in aberto (uma vez por `starts_at`, só para quem não
  confirmou), rodada nova em `start`, `next` e no início automático (oponente e prazo de tolerância, ou bye), rodada
  completa à espera no início automático (para o organizador e os Judges, com os motivos) e, em `play`, "oponente
  esperando na sala" para o outro jogador quando a sala do jogo é criada.
- **Atalho da tela inicial**: `GET /api/tournaments/me` (a cada 10 s, só logado) devolve os torneios em que a conta está
  em jogo agora (check-in aberto ou `running`), com a partida da rodada, o oponente, a situação da sala e o prazo.
  A tela mostra um atalho para cada um (`homeMatches.ts` decide as faixas: um atalho por torneio, a faixa "voltar à
  partida" só para as partidas sem atalho de torneio, e nenhum atalho de torneio enquanto há partida fora de torneio).

### Auditoria: jogos gravados e relatos (`reports/`)

- **`tournament_games`**: uma linha por jogo disputado numa sala de torneio (`match_id` = série, `game`,
  `stats_match_id` = partida em `matches` com o replay, `winner`, `counted` = entrou no placar; um jogo de uma sala
  que já não era a atual fica gravado com `counted = 0`). Gravada em `reportFromGame`. O replay em `matches.replay`
  passou a guardar `version`, `names` e `deckIds` (os antigos usam a versão 8 se `legacySetup`, senão a atual).
- **`match_reports`**: relato de bug de um jogador sobre uma partida (`match_id`, `tournament_id` quando é de torneio,
  `reporter_id`, o formulário — `card` (a carta), `text` (a interação que deu problema), `expected` (o que deveria ter
  acontecido), `notify` (quer ser avisado da correção) —, `resolved_at`/`resolved_by`/`note` e `notified_at`; um por
  jogador e partida — relatar de novo troca o formulário e reabre).
- **Rotas**: `GET /api/matches/:id/replay` (arquivo de replay para a mesa: quem jogou, o organizador do torneio ou
  admin/dev), `GET /api/matches/:id` (resumo), `POST /api/matches/:id/report` (um dos jogadores, logado, em qualquer partida
  gravada: `{text, card?, expected?, notify?}`), `GET /api/reports?tournament=&status=open|resolved|all` (admin/dev: todos; organizador: dos torneios
  dele), `PUT /api/reports/:id` (`{resolved, note}`; admin/dev ou o organizador do torneio). Resolver um relato com
  `notify` manda uma notificação (Web Push, `reportFixed*` em `push/messages.ts`) para os aparelhos da conta de quem
  relatou, uma vez só (`notified_at`), mesmo com os avisos de partidas e torneios desligados (categoria `null`).
- **Interface**: a tela de resultado de toda partida gravada (contra o bot, online, ranqueada, de torneio) tem
  **Relatar um bug** abaixo de "Baixar replay" (`ReportModal`: carta — com as cartas da partida como sugestão —,
  interação, o que deveria ter acontecido e o aviso da correção, que liga as notificações do aparelho se preciso); cada partida do torneio lista os **Jogos gravados** com "Assistir replay"
  (`setupFromReplay`, em `game/setup.ts`, monta a mesa em modo replay a partir do JSON); o organizador tem a aba
  **Relatos** no torneio e Admin/Dev a aba **Relatos de partidas** em Administração (`ReportsPanel`, em
  `components/Reports.tsx`).

### Algoritmos (`tournaments/pairing.ts`)

- **Suíço**: vitória = 3 pontos; bye conta como vitória e vai para o último colocado que ainda não teve (só
  `result = bye` conta como bye: a derrota `loss` da inscrição atrasada também não tem oponente, mas não é bye; ela
  conta como jogada e perdida, sem entrar no OMW de ninguém). Classificação:
  pontos → OMW (média da taxa de vitória dos oponentes, mínimo 1/3 cada) → OOMW → seed sorteado. Pareamento pela
  classificação com backtracking (orçamento 50.000) para não repetir confrontos; se impossível, aceita repetição.
- **Eliminação simples / top cut**: chave de tamanho 2^⌈log₂ n⌉, ordem `1, n, n/2+1, n/2, …` (1º e 2º só na final);
  vagas vazias = bye para os cabeças. Top cut re-semeia pela classificação do suíço (desistentes fora). No torneio
  privado em eliminação simples a primeira rodada pode vir da chave montada pelo organizador (ver "Torneio privado").
- **Disputa de 3º lugar** (`tournaments.third_place`; só com semifinais): `singleNextRound(…, third)` acrescenta à
  rodada da final uma partida entre os perdedores das semifinais, marcada com `tournament_matches.third` (a fase
  continua `elim`). Ela não é mesa da chave: tudo que deriva a fase pelo número de mesas usa `bracketTablesOf`
  (rótulo, melhor de N, `nextStep`). Na classificação não conta como vitória na chave; quem a vence fica à frente
  (`wonThird`) e os dois seguem `alive` enquanto ela não acaba. Corrigir uma semifinal já passada troca os dois
  jogadores entre a final e a disputa (ou tira o perdedor dela, na derrota dupla).
- **Cabeça de chave mais alto escolhe quem começa** (`tournaments.seed_choice`): no jogo 1 de cada série da
  eliminatória, `seedChooser` (rotas) acha o de menor número em `elimSeeds` (`tournaments/clock.ts`: a vaga na chave
  na eliminação simples, a colocação no suíço no top cut; números iguais = ninguém, vale o sorteio) e a sala recebe
  `chooserUserId`. O motor não sorteia: `GameConfig.firstChooser` cria o mesmo `pending: chooseFirst` para esse
  jogador e marca `GameState.noRoll` (a mesa não mostra os dados). O replay grava `firstChooser`, e todo lugar que
  refaz a partida o repassa (estatísticas, relatos, decisões, replay do web).
- **Chave em árvore** (web, `tourBracket.ts` + `components/TournamentBracket.tsx`): `treeFromRounds` monta as
  colunas a partir das rodadas da eliminatória (cada partida fica onde os jogadores dela estavam na fase anterior;
  o que ainda não saiu é projetado: vencedor conhecido ou "Vencedor da mesa N") e `treeFromSlots` faz o mesmo com a
  chave em montagem. Se as rodadas não fecham uma chave, a árvore não aparece e fica a lista. O `GET` do torneio
  manda `elimSeeds` (id → número) para os números ao lado dos nomes.
- **Série**: `winsNeeded = ⌊bestOf/2⌋ + 1`. `elimBestOf(tamanhoDaFase)` escolhe 5, 3 ou 1.

### Integração com as salas online

`POST /api/tournaments/:id/matches/:matchId/play` confere que quem pede é p1/p2, torneio `running`, rodada atual, série
sem resultado, jogador não desistiu; chama `lobby.tournamentRoom(seat, format, {id, name, round, label, matchId,
game, bestOf, wins, firstUserId})`. O primeiro a entrar abre a sala (`waiting`), o segundo a inicia. No fim do jogo,
`reportFromGame` (ligado em `app.ts` como `onTournamentGame`) soma a vitória se a sala for a atual da série, define
`next_first`, zera `room_id`, grava `match_id`, e fecha a série quando alguém atinge `winsNeeded`. Cada jogo entra nas
estatísticas com `queue = 'tournament'`.

**Dois torneios ao mesmo tempo.** O lobby deixa uma partida em andamento por jogador (`Lobby.busy`, 409
`alreadyPlaying`), com uma exceção: a mesa de um torneio não é impedida pela mesa de **outro** torneio
(`otherTournament`, em `online/lobby.ts`), então a mesma conta joga duas mesas de torneios diferentes, uma em cada
aba ou aparelho. Abrir a sala de um torneio também não fecha a sala em espera de outro (as demais salas em espera do
jogador continuam sendo fechadas). Fila, sala privada, revanche e treino contra o bot do servidor (a Sala do Tempo
inclusive) seguem barrados por qualquer partida em andamento, e barram a mesa de torneio.

### Organização

Criar: `organizer`, `admin`, `dev`. Gerenciar: o organizador que criou, ou admin/dev. O organizador lança/corrige
placares (`{wins: [a, b]}` ou `{result}`; rodadas passadas exigem vencedor; corrigir vencedor na chave troca o jogador
da partida seguinte se ela ainda não começou; resultados do suíço travam depois do top cut), tira jogadores
(`drop`: partida pendente vai para o oponente), avança (`next`: próxima rodada do suíço, top cut, próxima fase, ou
encerramento) e encerra antes (`finish`). A página do torneio consulta `GET /api/tournaments/:id` a cada 5 s enquanto
`running`; listas completas só para organizador/próprio jogador até o fim.

Ferramentas de mesa (só quem gerencia; cada ação vai para o log do servidor):

- **Derrota dupla** (`PUT …/matches/:m/result` com `{result: 'double', dropBoth?}`): `result = none`, 0 x 0,
  `reported_by` = quem lançou; os dois seguem no torneio (`dropBoth`: saem, como no `drop`). Suíço: qualquer rodada,
  até o top cut começar. Chave: na rodada atual os dois saem da chave (a mesa seguinte fica com bye); em rodada
  passada, só se a partida seguinte ainda não começou: o vencedor antigo sai dela e o oponente fica de bye
  (`vacateInMatch`).
- **Desfazer desistência** (`POST …/players/:userId/reinstate` com `{restoreMatch?}`): `dropped = 0`, pareado a partir
  da próxima rodada. Se a saída decidiu a partida da rodada atual (`drop`/`noshow`, com ele perdendo), ela pode voltar
  a ficar pendente (`restoreMatch`). Suíço: enquanto o suíço não acabou. Chave: só quem ainda está na fase atual e não
  perdeu nela jogando (se perdeu pela saída, volta obrigatoriamente devolvendo a partida). O detalhe do torneio diz
  para quem gerencia, em cada inscrito que saiu, `reinstate` = `no | optional | required` (null = não pode voltar).
  Notificação "Você voltou ao torneio".
- **Inscrição atrasada** (`PUT …/late` com `{open, player?}` = apelido): só no suíço com ≥ 2 rodadas, enquanto a
  rodada 1 está em andamento (gerar a rodada 2 fecha a janela). Liberada, a conta se inscreve pelo `POST …/register`
  normal (deck validado e congelado, `max_players` vale): `lateRegister` grava o inscrito com `seed` = último + 1 e uma
  partida da rodada 1 sem oponente com `result = loss`, `reported_by = late`. A liberação para um jogador específico é
  usada uma vez.

### Kit de divulgação

Com o torneio `finished`, quem gerencia abre "Kit de divulgação" e baixa as peças para redes sociais, em
1080×1350 (feed/carrossel) ou 1080×1920 (stories): campeão, campanha do campeão (uma linha por rodada; fundo puxando
para a cor do resultado da série; por jogo, uma linha com três selinhos: o dado, aceso se o campeão venceu o sorteio e
translúcido se perdeu (só nos jogos com sorteio), a curva de DON!! em que jogou, ímpar começando ou par em segundo, e
W/L verde ou vermelho com o resultado do jogo; a série melhor de 3 empilha os jogos e ganha altura), decklists do top 4 (arte das cartas, líder primeiro, depois por custo, quantidade em selo e código), pizza
dos líderes do top 8 (só com mais de 8 inscritos) e de todos os inscritos (fatias com a arte do líder). Cada peça sai
em PNG; "Baixar tudo" gera um ZIP numerado na ordem do carrossel e "Baixar PDF", um A4 com uma peça por página.

- **Dados:** `GET /api/tournaments/:id/recap` (`tournaments/recap.ts`; só quem gerencia, 409 antes do fim). A curva
  vem de `tournament_games.stats_match_id` → `match_seats.went_first` da conta; o dado (`wonRoll`), do replay gravado em
  `matches.replay`: com `firstPlayer` fixo (jogos 2+ da série, quem perdeu o anterior começa) não houve sorteio (null);
  senão, quem venceu é o autor da primeira ação, a resposta "primeiro ou segundo?", ou, sem ela, o sorteado
  (`matches.first_player`). Jogos lançados pelo organizador ou por
  W.O. não têm o dado e aparecem como "Resultado lançado"/"W.O.". Encerrado por `finish` → `earlyFinish` (aviso na peça).
- **Desenho:** no navegador de quem organiza, em canvas (`apps/web/src/recap/draw.ts`), sem custo na VPS. O
  componente (`TournamentRecap.tsx`), o desenho e os geradores de ZIP e PDF (`recap/export.ts`, sem dependências:
  ZIP sem compressão e PDF com JPEG embutido) ficam num chunk carregado só quando o kit é aberto.
- **Imagens das cartas:** o canvas só exporta com imagens da mesma origem, então o recap devolve as URLs reescritas
  para `/card-img/<origem>/<caminho>` (`card-images.ts`; origens aceitas: optcgapi e optcgleaks). Em produção o Nginx
  atende esse caminho com `proxy_pass` + `proxy_cache` em disco (`deploy/bootstrap-hostinger.sh`); sem o Nginx (ou
  antes de rodar o bootstrap de novo), o próprio app busca na origem. Com `CARD_IMAGES=off`, o kit sai sem arte
  (nome e código). A reescrita (`proxiedImageUrl`) e a tabela de origens ficam no motor (`art.ts`), porque o
  navegador também reescreve (decklist do oponente, abaixo); `card-images.ts` só registra a rota.

### Decklist do oponente no fim da partida

No resumo do fim de qualquer partida (`GameResult.tsx`), o botão "Decklist do oponente" (quem assiste vê um botão
por jogador) abre `MatchDeck.tsx`: a lista completa do deck como imagem, a mesma peça das decklists do kit (grade com o
Líder primeiro, quantidade em selo e código; `drawMatchDeck` em `recap/draw.ts`, 1080×1350, com o nome do jogador,
"vs. oponente" e a data), para baixar em PNG, e em texto no formato do construtor (`1xST01-001`, `4x…`) para copiar
(`navigator.clipboard`; sem ele, a lista fica num `<textarea>` para selecionar).

- **Dados:** nada vem do servidor. `deckOfPlayer` (motor, `deck.ts`) refaz a lista a partir de `state.cards` (as cartas
  do jogador, menos o Líder); `viewFor` só entrega todas as cartas do oponente com `phase = 'gameover'` (antes, alguma
  está escondida e a função devolve null, e o botão nem aparece). `recap/matchDeck.ts` ordena por custo e número, usa a
  arte alternativa da instância (`cardImage`) reescrita por `proxiedImageUrl` e monta o texto com `formatDeckList`.
- **Partidas de torneio (listas fechadas até o fim):** as listas de um torneio só se abrem quando ele termina, então
  o fim de um jogo de torneio não pode entregá-las. `viewFor`/`visibleCards`/`aliasRefs` aceitam `{ revealEnd: false }`
  (`ViewOptions`): o fim não revela nada a mais, cada um segue vendo o que via em jogo (a própria mão; a mão e o deck do
  oponente continuam `?`). A sala passa isso quando é de torneio (`Room.sealed`, `queue = 'tournament'`), e aí
  `deckOfPlayer` devolve null e o botão não aparece. Pelo mesmo motivo, `Room.replay()` devolve null nessas salas e
  `GET /api/online/rooms/:id/replay` responde 403 (`replayTournament`); o resumo não mostra "Baixar replay" e avisa
  (`online.decksSealed`). Os replays gravados (`GET /api/matches/:id/replay` e `statsMatchId` na página do torneio)
  saem para o organizador, os Judges e admins sempre, e para os dois jogadores só com `status = 'finished'`
  (`replayTournamentRunning` até lá).
- **Imagens desligadas** (servidor ou preferência do jogador): a peça sai com nome e código, como no kit.
- O componente, o desenho e os carregadores de imagens, fontes e logo (`recap/assets.ts`, compartilhados com o kit)
  ficam no chunk do kit, carregado só ao abrir.

### Sala do Tempo (`tournaments/chamber.ts`)

Torneio simulado do Time ([`docs/plano-sala-do-tempo.md`](plano-sala-do-tempo.md)): um torneio suíço com
`tournaments.chamber` (id do preset de `data/chamber/`) e `chamber_size`, cujas vagas que os humanos não ocupam são
preenchidas no início por **jogadores virtuais** (`tournament_virtuals`: `id` = `v:17`, `leader`, `deck_id`, `skill`,
`seed`), sorteados pela distribuição de Líderes do preset (`spawnVirtuals`; o deck de cada Líder por `chamberDecks`: o do
preset, senão o do meta, senão um deck pronto com o Líder, só válidos no formato). Os ids dos virtuais entram em
`tournament_matches.p1/p2`; `entrants` (inscritos + virtuais, com o deck pronto de cada um) é a lista do pareamento, da
classificação, do lobby, dos nomes e do kit, enquanto `listPlayers` segue só com os humanos.

- `beginChamber`/`advanceChamber` geram a rodada com todos e, em seguida, `resolveVirtualTables` lança o placar das mesas
  com dois virtuais (`reported_by = 'sim'`): por jogo, chance = sigmoide(logit(`matchupRate` do preset, 50% sem o par)
  + 0,6 × (`skill` A − `skill` B)); jogos até a maioria (`simulateSeries`). As mesas com humano ficam pendentes.
- `POST …/matches/:m/play` com oponente virtual abre `lobby.createBotRoom(…, 'team', tournament)` com o deck do virtual
  (`queue = 'bot'`; o jogo entra nas estatísticas como partida contra o bot) e `RoomTournament.virtualId`; `finishMatch`
  reporta o virtual como vencedor/perdedor e `reportFromGame` soma na série. Voltar à mesa devolve o mesmo assento.
- Rotas: `GET /api/tournaments/chamber/presets` (Time) e `POST /api/tournaments/chamber` (`{ preset, name?, players?,
  rounds?, topCut?, bo3From?, bo5From? }`; Time, com `ONLINE_BOT_ROOMS` ligado). Quem abriu gerencia (`canManage`); só o
  Time se inscreve (`chamberTeamOnly`); a sala não se edita (`chamberNoEdit`); basta um inscrito para começar.
- Detalhe enxuto: só as mesas com humano em cada rodada (`tables`/`virtualTables` na rodada), classificação com os 32
  primeiros + humanos + oponentes + vizinhos (`standingsTotal`), refs das mesas e da classificação com `virtual` e o
  Líder, e o bloco `chamber` (preset, distribuição com deck e contagem por Líder, "outros", `botRooms`, `presetMissing`).
  `listFinished`/`listOpen` ignoram a sala (fora do meta). `GET /api/tournaments` nunca traz as salas;
  `GET /api/tournaments?chamber=1` traz só elas, e só para o Time (com `canChamber`).

### Torneio expresso (`tournaments/express.ts`)

Um torneio simulado de uma conta só, montado e tocado pelo servidor
([`docs/plano-secao-sala-do-tempo.md`](plano-secao-sala-do-tempo.md), seção 5). É o motor acima com duas diferenças: o
evento não vem de `data/chamber/`, e ninguém clica para gerar a rodada.

- **O evento**: `expressField(db, pack, at)` junta os decks prontos do grupo `meta` que valem no Standard
  (`playableBuiltins`; com os spoilers ligados só se algum deles depender disso) e dá a cada um a fração de
  `packWeights`: a primeira medida do último pacote (`getMetaPack(db, 'latest')`) que traz algum dos Líderes, entre a
  soma das partidas dos confrontos (com `matchupQueue`), as partidas de `pack.meta` e as aparições em
  `pack.tournaments[].top`; quem a medida não traz fica com metade do menor peso, e dois decks do mesmo Líder dividem a
  fatia. `packMatchups` monta a matriz das mesas estatísticas (pares com 20 partidas ou mais, entre 5% e 95%).
  `expressPreset` devolve isso como um `ChamberPreset` de `2^rodadas` jogadores, sem "outros", sem top cut e em Bo1.
- **Onde fica**: `tournaments.chamber = '@express'` (`EXPRESS_CHAMBER`; não é nome de arquivo) e o preset em
  `tournaments.chamber_preset` (JSON). `presetOf` em `routes.ts` lê primeiro o preset guardado (`frozenPreset`) e só
  depois o arquivo, então todo o resto do torneio simulado (jogar contra o virtual, a página, a classificação) vale
  sem mudança.
- **Quem toca**: `runExpress(db, id, at)` inicia a rodada gerada (`startRound`) e, com `roundComplete`, chama
  `advanceChamber` (gera a seguinte ou encerra), em laço até precisar do jogador. Chamam: a criação, o fim de um jogo
  de torneio (`onTournamentGame` em `app.ts`, depois de `reportFromGame`), o abandono (`removePlayer`) e o relógio dos
  torneios (`runAllExpress`, para o resultado lançado à mão).
- **Rotas** (só `isTeam`): `GET /api/tournaments/express` → `{ botRooms, minRounds, maxRounds, field: { format,
  spoilers, spoilerSet, basis, pack, decks[] }, runs[] }` (cada `run`: o torneio, o deck e a campanha da conta: `wins`,
  `losses`, `rank`, `dropped`); `POST /api/tournaments/express` (`{ deckId, rounds, name? }`) cria, inscreve, começa e
  devolve o detalhe. Erros: `chamberTeamOnly` (403), `chamberNeedsBotRooms` (409), `invalidExpressRounds` (400, com
  `min`/`max`), `expressRunning` (409, com o `id` do que está aberto), `expressNoDecks` (409) e os do deck.
- **Limites**: um em andamento por conta; os 20 últimos de cada conta ficam (`KEEP_EXPRESS`; os mais antigos são
  apagados ao abrir um novo). `listTournaments(db, limit, EXPRESS_CHAMBER)` tira os expressos de `GET /api/tournaments`
  e de `?chamber=1`; `listChamberBy` lista os de uma conta.

### Seção "Sala do Tempo" (`components/TimeRoom.tsx`)

A casa do treino do Time ([`docs/plano-secao-sala-do-tempo.md`](plano-secao-sala-do-tempo.md)), na tela `team`
(`/?tela=time`; o App só a desenha com `isTeam`). Um saguão com as portas, cada uma uma área do mesmo componente
(`TimeRoomArea`):

- **Treino** (`Train`): o deck do jogador (`DeckPicker`), o adversário entre os decks do meta (`DeckSummary.meta`) ou o
  sorteio entre os que valem nas regras, as regras (`trainMode`: Standard com as lançadas, com a próxima coleção ou
  Livre) e quem começa. Com `botRooms` e conta, abre a sala do servidor (`api.online.botRoom(…, 'team')`; 503 = roda
  no navegador); sem isso, `buildSetup` com `botLevel: 'team'`, o perfil do deck (`api.bot.profile`) e o palpite de mão.
- **Torneio simulado**: `api.tournaments.chambers()` e o `ChamberForm`; a página da sala é a de torneio de sempre, que
  volta para a seção (`Tournaments onChamberBack`).
- **Torneio expresso** (`TimeRoomExpress.tsx`): `api.tournaments.express()` (o campo e os torneios da conta) e, com um
  em andamento, `api.tournaments.get(id)`. A montagem mostra o deck, as rodadas e o campo (`sharePercents`); o cartão
  da campanha (`RunCard`) tira de `expressSteps` a situação de cada rodada e abre a mesa com `api.tournaments.play`
  (`onExpressPlay` → tela `online` com `tournament` e `team`). O torneio visto por último fica em `sessionStorage`
  (`gumgum.timeroom.express`): ao voltar do último jogo, o resultado dele aparece em destaque.
- **Guias** (`TimeRoomGuide.tsx`): `api.bot.profile(id)` (guia, perfil e `leaders`) + `api.deck(id)`. O guia visual
  monta o cabeçalho, o resumo do perfil (mão inicial e plano por DON!!), a lista com `guideNumbers` (curva de custo e
  Counter por tipo), os confrontos e os capítulos (`splitGuide`: um por `##`). O texto passa por `Markdown.tsx`
  (`parseBlocks`: títulos, parágrafos, listas com um nível, citações, tabelas; negrito, itálico, código e links
  http/https), que monta elementos do React e nunca HTML cru.
- **Relatórios** (`BotReports`) e **Oficina** (`MetaRoutine` + `MetaDecksPanel`, só com `dev`), que saíram da antiga
  tela "Bot do Time" e da aba da Administração.

O App guarda a volta: `{ name: 'team', area }` reabre a seção na área de onde o jogo, o replay ou a sala saiu, e
`online.team` marca a sala de treino aberta por ela (com `tournament`, a mesa do torneio expresso, que volta para a
área `express`; a página do evento volta por `onChamberBack(express)`). O visual (`.timeroom` em `styles.css`) define as cores da sala
por tema e liga cada movimento à opção "Animações" (`anim-full`/`anim-soft`/`anim-off` na raiz da seção).

---

## 13. Infraestrutura: build, CI/CD, VPS


### Pacote de produção (`scripts/build-release.sh`)

```
release/
├── server/index.mjs        2,5 MB  (servidor + motor empacotados pelo esbuild, ESM, sem módulos nativos)
├── server/import-cards.mjs 366 KB
├── server/seed-cli.mjs     159 KB
├── web/                    1,5 MB  (index.html, assets/ com hash, manifest, ícones)
├── data/                   708 KB  (cards, decks, spoilers, translations, card-types)
├── deploy/                 remote-deploy.sh, ecosystem.config.cjs
└── VERSION                 hash do commit
```

Total 5,1 MB. Roda com `node release/server/index.mjs` em qualquer máquina com Node ≥ 22.13 (x64 ou ARM), sem
`npm install`.

### Pipeline (`.github/workflows/ci-deploy.yml`)

```
push/PR em qualquer branch ──▶ job "test": npm ci → typecheck → npm test → build:release → smoke test
                                           (sobe o pacote, /api/health, /api/decks, index.html, import --dry-run)
                                           → artefato gumgumfight-<sha>.tgz (7 dias)
PR e "Run workflow" ──────────▶ job "e2e" (em paralelo): npm ci → playwright install chromium webkit → npm run e2e
                                           → artefato e2e-report (relatório HTML e traces) só quando falha
push na main ────────────────▶ job "deploy", depois de "test" (environment production,  https://gumgumfight.app)
"Run workflow" na main ──────▶ o mesmo deploy (input import_sets opcional)
"Run workflow" em outro branch ▶ só "test" e "e2e": nada é publicado
```

O job "e2e" roda uma vez por mudança, no pull request: o push do branch e o push na `main` não o repetem, e o deploy
não espera por ele (uma falha intermitente dos testes de ponta a ponta não segura a produção). O que isso custa: um
push direto na `main`, sem PR, é publicado só com os testes de unidade e o smoke test do pacote.

Testes de ponta a ponta (`e2e/`, Playwright, plano em [`plano-testes-e2e.md`](plano-testes-e2e.md)): o `webServer` do
`e2e/playwright.config.ts` roda `e2e/serve.ts`, que sobe o mesmo `apps/server/src/index.ts` com um banco SQLite novo em
`e2e/.tmp/<porta>/` (`NODE_ENV=test`, `CARD_IMAGES=off`, `PUSH=off`) servindo `apps/web/dist`. Projetos `desktop`
(Chromium) e `iphone` (iPhone 13 no WebKit, só os testes `@iphone`; sem WebKit instalado, fora do CI, cai para o
Chromium com a emulação do iPhone). Um worker, textos pela chave do dicionário pt-BR, erro não tratado na página reprova.
Os fluxos com dois jogadores abrem outro contexto (`newPlayer()`); o login de teste é o `e2e/support/account-cli.ts`, que
cria a conta e a sessão no banco temporário com `upsertGoogleUser`/`createSession` e devolve o token para o cookie
`gg_session` (sem rota de teste no servidor).

Deploy: `scp` do `.tgz` para `~/apps/gumgumfight/releases/<sha>`, `remote-deploy.sh`: grava `GOOGLE_CLIENT_ID`/
`ADMIN_EMAILS` em `shared/deploy.env`, troca o symlink `current` (atomicamente, `mv -T`), `pm2 startOrReload`,
espera `/api/health` até 30 s; **se falhar volta o symlink e recarrega a versão anterior**; mantém 5 releases;
antes de ativar, traz para `web/assets` do release novo os arquivos do anterior com menos de `KEEP_ASSETS_DAYS` dias
(padrão 7; hard link), para a aba aberta numa versão antiga ainda achar as telas carregadas sob demanda;
importa `IMPORT_SETS` se pedido; o workflow então confere `https://<site>/api/health`. Secrets do environment `production`:
`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`. Variables: `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`.

### Produção (VPS Hostinger)

| Item | Valor |
|---|---|
| Plano | **KVM 1** (segundo o catálogo da Hostinger: 1 vCPU, 4 GB RAM, 50 GB NVMe, 4 TB de tráfego/mês — conferir no hPanel). O script de bootstrap assume 4 GB de RAM e cria 2 GB de swap (`vm.swappiness=10`) |
| SO | Ubuntu, `apt upgrade` no bootstrap |
| Domínios | `gumgumfight.app` (principal, HSTS obrigatório no TLD `.app`); `www`, `gumgumfight.cloud`, `www.gumgumfight.cloud` → 301 |
| Processo | pm2, app `gumgumfight`, usuário `gumgum` (sem sudo), `fork`, 1 instância, `autorestart`, **`max_memory_restart: 1500M`** (`PM2_MAX_MEMORY` em `deploy.env`), `--disable-warning=ExperimentalWarning`, `HOST=127.0.0.1`, `PORT=3310` |
| Nginx | `proxy_pass http://127.0.0.1:3310`, HTTP/1.1, `proxy_buffering off`, `proxy_read_timeout 90s`, `client_max_body_size 2m`, `gzip_types text/css application/javascript application/json image/svg+xml` (**SSE não é comprimido**), HTTP/2 quando disponível, ACME webroot. Em `location /api/`: `limit_req` 30 r/s por IP (rajada 100) e `limit_conn` 64 por IP (`/etc/nginx/conf.d/gumgumfight-limits.conf`). As origens de `/card-img/` ficam em variável com `resolver` do sistema: resolvidas em tempo de execução, a configuração carrega mesmo com o DNS fora |
| Nginx de volta sozinho | `nginx.service.d/gumgum-restart.conf`: `Restart=on-failure`, `RestartSec=10s`, `StartLimitIntervalSec=0`. `gumgum-watchdog.timer` (1 min): `curl` em `/api/health` pelo Nginx; 3 falhas seguidas com o app respondendo em `127.0.0.1:3310` → `nginx -t && systemctl restart nginx` (`journalctl -t gumgum-watchdog`) |
| TLS | Let's Encrypt via certbot (`certbot.timer` renova; hook recarrega o Nginx) |
| Firewall | ufw: 22, 80, 443. fail2ban no SSH. Opção `HARDEN_SSH=1` desliga senha do root |
| Banco | `~gumgum/apps/gumgumfight/shared/gumgum.db`; backup diário 04:15 (7 cópias) |
| Logs | `pm2 logs gumgumfight` (Fastify com logger JSON em produção) |

### Monitoramento (`monitor/`, `apps/web/src/monitor.ts`)

- **Erros do servidor**: hook `onError` do Fastify (exceção numa rota que vira 5xx; a resposta não muda) e
  `watchProcess` (exceções sem tratamento). **Do navegador**: `installMonitor()` no `main.tsx` escuta `error` e
  `unhandledrejection`, e o `ErrorBoundary` relata as telas que caíram; no máximo 10 relatos por página, o mesmo erro
  uma vez por minuto, sem o barulho de `ResizeObserver`, `Script error.` e extensões; `POST /api/monitor/errors` com
  `fetch(keepalive)`. A versão do navegador é o nome do arquivo do build (`import.meta.url`); a do servidor, `RELEASE`
  ou o `VERSION` do pacote (`currentRelease` procura a partir do próprio `server/index.mjs` e da pasta de trabalho:
  sob o pm2, `process.argv[1]` é o contêiner do pm2).
- **Agrupamento**: impressão digital = origem + tipo + mensagem e 3 primeiras linhas da pilha, sem números, ids,
  linha/coluna nem o hash do build. **Limpeza** (`scrub`): sem query string (o `?t=` dos canais leva o token do lugar),
  sem tokens `ggf_`, sequências longas de hex/base64url nem e-mails.
- **Canais SSE** (`SseMetrics`): `stream` (`online/routes.ts`) e o canal da mesa (`yonko/routes.ts`) chamam `track`
  ao abrir; `conn.end()` marca o encerramento como do servidor; o resto é "fechado pelo navegador", que **não é
  sinal de problema**: o servidor não distingue sair da mesa no fim da partida, fechar a aba e a rede cair, e toda
  partida normal termina assim. Quem separa a queda da saída é o canal seguinte (`isReconnect`): **reconexão** = o
  canal repõe um que caiu, porque o navegador reabriu sozinho (manda `Last-Event-ID`; todo canal começa com
  `SSE_HELLO`, um evento com `id`) ou porque o app reabriu depois de um erro ou de o canal ficar mudo (`?r=retry` /
  `?r=watchdog`, de `useOnlineGame`/`useYonkoOnline`); vale também depois de um reinício do servidor. **Volta** = a
  mesma chave (sala + token; espectador: sala + IP) abre um canal novo por conta própria em até 2 min (recarregou a
  página, saiu da mesa e voltou). Totais desde que o processo subiu em memória; por hora em `monitor_sse_hours`,
  somados a cada minuto e no `onClose`.
- **Painel**: Administração → Monitoramento (`components/Monitor.tsx`), atualiza a cada 15 s.
- **Site fora do ar**: o monitor "GumGum Fight (site)" no **UptimeRobot** (serviço externo, plano gratuito,
  configurado na conta do UptimeRobot, fora deste repositório) faz um GET em `https://gumgumfight.app/api/health` a
  cada 5 min, de fora da VPS (então pega também a VPS inteira fora), e avisa por e-mail ao dono da conta. Complementa
  o `gumgum-watchdog` da VPS (que reinicia o Nginx, mas não avisa ninguém). Não há workflow de monitoramento no
  GitHub Actions: o agendamento (`schedule`) de 5 min rodava só 2 ou 3 vezes por dia.

### Servidor que já roda outros apps (alternativa)

Não há ambiente de homologação: o workflow só publica a `main` na produção. O `deploy/setup-vm.sh` continua no
repositório para quem for instalar o app num servidor compartilhado: detecta Nginx no host ou Nginx Proxy Manager em
Docker, instala Node 22 via nvm sem trocar o padrão, cria site separado, `proxy_read_timeout 60s`. Mesmo layout de
pastas e `deploy.env`.

### Dependências externas em tempo de execução

| Serviço | Quando | Impacto se cair |
|---|---|---|
| `optcgapi.com` | imagens das cartas (navegador); importação e sync de spoilers (servidor, a cada 6 h) | cartas aparecem desenhadas em HTML (fallback automático); importação falha com log |
| `images.optcgleaks.com` / `optcgleaks.com` | imagens e feed dos spoilers | spoilers param de atualizar; nada é apagado |
| `accounts.google.com`, `www.googleapis.com` | botão de login e chaves públicas | login indisponível; quem já tem cookie continua logado (chaves ficam em cache até expirar) |
| `fonts.googleapis.com` | fontes da interface | fallback para fontes do sistema |
| `optcg-api.vercel.app` e `res.cloudinary.com` | meta global (servidor, a cada 6 h, só com `GLOBAL_STATS_API_KEY`): lista de filas, URL assinada e o JSON de cada fila do TCG Matchmaking | o escopo Global mostra o último instantâneo guardado (a data aparece no rodapé); nada mais depende disso |

---

## 14. Capacidade: memória, CPU e banda (medições)

### Como foi medido

Pacote de produção (`release/server/index.mjs`, `NODE_ENV=production`, banco novo com as 735 cartas provisórias e os
36 decks), rodando na mesma máquina de um cliente de carga em Node que: cria N salas de treino contra o bot do servidor
(`POST /api/online/bot`), joga o assento humano a partir da visão recebida pelo SSE (exatamente o que o navegador
faz: `chooseBotAction(view)` → `POST /action`), abre K espectadores por sala (`/watch`) e conta os bytes recebidos
em cada canal, os eventos, o RSS (`/proc/<pid>/status`) e o tempo de CPU do processo (`/proc/<pid>/stat`).
Os bots jogam em ~55 s o que duas pessoas jogam em 15–20 min; o custo por ação e por conexão é o mesmo, só a
distribuição no tempo muda. Decks ST01 x ST02 (os de teste); decks com mais efeitos geram mais eventos de decisão.

### Resultados

**Processo ocioso**

| Medida | Valor |
|---|---|
| RSS logo após subir (735 cartas, sem conexões) | **78 MB** |
| RSS após alguns minutos (cache de traduções, GC) | 82 MB |
| Heap do bundle + Fastify + motor | incluso acima; com a base completa (~3.000–4.000 cartas) espere +20–40 MB |

**Uma partida online (130 ações em média, ST01 x ST02)**

| Medida | Jogador | Espectador |
|---|---|---|
| Bytes recebidos pelo canal SSE na partida inteira (sem compressão: SSE não passa pelo gzip do Nginx) | **1,24 MB** | **1,23 MB** |
| Eventos `state` | 130 | 130 |
| Tamanho médio de um `state` | **9,5 KB** | 9,5 KB |
| Maior `state` observado | 21–24 KB | 23 KB |
| Primeiro snapshot (inclui `defs` das cartas visíveis) | 13,4 KB | 10,3 KB |
| `ping` | 21 B a cada 20 s | idem |
| Bytes enviados pelo jogador (`POST /action`, ~65 por partida, ~300 B cada com headers) | ~20 KB | 0 |
| Em uma partida de 20 min, média por conexão | **~1 KB/s (8 kbit/s)**, em rajadas de 10–24 KB por ação | idem |

**CPU do servidor por ação** (inclui `applyAction`, bot do servidor, `viewFor` + `JSON.stringify` por conexão,
regravação da sala em `live_matches`)

| Cenário | CPU por ação | Derivado |
|---|---|---|
| 50 salas, 1 conexão cada (6.400 ações) | **1,9 ms** | custo fixo ≈ 1,6 ms |
| 20 salas, 4 conexões cada (2.580 ações) | **3,0 ms** | ≈ **0,35 ms por conexão** servida |
| Só o motor (`POST /api/matches`, 162 ações, sem visões) | 0,34 ms/ação (55 ms por upload; 46 ms de resposta) | verificação de replay é barata |
| Por partida inteira (130 ações, 2 jogadores + S espectadores) | ≈ 0,3 s + 0,05 s × S | |

**Memória por sala**

| Cenário | RSS | Derivado |
|---|---|---|
| +20 salas ativas com 4 conexões cada | 82 → 143 MB | **≈ 3 MB por sala** (medida bruta, inclui heap ainda não coletado) |
| +50 salas com 1 conexão, logo depois (heap reaproveitado) | 143 → 152 MB | o custo "líquido" por sala é bem menor que 3 MB |
| Número de planejamento | — | **2 MB por sala ativa + 0,1 MB por conexão SSE** |

Salas terminadas ficam 15 min na memória (resultado/revanche); salas privadas à espera, 30 min. Presença do menu:
até 20.000 navegadores lembrados (~2 MB).

**Outras rotas (base pequena, 120 partidas — não representa uma base grande)**

| Rota | Tempo no servidor | Tamanho da resposta |
|---|---|---|
| `GET /api/cards` (735 cartas) | 10,7 ms | 481 KB bruto / **52 KB gzip**. Com a base completa: ~2,5 MB / ~280 KB gzip, **baixado a cada abertura do construtor** |
| `GET /api/stats?days=30` | 1,5 ms | 213 B |
| `GET /api/stats/cards?leader=…` | 2,4 ms | poucos KB |
| `GET /api/online/stats` | <1 ms | 182 B (+ ~450 B de headers por sentido) |
| `GET /api/decks` (36 decks) | ~2 ms | 22 KB bruto |
| Carga inicial da interface | — | 203 KB JS gzip + 26 KB CSS gzip + 64 KB de imagens locais + fontes do Google (cache de 1 ano em `/assets`) |
| Imagens das cartas | **0 (vêm da optcgapi/optcgleaks)** | ~50–100 KB cada, no navegador |

### Modelo de consumo por usuário

| Perfil de uso | Banda (ida + volta) | CPU |
|---|---|---|
| Navegador parado no menu (aba visível) | ~0,11 KB/s (`/api/online/stats` 10 s) + ~0,1 KB/s (`/live` 15 s, cresce ~1 KB por sala listada) | ~0,1 ms por requisição |
| Tela "Assistir partidas" aberta | (0,5 KB + 1 KB × salas listadas) / 5 s | idem |
| Jogador numa partida | ~1 KB/s médio | 1,6 ms + 0,35 ms × conexões, por ação |
| Espectador | ~1 KB/s médio | 0,35 ms por ação da partida |
| Página de torneio em andamento | ~0,1 KB/s (304 sem corpo); ~(0,3 KB × jogadores + 0,1 KB × partidas) gzip só quando algo muda | consulta servida do cache; o SQL roda uma vez por mudança |
| Partida contra o bot no navegador | 0 durante o jogo; ~9 KB no fim (`POST /api/matches`) | 55 ms no fim |

### Cenários de carga simultânea

Premissas: partida de 20 min com 130 ações; espectadores distribuídos; todos os navegadores do menu com a aba visível.

| Cenário | Partidas | Espectadores | Menu/lista | Torneio ativo | Banda total | Por hora | CPU (1 vCPU) | RSS estimado |
|---|---|---|---|---|---|---|---|---|
| **A — hoje/pequeno** | 10 | 20 | 50 | — | ~50 KB/s (0,4 Mbit/s) | 0,2 GB | < 1 % | ~110 MB |
| **B — médio** | 50 | 100 | 300 | 32 jogadores | ~290 KB/s (2,3 Mbit/s) | 1,0 GB | ~3 % | ~200 MB |
| **C — grande** | 200 | 500 | 1.000 | 128 jogadores | ~1,1 MB/s (9 Mbit/s) | 4 GB | ~10 % | **~570 MB** |
| **D — muito grande** | 500 | 1.500 | 3.000 | 256 jogadores | ~2,9 MB/s (23 Mbit/s) | 10 GB | ~25–30 % (partidas + GC; estimativa) | **~1,3 GB** |

Leitura: a **banda não é o gargalo** da VPS (link de centenas de Mbit/s; 4 TB/mês comportam o cenário C durante
8 h/dia o mês inteiro, ~1 TB). A **CPU** de um core só começa a pesar no cenário D, por causa das partidas e das
pausas de GC (o polling da página do torneio era o maior custo, e passou a ser servido do cache). O primeiro limite
real é a **memória do processo**: o pm2 reinicia o app ao passar de `max_memory_restart` (hoje **1500 MB**; era 400 MB),
o que derruba todos os canais SSE por alguns segundos (as salas voltam do banco e os navegadores reconectam, mas é
uma interrupção visível). Com o número de planejamento de 2 MB/sala, isso aconteceria perto de 600 partidas
simultâneas; antes disso o teto de **400 salas ativas** (`ONLINE_MAX_ROOMS`) responde 503 a salas novas, protegendo
as partidas em andamento.

**Treino contra o bot transmitido (teto de 100 salas, `ONLINE_MAX_BOT_ROOMS`).** Cada sala custa o mesmo que uma
partida online (o bot do servidor já entra no 1,9 ms por ação medido acima). Com as 100 salas cheias em ritmo de gente
(~20–30 ações/s no total) e alguns espectadores: ~200–250 MB a mais de RSS, ~5–10 % de 1 vCPU e ~0,3–0,5 MB/s. Essas
salas contam dentro das 400 do teto geral. As medições não foram feitas na KVM 1: depois de subir o teto, acompanhar
`playing.bot` em `/api/online/stats` com os sinais da seção 15.

---

## 15. Quando e como escalar a VPS

### Sinais para agir (monitorar com Administração → Monitoramento, `pm2 monit`, `pm2 logs`, `htop`, `GET /api/online/stats`)

| Sinal | Limiar sugerido | Ação |
|---|---|---|
| RSS do processo `gumgumfight` | > 300 MB sustentado, ou reinícios por memória no `pm2 logs` | passo 1 abaixo (imediato) |
| Partidas simultâneas (`playing` em `/api/online/stats`) | > 100 | passos 1 e 2 |
| CPU do processo Node | > 60 % sustentado em um core | passo 2 (fan-out, cache de stats) antes de hardware |
| Atraso do event loop (medir: `perf_hooks.monitorEventLoopDelay` ou latência de `/api/health` sob carga) | p99 > 100 ms | consultas SQL longas → passo 2 (cache/worker) |
| Tráfego mensal (hPanel) | > 3 TB | passo 2 (deltas no SSE) |
| `GET /api/cards` dominando o tráfego (muitos construtores abertos) | — | ETag/Cache-Control na rota |
| Tamanho de `match_seats` | > 1–2 milhões de linhas (≈ 500 mil–1 milhão de partidas) | cache das consultas de stats; avaliar Postgres |

### Passos, do mais barato ao mais caro

1. **Configuração, sem código (1 h).** Já feito: `max_memory_restart` em `1500M` (`PM2_MAX_MEMORY` em `deploy.env`)
   e teto de 400 salas (`ONLINE_MAX_ROOMS`). Para ir além, subir os dois juntos (2 MB por sala como regra) e, se preciso,
   `node_args: '--max-old-space-size=…'`. Manter a swap de 2 GB como rede de segurança.
2. **Otimizações no código (dias), na ordem de retorno:**
   - **Fan-out compartilhado no espectador** (feito, `Room.sendState`): `viewFor` e o JSON são calculados uma vez
     por visão por ação e o mesmo texto vai a todos os espectadores sem mãos. Corta o custo por espectador de
     ~0,35 ms para quase zero; 100 espectadores por sala custam o mesmo que 1.
   - **Deltas no `state`**: mandar só o que mudou (ou o estado comprimido) em vez de ~9,5 KB por ação. Reduz a banda
     do SSE em ~80 %. Alternativa mais simples: ligar compressão no canal (`Content-Encoding: gzip` com flush por
     evento no próprio Node, já que o Nginx não comprime `text/event-stream` com `proxy_buffering off`).
   - **Cache com ETag em `GET /api/online/live`** (feito): a lista "Assistir" (5 s) e o bloco "ao vivo" do menu
     (15 s) saem de um `ResponseCache` próprio, invalidado por `Lobby.version` (sala que entra, sai, começa,
     termina ou muda de espectadores) e por um TTL de 2 s para o que as jogadas mudam (vida, mão, turno); quem
     joga uma das partidas listadas (`mine`) tem a própria entrada. Estatísticas e torneio completo já ficavam
     em cache com ETag (`cache.ts`).
   - **`GET /api/cards` com `ETag`/`Last-Modified`** (máximo de `cards.updated_at`) e `Cache-Control`. Evita ~280 KB
     por abertura do construtor.
   - **Consultas pesadas de estatísticas num `worker_thread`** com a própria conexão `DatabaseSync` (SQLite em WAL
     permite leitores concorrentes). Tira o bloqueio do event loop das partidas.
3. **Escala vertical (horas).** Hostinger KVM 2 (2 vCPU, 8 GB) ou superior: resolve memória e deixa um core para
   Nginx, SO e backup. **Não dobra a capacidade de CPU do app**, que é um processo Node single-thread; só os passos 2
   ou 4 fazem isso.
4. **Escala horizontal (semanas, refatoração).** Hoje é impossível subir duas instâncias: salas, filas e presença
   vivem na memória de um processo, e o SQLite é um arquivo local com um escritor por vez. Dois caminhos:
   - **Particionar por sala**: N processos (pm2 `cluster` não serve, porque o estado não é compartilhado; seriam apps
     separados em portas diferentes), Nginx roteando `/api/online/rooms/:id/*` pelo hash do id para o processo dono
     da sala e as filas num único processo "lobby". O SQLite continua compartilhado (WAL, escritas curtas).
   - **Externalizar estado**: Redis (salas, filas, presença, pub/sub para o fan-out) + Postgres (toda a SQL está em 4
     arquivos: `db.ts`, `stats/store.ts`, `auth/store.ts`, `tournaments/store.ts`). É o caminho para múltiplas VPS
     e para um balanceador.

   Antes disso, uma única VPS bem configurada com os passos 1–3 cobre, pelas medições, algumas centenas de
   partidas simultâneas com milhares de espectadores.

---

## 16. Riscos e limites conhecidos

| Risco | Onde | Mitigação hoje | Sugestão |
|---|---|---|---|
| **Ponto único de falha**: um processo, uma máquina, um arquivo | tudo | pm2 `autorestart`, salas persistidas em `live_matches`, backup diário | monitoramento externo de `/api/health`; passo 4 da seção 15 a longo prazo |
| **SQLite síncrono bloqueia o event loop** | `node:sqlite` | consultas hoje levam ms; índices em `match_seats`/`match_cards` | cache de stats; worker thread |
| **Reinício por memória** (1500 MB) | `ecosystem.config.cjs` | salas voltam do banco; o teto de 400 salas segura antes | subir os dois juntos ao escalar (seção 15) |
| **SSE sem compressão e sem deltas** | `online/room.ts` `sendState` | fan-out compartilhado (CPU por visão, não por conexão) | deltas / gzip no Node |
| **Polling de 5 s na página do torneio** por jogador | `Tournaments.tsx` | cache no servidor + ETag/304 (`cache.ts`) | SSE do torneio, se o volume crescer |
| **Hotlink das imagens** em `optcgapi.com` / `optcgleaks.com` (podem bloquear, mudar URL ou sair do ar) | `imageUrl` | fallback para a carta desenhada; `CARD_IMAGES=off` | cache/proxy próprio de imagens (custaria ~50–100 KB × cartas de banda e disco) |
| **Abrir salas não exige login** (o código do navegador é gerado à vontade; o treino transmitido exige) | `online/routes.ts` | tetos de salas por servidor e por IP (`lobby.admit`), `limit_req`/`limit_conn` no Nginx | acompanhar os 429/503 nos logs e ajustar `DEFAULT_LIMITS` |
| **Token do assento no `live_matches`** em texto | `RoomData.seats[].token` | arquivo só legível pelo usuário `gumgum` | guardar hash |
| **Importador sem retry/backoff** | `card-import.ts` | roda poucas vezes | retry com espera |
| **Cartas ⚙ (efeito não automatizado)** | `parser.ts` coverage | `/api/coverage`, proibidas na ranqueada | continuar ampliando parser/scripts |
| Correções apontadas na revisão do código dos torneios | `tournaments/store.ts` | — | `reportFromGame` sobrescreve `match_id` mesmo com placar manual; `UPDATE` filtra só por `id`; `hadBye` conta byes da eliminatória no suíço; `PUT result` aceita torneio `finished` |

---

## 17. Apêndices

### A. Variáveis de ambiente

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` / `HOST` | `3001` / `0.0.0.0` (produção `3310` / `127.0.0.1`) | escuta HTTP |
| `DB_PATH` | `apps/server/var/gumgum.db` | arquivo SQLite |
| `WEB_DIST` / `DATA_DIR` | `apps/web/dist` / `data` | interface compilada / dados do pacote |
| `CARD_IMAGES` | `on` | `off` remove as URLs de imagem das respostas |
| `CARD_API_BASE` | `https://optcgapi.com/api` | importador e sync |
| `SPOILER_SYNC` | `6` (horas) | `off` desliga; nunca roda em testes |
| `CARD_RELEASE_SOURCE` | `bandai` | `off`: a coleção só vira oficial quando a optcgapi a publica |
| `GOOGLE_CLIENT_ID` | vazio (login desligado) | OAuth Web client |
| `ADMIN_EMAILS` | vazio | contas que viram Admin ao entrar |
| `META_PACK` | `on` | `off` desliga a agenda do pacote do meta; nunca roda em testes (a agenda é do `index.ts`) |
| `META_PACK_WEEKDAY` / `META_PACK_HOUR` / `META_PACK_TZ` | `1` / `1` / `America/Sao_Paulo` | dia da semana (0 = domingo), hora e fuso do pacote do meta; valor inválido volta ao padrão |
| `META_GUIDE_DRAFTS_DIR` | vazio (`data/decks/meta/drafts`) | outra pasta para os rascunhos de guia; os testes de ponta a ponta usam uma pasta própria (`e2e/serve.ts`) |
| `META_PACK_TOKEN` | vazio | senha do pacote (24 caracteres ou mais; menor é ignorada), lida no header `X-Meta-Pack-Token`; só em `shared/deploy.env` |
| `ONLINE_BOT_ROOMS` | `on` | transmitir o treino contra o bot (servidor joga pelo bot; exige login) |
| `ONLINE_MAX_ROOMS` / `ONLINE_MAX_BOT_ROOMS` | `400` / `100` | tetos de salas ativas (todas / treino contra o bot transmitido) |
| `PM2_MAX_MEMORY` | `1500M` | só em `shared/deploy.env` da VM: memória em que o pm2 reinicia o app |
| `PARTNER_IPS` | vazio | só em `shared/deploy.env` da VM: IPs dos servidores de apps parceiros, fora do limite por IP do Nginx |
| `NODE_ENV` | — | `production` desliga a leitura do `.env`; `test` desliga o sync |
| `RELEASE` | `VERSION` do pacote (12 primeiros caracteres do commit) ou `dev` | versão mostrada no monitoramento e gravada nos erros do servidor |

### B. Rotas da API

Quem chama, na coluna da direita:

- **Pública**: sem login nem token.
- **Navegador**: o header `x-deck-owner` (código do navegador) ou a sessão; sem ele, 400 `noOwner`.
- **Dono**: o deck ou perfil pertence a quem pede (navegador ou conta `user:<id>`).
- **Sessão**: login com Google (cookie `gg_session`); 401 sem ele.
- **Assento**: o token `t` do assento da sala (`{ roomId, token }` devolvido ao criar/entrar).
- **Jogou**: uma das contas da partida (replay de torneio só depois que ele termina).
- **Organizador**: organizador do torneio (perfil Organizador; torneios antigos da cota de apoiador seguem com quem os criou) ou Admin.
- **Judge**: Judge do torneio, o organizador ou Admin.
- **Streamer**: perfil Streamer, Organizador ou Admin (`seesHands`: o Organizador tem tudo o que o Streamer tem).
- **Admin**: perfis Admin e Dev.
- **Dev**: só o perfil Dev.
- **Senha do pacote**: o header `X-Meta-Pack-Token` com o valor de `META_PACK_TOKEN` (só leitura; 401 sem ele ou com outro valor).
- **Token (scope)**: também aceita um token de parceiro com o scope; as outras rotas respondem 403 `token_not_allowed` a tokens.
- **Cliente OAuth**: `client_id` + `client_secret` de um app cadastrado.
- **Link assinado**: o `t` gerado por `POST /api/matches/:id/replay-link` (1 h, só aquela partida).

| Método | Rota | Descrição | Quem chama |
|--------|------|-----------|------------|
| GET | `/api/health` | Verificação de saúde | Pública |
| GET | `/api/config` | Configurações públicas (imagens, Client ID do Google, chave das notificações, apoio) | Pública |
| GET | `/api/cards?set=` · `/api/cards/:id` | Cartas (por coleção) e uma carta | Pública |
| GET | `/api/spoilers/recent` | Spoilers novos: `{ days: 7, cards }`, as cartas ainda não lançadas que entraram no banco nos últimos 7 dias (até 40, da mais nova para a mais antiga), cada uma com `addedAt` (ISO, UTC) | Pública |
| GET | `/api/coverage` | Cobertura dos efeitos automatizados por coleção | Pública |
| GET | `/api/translations/pending` | Cartas com tradução automática parcial | Pública |
| GET | `/api/dev/card-gaps` | Lacunas do leitor: cartas ⚙ por coleção e por parte do leitor, ranking das frases que faltam (até 300) e o número de novas | Dev |
| GET | `/api/dev/card-gaps/cards?set=` · `?ids=a,b` · `?new=1` | Cartas ⚙ com o diagnóstico linha por linha (`LineDiagnosis`) | Dev |
| GET | `/api/dev/card-gaps/new-count` | Número de cartas novas com ⚙ (selo do menu) | Dev |
| POST | `/api/dev/card-gaps/reviewed` | Marca as novas como vistas (`{ ids? }`; sem `ids`, todas) | Dev |
| GET | `/api/dev/engine-texts` | Textos para o motor gravados (situação oficial → com o texto, `stale`, autor) | Dev |
| GET | `/api/dev/engine-texts/:id` | Uma carta: texto oficial, texto para o motor, leitura de cada um (linhas e tradução), `stale`, histórico | Dev |
| POST | `/api/dev/engine-texts/preview` | `{ cardId, text, trigger }`: o que o leitor faria, sem gravar | Dev |
| PUT · DELETE | `/api/dev/engine-texts/:id` | Grava (`{ text, trigger }`) / apaga o texto para o motor (recusa carta com script e texto igual ao oficial) | Dev |
| GET | `/card-img/:origin/*` | Imagens das cartas pelo mesmo domínio (em produção o Nginx atende antes) | Pública |
| PUT · DELETE | `/api/push/subscription` | Liga (`{ subscription, locale, matches, tournaments, friends, league, queue, tz }`) / desliga (`{ endpoint }`) as notificações do navegador | Navegador |
| GET | `/api/auth/me` | Usuário logado (`{ user }` com `role`; `null` sem sessão). Com token: só `{ id, role: 'player' }` e o perfil público | Pública; Token (`profile`) |
| POST | `/api/auth/google` | Login: `{ credential }` (ID token do Google); abre a sessão em cookie | Pública |
| POST | `/api/auth/logout` | Sai (apaga a sessão) | Sessão |
| PUT · DELETE | `/api/auth/me/picture` | Troca a foto da conta (`{ image }` data URL) / volta para a do Google | Sessão |
| GET | `/api/users/:id/picture` | Foto enviada por um usuário | Dono, amigo aceito ou Admin |
| PUT · DELETE | `/api/auth/me/playmat-logo` | Logo de quem transmite no playmat da mesa lateral (`{ image }` data URL) / volta para a padrão | Streamer |
| GET | `/api/users/:id/playmat-logo` | Logo do playmat enviada por um usuário | Dono (com o perfil que transmite) ou Admin |
| GET | `/api/admin/users?q=` | Contas e perfis | Admin |
| PUT | `/api/admin/users/:id/role` | Muda o perfil (`{ role }`; a si mesmo, só para `dev`) | Admin |
| PUT | `/api/admin/users/:id/supporter` | Plano de apoio dado à mão (`{ tier, until }`) | Admin |
| PUT | `/api/admin/users/:id/team` | Entra no (ou sai do) Time do bot (`{ team }`); 403 `devOnly` | Dev |
| GET | `/api/bot/profiles` · `/api/bot/profiles/:id` | Decks do meta (estado do guia e do perfil); um deck com o perfil, o guia e `leaders` (nome, cores e imagem dos Líderes dos confrontos do perfil, para o guia visual) (`?leader=`: num deck de jogador, o do deck do meta de mesmo Líder) | Time |
| PUT | `/api/bot/profiles/:id` | Salva o guia e/ou o perfil (conferido) no banco (`{ guide?, profile? }`; null volta ao arquivo) | Dev |
| GET | `/api/bot/agent` | O agente fora da partida está ligado | Time |
| GET | `/api/bot/hand-guess?leader=` | O deck provável do Líder (`{ guess: DeckGuess \| null }`: as cópias esperadas e o Counter, o Evento [Counter] e o [Rush] de cada carta), sem as partidas de quem pede; o bot do navegador deduz a mão do oponente por ele | Público |
| POST | `/api/bot/profiles/:id/generate` · `/api/bot/matches/:id/review` | Agente: guia → rascunho do perfil; partida do bot x guia → discrepâncias | Dev |
| POST | `/api/bot/feedback` | Marcações de jogadas (`marks[]`: posição, passo, esperado, comentário; a visão do bot é refeita do replay), a nota (1–5) e o relatório (`report`, markdown) de uma partida contra o bot; devolve `reportId` | Time |
| GET | `/api/bot/reports?used=0\|1` | Relatórios das partidas (o relatório tratado pela rotina do meta conta como usado, com o dia do PR) | Time |
| PUT | `/api/bot/reports/:id` | Marca como usado (`{ used }`) | Dev |
| GET | `/api/bot/reports/package?ids=` | Pacote para o Claude (`{ filename, content }`): os relatórios, o guia e o perfil de cada deck do bot e os replays (até 20) | Time |
| GET | `/api/meta-pack` | Pacotes do meta guardados (`packs[]`: id, data, origem, Líderes), `running` (há uma geração em andamento), `enabled` e `schedule` (a agenda) e `token` (há senha configurada) | Dev ou senha do pacote |
| GET | `/api/meta-pack/:id` | Um pacote inteiro (`MetaPack`); `latest` = o mais novo; 404 `packNotFound` | Dev ou senha do pacote |
| POST | `/api/meta-pack/run` | Gera agora o pacote do dia (no fuso da agenda), num processo à parte: 202 `{ id }`; 409 `packRunning` com outro em andamento | Dev |
| GET | `/api/meta-guides?status=draft\|reviewed` | Rascunhos de guia (`guides[]`: id, Líder, rodada, estado, os pontos a conferir, as respostas e observações do Dev, o texto do rascunho e `leaders`: o Líder do deck e os citados no texto, com nome, cores e imagem, para a revisão no guia visual) | Dev ou senha do pacote |
| PUT | `/api/meta-guides/:id` | Grava as respostas (`answers`: por id do ponto; vazia apaga), as observações (`notes`) e/ou a marca de revisado (`reviewed`); devolve o rascunho como o GET (com `leaders`); 404 `guideNotFound`, 400 `invalidReview` | Dev |
| GET | `/api/meta-reports` | Parte C da rotina: os relatórios do Bot do Time que a rotina não tratou (`data/rotina-do-meta/relatorios-tratados.json`) e o Dev não marcou como usados, até 10, do mais antigo (`reports[]`: id, partida, deck e Líder do bot, Líder do oponente, nota, marcações, o relatório sem o nome de quem jogou e o traço do lado do bot) | Dev ou senha do pacote |
| GET | `/api/bot/feedback?status=` · `/summary` · `/:id` | Caixa de correções; resumo por deck do bot; uma correção com a posição | Time |
| GET | `/api/bot/scoreboard?days=30` | Placar do Bot do Time contra o Time (D18): as partidas com `bot_level = 'team'` contra quem é do Time hoje (marca `team` ou o Dev), nos últimos `days` dias (1 a 365): `total`, `byDeck` (deck do bot) e `byLeader` (Líder de quem jogou), cada um com `games`, `botWins`, `botLosses`, `draws`, `winRate` e o intervalo de Wilson de 95% (`low`, `high`, sobre as partidas com vencedor), `rated` e `avgRating` (a média das notas de cada partida, 1 a 5); `players`, `since` e `leaders` (nome e cores) | Dev |
| PUT | `/api/bot/feedback/:id` | Estado e resposta (`{ status, note }`) | Dev |
| GET | `/api/admin/tutorial?days=` | Funil anônimo das lições do tutorial | Admin |
| POST | `/api/monitor/errors` | Relato de erro do navegador (`{kind: window\|promise\|render\|test, message, stack?, url?, release?}`, até 16 KB; 20 por IP a cada 10 min, 429 acima) → 204 | Pública |
| GET | `/api/admin/monitor?resolved=1` | Painel do monitoramento: versão, tempo no ar, memória, erros (abertos; com `resolved=1`, todos) e os canais SSE (abertos agora, desde que subiu e as últimas 48 h) | Admin |
| POST | `/api/admin/monitor/test-error` | Lança um erro (500) para conferir a captura | Admin |
| POST · DELETE | `/api/admin/monitor/errors/:id/resolve` · `/api/admin/monitor/errors?all=1` | Marca um erro como resolvido; apaga os resolvidos (ou todos) | Admin |
| GET · POST · PUT · DELETE | `/api/admin/sponsors`, `/api/admin/sponsors/:id`, `/api/admin/sponsors/:id/logo` | Lojas parceiras | Admin |
| GET | `/api/admin/support/payments` | Pagamentos recebidos (Apoia.se, Ko-fi) | Admin |
| GET | `/api/decks/:id/details` | Detalhamento do deck: partidas, taxa de vitória por carta (comprada, não comprada, jogada) e contra cada Líder (começando e em segundo) | Plano Capitão ou acima (com o apoio ligado) |
| GET | `/api/support/pot` | Pote do torneio mensal: regras, mês atual, plano de prêmios, prêmios pagos (nomes públicos) e últimos meses | Público |
| GET · PUT · POST · DELETE | `/api/admin/support/pot/:month` · `/tournament` · `/payouts` · `/payouts/:place` | Vê o mês; liga ou desliga o torneio; registra o prêmio pago de uma colocação (valor do plano do pote); desfaz | Admin |
| GET | `/api/decks?mine=1` | Lista decks com validação (os de quem pede trazem `cards`); `mine=1`: só os de quem pede | Pública; Token (`decks:read`) |
| GET | `/api/decks/:id` | Deck + definições das cartas usadas (com token: só os próprios e os prontos) | Pública; Token (`decks:read`) |
| POST | `/api/decks` | Cria um deck (`{ name, leader, cards, arts? }`) | Navegador; Token (`decks:write`) |
| GET | `/api/decks/:id/versions` | Versões do deck: o que entrou e saiu de cada lista e as partidas e a taxa de vitória de cada uma (com token: só os próprios e os prontos) | Pública; Token (`decks:read`) |
| PUT | `/api/decks/:id` | Atualiza um deck (`expectedUpdatedAt` ou `If-Unmodified-Since`: 409 `deck_conflict` se mudou depois) | Dono; Token (`decks:write`) |
| PUT | `/api/decks/:id/name` | Só o nome | Dono ou Admin |
| DELETE | `/api/decks/:id` | Apaga um deck | Dono; Token (`decks:write`) |
| GET · POST | `/api/tokens` | Apps conectados: lista; cria (`{ name, scopes }` → `{ id, token }`, uma vez só) | Sessão |
| DELETE | `/api/tokens/:id` | Revoga um token pessoal ou todos os tokens de um app | Sessão |
| GET | `/oauth/authorize?…` | Início do fluxo OAuth: confere o pedido e responde a tela de consentimento | Pública |
| GET · POST | `/api/oauth/consent` | O que a tela mostra / a decisão (`decision: allow \| deny` → `{ redirect }`) | Pública (GET); Sessão (POST) |
| POST | `/api/oauth/token` | Troca `authorization_code` (+ `code_verifier`) ou `refresh_token` por tokens (10/min por cliente) | Cliente OAuth |
| POST | `/api/oauth/revoke` | Revoga um token do app (`{ token }`); 200 sempre | Cliente OAuth |
| POST | `/api/matches` | Envia o replay de uma partida contra o bot (o servidor refaz a partida antes de gravar); `botLevel` fica em `matches.bot_level` (o `team` só de quem é do Time) | Navegador |
| GET | `/api/matches` | Últimas 20 partidas (resumo sem jogadores) | Pública |
| GET | `/api/matches/:id` | Resumo de uma partida com as cartas de cada lado (`seats`; o oponente vem `null` fora de torneio encerrado) | Jogou, Judge, Admin; Token (`matches:read`) |
| GET | `/api/matches/:id/replay` | Arquivo de replay para a mesa | Jogou, Judge, Admin; Token (`matches:read`) |
| POST | `/api/matches/:id/replay-link` | Link assinado do replay embutido (`{ lang?, layout?, embed? }` → `{ url, token, expiresAt }`) | Jogou, Judge, Admin; Token (`matches:read`) |
| GET | `/api/replay/:id?t=` | Replay embutido: arquivo, cartas usadas e origens dos parceiros | Link assinado |
| GET | `/replay/:id?t=` | Página do replay embutido (pode ir para um iframe nas origens de `REPLAY_EMBED_ORIGINS`) | Link assinado |
| POST | `/api/matches/:id/report` | Relata um problema (`{ text, card?, expected?, notify? }`) | Jogou |
| GET | `/api/reports?tournament=&status=` | Relatos abertos/resolvidos | Admin; Organizador (dos seus torneios) |
| PUT | `/api/reports/:id` | Resolve ou reabre (`{ resolved, note? }`) | Admin; Organizador |
| GET | `/api/players/me` | Perfil de jogador (nome, recompensa, tier, `apprentice`) | Navegador; Token (`profile`) |
| PUT | `/api/players/me` | Troca o nome público (`{ name }`) | Navegador |
| PUT | `/api/players/me/profile` | O que o perfil público mostra (`{ visible?, leaders?, matches?, replays?, decks? }`; `decks`: até 6 ids, só decks de quem pede) | Navegador |
| GET | `/api/profiles/:id` | Perfil público (cartaz, Líderes, partidas recentes, decks escolhidos; `settings` para o dono). Escondido ou inexistente: 404 | Pública |
| GET | `/api/profiles/:id/matches/:m/replay` | Replay de uma partida do perfil (dono e, contra pessoa, oponente com os replays liberados) | Pública |
| GET | `/api/players/me/matches?since=&limit=&cursor=` | Partidas do jogador, mais novas primeiro, paginadas | Sessão; Token (`matches:read`) |
| GET | `/api/sealed/sets` | Coleções disponíveis no Selado (cartas, Líderes, parte automatizada, vagas e chances do booster) | Pública |
| GET | `/api/sealed/pools` · POST | Decks selados de quem pede; `{ set }` abre 6 boosters | Navegador |
| GET | `/api/sealed/pools/:id` · DELETE | Os boosters e o deck de uma abertura | Dono |
| PUT | `/api/sealed/pools/:id/deck` | Salva o deck (`{ leader, cards }`), conferido contra as cartas abertas | Dono |
| POST | `/api/sealed/pools/:id/bot` | Deck do bot para o treino no navegador (boosters próprios da mesma coleção; num deck de Draft, o de um bot do pod) | Dono |
| GET | `/api/draft/active` | O pod de Draft em que quem pede está (esperando ou draftando), ou `null` | Navegador |
| GET | `/api/draft/cube` | O Cubo em uso: nome, fonte e a lista com o uso de cada carta (ou `null`) | Pública |
| POST | `/api/draft/pods` | Abre um pod (`{ sets }`: uma coleção, ou várias no Pack Rush draft; `{ cube: true }`: Draft Cubo) | Navegador |
| POST | `/api/draft/pods/join` | Entra num pod à espera pelo código (`{ code }`) | Navegador |
| GET | `/api/draft/pods/:id` | O pod como quem pede o vê: lugares, o booster na mão, prazo e escolhas | Quem está no pod |
| POST | `/api/draft/pods/:id/start` | Começa o draft; os lugares vazios viram bots | Quem criou |
| POST | `/api/draft/pods/:id/pick` | Fica com uma carta do booster na mão (`{ card }`) | Quem está no pod |
| POST | `/api/draft/pods/:id/leave` | Sai do pod (no meio do draft, o lugar passa a escolher sozinho) | Quem está no pod |
| GET | `/api/tutorial/progress` · PUT | Progresso do tutorial (`{ done, dismissed, completed, reset? }`) | Navegador |
| POST | `/api/tutorial/events` | Evento anônimo de lição (`{ lesson, step?, event }`) | Pública |
| GET | `/api/daily[?brief=1]` | Desafio do dia: número, enunciado (objetivo, nível, roteiro de ataques, mão e Vida reveladas, defesa do oponente, texto livre por idioma e se há dica), a mesa como o jogador a vê (sem `brief`), quantos resolveram, e o resultado (com `hinted`), a sequência e os últimos 7 dias de quem pede; sem `brief`, também a dica (para quem já a pediu ou resolveu) e a explicação (para quem resolveu). Publica o dia na primeira consulta, no nível do dia da semana | Pública (com o código do navegador, o resultado de quem pede) |
| POST | `/api/daily/play` | Tentativa (`{ day, actions }`, as jogadas sobre a visão): o servidor refaz o desafio, joga pelo oponente e devolve `status` (`playing/solved/failed`), a nova visão, o resultado e a sequência. Vale hoje e ontem; grava a tentativa quando ela termina. Ao resolver, a resposta leva a explicação | Navegador |
| POST | `/api/daily/hint` | A dica do desafio (`{ day }`), por idioma: só depois de uma tentativa terminada sem resolver (409 `hintTooEarly`; 404 `noHint` se o desafio não tem). Marca `hinted` no resultado de quem ainda não resolveu | Navegador |
| GET | `/api/admin/daily` | A fila: dias publicados (com quantos jogaram e resolveram) e os próximos do catálogo | Admin |
| GET | `/api/admin/daily/challenges` | Todos os desafios (catálogo e Administração, sem as soluções), com a posição na fila, a data fixa, os Líderes e os dias em que saíram; a fila automática, as datas fixas por vir e os últimos 30 dias publicados com os números (abriram, tentaram, resolveram, média de tentativas). De cada desafio, também o nível (`level`) e o nível com que foi escrito (`baseLevel`), se está fora da fila (`retired`) e os números somados (`stats`: jogaram, resolveram, de primeira, dica, média, o nível que os números indicam e `tooEasy`/`tooHard`); mais `upcoming` (o desafio previsto para cada um dos próximos 60 dias) e `weekLevels` | Admin |
| POST | `/api/admin/daily/challenges` | Salva um desafio do editor (`{ spec, solution, wrong?, note?, allowManual? }`) depois de conferir (`challengeInvalid`, `challengeDeck`, `challengeBoard`, `challengeManualCards`, `challengeNotSolved`, `challengeWrongSolves`) | Admin |
| GET | `/api/admin/daily/challenges/:id` | Um desafio inteiro, para editar ou duplicar: o `spec` (sem as listas congeladas) e, nos da Administração, a solução e a linha errada gravadas | Admin |
| PUT | `/api/admin/daily/challenges/:id` | Troca um desafio da Administração que ainda não saiu (mesmo corpo e mesma conferência do POST; 409 `challengePublished`) | Admin |
| PUT | `/api/admin/daily/challenges/:id/pin` | Fixa (`{ day }`) ou solta (`{ day: null }`) o dia em que o desafio sai; recusa dia passado (`pinPast`), já publicado (`pinPublished`) ou com outro desafio (`pinTaken`) | Admin |
| PUT | `/api/admin/daily/challenges/:id/meta` | Recalibra sem mexer na mesa (`{ level?: 1\|2\|3\|null, retired?: boolean\|null }`): corrige o nível e tira ou devolve da fila automática; `null` volta ao padrão do desafio. Vale para o catálogo e para o que já saiu | Admin |
| POST | `/api/admin/daily/measure` | Mede a mesa do editor (`{ spec }`) com o analisador do motor, em fatias (até 60 000 mesas ou 20 s; uma medida por vez, 429 `measureBusy`): decisões, armadilhas, acaso, soluções diferentes e o nível medido, sem a linha que resolve | Admin |
| PUT | `/api/admin/daily/queue` | Ordem manual dos que ainda não saíram (`{ order: ids }`); devolve a fila | Admin |
| DELETE | `/api/admin/daily/challenges/:id` | Apaga um desafio da Administração que ainda não saiu (409 `challengePublished`) | Admin |
| GET | `/api/stats/meta` | Opções dos filtros: formatos, filas, tiers, Líderes e o perfil de quem pede | Pública; Token (`stats:read`) |
| GET | `/api/stats` · `/api/stats/trend?weeks=` · `/api/stats/cards?leader=\|deck=` | Totais, Líderes e matchups; tendência semanal; cartas de um Líder. Ranqueada e torneios só com o plano (salvo `mine=1`) | Pública; Token (`stats:read`) |
| GET | `/api/stats/teaser?format=` | Amostra das Estatísticas Pro para quem não tem o plano | Pública |
| GET | `/api/stats/decks?leader=` | Decks de um Líder com os filtros de `/api/stats` (`stats/decks.ts`): cartas no deck (partidas com a carta e com 1..4 cópias), deck médio (até 50 cartas) e os 5 decks populares; cada lista pesa pelas partidas | Pública; Token (`stats:read`) |
| GET | `/api/stats/suggestions?leader=` | Números de um Líder para as sugestões do construtor (roadmap C3), com os filtros de `/api/stats`: partidas e vitórias do Líder; de cada carta, partidas e vitórias com ela no deck e as cópias mais comuns; o Deck médio; `scope` (`casual` ou `all`) e `minGames`. O deck do construtor não é enviado: a comparação roda no navegador (`deckSuggestions` do motor) | Pública; Token (`stats:read`) |
| GET | `/api/stats/global?queue=` · `/api/stats/global/trend?queue=&weeks=` · `/api/stats/global/compare?queue=&format=` | Meta global (TCG Matchmaking): Líderes e matchups da fila (no formato de `/api/stats`, com `secondGames`/`secondWins`), tendência semanal dos resumos diários e a comparação com as partidas daqui (o que quem pede vê). 404 `globalOff` sem a chave | Pública; Token (`stats:read`) |
| POST | `/api/admin/stats/global/sync` | Força uma rodada do sync do meta global | Admin |
| GET | `/api/online/config` · `/api/online/stats` · `/api/online/leaders?format=` | Configuração do online, contadores do menu e Líderes na fila casual | Pública |
| GET | `/api/online/active` | Partidas em andamento de quem pede (com o token do assento; nas mesas de torneio, `tournamentId`) | Navegador |
| GET | `/api/friends` | Meu código de amigo, amigos (nome público, recompensa e status `playing`/`online`/`offline`), pedidos recebidos e enviados e convites ainda válidos (`kind`: `room`, sala privada, ou `yonko`, mesa do Yonko). Também me conta como online | Sessão |
| POST | `/api/friends/requests` | Pede amizade pelo código (`{ code }`); se a outra conta já tinha pedido, vira amizade. 30 pedidos por hora por conta, até 200 amigos | Sessão |
| POST · DELETE | `/api/friends/:id/accept` · `/api/friends/:id` | Aceita o pedido recebido / recusa, cancela ou desfaz a amizade | Sessão |
| POST | `/api/friends/:id/invite` | Convida o amigo para a sala privada que acabei de criar (`{ roomId, token }`: lugar de quem criou, sala à espera; push com `/?convite=CÓDIGO`) ou para a mesa do Yonko em que tenho lugar (`{ tableId, token }`: mesa à espera com lugar vago; push com `/?yonko=CÓDIGO&convite=1`). Um convite a cada 15 s por amigo | Sessão + Assento |
| DELETE | `/api/friends/invites/:code` | Recusa o convite (some da tela inicial; a sala de quem convidou continua) | Sessão |
| GET | `/api/crews?q=` | Bandos ativos (dos maiores para os menores, com busca pelo nome), o id do meu bando e as listas de símbolos, cores e limites | Pública |
| POST | `/api/crews` | Cria um bando (`{ name, description, emblem, color, open }`); quem cria é o capitão. 3 por conta a cada 24 h | Sessão |
| GET | `/api/crews/:id` · `/api/crews/code/:code` | A página do bando (membros pelo nome público; `mine`, `canManage`, `canJoin`; o `code` só para membros) pelo id ou pelo convite | Pública |
| PUT · DELETE | `/api/crews/:id` | Edita (o que falta no corpo fica como está) / desfaz o bando | Capitão ou Admin |
| PUT · DELETE | `/api/crews/:id/logo` | Envia a logo (`{ image }` data URL PNG, JPEG ou WebP, até 128 KB) / volta para o emblema | Capitão ou Admin |
| GET | `/api/crews/:id/logo` | A logo do bando (`immutable`, com `?v=`) | Pública |
| POST | `/api/crews/:id/join` · `/api/crews/:id/leave` | Entra (`{ code }` só é exigido no bando fechado) / sai (o posto passa ou o bando é desfeito) | Sessão |
| DELETE · PUT · POST | `/api/crews/:id/members/:userId` · `/api/crews/:id/captain` · `/api/crews/:id/code` | Remove um membro / passa o posto (`{ userId }`) / troca o código de convite | Capitão ou Admin |
| GET | `/api/leagues` · `/api/leagues/:id` | Ligas publicadas (admins veem os rascunhos) e uma liga: regras, torneios, classificações de jogadores e de bandos; com login, `me` (posição, bando e extrato) | Pública |
| POST · PUT · DELETE | `/api/admin/leagues` · `/api/admin/leagues/:id` | Cria / edita / apaga a liga (`{ name, description, startsOn, endsOn, tournamentsPlanned, rules, published }`) | Admin |
| GET · POST · DELETE | `/api/admin/leagues/:id/tournaments[/:tid]` | Torneios que podem entrar / marca (`{ tournamentId }`) / tira um torneio da liga | Admin (o Organizador da liga: só os torneios dele) |
| POST · DELETE | `/api/admin/leagues/:id/adjustments[/:adjId]` | Ajuste de pontos (`{ userId \| playerId \| crewId, points, reason }`) / desfaz | Admin |
| GET | `/api/crews/:id/league` | O bando nas ligas em andamento: posição, pontos, ajuste e quem pontuou por ele (`member` falso = saiu) | Pública |
| POST | `/api/crews/:id/invite` | Chama um amigo para o bando (`{ userId }`; push com o link do convite; 20 por hora, o mesmo amigo a cada 6 h) | Sessão (membro) |
| PUT | `/api/crews/:id/verified` | Selo de bando verificado de loja ou clube (`{ verified, storeId? }`) | Admin |
| PUT · DELETE | `/api/leagues/:id/weekly` | O modelo do torneio da semana (`{ enabled, weekday, time, name, tournament }`; devolve `nextAt`) / apaga o modelo | Admin ou o Organizador da liga |
| PUT | `/api/admin/leagues/:id/shop` | Liga de loja: a conta Organizador responsável e a loja parceira (`{ organizerId, sponsorId }`, null = nenhuma) | Admin |
| POST | `/api/online/rooms` · `/api/online/rooms/join` · `/api/online/queue` | Cria uma sala privada; entra numa; entra na fila (`{ deckId, format, queue }`; ranqueada exige login) | Navegador |
| GET · DELETE | `/api/online/queue/:ticket` | Consulta a fila / sai dela | Quem tem o ticket |
| POST | `/api/online/bot` | Treino contra o bot transmitido (`{ deckId, botDeckId \| random, format, first?, level?, personality? }`) | Sessão |
| GET | `/api/online/rooms/:id/events?t=` | Canal SSE do jogador | Assento |
| POST | `/api/online/rooms/:id/{action,dice,emote,chat,focus,rematch,leave}` | Ação, dado, emote, chat (censurado), presença, revanche, sair | Assento |
| POST | `/api/online/rooms/:id/spectator-chat` | Mensagem no chat de quem assiste (`{ text }`, censurado; os jogadores da sala não escrevem nem leem) | Sessão |
| GET | `/api/online/rooms/:id/replay` | Replay completo da sala (depois do fim; nunca de torneio) | Pública |
| GET | `/api/online/live` · `/api/online/watch/:code` · `/api/online/rooms/:id` | Partidas para assistir; sala privada pelo código; resumo de uma sala | Pública |
| GET | `/api/online/rooms/:id/watch?hands=1` · `?judge=1` | Canal SSE do espectador (`hands`: mesa atrasada com as mãos; `judge`: o Judge vê as mãos ao vivo) | Pública; `hands`: Streamer; `judge`: Judge |
| GET | `/api/online/rooms/:id/decks` | Decks dos jogadores de uma sala (painel de quem transmite) | Streamer |
| GET · PUT | `/api/online/hands-delay` | Atraso com que a conta assiste vendo as mãos (`{ delayS }`, 0–600 s) | Streamer |
| GET | `/api/tournaments` · `/api/tournaments/:id` · `/api/tournaments/:id/lobby` | Torneios, detalhe e lobby (o que quem pede pode fazer vem na resposta) | Pública |
| GET | `/api/tournaments/me` | Torneios em que a conta está em jogo agora | Sessão |
| GET · POST · DELETE | `/api/tournaments/:id/chat` · `/chat/:messageId` | Chat do lobby: lê (qualquer pessoa; no torneio com ingresso, quem abre o lobby); escreve `{ text }` (inscrito, Judge ou organizador); apaga (o autor, um Judge ou o organizador) | Pública · Sessão |
| GET · POST · PUT · DELETE | `/api/ticket-stores` · `/api/ticket-stores/:id` | Lojas de ingressos de quem organiza (`{ name, domain, secret }`; o segredo nunca volta) | Organizador ou Admin |
| POST | `/api/tickets/shopify/:storeId` | Aviso da loja (webhook do Shopify): pedido pago, cancelado ou reembolsado | Assinatura HMAC da loja |
| GET | `/api/tournaments/:id/ticket` | O ingresso do torneio e o de quem pede (`{ ticket, myTicket }`) | Pública |
| POST | `/api/tournaments/:id/ticket/redeem` | Resgata um ingresso por código (`{ code }`) | Sessão |
| GET | `/api/tournaments/:id/tickets` | Ingressos vendidos e lista de convidados | Organizador |
| PUT · DELETE | `/api/tournaments/:id/guests` | Inclui (`{ emails }`) ou tira (`?email=`) convidados | Organizador |
| GET · POST | `/api/tournaments/express` | Torneio expresso: o campo de agora (decks do meta e a fração de cada um), os limites de rodadas e os torneios da conta; cria e começa um (`{ deckId, rounds, name? }`) | Time |
| POST | `/api/tournaments` | Cria (`{ name, format, structure, rounds, swissBestOf, topCut, bo3From, bo5From, maxPlayers, startsAt, checkIn, private, … }`; `prize` e `sponsorId` só valem vindos do admin) | Organizador ou Admin |
| POST | `/api/tournaments/:id/invite/accept` | Torneio privado: aceita o convite (`{ code }`, o do link); devolve o torneio | Sessão |
| POST · DELETE | `/api/tournaments/:id/invite/regenerate` · `/invites/:userId` | Torneio privado: gera um link de convite novo; tira uma pessoa (o acesso e, antes do início, a inscrição) | Organizador |
| PUT · DELETE | `/api/tournaments/:id/bracket` | Torneio privado em eliminação simples, antes do início: grava a chave da primeira rodada montada pelo organizador (`{ slots }`: as vagas em ordem, duas por mesa; null = bye) / volta ao sorteio | Organizador |
| PUT · DELETE | `/api/tournaments/:id` | Edita (só com inscrições abertas) / apaga | Organizador |
| POST · DELETE | `/api/tournaments/:id/register` · POST `/checkin` | Inscreve ou troca o deck (`{ deckId }`); cancela ou desiste; check-in | Sessão |
| PUT | `/api/tournaments/:id/matches/:m/ready` · POST `/play` | "Estou pronto"; abre ou entra na sala do jogo atual | Sessão (jogador da mesa) |
| POST | `/api/tournaments/:id/matches/:m/call` | Chama o Judge (pausa a sala), com o motivo, o texto e a linha do histórico da jogada (`{ reason?, details?, logIndex? }`) | Sessão (jogador da mesa) ou Judge |
| POST | `/api/tournaments/:id/{start,next,finish}` · `/rounds/begin` | Começa, avança, encerra; inicia a rodada atual | Organizador |
| PUT | `/api/tournaments/:id/auto` | Liga ou desliga o início automático (também em andamento) | Organizador |
| PUT · DELETE | `/api/tournaments/:id/judges` · `/judges/:userId` | Escolhe / remove Judges | Organizador |
| POST | `/api/tournaments/:id/matches/:m/resume` · `/players/:userId/warnings` | Retoma a partida pausada com o desfecho (`{ outcome?, note? }`; erro do app abre o chamado de ajuste); dá um warning | Judge |
| GET | `/api/tournaments/:id/incidents` | Chamados, warnings e intervenções do modo manual | Judge |
| GET | `/api/tournaments/:id/matches/:m/call` | O chamado aberto (motivo, texto, jogada apontada, o que o Judge já fez) | Judge |
| POST | `/api/tournaments/:id/matches/:m/manual` | Entra/sai do modo manual (`{ on, note? }`) | Judge (torneio em andamento) |
| GET | `/api/tournaments/:id/matches/:m/plays` | Todas as jogadas da partida em andamento, com a pergunta aberta e o que foi escolhido (sem a seed) | Judge (torneio em andamento) |
| POST | `/api/tournaments/:id/matches/:m/judge-action` | Corrige a mesa ou responde no lugar do jogador (`{ seq, player, op \| action, note }`) | Judge (torneio em andamento) |
| POST | `/api/tournaments/:id/matches/:m/loss` | Aplica a derrota no jogo ao jogador desconectado (`{ userId, note? }`) | Judge (torneio em andamento) |
| DELETE | `/api/tournaments/:id/warnings/:w` · POST `/players/:userId/warnings/keep` | Anula um warning; mantém o jogador no limite | Organizador |
| PUT | `/api/tournaments/:id/matches/:m/result` | Placar da série (`{ wins }` ou `{ result }`) | Organizador |
| POST | `/api/tournaments/:id/players/:userId/{drop,reinstate}` · PUT `/late` | Tira / devolve um jogador; libera a inscrição atrasada | Organizador |
| GET | `/api/tournaments/:id/recap` | Kit de divulgação (torneio encerrado) | Organizador |
| GET | `/api/sponsors?placement=` · `/api/sponsors/:id/logo` | Lojas parceiras e o logo | Pública |
| GET | `/api/support` · `/api/support/supporters` | Apoio ao projeto e lista pública de apoiadores | Pública |
| PUT | `/api/support/me` | Aparecer na lista de apoiadores (`{ public }`) | Sessão |
| POST | `/api/support/apoiase/sync` | Consulta agora o apoio na Apoia.se | Sessão |
| POST | `/api/support/kofi` | Webhook do Ko-fi (token de verificação no corpo) | Ko-fi (`KOFI_WEBHOOK_TOKEN`) |

Corpos, filtros, erros e o fluxo OAuth dos parceiros estão descritos no `README.md` (seções "API" e "API para parceiros").

### C. Comandos

```bash
npm install && npm run dev                 # API em :3001 e Vite em :5173
npm run typecheck && npm test              # tipos; testes do motor (com 200 partidas bot x bot) e do servidor
npm run cards:import -- ST-01 OP-01        # importar coleções da optcgapi
npm run cards:import -- --all              # tudo
npm run cards:import -- --spoilers         # buscar spoilers e trocar por oficiais
npm run cards:import -- --images           # copiar para a CDN própria as imagens que ainda estão fora
npm run cards:import -- --images-from ./promos-cn --images-lang cn   # subir imagens de uma pasta para a CDN própria
npm run db:seed                            # reaplicar decks prontos / cartas provisórias / traduções
npm run oauth:client -- add sweetapp "sweetapp" --redirect https://… [--scopes "…"] [--webhook https://…]  # cliente OAuth (parceiros)
npm run meta:pack -w @gumgum/server -- --dry --out pacote.json   # pacote do meta (rotina semanal) sem gravar no banco
npm run meta:bench -w @gumgum/server -- --deck op14-law --vs op17-xebec --games 80   # um deck do meta no auto-jogo (com --profile none: sem o perfil)
npm run bot:regua -w @gumgum/server -- --a minha-versao.json --b team --cards cartas.json   # duas versões do bot frente a frente, com intervalo de 95%
npm run translations:check -w @gumgum/server
npm run cards:check-official -w @gumgum/server
npm run simulate -w @gumgum/engine -- 500  # N partidas bot x bot (bot heurístico)
npm run compare-bots -w @gumgum/engine -- 100 hard easy  # dois níveis do bot frente a frente: vitórias e tempo por decisão
npm run build:release                      # pacote em release/
DB_PATH=/caminho/gumgum.db WEB_DIST=$PWD/release/web DATA_DIR=$PWD/release/data PORT=3310 node release/server/index.mjs
# na VPS
pm2 logs gumgumfight; pm2 restart gumgumfight; pm2 monit
sqlite3 ~/apps/gumgumfight/shared/gumgum.db "select count(*) from matches"
```

### D. Reproduzindo as medições

1. `npm ci && npm run build:release`.
2. Subir o pacote: `DB_PATH=/tmp/bench.db WEB_DIST=$PWD/release/web DATA_DIR=$PWD/release/data PORT=3998 HOST=127.0.0.1 NODE_ENV=production SPOILER_SYNC=off node release/server/index.mjs`.
3. Um cliente Node que cria N salas com `POST /api/online/bot` (`{deckId:'st01-luffy', botDeckId:'st02-kid', format:'egb'}`,
   header `x-deck-owner` único por sala e um cookie `gg_session` de uma conta, já que a rota exige login), lê o SSE `/rooms/:id/events?t=<token>` com `fetch`, joga o assento humano
   com `chooseBotAction` do `@gumgum/engine` sobre a visão recebida (`POST /action {t, seq: view.actionCount, action}`)
   e abre K leitores de `/rooms/:id/watch` por sala; soma `byteLength` dos chunks e lê `VmRSS` de `/proc/<pid>/status`
   e `utime+stime` de `/proc/<pid>/stat` antes e depois.
4. Para o custo do upload de replay, gerar uma partida bot x bot local com `createGame`/`applyAction` e enviar em
   `POST /api/matches`.
