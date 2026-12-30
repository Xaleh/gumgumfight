# GumGum Fight

Simulador de **One Piece Card Game** no navegador, inspirado no [Duels.ink](https://duels.ink/) (Lorcana).

> **Status:** partidas contra um bot, replays com **análise da partida**, **multiplayer online** (salas privadas, fila casual e
> ranqueada) e **torneios** (suíço com top cut e eliminação simples, com melhor de 3 e de 5). Cartas importadas da [optcgapi.com](https://optcgapi.com/documentation),
> com textos em português (tradução automática) ou inglês e imagens opcionais. Interface em **seis idiomas**
> (🇧🇷 português do Brasil, 🇬🇧 inglês, 🇪🇸 espanhol, 🇯🇵 japonês, 🇫🇷 francês e 🇩🇪 alemão), escolhidos pela bandeira.

## Requisitos

- Node.js 22.13 ou mais recente (recomendado: a LTS atual)
- Nenhum serviço externo nem módulo nativo: o banco é um arquivo SQLite local, usando o SQLite embutido no Node (`node:sqlite`)

## Rodando em desenvolvimento

```bash
npm install
npm run dev
```

- Interface: http://localhost:5173 (Vite, com recarga automática)
- API: http://localhost:3001 (Fastify + SQLite)

Na primeira execução o servidor cria o banco `apps/server/var/gumgum.db` e carrega as cartas e os decks de `data/`.
O Vite só sobe depois que a API responde em `/api/health`.

### Problemas comuns

- **`http proxy error ... ECONNREFUSED`**: a API (porta 3001) não está no ar. Procure no terminal as linhas `[server]`,
  que mostram o motivo real.
- **`No such built-in module: node:sqlite`**: o Node é antigo demais. Atualize para 22.13+.
- **`ExperimentalWarning: SQLite is an experimental feature`**: aviso do Node 22, pode ser ignorado.
- **`A porta 3001 já está em uso`**: outro processo está usando a porta (por exemplo, um `npm run dev` antigo).

## Rodando no seu servidor (produção)

O comando `npm run build:release` gera `release/`, um pacote autocontido (servidor empacotado com esbuild, interface
e dados). O pacote não tem módulos nativos, então funciona em x64 e ARM, e só precisa de **Node ≥ 22.13** (sem `npm install`):

```bash
npm ci && npm run build:release
DB_PATH=/caminho/gumgum.db WEB_DIST=$PWD/release/web DATA_DIR=$PWD/release/data PORT=3310 node release/server/index.mjs
```

| Variável        | Padrão                        | Descrição                                   |
|-----------------|-------------------------------|---------------------------------------------|
| `PORT`          | `3001`                        | Porta HTTP                                  |
| `HOST`          | `0.0.0.0`                     | Interface de rede (`127.0.0.1` atrás do Nginx) |
| `DB_PATH`       | `apps/server/var/gumgum.db`   | Arquivo SQLite                              |
| `WEB_DIST`      | `apps/web/dist`               | Interface compilada                         |
| `DATA_DIR`      | `data`                        | Decks prontos, cartas provisórias e traduções |
| `CARD_IMAGES`   | `on`                          | `off` desliga as imagens oficiais das cartas |
| `CARD_API_BASE` | `https://optcgapi.com/api`    | API usada pelo importador                   |
| `CARD_SOURCES`  | `optcgapi`                    | Fontes das cartas lançadas, em ordem de prioridade (ex.: `punkrecords,optcgapi`; veja [Cadeia de fontes](#cadeia-de-fontes)) |
| `PUNK_RECORDS_BASE`, `PUNK_RECORDS_LANG` | repositório no GitHub, `english` | Espelho e idioma do Punk Records (`english-asia`, `japanese`, `chinese-taiwan`…; veja [Cadeia de fontes](#cadeia-de-fontes)) |
| `SPOILER_SOURCES` | `optcgleaks`                | Fontes dos spoilers, em ordem de prioridade (ex.: `cardkaizoku,optcgleaks`; com `optcggg` no fim, as imagens que faltarem vêm do optcg.gg) |
| `CARD_CDN_URL`  | (vazio)                       | Endereço público da CDN própria das imagens (ex.: `https://cards.gumgumfight.cloud`); vazio = imagens direto das fontes (veja [CDN própria](#cdn-própria-das-imagens-cloudflare-r2)) |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | (vazio) | Conta (o Account ID ou o endpoint S3 inteiro), bucket e token do Cloudflare R2 da CDN (segredos: só no `deploy.env`) |
| `R2_ENDPOINT`   | (vazio)                       | Só para bucket com jurisdição (ex.: `https://<id>.eu.r2.cloudflarestorage.com`) |
| `CARD_IMAGE_SOURCES` | `bandai-en,bandai-asia,bandai-jp` | Listas oficiais da Bandai onde procurar a imagem das cartas sem imagem, em ordem (com a CDN ligada); `off` desliga |
| `CARD_RELEASE_SOURCE` | `bandai`                | No dia do lançamento, a coleção que a optcgapi ainda não publicou vira oficial pela lista oficial da Bandai (veja [Spoilers](#spoilers-coleções-ainda-não-lançadas)); `off` desliga |
| `SPOILER_SYNC`  | `6`                           | Horas entre as buscas dos spoilers na API oficial; `off` desliga |
| `GLOBAL_STATS_API_KEY` | (vazio) | Chave da OPTCG Logpose API (meta global do TCG Matchmaking; veja [Meta global](#meta-global-tcg-matchmaking)); vazio = escopo Global desligado (segredo: só no `deploy.env`) |
| `GLOBAL_STATS_CLIENT` | `gumgum` | O `x-client-name` cadastrado junto com a chave |
| `GLOBAL_STATS_API_URL` | `https://optcg-api.vercel.app` | Endereço da API |
| `GLOBAL_STATS_SYNC` | `6` | Horas entre as buscas das filas do TCG Matchmaking; `off` desliga |
| `BOT_AGENT_API_KEY` | (vazio) | Chave da API da Anthropic do agente do Bot do Time (guia → perfil, revisão de partidas; veja [Bot do Time](#bot-do-time)); vazio = agente desligado (segredo: só no `deploy.env`) |
| `BOT_AGENT_MODEL` | `claude-opus-5-5` | Modelo usado pelo agente |
| `META_PACK` | `on` | Rotina semanal do pacote do meta (veja [Rotina do meta](#rotina-do-meta)); `off` desliga a agenda (o botão do Dev e o comando continuam) |
| `META_PACK_WEEKDAY`, `META_PACK_HOUR`, `META_PACK_TZ` | `1`, `1`, `America/Sao_Paulo` | Dia da semana (0 = domingo … 6 = sábado), hora e fuso em que o pacote é gerado: segunda, 01h de Brasília (olha os sete dias anteriores) |
| `META_PACK_TOKEN` | (vazio) | Senha (24 caracteres ou mais) com que a sessão agendada baixa o pacote, no header `X-Meta-Pack-Token`; vazio = só o Dev lê (segredo: só no `deploy.env`) |
| `GOOGLE_CLIENT_ID` | (vazio)                    | Client ID do login com Google; vazio = login desligado |
| `ADMIN_EMAILS`  | (vazio)                       | E-mails (separados por vírgula) das contas Google que viram Admin ao entrar (um Dev continua Dev) |
| `ONLINE_BOT_ROOMS` | `on`                       | Transmitir o treino contra o bot (o servidor joga pelo bot; exige login); `off` desliga |
| `ONLINE_MAX_ROOMS` | `400`                      | Salas online ativas ao mesmo tempo no servidor (acima disso, 503); cada sala custa memória e CPU |
| `TOURNAMENT_IDLE_SECONDS` | `300`               | Partidas de torneio: segundos sem o jogador mexer em nada na própria vez até contar como ausente (o Judge e o organizador são chamados); `off` desliga |
| `ONLINE_MAX_BOT_ROOMS` | `100`                  | Treinos contra o bot transmitidos ao mesmo tempo (o servidor joga pelo bot); acima disso o treino roda no navegador |
| `PUSH`          | `on`                          | Notificações no celular (Web Push); `off` desliga e some a opção nas configurações |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | (gerado) | Par de chaves das notificações (base64url). Sem elas, o servidor gera um na primeira vez e guarda no banco |
| `VAPID_SUBJECT` | `https://gumgumfight.app`     | Contato do servidor para os serviços de push (`mailto:` ou `https:`) |
| `PM2_MAX_MEMORY` | `1500M` (só no `deploy.env` da VM) | Memória a partir da qual o pm2 reinicia o app |
| `SUPPORT_PIX_KEY` / `SUPPORT_PIX_NAME` / `SUPPORT_PIX_CITY` | (vazio) | Pix do "Doe um Cafezim": chave (de preferência aleatória), nome e cidade de quem recebe |
| `SUPPORT_MONTHLY_URL` | (vazio) | Página da campanha mensal na Apoia.se (Grumete, Capitão, Almirante) |
| `APOIASE_API_KEY` / `APOIASE_API_SECRET` | (vazio) | Chave e segredo da API da Apoia.se: o plano vem de lá pelo e-mail da conta (segredos: só no `deploy.env`) |
| `APOIASE_SYNC` | `6` | Horas entre as reconsultas de quem tem plano da Apoia.se; `off` desliga |
| `SUPPORT_COFFEE_URL` | (vazio) | Opcional: página de doação com cartão (ex.: Ko-fi, para público de fora do Brasil) |
| `SUPPORT_GOAL_BRL` | (vazio) | Custo mensal do site, mostrado como meta no "Apoiar o projeto" |
| `SUPPORT_CONTACT_URL` | (vazio) | Contato para lojas que querem patrocinar (`mailto:` ou link) |
| `KOFI_WEBHOOK_TOKEN` | (vazio) | Opcional: token do webhook do Ko-fi; vazio = desligado (segredo: só no `deploy.env`) |
| `PARTNER_IPS` | (vazio; só no `deploy.env` da VM) | IPs dos servidores de apps parceiros, separados por vírgula: ficam fora do limite por IP do Nginx (o app limita cada token) |
| `REPLAY_EMBED_ORIGINS` | (vazio) | Sites que podem pôr o replay embutido (`/replay/<id>`) num iframe, separados por vírgula (ex.: `https://sweetapp.com.br`); vazio = só o próprio site |
| `REPLAY_LINK_SECRET` | (gerado) | Segredo das assinaturas dos links de replay; sem ele, o servidor gera um na primeira vez e guarda no banco (trocar invalida os links abertos) |

Sem nenhuma variável de apoio, o item "Apoiar o projeto" não aparece e as estatísticas ficam todas abertas, como
antes. Com o apoio configurado, as Estatísticas Pro (ranqueada, torneios e filtro por faixa) passam a exigir o plano
Capitão. Detalhes, planos e o passo a passo estão em [`docs/apoio/`](docs/apoio/README.md).

O backup é só copiar o arquivo `.db`.

## Deploy automático (GitHub Actions)

O workflow `.github/workflows/ci-deploy.yml` roda os testes em todo push e publica a `main` na produção:

| Branch   | Environment (GitHub) | Site                               | Servidor                                   |
|----------|----------------------|------------------------------------|--------------------------------------------|
| `main`   | `production`         | https://gumgumfight.app            | VPS da Hostinger (`deploy/bootstrap-hostinger.sh`) |

**Fluxo:** cada branch de trabalho vira um pull request para a **`main`**; os testes de unidade e os de ponta a ponta
rodam no PR, e o merge na `main` (push) faz o deploy na produção assim que os testes de unidade e o smoke test do
pacote passam (os de ponta a ponta não rodam de novo na `main`; um push direto, sem PR, é publicado sem eles). Não há servidor de homologação: nenhum outro
branch é publicado ("Run workflow" fora da `main` só roda os testes). Em cada deploy o workflow:

1. Monta o pacote e o testa (sobe o servidor e consulta a API) antes de enviar.
2. Copia o pacote por SSH para uma pasta de releases no servidor e troca o link `current`.
3. Recarrega o app no pm2 e confere `/api/health`. **Se falhar, volta sozinho para a versão anterior.**
4. Mantém os 5 últimos releases. O banco fica numa pasta compartilhada e sobrevive aos deploys.
5. Mantém no ar, por 7 dias, os arquivos de `/assets` das versões anteriores (`KEEP_ASSETS_DAYS` em
   `shared/deploy.env`; `0` desliga). Quem estava com o app aberto durante o deploy continua abrindo as telas
   carregadas sob demanda (a decklist do fim da partida, o lobby do torneio, os outros idiomas) sem a página
   recarregar. Passado o prazo, o arquivo antigo responde 404 e a página recarrega sozinha para pegar a versão nova.

O app fica atrás de um proxy reverso (Nginx no host ou Nginx Proxy Manager em Docker), sem porta exposta
diretamente. Os outros apps do servidor não são tocados: o deploy usa um Node ≥ 22.13 próprio (via nvm, se o
Node padrão for mais antigo) e um site separado no proxy.

### Configuração inicial (uma vez)

1. **Chave de deploy dedicada** (na sua máquina, não use a chave principal do servidor):
   ```bash
   ssh-keygen -t ed25519 -f gumgum_deploy -N "" -C github-actions-gumgumfight
   ```
2. **Domínio:** aponte o domínio do site (registros A de `@` e `www`) para o IP do servidor.
3. **No servidor**, rode um dos scripts com a chave pública de deploy:
   - **VPS nova e só para este site** (ex.: a VPS KVM da Hostinger, Ubuntu limpo, como root): `deploy/bootstrap-hostinger.sh`
     faz tudo — atualiza o sistema, instala Node 22, pm2, Nginx, HTTPS (Let's Encrypt), firewall, fail2ban, swap,
     cria o usuário `gumgum` que recebe o deploy, um backup diário do banco e um watchdog que reinicia o Nginx se
     o site parar de responder. O passo a passo completo, com o DNS
     da Hostinger e os valores dos secrets, está em [`deploy/HOSTINGER.md`](deploy/HOSTINGER.md).
     ```bash
     CERTBOT_EMAIL=voce@exemplo.com bash bootstrap-hostinger.sh "COLE AQUI O CONTEÚDO DE gumgum_deploy.pub"
     ```
   - **Servidor que já roda outros apps** (Nginx ou Nginx Proxy Manager, pm2 já instalado), como o usuário que roda
     o pm2: `deploy/setup-vm.sh`. Ele cria as pastas, instala o Node 22 via nvm se preciso (sem trocar o padrão),
     configura o site no proxy, gera o HTTPS com certbot e autoriza a chave:
     ```bash
     bash setup-vm.sh "COLE AQUI O CONTEÚDO DE gumgum_deploy.pub"
     ```
   Variáveis opcionais: `DOMAIN`, `PORT`, `CERTBOT_EMAIL` (veja o início de cada script).
4. **No GitHub** → Settings → **Environments** → *New environment*: crie `production`, com os dados do servidor em
   *Environment secrets*:

   | Secret               | Valor                                                  |
   |----------------------|--------------------------------------------------------|
   | `DEPLOY_HOST`        | endereço do servidor                                   |
   | `DEPLOY_USER`        | usuário SSH do deploy                                  |
   | `DEPLOY_SSH_KEY`     | conteúdo do arquivo `gumgum_deploy` (chave privada)    |
   | `DEPLOY_KNOWN_HOSTS` | saída de `ssh-keyscan -t ed25519 <endereço do servidor>` |

   Use sempre **Secrets** (nunca *Variables*, que ficam visíveis para quem lê o repositório).
   A exceção é a Variable `GOOGLE_CLIENT_ID` do login com Google, que é pública (veja [Contas](#contas-login-com-google)).
   Secrets e Variables cadastrados no **repositório** também valem; os do Environment têm prioridade.
5. **No GitHub** → Settings → General → *Default branch*: `main`. Recomendado, em *Branches → Branch protection*:
   proteger `main` para receber mudanças só por pull request.
6. **Primeiro deploy:** Actions → "CI e deploy" → *Run workflow* (branch `main`), com `import_sets` =
   `ST-01 ST-02` para já importar as cartas reais num servidor novo. Depois disso, todo push na `main` publica
   sozinho.

Enquanto os secrets não existirem, o deploy é pulado com um aviso (os testes continuam rodando).

### Operação (no servidor)

```bash
pm2 logs gumgumfight        # logs
pm2 restart gumgumfight     # reiniciar
```

(Na VPS preparada pelo `bootstrap-hostinger.sh`, o app roda no usuário `gumgum`: como root, use
`sudo -u gumgum pm2 logs gumgumfight`, ou entre com `ssh gumgum@<IP>`.)

### Monitoramento (erros, canais ao vivo e site fora do ar)

- **Administração → Monitoramento** (admin e dev): os erros do servidor (toda rota que responde 5xx por uma exceção, e
  as exceções e promessas rejeitadas sem tratamento antes de o processo cair) e do navegador (erros sem tratamento,
  promessas rejeitadas e telas que o `ErrorBoundary` segura). Erros iguais ficam numa linha só, com quantas vezes e
  quando; dá para abrir a pilha, marcar como resolvido (volta a abrir se acontecer de novo) e apagar os resolvidos.
  Nada que identifique a pessoa ou a partida é guardado: as URLs perdem a query string (os links das salas levam o
  token do lugar), e tokens, ids longos e e-mails viram `[…]`.
- **Canais ao vivo (SSE)** das partidas online, dos espectadores e do Yonko: quantos estão abertos agora, e por hora
  os abertos, os fechados pelo navegador, os encerrados pelo servidor, as reconexões, as voltas e o pico. O histórico
  por hora fica 30 dias no banco e sobrevive aos deploys. Como ler:
  - **Fechados** não é sinal de problema: o navegador fechou o canal porque a pessoa saiu da mesa, fechou a aba ou a
    rede caiu (o servidor não sabe qual), e toda partida normal termina assim.
  - **Reconexões** são as quedas de verdade: o canal caiu e foi reaberto sozinho (rede instável, celular que trocou de
    app, ou o servidor reiniciando num deploy).
  - **Voltas**: o mesmo lugar abriu o canal de novo em até 2 min por conta própria (recarregou a página, ou saiu da
    mesa e voltou).
  - Até 04/12/2026 a coluna de reconexões somava as duas coisas e a de fechados se chamava "quedas".
- **Teste:** os botões **Forçar erro no servidor** e **Forçar erro no navegador** geram um erro de verdade em cada
  lado; ele aparece na lista marcado como *teste*.
- **Site fora do ar:** o monitor **"GumGum Fight (site)"** no **UptimeRobot** (serviço externo, plano gratuito)
  confere `https://gumgumfight.app/api/health` de fora da VPS a cada 5 min e avisa da queda, e da volta, por e-mail
  ao dono da conta. A configuração fica na conta do UptimeRobot: nada dela está neste repositório. O GitHub Actions
  não serve para isso: o agendamento de 5 min de um workflow rodava só 2 ou 3 vezes por dia.

Para importar mais coleções, use `import-cards.mjs` do release atual com o `DB_PATH` do banco compartilhado
(para `--spoilers`, informe também `DATA_DIR=<release>/data`; o app no pm2 já recebe essa variável);
para desligar as imagens, defina `CARD_IMAGES=off` no ambiente do app e recarregue-o no pm2.

## Montando decks

Na barra do topo (ou no menu ☰, no celular), **Montar decks** abre o construtor:

1. **Novo deck** → escolha o Líder (o catálogo mostra só Líderes até você escolher um). Os decks salvos (seus,
   da comunidade e prontos) ficam no menu suspenso do cabeçalho, com busca por nome ou Líder.
2. Clique nas cartas para adicionar e use o botão direito (ou os botões −/+ na lista) para remover. Por padrão
   aparecem só cartas com a cor do Líder. Dá para filtrar por nome/texto, cor, tipo, custo, raridade (Comum, Incomum,
   Rara, Super Rara, Secreta e Promo) e coleção (no celular, atrás do botão **Filtros**; a busca e os filtros ficam
   presos no topo enquanto o catálogo rola).
   A busca também aceita atalhos, que se combinam: `c3` (custo 3), `c2000` (Counter +2000), `p5000` (poder),
   `c3+`/`c2-4` (faixas), `red`/`azul` (cor), `blocker`, `onplay`, `-blocker` (exclui), `"straw hat"` (frase
   exata), `n:luffy` (só no nome) e outros; o botão **?** ao lado da busca lista todos.
   Com o mouse sobre uma carta (no catálogo, no Líder ou na lista do deck), ela aparece ampliada ao lado, com
   o texto do efeito; no toque, segure o dedo na carta para abri-la ampliada.
3. O painel à direita segue o jeito do visualizador de decks: em cima, o nome e o total (com a barra do quanto falta);
   numa coluna, o resumo (o Líder grande, os formatos em que o deck vale, a curva de custo e os números: Personagens,
   Eventos, Stages e Counters); ao lado, as cartas em **Grade** (o padrão com as imagens ligadas: por tipo de carta, com
   −/+ e a escolha da arte em cada uma) ou em **Lista**, e os problemas do deck. No pé ficam **Importar lista**,
   **Exportar lista** e **Exportar imagem** (a decklist desenhada, para baixar e compartilhar; a mesma do "Baixar
   imagem" do visualizador). No celular o resumo vira uma faixa em cima das cartas. **Salvar** grava
   no banco. Decks incompletos ficam salvos como rascunho e aparecem desabilitados no menu.
4. **Mão de teste** (um dos modos do painel do deck, ao lado de Grade e Lista; no celular há também a Curva) sorteia a mão inicial do deck como
   ele está: **Nova mão**, **Mulligan** (devolve a mão, embaralha e compra 5 de novo, uma vez só) e **Comprar** (a compra
   de cada turno). Abaixo ficam as **chances exatas**, calculadas no motor (`packages/engine/src/handtest.ts`, distribuição
   hipergeométrica, sem sorteio), jogando em 1º ou em 2º (quem começa não compra no turno 1):
   - ter um **Personagem do custo escolhido** na mão até cada um dos turnos 1 a 5;
   - ter a **carta-chave** escolhida do deck até cada um dos turnos 1 a 5;
   - a soma de **Counter na mão inicial** (chance de ter ≥ 1000, 2000, 3000 e 4000, e a média).
   Com **Mulligan quando a mão inicial não tem a carta** marcado, a conta supõe que você troca a mão quando ela não tem o
   Personagem ou a carta-chave. Tudo roda no navegador: nada vai para o servidor.
5. **Sugestões** (o quinto modo, com 💡) compara o deck com as estatísticas do Líder no formato escolhido (Standard ou
   EGB; começa no formato em que o deck vale), as mesmas da tela de Estatísticas (partidas casuais, ou todas as filas
   com as Estatísticas Pro):
   - **Os decks deste Líder usam e você não:** cartas em pelo menos metade das partidas do Líder, com a fração, as
     partidas e as cópias mais comuns;
   - **No seu deck, com lift negativo** e **Ganham mais e você não usa:** cartas com lift (vitórias com a carta no deck
     menos as do Líder em geral) de pelo menos 5 pontos para baixo ou para cima;
   - **Cópias diferentes do Deck médio**, e quantas cartas do Deck médio o deck já tem.
   Cada sugestão mostra o número de partidas por trás e tem o botão **+** ou **−** para mexer no deck. As que têm menos
   de 20 partidas, ou um lift dentro da margem da própria amostra (um erro padrão), ficam escondidas, e o painel diz
   quantas foram escondidas. Com menos de 20 partidas do Líder no formato, nenhuma sugestão aparece. O servidor só
   entrega os números do Líder (`GET /api/stats/suggestions?leader=`); a comparação roda no navegador
   (`packages/engine/src/suggest.ts`), e o deck não sai dele.
6. **Versões** (o sexto modo, só em deck salvo) mostra o histórico do deck: cada lista salva é uma versão, com a data,
   **o que entrou e o que saiu** em relação à anterior (por exemplo, "+2 Nefeltari Vivi (2→4)" e "−2 Usopp (4→2)") e as
   **partidas e a taxa de vitória** daquela lista (vitórias, derrotas e empates de pessoas; o lado do robô não conta).
   As partidas caem na versão certa pelo hash da lista exata (`deck_lists`), inclusive as jogadas antes de existirem as
   versões. Renomear não cria versão; voltar a uma lista antiga leva aquela versão para o topo, com as partidas que ela
   já tinha. **Restaurar** põe a lista de uma versão no rascunho (com desfazer), e ela só vale depois de salvar.

Regras verificadas: 1 Líder, exatamente 50 cartas, no máximo 4 cópias por número e toda carta com ao menos uma
cor do Líder. Cartas cujo efeito ainda não é automatizado aparecem com ⚙: elas entram no jogo, mas sem o efeito.
Decks prontos (`data/decks`) não são alterados: ao mexer em um, o construtor cria uma cópia.

### Formatos

A partida é sempre num formato, escolhido no menu, e os dois decks precisam valer nele (contra o bot,
filas e salas online; quem entra numa sala privada joga no formato dela). O servidor confere de novo antes de
começar uma partida online e antes de gravar uma partida nas estatísticas.

- **Extra Grand Battle (EGB):** todas as cartas lançadas, menos as banidas.
- **Standard:** além das banidas, ficam de fora as cartas com o ícone de bloco ① (OP-01 a OP-04 e ST-01 a ST-09),
  que rotacionaram em 1º/04/2026, salvo as exceções oficiais (bloco X e cartas tratadas como bloco ④).
- **Selado:** não é um formato de deck construído: o deck sai dos boosters. Veja [Selado](#selado-pré-release).
- **All Blue:** formato da comunidade, no estilo Pauper. Só valem cartas **comuns (C), incomuns (UC), raras (R) e
  promocionais (P)**; SR e SEC ficam de fora, e o **Líder é livre**. Veja [All Blue](#all-blue).

As cartas banidas (com data de início, quando a proibição ainda não vale), os pares proibidos e as exceções da
rotação valem para os dois formatos oficiais (Standard e EGB) e ficam em `packages/engine/src/formats.ts`: atualizar a lista é só mexer lá. A data de início conta a partir da
meia-noite no horário de Brasília. Para uma carta voltar ao jogo, basta tirá-la da lista.

Nos torneios, o deck precisa valer **no início do torneio**: com data de início marcada depois de um banimento, a
inscrição com a carta já é recusada (e adiar o início para depois do banimento é recusado se algum inscrito tiver a
carta). Se a carta entrar na lista depois da inscrição, o jogador vê o aviso para trocar de deck e o organizador vê
quem está nessa situação; o início à mão é bloqueado até resolver, e no início automático essas inscrições são
canceladas (com aviso por notificação). O construtor mostra em quais
formatos o deck vale, marca no catálogo as cartas banidas (🚫) e rotacionadas (①), e o menu desabilita os decks que
não valem no formato escolhido.

#### All Blue

O All Blue não é formato da Bandai: é um formato de fã para decks baratos e meta variado.

- **Cartas:** C, UC, R e promo (P ou PR) de qualquer coleção. SR e SEC não valem. A raridade é a do número da carta:
  uma arte alternativa (Parallel, SP, Manga) não muda nada. O Líder é livre.
- **Sem a lista da Bandai:** as banidas, os pares proibidos e a rotação **não se aplicam**. O All Blue tem uma lista
  de banidas própria (`ALL_BLUE_BANNED`, em `formats.ts`), **vazia no lançamento**: uma carta só entra nela se
  desbalancear o formato.
- **Onde se joga:** fila casual própria (quem espera no All Blue só é pareado com quem também escolheu All Blue), sala
  privada, treino contra o bot e torneios. **Não tem ranqueada** e as partidas **não entram nas estatísticas** nem no
  meta do construído.
- **Decks prontos:** seis versões dos primeiros starters sem as cartas SR, em `data/decks/allblue/` ("Luffy Vermelho
  (All Blue)", Kid, Crocodile, Kaido, Sakazuki e Yamato). São os decks que o bot usa no formato; eles não entram no
  sorteio do oponente nem na Sala do Tempo dos outros formatos.
- **No construtor:** o deck ganha o selo "All Blue" quando vale no formato. A opção **Montar para o All Blue** (nos
  filtros) mostra só as cartas que valem, marca na lista as que não valem e troca os avisos pelos do formato. Na busca,
  `allblue` filtra as cartas que valem e `-allblue` as que não valem.
- **Raridade desconhecida:** a regra depende do campo `rarity` das cartas. Carta sem raridade conhecida fica **fora** do
  All Blue até ser corrigida, para uma SR não passar por falta de dado. `npm run cards:check-rarity -w @gumgum/server`
  lista quantas cartas há de cada raridade e quais estão sem; vale rodar depois de importar uma coleção nova.

**Spoilers** (cartas anunciadas e ainda não lançadas, veja [Spoilers](#spoilers-coleções-ainda-não-lançadas)) não fazem
parte de formato nenhum: valem na fila casual, mas **nunca na ranqueada**, que só aceita cartas já lançadas. Nos
torneios, nas salas privadas e no treino contra o bot, quem cria escolhe o formato e se aceita spoilers:

| Opção | Banidas (Bandai) | Rotacionadas (bloco ①) | SR e SEC | Spoilers | Estatísticas e meta |
|---|---|---|---|---|---|
| **Extra Grand Battle** | não | sim | sim | não | sim |
| **Extra Grand Battle + EB05** (próxima coleção) | não | sim | sim | só a próxima coleção | não |
| **Standard** | não | não | sim | não | sim |
| **Standard + EB05** (próxima coleção) | não | não | sim | só a próxima coleção | não |
| **All Blue** | sim | sim | não | não | não |
| **All Blue + EB05** (próxima coleção) | sim | sim | não | só a próxima coleção | não |
| **Livre (vale tudo)** | sim | sim | sim | sim | não |

Fora do Livre, "+ spoilers" quer dizer **só a próxima coleção a ser lançada**, e as telas mostram o nome dela no lugar
de "spoilers" ("Standard + EB05"). A próxima coleção sai sozinha dos arquivos `data/spoilers` (campo `release`): entre as
coleções que ainda têm cartas de spoiler no banco, a de lançamento mais cedo (starters e promos sem data não contam).
Quando ela é lançada e a [sincronização](#spoilers-coleções-ainda-não-lançadas) troca as cartas pelas oficiais, a
seguinte assume (hoje EB06; depois, OP19). Os **Starter Decks ainda não lançados** (hoje nenhum: o ST37 e o ST38 saíram em 18/12/2026) valem junto com
ela, mesmo sem aparecer no nome do modo, e continuam valendo quando não há próxima coleção. As outras coleções de
spoiler e as promocionais anunciadas só valem no Livre (e na fila casual). A sala
privada guarda a coleção de quando foi criada, e o torneio grava a dele ao começar (o histórico continua dizendo
"+ EB05"); antes de começar, vale a próxima de agora. O servidor informa a coleção em `/api/config` (`spoilerSet`).

O **Livre** não é formato oficial: vale toda carta, inclusive as banidas e os pares proibidos. É só por diversão e não
existe nas filas. No menu, o formato (Standard, EGB ou All Blue) vale para todos os modos, e as salas privadas e o treino contra
o bot têm a escolha **Cartas**: lançadas, + a próxima coleção (ex.: "+ EB05") ou Livre. Quem entra numa sala privada joga nas regras de quem a
criou. O servidor confere na fila ranqueada, na sala privada e na inscrição do torneio; o construtor avisa quando o
deck tem spoilers e o menu desabilita a ranqueada para ele.

Quem entra com a conta Google (veja [Contas](#contas-login-com-google)) edita os próprios decks em qualquer aparelho.
Sem login, cada navegador recebe um código aleatório (guardado no navegador) e só ele pode editar ou apagar os decks
que criou; limpar os dados do site faz perder a edição deles. Decks de outros jogadores aparecem em "Decks da
comunidade": dá para jogar com eles e duplicá-los.
**Exportar/Importar lista** usa o formato de texto da comunidade (`4xOP01-016`, uma carta por linha).

## Selado (Pré-release)

Na tela inicial, em **Modos especiais**, o **Selado** é o modo limitado: o deck não vem dos decks salvos, sai dos
boosters que o jogador abre na hora.

1. **Escolha a coleção e abra 6 boosters.** Cada booster tem 12 cartas, com as vagas e as taxas do booster daquela
   linha de produto (veja [Os boosters](#os-boosters)); a tela mostra a composição e as chances da coleção marcada. Dá
   para abrir um por vez ou todos de uma vez, **em qualquer ordem**: um clique num booster fechado o seleciona e o
   segundo clique abre (o duplo clique também); o botão "Abrir" abre o selecionado ou, sem seleção, o próximo.
2. **Monte um deck de 40 cartas** com o que saiu. Vale **qualquer cor com qualquer Líder**, não há limite de cópias
   (vale o que você abriu) e **não há lista de banidas, pares proibidos nem rotação**. **Montar sozinho** preenche um
   deck jogável (curva de custo, Counters e alguns Eventos). O deck é salvo sozinho enquanto você monta. Para achar
   carta entre as que saíram, a montagem tem **a mesma busca e os mesmos filtros do construtor de decks**: o texto com
   os atalhos (`c3`, `c2000`, `blocker`, `-indeck`…) e o painel "?" que os explica, as cores (mais de uma ao mesmo
   tempo), o tipo de carta, o custo, a raridade e, quando há mais de uma coleção (Pack Rush, Cubo), a coleção. A
   barra fica presa no topo enquanto as cartas rolam e, no celular, os filtros ficam atrás do botão "Filtros". Vale
   também para os decks de Draft e de Draft Cubo, que usam a mesma tela.
3. **Jogue:** contra o bot (ele abre os próprios 6 boosters da mesma coleção e monta sozinho; a partida roda no
   navegador) ou numa **sala privada** de Selado. Quem entra na sala precisa de um deck aberto **da mesma coleção**;
   quem chega pelo convite com um deck construído recebe o aviso de montar um deck selado antes.

- **Líder:** um dos que saíram nos boosters ou o **Luffy de 6 cores**, que todo jogador tem sempre. É o Líder dos
  eventos Sealed Battle da Bandai (Vida 5, 5000, "treated as a card with all card names, types, and attributes"): o
  motor trata o Líder como tendo qualquer nome, tipo e atributo, inclusive nas condições do tipo "o tipo do seu Líder
  inclui "CP"" (os [Trigger] do Jabra e do Kumadori, por exemplo). A carta não tem número impresso, então o id é nosso
  (`SEALED-001`, em `data/cards/sealed.json`, com a imagem em `apps/web/public/cards/`). Ela **só vale no Selado** (e
  no Livre): num deck construído, o aviso é "só pode ser usada no Selado".
- **Coleções disponíveis:** as de booster (OP e EB) que estão completas no banco (cartas comuns, raras e, onde o
  booster leva, incomuns suficientes, com raridade conhecida) e com pelo menos 70% dos efeitos automatizados. Os
  Premium Boosters (PRB) ficam de fora: são reimpressões, e o banco só tem as cartas novas deles. Uma coleção de spoiler entra
  sozinha quando fica completa, com o selo "Pré-release".
- **O servidor é a autoridade:** ele sorteia os boosters (seed do `crypto`), grava as cartas na tabela `sealed_pools`
  e confere o deck contra elas ao salvar e antes de cada partida. Recarregar a página não muda o que saiu. Cada
  jogador (conta ou navegador) guarda os 12 decks selados mais recentes.
- **Placar e estatísticas:** as partidas do Selado ficam **fora das estatísticas e do meta**. Cada deck selado tem o
  próprio placar (vitórias e derrotas), que conta as partidas entre pessoas nas salas privadas; os treinos contra o
  bot não contam.
- **Ainda não tem:** fila de Selado, torneio de Selado e Cubo (veja
  [`docs/plano-modos-de-jogo.md`](docs/plano-modos-de-jogo.md)).
- Código: `packages/engine/src/sealed.ts` (boosters, validação do deck de 40 e montagem automática),
  `apps/server/src/sealed/` (tabela e rotas `/api/sealed`) e `apps/web/src/components/Sealed.tsx`.

### Os boosters

A Bandai **não publica as taxas** dos boosters: as páginas oficiais dizem só quantas cartas de cada raridade a coleção
tem. As taxas daqui vêm de **aberturas de caixas registradas pela comunidade** (caixa em inglês, 24 boosters de 12
cartas), e cada linha de produto tem o seu booster (`BOOSTER_MODELS`, em `packages/engine/src/sealed.ts`):

| Booster | Vagas (12 cartas) | SR | SEC | Líder |
|---|---|---|---|---|
| **Principal de hoje** (OP04 em diante) | 7 comuns, 3 incomuns, 1 rara e 1 vaga de destaque (rara, SR ou SEC) | 32,5% dos boosters (7,8 por caixa) | 3,3% (0,8 por caixa) | 34,7% (8,3 por caixa) |
| **Primeiras coleções** (OP01 a OP03) | 8 comuns, 3 incomuns e 1 vaga de destaque | 30,4% (7,3 por caixa) | 2,3% (0,55 por caixa) | 33,3% (8 por caixa) |
| **Extra Booster** (EB) | 10 comuns, 1 rara e 1 vaga de destaque; não tem incomuns | 30% (7,2 por caixa) | 2,9% (0,7 por caixa) | 2 por caixa para cada Líder da coleção (EB01: 25%; as de um Líder só: 8,3%) |

- **O Líder entra no lugar de uma comum.** Nos boosters de hoje, o que traz Líder fica com duas raras: Líder e SR não
  saem juntos. Nas primeiras coleções, o Líder é sorteado à parte e pode vir com SR.
- **Artes alternativas contam como a carta que são.** Por caixa, os registros dão 7 SR, 2 SEC a cada 3 caixas e 4
  artes alternativas a cada 3 caixas (mais um Líder de arte alternativa a cada 3). As artes alternativas foram
  repartidas em 60% SR, 30% R e 10% SEC, que é uma estimativa.
- **O DON!! do booster não é carta de deck.** Nas três primeiras coleções todo booster trazia um DON!!: aqui entra
  uma comum no lugar, para o booster ter 12 cartas de deck. O DON!! de arte alternativa dos boosters de hoje (2 por
  caixa) vira uma rara.
- **O que é sólido e o que é estimativa:** 7 SR e 8 Líderes por caixa e as SEC dos boosters de hoje aparecem em
  registros de vários casos (centenas de caixas). As taxas das três primeiras coleções e dos Extra Boosters têm menos
  dados; as de Líder dos EB02 a EB05 e todas as do EB05 não foram encontradas e seguem a regra do EB01.
- **O que não segue o produto:** em inglês, o EB04 saiu dentro dos boosters OP14 e OP15; aqui o OP14 e o OP15 abrem só
  as próprias cartas, e o EB04 é um booster à parte. A partir do OP17 a quantidade de destaques por caixa varia mais;
  o modelo usa a média.
- **Fontes:** as páginas de produto da Bandai ([OP01](https://en.onepiece-cardgame.com/products/boosters/op01.php),
  [EB01](https://en.onepiece-cardgame.com/products/boosters/eb01.php)) para a composição das coleções; registros de
  caixas no r/OnePieceTCG ([20+ caixas](https://www.reddit.com/r/OnePieceTCG/comments/1jgnfii/),
  [14 casos de OP14](https://www.reddit.com/r/OnePieceTCG/comments/1q8k8dd/),
  [6 casos de OP16](https://www.reddit.com/r/OnePieceTCG/comments/1txjolt/),
  [Extra Boosters](https://www.reddit.com/r/OnePieceTCG/comments/1kby34v/)) e o
  [guia do OP17 do TCG Talk](https://tcgtalk.com/guides/op17-pull-rates-case-opening) para as taxas.
- **A arte dos boosters** é a do produto em inglês (`apps/web/public/boosters/<COLEÇÃO>.webp`, das páginas da Bandai;
  o EB04 usa a do produto japonês, o único que existe). Coleção sem arquivo aparece com um booster desenhado; para
  uma coleção nova, basta pôr o arquivo na pasta.
- **Pack Rush, Cubo e Draft têm arte própria**, do GumGum Fight (`RUSH.webp`, `CUBE.webp` e `DRAFT.webp`, na mesma
  pasta; os desenhos e o jeito de refazê-los estão em `apps/web/art/boosters`). No Pack Rush, o booster fechado é o
  "Pack Rush"; na abertura ele chega assim e, quando o brilho passa, **vira o booster da coleção sorteada** antes de
  estourar.
- **Abrir um booster** é uma cena: ele vem ao centro com um brilho, treme e gira carregando, **estoura em raios de
  luz** enquanto a embalagem rasga em duas, a pilha de cartas sobe e as cartas **voam para a mesa viradas para baixo**.
  As de destaque já chegam brilhando (SR e Líder em dourado, SEC em arco-íris). Aí o jogador **vira as cartas**, uma a
  uma ou com "Revelar tudo", e segue com "Continuar". Tem som em cada etapa (usa o volume dos efeitos).
  - "Abrir os que faltam" passa booster por booster numa versão mais rápida, com as cartas virando sozinhas (uns 3 s
    cada). "Pular" e Esc pulam tudo; Enter e Espaço fazem o botão da vez.
  - No Draft, o booster de cada rodada estoura numa versão curta, sem a mesa (o relógio da escolha já está correndo).
  - Segue a opção **Animações** das configurações: "Completas" mostra a cena inteira, "Suaves" só o estouro curto
    (e as cartas viram na tela dos boosters) e "Desligadas" nada. Como no resto do app, só essa opção decide: o
    "reduzir movimento" do sistema não desliga a abertura, porque muitos celulares o ligam sozinhos na economia de
    bateria.

### Pack Rush

Na mesma tela, **Pack Rush** é o Selado com **várias coleções**: quem abre escolhe de 2 a 12 coleções, e **cada um
dos 6 boosters é sorteado entre elas** na hora. O booster inteiro é de uma coleção só (as coleções não se misturam
dentro dele), a mesma coleção pode sair mais de uma vez e alguma pode não sair. O resto é o Selado: deck de 40,
qualquer cor, sem limite de cópias e sem banidas.

- **Líder no Pack Rush selado:** como no Selado de uma coleção, é **um dos que saírem nos boosters ou o Luffy de 6
  cores**. Os boosters trazem Líder normalmente.
- **Líder no Draft de Pack Rush (e no Draft Cubo):** vale **qualquer Líder do jogo**, inclusive os banidos nos formatos
  oficiais e o Luffy de 6 cores, escolhido ao fim do draft, na montagem. Por isso **os boosters desse draft não trazem
  Líder**: a vaga fica com outra carta da coleção (a comum que ele tiraria do lugar), e SR e SEC saem nas mesmas
  taxas. "Escolher qualquer Líder" abre todos, com busca e filtro por cor; os primeiros são os que mais combinam com
  os tipos das cartas escolhidas. Líder de coleção ainda não lançada só vale se a coleção dele estiver entre as do
  draft.
- **O Luffy de 6 cores vale em todos os modos especiais** (Selado, Pack Rush, Draft e Draft Cubo).
- **Sala privada:** os dois precisam ter aberto **as mesmas coleções** (a ordem da escolha não importa). Quem abriu
  só uma delas, ou outra combinação, recebe o aviso com as coleções da sala.
- **Bot:** abre os próprios boosters, sorteados entre as mesmas coleções.
- No banco, o deck de Pack Rush é uma linha de `sealed_pools` com `kind = 'rush'`, a chave das coleções em `set_code`
  ("OP01+OP05", em ordem) e a coleção de cada booster em `pack_sets`. Nas salas, essa chave vai em `sealedSet`.
- O Pack Rush também vale no Draft (abaixo): na tela do Draft, com "Pack Rush" marcado, o pod drafta as coleções
  escolhidas.

### Draft

O **Draft** tem cartão próprio em **Modos especiais**, ao lado do Selado, e uma tela só dele: escolher a fonte (uma
coleção, Pack Rush ou Cubo), criar um pod ou entrar num pelo código, e a lista dos seus decks de Draft (os decks de
boosters abertos ficam na tela do Selado). **Criar pod de Draft** abre um **pod de 8 lugares** com a coleção marcada
(ou, no Pack Rush, com as coleções marcadas). Quem criou recebe um **código de 6 letras**; os outros entram por "Entrar no pod". Quem criou
começa quando quiser, e **os lugares vazios viram bots**: dá para draftar sozinho contra 7 bots.

- **Como é:** cada um abre um booster de 12 cartas, **fica com 1** e passa o resto para o vizinho, até o booster
  acabar. São **4 boosters por jogador (48 escolhas)**, e o sentido do rodízio inverte a cada booster. No Pack Rush,
  a coleção de cada booster é sorteada entre as escolhidas, lugar por lugar: numa mesma rodada, cada um pode abrir
  uma coleção diferente.
- **Tempo:** cada escolha tem um prazo que encurta com o booster (10 s + 3 s por carta: 46 s com 12 cartas, 13 s com
  a última). Sem escolha no prazo, o **servidor escolhe** pela pessoa, com a mesma nota dos bots. Depois de dois
  prazos perdidos seguidos **com a tela fechada**, o lugar passa a escolher sozinho na hora, para não segurar o pod;
  voltar à tela devolve o controle. Quem só está devagar, com a tela aberta, não perde o lugar.
- **Bots:** escolhem na hora, pela nota que a montagem automática usa (custo, poder, Counter, palavras-chave) mais um
  bônus de raridade e um pouco de acaso. Pegam no máximo um Líder.
- **Sair e voltar:** sair no meio deixa o lugar escolhendo sozinho, e o deck fica guardado. Recarregar a página ou
  fechar o app não tira ninguém: as telas do Draft e do Selado mostram "Você está num pod de Draft" com o botão para
  voltar. Cada
  jogador fica em **um pod por vez**.
- **O deck:** no fim, as 48 escolhas viram um deck selado (aparece na lista "Seus decks de Draft" como "Draft OP01") e
  a montagem é a do Selado: 40 cartas, qualquer cor, "Montar sozinho". O Líder é um dos que você pegou ou o Luffy de 6
  cores; no Pack Rush draft, qualquer Líder do jogo.
- **Jogar:** a **sala privada** de um deck de Draft só aceita decks **do mesmo pod**. **Contra o bot**, o oponente é
  um dos bots que draftaram com você, com o deck que ele montou das próprias escolhas (os decks dos bots ficam
  guardados por 14 dias; depois disso, ou se o pod só tinha pessoas, o
  bot abre boosters da coleção, como no Selado).
- **O servidor é a autoridade:** ele sorteia os 32 boosters, guarda todos e manda a cada um só o booster que está na
  mão dele. O pod fica gravado (`draft_pods`), então um deploy no meio não perde o draft: ele volta com os prazos
  zerados. Pod que não começa fecha em 2 horas; o servidor aceita até 300 pods abertos ao mesmo tempo.
- **Ainda não tem:** chave ou rodadas entre os 8 do pod (cada um chama quem quiser pela sala privada), fila pública
  para achar pod, link de convite (hoje é o código) e torneio de Draft.
- Código: `packages/engine/src/draft.ts` (rodízio e escolha dos bots), `apps/server/src/draft/` (pods e rotas
  `/api/draft`) e `apps/web/src/components/Draft.tsx`. A tela consulta o pod a cada segundo.

### Draft Cubo

Na tela do Draft, a opção **Cubo** troca as coleções pelo **Cubo GumGum**: uma lista fixa de **420 cartas, uma cópia
de cada, 70 por cor**, com as cartas mais usadas de One Piece em todas as coleções. "Ver a lista" mostra as 420, por
cor, com o uso de cada uma; "Criar pod de Draft Cubo" abre um pod igual ao do Draft (8 lugares, bots nos vazios,
código para chamar os amigos, 4 boosters de 12, o mesmo relógio).

- **Boosters:** a lista é embaralhada e repartida, sem vaga de raridade. **Nenhuma carta se repete no pod**: os 8
  lugares usam 384 das 420.
- **Líder:** qualquer Líder do jogo (inclusive os banidos nos formatos oficiais e o Luffy de 6 cores), escolhido na
  montagem. O Cubo não tem Líderes. Líder de coleção ainda não lançada não vale.
- **Deck e partidas:** como no Draft: 40 cartas, qualquer cor, sala privada só entre decks do mesmo pod, e o treino é
  contra um dos bots que draftaram com você. Não existe Selado de Cubo: as cartas só saem num pod.
- **Bots:** no Cubo a raridade não diz nada, então a nota do bot soma o **uso da carta** no lugar dela.
- **De onde sai a lista:** das **decklists de torneios do mundo todo**, e não das partidas daqui. O meta global que o
  app já baixa (TCG Matchmaking) só tem Líderes, sem as cartas dos decks; por isso a fonte do Cubo é a plataforma de
  torneios online do **Limitless TCG**, pela [API pública](https://docs.limitlesstcg.com/developer.html) deles (sem
  chave). A Temporada 1 saiu de **30.420 decks em 87 torneios**, de junho de 2023 a novembro de 2026: os 6 maiores
  torneios de cada trimestre, com 32 jogadores ou mais.
- **A conta do uso:** em cada trimestre, a fração dos decks que jogaram a carta. A nota é a **média dos 4 melhores
  trimestres** dela (uma carta que existe há menos tempo é medida pelos trimestres que tem). Assim entram tanto as
  bases de 2023 quanto as de hoje. É essa porcentagem que aparece na lista.
- **A escolha das 420:** por cor, as de maior nota, com no máximo 14 Eventos e 2 Stages, e faixas de custo para o
  booster ter carta de toda fase da partida (custo 0 a 2: 18 a 26 cartas; 3 e 4: 20 a 28; 5 e 6: 10 a 18; 7 ou mais:
  4 a 10). **Líderes e cartas com efeito ainda não automatizado ficam de fora.** Carta de duas cores conta na primeira.
- **O arquivo:** `data/cubes/t1.json`, com os ids, a nota (`usage`) e os decks de cada carta. É **editável à mão**:
  troque cartas e o servidor passa a usar a lista nova (ele relê a pasta a cada minuto). O Cubo em uso é o de
  `publishedAt` mais recente; carta que o banco do servidor não tem some da lista sem quebrar nada, e um Cubo com
  menos de 384 cartas válidas não aparece.
- **Gerar uma temporada nova:**

  ```bash
  npm run cards:import -- --all                         # o banco precisa ter todas as coleções
  npm run cube:build -- --id T2 --name "Temporada 2"    # grava data/cubes/t2.json
  npm run cube:build -- --id T2 --dry-run               # só mostra o resumo por cor
  ```

  Opções: `--per-quarter N` (torneios por trimestre, padrão 6), `--min-players N` (padrão 32) e `--cache PASTA` (as
  decklists baixadas ficam guardadas, sem nome nem país de jogador). O comando respeita o limite de pedidos da API e
  leva poucos minutos.
- **Ainda não tem:** uma tela de Admin para revisar e publicar a lista (hoje é o arquivo), Cubos com mais de uma
  lista ao mesmo tempo e o histórico das temporadas na tela.
- Código: `packages/engine/src/cube.ts` (boosters do Cubo e a escolha da lista), `apps/server/src/draft/cubes.ts`
  (arquivos), `apps/server/src/draft/cube-source.ts` e `apps/server/src/cube-cli.ts` (a coleta e o comando) e
  `apps/web/src/components/Cube.tsx` (a lista).

## Yonko (mesa de 4, todos contra todos)

Na tela inicial, o cartão **Yonko** abre a **Mesa dos 4 Imperadores**: o formato da comunidade "Four Emperors", em
que quatro capitães jogam cada um por si e vence o último de pé. As regras seguem o manual do formato, resumido em
[`docs/regras-yonko.md`](docs/regras-yonko.md). Há duas formas de jogar, e nenhuma entra nas estatísticas:

- **Mesa online (com amigos):** quem cria recebe um **código de 6 letras** e um link de convite (`/?yonko=CÓDIGO`)
  para até três pessoas, e com login chama os amigos do jogo pelo painel **Chamar amigos** (veja
  [Amigos e convite direto](#amigos-e-convite-direto)). Na sala de espera cada um escolhe o deck e marca **"Estou pronto"**; quem criou a mesa
  põe **bots** nos lugares vagos, tira alguém (ou um bot) da mesa, muda as regras e começa quando houver 3 ou 4
  lugares ocupados e todos estiverem prontos. Cada jogador tem **25 minutos** para a partida inteira, e o relógio
  só corre nas decisões dele. Quem fica sem tempo, ou **2 minutos desconectado** na própria decisão, sai da mesa e
  ela segue. Recarregar a página (ou fechar e abrir o app) volta para a mesa; a tela do Yonko também mostra
  "Voltar para a mesa" enquanto ela existir. No fim, quem criou a mesa pode **jogar de novo** com os mesmos
  lugares. Sair no meio da partida é desistir.
- **Mesa local (contra três bots):** a partida roda no navegador, sem servidor e sem relógio.

**Deck:** o formato pede **60 cartas da cor do Líder, uma cópia de cada número**. No construtor, a opção **"Montar
para o Yonko (60, 1 de cada)"** troca o alvo para 60 e o limite para uma cópia, com o selo "Yonko" quando o deck
fecha as regras (ela liga sozinha ao abrir ou importar uma lista com mais de 50 cartas). Na biblioteca, esses decks
aparecem com o selo **Yonko**. Um deck comum de 50 também serve: na mesa ele vira um **deck de teste** (o Líder e
uma cópia de cada carta dele, completado até 60 com cartas sorteadas da mesma cor), e a sala mostra isso a todos.
Os bots jogam com decks prontos montados do mesmo jeito.

**Na mesa:** cada lugar é um **playmat na cor do Líder**, com tudo o que é público desenhado como na mesa de dois:
a Vida empilhada, o deck, o descarte (o toque abre a lista), os DON!! em cartas, o Líder, o Stage, os Personagens e,
nos oponentes, a mão num leque de versos (no online, também o relógio e quem está desconectado). Os oponentes ficam
no alto, a sua mesa embaixo com a mão em leque, e no meio a **faixa de ação**, que mostra quem a mesa espera, a
pergunta aberta e, numa batalha, o poder do atacante contra o do alvo; ao lado dela fica **"Encerrar turno"**. A
barra de cima traz a **ordem dos turnos** com o Líder de cada um, e a coluna do lado a carta em destaque e o
registro. Dá para jogar **por clique** (toque numa carta da mão para jogar, numa carta sua em campo para atacar, dar
DON!! ou ativar) ou **arrastando**, como na mesa de dois: a carta da mão até a sua mesa (joga, ou usa de Counter
na defesa), o Líder ou um Personagem até o alvo (ataca) e um DON!! ativo até uma carta sua (anexa). Ao atacar, os
alvos válidos acendem nas três mesas e uma seta liga o atacante ao alvo. Quando uma carta sai da sua **Vida**, ela
aparece grande no centro, com o texto do **[Trigger]** quando tem, e você escolhe entre ativar e levar para a mão
("Ver a mesa" recolhe a janela para olhar o campo antes de decidir). A pergunta de **usar um efeito** abre na
mesma janela da mesa de dois: a carta que pergunta ao lado, o custo numa linha à parte, o texto dela e as duas
respostas ("Pagar e usar" ou "Usar o efeito", e "Não usar"). Só quem foi atacado usa Counter (o manual
também deixa os outros usarem Evento [Counter]; por ora isso fica desligado).
**No celular**, os oponentes viram abas (com o Líder, a Vida e a mão de cada um), a mesa cabe na tela sem rolar, e
o registro, a carta (toque e segure, ou toque numa carta que não tem ação) e o descarte abrem em janelas.

**Animações e som:** a mesa usa as animações da mesa de dois (cartas e DON!! voando entre as zonas, a carta jogada
e o ataque no centro, o impacto no alvo, a faixa de troca de turno) e os mesmos sons e música. Tudo segue a opção
**Animações** das Configurações (completas, suaves ou desligadas), que também abre pelo botão de opções da própria
mesa, junto com os volumes: desligadas, a mesa muda na hora e nada se move.

O que ainda **não** tem: espectadores, replay, chat e avisos no celular na mesa online; reordenar a mão e
devolver um DON!! anexado arrastando; dar o valor de Counter a outra carta que não a atacada; e o bot com busca (os
bots são o bot simples, que completa a mesa mas joga mal).

## Estatísticas

No menu, **📈 Estatísticas** mostra vitórias por Líder, por matchup (Líder x Líder) e por carta, com filtros por
formato (Standard ou Extra Grand Battle, escolhido no menu antes da partida), fila (casual ou ranqueada), oponente
(bot ou jogador), ordem do turno, período, tier e "só as minhas partidas". Partidas bot x bot gravadas por versões
antigas ficam fora das estatísticas de pessoas (só pelo filtro `by=bot` da API).

Só entram **Standard e EGB puros**: as partidas no Livre, nas salas, treinos e torneios com spoilers e as que têm
alguma carta de spoiler num dos decks (a coleção ainda pode estar incompleta) são gravadas, com replay, mas ficam de
fora das estatísticas (`match_seats.listed = 0`) e do meta dos torneios.

- **Coleta confiável:** no fim da partida o navegador envia o replay (seed, listas e ações). O servidor refaz a
  partida com o motor e só grava o que a simulação confirma; um replay que não confere é recusado (422). Assim, a
  mão inicial, as cartas compradas e jogadas e o vencedor nunca vêm do navegador.
- **Modelo de dados** (`apps/server/src/db.ts`): `matches` guarda a partida e o replay (permite recalcular tudo);
  `match_seats` é a tabela de fatos, uma linha por lado com todas as dimensões dos filtros (formato, fila, quem
  controla cada lado, Líderes, tier na hora da partida, quem começou, mulligan, vitória); `match_cards` tem, por
  carta do deck, as cópias, quantas estavam na mão mantida, quantas passaram pela mão e quantas vezes foi jogada;
  `deck_lists` guarda cada lista exata (hash), já que o deck salvo pode mudar depois; `players` tem o perfil de
  cada navegador e a recompensa.
- **Inspirado no Duels.ink:** resumo do meta em frases (mais jogado, melhor taxa entre Líderes com amostra suficiente,
  muito jogados mas perdendo, vantagem de quem começa), aba **Tendência** (participação semanal de cada Líder, quem
  sobe e quem cai), matriz de matchups com o espelho na diagonal (taxa de quem começou) e um **mínimo de partidas**
  para uma linha aparecer (como o mínimo de exibição deles).
- **Cartas:** vitórias com a carta no deck, o **lift** (vitórias com a carta no deck menos as do Líder em geral), na mão inicial, comprada, não comprada e jogada, e o "Δ comprada"
  (vitórias quando comprada menos quando não comprada), que mostra se a carta ajuda quando aparece.
- **Tiers e recompensa:** cada jogador tem uma recompensa em Beries; o tier é a faixa em que ela está
  (`apps/server/src/stats/catalog.ts`: East Blue até ฿ 5.000, Paradise até ฿ 20.000, Novo Mundo, Supernova,
  Shichibukai e Yonkou). Na ranqueada a recompensa sobe e desce no estilo Elo (vencer quem vale mais rende mais).
  O tier gravado é o da hora da partida. Partidas enviadas pelo navegador são sempre casuais; as online são gravadas
  pelo próprio servidor de partidas (modo `online`), o único que grava a ranqueada.
- O jogador é a conta Google ou, sem login, o navegador (o mesmo código de dono dos decks). O nome do cartaz de
  "WANTED" é o nome público e pode ser trocado na tela de estatísticas (o nome da conta Google não aparece para os outros).

### Perfil público

Cada jogador tem uma página pública aberta por link, **`/?perfil=<id>`** (o botão **👤 Meu perfil público**, embaixo do
cartaz das Estatísticas, abre a sua e **🔗 Copiar link** copia o endereço). A página mostra:

- o cartaz **WANTED** com o nome público, a recompensa, o tier, as partidas ranqueadas e desde quando a pessoa joga;
- os **Líderes mais jogados** (partidas e taxa de vitória) e o total de partidas e vitórias;
- as **10 partidas mais recentes**: o Líder de cada lado, o resultado, a fila, o formato, a data e, na ranqueada, quanto a
  recompensa subiu ou desceu, com o botão **▶ Replay** quando o replay é público;
- os **decks** que o jogador escolheu mostrar (até 6), com as partidas e a taxa de vitória de cada um e o botão
  **Abrir no construtor**, que abre uma cópia sem salvar nada.

O dono escolhe o que aparece no painel **O que aparece no seu perfil**, que só ele vê na própria página, e a mudança
vale na hora:

- **Perfil visível**: desligado, o link responde como se o perfil não existisse (só o dono ainda vê a página).
- **Líderes mais jogados** e **Partidas recentes**: cada seção pode ser escondida.
- **Replays das partidas** (desligado no começo): o replay mostra a mão e o deck dos dois lados. Contra o bot, basta o
  dono liberar. Contra outra pessoa, o replay só abre se ela também liberar os replays dela num perfil visível.
- **Decks no perfil**: só os decks do próprio jogador.

O que nunca aparece: o nome e o perfil do oponente (só o Líder dele e se era bot ou pessoa) e as partidas de torneios que
ainda não terminaram (as listas de um torneio só se abrem no fim).

### Meta global (TCG Matchmaking)

Com `GLOBAL_STATS_API_KEY` configurada, a tela de Estatísticas ganha o escopo **🌍 Global**: as filas ranqueadas do
**TCG Matchmaking** (a ranqueada por Discord do OPTCGSim, a maior fonte de partidas online do jogo), publicadas
pela **OPTCG Logpose API** do Matheus (`https://optcg-api.vercel.app/docs`). É aberto a todo mundo, sem plano.

- **Filtros no lugar do nome das filas:** a API chama as filas de "LW Standard 1Billion", "OP17" etc.; a tela mostra
  três escolhas e monta o nome a partir delas (`apps/web/src/globalQueues.ts`). **Período:** últimos 7 dias (as filas
  "LW", Last Week, uma janela móvel), a temporada (OP17, o total acumulado) ou a fila especial; **formato:** Standard ou
  Extra Grand Battle (o Extra Regulation deles); **recompensa dos jogadores:** todos, 1 bilhão+ ou 2 bilhões+ (o
  rating de lá). Só aparecem as opções que existem para o resto da escolha, e uma combinação que não existe cai na
  mais próxima.
- **Abas:** **Líderes** (com a posição por partidas e a seta de subiu/desceu, mais a variação da taxa de vitória),
  **Por Líder** (como o "By leader" do OPlay: escolha com busca, arte, números principais e os matchups em artes, com
  as vitórias começando e como segundo, o espelho e a contagem de favoráveis, equilibrados e desfavoráveis; clicar
  num adversário abre a página dele), **Matchups**, **Tendência** e **Comparar** (o mesmo Líder aqui e lá,
  participação e vitórias, com a diferença em pontos). "Aqui" é o que quem pede vê (Geral, ou Pro com o plano), no
  formato equivalente da fila (Extra Regulation = EGB; a Special Queue não compara). Quem começou só é conhecido numa
  parte das partidas, então as contagens de primeiro e de segundo vêm separadas.
- **O navegador nunca fala com a API deles.** O servidor busca a cada `GLOBAL_STATS_SYNC` horas (padrão 6; a API
  entrega uma URL assinada de 1 h do JSON de cada fila, baixada na hora e nunca guardada), grava o último JSON de
  cada fila (`global_stats_queues`) e um resumo diário dos Líderes (`global_stats_history`), e as rotas
  `GET /api/stats/global` (Líderes, a matriz dos 10 mais jogados e a posição anterior), `/global/matchups?leader=`
  (os matchups de um Líder; a fila inteira teria milhares de pares), `/global/trend` e `/global/compare`
  (`apps/server/src/stats/global-routes.ts`) só leem o banco. Se `lastModified` não mudou, o JSON não é baixado de
  novo. Com a API fora do ar, a tela continua com o último instantâneo (a data aparece no rodapé).
- **Subiu/desceu:** a posição de hoje é comparada com o resumo de 7 dias antes; enquanto a fila não tem uma semana de
  coleta, com o resumo diferente mais recente (a data aparece acima da tabela). Resumos iguais ao atual (a API não
  mudou) não contam.
- **Tendência própria:** a API só tem a foto atual. Numa fila "LW", cada semana é o último resumo dela (a janela de
  7 dias); numa fila da temporada, as partidas da semana são a diferença entre o resumo do fim da semana e o do fim
  da anterior. Um admin força uma rodada do sync com `POST /api/admin/stats/global/sync`.
- A aba **Por Líder** existe também nas estatísticas daqui, com as mesmas artes e números, a quantidade de listas e
  um atalho para as cartas do Líder. Aqui, onde temos as listas de cada partida, ela ganha também **Cartas no deck**
  (a fração das partidas do Líder com a carta e as barras de 1 a 4 cópias), o **Deck médio** (as cartas mais usadas,
  com as cópias mais comuns, até 50) e os **Decks populares** (as listas mais jogadas, com vitórias, partidas e
  jogadores), cada um com **Abrir no construtor** (`GET /api/stats/decks?leader=`, `apps/server/src/stats/decks.ts`).
  Cada lista pesa pelas partidas que jogou. No Global essas partes não existem: o TCG Matchmaking não publica as listas.

## Multiplayer online

A tela inicial tem um card para cada modo: **Ranqueada**, **Partida rápida** (casual), **Sala privada** (criar uma
sala gera um código de 6 letras e um link `/?sala=CÓDIGO` para enviar a quem vai jogar), **Contra o bot** e
**Torneios**. Todos usam o **deck equipado** e o formato escolhidos no card do alto da tela (junto do **Jogar agora**,
que rola até os modos). Os cards têm a mesma estrutura e nenhum formulário: as opções da **Partida rápida** (Líder do
oponente), da **Sala privada** (cartas, mãos liberadas, entrar com um código) e do **bot** (oponente, cartas, quem
começa, nível e estilo) abrem numa janela depois do clique; o link de convite já abre a da sala privada. Quem recarrega
a página ou troca de aparelho encontra "Voltar à partida" no topo da mesma tela.

Os cards mostram ao vivo quantas partidas estão em andamento e quantas pessoas estão na fila de cada modo, e o
cabeçalho mostra quantas pessoas estão conectadas. Esses números vêm de `GET /api/online/stats` (só contagens, sem
nomes), que a tela inicial consulta a cada 10 s enquanto a aba está visível (como toda consulta periódica do app,
sem sobrepor pedidos e espaçando as tentativas quando o servidor não responde; `apps/web/src/poll.ts`). Essa consulta também é o sinal de
presença: quem fecha a tela inicial sai dos "conectados" depois de 30 s. Jogadores conectados a uma partida, quem
está na fila e os espectadores também contam.

**Enquanto o oponente não chega.** A janela "Procurando oponente" (fila casual e ranqueada) não prende mais o jogador:

- **Minimizar** (ou Esc, ou tocar fora) deixa só uma pílula com o tempo de busca, e o jogador segue pelo app. A busca
  continua nas telas de navegar: tela inicial, estatísticas, perfis, a lista de lições, torneios e as partidas para
  assistir (ao vivo e replays). Tocar na pílula reabre a janela. Na mesa (assistindo ou num replay) a pílula vira uma
  etiqueta com o tempo no canto da mesa, junto das outras, para não cobrir nada da partida.
- **Jogar contra o bot** enquanto espera: o botão da janela abre na hora um treino com o deck e o formato da fila, contra
  um deck pronto sorteado, no último nível e estilo de bot escolhidos. O card do bot na tela inicial também funciona na
  fila, com as opções de sempre. O treino roda no navegador (na fila não dá para transmitir) e não tira o jogador dela:
  quando o oponente chega, a partida contra ele abre no lugar do treino.
- **Partida encontrada** em qualquer uma dessas telas leva direto para a mesa, com um toque e, no celular, uma vibração.
- **Telas onde se joga ou se edita algo** (construtor de decks, lição, desafio do dia, Sandbox, Selado, Draft, Yonko,
  Administração) perguntam antes: "Sair da fila e abrir" ou "Continuar na fila". Na fila, os outros modos da tela
  inicial, menos o treino contra o bot, ficam desligados. Assim a partida que chega nunca tira o jogador do meio de outra coisa nem apaga um deck
  que ele estava editando.
- **Cartão de dicas**: gira a cada 9 s (ou pelo botão) entre dicas de regra, os Líderes mais jogados da semana e o
  histórico do jogador com o Líder do deck (vitórias contra outras pessoas, o melhor e o pior confronto, quando há
  partidas suficientes). Todo item tem imagem: cada dica de regra tem uma ilustração própria do GumGum Fight (cartas
  genéricas, sem arte da Bandai nem da Toei), o meta mostra os três Líderes com a arte e a fatia de cada um, e o
  histórico mostra a arte do Líder do jogador (no confronto, também a do oponente). Com as imagens desligadas, a arte
  dos Líderes vira a inicial na cor da carta.
- **Spoilers novos**: quando chegaram cartas de spoiler nos últimos 7 dias, o cartão alterna entre elas e o resto (um
  item sim, um não), da mais nova para a mais antiga, com a miniatura, o nome e "Chegou hoje / ontem / há N dias".
  Tocar na carta abre o texto ampliado, e o cartão espera enquanto ela está aberta. A data é a de quando a carta
  entrou no banco deste servidor (o site de spoilers não informa o dia da revelação); as cartas que já estavam no
  banco antes dessa data existir não aparecem, e a que vira oficial sai da lista.
- **Mão de teste** com o deck da fila: a mesma do construtor (sortear, mulligan, comprar e as chances), sem sair da busca.

A **sala privada** à espera do oponente ganhou o mesmo cartão de dicas e a mão de teste do deck com que a sala foi
aberta; a sala de torneio à espera, o cartão de dicas. Tudo respeita a opção **Animações**: com ela desligada, o cartão
só troca pelo botão e nada pulsa.

- **O servidor é a autoridade.** Ele guarda o estado completo e aplica as ações com o motor; cada jogador recebe só a
  própria visão (`packages/engine/src/view.ts`): mão do oponente, decks e Vida virada para baixo chegam como cartas
  escondidas, sem seed nem RNG. Os ids das cartas viram apelidos aleatórios por partida, porque os ids do motor seguem a
  ordem da lista do deck. Uma ação com uma carta fora de vista é recusada.
- **Pular uma etapa também conta algo.** As decisões que dependem de informação escondida abrem sempre para o dono,
  mesmo quando só há uma resposta: a etapa de Counter (sem Counter na mão), a carta que sai da Vida (sem [Trigger]),
  as perguntas "pagar X?" cujo custo lê a mão (sem carta que sirva) e as escolhas na mão ou no deck (sem carta válida).
  O oponente e o espectador veem a mesma decisão e o mesmo log nos dois casos, e o bot responde a elas depois de um
  tempo aleatório, para a pressa não contar o que ele tinha.
- **Embaralhamento:** as partidas online usam um RNG de 128 bits (sfc32) com seed do `crypto`. A seed de 32 bits das
  partidas locais poderia ser descoberta por força bruta a partir da mão inicial. Replays e estatísticas antigos não mudam.
- **Relógio:** cada jogador tem **17:30** na partida inteira (nas partidas de torneio também, por padrão; o organizador pode dar 18, 19 ou 20 min). O tempo só corre quando a ação ou a decisão (incluindo
  mulligan, Blocker, Counter e escolhas de efeitos) é daquele jogador. Sem tempo, ele perde. Se o jogador da vez ficar
  2 minutos desconectado, perde por abandono (nas partidas de torneio não: lá o Judge decide, veja
  **Oponente desconectado** em [Torneios](#torneios)).
- **Ranqueada:** só com login Google, só nos formatos oficiais (o All Blue não tem ranqueada) e só com decks sem
  cartas ⚙ (efeito ainda não automatizado). O pareamento junta recompensas parecidas e a faixa abre com o tempo de espera.
- **Sem desfazer, Auto ou pausa** no online. Chat da partida (mensagens curtas, com palavrões censurados no servidor, e
  emotes de uma lista fixa; em Configurações dá para esconder o que o oponente manda), revanche nas salas privadas e
  o replay completo para baixar no fim.
- **Voltar para a mesa:** no resumo do fim de qualquer partida, o botão leva de volta à mesa como ela terminou, com a
  mão do oponente, as cartas da Vida e a próxima carta de cada deck viradas para cima (quando a partida as revela);
  tocar numa carta abre ela ampliada, e o botão **Ver o resultado** (no lugar do "Encerrar turno") reabre o resumo.
- **Decklist do oponente:** no resumo do fim de qualquer partida (bot ou online; em replays e para quem assiste, um
  botão por jogador), um botão abre a lista completa do deck adversário como imagem (a mesma peça das decklists do kit de divulgação dos
  torneios, 1080×1350) para baixar e compartilhar, e em texto para copiar e importar no construtor de decks. **Nas partidas
  de torneio, não:** o fim da partida não revela a mão nem o deck do oponente, o botão não aparece e o replay não sai da
  sala; as listas (e os replays, na página do torneio) só se abrem quando o torneio termina.
- **Proteção contra abuso:** abrir salas não exige login, então há tetos: salas ativas no servidor
  (`ONLINE_MAX_ROOMS`), salas de treino contra o bot (`ONLINE_MAX_BOT_ROOMS`), e por IP (16 salas ou lugares na fila
  ao mesmo tempo e 60 criações a cada 10 min; `apps/server/src/online/lobby.ts`, `DEFAULT_LIMITS`). O Nginx dos scripts
  de deploy ainda limita `/api/` a 30 requisições/s por IP (rajada de 100) e 64 conexões simultâneas por IP.
- **Cache:** o torneio completo (`GET /api/tournaments/:id`, consultado a cada 5 s por jogador), as estatísticas e a
  lista de partidas para assistir (`GET /api/online/live`, a cada 5 s) ficam em cache no servidor, invalidado a cada
  mudança, e saem com `ETag` (o navegador recebe 304 quando nada mudou).
- **Espectadores:** o estado de cada jogada é calculado e serializado uma vez por visão e enviado como está a todos
  os espectadores com a mesma visão (fan-out compartilhado): 100 espectadores numa sala custam o mesmo que 1.
- **Transporte:** SSE (`EventSource`) do servidor para o navegador e POST para as ações. Funciona atrás do Nginx / Nginx
  Proxy Manager sem configuração extra (header `X-Accel-Buffering: no` e um `ping` a cada 20 s, abaixo do
  `proxy_read_timeout` de 60 s).
- **Deploy no meio de uma partida:** as salas ficam gravadas na tabela `live_matches` (seed, decks e ações). O processo
  novo refaz cada partida com o motor e os navegadores reconectam sozinhos; o tempo fora do ar não conta para ninguém.
- Código: `apps/server/src/online/` (`room.ts`: uma partida e o relógio; `lobby.ts`: salas, filas e gravação;
  `routes.ts`: rotas e SSE) e `apps/web/src/game/useOnlineGame.ts` (canal e ações).

### Amigos e convite direto

Com login Google, o item **Amigos** do menu abre a lista de amigos:

- **Adicionar:** cada conta tem um **código de amigo** de 8 letras e um link (`/?amigo=CÓDIGO`, botão **Copiar link**).
  Quem recebe o código digita em **Adicionar pelo código**; o outro lado vê o pedido em **Pedidos recebidos** e
  aceita ou recusa. Quem pediu pode cancelar, e qualquer um dos dois remove a amizade quando quiser. Se os dois
  pedirem, a amizade vale na hora. Até 200 amigos por conta e 30 pedidos por hora (o código não dá para ser varrido).
- **Quem está online:** cada amigo aparece como **Jogando** (numa partida online, num treino transmitido ou numa
  mesa do Yonko), **Online** (com o app aberto no menu ou na lista de amigos, numa sala de espera ou na fila) ou
  **Offline**. Só
  amigos aceitos veem o status, e nunca qual partida nem o código da sala. O nome mostrado é o apelido do jogador,
  nunca o da conta Google.
- **Foto:** cada amigo aparece com a foto em círculo, como a arte dos Líderes, com o aro na cor do status. É a foto
  que a pessoa enviou em "Trocar foto"; a do Google nunca vai para os amigos. Sem foto enviada, aparece a inicial do
  apelido numa cor de carta. O cartão do topo da folha mostra como os amigos veem você, e a linha do amigo traz
  também a recompensa dele.
- **Convidar escolhendo o formato:** **Convidar** abre a escolha do formato por cima da folha, sem mexer na lista
  de amigos: **1 contra 1** nas regras da Sala privada como estão escolhidas nela, em cada formato (Standard, Extra
  Grand Battle, All Blue) e no Livre, ou **Yonko · mesa de 4**. Cada grupo diz com qual deck você vai; o formato em
  que o deck equipado não vale fica apagado, com o motivo embaixo. Esc ou um toque fora fecha a escolha. O 1 contra 1 cria uma sala privada com o deck equipado, leva você para a sala de espera e avisa o amigo por
  notificação. Tocar no aviso (`/?convite=CÓDIGO`) abre o app e entra direto na sala com o deck equipado (com a
  confirmação do deck, se ela estiver ligada nas Configurações). Com o app aberto, o convite aparece como faixa na
  tela inicial, com **Entrar** e **Recusar**. O convite vale enquanto a sala espera (no máximo 30 min) e dá para
  repetir a cada 15 s.
- **Convite para o Yonko:** a opção **Yonko** abre uma mesa online com o deck e as regras da sua última mesa (ou
  usa a mesa em que você já espera) e avisa o amigo. Na sala de espera, o painel **Chamar amigos** lista os amigos
  com o status e um botão **Convidar** para cada um, sem sair da mesa: qualquer pessoa sentada chama os amigos dela,
  não só quem criou. Quem recebe toca no aviso (`/?yonko=CÓDIGO&convite=1`) ou em **Entrar** na faixa e senta direto
  na mesa com o deck do Yonko dele; lá dá para trocar o deck antes de marcar "Estou pronto". O convite vale enquanto
  a mesa espera com lugar vago.
- **Busca:** a partir de 6 amigos, a lista ganha o campo **Buscar amigo**, que filtra pelo apelido sem diferenciar
  maiúsculas nem acentos (Esc limpa a busca). O painel **Chamar amigos** da mesa do Yonko tem a mesma busca e rola
  por dentro, para a sala de espera não crescer com a lista.
- O item **Amigos** mostra quantos pedidos e convites estão esperando. Código: `apps/server/src/friends/` e
  `apps/web/src/components/Friends.tsx`.

### Modo espectador

No menu, **Assistir partidas** lista as partidas online em andamento (ranqueadas primeiro), atualizada a cada 5 s.
Qualquer pessoa assiste, com ou sem login. Salas privadas não aparecem na lista: para assisti-las é preciso o código
da sala. Jogadores e espectadores veem quantas pessoas estão assistindo (👁); na revanche de uma sala privada, os
espectadores seguem para a partida nova.

- **O que o espectador vê:** a visão pública da mesa (`viewFor` com `viewer = null`): campo, descarte, Vida virada para
  cima, cartas reveladas e o log público. Mãos, decks e Vida virada para baixo chegam escondidas. No computador, a mão
  de cada jogador aparece num **leque de cartas de verso** (nas bordas da tela na mesa lateral; em cima e embaixo, só a
  ponta, na mesa em pé): dá para ver quantas cartas cada um tem, nunca quais. Na mesa lateral as zonas ficam juntas,
  perto do meio, para as bordas ficarem com os leques.
- **Ver mãos (Streamer, Organizador e Admin, só em torneio e em sala privada liberada):** nas partidas de torneio e nas salas
  privadas em que quem criou marcou **Liberar as mãos para transmissão** (no card de Sala privada), a lista e a mesa
  têm o botão **Ver mãos**, que mostra as mãos dos dois jogadores (decks e Vida continuam escondidos): os leques de
  verso viram para a frente pelo botão **Ver mão** de cada jogador, ou clicando no leque. Assim um streamer
  combina uma partida entre dois amigos e transmite com as mãos. Os dois jogadores veem o aviso "📡 Mãos liberadas" na
  mesa, e a revanche mantém a escolha. Fora disso, ninguém vê a mão do oponente. O servidor confere o perfil da conta,
  a partida e recusa para quem está jogando a própria partida. Com as mãos, a mesa chega **atrasada** (ações, relógio, chat, emotes e resultado): o atraso é o que a conta escolhe em
  **Atraso das mãos**, logo abaixo da caixa **Ver as mãos** em **Assistir partidas** (1, 2, 3, 5 ou 10 min; padrão 3 min,
  **nunca menos de 1 min**; a troca vale para as partidas abertas dali em diante), para a partida poder ir para uma live sem o
  oponente ver a mão do outro pela transmissão; a mesa mostra o aviso "⏱ N min de atraso". Sem as mãos, ao vivo.
  Exceção: o organizador (ou um admin) pode marcar no torneio **Mãos ao vivo na transmissão**; nas partidas desse
  torneio vale o atraso escolhido pelo streamer, até **Sem atraso** (as mãos saem ao vivo). A decisão é do organizador: serve
  para eventos em que os jogadores não assistem à live durante a partida. Salas privadas continuam com o mínimo de 1 min.
- **Interagir assistindo:** quem assiste toca numa carta à vista para ampliá-la e ler o efeito (no computador, passar
  o mouse mostra a carta no painel lateral), abre o descarte dos dois jogadores e o histórico, e o botão **Balões** da
  faixa do espectador esconde ou mostra as mensagens e emotes dos jogadores só para si (lembrado no navegador).
- **Chat dos espectadores:** quem assiste conversa numa aba **Chat** do painel lateral (no celular, uma folha aberta
  pelo botão 💬 ao lado do histórico), com a conta das mensagens novas no botão e na aba. Qualquer espectador lê;
  para escrever é preciso entrar com a conta, e a mensagem sai com o nome do perfil e a mini logo do bando. **Os
  jogadores não veem essa conversa** (nem a conta que joga a partida aberta em outra aba, que também não escreve),
  para ninguém comentar a mão de um para o outro. As mensagens têm até 200 caracteres, com palavrões censurados e o
  mesmo ritmo do chat da partida; quem chega no meio recebe as 50 últimas, e na mesa atrasada (com as mãos) a conversa
  chega com o mesmo atraso da mesa. Nada fica gravado: a conversa é de cada partida e some com a sala.
- **Transmitir o treino contra o bot:** em **Contra o bot**, quem entrou com o Google pode marcar **Transmitir esta
  partida**. A partida roda no servidor, que joga pelo bot (decidindo só com a visão do bot), e aparece na lista para
  assistir. "Quem começa" e o [estilo do bot](#estilos-do-bot) valem como no treino local; a seed e o desfazer ficam só no treino no navegador. Entra nas
  estatísticas como partida contra o bot. Com a transmissão lotada (`ONLINE_MAX_BOT_ROOMS`), o treino roda no
  navegador, com um aviso na mesa. `ONLINE_BOT_ROOMS=off` tira a opção do menu e essas salas da lista.

### Perfis (Player, Streamer, Organizador, Admin, Dev)

Cada conta Google tem um perfil (coluna `users.role`): **Player** (padrão: joga e assiste sem ver as mãos),
**Streamer** (assiste vendo as mãos, com atraso, e troca a logo do playmat), **Organizador** (tudo do Streamer, e cria torneios e gerencia os que criou), **Admin** (tudo
isso, gerencia qualquer torneio, muda os perfis e vê os relatos de partidas em **Administração**, no menu) ou **Dev** (tudo do Admin e as
funções de desenvolvimento). Sem login, a pessoa assiste como Player.

O primeiro admin vem da variável `ADMIN_EMAILS`: quem entra com um desses e-mails (verificado pelo Google) vira Admin
no login (um Dev continua Dev). Em produção, crie a *Variable* `ADMIN_EMAILS` no GitHub (como a `GOOGLE_CLIENT_ID`);
o próximo deploy a grava em `shared/deploy.env`. Quem já estava logado precisa sair e entrar de novo. Um admin não
muda o próprio perfil, exceto para se promover a Dev.

Além do perfil, uma conta pode fazer parte do **Time** (interruptor na mesma tela, à parte do perfil e do plano de
apoio), que **só o Dev** liga ou desliga: quem é do Time entra na seção [Sala do Tempo](#sala-do-tempo), joga contra o
**Bot do Time** e envia correções das jogadas dele (veja [Bot do Time](#bot-do-time)).

### Funções de desenvolvimento (só Dev)

Para o público em geral o app esconde o que serve só ao desenvolvimento. Essas funções aparecem apenas para o perfil
**Dev**:

- A tela **Cobertura das cartas** (o endpoint `GET /api/coverage` continua público).
- **Opções de teste** no menu (seed do embaralhamento). Baixar e assistir a um replay é para todos (um jogador pode
  mandar o replay a um Dev ao relatar um problema).

## Análise da partida

Revisão depois do jogo, como a do chess.com. Em qualquer **replay terminado**, o botão **Analisar a partida** (na barra do
replay) faz o bot rever cada decisão de cada jogador que tinha escolha de verdade e comparar a jogada feita com a melhor
jogada que ele acha:

- **Só o que o jogador sabia**: cada decisão é avaliada sobre a visão de quem decidiu (`viewFor`), a mesma com que o bot
  joga. A mão e o deck do oponente ficam escondidos; do próprio deck, só a composição. Por isso a análise só roda em
  replay terminado: numa partida em andamento, a jogada sugerida contaria o que há na mão de quem joga.
- **Marcadores na linha do tempo**: a jogada que perdeu valor na avaliação do bot vira um marcador colorido na barra
  de busca, com a gravidade (**?!** imprecisão a partir de −1.500, **?** erro a partir de −4.000, **??** erro grave a
  partir de −10.000; 1.000 ≈ +1000 de poder num ataque). Um toque leva a mesa à decisão e abre o cartão com o tipo
  ("aqui havia letal", "Counter desperdiçado", "faltou bloquear", "atacar o Líder era melhor que o Personagem",
  "encerrou o turno com jogada melhor por fazer"…), o que foi jogado e a **jogada sugerida** (a linha do turno).
  ‹ e › pulam entre os marcadores.
- **Resumo**: a precisão de cada jogador (média das decisões; a melhor jogada vale 100%) e a contagem de erros graves,
  erros, imprecisões e letais perdidos, com a lista dos marcadores.
- A conta (uma ou duas buscas do bot por decisão) roda num Web Worker, com o progresso na barra e os marcadores
  aparecendo enquanto ela anda; dá para cancelar. Leva de alguns segundos a cerca de um minuto, conforme o tamanho da
  partida e o aparelho. Como a busca do bot tem um teto de tempo, aparelhos diferentes podem dar números um pouco
  diferentes.

Fases seguintes (análise guardada no servidor, precisão em "Minhas partidas", prévia da jogada sugerida na mesa):
[`docs/plano-analise-partida.md`](docs/plano-analise-partida.md).

## Estilos do bot

Em **Contra o bot**, o botão com o resumo ("Bot: Difícil · Controle") abre as **Opções do bot**: quem começa, o
**Nível** (Fácil, Normal, Difícil) e o **Estilo do bot**, salvo no navegador:

- **Equilibrado** (padrão): o bot de sempre, com os pesos ajustados em auto-jogo.
- **Agressivo**: vai na Vida do oponente. Defende pouco (não bloqueia nem na última Vida, guarda o Counter), aceita
  deixar Personagens expostos e prefere bater no Líder a tirar um Personagem médio.
- **Controle**: a mão e o campo são o recurso. Tira os Personagens do oponente antes de ir no Líder (mesmo com o
  oponente em 2 de Vida), guarda cartas e protege os próprios Personagens.
- **Conservador**: protege a própria Vida. Usa Counter com até 3 de Vida e bloqueia com 2, e evita deixar
  Personagens virados expostos.

O estilo vale nos três níveis: no Normal e no Difícil é uma camada de pesos sobre a avaliação do bot com busca
(`packages/engine/src/bot/personality.ts`, `PERSONALITY_WEIGHTS`); no Fácil muda os limiares do bot heurístico
(`SIMPLE_STYLES`). Vale também no treino transmitido (o servidor joga com o estilo escolhido). O **Bot do Time** não tem
estilo: o dele vem do perfil do deck. Cada estilo tem testes de posição que mostram a diferença
(`packages/engine/test/bot-personality.test.ts`).

## O bot deduz a sua mão

O bot nunca vê a sua mão, mas sabe o seu Líder. Nos níveis normal, difícil e Time, ele parte do **deck provável** desse
Líder, como um jogador que conhece o meta: as listas que as pessoas jogam com ele nas estatísticas dos últimos 60 dias
(com partidas de pelo menos 3 jogadores, e **sem as suas partidas**: nunca é a sua lista), senão o deck do meta ou o
deck pronto do mesmo Líder. Do deck provável ele tira o que você já mostrou (campo, lixo, Vida aberta, cartas
reveladas) e estima o que sobra na sua mão:

- **Ataque**: a chance de você ter o Counter que para o ataque sai do seu deck, e não de uma média. Contra um deck com
  pouco Counter, ele arrisca o ataque fatal; contra um cheio de +2000, prefere o K.O. Um Evento [Counter] só conta se o
  seu DON!! ativo paga, e uma carta revelada conta pelo que ela é.
- **Defesa**: se o seu deck tem [Rush] que cabe no seu DON!!, ele conta com mais um atacante no seu turno e guarda o
  [Blocker] ou o Counter quando esse ataque a mais seria fatal.

Funciona no treino no navegador (o menu busca o deck provável em `GET /api/bot/hand-guess?leader=`) e nas salas de bot
do servidor. Sem deck provável para o Líder, o bot joga como antes. Os detalhes e a medida contra a versão anterior estão
em [`docs/bot-tempo.md`, seção 13](docs/bot-tempo.md).

## Bot do Time

Um quarto nível do bot, **Time**, que mora na seção [Sala do Tempo](#sala-do-tempo) (porta **Treino**), para quem faz
parte do Time (e para o Dev); o "Contra o bot" da tela inicial fica com Fácil, Médio e Difícil. É o
bot `difícil` com mais relógio e, o que importa, com o **perfil do deck** que ele joga: os decks do meta global ficam em
`data/decks/meta/` (a lista, o guia em markdown e o perfil JSON que o bot lê; veja o
[README da pasta](data/decks/meta/README.md)) e aparecem no grupo "Decks do meta" do seletor. O perfil entra na
avaliação como valores (arquétipo, papel de cada carta, carta guardada até o DON!! certo, mulligan, a curva do deck e o
modelo de Counter por Líder adversário), nunca como regras. Duas escolhas do início da partida saem direto do perfil:
quem começa (`goFirst`; sem isso o bot joga em segundo) e o mulligan (`mulligan.needKeep`: só a carta-chave segura a
mão); e a carta descartada como custo de um efeito é a que vale menos na mão pelo perfil. Sem perfil, o deck joga
como o `difícil`. Os decks do meta hoje: Shanks verde, Xebec, Law, Luffy ST10, Saint Gunko, Spandam, Lim, Luffy
OP18, Franky, Ms. All Sunday, Buggy e Luffy OP16 (todos menos o Shanks com o guia escrito a partir das decisões
gravadas em torneios e revisado).

- **No servidor sempre que dá**: o treino no nível Time abre uma sala de bot no servidor (aparece em "Assistir");
  lotado, roda no navegador com o mesmo perfil.
- **Painel do treinador** na mesa: cada jogada do bot com a nota, os termos da avaliação que mais pesaram e as
  alternativas consideradas. Cada **passo** da jogada é um botão: um toque o marca como errado, e "o certo era" (uma
  das alternativas) e "por quê" são opcionais. As marcações vão montando o **relatório da partida** (texto em
  markdown, com prévia e "Copiar" no alto do painel).
- **Fim da partida**: o relatório com nota (1 a 5) e comentário opcionais. "Salvar e baixar o pacote" grava o
  relatório (e, por marcação, a visão exata do bot na jogada, refeita do replay, que é o que um teste de posição
  precisa) e baixa o **pacote para o Claude**: um markdown com o relatório, o guia e o perfil atuais do deck e o replay.
  Esse pacote, colado numa conversa com o Claude no repositório, faz o trabalho do agente sem a API.
- **Na seção "Sala do Tempo"** (menu, para o Time): a porta **Guias** mostra o guia de cada deck do meta; a porta
  **Relatórios** tem os **relatórios das partidas**: ver, copiar, baixar o pacote de um relatório ou de vários
  selecionados (o guia e o perfil de cada deck vão uma vez só) e marcar como usado (Dev); e a **Oficina** (só o Dev)
  tem o **placar do Bot do Time contra o Time** e a tabela dos decks do meta com o editor de guia e perfil (salvo no
  banco, por cima dos arquivos, e copiado para o repositório quando estiver pronto).
- **Placar contra o Time** (D18, na Oficina): vitórias e derrotas do Bot do Time contra quem é do Time nos últimos
  30 dias, no total, por deck do bot e por Líder de quem jogou, com a taxa do bot (sobre as partidas com vencedor, com
  o intervalo de 95%) e a nota média que o Time deu às partidas. Entram as partidas contra o Bot do Time no servidor,
  no navegador e nos torneios da Sala do Tempo. É a linha de base para medir o bot contra gente; a régua (D17) mede
  bot contra bot. Linhas com menos de 20 partidas decididas ficam apagadas: ali a taxa é só um indício.
- **Agente fora da partida** (`BOT_AGENT_API_KEY`): escreve o rascunho do perfil a partir do guia e compara as jogadas
  do bot numa partida com o guia (discrepâncias e o conceito genérico que falta). Na tela, os botões "Gerar perfil" e
  "Revisar a partida"; no terminal, `npm run bot:agent -w @gumgum/server -- profile <deck> | review <matchId>`. Sem a chave,
  `npm run bot:agent -w @gumgum/server -- trace <matchId|replay.json>` imprime só o traço da partida (turno a turno, por
  nome de carta) para revisar à mão ou colar numa conversa com o Claude: o mesmo trabalho, sem a API.
- **Medir por deck**: `npm run decisions -w @gumgum/server -- --leader OP17-039` (concordância do bot com as pessoas
  por Líder) e `npm run decisions:tune -w @gumgum/server -- --leader OP17-039 --profile op17-xebec` (ajusta os `weights`
  do perfil por imitação).

O plano completo, as telas e as fases estão em [`docs/plano-bot-time.md`](docs/plano-bot-time.md); os conceitos do bot,
em [`docs/bot-tempo.md`](docs/bot-tempo.md).

### Rotina do meta

O meta muda a cada semana, e os guias, as listas e os perfis do Bot do Time têm que acompanhar. A primeira parte
dessa rotina já existe: toda semana o servidor monta o **pacote do meta**, com o material de que um guia precisa.

- **Quando**: toda semana (padrão: segunda, 01h de Brasília; `META_PACK_WEEKDAY`, `META_PACK_HOUR`,
  `META_PACK_TZ`), olhando os sete dias anteriores. Se um torneio do Standard ainda está em andamento, a rotina espera ele encerrar. A geração roda num
  processo à parte, para não pesar nas partidas em andamento.
- **Quais Líderes**: os do **top 8** dos torneios públicos do Standard encerrados na semana. Sem torneio na semana, os
  **8 mais jogados e os 8 mais vitoriosos** do meta semanal (a fila semanal do Standard no TCG Matchmaking; sem ela,
  as partidas do site).
- **O que vem, por Líder**: o **dossiê** das decisões dos replays (quem começa, mulligan, curva por DON!!, ataques por
  Vida do oponente, ativações, Counter e bloqueio, Trigger, escolhas de alvo), a **lista média** (cada lista pesa
  pelas vitórias; entram as 50 cópias de mais peso), os **confrontos** no meta global e a **composição de Counter**
  de cada Líder (o que o perfil do bot usa para estimar a mão do oponente). Sem nome nem conta de jogador: só a
  colocação.
- **Onde fica**: no banco (os últimos 12 pacotes). `GET /api/meta-pack` lista e `GET /api/meta-pack/latest` devolve o
  mais novo, para o perfil Dev ou para quem manda a senha `META_PACK_TOKEN` no header `X-Meta-Pack-Token` (a senha só
  lê). `POST /api/meta-pack/run` gera o pacote na hora (só o Dev).
- **À mão**: `npm run meta:pack -w @gumgum/server -- [--id AAAA-MM-DD] [--days 7] [--out pacote.json] [--dry]`.

**Revisão dos guias** (só o perfil Dev). Um guia novo chega como **rascunho**, em `data/decks/meta/drafts/`
(`<id>.md`, o texto, e `<id>.json`, com os pontos a conferir), e o Time não o vê. Na **Oficina** da seção "Sala do
Tempo", o bloco **Rotina do meta** mostra o último pacote, o botão "Gerar o pacote agora" e os **guias para revisar**: o Dev
clica em **Revisar no guia**, lê o rascunho com a cara do guia publicado e responde cada ponto no capítulo de que ele
fala (os que não têm capítulo ficam no fim); escreve observações e marca como **revisado** na barra do pé da tela. As respostas ficam no banco e
saem por `GET /api/meta-guides?status=reviewed` (Dev ou a senha do pacote), para quem vai escrever a lista e o perfil
do bot. O guia é publicado quando sai de `drafts/` para `data/decks/meta/<id>.md`. O guia do Xebec foi o primeiro
a fazer esse caminho (rascunho em 02/12/2026, revisado em 03/12 e publicado pela rotina de 04/12).

**Medição de um deck no auto-jogo**: `npm run meta:bench -w @gumgum/server -- --deck op14-law --vs op17-xebec
[--profile none] [--games 80] [--ms 100] [--seed 100] [--cards cartas.json]`. Bot contra bot no nível Time, cada
semente jogada com cada lado começando; a mesma série com e sem o perfil (`--profile none`) diz se o perfil ajudou.

**Régua do bot** (D17, [`docs/plano-bot-competitivo.md`](docs/plano-bot-competitivo.md)): `npm run bot:regua -w
@gumgum/server -- --a <versão> --b <versão> [--decks id,id] [--games 1500] [--seed 100] [--jobs N] [--cards
cartas.json]`. Compara duas versões do bot (um nível, ou um json com nível, pesos, perfil e opções da busca) nos decks
do meta, em quartetos de partidas pareadas, com intervalo de 95% e parada antecipada; a busca para por um teto de
simulações, então a série repete em qualquer máquina. O resultado sai numa linha para o PR e em
[`docs/bot-regua-registro.md`](docs/bot-regua-registro.md). Como usar: [`docs/bot-tempo.md`](docs/bot-tempo.md),
"Como medir".

**Sessões agendadas** (ligadas em 03/12/2026; no desenho atual desde 04/12/2026): toda noite, às 02h de Brasília, uma
tarefa agendada acorda a sessão do **despachante**
([`docs/rotina-do-meta-despachante.md`](docs/rotina-do-meta-despachante.md)), que confere o que há para fazer e cria
uma sessão do Claude Code para cada parte de
[`docs/rotina-do-meta-sessao.md`](docs/rotina-do-meta-sessao.md): uma transforma o pacote novo em rascunhos de guia,
outra transforma os guias revisados em guia final, lista e perfil do bot, e a terceira transforma os relatórios das
partidas contra o Bot do Time (jogadas marcadas, nota, comentário) em mudanças medidas no perfil do deck, sempre por
PR. Os pacotes que já viraram
rascunho ficam em [`docs/rotina-do-meta-registro.md`](docs/rotina-do-meta-registro.md).

O desenho inteiro está em [`docs/plano-rotina-do-meta.md`](docs/plano-rotina-do-meta.md).

## Sala do Tempo

A casa do treino do Time: no menu, **Sala do Tempo** (só para quem tem a marca **Time**, que só o Dev dá ou tira em
Administração → Usuários, e para o próprio Dev; admin sem a marca não entra). É um saguão, uma sala branca a perder de
vista, com as portas da seção:

- **Treino**: jogar contra o [Bot do Time](#bot-do-time). Você escolhe o seu deck, o deck do meta do adversário (ou o
  sorteio entre eles), as regras (cartas lançadas, com a próxima coleção ou Livre) e quem começa.
- **Torneio simulado**: as salas abertas e "Novo torneio simulado" (abaixo).
- **Torneio expresso**: um torneio de treino só seu, pronto em um clique (abaixo).
- **Guias**: um cartão por deck do meta. O cartão abre o **guia visual**: a carta do Líder com o arquétipo e o resumo
  do plano, as cartas que seguram a mão inicial, o plano por DON!! do turno, a lista com a imagem de cada carta, a
  curva de custo e a composição de Counter, os confrontos com a arte de cada Líder adversário e os capítulos do guia
  com índice, e o botão "Treinar contra este deck".
- **Relatórios**: as partidas em que o Time marcou jogadas do bot, com o pacote para análise.
- **Oficina** (só o Dev): o placar do Bot do Time contra o Time, a [rotina do meta](#rotina-do-meta) (pacote, agenda,
  rascunhos para revisar) e o editor de guia e perfil de cada deck.

Só o Dev atualiza a seção; o Time lê, joga e marca as jogadas do bot. A seção segue o tema claro ou escuro do app e a
opção "Animações". O desenho e a fase que falta (os guias mais ricos) estão em
[`docs/plano-secao-sala-do-tempo.md`](docs/plano-secao-sala-do-tempo.md).

### Torneio simulado

Um **torneio simulado** para o Time treinar como num evento real (um Regional de 700 jogadores, por exemplo): na porta
**Torneio simulado** da seção, quem é do Time abre uma sala a partir de um **evento** (`data/chamber/<id>.json`: formato, tamanho,
rodadas e top cut sugeridos e a **distribuição dos Líderes**; veja o [README da pasta](data/chamber/README.md)). Só o Time
se inscreve; quem abriu gerencia e **gera e inicia cada rodada** no ritmo do grupo (sem relógio nem W.O. automático).

- **Ao começar**, as vagas que o Time não ocupou são preenchidas por **jogadores virtuais** sorteados pela distribuição do
  evento, cada um com o deck que o bot joga por aquele Líder (o deck do meta com guia e perfil, quando há; senão um deck
  pronto com o Líder) e uma força sorteada. Basta um humano.
- **O suíço pareia todos juntos**: quem vai bem cai contra os decks que também vão bem, como no evento. Humano x humano
  joga na sala de torneio de sempre; **humano x virtual joga contra o Bot do Time** com o deck do virtual (o resultado
  entra na série sozinho; a partida conta nas estatísticas como partida contra o bot); mesa só de virtuais é decidida no
  sorteio (confronto dos Líderes pela matriz do evento e diferença de força), sem jogo.
- A página do torneio mostra a distribuição com o deck de cada Líder, quantos virtuais há de cada um, só as mesas com
  humano (e quantas foram decididas no sorteio), a classificação do evento inteiro (os 32 primeiros, o Time, seus
  oponentes e vizinhos) e, em "Sua partida", o Líder e a campanha do virtual da vez. Top cut e kit de divulgação valem.
- O torneio simulado fica fora do painel do meta e da lista de torneios: as salas aparecem só na seção. Precisa do
  treino contra o bot do servidor ligado (`ONLINE_BOT_ROOMS`).

O desenho e os limites estão em [`docs/plano-sala-do-tempo.md`](docs/plano-sala-do-tempo.md).

### Torneio expresso

Um torneio simulado de uma pessoa só, que o servidor monta e toca sozinho. Na porta **Torneio expresso** você escolhe o
**seu deck** e o **número de rodadas** (de 2 a 7) e clica em "Começar o torneio".

- **O campo é o meta do momento**: os adversários são jogadores virtuais com os decks do meta (`data/decks/meta`), na
  proporção do último pacote do [meta](#rotina-do-meta) (a presença de cada Líder no meta global; sem ela, no meta
  semanal; sem ela, no top 8 dos torneios da semana; sem pacote, partes iguais). A tela mostra a fração de cada deck
  antes de começar.
- **O tamanho segue as rodadas**: 2 rodadas são 4 jogadores, 3 são 8, até 7 rodadas com 128. Standard com as cartas
  lançadas (a próxima coleção só entra se algum deck do meta depender dela), suíço em melhor de 1, sem top cut.
- **Uma mesa atrás da outra**: você joga contra o Bot do Time com o deck do virtual da vez; ao terminar, a rodada
  seguinte já está pronta, pareada pela campanha de cada um (quem vai bem cai contra quem vai bem). As mesas só de
  virtuais são decididas no sorteio, com a taxa de vitória entre os Líderes do pacote.
- **No fim**, o placar e a sua colocação ficam em destaque, e o torneio entra no histórico (os 20 últimos). "Ver o
  evento" abre a classificação e as mesas.
- Um torneio expresso por vez em cada conta. "Abandonar" encerra o evento. Precisa do treino contra o bot do servidor
  ligado (`ONLINE_BOT_ROOMS`), e fica fora do painel do meta e das listas de torneios.

## Torneios


Em **Torneios** (no menu), contas com perfil **Organizador** ou **Admin** criam torneios; qualquer conta Google se
inscreve (no [torneio com ingresso](#torneio-com-ingresso-shopify), só quem tem ingresso; no
[torneio privado](#torneio-privado), só quem recebeu o convite). O organizador que criou o
torneio gerencia o dele; um Admin gerencia qualquer um.

- **Criação:** nome, descrição e regras, formato (Standard, Extra Grand Battle, All Blue ou Livre) e se aceita spoilers (veja
  [Formatos](#formatos); o Livre sempre aceita), estrutura, limite de jogadores e
  início previsto. Dá para editar tudo enquanto as inscrições estão abertas.
- **Check-in, início automático e W.O. por ausência** (torneios com data de início; os três vêm ligados por padrão
  ao criar, com 5 minutos de tolerância):
  - O **check-in** abre 30 minutos antes do início, na página do torneio e num atalho no alto da tela inicial, para
    quem está inscrito.
  - Na hora marcada o torneio **começa sozinho**: a rodada 1 é sorteada entre todos os inscritos e a sala de cada mesa
    fica pronta para os dois jogadores (o atalho da tela inicial vira **Entrar na sala**). O organizador ainda pode
    começar antes à mão.
  - Com o início automático, **as rodadas seguintes também saem sozinhas**: assim que todas as partidas de uma rodada
    têm resultado, a próxima rodada (o suíço, o top cut, a próxima fase da chave ou o encerramento) é gerada e já
    iniciada. Ela fica à espera se houver **relatos não resolvidos**, **chamados de Judge abertos** ou **warnings à
    espera da decisão do organizador**: o organizador e os Judges são avisados uma vez, e o torneio segue sozinho
    quando tudo for resolvido (ou o organizador gera a rodada à mão).
  - Em cada rodada, cada jogador tem a **tolerância escolhida pelo organizador** (1 a 60 minutos; padrão 5) para
    entrar na sala. Quem não entra **perde a partida por W.O.**; na **segunda derrota por ausência** no torneio, sai
    dele. Se nenhum dos dois entra, **os dois perdem** (W.O. duplo: na chave, a mesa seguinte fica com bye). Na
    rodada 1, o check-in feito antes já vale como presença para o relógio. Depois do primeiro jogo de uma série a
    tolerância não corre mais (o organizador lança o placar, se precisar). Quem ficou esperando na sala vê o fim da
    partida ali mesmo, com a vitória: a sala fecha sozinha.
  - Durante o torneio, a tela inicial mostra a sua partida da rodada (mesa, oponente e prazo) com o atalho para a
    sala, ou avisa que você espera a próxima rodada.
- **Não há empate** (como no One Piece TCG): toda partida tem um vencedor.
- **Tempo:** cada jogador tem 17min30s por jogo (o organizador pode trocar por 18, 19 ou 20 minutos no formulário do
  torneio, em "Regras da mesa", e também no modelo do torneio da semana da liga), que só corre na vez dele, e quem
  zera o tempo perde. Cada jogo de uma melhor de N começa com o tempo cheio. Por isso as
  regras oficiais de tempo esgotado (turnos extras e o desempate por Vida, cartas no deck, Personagens e última
  Vida comprada) não se aplicam aqui.
- **Estruturas:**
  - **Suíço:** todos jogam todas as rodadas, contra quem tem a mesma pontuação e sem repetir confrontos. Vitória vale
    3 pontos, e o bye (número ímpar de jogadores) conta como vitória e vai para o último colocado que ainda não teve
    um. Desempates na ordem das regras oficiais da Bandai: OMW (% de vitórias dos oponentes, mínimo de 33% por
    oponente), OOMW (média do OMW dos oponentes) e sorteio (a ordem sorteada no início do torneio). O número de rodadas é escolhido pelo
    organizador ou, em branco, calculado no início (⌈log₂ jogadores⌉). As partidas do suíço são jogo único ou melhor
    de 3.
  - **Top cut (opcional, no suíço):** depois da última rodada, os melhores colocados (Top 2 a Top 64; quem desistiu
    fica de fora) vão para uma eliminação simples semeada pela classificação (1º x último do corte, e o 1º e o 2º só
    se cruzam na final).
  - **Eliminação simples:** chave sorteada no início, do tamanho da próxima potência de 2; as vagas que sobram viram
    byes para os primeiros cabeças de chave. No [torneio privado](#torneio-privado), o organizador pode montar a
    chave da primeira rodada à mão no lugar do sorteio.
- **Melhor de 3 / melhor de 5 na eliminatória:** o organizador escolhe a partir de qual fase (toda a eliminatória,
  rodada de 32, oitavas, quartas, semifinal ou final) as partidas passam a ser melhor de 3 e melhor de 5. Ex.: melhor
  de 3 a partir das quartas e melhor de 5 na final.
- **Inscrição:** com um deck válido no formato (e sem spoilers, salvo nos torneios que aceitam spoilers, e aí só da próxima coleção a ser lançada; no Livre, todos). A lista fica **congelada** na inscrição (mudar o deck depois não muda
  o do torneio; inscreva-o de novo para trocar, só enquanto as inscrições estão abertas: depois que o torneio começa,
  ninguém troca nem o deck nem a lista). Enquanto as inscrições estão abertas, os outros jogadores **não veem** qual
  deck cada um inscreveu (só o organizador, um Admin e o próprio jogador); quando o torneio começa, o Líder de cada um
  aparece para todos. As listas completas ficam visíveis para o organizador e, quando o torneio termina, para todos.
- **Partidas:** cada jogador clica em **Jogar partida** na página do torneio; quem entra primeiro espera o oponente
  na sala online (fila `tournament`, com relógio e regras das partidas online). Numa melhor de N, cada jogo é uma
  sala: o placar da série soma sozinho, quem perdeu um jogo começa o seguinte e a tela de fim de jogo tem o botão do
  próximo jogo. A partida aparece em **Assistir partidas** com o nome do torneio e a fase. Cada jogo entra nas
  estatísticas na fila **Torneio**.
- **Dois torneios ao mesmo tempo:** dá para se inscrever em mais de um torneio e **jogar uma mesa de cada ao mesmo
  tempo**, uma em cada aba ou aparelho (uma no computador e outra no celular, por exemplo). A tela inicial mostra um
  atalho para cada torneio em jogo. Cada mesa segue com as regras de sempre, sem desconto por estar em duas: o
  relógio de cada uma corre na sua vez, a ausência por inatividade (mais abaixo) conta em cada mesa (5 minutos sem
  mexer em nada na própria vez) e a mesa que perde a conexão avisa o oponente de lá. A mesa que está fora da tela
  manda o aviso de "sua vez" para quem ligou as notificações. Fora dos torneios continua **uma partida por vez**:
  quem está numa partida de torneio não entra na fila, em sala privada nem no treino transmitido, e quem está numa
  dessas só abre a mesa do torneio quando ela acabar.
- **Chat do torneio:** o **🏟 Lobby do torneio** (na página do torneio) tem um chat para o torneio inteiro, ao lado das
  mesas (no celular, uma barra embaixo com a última mensagem e a contagem das que chegaram com ele fechado). **Qualquer
  pessoa lê** (no torneio com ingresso, quem pode abrir o lobby); **escrevem** os inscritos (mesmo quem já foi eliminado), os Judges e o organizador, que aparecem com o
  papel ao lado do nome. As mensagens têm até 240 caracteres, com palavrões censurados e o mesmo ritmo do chat da
  partida (uma a cada 1,5 s, 10 por minuto). Quem escreveu **apaga** a própria mensagem; o Judge e o organizador
  apagam qualquer uma. O chat aparece com as 100 últimas mensagens, aceita mensagens até **2 horas depois** do fim do
  torneio e depois fica só para leitura. A [Sala do Tempo](#sala-do-tempo) não tem chat.
- **Organização:** o organizador lança o placar de qualquer partida (W.O., queda de conexão, partida jogada fora do
  site), tira jogadores e avança: próxima rodada do suíço, início do top cut, próxima fase da chave e, depois da
  final, o encerramento. **Encerrar agora** termina antes. Lançar, trocar ou apagar um placar pede **confirmação**.
- **Lobby do Judge e do organizador:** um **filtro** acha as mesas pelo jogador (apelido, nome da conta ou e-mail; o
  nome e o e-mail são conferidos no servidor e não aparecem na tela) ou pela situação (falta jogador, não iniciada,
  em andamento, chamando o Judge, encerrada). Em cada mesa pendente, **Definir vencedor** lança o resultado sem jogo,
  com confirmação, mesmo com um dos jogadores (ou os dois) fora da sala; se quem perde não apareceu, a derrota pode
  ser por ausência (**Dar W.O. a …**), que conta para o limite de duas ausências. **Dar W.O. a todos os ausentes** faz
  isso de uma vez em todas as mesas (aqui o check-in da rodada 1 não vale como presença: só quem entrou na sala). Os
  dois também **entram na sala que só tem um jogador** e dão o W.O. de lá. Em qualquer caso a sala fecha sozinha e
  quem esperava vê o fim da partida, e quem deu cada W.O. fica nas ocorrências do torneio.
- **Ausência por inatividade:** numa partida de torneio, quem não mexe em nada na tela por **5 minutos** na própria
  vez (nem uma jogada, nem um toque) é marcado como **ausente**. Ele vê o aviso de que pode levar a derrota se
  demorar mais, com o botão **Estou aqui** (qualquer toque na tela já desfaz a ausência), e recebe uma notificação;
  o oponente é avisado de que ele está ausente e de que o Judge e o organizador foram chamados; e a mesa aparece no
  alto do lobby deles, que também são notificados. A partida não para (o relógio do ausente segue correndo): o Judge
  ou o organizador entra na sala e decide entre esperar e **aplicar a derrota** naquele jogo. O tempo é o de
  `TOURNAMENT_IDLE_SECONDS`.
- **Como a mesa terminou:** com a partida (a série) decidida, os dois jogadores e o Judge podem **voltar para a mesa**
  pelo resumo do fim e ver, de frente, a mão do oponente, as cartas da Vida e a próxima carta que cada um compraria
  (tocando numa carta, ela abre ampliada; o botão **Ver o resultado** reabre o resumo); o resto do deck e as listas
  continuam fechados até o torneio terminar. Dá para **voltar à sala** pelo lobby do torneio (botão na mesa) por até 1 hora
  depois do fim da partida.
- **Auditoria:** todo jogo disputado nas salas fica gravado com o replay. Em cada partida da aba Rodadas, **Jogos
  gravados** lista os jogos (inclusive os que não contaram no placar) e o organizador e os Judges podem
  **assistir ao replay** ou abrir as **📜 Jogadas** do jogo (o que cada jogador escolheu, veja abaixo); os dois jogadores
  também podem assistir ao replay, mas só quando o torneio termina (o replay traz as duas listas, e as
  listas ficam fechadas até o fim: no resumo do fim de cada jogo não há "Decklist do oponente" nem "Baixar replay"). Ao fim de qualquer partida (contra o bot, online, ranqueada ou de torneio), o jogador logado
  pode **relatar um bug** (botão ⚑ abaixo de "Baixar replay"): a carta, a interação que deu problema, o que deveria ter
  acontecido e se quer ser avisado da correção. O relato, com o replay, aparece na aba **Relatos** do torneio para o
  organizador e em **Administração → Relatos de partidas** para Admin e Dev, que o resolvem com uma nota; quem pediu o
  aviso recebe uma notificação.
- **Judge e organizador na mesa:** o organizador escolhe os Judges do torneio pelo apelido (sem Judge escolhido, ele
  mesmo faz o papel; Admin e Dev também podem). Para agir numa partida, entre pela página do torneio ou pelo lobby em
  **⚖ Entrar como Judge** (quem abrir a mesa pela lista "Ao vivo" ganha o mesmo botão na faixa do espectador). O
  painel do Judge, no canto da mesa, tem o guia **"O que posso fazer como Judge?"**:
  - **⏸ Pausar** congela a partida (relógio parado, nenhuma jogada aceita, o chat continua). Os jogadores também
    podem **⚖ Chamar o Judge**: escolhem com um toque o que aconteceu (uma carta não fez o que devia, escolhi e não
    aconteceu o esperado, a partida travou, dúvida de regra, problema com o oponente), tocam na linha
    do histórico da jogada do problema e, se quiserem, escrevem uma frase. O Judge e o organizador recebem a
    notificação, e o chamado aparece no topo do painel do Judge com **📜 Ver a jogada** (a lista abre na jogada
    apontada, em destaque).
  - **📜 Jogadas e escolhas** (não pausa a partida): cada jogada, da mais recente para a mais antiga, com a pergunta
    que estava aberta, o efeito que a abriu, as opções que havia (✔ no que o jogador escolheu), as cartas vistas e o que
    aconteceu depois, inclusive as cartas escondidas. Uma escolha que não gerou nenhuma linha no histórico fica
    marcada. Serve para saber se o problema foi do app ou do jogador (ex.: o efeito pedia um Personagem de 4000 do
    descarte: o Perospero estava entre as opções? Ele foi o escolhido? Ele voltou ao campo?). Há filtro por carta ou
    jogador e "Só escolhas e respostas". Depois do jogo, o mesmo vale em **📜 Jogadas**, em Jogos gravados.
  - **🛠 Modo manual** (pausa a partida; os jogadores não confirmam nada e cada correção pede o motivo, que vai para
    as Ocorrências do torneio). **Não há desfazer:** jogada feita não volta (o Judge não refaz a partida para antes de
    uma jogada, e "cliquei errado" não é mais um motivo de chamado).
    - **No lugar do jogador:** responde a pergunta aberta (escolher os alvos, bloquear ou não, usar ou não Counter,
      sim/não, uma opção, a carta da Vida, concluir um efeito manual) ou encerra o turno, quando o app travou ou não
      ofereceu a opção certa. A resposta fica marcada nas jogadas como dada pelo Judge.
    - **Corrigir a mesa** pelo lado de cada jogador: comprar, embaralhar, mover uma carta entre as zonas, K.O., virar e
      desvirar, ±1000 de poder e DON!!.
  - **▶ Retomar** libera a partida (e sai do modo manual): o Judge fecha o chamado escolhendo o desfecho, sem precisar
    escrever (sem problema no app / erro do app, com ou sem correção na mesa / dúvida de regra / conduta /
    desconexão / outro, este com o relato). Depois de corrigir a mesa, "erro do app" já vem marcado. **Erro do app abre sozinho um chamado de ajuste da plataforma** em Administração → Relatos de
    partidas (e na aba Relatos do torneio) assim que o jogo termina, com o replay, a jogada apontada, o relato do
    jogador e o que o Judge fez. **Warnings** valem o torneio
    inteiro; só o organizador elimina. Tudo fica na aba **Ocorrências** do torneio.
- **Oponente desconectado:** numa partida de torneio não existe mais a derrota automática com 2 minutos fora. Se um
  jogador desconecta e **não volta em 30 segundos**, quem ficou na mesa vê o aviso com o botão **⚖ Chamar o Judge** (a
  partida pausa e o Judge é avisado de quem saiu). No painel do Judge aparece há quanto tempo o jogador está fora, e é
  ele (ou o organizador) quem decide: **esperar** a volta (com a partida pausada, o relógio do jogador fica parado) ou
  **Aplicar derrota**, que encerra aquele jogo a favor de quem ficou (numa série melhor de 3, vale o jogo, não a série).
  A derrota só pode ser aplicada enquanto o jogador segue desconectado, fica nas Ocorrências e ele é avisado. Ao criar
  ou editar o torneio, o organizador escolhe em **Jogador desconectado no meio da partida** entre **Só o Judge ou o
  organizador decide** (o padrão) e uma **derrota automática** com 2, 3, 5, 10 ou 15 minutos fora na própria vez; com
  o tempo marcado, o aviso e a decisão do Judge continuam valendo antes dele. A [Sala do Tempo](#sala-do-tempo), que é
  contra o bot, segue com os 2 minutos.
- **Derrota por decisão do Judge:** no painel do Judge, **🏳 Derrota: {jogador}** encerra o jogo em andamento a favor
  do oponente (uma penalidade, conduta, o que o Judge decidir), com o jogador conectado ou não. O Judge e o organizador
  podem aplicar; o **motivo é obrigatório** e não há desfazer. Numa série (melhor de 3 ou de 5), o Judge escolhe se
  vale **só este jogo** (game loss: a série segue) ou **a partida inteira** (match loss: a série fecha na hora a favor
  do oponente, com os jogos que faltavam para ele). Fica registrada nas **Ocorrências** do torneio (quem decidiu, com
  que papel, a quem, se foi o jogo ou a partida, em qual jogo e o motivo), fecha o chamado aberto, aparece no histórico
  e no replay da partida ("Fulano (Judge) aplicou a derrota a Beltrano") e o jogador recebe o aviso com o motivo.
- **Correção de resultados:** um placar lançado errado pode ser corrigido em qualquer rodada, inclusive passadas (a
  classificação é recalculada). Na chave, corrigir quem venceu troca o jogador da partida seguinte, desde que ela
  ainda não tenha começado (senão, corrija ou zere antes a partida seguinte). Resultados do suíço não mudam depois
  que o top cut começa, porque ele foi semeado por eles.
- **Meta dos torneios:** a aba **Meta** da lista de torneios é um painel público com os torneios encerrados
  (filtro por formato e período): totais, último torneio com o campeão, próximos torneios, Líderes em destaque
  (taxa de vitória, inscrições e títulos), distribuição do meta, ranking de jogadores e torneios recentes
  (`GET /api/tournaments/meta?format=&days=`, em `apps/server/src/tournaments/meta.ts`). Usa só o que a página de
  cada torneio já mostra depois do fim; as vitórias contam séries, sem bye, derrota dupla e espelho.
- **Desistência:** o jogador (ou o organizador) pode tirá-lo do torneio; a partida pendente dele na rodada atual vai
  para o oponente e ele não é mais pareado.

### Torneio privado

Quem cria um torneio (Organizador ou Admin) pode marcar **Torneio
privado** no formulário, na parte "Acesso". É para treinos de equipe, eventos de loja fechados e torneios entre amigos.
Ele substitui o antigo "torneio do time" (Torneio da Tripulação), que só o admin marcava.

- **Quem vê:** só quem aceitou o convite, quem está inscrito, os Judges e o organizador (e quem administra o site).
  Para qualquer outra pessoa, com ou sem login, o torneio não existe: não aparece na lista de torneios, no meta, na
  tela Assistir nem no perfil público dos jogadores, e o endereço dele responde "Torneio não encontrado".
- **Convite:** na página do torneio, o organizador tem o painel **Convite**, com o link para copiar (o mesmo vai no
  texto de "Compartilhar no WhatsApp"). Quem abre o link **logado** entra na lista de convidados, passa a ver o torneio
  e pode se inscrever; sem login, a página pede a conta Google primeiro.
- **Link novo:** "Gerar link novo" troca o link. O antigo para de funcionar; quem já tinha aceitado continua no torneio.
- **Remover pessoas:** cada pessoa da lista tem o botão "Remover". Ela deixa de ver o torneio e, com as inscrições
  abertas, a inscrição é cancelada. Com o torneio em andamento, quem está jogando sai pela lista de inscritos ("Tirar").
- **Partidas:** as mesas não entram na lista Assistir (quem tem o convite assiste pela página do torneio) e as
  partidas **não contam nas estatísticas**, como as do Livre.
- **Chave montada pelo organizador:** na **eliminação simples**, o organizador pode ditar a primeira rodada no lugar
  do sorteio. Com as inscrições abertas e pelo menos 2 inscritos, o painel **Chave da primeira rodada** (em
  "Organização") tem o botão "Montar a chave": a chave aparece em árvore (ver "Chave em árvore", abaixo) e dois toques
  trocam duas vagas de lugar, jogador com jogador ou jogador com bye. Assim ele decide quem enfrenta quem, quem fica
  de bye e a ordem das mesas (os vencedores das mesas 1 e 2 se enfrentam na fase seguinte, os das mesas 3 e 4 também,
  e assim por diante). Cada vaga tem o número do cabeça de chave dela (1 x 8, 4 x 5, 2 x 7, 3 x 6…); a opção **Duas
  chaves** dá a cada lado a sua numeração (1º a 4º de cada chave, por exemplo, para os classificados de duas etapas
  que só se encontram na final).
  "Embaralhar" sorteia os jogadores entre as vagas; "Voltar ao sorteio" desfaz a chave montada. Se alguém se
  inscrever ou sair depois de a chave ser salva, ela é ajustada sem sorteio (quem chega ocupa um bye ou a última mesa;
  a vaga de quem saiu vira bye) e o painel avisa para o organizador conferir antes de começar. Antes do início só o
  organizador vê a chave; depois, a primeira rodada mostra a todos que ela foi montada por ele. Nos torneios
  públicos e no suíço a chave é sempre sorteada.
- **Ligas:** são públicas, então um torneio privado não entra em liga, e um torneio que já está numa liga não pode
  ficar privado.

Na eliminatória (eliminação simples ou top cut), em qualquer torneio:

- **Chave em árvore:** a aba Rodadas mostra a chave desenhada acima da lista por fase: metade das mesas de cada lado
  e a final no centro (no celular, as fases em fila, rolando para o lado). As vagas se preenchem conforme as mesas
  acabam ("Vencedor da mesa N" onde ainda falta), com o placar da série, o campeão e, onde há, o número do cabeça de
  chave ao lado do nome. Tocar numa mesa abre a fase dela na lista; "Ocultar a chave" a recolhe. A árvore começa na
  fase de até 64 vagas (numa chave maior, as fases anteriores ficam só na lista).
- **Disputa de 3º lugar** (opção do formulário, quando há semifinais): quem perde a semifinal joga pelo 3º lugar na
  rodada da final, com a mesma série dela. Quem saiu do torneio ou perdeu por derrota dupla não disputa (o outro fica
  em 3º). A rodada só fecha com as duas partidas.
- **Cabeça de chave mais alto escolhe quem começa** (opção do formulário): no jogo 1 de cada partida da eliminatória
  não há sorteio; o cabeça de chave de menor número escolhe se joga primeiro ou segundo. No top cut o número é a
  colocação no suíço; na eliminação simples, a vaga na chave (sorteada ou montada). Com números iguais (um de cada
  lado, em "Duas chaves") vale o sorteio. Nos jogos seguintes da série começa quem perdeu o anterior, como sempre.
- **Torneios antigos:** continuam públicos e abrem como antes. Os que eram "Torneio da Tripulação" guardam o selo ⚓.
  A inscrição antecipada de 48 h dos Almirantes deixou de existir. O prêmio anunciado e a loja patrocinadora seguem
  no formulário, na parte "Prêmio e loja", só para o admin.

### Torneio com ingresso (Shopify)

O organizador pode marcar **Exigir ingresso para se inscrever** ao criar ou editar o torneio. Aí a **inscrição** e o
**lobby** (as mesas e o chat) ficam só para quem tem ingresso ou está na lista de convidados, além dos Judges e do
organizador; a página do torneio (inscritos, rodadas, classificação) continua aberta a todos, com o selo
**🎟 Com ingresso** na lista. O ingresso é um produto da **loja Shopify do organizador**: o site não vende nada nem tem
acesso à loja, só recebe o aviso de pedido pago que ela manda.

**Para o jogador**, na página do torneio:

- **Comprar ingresso** abre o checkout da loja com o ingresso no carrinho. O link leva a conta de quem está logado, e
  o ingresso cai nela assim que o pagamento é confirmado (a página avisa sozinha; Pix e boleto podem levar mais),
  mesmo que o e-mail usado na compra seja outro.
- **Comprou direto na loja?** Vale o e-mail do pedido: se é o mesmo da conta Google, o ingresso já está lá (ou entra
  no próximo login, para quem ainda não tinha conta). Com outro e-mail, o ingresso fica sem dono: a pessoa fala com o
  organizador, que confere o pedido e passa o código do ingresso para ela usar em **Tenho um código**. Não há resgate
  pelo número do pedido: o número é sequencial e o e-mail de compra de alguém não é segredo, então outra pessoa
  poderia levar o ingresso.
- **Mais de um ingresso no pedido:** quem compra fica com um, e os outros viram códigos (`ABCD-EFGH`) para repassar. A
  outra pessoa abre o torneio e usa **Tenho um código**.
- Cada ingresso vale **uma inscrição**. Cancelar a inscrição antes do início solta o ingresso; depois que o torneio
  começa, ele fica usado. Reembolso ou cancelamento do pedido tira o ingresso, e a inscrição feita com ele cai se o
  torneio ainda não começou. Depois do início, o jogador continua na chave (tirá-lo mexe nos pareamentos), mas aparece
  com o selo **Ingresso reembolsado** na lista de inscritos e em Organização → Ingressos, e o organizador e os Judges
  recebem um aviso no celular para decidir. A contestação no cartão (chargeback) não chega ao site: a Shopify não manda
  esse aviso, então fica com o organizador.

**Para o organizador**, uma vez por loja (no formulário do torneio, em **Lojas de ingressos…**):

1. Cadastre a loja: nome e endereço (ex.: `sualoja.com.br`). O site mostra o **endereço do webhook** dela.
2. No admin do Shopify, em **Configurações → Notificações → Webhooks**, crie três webhooks em JSON com esse endereço:
   **Pagamento do pedido**, **Cancelamento do pedido** e **Criação de reembolso**.
3. Copie o segredo que o Shopify mostra nessa página ("Seus webhooks serão assinados com…") e cole-o no campo
   **Segredo dos webhooks** da loja. O segredo fica só no servidor e não volta para a tela.
4. Use **Enviar notificação de teste** no Shopify: a loja passa a aparecer como **ligada**.

Depois, em cada torneio: escolha a loja e cole o **link da página do produto** do ingresso (o site consulta a loja para
achar o produto; se a loja não deixar, serve o número da variante). Detalhes que evitam surpresa:

- **Configure o ingresso antes de abrir as vendas.** Só são guardados os pedidos de produtos que já são o ingresso de
  algum torneio: o resto do que a loja vende não fica no site, e uma venda feita antes da configuração não entra
  sozinha (ela vai pela lista de convidados).
- **Limite de vagas:** deixe o estoque do produto igual ao limite de jogadores do torneio.
- **O mesmo produto em vários torneios** funciona, e um ingresso não usado serve para o seguinte; para não misturar,
  use um produto (ou uma variante) por evento.
- **Lista de convidados** (na página do torneio, em Organização → Ingressos): e-mails que entram sem ingresso, para
  cortesias e correções. Vale o e-mail da conta Google de cada pessoa. Sem loja escolhida, o torneio com ingresso vale
  só por essa lista (um torneio fechado por convite).
- Na mesma área ficam os **ingressos vendidos**: pedido, e-mail da compra e a situação de cada um (inscrito, com dono,
  sem dono com o código para repassar, reembolsado). É ali que o organizador acha o código de quem comprou com um
  e-mail diferente do da conta.
- **Todas as variantes do produto valem como ingresso.** Se o produto tiver uma variante mais barata que não deve dar
  entrada, use outro produto para ela.
- Cada organizador liga as próprias lojas (até 10); a de um não aparece para o outro.

### Torneio com ingresso por Pix (o organizador confere o comprovante)

Sem loja, o ingresso pode ser pago por **Pix**: em **Como o jogador consegue o ingresso**, escolha **Pix** (é a opção
que já vem marcada) e informe a **sua chave Pix**, que recebe os pagamentos, e, se quiser, o **valor**. O site não
movimenta dinheiro: o Pix vai direto para o organizador, que confere cada comprovante à mão.

- **O jogador** vê a chave e o valor (a chave só aparece para quem está logado), faz o Pix e **anexa o comprovante**
  (print ou PDF do app do banco; a foto é reduzida no navegador, o PDF vai como está, até 3 MB). Junto, informa a
  **chave Pix dele**, onde recebe um prêmio se for premiado. Enquanto o organizador não confere, a página mostra
  "esperando" e avisa sozinha quando ele decide. Recusado, aparece o motivo e o jogador manda outro comprovante.
  Aprovado, a inscrição e o lobby abrem; a chave do prêmio pode ser trocada depois.
- **O organizador** recebe um aviso no celular a cada comprovante e confere em **Organização → Ingressos**: o apelido,
  a chave do jogador, **Ver comprovante** (a foto abre numa aba isolada; o PDF é baixado), **Aprovar** e **Recusar**
  (com o motivo, que o jogador vê). Recusar um pagamento já aprovado antes do início derruba a inscrição feita com
  ele; depois do início não dá (tire o jogador do torneio, se for o caso). Quando o torneio termina, aparece
  **Premiação: chaves Pix por colocação**, a classificação final com a chave de cada jogador, para pagar os prêmios.
- **Quem criou o torneio** se inscreve nele sem ingresso (sem comprovante, e sem gastar ingresso da loja no torneio
  da Shopify). O admin que gerencia o torneio de outro, e os outros organizadores, entram como qualquer jogador.
- O comprovante e a chave do jogador só são vistos por ele e por quem gerencia o torneio. A lista de convidados vale
  também aqui (cortesias), e quem já foi aprovado continua com acesso mesmo que o torneio deixe de ser por Pix.

## Bandos e liga por pontos

O plano, as fases e as ideias para movimentar a comunidade estão em
[`docs/plano-bandos-e-liga.md`](docs/plano-bandos-e-liga.md). O que existe hoje (fase 1):

### Bandos (os times dos jogadores)

"Time", aqui, já é a equipe do projeto (o Bot do Time), então o time dos jogadores se chama **Bando**. Menu →
**Bandos** (ou `/?bando`):

- **Criar:** qualquer conta cria um bando e vira o **capitão**: nome (3 a 24 letras, único, sem palavrões), descrição,
  um **emblema** (um símbolo de uma lista sobre uma cor de uma paleta) e se o bando é **aberto** (qualquer um entra
  pela lista) ou **fechado** (só com convite). Até 3 criações por conta a cada 24 h.
- **Entrar:** pela lista (com busca) ou pelo convite do capitão: um código de 8 letras e o link `/?bando=CÓDIGO`, que
  abre a página do bando com o botão **Entrar no bando**. Cada conta fica em um bando por vez, e um bando tem até 50
  membros.
- **Mini logo:** quem está num bando ganha a mini logo dele, do tamanho de um emoji, **na frente do nome**: na
  classificação da liga, na página do bando, nos torneios (inscritos, mesas, classificação e campeão), na lista de
  amigos, no perfil público e na tela inicial. É o emblema ou, se o capitão enviar, a **logo** do bando (recortada
  quadrada e reduzida no navegador; PNG, JPEG ou WebP até 128 KB). A logo é pública. Abaixo do botão de enviar, o
  capitão vê o tamanho ideal: imagem quadrada de 128×128 px ou maior, PNG com fundo transparente, só o símbolo (sem
  texto); imagem que não é quadrada é cortada no centro.
- **Capitão:** edita o bando, envia e tira a logo, remove membros, passa o posto, troca o código de convite (o link
  antigo deixa de valer) e desfaz o bando. Se o capitão sai, o membro mais antigo assume; se era o último, o bando é
  desfeito e o nome fica livre. Admins também gerenciam qualquer bando (moderação).
- O link `/?bando=<id>` abre a página pública de um bando: membros (pelo nome público de jogador, nunca o da conta
  Google), cada um com o link do perfil.

### Liga

Menu → **Liga** (ou `/?liga=<id>`). **Só administradores** criam e configuram a liga, na aba **Gerenciar** da própria
tela ou em **Administração → Liga**:

- **nome, descrição e período** (dia de início e de fim, os dois inclusive, no horário de Brasília; até 366 dias);
- **quantos torneios** a liga terá (vira a barra "Torneios: 3 de 8") e **quais torneios contam** (o admin marca cada
  um, antes ou depois de acontecer; a Sala do Tempo não entra);
- **quantos pontos vale cada atividade** (zero desliga):

  | Atividade | Padrão |
  |---|---|
  | Participar de um torneio da liga (W.O. por ausência não conta) | 1 |
  | Vencer o torneio (soma com a participação) | 2 |
  | Vice-campeão (torneios com 4 jogadores ou mais) | 1 |
  | 3º ou 4º lugar (torneios com 8 ou mais) | 0,5 |
  | Vitória em partida de torneio | 0 |
  | Resolver o desafio do dia | 0,5 |
  | Bônus a cada 7 dias seguidos de desafio resolvido | 1 |
  | Vitória na ranqueada (até 4 por dia; o teto é configurável) | 0,25 |
  | Primeira partida online do dia contra outro jogador (partida rápida, sala privada ou ranqueada) | 0,25 |

- **ajustes manuais**: bônus ou desconto para um jogador ou para um bando, com o motivo, que aparece no extrato de
  quem recebeu (um evento presencial, um prêmio de fair play, uma punição);
- **publicada ou rascunho** (o rascunho só os admins veem). Pode haver mais de uma liga ao mesmo tempo.

A tela tem as abas **Jogadores** e **Bandos** (as duas classificações, com empates dividindo a posição), **Como
pontuar**, **Torneios** e **Meus pontos**, o extrato de cada atividade que deu ponto. A pontuação do bando é a soma do
que cada jogador fez **enquanto estava nele** (trocar de bando não leva os pontos junto); o admin pode fazer contar só
os N membros que mais pontuaram, para bando grande não ganhar pelo tamanho.

Os pontos não são gravados nem vêm do navegador: o servidor refaz a classificação a partir dos torneios, dos desafios
resolvidos e das partidas que já ficam no banco. Por isso mudar a pontuação no meio da liga vale para o período
inteiro, e nenhuma atividade conta duas vezes. Só contas (login Google) pontuam. A tela inicial mostra o bloco
**Liga** enquanto houver uma em andamento ou por começar, e a página de um torneio marcado diz "Vale pontos na liga".

### A mini logo em toda parte, avisos, pódio e troféus

- **Na mesa:** a mini logo do bando aparece na faixa do nome na partida online (para quem joga e para quem assiste),
  no replay (o bando da época da partida), na sala de espera e na mesa do Yonko e no chat do lobby do torneio. O kit
  de divulgação do torneio põe o emblema e o nome do bando embaixo do nome do campeão.
- **Avisos** (nova opção **Liga** em Configurações → Notificações): "a liga começou", "última semana", "você foi
  ultrapassado" (para quem estava entre os 10 primeiros), "seu bando subiu" (quando chega ao pódio) e o resultado
  final de cada um. Cada aviso sai uma vez, e os de posição no máximo um por dia.
- **Fim da liga:** depois do último dia, o resultado fica **congelado**. A tela da liga mostra o **pódio final** de
  jogadores e de bandos e gera a **arte do pódio** para compartilhar (feed ou stories). Os 3 primeiros jogadores e quem
  pontuou pelos 3 primeiros bandos ganham **troféus no perfil público**. Se o admin mexer numa liga já encerrada, o
  resultado é refeito.
- **Página do bando:** a posição do bando nas ligas em andamento e quanto cada membro trouxe (quem saiu continua na
  lista: os pontos ficam com o bando), e **Chamar amigos**: qualquer membro chama um amigo com um toque, e ele recebe a
  notificação com o convite (que vale mesmo num bando fechado).

### Torneio da semana, liga de loja e bando verificado

- **Torneio da semana:** na aba **Gerenciar** da liga, o modelo do torneio da semana: dia, hora (de Brasília), nome,
  formato, estrutura, melhor de 1 ou de 3, limite de jogadores e descrição. O servidor cria o próximo torneio sozinho,
  já marcado na liga, com check-in e início automático, quando o anterior termina ("Quinta da Loja #3"). Ele para
  quando a liga chega ao número de torneios previsto ou ao fim do período. O cabeçalho da liga mostra o dia e a hora,
  o torneio com as inscrições abertas e quando sai o próximo.
- **Liga de loja:** só o admin cria a liga, e pode entregá-la a uma conta **Organizador** e ligá-la a uma **loja
  parceira** (que aparece no cabeçalho e na página dos torneios da semana). O Organizador responsável vê a aba
  Gerenciar só com o torneio da semana e os torneios que ele organiza; a pontuação, as datas e os ajustes continuam
  com o admin.
- **Bando verificado:** o admin dá o selo de bando de loja ou clube na página do bando, com a loja parceira dele. A
  mini logo do bando verificado ganha um aro azul, e a página mostra o selo e a loja.

Código: `apps/server/src/crews/`, `apps/server/src/leagues/` (`points.ts` é o cálculo; `clock.ts`, os avisos e o
congelamento do fim; `weekly.ts`, o torneio da semana), e no web `components/Crews.tsx`, `League.tsx`, `LeagueAdmin.tsx`, `LeaguePodium.tsx` e
`CrewBadge.tsx`.

## Contas (login com Google)

O único login é com a conta Google, pelo botão oficial do [Google Identity Services](https://developers.google.com/identity/gsi/web).
Não há senha nem cadastro: o botão entrega ao navegador um ID token assinado pelo Google, o servidor confere a
assinatura (com as chaves públicas do Google), o emissor, o Client ID e a validade, e abre uma sessão de 60 dias num
cookie `HttpOnly` / `SameSite=Lax` (e `Secure` em HTTPS). O banco guarda só o id da conta Google, nome, e-mail e foto
(`users`) e o hash do token de cada sessão (`sessions`). O login é opcional: sem ele tudo continua funcionando como antes.

O botão funciona **por redirecionamento**, sem popup (o popup ficava em branco em navegadores de dentro de apps, como
o do WhatsApp e o do Instagram, e em alguns celulares): a página vai ao Google, que volta com um formulário para
`POST /api/auth/google/redirect`. Antes de sair, a página grava o cookie `gg_login` (só para `/api/auth/google`) com
um `nonce` aleatório, que também vai no pedido ao Google e volta dentro do ID token, a página de onde saiu e o código
do navegador. O servidor só abre a sessão se o `nonce` do token bater com o do cookie (ou, na falta dele, o
`g_csrf_token` do formulário com o cookie do Google): assim um site de fora não consegue entrar com outra conta no
seu navegador. Depois redireciona de volta (só para caminhos do próprio site) com o resultado no cookie
`gg_login_result`, que a página lê e apaga. Como o endereço acompanha a tela aberta (`screenRoute.ts`), a pessoa
volta para a mesma tela (torneio, liga, estatísticas…). A exceção é a janela de reportar um problema na mesa, que usa o popup
(`POST /api/auth/google` com o ID token) para não sair da partida.

- **No primeiro login**, os decks e o perfil de estatísticas criados naquele navegador passam para a conta. Se a conta
  já tinha perfil, as partidas do navegador vão para ele.
- **Foto da conta**: no menu da conta, "Trocar foto" (ou o clique no avatar) envia uma imagem própria no lugar da
  foto do Google. O navegador recorta o centro e reduz para 256×256 JPEG antes de enviar; o servidor aceita JPEG, PNG
  ou WebP (até 256 KB, tipo conferido pelos primeiros bytes) e guarda a imagem em `users.custom_picture`. O
  próprio usuário, os amigos aceitos dele (a folha de amigos) e os admins a veem (`/api/users/:id/picture`). A foto
  do Google continua só com o dono. "Usar a foto do Google" volta para a original.
- **Logo no playmat** (perfis Streamer, Organizador e Admin): assistindo a uma partida na mesa lateral, o menu da partida tem
  "Logo no playmat" para trocar a logo do Uai Uai no Mi, no centro do playmat, pela logo de quem transmite. Ela fica
  guardada na conta (`users.playmat_logo`, até 512 KB) e aparece só na tela de quem enviou; os outros espectadores
  continuam vendo a padrão. "Usar a logo padrão" desfaz.
- **Sair** apaga a sessão. Os decks continuam na conta (no navegador, aparecem como "da comunidade" até entrar de novo).
- Código: `apps/server/src/auth/` (verificação do token, sessões e rotas) e `apps/web/src/auth.tsx` (botão e estado).

### Configurar o Client ID (uma vez)

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie (ou escolha) um projeto e
   configure a **tela de consentimento OAuth** (tipo *Externo*; só os escopos básicos: e-mail, perfil e openid).
2. **Credenciais → Criar credenciais → ID do cliente OAuth**, tipo **Aplicativo da Web**. Em **Origens JavaScript
   autorizadas**, inclua `https://gumgumfight.app`, `http://localhost:5173` e `http://localhost` (o botão do
   Google exige as duas formas do localhost). Em **URIs de redirecionamento autorizados**, inclua
   `https://gumgumfight.app/api/auth/google/redirect` e `http://localhost:5173/api/auth/google/redirect` (o login
   volta por elas; sem isso o Google mostra o erro `redirect_uri_mismatch`). Não é preciso a chave secreta.
3. Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`). Ele não é segredo: vai para todo navegador.
   - **Desenvolvimento:** crie um arquivo `.env` na raiz do projeto com `GOOGLE_CLIENT_ID=...` (o arquivo é ignorado
     pelo git) e reinicie o `npm run dev`.
   - **Produção:** no GitHub → Settings → Secrets and variables → Actions → aba **Variables** → *New
     repository variable* `GOOGLE_CLIENT_ID`. O próximo deploy grava o valor em `shared/deploy.env` na VM.

Sem `GOOGLE_CLIENT_ID`, o botão não aparece, `POST /api/auth/google` responde 503 e a volta do Google por
`/api/auth/google/redirect` mostra o aviso de login desligado.

## API para parceiros (apps que agem em nome do usuário)

Um app parceiro (um construtor de decks, por exemplo) pode criar e atualizar os decks do usuário, ler as partidas e
os replays dele e consultar as estatísticas pessoais, com autorização dele. A identidade vem num **token de acesso**
enviado em `Authorization: Bearer <token>`: o token sempre aponta para uma conta Google e carrega **scopes** que
limitam o que ele pode fazer. Sem login nada muda; quem não vincula nada também não. Código em
`apps/server/src/partners/` (tokens e middleware, OAuth, webhook, partidas) e na tela "Apps conectados"
(`apps/web/src/components/ConnectedApps.tsx`).

### Deep link do construtor (sem vínculo)

`https://gumgumfight.app/?deck=<lista>&name=<nome>&format=<standard|egb>` abre o construtor já preenchido, como
deck novo **não salvo** (um link pode vir de qualquer lugar, então nada é gravado até o usuário clicar em Salvar):

- `deck`: o texto do "Exportar lista" (`1xOP01-001`, uma carta por linha, Líder incluído) em UTF-8, codificado em
  **base64url** sem `=`. Os números das cartas são os da optcgapi, sem sufixo de arte alternativa (`_p1`, `_r1`).
- `name` (opcional): nome sugerido, até 60 caracteres. `format` (opcional): só muda o aviso.
- Base64 inválido ou lista vazia: o construtor abre normalmente, com um aviso. Linhas não reconhecidas aparecem como
  no "Importar lista". Decodificador e testes: `apps/web/src/deeplink.ts`, `apps/web/test/deeplink.test.ts`.

### Tokens e scopes

Em ⚙️ Configurações → **Apps conectados** (só com login), o usuário gera um **token pessoal** (`ggf_pat_…`, até 10
ativos por conta), vê o que cada app pode fazer e quando foi usado pela última vez, e revoga. O token aparece uma
única vez; no banco fica só o `sha256`. Sair do site não revoga os tokens. Scopes (`profile` é sempre concedido):

| Scope | Libera |
|---|---|
| `profile` | `GET /api/auth/me` (só `{ user: { id, role: 'player' }, player: { id, name, bounty, tier } }`: nunca e-mail, nome ou foto do Google) e `GET /api/players/me` |
| `decks:read` | `GET /api/decks?mine=1` (os próprios, com a lista `cards` (`{ id, count }`), `size`, `updatedAt`, `deckHash` e a validação por formato), `GET /api/decks/:id` (os próprios e os prontos, com as definições das cartas), `GET /api/decks/:id/versions` (as versões do deck, com o que entrou e saiu e as partidas e a taxa de vitória de cada uma) |
| `decks:write` | `POST /api/decks`, `PUT /api/decks/:id`, `DELETE /api/decks/:id` (só os próprios) |
| `matches:read` | `GET /api/players/me/matches`, `GET /api/matches/:id`, `GET /api/matches/:id/replay` e `POST /api/matches/:id/replay-link` (só partidas que o usuário jogou) |
| `stats:read` | `GET /api/stats*` (com `mine=1`, as próprias; sem ele, as consultas públicas de sempre) |

Regras do token, em qualquer rota:

- É uma **allowlist**: só as rotas acima aceitam token (`config: { scope }` no Fastify). Qualquer outra (admin, login,
  partidas online, torneios, `PUT /api/players/me`, `POST /api/matches`, os próprios `/api/tokens`…) responde
  **403 `token_not_allowed`**. Scope faltando: **403 `insufficient_scope`** (o scope que faltou vem em `errorParams`).
  Token inexistente, revogado, expirado ou um refresh usado como Bearer: **401 `invalid_token`**.
- Através de token, **toda conta age como Player**: o perfil real (admin, organizador, streamer) não vale. Cookie e
  `x-deck-owner` são ignorados na requisição com token.
- **120 requisições por minuto por token** (429 `rate_limited` com `Retry-After`). O header `Authorization` nunca vai
  para o log.
- Erros no mesmo formato de sempre: `{ error, errorCode }`.

Rotas específicas para apps:

- `GET /api/players/me/matches?since=<ISO>&limit=50&cursor=<id>`: partidas do jogador, mais novas primeiro
  (`limit` até 100; `cursor` = `id` do último item da página anterior; `nextCursor` vem na resposta). Cada item:
  `id, playedAt, mode, queue, format, seat, won, wentFirst, mulligan, turns, leader, oppLeader, oppController, deckId,
  deckHash, tier, bountyBefore, bountyAfter, tournamentId`. Nunca o nome nem o id do oponente.
- `GET /api/matches/:id`: resumo com `winner, turns, reasonKey, firstPlayer, replayVersion, you` (seu assento) e
  `seats[]` (`seat, leader, deckHash, cards[]` com `id, copies, opening, drawn, played`). O lado do oponente vem com
  `cards: null`, salvo em torneio já encerrado. O replay (`/replay`) traz `winner` e `reasonKey` no arquivo.
- `PUT /api/decks/:id` aceita `expectedUpdatedAt` no corpo (ou o header `If-Unmodified-Since`): se o deck mudou no
  site depois dessa data, responde **409 `deck_conflict`** com a versão atual em `current` (lista, `updatedAt` e
  resumo), em vez de sobrescrever. `POST` e `PUT` devolvem `updatedAt` (UTC, `AAAA-MM-DD HH:MM:SS`; mande-o de volta
  igual, ou em ISO) e `deckHash` (sha256 de `LÍDER|4xOP01-016|…` com as cartas em ordem alfabética, 16 hex: o mesmo
  das partidas, para casar deck e partida).

### OAuth (botão "Vincular" no app)

O mesmo resultado dos tokens pessoais, sem copiar e colar: **authorization code + PKCE (S256)**, access token de 1 h
(`ggf_at_…`) e refresh token de 90 dias com rotação (`ggf_rt_…`). O app precisa estar cadastrado
(`npm run oauth:client -- add <id> "<nome>" --redirect <uri> [--scopes "…"] [--webhook <url>]`; o `client_secret`
aparece uma vez; `list`, `secret`, `webhook` e `remove` completam o comando).

1. O app manda o usuário para `GET /oauth/authorize?response_type=code&client_id=…&redirect_uri=…&scope=…&state=…&code_challenge=…&code_challenge_method=S256`.
   `redirect_uri` é comparada por igualdade exata com as cadastradas; `state` é obrigatório. `client_id` ou
   `redirect_uri` errados: página de erro, sem redirecionar; outros erros voltam com `?error=…&state=…`.
2. A tela de consentimento (uma tela do site; sem login, mostra o botão do Google) lista o que o app poderá fazer.
   **Permitir** gera um code de uso único, válido por 5 min, e volta para `redirect_uri?code=…&state=…`; **Cancelar**
   volta com `error=access_denied`. Quem já autorizou o app com os mesmos scopes pula a tela.
3. O backend do app chama `POST /api/oauth/token` (`application/x-www-form-urlencoded` ou JSON; credenciais no
   corpo ou em `Authorization: Basic`) com `grant_type=authorization_code, code, redirect_uri, client_id,
   client_secret, code_verifier` e recebe `{ access_token, token_type: 'Bearer', expires_in: 3600, refresh_token, scope }`.
   Usar o code duas vezes revoga os tokens do primeiro uso. 10 tentativas por minuto por cliente.
4. Renovação: `grant_type=refresh_token` devolve um par novo e o refresh usado deixa de valer; usar de novo um refresh
   já trocado revoga toda a cadeia daquele app para aquela conta (sinal de vazamento).
5. `POST /api/oauth/revoke` (`token, client_id, client_secret`) quando o usuário desvincula no app; 200 sempre.
   Na tela "Apps conectados" o app aparece com os scopes e "Revogar" apaga todos os tokens dele para a conta.

A API não tem CORS de propósito: o app chama o site do backend dele, nunca do navegador.

### Webhook "partida terminada"

Para apps cadastrados com `--webhook <url>` (só `https://` em produção), quando uma partida de um usuário que
autorizou o app (com `matches:read`) é gravada, o servidor faz `POST <url>` com
`{ event: 'match.finished', id, createdAt, userId, matchId, queue, format, won }` e os headers `X-GGF-Timestamp`
(segundos Unix) e `X-GGF-Signature` (`sha256=` + HMAC-SHA256 com o `webhook_secret` sobre `<timestamp>.<corpo>`).
O aviso é só um sinal: os dados vêm pelas rotas acima, com o token do usuário. Entrega depois da resposta, timeout de
5 s, sem seguir redirecionamentos; sem 2xx, tenta de novo 1 min e 10 min depois (em memória) e desiste com um log.
Tokens pessoais não recebem webhook.

### Replay embutido (iframe)

O app parceiro mostra o replay de uma partida dentro da página dele (histórico de partidas, página do deck) com a
mesa do GumGum Fight num iframe, sem reimplementar nada:

1. O backend do app chama `POST /api/matches/:id/replay-link` (token com `matches:read`; mesmas regras do
   `/replay`: só partidas que o usuário jogou, e de torneio só depois do fim). Corpo opcional:
   `{ lang: 'pt-BR', layout: 'tablet' | 'lateral', embed: true }`. Resposta **201**
   `{ url, token, matchId, expiresAt }`.
2. A página do app põe a `url` num iframe:
   `<iframe src="https://gumgumfight.app/replay/123?t=…&embed=1&lang=pt-BR" allow="fullscreen"></iframe>`.

O link (`t`) é assinado com HMAC-SHA256, vale **1 hora** e serve só para aquela partida, sem sessão: quem tiver o
link vê o replay até ele expirar, então gere um por exibição em vez de guardar. Expirado: `replay_link_expired`;
mexido ou de outra partida: `replay_link_invalid` (a página mostra o erro). Parâmetros da página:

- `embed=1`: sem o menu da mesa e sem os botões de sair e de baixar o replay (sem ele, a página funciona sozinha e
  "Voltar" leva ao site).
- `lang`: idioma da interface (`pt-BR`, `en`, `es`, `fr`, `de`, `ja`; `pt` e `en-US` também valem).
- `layout` (telas largas): `tablet` (a mesa em pé, com a Vida na lateral) ou `lateral` (jogadores à esquerda e à
  direita), como na visão do Streamer; sem ele, a mesa de sempre com o histórico ao lado.
- `autoplay=1`: começa rodando; sem ele, parado no início (passo a passo), com a barra do replay.

Só `/replay/*` pode ir para um iframe, e só nos sites de `REPLAY_EMBED_ORIGINS`
(`Content-Security-Policy: frame-ancestors 'self' <origens>`); o resto do site responde `frame-ancestors 'none'`
e `X-Frame-Options: DENY`. Imagens, CSS e textos vêm do nosso domínio; o replay chega com as definições só das
cartas usadas (`GET /api/replay/:id?t=`), então não há CORS.

**postMessage** (os dois lados conferem a origem): a página do app manda para o iframe
`{ type: 'seek', pos }` (posição = número de ações já aplicadas, de 0 ao total), `{ type: 'play' }` e
`{ type: 'pause' }`; o player responde para a janela-mãe, com `source: 'gumgumfight-replay'`,
`{ type: 'ready', pos, total }` ao abrir, `{ type: 'pos', pos, total }` a cada ação e `{ type: 'ended' }` no fim.

```js
const frame = document.querySelector('iframe');
addEventListener('message', (e) => {
  if (e.origin !== 'https://gumgumfight.app' || e.data?.source !== 'gumgumfight-replay') return;
  if (e.data.type === 'pos') progresso.value = e.data.pos / e.data.total;
});
frame.contentWindow.postMessage({ type: 'seek', pos: 40 }, 'https://gumgumfight.app');
```

Código: `apps/server/src/partners/replay-link.ts` (token, rotas e CSP), `apps/web/src/embed.ts` (endereço e
protocolo), `apps/web/src/components/ReplayEmbed.tsx` e `apps/web/src/game/useEmbedBridge.ts`. Testes em
`apps/server/test/partners.test.ts` e `apps/web/test/embed.test.ts`.

## Efeitos automáticos e cartas ainda não automatizadas

Toda carta da base é jogável:

- **Efeito automatizado:** cartas com script (`packages/engine/src/cards/scripts.ts`) resolvem tudo sozinhas.
- **Ainda não automatizado** (cartas com ⚙): o motor lê os momentos marcados no texto ([On Play], [When Attacking],
  [Activate: Main], [Main], [Counter], [Trigger], [On K.O.], [End of Your Turn]…). Na hora certa, o jogo pausa,
  mostra o efeito e avisa que ele ainda não é automático; a partida segue sem aplicá-lo (botão **Continuar**).
  O construtor de decks marca essas cartas, e elas não entram na ranqueada. (As antigas ferramentas manuais para
  aplicar o efeito à mão foram retiradas: a interface não as tem mais e o servidor recusa a ação `manual` nas
  partidas online para qualquer perfil; o motor ainda a aceita só para os testes.)
- **Cobertura:** a tela "📊 Cobertura das cartas" (no menu, só para o perfil Dev) e `GET /api/coverage` mostram, por coleção,
  quantas cartas são automáticas, quantas são manuais e como está a tradução. Na tela, só para o Dev:
  - **Coleções:** tocar numa coleção mostra as cartas ⚙ linha por linha (✓ entendida, ✗ não entendida) com o trecho
    onde o leitor automático parou destacado.
  - **Frases que faltam:** as frases que o leitor não entende na base inteira, com números, nomes e tipos trocados por
    marcadores, da que resolveria mais cartas para a que resolveria menos. Ensinar uma frase ao leitor
    (`packages/engine/src/cards/parser.ts`) automatiza todas as cartas da linha.
  - **Novas ⚙:** as cartas que entraram com efeito parcial ou manual (spoilers e `cards:import`) desde a última vez que o
    Dev marcou como vistas. O item do menu mostra quantas são ("Cobertura das cartas · 3 novas ⚙"). Texto que muda
    numa carta ⚙ (spoiler virando oficial com outra redação) a deixa nova de novo.
  - **Textos para o motor:** em cada carta ⚙ (ou pelo número de qualquer carta), o botão "Texto para o motor" abre um
    editor: o texto oficial e o que o leitor faz com ele de um lado; do outro, uma redação equivalente em inglês que o
    leitor entende, com a prévia ao vivo (cada linha ✓/✗, a situação da carta e a tradução gerada do que o leitor leu,
    para conferir que diz o mesmo que a carta). Gravar vale na hora, sem deploy, para partidas novas; a carta continua
    mostrando o texto oficial. Fica o histórico (quem e quando). Se o texto oficial mudar (errata, fonte nova), o texto
    para o motor deixa de valer até o Dev revisar. Só resolve o que o leitor já sabe fazer: mecânica nova continua
    precisando de código, e carta com script (`scripts.ts`) não usa texto para o motor.
  Fora do texto para o motor, uma carta deixa de ser ⚙ quando o leitor, um script (`scripts.ts`) ou uma correção de
  texto (`errata.ts`, `SOURCE_TEXT_FIXES`) passa a cobri-la, no próximo deploy.

Para checar a robustez depois de importar coleções novas (decks aleatórios de toda a base, simulações bot x bot
na linha de comando):

```bash
npm run simulate:all -w @gumgum/engine -- caminho/para/cards.json 300   # ou a URL de /api/cards
```

## Aprender a jogar (tutorial)

Para quem nunca jogou One Piece Card Game: **Aprender** no menu (ou o convite "Primeira vez aqui?" na home) abre a
**Rota do Aprendiz**, com 14 lições curtas em 4 capítulos (Fundamentos, O turno, Combate e Domínio). As lições rodam
na mesa de verdade, com cenários prontos montados pelo motor: um treinador explica cada passo, destaca as áreas da mesa
e pede uma jogada, travando as outras até a hora certa. Há também a anatomia da carta (toque e descubra), quizzes, um
glossário de termos e uma partida final contra o bot fácil com dicas. As lições sem mesa são um gibi que se folheia: a
página vira com a dobra do papel, pelos botões ou puxando a ponta da folha (no computador o gibi abre como um livro e só
a folha da direita vira), sempre seguindo a opção **Animações**. Não precisa de login; o progresso fica no
navegador e é guardado também no servidor (por conta ou por navegador). Quem termina as 14 lições ganha o título
**Aprendiz da Grand Line** (mostrado só no hub do tutorial). Fora das lições: **Dicas do treinador** nas partidas contra
o bot (opção nas Configurações, desligada por padrão), palavras-chave clicáveis no texto das cartas e, para a
administração, o funil anônimo das lições (onde as pessoas desistem). Detalhes e como escrever uma lição nova:
[`docs/tutorial.md`](docs/tutorial.md).

## Sandbox de regras

Mesa livre para testar como duas cartas interagem sem jogar a partida inteira. Fica em **Sandbox de regras** no menu
(junto de Configurações e Replay) e no link **Testar cartas no Sandbox** da tela Aprender.

- **Montar a mesa:** para cada lado (Lado A e Lado B), o Líder (virado ou não, com DON!! dados), até 5 Personagens
  (virado, DON!! dados, "jogado neste turno" para quem não tem [Rush]), o Stage, a mão, o lixo, as cartas do topo do
  deck (a primeira é a de cima), a Vida e os DON!! ativos e virados. Também o turno e de quem é a vez. As cartas vêm da
  base inteira, de qualquer cor e coleção, sem as regras de construção de deck; o resto do deck são cópias das
  cartas que estão na mesa. O editor aponta o que impede a mesa (carta que não é Personagem, DON!! demais, Vida acima
  de 10…) e guarda a última mesa no navegador.
- **Jogar os dois lados:** **Jogar a situação** abre a mesa de verdade na Main Phase de quem tem a vez. A mesma pessoa
  joga os dois lados: a mesa vira para quem tem de agir (o defensor no Blocker e no Counter, por exemplo), as duas mãos
  ficam abertas e o **Desfazer** volta uma ação de qualquer lado. No menu da mesa, **Recomeçar a situação** monta a
  mesa de novo e **Editar a mesa** volta para o editor. Nada é gravado: não conta para as estatísticas, não tem replay
  nem relato de partida.
- **Sair:** **Sair do Sandbox** fica no cabeçalho do editor e, na mesa, no menu, no painel lateral e no resumo do fim
  (ao lado de **Editar a mesa**). Leva para a tela de onde o Sandbox foi aberto (o menu ou o Aprender), e o Voltar do
  navegador não devolve ao Sandbox quem saiu dele.
- **Compartilhar:** **Copiar link** gera `/?sandbox=<mesa>` com a situação inteira. Quem abre vê o editor preenchido e
  decide se joga (um link ilegível abre a última mesa montada, com um aviso).

As regras ficam no motor (`packages/engine/src/sandbox.ts`): validação (`sandboxIssues`), montagem dos decks
(`sandboxConfig`), a mesa (`createSandbox`, sobre o `createScenario` do tutorial) e a leitura do link
(`parseSandboxSpec`).

## Desafio do dia

Um cenário novo por dia (vira à meia-noite de Brasília), em **Desafio do dia** no menu, no cartão da home ou pelo
link `/?desafio`. Há dois tipos: **Ache o letal neste turno** (derrote o oponente antes de passar a vez) e **Sobreviva a
este turno** (o oponente ataca numa ordem dada; escolha o que bloquear e quais Counters usar). O oponente segue regras
fixas, listadas no painel do desafio: bloqueia e usa o Counter dos Personagens da mão só quando isso segura um ataque
ao Líder dele. Cada desafio pode ligar mais duas coisas: usar os Eventos de [Counter] que dão poder (pagando os DON!!
ativos) e ativar o [Trigger] das cartas que saem da Vida; nas escolhas desses efeitos, a ajuda vai na carta atacada e o
dano no atacante. Sem isso, ele não usa Eventos nem ativa [Trigger]. No "sobreviva", ele ataca na ordem do roteiro. Em
alguns desafios a mão dele faz parte do enunciado e fica aberta na mesa (as cartas que ele compra depois continuam de
verso), e o desafio pode trazer um enunciado próprio, nos seis idiomas. Com mais de um Counter na mão, ele só usa
se o total segurar o ataque e começa pela carta de maior valor (o painel avisa). Nos desafios de conta exata, a
**Vida** de quem apanha no turno fica virada para cima (a do oponente no letal, a sua no "sobreviva"): a carta que sai
dela vai para a mão e conta como Counter, então faz parte do enunciado.

Cada desafio tem um nível, mostrado no painel: **Fácil**, **Médio** ou **Difícil**. A semana segue um ritmo: segunda
e terça saem os fáceis, de quarta a sexta os médios, e sábado e domingo os difíceis. Quem erra uma tentativa pode
pedir a **dica** do desafio (médios e difíceis têm uma): ela aponta para onde olhar, sem dizer a jogada, e fica
marcada no resultado compartilhado (💡). Depois de resolver, o painel mostra **Por que funciona**: por que a linha
certa dá e por que as mais comuns falham. A dica e a explicação só saem do servidor nessa hora.

O navegador recebe só a visão do jogador; cada jogada vai ao servidor, que refaz a tentativa, joga pelo oponente e
confere o objetivo. Não precisa de login: o resultado fica com a conta ou com o navegador. Cada tentativa terminada
conta, e depois de resolver o resultado do dia não muda (dá para jogar de novo). A tela mostra a **sequência de dias
seguidos**, o recorde e os últimos dias. **Compartilhar** gera um texto com o número do desafio, as tentativas, a
sequência e os quadradinhos dos últimos dias (✅/⬛), sem nada das jogadas.

No computador o painel do desafio fica ao lado da mesa. No celular ele fica em cima: recolhido (como começa), é uma
barra com o número, a dificuldade, o objetivo e de quem é a vez, e a mesa encolhe para caber inteira abaixo dela (a
mão, o Líder e o deck do oponente ficam à vista); aberto pela seta, mostra o enunciado por cima da mesa. Ele abre
sozinho quando a tentativa termina e volta a ser a barra em **Tentar de novo**. O painel de **Gravar jogando** do
editor de desafios funciona do mesmo jeito.

A fila é o catálogo em código (`apps/server/src/daily/catalog.ts`, a semente; os textos ficam em
`catalog-texts.ts`) seguido dos desafios montados na Administração. Cada dia recebe o próximo **do nível daquele dia
da semana**: primeiro os que ainda não saíram e, depois de usar todos, o que saiu há mais tempo. Sem nenhum desafio
do nível do dia, sai o primeiro da fila. Um desafio aposentado (`retired` no catálogo, ou **Tirar da fila** na
Administração) continua no histórico e só sai de novo com data fixa. Na hora de publicar, o servidor joga a solução
guardada com as cartas dele: desafio que deixou de resolver (uma carta mudou na importação, por exemplo) é pulado, vai
para o log e sai o seguinte.

### Escala de dificuldade

O nível de um desafio sai de três números, medidos pelo analisador do motor (`packages/engine/src/challenge-solver.ts`),
que joga **todas** as linhas possíveis de quem resolve contra o oponente de regras fixas:

| Medida | O que é |
| --- | --- |
| **Decisões** | Quantas jogadas tem a linha mais curta que resolve (DON!! seguidos na mesma carta contam uma vez). |
| **Armadilhas** | Em quantos pontos dessa linha uma outra jogada, que não seja passar a vez, deixa o desafio sem solução. |
| **Acaso** | A chance de resolver jogando ao acaso, sem passar a vez enquanto houver outra jogada. |
| **Soluções** | Quantas soluções de fato diferentes existem (a ordem e os DON!! não contam). 1 = solução única. |

| Nível | Régua |
| --- | --- |
| **Difícil** | 8 ou mais decisões, 6 ou mais armadilhas e menos de 0,1% de chance ao acaso |
| **Médio** | 6 ou mais decisões, 3 ou mais armadilhas e menos de 1% de chance ao acaso |
| **Fácil** | O resto |

A régua é o ponto de partida; quem escreve o desafio decide o nível olhando também quantas interações de cartas a
solução pede e se há informação escondida. Depois que o desafio sai, valem os números de quem jogou (abaixo).

```bash
npm run daily:analyze -w @gumgum/server                    # mede todos os do catálogo (nível declarado × medido)
npm run daily:analyze -w @gumgum/server -- sino --line      # um desafio, com a linha mais curta que resolve
npm run daily:analyze -w @gumgum/server -- rascunho.json    # um desafio (ou uma lista) num arquivo JSON
```

Desafio novo no catálogo: escreva a mesa, rode o analisador, confira que a solução é a que você pensou (e que
**Soluções** é 1 ou perto disso), e só então escreva a solução, a linha errada, a dica e a explicação nos seis
idiomas (o teste `daily.test.ts` cobra a explicação de todo desafio da fila e a dica dos médios e difíceis).

**Montar um desafio (Administração › Desafio do dia › Novo desafio):** escolha o objetivo, a dificuldade, o turno e o
deck de cada lado (qualquer deck do servidor: do meta, pronto ou seu, então dá para usar as coleções atuais) e ponha as
cartas área por área: mão, Personagens (virados, com DON!! ou jogados neste turno), Stage, Líder, Vida (quantidade ou
cartas exatas), topo do deck, descarte e DON!! ativos e virados. No "sobreviva", monte também o roteiro de ataques do
oponente. Depois, **Ir para a mesa e gravar**: jogue a solução na mesa de verdade, com o oponente respondendo pelas
regras do desafio, e marque a tentativa como solução (e, se quiser, uma que falha como linha errada). Ao salvar, o
servidor monta a mesa de novo com as cartas dele, confere que a solução resolve e que a linha errada falha, e só então
põe o desafio na fila. As listas dos decks ficam congeladas no desafio (editar o deck depois não muda nada). Carta com
efeito ⚙ na mesa pede uma confirmação, porque o efeito não roda sozinho. Um desafio que ainda não saiu pode ser apagado.
No "ache o letal", **Defesa do oponente** liga os Eventos de [Counter] e o [Trigger] (mudar a defesa pede gravar a
solução de novo), e o **Enunciado** é um texto livre para quem joga, em português e, se quiser, nos outros idiomas
(sem tradução, aparece o português). A **Dica** e a **Explicação** funcionam do mesmo jeito, e uma caixa vira a
Vida para cima. **Medir dificuldade**
roda o analisador na mesa montada, com as cartas do servidor, e mostra as decisões, as armadilhas, o acaso, as
soluções diferentes e o nível medido (**Usar este nível** aplica); mesa grande demais volta como incompleta, sem nível.

**Arrumar a fila (mesma aba):** **Ritmo da semana** mostra o nível de cada dia; **Datas fixas** mostra os desafios
marcados para um dia ("este no dia do torneio"); **Próximos na fila** mostra o dia previsto de cada desafio (pelo
ritmo e pulando as datas fixas), com ↑↓ para trocar a vez entre os do mesmo nível que ainda não saíram e um campo de
data para fixar o dia. Uma data fixa pode ser solta, e
uma que passou sem ninguém abrir o desafio deixa de valer (ele volta para a fila). **Editar** abre no editor um desafio
montado aqui que ainda não saiu (mudar só a dificuldade, a nota ou a mão revelada mantém a solução gravada; mexer na
mesa pede gravar de novo); **Duplicar** abre a cópia de qualquer desafio, inclusive dos do catálogo, como ponto de
partida de outro. **Já saíram** traz, por dia, quantos abriram a mesa do desafio, quantos tentaram, quantos resolveram
e a média de tentativas de quem resolveu.

**Recalibrar (mesma aba):** **Taxa de acerto por desafio** soma todos os dias em que cada desafio saiu: quantos
jogaram, quantos resolveram, quantos resolveram **de primeira**, a média de tentativas e quantos pediram a dica. Com
10 jogadores ou mais, a coluna **Pelos números** diz o nível que os jogadores mediram (60% ou mais de primeira é
Fácil; menos de 25% é Difícil) e marca **ninguém erra** (90% de primeira) e **ninguém resolve** (15% ou menos
resolvendo). Dali mesmo se corrige o nível (vale para qualquer desafio, do catálogo e já publicado: a mesa não muda)
e se tira o desafio da fila, ou se devolve.
O catálogo em código continua aceitando desafios novos com a solução escrita (o teste `daily.test.ts` joga a solução e
a linha errada contra o servidor), mas só com cartas que existem no repositório.

## Como jogar

- **Mulligan:** no início, mantenha ou troque a mão (uma vez).
- **Jogar carta:** clique duplo numa carta destacada em verde na mão, ou selecione e use o painel "Ações".
- **DON!!:** clique na área de DON!! e depois no líder/personagem para anexar (+1000 de poder no seu turno).
- **Atacar:** selecione o líder ou um personagem ativo, clique em "⚔ Atacar" e escolha o alvo (líder ou personagem virado).
- **Defesa:** quando for atacado, o jogo pede Blocker, Counter e [Trigger] quando aplicável. Na etapa de Counter, as
  cartas da mão que servem de Counter ganham a cor do valor (**+1000 azul**, **+2000 ou mais vermelho**) e uma
  etiqueta com o número. O Evento [Counter] vai em **roxo**, com o poder que o efeito dele dá agora (ou tira do
  oponente, com o sinal de menos); o Evento cujo efeito não é de poder fica com o destaque comum.
- **Balão de decisão arrastável:** o confronto da batalha com o botão de decisão ("Não usar Counter", "Confirmar"…)
  e o balão do "Ver a mesa" saem do lugar quando cobrem o que você quer ver: arraste pelo corpo ou pela alça de
  pontinhos (com o foco nela, as setas do teclado também movem). Fora do lugar o balão mostra **Fixado** e o botão
  **Voltar ao lugar**; durante o arrasto, um contorno tracejado marca o lugar original. A posição fica guardada no
  aparelho e vale nas próximas decisões, o balão nunca sai da mesa (nem quando a janela encolhe) e nas lições do
  tutorial ele não se move. A volta ao lugar desliza só com as **Animações** ligadas.
- **Quem ainda pode agir:** no seu turno, quem pode atacar brilha em laranja; o Líder e os Personagens em pé que não
  podem atacar nem ativar nada (acabaram de entrar em campo, é o primeiro turno, um efeito proíbe) ficam apagados.
  No turno do oponente, ficam apagados os Personagens dele que entraram em campo neste turno e não atacam nele; os
  com [Rush] (ou [Rush: Character]) seguem normais, porque ainda podem atacar.
- **Mão cheia (mouse):** a carta erguida é a da faixa sob o ponteiro, então andar com o mouse pela mão passa por todas
  as cartas, uma a uma. Na mesa em pé com a mão na lateral, o leque abre por cima da mesa enquanto o mouse está nele.
  "Ver mão" continua abrindo a mão inteira em tamanho grande.
- **Animações** (Configurações ou menu da partida): **Completas**, **Suaves** (as cartas só vão de um lugar ao outro,
  sem as paradas no centro da mesa nem a faixa animada de troca de turno) ou **Desligadas**. Fora da mesa, só as
  completas mostram as páginas virando: as lições sem mesa do tutorial e a entrada e a saída de Aprender, Montar decks,
  Torneios e Estatísticas a partir do menu.
- **Atalhos de teclado** (Configurações ou menu da partida, desligados por padrão; **Ver atalhos** mostra a lista):
  **Espaço** encerra o turno, **Enter** confirma (o botão principal que está na tela) e **Esc** cancela. **Q W E R T**
  escolhem os seus Personagens, da esquerda para a direita, e **L** o Líder (com **Shift**, a carta do oponente; na
  escolha de um alvo a tecla sozinha já vale para a carta do oponente quando a sua não é uma opção). Com a carta
  escolhida, **A** ataca, **H** usa a habilidade e **X** anexa todos os DON!! ativos. Os **números** marcam essa
  quantidade de DON!! (0 = 10), que vão para a carta da tecla seguinte, e respondem as perguntas com uma lista de
  opções. **M** é o **Ver a mesa** das perguntas que têm esse botão (de novo, volta à pergunta). **D** abre o seu
  descarte e **O** o do oponente. Exemplo: `Q`, `X`, `A`, `L` anexa todos os DON!! ao 1º
  Personagem e ataca o Líder do oponente. Os atalhos não valem enquanto se escreve (chat, apelido), com a pesquisa do histórico aberta nem no tutorial.
- **Desfazer** volta para antes da sua última ação. **Replay** baixa um `.json` com a seed, as listas dos decks e todas as ações.
- **Assistir replay** (no topo da página inicial e no menu): carregue o `.json` (escolher ou arrastar), veja o resumo
  (jogadores, Líderes, ações, turnos e, se quiser, o resultado) e assista no modo **automático** ou **passo a passo**.
  A barra de baixo tem ⏮ início, ◀ ação anterior, ▶/❚❚, ▶| próxima ação, ⏭ fim, a barra de progresso (pula para
  qualquer ação) e a velocidade (0.25× a 8×; em 8× sem animações). Atalhos: espaço, ← →, Home, End, + e −.
  Antes de cada ação, a mesa mostra o **clique/seleção do jogador** (contorno nas cartas e nos DON!! tocados, o toque e
  uma legenda como "Luffy: Atacar Zoro com Nami" ou "Nami: Não usar Counter"); a barra repete a frase por escrito. No
  passo a passo, o contorno fica parado na "Próxima ação" até você avançar. Para ver só a mesa, desligue "Cliques no
  replay" (nas configurações, ao abrir o replay ou no botão 👆 da barra).
  Replays antigos continuam abrindo (são convertidos para a versão atual); os que não trazem as listas precisam
  que os decks ainda existam.
- **Trecho em vídeo ou GIF** ("jogada da semana" para Reels): no replay, **✂ Trecho** na barra abre o painel. Vá até
  onde o trecho começa e toque em **Marcar início**; depois, até onde termina, e em **Marcar fim** (o trecho fica
  marcado em amarelo na barra, com a duração). **Baixar vídeo** grava o vídeo vertical 1080 × 1920 (MP4 onde o
  navegador grava, como o Safari e o Chrome recente; WebM no Firefox) em tempo real, então a aba precisa ficar aberta;
  **Baixar GIF** sai em 360 × 640, em poucos segundos. Cada ação vira um quadro: a mesa vista por quem assiste
  (Líder, Personagens, Stage, poder, DON!!, Vida, mão e deck em quantidade, topo do descarte), a seta do ataque e a
  carta jogada, o Counter e o efeito ativado ampliados no meio; a carta em
  destaque fica mais tempo na tela. **Nada escondido sai:** os quadros vêm do motor (`clipFrames`, em
  `packages/engine/src/clip.ts`) com a visão de espectador, sem revelar nada nem no fim de jogo (o `.json` do replay
  tem as duas mãos e os dois decks; o vídeo não). Ações que não mudam nada à vista não geram quadro, e o trecho para
  em 90 s (o limite dos Reels). Não aparece no replay embutido em apps parceiros nem no tutorial.
- Em **Opções de teste** (no menu, só para o perfil Dev), a **seed** controla o embaralhamento: a mesma seed com as mesmas jogadas
  reproduz a mesma partida.

### Idiomas

A interface inteira (menu, mesa, construtor de decks, online, torneios, estatísticas, configurações e mensagens de erro)
está em **português do Brasil, inglês, espanhol, japonês, francês e alemão**. A troca é pela **bandeira** 🇧🇷 🇬🇧 🇪🇸 🇯🇵 🇫🇷 🇩🇪,
na barra superior (ou na gaveta ☰ no celular), em **⚙️ Configurações** e no menu da partida. Na primeira visita o app segue
o idioma do navegador (desconhecido → inglês); a escolha fica guardada neste navegador.

O **texto das cartas** sai traduzido só em português (tradução automática revisável, ver abaixo); nos demais idiomas aparece o
original em inglês, como nas cartas oficiais. Nomes de cartas, DON!!, Blocker, Rush, Counter, Trigger e K.O. não se traduzem.

## Estrutura

A documentação técnica completa do produto (stacks, banco, cartas, partidas, torneios, transmissão ao vivo,
infraestrutura e capacidade da VPS, com medições) está em [`docs/documentacao-tecnica.md`](docs/documentacao-tecnica.md).
O que vem pela frente, em ordem e com o que já foi feito marcado, está em [`docs/roadmap.md`](docs/roadmap.md).

```
packages/engine   Motor de regras em TypeScript puro (sem dependências), bot e testes
apps/server       API Fastify + SQLite (node:sqlite); serve a interface compilada em produção
apps/web          Interface React + Vite
apps/web/public   Marca: favicon, logos do header (brand/) e ícones do app (icons/, manifest.webmanifest)
data/cards        Cartas provisórias (JSON)
data/decks        Listas dos decks
```

### Motor de regras (`packages/engine`)

- `applyAction(estado, ação) → novo estado`: função pura. O estado é JSON serializável e o RNG tem seed,
  então partidas são determinísticas e reproduzíveis.
- Efeitos, batalhas e dano são *frames* numa pilha. Quando um jogador precisa decidir algo (alvo, bloqueio,
  counter, trigger), o motor para em `state.pending` até a próxima ação.
- `legalActions(estado, jogador)` lista as ações possíveis (usada pela interface e pelo bot).
- O código do `applyAction` fica em `src/engine/`, um módulo por etapa: preparação (`setup`), ações (`apply`), fluxo de
  turno (`turn`), pilha de resolução (`stack`), efeitos disparados (`triggers`), batalha e dano (`battle`), passos de
  efeito (`effects`, `exec-step` e um arquivo por família em `steps/`), custos (`costs`), K.O. e substituição
  (`removal`), zonas (`zones`), além das consultas (`queries`, `conditions`, `options`). O `src/engine/index.ts` lista todos e reexporta a API; quem usa o motor importa
  de `@gumgum/engine` e não vê a divisão ([plano](docs/plano-divisao-motor-e-mesa.md)).
- Os efeitos das cartas são **dados**, escritos com uma DSL em `src/cards/scripts.ts`:

```ts
'ST01-015': { // Gum-Gum Jet Pistol
  abilities: [
    { timing: 'main', steps: [{ do: 'ko', target: { side: 'opponent', kinds: ['character'], upTo: 1, maxPower: 6000 } }] },
    { timing: 'trigger', steps: [{ do: 'useMainEffect' }] },
  ],
},
```

Como o motor é independente da interface, o mesmo código roda no servidor nas partidas online, com o servidor como
autoridade; `viewFor(estado, jogador, apelidos)` gera a visão de cada jogador, sem as cartas escondidas.

### Regras implementadas

- Preparação: deck de 50, 10 DON!!, 5 cartas na mão, mulligan, Vida conforme o líder
- Fases: Refresh (DON!! anexados voltam e tudo desvira), Draw (o primeiro jogador não compra no turno 1),
  DON!! (+2, ou +1 no primeiro turno), Main, End
- Ninguém ataca no próprio primeiro turno; personagens só atacam no turno seguinte, exceto com [Rush]
- Batalha: When Attacking, Blocker, Counter (personagens e eventos [Counter]), dano, [Trigger], K.O.
- Palavras-chave: Rush, Blocker, Double Attack, Banish, [DON!! xN], [Once Per Turn], [Activate: Main], [On Play]
- Limite de 5 personagens (substituição), Stage único
- Derrota: dano sem Vida, ou deck vazio
- Efeitos de substituição ("instead"), [End of Your Turn], custos DON!! −X, Vida virada para cima

As regras oficiais resumidas, o catálogo de interações (com os rulings da Bandai), as divergências conhecidas do motor
e o mapa das primitivas da DSL estão em [`docs/rules/`](docs/rules/README.md). Os efeitos automáticos disparados
resolvem em fila, como na regra 8-6 (primeiro os do jogador do turno, cada um depois do efeito que o disparou, e o
dono escolhe a ordem entre os seus). As divergências que ainda faltam corrigir estão em
[`docs/rules/divergencias.md`](docs/rules/divergencias.md), e as formas de efeito sem primitiva em
[`docs/rules/mapeamento-dsl.md`](docs/rules/mapeamento-dsl.md).

## Dados das cartas

As cartas vêm da [optcgapi.com](https://optcgapi.com/documentation) (e, se configurado, de outras fontes: veja
[Cadeia de fontes](#cadeia-de-fontes)) e ficam salvas no SQLite local. O jogo não consulta a API durante as partidas.

```bash
npm run cards:import                      # ST-01 e ST-02 (os decks de teste)
npm run cards:import -- ST-03 OP-01 P     # coleções específicas (ST-xx = starter deck, OP/EB/PRB = boosters, P = promocionais)
npm run cards:import -- --all             # tudo (coleções, starter decks e promocionais P-xxx)
npm run cards:import -- --dry-run ST-01   # mostra o resultado sem gravar
npm run cards:import -- --file resp.json  # importa uma resposta da optcgapi salva em arquivo (sem rede, só a optcgapi)
```

- Versões com arte alternativa (mesmo ID) são unificadas; cartas DON!! são ignoradas. Promo reimpressa em starter deck
  que a API manda com o número da imagem ("P-029_r1") entra com o número da carta ("P-029"); reimpressões promocionais de
  cartas de coleção e líderes só de evento (P-700, P-800, P-900) ficam de fora.
- **Limpeza:** o importador remove do nome a versão de impressão ("(Parallel)", "(025)", "(OP01-060)"…) e o evento das
  promos ("(One Piece Film Red)", "[Winner]"),
  separa do texto as notas de errata/reimpressão (campo `notes`), converte `"X" type` para `{X} type` e
  reconhece "Also treat this card's name as [X]" (campo `aliases`).
- **Tipos:** a API junta vários tipos com espaço ("Heart Pirates Supernovas"). O importador separa pelo maior
  tipo conhecido em `data/card-types.json` mais os tipos citados nos textos. Inclua tipos novos nessa lista.
- A resposta original de cada carta fica guardada (coluna `raw`) para poder remapear sem baixar de novo.
- Antes da primeira importação, o jogo usa dados **provisórios** de `data/cards` (escritos de memória). Eles nunca
  sobrescrevem cartas vindas da API.
- Os scripts de efeito (`packages/engine/src/cards/scripts.ts`) precisam ser conferidos contra o texto oficial.

### Cadeia de fontes

Cada carta pode vir de mais de uma fonte, numa ordem de prioridade definida no `deploy.env`:

```bash
CARD_SOURCES=punkrecords,optcgapi        # cartas lançadas (padrão: optcgapi)
SPOILER_SOURCES=cardkaizoku,optcgleaks   # spoilers (padrão: optcgleaks)
```

Fontes disponíveis: `optcgapi` e `punkrecords` (oficiais), `optcgleaks` (spoilers), `cardkaizoku` (as duas) e `optcggg`
(spoilers, só as imagens). O `sweetapp`
entra na frente quando o adaptador existir. Os adaptadores ficam em `apps/server/src/card-sources/`.

- **Por carta:** vale a primeira fonte da cadeia que tem a carta (gravada em `cards.source`, ex.: `api:cardkaizoku.com`).
  Campo **vazio** (atributo `""`, Vida do Líder, tipo cortado) é completado pela fonte seguinte; valor **diferente** não é
  misturado: vale o da fonte de maior prioridade.
- **Exceções do Cardkaizoku** (já errou contador, cor e poder): custo, poder, contador, Vida e cores vêm da fonte seguinte
  sempre que ela tem a carta. O texto dele só substitui o da fonte seguinte se o leitor de efeitos entender pelo menos
  tanto quanto (texto fora do padrão não pode derrubar a automação). O símbolo "➀" do site vira "①" e "DON!! −1" vira
  "DON!! -1".
- **Imagens:** o CDN do Cardkaizoku recusa links de fora, então a imagem (e as artes alternativas) vem da primeira fonte
  que tem imagem. Carta que só o Cardkaizoku tem aparece desenhada em HTML.
- **Só imagens (`optcggg`, provisória):** a página [optcg.gg/spoilers](https://www.optcg.gg/spoilers) traz o número e a
  foto da revelação de cada carta anunciada. Com `SPOILER_SOURCES=cardkaizoku,optcgleaks,optcggg`, a carta que as outras
  fontes trazem sem imagem fica com a dela (a do optcgleaks continua na frente). Os dados da carta nunca vêm desta fonte:
  ela não vence, não completa campos, não entra nas divergências, e a carta que só ela tem fica de fora. As fotos do EB06
  estão em japonês; a imagem oficial da Bandai entra no lugar quando a lista oficial publicar a carta. O site não publica
  termos de uso nem API: a fonte só entra quando é pedida e sai tirando o nome da variável (as imagens já copiadas para a
  CDN continuam nas cartas até a oficial chegar).
- **Lançada ou anunciada:** o Cardkaizoku mistura as duas. Como fonte oficial ele só traz coleções que outra fonte oficial
  (ou o banco) já tem, e promocionais que outra fonte tem ou que já estão à venda (com produto no TCGplayer). O resto
  (EB06, OP19, promos japonesas sem versão em inglês) entra pela cadeia de spoilers.
- **Relatório:** a importação mostra, por coleção, quantas cartas vieram de cada fonte, quantos campos foram completados e as
  divergências por campo. O detalhe carta a carta fica em `card-source-diff.json`, na pasta do banco (`apps/server/var/`
  ou `shared/` na VM), uma seção por importação (`official`, `official:sync`, `spoiler:OP18`…).
- Para trocar a cadeia de uma coleção sem risco: `CARD_SOURCES=cardkaizoku,optcgapi npm run cards:import -- --dry-run OP-05`
  e compare as contagens de automação; depois rode sem `--dry-run`. Na VM, o "Run workflow" do GitHub aceita `--all`
  em "Coleções para importar".
- **Termos de uso:** os termos do Cardkaizoku pedem autorização por escrito para reproduzir o conteúdo do site. Peça antes
  de ligar a fonte na produção.

**Punk Records** (`card-sources/punkrecords.ts`): [github.com/buhbbl/punk-records](https://github.com/buhbbl/punk-records) é um
espelho estático, em JSON, da lista oficial de cartas da Bandai (gerado pelo vegapull, atualizado toda semana e no dia de cada
lançamento), servido pelo GitHub sem API nem chave. Tem as mesmas cartas da optcgapi com o texto oficial, as artes alternativas
e as imagens nos domínios da Bandai (já aceitos pela CDN própria), em sete idiomas. Recomendado na frente da optcgapi
(`CARD_SOURCES=punkrecords,optcgapi`): a optcgapi deixa de ser ponto único de falha e completa o que faltar.

- **Como lê:** `<PUNK_RECORDS_BASE>/<idioma>/packs.json` (coleções, com o código "OP-01" em `title_parts.label`) e um arquivo
  por coleção pedida em `<idioma>/data/<pacote>.json`; `--all` baixa os 62. "P" são os pacotes "Promotion card" e "Other Product
  Card". Coleção que ainda não existe no repositório simplesmente não vem (sem erro).
- **Mapeamento:** cada impressão é uma linha; `OP01-016_p1`, `_p2`… viram artes da carta (rótulo "Parallel" na mesma coleção,
  "SP", "Treasure Rare" ou o produto de origem: "Promo", "Other Product Card", "ONE PIECE CARD THE BEST (PRB-01)"); `_r1` é
  reimpressão com a mesma ilustração e fica de fora. Impressões de uma carta de outra coleção (a promo de uma carta de coleção,
  a SP de uma carta antiga) só somam artes à carta já gravada (`artOnly`, como na optcgapi). Nos Líderes o custo é a Vida; raridade por extenso vira sigla (`SuperRare` → `SR`, `SecretRare` → `SEC`,
  `Promo` → `PR`…); `null` em poder e custo é 0 (poder 0 da Otama, Evento de custo 0). No texto, o custo "➁" vira "②",
  "<Slash>" vira `"Slash"`, e o `[Trigger]` que vem junto do efeito é separado.
- Só lista o que a Bandai já publicou: serve em `CARD_SOURCES`, não em `SPOILER_SOURCES`.
- `PUNK_RECORDS_LANG` troca o idioma dos dados (`english-asia` tem 32 promos a mais, `japanese` 16 promos só japonesas);
  `PUNK_RECORDS_BASE` aponta para um fork ou espelho.

### Spoilers (coleções ainda não lançadas)

A optcgapi só publica uma coleção depois do lançamento. As cartas já anunciadas (hoje EB06 e OP19; com o Cardkaizoku na cadeia,
também promocionais ainda sem versão em inglês) entram no jogo como **spoilers**, com a etiqueta **SPOILER**, e viram cartas oficiais sozinhas
quando a API publica a coleção ou, no dia do lançamento, pela lista oficial da Bandai (o que vier primeiro).

Cada coleção futura tem um arquivo `data/spoilers/<coleção>.json`:

```json
{
  "set": "OP18",
  "title": "The Dominance of God (OP-18)",
  "release": "2026-11-20",
  "feed": true,
  "source": "optcgleaks.com",
  "url": "https://optcgleaks.com/op18",
  "cards": []
}
```

`release` (data de lançamento) define a ordem das coleções: a de data mais cedo que ainda tem cartas de spoiler é a
"próxima coleção" dos modos "+ spoilers" fora do Livre (veja [Formatos](#formatos)). Arquivo sem `release` (starters,
promos) nunca é a próxima coleção; os Starter Decks em spoiler valem junto com ela, sem precisar de data.

- **Busca automática** (`"feed": true`; arquivos antigos com `"feed": "optcgleaks"` também valem): o servidor baixa as
  cartas reveladas das fontes de `SPOILER_SOURCES`, juntadas pela [cadeia](#cadeia-de-fontes):
  - [optcgleaks.com](https://optcgleaks.com/) (`https://images.optcgleaks.com/<coleção>/<coleção>.json`), com textos em
    inglês e imagens. Ficam de fora as cartas ainda sem número ("EB05-XXX"). As outras imagens de cada carta ("Alt-Art",
    "Treasure Rare"…) e as cartas de outras coleções reimpressas com arte nova (`sp_cards`) entram como
    [artes alternativas](#artes-alternativas).
  - [cardkaizoku.com](https://www.cardkaizoku.com/spoilers) (`https://cdn.cardkaizoku.com/manifest.json` aponta o arquivo
    com todas as cartas do site), sem imagens. Carta com o texto ainda não revelado fica de fora.
  - [optcg.gg](https://www.optcg.gg/spoilers) (`optcggg`, opcional), só as imagens.

  Uma carta que sai de todas as fontes sai do banco; uma resposta vazia, ou uma rodada em que alguma fonte falhou, não
  apaga nada, e a carta que chega sem imagem fica com a que já tinha. Uma fonte que não tem a coleção (404) não conta como erro. Para acompanhar uma coleção nova, basta criar o
  arquivo dela. O arquivo `p.json` acompanha as promocionais: as que já são oficiais no banco não viram spoiler.
- **Cartas escritas à mão** (`cards`): mesmos campos de `data/cards` (`CardData`) e têm prioridade sobre as baixadas,
  para corrigir um erro do site ou incluir uma carta de outra fonte. `source`/`url` do arquivo valem para essas cartas;
  cada uma pode ter o seu `"spoiler": { "source": "...", "url": "..." }`. A carta sem `imageUrl` no arquivo ganha a
  imagem da primeira fonte de `SPOILER_SOURCES` que a tem. Cartas sem número, nome ou categoria são ignoradas
  e aparecem no log. Uma carta apagada do arquivo sai do banco.
  Hoje o `p.json` tem três: P-108 (à venda em inglês, mas o Cardkaizoku a traz sem o texto e nenhuma fonte oficial a tem),
  P-158 (Promotion Pack Vol.10 do Japão, ainda em nenhuma das fontes) e o Líder P-163 (o Cardkaizoku o traz sem a Vida).
  O `eb06.json` tem uma: EB06-016 Kuro (o Cardkaizoku traz o custo como "give up to 1 … DON!!", mas na carta japonesa
  é preciso dar 1 DON!!; com "up to 1" o efeito sairia de graça).
  Quando a fonte passar a trazer a carta completa, apague-a do arquivo. Um teste (`apps/server/test/spoilers.test.ts`)
  confere que toda carta escrita à mão tem os campos essenciais, é lida inteira pelo motor e tem a tradução completa.
- **Troca automática:** ao iniciar e a cada `SPOILER_SYNC` horas, o servidor primeiro baixa os spoilers e depois procura as
  coleções na API (`/allSets/`, `/allDecks/` e, se a coleção ainda não estiver listada, `/sets/card/<id>/`; promocionais em
  `/allPromos/`). Quando a coleção sai, ela é importada inteira, passando pela cadeia de `CARD_SOURCES`: os dados e a
  imagem oficiais substituem os do spoiler e a etiqueta some. Os decks
  continuam iguais, porque o número da carta não muda. Coleções já oficiais não são mais buscadas no site de spoilers.
  Para fazer tudo na hora: `npm run cards:import -- --spoilers`.
- **No dia do lançamento, sem esperar a optcgapi** (`CARD_RELEASE_SOURCE`, ligado por padrão): a optcgapi copia a lista
  oficial da Bandai e costuma publicar a coleção dias depois. Quando a data de lançamento chega (meia-noite no
  horário de Brasília) e a API ainda não tem a coleção, a sincronização lê a página dela na
  [lista oficial em inglês](https://en.onepiece-cardgame.com/cardlist/) e as cartas viram oficiais com os dados e o
  texto da carta impressa (`cards.source = api:en.onepiece-cardgame.com`). A lista entra no lugar da optcgapi na
  [cadeia](#cadeia-de-fontes), então as outras fontes continuam valendo na ordem configurada.
  - **A data de lançamento** é a "Release Date" da [página de produtos da Bandai](https://en.onepiece-cardgame.com/products/)
    (boosters e starter decks), lida a cada rodada enquanto a coleção está em spoiler: um adiamento ou uma
    antecipação vale sem mexer em nada. O `release` do arquivo só vale quando a página está fora do ar ou não tem a
    coleção; se as duas datas divergem, o log avisa. Sem data em nenhum dos dois (promocionais), a coleção continua
    em spoiler, assim como a carta que a lista ainda não tem.
  - As imagens da lista só abrem no site dela: com a [CDN própria](#cdn-própria-das-imagens-cloudflare-r2) a carta
    fica com a imagem oficial e as paralelas da lista viram artes; sem a CDN, fica com a imagem e as artes que já
    tinha (as do site de spoilers).
  - Enquanto a API não publica, a cada rodada a lista é relida (as paralelas e as correções entram depois do
    lançamento) e a API continua sendo consultada. Quando ela publica, a importação dela vale, como sempre, e a lista
    não é mais consultada para essa coleção.
  - Além das rodadas de `SPOILER_SYNC`, o servidor marca uma rodada para 00:01 (Brasília) de cada dia de lançamento
    (as datas dos arquivos e, depois de cada rodada, as da página), então a coleção vira oficial no primeiro minuto do dia.
- Uma carta que já veio da API nunca é sobrescrita por um spoiler, então não é preciso limpar os arquivos depois do lançamento.
- No construtor de decks, o filtro de coleção tem a opção "Só spoilers" e marca as coleções com "(spoilers)".
- Deck com spoiler não entra na ranqueada nem em torneio, sala privada ou treino sem spoilers (veja [Formatos](#formatos)),
  e a partida com ele não conta nas estatísticas. Com spoilers, fora do Livre, só valem a próxima coleção a ser
  lançada e os Starter Decks ainda não lançados (veja [Formatos](#formatos)). Na carta, a etiqueta **SPOILER** fica junto das tags de efeito, abaixo do poder.
  Quando a coleção sai e a etiqueta some, o mesmo deck passa a valer em todo lugar.
- O [cardkaizoku.com](https://www.cardkaizoku.com/spoilers) costuma revelar antes e tem promocionais que as outras fontes não
  têm, mas errou contador, cor e poder em algumas e as imagens dele só abrem no próprio site. Por isso fica desligado por
  padrão e, quando ligado, esses campos e a imagem vêm da fonte seguinte (veja [Cadeia de fontes](#cadeia-de-fontes)).

### Imagens

Com `CARD_IMAGES=on` (padrão), o navegador carrega as imagens direto das URLs informadas pela API, e cada jogador
pode desligá-las nas configurações. Com `CARD_IMAGES=off`, o servidor remove as URLs de todas as respostas e o
jogo usa só as cartas desenhadas em HTML (nome, custo, poder, texto). Se uma imagem falhar ao carregar, a carta
desenhada é usada automaticamente.

### CDN própria das imagens (Cloudflare R2)

Com a CDN configurada, cada imagem é baixada **uma vez** da fonte (optcgapi, optcgleaks), gravada num bucket do
Cloudflare R2 e a carta passa a apontar para lá. O jogo deixa de depender dos sites de terceiros para mostrar as
imagens, e o parceiro SweetApp pode usar a mesma CDN. Código em `apps/server/src/card-cdn/`.

- **Endereços:** `<CARD_CDN_URL>/<coleção>/<idioma>/<arte>.<ext>?v=<hash>` (ex.: `/OP01/en/OP01-016_p1.jpg?v=3f2a…`). A
  chave de uma arte não muda; o `?v=` é o hash do conteúdo e muda quando a imagem muda, então o cache é de um ano
  (`immutable`).
- **Índice para parceiros:** `<CARD_CDN_URL>/index.json` (`schemaVersion: 1`): número da carta → nome, coleção, `spoiler`,
  imagem principal e artes, só das cartas que já estão na CDN. Atualizado a cada rodada que copia ou reaproveita imagens.
- **Quando copia:** no fim de toda importação (`cards:import`), em cada rodada da sincronização dos spoilers (até 500
  imagens novas por rodada) e à mão com `npm run cards:import -- --images` (use para a primeira carga, ~5 mil imagens).
  Reimportar uma carta não baixa a imagem de novo (tabela `card_images`: endereço de origem → objeto no bucket).
- **Nunca copia** de origens fora da lista do `/card-img/` (optcgapi, optcgleaks): imagens do Cardkaizoku ficam de fora
  pelos termos de uso do site. Uma imagem que falha fica com o endereço original e é tentada de novo na próxima rodada.
- O kit de divulgação dos torneios continua usando `/card-img/` (origem `cdn`), com o cache do Nginx.

**Imagens oficiais da Bandai** (`card-cdn/official.ts`): carta sem imagem em nenhuma fonte de dados (promos japonesas,
cartas que só o Cardkaizoku tem), com um desenho provisório (o SVG que a optcgapi manda em algumas promos de evento)
ou de spoiler (com a foto do site de spoilers) procura a imagem nas listas oficiais, na ordem de `CARD_IMAGE_SOURCES`: inglês (`en.onepiece-cardgame.com`), inglês
da Ásia (`asia-en.onepiece-cardgame.com`) e japonês (`www.onepiece-cardgame.com`).

- Só as coleções das cartas que faltam são consultadas (promocionais: as séries "Promotion card" e "Other Product
  Card"), cada uma no máximo uma vez por dia, com 1 s entre as páginas. O que a lista mostra fica guardado
  (`card_official_images`): reimportar a carta não consulta a Bandai de novo.
- A primeira região que tem a carta vence. A impressão base vira a imagem; as outras (`_p1`…) viram artes, com o
  produto de origem como rótulo. Imagem japonesa vai para a CDN como `/P/jp/P-152.png` e a carta ganha `imageLang: "jp"`.
- Desenho provisório recusado fica registrado (não é baixado de novo) e, na rodada seguinte, a carta procura a oficial.
- **Spoilers:** a lista oficial publica a coleção antes do lançamento (OP18: as 119 cartas uma semana antes). O spoiler
  que a lista já tem troca a foto da revelação (optcgleaks) pela imagem oficial e fica com ela nas rodadas seguintes,
  mesmo com o site de spoilers mandando a foto de novo; o que a lista ainda não tem continua com a do site. No
  lançamento, a importação oficial manda a imagem dela, como sempre. Para trocar na hora: `npm run cards:import -- --images`.
- Tudo roda junto da cópia para a CDN (importação, sincronização dos spoilers e `--images`).

**Imagens que vêm por fora** (`card-cdn/local.ts`): promos que nenhuma fonte tem (as da China, por exemplo) entram de
uma pasta de PNG/JPEG/WebP:

```bash
npm run cards:import -- --images-from ./promos-cn --images-lang cn --images-label "Promo China"
```

- Nome do arquivo: `<número da carta>[_<sufixo>].png` (ou `.jpg`, `.webp`), ex.: `P-123.png` para a impressão base e
  `P-123_cn1.png` para uma variante. A carta precisa já existir no banco; arquivo com nome fora do padrão, de carta
  desconhecida, que não é imagem ou acima de 4 MB é ignorado (com aviso). `--images-lang` é o idioma da chave na CDN
  (padrão `cn`); `--images-label` é o rótulo das artes (opcional).
- Chave no bucket: `<coleção>/<idioma>/<nome>.<ext>` (ex.: `/P/cn/P-123.png`), com o mesmo cache de um ano e `?v=`.
  Rodar de novo com a mesma pasta não sobe nada; um arquivo que mudou sobe e troca o `?v=`.
- A impressão base vira a imagem da carta quando ela não tem nenhuma (a carta ganha `imageLang`); se a carta já tem
  imagem (fonte de dados ou lista oficial da Bandai), vira arte alternativa, como as variantes. O id da arte é o nome
  do arquivo (`P-123_cn1`), e `P-123_cn` para a base.
- O que entrou fica em `card_local_images` e é reaplicado em toda rodada da CDN: reimportar a carta ou sincronizar os
  spoilers não desfaz nada. O `index.json` dos parceiros passa a listar essas imagens na mesma rodada.

**Configuração no Cloudflare (uma vez):**

1. O domínio público do bucket precisa estar no Cloudflare. O `gumgumfight.app` usa o DNS da Hostinger; o caminho mais
   simples é levar só o `gumgumfight.cloud` para o Cloudflare (plano grátis: trocar os nameservers na Hostinger e
   recriar os registros A de `@` e `www` para a VPS) e usar `cards.gumgumfight.cloud`.
2. **R2 → Create bucket** (ex.: `ggf-cards`). Em **Settings → Custom Domains**, conecte `cards.gumgumfight.cloud`.
3. Em **Settings → CORS policy**, libere leitura (`GET`, `HEAD`) para `https://gumgumfight.app` e as origens dos
   parceiros (SweetApp).
4. **R2 → Manage API tokens → Create API token** com *Object Read & Write* só nesse bucket. Guarde o Access Key ID e o
   Secret (aparecem uma vez) e o Account ID.
5. No `shared/deploy.env` da VPS:
   ```bash
   CARD_CDN_URL=https://cards.gumgumfight.cloud
   R2_ACCOUNT_ID=<account id>
   R2_BUCKET=ggf-cards
   R2_ACCESS_KEY_ID=<access key id>
   R2_SECRET_ACCESS_KEY=<secret>
   ```
   Rode `deploy/bootstrap-hostinger.sh` de novo (cria a rota `/card-img/cdn/` no Nginx) e faça a primeira carga pelo
   "Run workflow" do GitHub com `--images` em "Coleções para importar" (o deploy já lê o `deploy.env`). Na VPS, à mão:
   `cd ~/apps/gumgumfight && set -a && . shared/deploy.env && set +a && DB_PATH=shared/gumgum.db node current/server/import-cards.mjs --images`.

### Artes alternativas

A importação guarda as outras impressões de cada carta (Parallel, Alternate Art, SP, Manga, promos) em `arts`; as
reimpressões com a mesma ilustração ficam de fora. No construtor de decks, **Aplicar artes alternativas** põe a primeira
arte alternativa em todas as cartas do deck que têm uma, e o ícone de paleta na linha da carta (ou o botão **Arte** do
Líder) abre o seletor para trocar uma por uma. A escolha é salva no deck (`decks.arts`), não muda o deck nas
estatísticas e aparece na mesa para os dois jogadores (o oponente só vê a arte das cartas que estão à vista).
Com `CARD_IMAGES=off`, as artes somem junto com as imagens.

- **Carta antiga reimpressa numa coleção nova** (a SP do Loki OP17-119 dentro do OP-18): a resposta da coleção nova traz
  só essa impressão, sem a original. A carta que já está no banco fica como está (dados e imagem) e só ganha a arte;
  as outras fontes da cadeia não são consultadas para a coleção dela.
- **Coleção ainda em spoiler:** as artes vêm do optcgleaks (hoje, OP18: 35 artes em 29 cartas da coleção e 7 em 6
  cartas antigas) e ficam marcadas como provisórias (`CardArt.spoiler`, a coleção do feed). A cada rodada valem as que
  o site tem. Quando a importação oficial traz arte nova da carta, as do site saem (a mesma arte chega com o
  identificador oficial, e um deck que tinha a do site volta para a imagem normal); enquanto a fonte oficial não tem
  as artes da carta, as do site continuam.

### Textos em português

Cada jogador escolhe "Português" ou "English" em **⚙️ Configurações** (modal no menu) ou no menu da partida (a escolha
fica salva no navegador).

### Tema escuro

Em **⚙️ Configurações** (modal aberto pelo botão no menu, ou no menu da partida), "Tema" alterna entre **Automático** (segue o tema do aparelho,
inclusive quando ele muda), **Claro** e **Escuro**. A escolha fica salva no navegador e é aplicada antes da página
carregar, sem piscar o tema claro. As cores das cartas, dos DON!! e dos dados não mudam com o tema.

- **Tradução automática:** feita por regras em `packages/engine/src/i18n/pt.ts`. Os textos do jogo seguem modelos
  fixos, então a maior parte é traduzida sem serviço externo. Trechos não reconhecidos ficam em inglês e a carta é
  marcada como "tradução parcial". O painel da carta sempre tem o link "ver original".
- **Traduções revisadas:** `data/translations/pt.json` (`{ "cards": { "OP01-001": { "text": "...", "trigger": "..." } } }`)
  tem prioridade sobre a automática. `GET /api/translations/pending` lista as cartas com tradução parcial, para revisão.
  `npm run translations:check -w @gumgum/server` traduz a base inteira e lista as traduções parciais e as suspeitas
  (número, nome, tipo ou palavra-chave que só aparece de um lado), para conferir depois de cada coleção nova.
- Nomes de cartas, tipos ({Straw Hat Crew}) e palavras-chave (Rush, Blocker, Counter, Trigger...) ficam no original,
  como nas cartas físicas.

### Som

O jogo tem efeitos sonoros (cartas, DON!!, ataques, dano, dados, chat e o resultado) e músicas instrumentais, com instrumentos de verdade:
"Maré Mansa" no menu e, na partida, uma de três faixas à escolha em **Música da partida** ("Aventura", "Intensa" ou "Lofi";
dá para trocar no meio do jogo, pelo menu da mesa, e quem escolhe ouve a faixa na hora). Em **⚙️ Configurações** há um volume para os efeitos e outro para a música,
com botão de mudo, guardados no navegador. Os dois começam em **20%** (quem já tinha as configurações salvas fica com o
volume que estava). O som só começa depois do primeiro toque na página (regra dos
navegadores) e, no iPhone, respeita a chave de silencioso. Os efeitos são CC0 (Kenney e OpenGameArt) e a música foi
composta para o projeto: veja `apps/web/src/assets/audio/CREDITS.md`.

### No celular (app instalado, tela acesa e notificações)

O site é um PWA: dá para instalar na tela de início e ele abre em tela cheia, como um aplicativo, sem passar por loja.

- **Instalar:** no celular, o menu inicial mostra um convite. No Chrome/Android, o botão **Instalar** abre o pedido do
  navegador; no iPhone/iPad, o convite ensina o caminho (Compartilhar → "Adicionar à Tela de Início"). "Agora não"
  esconde o convite por 30 dias. A opção **Instalar o app** em **⚙️ Configurações** fica sempre disponível.
- **Tela sempre acesa** (ligada por padrão, em **⚙️ Configurações** e no menu da partida): enquanto você joga, assiste
  ou vê um replay, a tela do celular não apaga (Wake Lock). No menu, a tela apaga normalmente.
- **Notificações** (desligadas por padrão; só ligam quando a pessoa ativa em **⚙️ Configurações** e aceita o pedido
  do navegador): avisos no celular com o app em segundo plano ou fechado. Dá para escolher os tipos:
  - **Partidas online:** o oponente entrou na sala que você criou (ou a fila encontrou uma partida) e chegou a sua vez
    (no máximo um aviso a cada 30 s). O app conta ao servidor quando sai da tela; com ele na tela, nada é enviado.
  - **Gente na fila** (ligado por padrão): alguém entrou na fila ranqueada ou de partida rápida e está esperando
    oponente há 10 s. Vai para todos, com o modo e o formato e sem dizer quem é, menos para quem está na fila, jogando
    ou com o app aberto. No máximo um aviso por hora em cada aparelho, e nenhum das 22h às 8h no horário local dele.
  - **Torneios:** check-in aberto (para quem ainda não confirmou), rodada nova (com o oponente e o prazo de
    tolerância, ou o aviso de bye) e oponente esperando você na sala.
  - **Amigos:** pedido de amizade, amizade aceita, convite para partida (veja
    [Amigos e convite direto](#amigos-e-convite-direto)) e convite para um bando.
  - **Liga:** a liga começou, última semana, você foi ultrapassado, seu bando subiu e o resultado final (veja
    [Bandos e liga por pontos](#bandos-e-liga-por-pontos)).

  Tocar no aviso abre o app direto na partida ou na página do torneio. Desligar cancela a inscrição deste navegador no
  servidor. No iPhone/iPad, as notificações só funcionam com o app instalado na tela de início (iOS 16.4 ou mais novo).
  Os textos saem no idioma escolhido no app.

O service worker (`/sw.js`, gerado a partir de `apps/web/src/service-worker.js` pelo plugin em `vite.config.ts`)
guarda a casca do app para abrir rápido e sem internet (a página sempre é buscada primeiro na rede, então um deploy
aparece na hora) e mostra as notificações. As notificações não dependem de serviço pago: o servidor assina e cifra
cada mensagem (VAPID e RFC 8291, em `apps/server/src/push/`) e a entrega ao serviço de push do navegador (Google,
Mozilla, Microsoft ou Apple). As chaves nascem sozinhas no banco; não há nada para configurar no deploy.

## Testes

```bash
npm test                                   # regras, tradução, importador, API, 200 partidas bot x bot, as lições do tutorial e os desafios do dia
npm run simulate -w @gumgum/engine -- 500  # estatísticas de N partidas bot x bot
npm run fingerprint -w @gumgum/engine      # hash de 640 partidas com sementes fixas: igual antes e depois de mover código do motor
npm run typecheck
npm run e2e                                # testes de ponta a ponta no navegador (Playwright)
```

### Testes de ponta a ponta (Playwright)

`npm run e2e` compila o web e roda os fluxos de `e2e/` num navegador de verdade, contra o servidor de verdade com um
banco novo (em `e2e/.tmp/`, apagado a cada execução): partida contra o bot do menu ao fim de jogo (com o **Auto**, cerca
de 2 minutos), desistir pelo menu da mesa, abrir os boosters do Selado e as partidas online com dois navegadores — na
**Partida rápida** (fila, a mão do oponente escondida, o turno passando de um para o outro, recarregar a página no meio
e voltar para a mesma sala, desistência), na **espera pela fila** (o cartão de dicas, a mão de teste, a busca
minimizada que segue para as estatísticas, a pergunta "Sair da fila?" ao abrir o construtor e a partida que chega
com o jogador em outra tela, e os spoilers novos alternando com as dicas e abrindo ampliados) e na **Ranqueada** com duas contas de teste (o bounty de quem vence sobe), e
um **torneio** do começo ao fim (o organizador cria, os jogadores se inscrevem pelo link de convite, a rodada abre, a
partida é jogada na sala do torneio, o resultado entra sozinho e o torneio termina com a classificação), um **torneio
privado** (`e2e/tournament-private.spec.ts`: fora da lista e do endereço para quem não foi convidado, a entrada pelo link
de convite, o link novo que invalida o antigo e a remoção de uma pessoa), a **chave montada pelo organizador**
(`e2e/tournament-bracket.spec.ts`: no torneio privado em eliminação simples, ele troca jogadores e o bye de lugar na
chave em árvore, salva, e a primeira rodada sai com as mesas como ele deixou) e um **torneio
com ingresso** (`e2e/tickets.spec.ts`: a loja cadastrada pelo organizador, o aviso de pedido pago mandado pelo teste
com a assinatura do Shopify, o ingresso que cai na conta e o segundo ingresso repassado por código). A mesa também
é testada com o mouse e o teclado (`e2e/table.spec.ts`): arrastar um DON!! até o Líder e de volta, segurar o clique numa
carta, reordenar a mão, arrastar uma carta para o campo, atacar arrastando o Líder e os atalhos de teclado. Os três
modelos da mesa em pé do desktop também (`e2e/board-layout.spec.ts`): em cada um, nenhuma zona sai da tela nem da
própria metade, e o modelo se troca pelo menu da partida. O gibi das
lições sem mesa do tutorial também (`e2e/tutorial.spec.ts`): virar a página pelo botão e puxando a ponta. E a tela
virando como página ao entrar e sair das seções do menu (`e2e/screen-turn.spec.ts`). E o painel do desafio do dia no
celular, que recolhido não cobre o lado do oponente (`e2e/daily.spec.ts`). E o chat de quem assiste
(`e2e/spectator-chat.spec.ts`): dois espectadores conversando na aba do painel, a conta das mensagens novas e os
jogadores sem a conversa. E os bandos com a liga
(`e2e/league.spec.ts`): o capitão cria o bando, o amigo entra pelo convite, o admin cria a liga e dá pontos, e a
classificação aparece com a mini logo na frente do nome; a mini logo na faixa do nome numa partida online, o convite de
amigo para o bando, o pódio de uma liga encerrada e o troféu no perfil; a liga de loja com o torneio da semana salvo
pelo Organizador e o selo de bando verificado. As
contas de teste são criadas direto no banco temporário, com as funções do servidor (`e2e/support/account-cli.ts`): não
há rota de login de teste. Os testes marcados com `@iphone` rodam também no iPhone 13 com o WebKit, o motor do Safari
(onde os boosters abertos já saíram do lugar), entre eles a inscrição num torneio pelo celular.

```bash
npx playwright install chromium webkit     # uma vez: os navegadores do Playwright
npm run e2e                                # tudo (desktop e iphone)
npm run e2e -- --project=iphone            # só o iPhone; -g "boosters" filtra pelo nome; --headed mostra o navegador
```

Sem o WebKit instalado, o projeto `iphone` roda no Chromium com a tela e o toque do iPhone (e avisa). A porta padrão é
3410 (`E2E_PORT` muda). No workflow **CI e deploy**, o job "Testes de ponta a ponta" roda em Chromium e WebKit no pull request
(e no "Run workflow"), uma vez por mudança, e guarda o relatório e os traces quando falha. Ele não roda no push e o
deploy da `main` não espera por ele. Os textos dos testes vêm do dicionário pt-BR
pela chave, e um erro não tratado na página reprova o teste. O plano e o que ficou de fora estão em
[`docs/plano-testes-e2e.md`](docs/plano-testes-e2e.md).

## API

A interface web usa a mesma API HTTP do servidor; a tabela completa de rotas, com quem pode chamar cada uma
(público, navegador, sessão, dono, organizador, Judge, Streamer, Admin, token de parceiro), está no
[Apêndice B da documentação técnica](docs/documentacao-tecnica.md#b-rotas-da-api). As rotas que qualquer um
pode chamar sem login nem token:

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/health` | Verificação de saúde |
| GET | `/api/config` | Configurações públicas (imagens ligadas? Client ID do Google, chave pública das notificações) |
| GET | `/api/cards?set=` · `/api/cards/:id` | Cartas (opcionalmente por coleção) |
| GET | `/api/decks` · `/api/decks/:id` | Decks prontos e da comunidade, com validação por formato; `mine=1` filtra os seus (navegador ou conta) |
| GET | `/api/stats/meta` · `/api/stats` · `/api/stats/trend?weeks=` · `/api/stats/cards?leader=` | Estatísticas gerais: filtros, totais, Líderes, matchups, tendência semanal e cartas de um Líder |
| GET | `/api/stats/decks?leader=` | Decks de um Líder (mesmos filtros de `/api/stats`): cartas no deck, deck médio e decks populares |
| GET | `/api/stats/suggestions?leader=` | Números de um Líder para as sugestões do construtor (mesmos filtros de `/api/stats`): partidas e vitórias do Líder, de cada carta e o Deck médio |
| GET | `/api/stats/global?queue=` · `/api/stats/global/trend?queue=&weeks=` · `/api/stats/global/compare?queue=&format=` | Meta global (TCG Matchmaking): Líderes e matchups de uma fila, tendência e a comparação com as partidas daqui (404 sem a chave) |
| GET | `/api/online/stats` · `/api/online/live` · `/api/online/rooms/:id` | Contadores do menu, partidas para assistir e o resumo de uma sala |
| GET · POST | `/api/yonko/active` · `/api/yonko/tables` · `/api/yonko/tables/join` · `/api/yonko/tables/:id/…` | Mesas online do Yonko: as suas (com o token), criar, entrar pelo código, o canal `events` (SSE) e os pedidos da mesa (`deck`, `ready`, `rules`, `bot`, `clear`, `start`, `action`, `reopen`, `leave`), todos com o token do lugar |
| GET | `/api/tournaments` · `/api/tournaments/:id` | Torneios e o detalhe de um torneio (o que quem pede pode fazer vem na resposta) |
| GET | `/api/sponsors` · `/api/support` · `/api/support/supporters` | Lojas parceiras, apoio ao projeto e lista pública de apoiadores |
| GET | `/api/crews?q=` · `/api/crews/:id` · `/api/crews/code/:code` · `/api/crews/:id/logo` · `/api/crews/:id/league` | Bandos: a lista (com busca), a página de um bando, o bando de um convite, a logo e a posição nas ligas em andamento |
| GET | `/api/leagues` · `/api/leagues/:id` | Ligas publicadas e uma liga: regras, torneios e as classificações de jogadores e de bandos (com login, também a posição e o extrato de quem pede) |
| POST | `/api/monitor/errors` | Relato de erro do navegador para o monitoramento (`{kind, message, stack?, url?, release?}`; 20 por IP a cada 10 min) |
| GET · POST | `/api/daily[?brief=1]` · `/api/daily/play` | Desafio do dia: enunciado, mesa (visão do jogador), resultado e sequência; e a tentativa (as jogadas), conferida no servidor (com o código do navegador) |
| POST | `/api/daily/hint` | A dica do desafio, para quem já terminou uma tentativa sem resolver (fica marcada no resultado) |

Filtros de `/api/stats` e `/api/stats/cards`: `format` (standard, egb), `queue` (casual, ranked, tournament), `opponent` (bot,
human), `by` (human = padrão, bot = simulações bot x bot de versões antigas), `tiers` (ids separados por vírgula), `leader`, `oppLeader`,
`first` (first, second), `days`, `mine=1` e `deck`. Com o apoio configurado, a ranqueada e os torneios (`queue`) só saem para quem tem o
plano Capitão, salvo com `mine=1`.

Para apps parceiros (tokens e OAuth), veja [API para parceiros](#api-para-parceiros-apps-que-agem-em-nome-do-usuário).

## Aviso

Projeto de fã, sem fins lucrativos e sem vínculo com Bandai, Toei Animation ou Shueisha. One Piece e
One Piece Card Game são marcas de seus respectivos donos.
