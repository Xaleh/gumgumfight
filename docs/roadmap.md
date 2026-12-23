# Roadmap do GumGum Fight

Lista do que queremos construir, em ordem. Cada item tem um ID (fase + número, ex.: `B1`), uma caixa que é marcada
quando o item fica pronto e o campo **Feito em**, com a data e o link do PR.

- Para implementar, abra uma sessão do Claude Code e use o texto da seção [Como pedir um item](#como-pedir-um-item).
- Com `PRÓXIMO`, a sessão pega o **primeiro item ainda `[ ]`, na ordem das fases** (A antes de B, B1 antes de B2).
  Para fazer outro antes, troque `PRÓXIMO` pelo ID.
- Item grande (marcado com 🧱) vira um `docs/plano-<nome>.md` com fases próprias. Cada PR entrega uma fase, e o item
  só ganha `[x]` quando a última fase fica pronta. Até lá, as fases concluídas são anotadas numa linha **Progresso** do item (logo acima do **Feito em**).
- A ordem pode mudar a qualquer momento: é só mover o item (e trocar o ID, se mudar de fase) neste arquivo.
- Cada item também é um card no Trello (quadro **GumGum Fight**, lista **Planejamento**), com o ID no início do
  título. A sessão move o card para **Em execução** e **Em teste/Validação**; **Concluído** fica com o dono do
  projeto, depois do merge. Se um item mudar de ID aqui, renomeie o card também.

## Regras para todo item

1. **Regras de jogo no motor.** Tudo que decide jogo (validação, efeitos, cálculo de letal, avaliação de jogada) fica em
   `packages/engine`, em TypeScript puro, sem dependências. A interface e o servidor só chamam o motor.
2. **O servidor é a autoridade.** O cliente nunca decide resultado, sorteio, embaralhamento nem recompensa. Ações
   vindas do navegador são validadas no servidor.
3. **Nenhuma informação escondida vaza.** Mão, deck, Vida virada e cartas do oponente só chegam a quem pode vê-las
   (`view.ts`). Isso vale para o espectador, o replay de partida em andamento, as análises, as rotas novas e o bot,
   que só usa o que um jogador veria (ou deduz, como em D2, sem espiar).
4. **Seis idiomas.** Todo texto novo da interface entra em `apps/web/src/i18n/` em pt-BR, en, es, ja, fr e de, com as
   mesmas chaves do pt-BR. Nomes de cartas e termos do jogo (DON!!, Blocker, Rush, Counter, Trigger, K.O.) não se traduzem.
5. **Reaproveite antes de criar.** Confira se já existe algo parecido (motor, `bot/`, `stats/`, `recap/`, `push/`,
   `tournaments/`, `team/`) e estenda em vez de duplicar.
6. **Banco.** Tabela ou coluna nova entra pela migração do `apps/server/src/db.ts` e é descrita na seção 7 da
   [documentação técnica](documentacao-tecnica.md). Nada de apagar dados existentes sem migração.
7. **Testes.** Todo item traz testes (motor, servidor e, quando houver interface, os testes do web ou E2E depois de A1).
   `npm run typecheck` e `npm test` têm que passar.
8. **Documentação.** O README descreve o que passou a existir. A documentação técnica é atualizada quando mudam banco,
   rotas ou arquitetura.
9. **Celular primeiro.** Telas novas funcionam no celular (incluindo o Safari do iPhone) e no desktop.
10. **Arte e marca.** Nada de material da Bandai ou da Toei fora das imagens das cartas que o projeto já usa. Cosméticos
    e artes geradas são originais.
11. **Produção.** O PR vai para a `main`, mas o merge na `main` publica em produção e fica com o dono do projeto.
    Não há servidor de homologação: antes do merge, valem os testes do CI no PR (unidade e ponta a ponta) e o teste
    local (`npm run dev`).

## Fase A — Base para evoluir com segurança

Antes das funções novas: uma rede de testes, visibilidade do que quebra em produção e arquivos menores para trabalhar
em várias branches ao mesmo tempo.

- [x] **A1. Testes de ponta a ponta no navegador (Playwright)** 🧱
  Fluxos principais rodando num navegador de verdade: fila → partida → fim; partida contra o bot; criar e jogar um
  torneio; abrir boosters (também com a emulação do Safari do iPhone, onde já houve bug).
  *Pronto quando:* existe `npm run e2e`, os fluxos acima passam e o workflow **CI e deploy** roda os testes.
  *Plano:* [`plano-testes-e2e.md`](plano-testes-e2e.md) (3 fases).
  *Progresso:* fase 1 de 3 (`npm run e2e`, job no CI com Chromium e WebKit, partida contra o bot até o fim e abrir
  boosters, também no iPhone) em 2026-11-25, [PR #236](https://github.com/Xaleh/gumgumfight/pull/236); fase 2 de 3
  (fila online com dois navegadores: casual com a mão do oponente escondida, troca de turno, recarregar e voltar à sala e
  desistência; ranqueada com contas de teste e bounty) em 2026-11-25, [PR #237](https://github.com/Xaleh/gumgumfight/pull/237);
  fase 3 de 3 (torneio do começo ao fim: criar, inscrever pelo convite, jogar a rodada, resultado automático e
  classificação; inscrição no iPhone) em 2026-11-25, [PR #238](https://github.com/Xaleh/gumgumfight/pull/238).
  *Feito em:* 2026-11-25, [PR #238](https://github.com/Xaleh/gumgumfight/pull/238)

- [x] **A2. Monitoramento em produção**
  Captura de erros do navegador e do servidor (com página de consulta ou serviço externo gratuito), métricas das
  conexões SSE (abertas, fechadas, reconexões, voltas) e alerta quando o site cai.
  *Pronto quando:* um erro forçado no navegador e no servidor aparece no painel, e uma queda simulada gera alerta.
  *Feito em:* 2026-11-25, [PR #235](https://github.com/Xaleh/gumgumfight/pull/235)

- [x] **A3. Dividir o `engine.ts` e o `GameScreen.tsx`** 🧱
  `packages/engine/src/engine.ts` (~7 mil linhas) em módulos por fase do turno; `apps/web/src/components/GameScreen.tsx`
  (~3,8 mil linhas) em componentes por zona da mesa. Sem mudar comportamento.
  *Pronto quando:* nenhum dos dois passa de ~1.500 linhas e todos os testes (inclusive os E2E de A1) passam sem alteração.
  *Plano:* [`plano-divisao-motor-e-mesa.md`](plano-divisao-motor-e-mesa.md) (4 fases).
  *Progresso:* fase 1 de 4 (`engine.ts` vira a pasta `packages/engine/src/engine/`, 20 módulos por etapa com a mesma
  API) em 2026-11-26, [PR #240](https://github.com/Xaleh/gumgumfight/pull/240); fase 2 de 4 (o `execStep`, de 2.560
  linhas, vira um despacho e 8 executores por família de efeito em `engine/steps/`; o maior arquivo do motor fica com
  506 linhas) em 2026-11-26, no mesmo [PR #240](https://github.com/Xaleh/gumgumfight/pull/240); fase 3 de 4 (os
  componentes em volta da mesa saem do `GameScreen.tsx` para `apps/web/src/components/table/`; ele cai de 3.860 para
  2.319 linhas) em 2026-11-26, também no [PR #240](https://github.com/Xaleh/gumgumfight/pull/240); fase 4 de 4 (o
  componente `Table`, de 1.840 linhas, vai para `table/Table.tsx` e perde um terço para hooks de gestos, atalhos e
  avisos e para os componentes do menu e dos painéis; `GameScreen.tsx` com 377 linhas e `Table.tsx` com 1.284; 5 testes
  de ponta a ponta novos para arrastar, toque longo e atalhos) em 2026-11-26,
  [PR #242](https://github.com/Xaleh/gumgumfight/pull/242).
  *Feito em:* 2026-11-26, [PR #242](https://github.com/Xaleh/gumgumfight/pull/242)

## Fase B — Treino e aprendizado

O objetivo do projeto: ajudar quem quer melhorar no jogo.

- [ ] **B1. Análise da partida** 🧱
  Revisão depois do jogo, como a do chess.com. O `bot/evaluate.ts` e o `bot/planner.ts` passam pelo replay e marcam as
  jogadas que perderam muito valor: "aqui o letal era X", "esse Counter foi desperdiçado", "atacar o Líder era melhor
  que o Personagem". O replay ganha os marcadores e um resumo (precisão por jogador, erros graves).
  *Pronto quando:* em qualquer replay terminado dá para pedir a análise, ver os marcadores na linha do tempo e a
  jogada sugerida em cada um. A análise só usa o que o jogador sabia naquele momento.
  *Plano:* [`plano-analise-partida.md`](plano-analise-partida.md) (3 fases).
  *Progresso:* fase 1 de 3 (análise no navegador, marcadores e resumo no replay) em 2026-11-25,
  [PR #224](https://github.com/Xaleh/gumgumfight/pull/224).
  *Feito em:* —

- [x] **B2. Mão de teste no construtor**
  Sorteia mãos iniciais do deck, simula o mulligan e mostra as chances: ter jogada de custo 2 no turno 2, ter X de
  Counter na mão, comprar a carta-chave até o turno N.
  *Pronto quando:* o construtor tem o botão de mão de teste e um painel de probabilidades calculadas no motor e testadas.
  *Feito em:* 2026-11-25, [PR #220](https://github.com/Xaleh/gumgumfight/pull/220)

- [ ] **B3. Treino de matchup para todos**
  Versão pública do Bot do Time: "treinar contra o Enel do meta", usando os perfis do meta que hoje só o Time usa
  (ver [`plano-bot-time.md`](plano-bot-time.md)).
  *Pronto quando:* qualquer jogador escolhe um Líder do meta e joga contra o deck médio dele com o perfil do bot. A
  versão do Time continua com o que tem de exclusivo.
  *Feito em:* —

- [x] **B4. Desafio do dia**
  Um cenário por dia montado com o `scenario.ts` ("ache o letal neste turno", "sobreviva a este turno"), com resultado
  para compartilhar e sequência de dias seguidos. Também serve de conteúdo para o Instagram.
  *Pronto quando:* existe uma fila de desafios publicados por data, o servidor confere a solução, o jogador vê a
  sequência dele e pode compartilhar o resultado sem entregar a resposta.
  *Feito em:* 25/11/2026, [PR #225](https://github.com/Xaleh/gumgumfight/pull/225)

- [x] **B4.1. Editor de desafios do dia** 🧱
  Tela na Administração para montar os desafios do dia com os decks atuais (Líderes do OP18, o Xebec do meta), sem
  escrever código: escolher os decks, montar a mesa área por área, gravar a solução jogando na mesa e publicar na fila.
  Os desafios passam a ficar no banco, montados e conferidos com as cartas de produção.
  *Pronto quando:* um admin monta, confere e publica um desafio com cartas atuais pela tela; a fila aceita datas fixas e
  mostra quem jogou e resolveu; e o defensor pode usar Eventos de Counter e [Trigger] quando o desafio pedir.
  *Plano:* [`plano-editor-desafios.md`](plano-editor-desafios.md) (3 fases).
  *Progresso:* fase 1 de 3 (desafios no banco e o editor com a solução gravada jogando) em 2026-11-25,
  [PR #227](https://github.com/Xaleh/gumgumfight/pull/227); fase 2 de 3 (fila com datas fixas e ordem manual, números
  por dia, editar e duplicar) em 2026-11-25, [PR #228](https://github.com/Xaleh/gumgumfight/pull/228); fase 3 de 3
  (defensor com Eventos de Counter e [Trigger], enunciado livre) em 2026-11-25,
  [PR #229](https://github.com/Xaleh/gumgumfight/pull/229).
  *Feito em:* 25/11/2026, [PR #229](https://github.com/Xaleh/gumgumfight/pull/229)

- [x] **B4.2. Nível dos desafios do dia**
  Os desafios estavam simples e fáceis demais. Escala de dificuldade com critérios medidos (um analisador joga todas
  as linhas de cada desafio), catálogo novo graduado em Fácil, Médio e Difícil com ritmo semanal, a Vida do oponente
  à vista nos desafios de conta exata, dica opcional e explicação depois de resolver, e a taxa de acerto por desafio
  na Administração para recalibrar.
  *Pronto quando:* a fila tem pelo menos 30 desafios nos três níveis, todos conferidos e medidos nos testes; o jogador
  vê o nível, pode pedir a dica e lê a explicação ao resolver; e a Administração acompanha a taxa de acerto por
  desafio, corrige o nível e tira da fila o que ninguém erra ou ninguém resolve.
  *Plano:* [`plano-editor-desafios.md`](plano-editor-desafios.md) (fase 4).
  *Feito em:* 01/12/2026, [PR #313](https://github.com/Xaleh/gumgumfight/pull/313)

- [x] **B5. Sandbox de regras**
  Mesa livre para montar uma situação (cartas em campo, na mão, DON!!, Vida) e testar a interação de duas cartas, sem
  partida inteira.
  *Pronto quando:* dá para montar a mesa, jogar os dois lados e compartilhar a situação por link.
  *Feito em:* 2026-11-25, [PR #222](https://github.com/Xaleh/gumgumfight/pull/222)

## Fase C — Construtor de decks

- [ ] **C1. Importar, exportar e link curto**
  Importar e exportar nos formatos de outras ferramentas (OPTCGSim e os construtores populares) e um link curto para
  compartilhar um deck.
  *Pronto quando:* cada formato tem teste de ida e volta, e o link curto abre o deck no construtor.
  *Feito em:* —

- [x] **C2. Versões do deck**
  Histórico de mudanças do deck com a taxa de vitória de cada versão, usando o hash do `deck_lists`.
  *Pronto quando:* o deck mostra as versões (o que entrou e saiu) e as partidas e a taxa de vitória de cada uma.
  *Feito em:* 25/11/2026, [PR #232](https://github.com/Xaleh/gumgumfight/pull/232)

- [x] **C3. Sugestões de cartas pelas estatísticas**
  "Decks com este Líder usam X e você não usa", "esta carta tem lift negativo" e a comparação com o Deck médio do Líder.
  *Pronto quando:* o construtor mostra as sugestões com o número de partidas por trás de cada uma, e esconde as que têm
  amostra pequena demais.
  *Feito em:* 2026-11-25, [PR #231](https://github.com/Xaleh/gumgumfight/pull/231)

- [ ] **C4. Minha coleção**
  Marcar as cartas que a pessoa tem na vida real, filtrar o construtor por elas e mostrar o que falta comprar.
  *Pronto quando:* a coleção fica salva na conta, o filtro funciona na busca e o deck mostra a lista do que falta.
  *Feito em:* —

## Fase D — Bot e cobertura de cartas

- [ ] **D1. Automatizar primeiro as cartas ⚙ mais jogadas**
  Hoje "Frases que faltam" (`apps/server/src/card-gaps.ts`) ordena pelo número de cartas resolvidas. Pesar também pela
  taxa de uso no meta global, para tirar mais decks da proibição na ranqueada.
  *Pronto quando:* a lista mostra o peso de uso de cada frase e vem ordenada pelo número de decks liberados.
  *Feito em:* —

- [ ] **D2. Bot que deduz a mão do oponente**
  O [`bot-tempo.md`](bot-tempo.md) registra que o bot só sabe o tamanho da mão. Com o perfil do deck do meta, estimar
  as cartas prováveis (o Counter que deve estar lá, a carta-chave do Líder) e usar isso no planejamento.
  *Pronto quando:* o bot usa a estimativa nas decisões de ataque e defesa, sem ler a mão real, e os testes mostram
  ganho contra a versão anterior.
  *Progresso:* 25/11/2026 · [PR #234](https://github.com/Xaleh/gumgumfight/pull/234): a estimativa existe e está em uso
  no ataque (Counter pelo deck provável do Líder) e na defesa ([Rush] provável na ameaça), com testes de posição. Falta
  o ganho medido: no auto-jogo e contra o humano fraco ficou dentro do ruído (51,5% e 78,5% x 77,5%;
  [`bot-tempo.md`, seção 13](bot-tempo.md)). Próximo passo: medir nos decks do meta e nas partidas de gente.
  *Feito em:* —

- [x] **D3. Bots com personalidade**
  Agressivo, controle e conservador com a Vida, além de fácil, normal e difícil.
  *Pronto quando:* a escolha aparece ao jogar contra o bot e cada personalidade tem teste que mostra o estilo dela.
  *Feito em:* 2026-11-25 — [PR #230](https://github.com/Xaleh/gumgumfight/pull/230)

- [ ] **D4. Yonko, fase 4** 🧱
  Espectador e replay da mesa de 4 e o bot com busca, que o [`plano-modos-de-jogo.md`](plano-modos-de-jogo.md) aponta
  como pendentes.
  *Pronto quando:* dá para assistir e rever uma mesa Yonko, e o bot com busca joga na mesa.
  *Feito em:* —

- [ ] **D5. Decks do meta do semanal no Bot do Time**
  As listas dos Líderes do top 8 do semanal entram em `data/decks/meta/` como decks do meta, para o Time treinar contra
  eles antes de cada guia ficar pronto (sem perfil, o bot joga a lista com os pesos do `hard`). A lista de cada Líder é
  a média das listas dos torneios encerrados, pesada pelas vitórias de cada uma (o método do guia do Law).
  *Pronto quando:* o Time escolhe os decks dos 8 Líderes em "Decks do meta", cada um com a cobertura de cartas ⚙ conferida.
  *Progresso:* 03/12/2026 · [PR #320](https://github.com/Xaleh/gumgumfight/pull/320): o Law (`op14-law`) entrou, com todas as cartas automatizadas.
  *Feito em:* —

- [ ] **D6. Dossiê do deck a partir dos replays** 🧱
  O extrator de decisões (`apps/server/src/decisions/`) já refaz os replays de um torneio. Falta gerar, por Líder, o
  dossiê que alimenta o guia: curva por DON!!, uso da habilidade do Líder, alvo dos ataques por Vida do oponente,
  Counter por Vida, por margem e por carta, Personagens protegidos, bloqueios, descartes e o comportamento contra cada
  Líder adversário. O piloto (Law e Xebec) foi feito com scripts fora do repositório, a partir do arquivo do extrator.
  O extrator ainda não grava as cartas da mão (o mulligan só sai por faixa de custo), o efeito que originou cada
  escolha de alvo ou confirmação, nem a carta que saiu da Vida (Trigger).
  *Pronto quando:* o admin baixa, pela tela "Bot do Time", o dossiê de um Líder num torneio encerrado, com essas
  decisões separadas por Líder adversário.
  *Progresso:* 03/12/2026: o dossiê passou a ser gerado no servidor (`apps/server/src/meta/dossier.ts`), dentro do
  pacote do meta da rotina semanal (D13, fase 1), que o Dev lê por `GET /api/meta-pack/latest`. Falta o botão na
  tela (vem com a seção do D14), a separação de todas as decisões por Líder adversário e o que o extrator ainda não
  grava (as cartas da mão, o efeito de cada escolha, a carta da Vida).
  *Feito em:* —

- [ ] **D7. Guia escrito piloto (Law e Xebec)**
  Guia de como jogar cada deck, escrito a partir das decisões dos replays do top 8 e revisado pelo dono do projeto:
  plano de jogo, quem começa, mulligan, curva, habilidade do Líder, atacar Vida ou Personagens, Counter e bloqueio,
  Trigger, descarte e matchups (favorável ou desfavorável pelo TCG Matchmaking; como jogar cada um pelos replays). A
  lista de referência é a média das listas, pesada pelos resultados.
  *Pronto quando:* os dois guias revisados estão em `data/decks/meta/` (`op14-law.md` e `op17-xebec.md`).
  *Progresso:* 03/12/2026 · [PR #320](https://github.com/Xaleh/gumgumfight/pull/320): o guia do Law está revisado; o do Xebec aguarda a revisão.
  03/12/2026: o guia do Xebec virou rascunho em `data/decks/meta/drafts/` (D13, fase 2): a revisão dele é feita na
  tela "Bot do Time", e o Time só o vê depois de publicado.
  04/12/2026 (rotina do meta, parte B): o guia do Xebec, revisado em 03/12/2026, foi publicado em
  `data/decks/meta/op17-xebec.md` com as respostas aplicadas (quem começa, mulligan, ordem do Líder e do Newgate,
  Buckin só de Counter, e os confrontos com Buggy, espelho, Law e Teach). Gunko e Franky não foram comentados e seguem
  como leitura; a ordem do descarte do Líder ficou sem regra.
  *Feito em:* —

- [ ] **D8. Guias dos outros decks do top 8**
  Depois do piloto aprovado (D7), o mesmo guia para os outros 6 decks do top 8 do semanal, com a lista média de cada
  Líder e a revisão do dono do projeto.
  *Pronto quando:* cada um dos 6 decks tem o guia revisado em `data/decks/meta/`.
  *Progresso:* 05/12/2026 (rotina do meta, parte B): publicados os guias de quatro Líderes do pacote de 04/12/2026,
  revisados pelo dono do projeto em 04/12/2026: Luffy ST10 (`st10-rp-luffy`), Saint Gunko (`op18-gunko`), Spandam
  (`op18-spandam`) e Lim (`op09-lim`). As respostas entraram no texto e cada guia fecha com a seção "Revisão". Ficaram
  como leitura do rascunho as notas de confronto que a revisão não comentou; na Lim, a resposta sobre a lista não
  pediu troca (a Nico Robin OP18-031 fica para a próxima revisão). Os outros três revisados (Luffy OP18, Franky e Ms.
  All Sunday) ficam para a noite seguinte (no máximo 4 por noite).
  07/12/2026 (rotina do meta, parte B): publicados os outros três guias do pacote de 04/12/2026, revisados pelo dono
  do projeto em 04/12/2026: Luffy OP18 (`op18-luffy`), Franky (`op18-franky`) e Ms. All Sunday (`op18-all-sunday`).
  As três listas de referência ficaram como a média do pacote (a revisão confirmou as três). Ficaram como leitura do
  rascunho as notas de confronto que a revisão não comentou; no Franky, a resposta sobre os confrontos diz "robin"
  sem dizer qual (o guia lê como a Ms. All Sunday, pelo custo 9 do Mr.0 & Ms. All Sunday); na Ms. All Sunday, a
  resposta do mulligan diz quais cartas trazer, mas não quais mãos trocar. Na fila só resta o rascunho do Buggy,
  que espera a revisão.
  08/12/2026 (rotina do meta, parte B): publicados o Buggy (`op09-buggy`, rascunho do pacote de 04/12/2026) e o
  Luffy OP16 (`op16-luffy`, rascunho do pacote de 07/12/2026), os dois revisados pelo dono do projeto em
  07/12/2026. No Buggy, a lista de referência ficou a média do pacote (a revisão confirmou; a troca do Buggy de 6
  pelo Borsalino de 6 ficou como opção de gosto, sem o número da carta); no Luffy OP16, a lista do 7º do Feriadão,
  com 8 Prisoner of Impel Down. Ficaram como leitura do rascunho as notas de confronto que a revisão não comentou;
  no Luffy OP16, a resposta de quem começa ("a melhor curva desse deck é na curva par") foi lida como ir em
  segundo; no Buggy, a do mulligan ("Alvida, Mihawk e Crocodile") não diz qual Alvida nem quais mãos trocar. Na
  fila de `drafts/` só resta o rascunho do Karoo, que espera a revisão.
  12/12/2026 (sessão do piloto de pesquisa externa): o guia do Spandam (`op18-spandam`) foi republicado com a
  pesquisa externa (32 fontes de fora: guias, vídeos, fóruns e sites de estatística, fichadas em
  `docs/pesquisa-externa/op18-spandam/`) e a segunda revisão do dono do projeto, de 12/12/2026, com os oito pontos
  respondidos. A lista de referência passou a ser a campeã do Regional de Tóquio (06/12/2026), e a média das nossas
  listas ficou como variante, com as cartas que saíram (Blueno, Borsalino, Fukurou, Funkfreed) na tabela de tech por
  confronto. A versão interna ganhou as marcas **(externo: SIGLA)**, **(pelo texto da carta)** e **(em aberto)** e a
  tabela "Fontes externas" (ver o README do meta); o guia público não cita fonte. Entraram como a revisão escreveu:
  ativar o Líder todo turno (a resposta manda seguir o campeão, e o texto aberto dele diz que contra deck em que é
  preciso bater a habilidade não é de todo turno: o guia ficou com "todo turno" e a seção "Revisão" aponta a
  diferença); o Buster Call entre os primeiros descartes; contra o Buggy, queimar Vida com o Rob Lucci (quem começa
  ficou sem resposta e segue em segundo, em aberto). Os outros guias seguem sem pesquisa externa: levar o passo
  para a parte A da rotina espera a decisão do dono do projeto.
  12/12/2026 (rotina do meta, parte B): publicados a Nico Robin (`eb05-robin`, guia novo, rascunho do pacote de
  09/12/2026), o Karoo (`op18-karoo`, guia novo, rascunho do pacote de 07/12/2026) e a versão nova do Franky
  (`op18-franky`, rascunho do pacote de 09/12/2026), os três revisados pelo dono do projeto em 11/12/2026. Os três
  rascunhos estavam no formato antigo e foram passados para o formato de artigo, nas duas versões. Na Robin, a lista
  é a média do pacote, com o Luffy de 9 e a Nico Olvia EB05-056 como cartas sugeridas; no Karoo, a média do pacote
  (a lista do 11º do Feriadão), e o guia diz que as listas variam (o dono do projeto prefere a construção com Pell,
  Leo e Accelegator, mas como questão de gosto); no Franky, a lista publicada continua ("o deck não tem padrão"),
  com 2 The Franky Family no lugar de 2 Shoot Down That Flag. (a revisão pediu "pelo menos 2"; de onde tirar é
  leitura da rotina). Respostas lidas pela rotina: no Karoo, "um ataque de 500" lido como um ataque pequeno; na
  Robin, o mulligan cita a Pudding e a Nico Robin de 6 e fala em "3 cartas" (a terceira lida como a Nami de 5); no
  Franky, "Pode continuar" lido como "continua a lista publicada". Ficaram como leitura do rascunho as notas de
  confronto que a revisão não comentou. O Spandam foi republicado à parte (entrada acima).
  14/12/2026 (sessão de pesquisa externa em lote, a pedido do dono do projeto): o método do piloto do Spandam foi
  aplicado aos outros 12 guias publicados (Nico Robin, Xebec, Buggy, Saint Gunko, Franky, Karoo, Lim, Luffy ST10,
  Ms. All Sunday, Luffy OP16, Luffy OP18 e Shanks Verde) e aos rascunhos do Law e do Yamato. Cada deck ganhou a pasta
  `docs/pesquisa-externa/<id>/` (notas, síntese, README) e um rascunho novo em `drafts/` (`round` 2026-12-14),
  com as marcas do piloto e de 6 a 8 perguntas, que esperam a revisão na Oficina. Os rascunhos do Law e do Yamato,
  que a parte A tinha escrito no mesmo dia, foram reescritos no lugar, com a mesma rodada. Nada mudou em lista,
  perfil, guia publicado ou `fontes/`. Enquanto os rascunhos esperam, a parte A pula esses decks. Achado
  repetido: o dossiê conta como "pegou" as cartas que o buscador manda para o fundo (a ordem do fundo também é
  uma escolha de alvo). Por isso os guias do Buggy, Franky, Luffy ST10 e Luffy OP18 dão buscas que o texto da carta
  não permite. Os rascunhos marcam isso como ponto a conferir, e a correção do dossiê ficou como tarefa à parte.
  17/12/2026 (rotina do meta, parte B): publicadas as versões com pesquisa externa de quatro guias, revisados pelo
  dono do projeto em 16/12/2026: Nico Robin (`eb05-robin`), Lim (`op09-lim`), Law (`op14-law`) e Luffy OP16
  (`op16-luffy`). As respostas entraram no texto, os (ponto a conferir) respondidos viraram regra e os outros,
  (em aberto); cada versão interna fecha com a seção "Revisão" das duas rodadas. Mudanças de plano: a Robin começa
  contra o Buggy, fica com a mão só de buscador e deixa a Vida descer a 2 antes de defender; o Law abre o turno com
  o Líder e escolhe Vida ou Personagem pela resposta do oponente, e passa a tirar o campo contra Buggy, Xebec,
  Franky e Spandam (corrida na Vida contra o Yamato); o Luffy OP16 passa a começar e a defender cedo; a Lim aceita a
  Lim de 1 no mulligan. Respostas lidas pela rotina: na Robin, a segunda vaga do Law ("Tira Law pra colocar Robin")
  foi para o 4º You'll Frighten Me... ♡; na Lim, "Entra como tech" pôs 2 Soul Franky no lugar dos 2 Slow-Slow Beam
  Sword, e o Yasopp ("gera muito valor") saiu para a Nico Robin OP18-031 e ficou como opção; no Law, "Ganha esa
  exceção" foi lido como a exceção do Luffy ST10-002 (a do Newgate no campo ficou em aberto) e "Kid" como 3 Vivi;
  no Luffy OP16, "a Demon Aura e ou Gravity Blade" foi lido como as duas fora, com 2 Gum-Gum Rain. Na fila de
  `drafts/` ficam os outros revisados (Shanks Verde e Karoo) para a noite seguinte e os que esperam a revisão.
  18/12/2026 (rotina do meta, parte B): publicadas as versões com pesquisa externa do Shanks Verde
  (`op17-green-shanks`) e do Karoo (`op18-karoo`), revisadas pelo dono do projeto em 16/12/2026. As duas listas de
  referência mudaram: o Shanks Verde passou do pacote "Peixe" para os Piratas do Ruivo (a lista do 5-0 da Flagship
  Battle de 30/11/2026, no Japão, com 3 Luffy OP18-118 no lugar do Shanks de 9), e o Karoo passou da média do pacote
  para a construção com Accelegator, Pell, Leo e 4 Chopper (a 1ª de uma loja nos EUA em 21/11/2026); a lista
  anterior de cada um virou variante. O Shanks Verde ganhou o formato completo de artigo (lista, confrontos e a
  versão interna com a revisão), que o guia-base não tinha. Mudanças de plano: o Shanks vai em segundo de
  preferência, fica com a mão que tem buscador e caminho para o meio, paga o Líder com carta e guarda o DON!! para o
  Evento de Counter, trava sem nocautear contra Gunko e Ms. All Sunday e joga controle contra o Rocks; o Karoo fica
  com a mão que tem a Vivi de 2 ou a Vivi de 1, ganha a regra da ordem dos ataques, não bate na Vida do Spandam sem
  [Banish] e tem plano contra a Gunko (Vivi de 2 protegida, Pell no Saint Gunko de 1, Mr.4 no Saint Killingham).
  Respostas lidas pela rotina: no Karoo, "Sim." à pergunta "continua a média, ou passa a ser a construção com
  Accelegator?" foi lido como a troca, pela pergunta seguinte (Leo ou Nami, que só existe nessa construção); a
  resposta "questão de gosto" entre Leo e Nami virou um quadro de prós e contras, com o Leo na lista; no Shanks,
  "Piratas do Ruivo." não diz qual lista vencedora, e a rotina ficou com a do 5-0, a única com o Luffy de 9 e sem o
  Shanks de 9. Os trechos a conferir que não viraram pergunta ficaram (em aberto). Na fila de `drafts/` ficam os
  que esperam a revisão.
  21/12/2026: corrigida a contagem das buscas no dossiê (achado de 14/12). O extrator de decisões grava, nas escolhas
  de alvo e nas confirmações, a pergunta do motor e a carta cujo efeito a abriu, e marca a escolha que é só a ordem
  das cartas (`arrange`). No dossiê, a ordem do fundo depois de uma busca vai para uma linha à parte e não conta mais
  como carta pega, e a escolha que veio do efeito de outra carta diz de qual. Os guias publicados e os rascunhos não
  mudaram: os números de busca que estão neles são do dossiê antigo, e o primeiro pacote do meta depois do deploy
  já sai certo.
  *Feito em:* —

- [ ] **D9. Perfil do bot a partir dos guias**
  Cada guia aprovado vira a lista (`<id>.json`) e o perfil (`<id>.profile.json`) que o Bot do Time lê: arquétipo, curva,
  mulligan, papéis das cartas, o que guardar e o modelo de Counter por Líder adversário. A medida é a concordância do
  bot com as decisões do top 8 (`npm run decisions:tune -w @gumgum/server -- --leader <Líder> --profile <deck>`), antes
  e depois do perfil.
  *Pronto quando:* cada deck com guia tem perfil revisado e a concordância com o top 8 subiu em relação ao bot sem perfil.
  *Progresso:* 03/12/2026 · [PR #320](https://github.com/Xaleh/gumgumfight/pull/320): lista e perfil do Law (`op14-law`), com dois campos novos no perfil que o guia pediu (quem
  começa, `goFirst`, e o mulligan que só segura a mão com as cartas de `keep`, `mulligan.needKeep`: no Law, a Bonney
  de 5 ou um buscador dela) e o descarte pago no meio da linha escolhido pelo valor do perfil (o Lucky.Roux não
  descarta mais a Bonney de 5), com teste de posição.
  No auto-jogo (nível Time, 100 ms por decisão, 160 partidas por série em dois lotes de sementes), o Law com o perfil
  fez 62 a 98 contra o Xebec e 82 a 78 no espelho contra o Law sem perfil. Com o mulligan só da Bonney de 5 (a
  primeira versão do perfil), 66 a 94 e 95 a 65; sem perfil, 29 a 51 contra o Xebec (80 partidas). As diferenças
  entre as duas versões do mulligan estão dentro do ruído dessa amostra. Falta medir a concordância com o top 8
  (precisa do banco com os replays) e o perfil do Xebec, que espera a revisão do guia.
  04/12/2026 (rotina do meta, parte B): lista e perfil do Xebec (`op17-xebec`). A lista passou a ser a média das 11
  listas do pacote do meta de 04/12/2026 (entraram 4 Gloriosa, 3 Buckin, 1 Boa Hancock e 2 Don Marlon; saíram 2 Wang
  Zhi, 2 Ganzui, 2 Fullalead, 2 Streusen e 2 Kaido). O perfil joga em segundo, segura a mão com Kyo, Don Marlon ou
  Stussy e trata o Buckin como carta de defesa. No auto-jogo (nível Time, 100 ms por decisão, 80 partidas por série,
  sementes a partir de 100): contra o Law, 60 a 20 com o perfil e 62 a 18 sem; contra o Shanks Verde, 68 a 12 com o
  perfil e 62 a 18 sem. As duas diferenças estão dentro do ruído de 80 partidas. O mulligan caiu de 34 para 14 trocas
  em 80. Falta medir a concordância com as decisões dos torneios.
  05/12/2026 (rotina do meta, parte B): listas e perfis de Luffy ST10 (`st10-rp-luffy`), Saint Gunko (`op18-gunko`),
  Spandam (`op18-spandam`) e Lim (`op09-lim`). As listas são a média do pacote do meta de 04/12/2026; no Gunko, com
  as trocas da revisão (6 Sleeptids, 2 Gunko de 10, sem St. Topman Warcury, e 1 Gamma Knife na vaga que sobrou).
  Medição no auto-jogo (nível Time, 100 ms por decisão, 80 partidas por série, sementes a partir de 100, adversários
  sem perfil), com o perfil e sem: Luffy ST10 contra o Law 11 a 69 e 19 a 61, contra o Xebec 18 a 62 e 28 a 52;
  Gunko contra o Law 30 a 50 e 25 a 55, contra o Xebec 9 a 71 e 20 a 60; Spandam contra o Law 43 a 37 e 54 a 26,
  contra o Xebec 57 a 23 e 57 a 23; Lim contra o Law 33 a 47 e 25 a 55, contra o Xebec 12 a 68 e 15 a 65. Nenhum
  perfil perdeu por 10 partidas ou mais contra os dois adversários, e os quatro foram publicados; o do Luffy ST10
  perdeu nos dois (8 e 10 partidas), com o mulligan que só fica com Yamato ou Mr.2.Bon.Kurei (32 trocas em 80,
  contra 22 sem o perfil): é o primeiro a rever. As outras diferenças vão de 0 a 11 partidas, perto do ruído de 80.
  Falta medir a concordância com as decisões dos torneios.
  07/12/2026 (rotina do meta, parte B): listas e perfis de Luffy OP18 (`op18-luffy`), Franky (`op18-franky`) e Ms.
  All Sunday (`op18-all-sunday`), com as listas médias do pacote do meta de 04/12/2026. Medição no auto-jogo (nível
  Time, 100 ms por decisão, 80 partidas por série, sementes a partir de 100, adversários sem perfil), com o perfil e
  sem: Luffy OP18 contra o Law 13 a 67 e 13 a 67, contra o Xebec 7 a 73 e 16 a 64; Franky contra o Law 37 a 43 e
  30 a 50, contra o Xebec 12 a 68 e 17 a 63; Ms. All Sunday contra o Law 54 a 26 e 53 a 27, contra o Xebec 49 a 31
  e 41 a 39. Nenhum perfil perdeu por 10 partidas ou mais contra os dois adversários, e os três foram publicados. O
  do Luffy OP18 perdeu 9 partidas contra o Xebec (empate contra o Law), com o mulligan que troca menos (10 em 80,
  contra 32 sem o perfil); o da Ms. All Sunday ganhou 8 contra o Xebec e o do Franky, 7 contra o Law. As diferenças
  vão de 0 a 9 partidas, perto do ruído de 80. No Franky, o mulligan da revisão (o Franky de 6 ou o Iceburg
  seguram a mão; trocar a mão só de Estágios) virou `minCheap: 1`: com o critério padrão, o bot trocava 54 mãos em
  80 (58 sem o perfil) e, na primeira versão do perfil, fez 32 a 48 contra o Law e 12 a 68 contra o Xebec; com
  `minCheap: 1`, troca 22. Falta medir a concordância com as decisões dos torneios.
  08/12/2026 (rotina do meta, parte B): listas e perfis do Buggy (`op09-buggy`, a lista média do pacote de
  04/12/2026) e do Luffy OP16 (`op16-luffy`, a lista do 7º do Feriadão, com 8 Prisoner of Impel Down). Medição no
  auto-jogo (nível Time, 100 ms por decisão, 80 partidas por série, sementes a partir de 100, adversários sem
  perfil: Law e Xebec para o Buggy, os dois primeiros com deck do meta no pacote de 04/12/2026; Spandam e Law para
  o Luffy OP16, os dois primeiros no pacote de 07/12/2026), com o perfil e sem: Buggy contra o Law 43 a 37 e 41 a
  39, contra o Xebec 39 a 41 e 43 a 37; Luffy OP16 contra o Spandam 13 a 67 e 19 a 61, contra o Law 23 a 57 e 23 a
  57. Nenhum perfil perdeu por 10 partidas ou mais contra os dois adversários, e os dois foram publicados. As
  diferenças vão de 0 a 6 partidas, dentro do ruído de 80. O mulligan dos perfis troca menos (Buggy 30 em 80, contra
  56 sem o perfil; Luffy OP16 14, contra 32). O Luffy OP16 perde muito com e sem perfil contra os dois adversários.
  Falta medir a concordância com as decisões dos torneios.
  12/12/2026 (sessão do piloto de pesquisa externa): lista e perfil novos do Spandam (`op18-spandam`), depois da
  segunda revisão. A lista passou da média do pacote de 04/12/2026 para a campeã do Regional de Tóquio (entraram 4
  Ahiru, 4 Sweet 3 Generals, 3 Charlotte Linlin, 1 Teach de 8 e 2 Iron Body Empty Tree; saíram 4 Blueno, 4 Borsalino,
  4 Fukurou e 2 Funkfreed). O perfil ganhou a curva e os papéis da lista nova, segura a mão com Pudding, Kalifa ou
  Kaku ou com 1 Personagem de custo 3 ou menos (`minCheap: 1`), e não guarda mais o Buster Call (a revisão o põe
  entre os primeiros descartes). Medição no auto-jogo (nível Time, 100 ms por decisão, 80 partidas por série,
  sementes a partir de 100, adversários sem perfil), com o perfil e sem: contra o Law 51 a 29 e 45 a 35, contra o
  Xebec 49 a 31 e 56 a 24. O perfil não perdeu por 10 partidas ou mais contra os dois adversários e foi publicado;
  as diferenças (6 a favor e 7 contra) estão perto do ruído de 80. O mulligan do perfil não trocou mão em 80
  (48 sem o perfil): cada semente joga duas partidas com a mesma mão, então são 40 mãos, e a regra do guia (trocar
  só a mão pesada) troca perto de 1 em cada 15. Para comparar as listas, a antiga com o perfil antigo, nas mesmas
  condições: 50 a 30 contra o Law e 52 a 28 contra o Xebec (30 trocas em 80). No auto-jogo, a lista de Tóquio rende
  o mesmo que a média antiga: a troca é decisão da revisão, não ganho medido. Falta medir a concordância com as
  decisões dos torneios.
  12/12/2026 (rotina do meta, parte B): listas e perfis da Nico Robin (`eb05-robin`, a lista média do pacote de
  09/12/2026) e do Karoo (`op18-karoo`, a lista média do pacote de 07/12/2026), e a versão nova do Franky
  (`op18-franky`: a lista publicada com 2 The Franky Family no lugar de 2 Shoot Down That Flag., a The Franky Family
  como `removal` e os `counterCard`/`counterBig` do pacote de 09/12/2026). A Robin joga em segundo e só fica com a
  mão que tem a Charlotte Pudding, a Nico Robin de 6 ou a Nami de 5 (`needKeep`); o Karoo joga em segundo e só fica
  com a Vivi de 2 ou a Vivi de 1 (`needKeep`). Medição no auto-jogo (nível Time, 100 ms por decisão, 80 partidas por
  série, sementes a partir de 100, adversários sem perfil: Law e Spandam, os dois primeiros com deck do meta no pacote
  de 09/12/2026, para a Robin e o Franky; Buggy e Franky, os dois primeiros com deck do meta hoje no pacote de
  07/12/2026, para o Karoo), com o perfil e sem: Robin contra o Law 42 a 38 e 33 a 47, contra o Spandam 47 a 33 e
  44 a 36; Franky contra o Law 27 a 53 e 31 a 49, contra o Spandam 25 a 55 e 21 a 59; Karoo contra o Buggy 44 a 36 e
  42 a 38, contra o Franky 50 a 30 e 55 a 25. Nenhum perfil perdeu por 10 partidas ou mais contra os dois
  adversários, e os três foram publicados. O da Robin ganhou 9 contra o Law (perto do ruído de 80); as outras
  diferenças vão de 2 a 5 partidas, dentro do ruído. O Franky perde muito com e sem perfil contra os dois.
  Falta medir a concordância com as decisões dos torneios.
  17/12/2026 (rotina do meta, parte B): listas e perfis novos da Nico Robin (`eb05-robin`: sai o Law, Nico Robin de
  6 e You'll Frighten Me... ♡ vão a 4; `keep` com Atlas e Lilith), da Lim (`op09-lim`: 2 Nico Robin OP18-031 no
  lugar dos 2 Yasopp e 2 Soul Franky no lugar dos 2 Slow-Slow Beam Sword; `keep` com Lim de 1 e Lim de 3), do Law
  (`op14-law`: a média do pacote de 14/12/2026 com 3 Vivi OP18-011 no lugar dos 3 Kid, ou seja +3 Bartolomeo, +1
  Koby, +3 Vivi, −1 Hawkins, −1 Stussy, −1 Lucky.Roux, −1 Newgate, −3 Kid; `counterCard`/`counterBig` do pacote de
  14/12 e o Yamato OP16-079 nos matchups) e do Luffy OP16 (`op16-luffy`: +1 Hancock de 7, +2 Gum-Gum Rain, −1 Mr.3
  de 2, −1 Demon Aura, −1 Gravity Blade; `goFirst: true` e `minCheap: 1`). Medição no auto-jogo (nível Time, 100 ms
  por decisão, 80 partidas por série, sementes a partir de 100, adversários sem perfil: os dois primeiros Líderes
  com deck do meta no pacote de cada guia; o Law adversário com a lista da `main` de antes desta publicação), com o
  perfil e sem: Robin contra o Law 41 a 39 e 43 a 37, contra o Spandam 34 a 46 e 36 a 44; Lim contra o Law 20 a 60
  e 29 a 51, contra o Xebec 14 a 66 e 13 a 67; Law contra o Franky 40 a 40 e 43 a 37, contra o Buggy 37 a 43 e 28 a
  52; Luffy OP16 contra o Spandam 22 a 58 e 21 a 59, contra o Law 30 a 50 e 28 a 52. Nenhum perfil perdeu por 10
  partidas ou mais contra os dois adversários, e os quatro foram publicados. O da Lim perdeu 9 contra o Law (com 1 a
  mais contra o Xebec), perto do limite: é o primeiro a rever; o do Law ganhou 9 contra o Buggy. As outras diferenças
  vão de 1 a 3 partidas, dentro do ruído de 80. O auto-jogo joga cada semente com os dois lados começando, então o
  `goFirst` não pesa na medida. Falta medir a concordância com as decisões dos torneios.
  18/12/2026 (rotina do meta, parte B): listas e perfis novos do Shanks Verde (`op17-green-shanks`: a lista do 5-0
  da Flagship Battle de 30/11/2026, com +4 Kin'emon ST32-001, +4 Crone Oli, +2 Rebecca EB05-018, +3 Hongo, +4
  Lucky.Roux, +3 Monkey.D.Luffy OP18-118, +1 For Fun, +1 Withdraw Now, −4 Perona, −4 Fugar, −4 Vander Decken IX, −2
  Bonk Punch & Monster, −4 Kawamatsu, −2 Shanks de 9, −2 Trafalgar Law; `goFirst: false`, mulligan que só fica com
  Lucky.Roux, Hongo, Yasopp, Oden ou Benn, hold do Luffy de 9 até 9 DON!!, e os `matchups` com o
  `counterCard`/`counterBig` do pacote de 14/12/2026, que o perfil antigo não tinha) e do Karoo (`op18-karoo`: a 1ª
  de loja nos EUA em 21/11/2026, com +3 Leo, +4 Accelegator, +4 Pell, +2 Chopper, +1 Chaka, −2 Igaram, −2 Koza, −2
  Mr.3, −2 Charlotte Linlin, −1 Roger, −4 Quack!!!, −1 This Kingdom is Doomed; sem o hold do Roger, Accelegator como
  `finisher`, Pell e Mr.4 como `removal`, e os `counterCard`/`counterBig` do pacote de 14/12/2026). Medição no
  auto-jogo (nível Time, 100 ms por decisão, 80 partidas por série, sementes a partir de 100, adversários sem
  perfil: Franky e Law, os dois primeiros Líderes com deck do meta no pacote de 14/12/2026), com o perfil e sem:
  Shanks Verde contra o Franky 40 a 40 e 40 a 40, contra o Law 48 a 32 e 47 a 33; Karoo contra o Franky 60 a 20 e 62
  a 18, contra o Law 59 a 21 e 54 a 26. Nenhum perfil perdeu por 10 partidas ou mais contra os dois adversários, e os
  dois foram publicados. As diferenças vão de 0 a 5 partidas, dentro do ruído de 80. O mulligan do Shanks troca
  bem menos (10 em 80, contra 42 sem o perfil); o do Karoo, quase o mesmo (34 contra 32). Falta medir a concordância
  com as decisões dos torneios (o Shanks Verde não tem partida gravada nos nossos torneios).
  *Feito em:* —

- [ ] **D10. Conceitos que o perfil não expressa** 🧱
  O que um guia pede e o perfil ainda não consegue dizer vira termo na avaliação do bot, com teste de posição. Do guia
  do Law já saíram: a cópia repetida que se descarta primeiro (Lucky.Roux), o descarte defensivo só quando o ataque
  decide a derrota (Law de 9), a preferência entre atacar Vida ou Personagem em cada confronto, e quem recebe o poder
  na troca do Líder. Do guia do Xebec (04/12/2026): quem começa por confronto (começar contra Buggy e Law, em segundo
  no espelho); o mulligan diferente começando ou em segundo, e atrás de uma carta específica por confronto; ativar o
  Líder antes do Newgate e não pagar o Newgate quando o Líder falha; a ordem do descarte do Líder; a carta que nunca
  vai para a mesa (Buckin, só Counter); no espelho, não atacar com o Shiki primeiro e controlar o tamanho da mão;
  contra o Law, bater no campo e não baixar o Xebec de 10 quando isso habilita o Newgate de 10 dele; contra o Buggy,
  bater com os Personagens antes do Líder; contra o Teach, guardar o Unblockable para o fim.
  Dos guias publicados em 05/12/2026: quem começa por confronto (Luffy ST10 começa contra Law e Enel; Gunko começa
  contra Buggy, Law e os Luffy); o mulligan que troca a mão sem nenhum Counter (Luffy ST10) e o que fica com uma
  carta só quando vem com 2 ou mais buscadores (Shamrock, no Gunko); esperar uma carta de apoio na mão antes do
  finalizador (Luffy de 10 com a Nico Robin) e não jogá-lo depois de usar a habilidade do Líder no turno; usar
  Counter sempre que o ataque pede uma carta só, desde a primeira Vida (Gunko); não descartar uma carta só enquanto
  há poucas cópias dela na mão (Shamrock e Gunko de 10); o Líder que só ataca para fechar e no resto vira pela
  habilidade (Spandam); o descarte que muda com o confronto (Kalifa contra o Luffy verde, Rob Lucci contra os
  amarelos); quais [Trigger] recusar (os de Counter +2000 e de buscador; o do Lucci sem alvo quando falta o que
  jogar com 10 DON!!); a carta de "última saída" (Buster Call, só sem volta contra o campo do oponente); a ordem do
  que o Líder baixa a cada turno (Lim: Sabo ou Doflamingo com 4 DON!!, Mihawk cedo); a carta que só se joga no
  turno 1 (Nola); e a proteção contra remoção por cor do oponente (Lim contra amarelo e azul).
  Dos guias publicados em 07/12/2026: o Líder que desvira ao atacar (Luffy OP18), desvirar sempre que possível e
  preferir desvirá-lo no fim do turno com quem não sai de campo (Nico Robin de 4, Luffy de 9) a descartar o Luffy de
  2; o Counter que depende do oponente (Luffy OP18: contra deck agressivo, defender; no geral, receber o primeiro
  dano); no confronto, bater na Vida antes de baixar cartas novas e jogar com poucos Personagens por causa dos
  [Trigger] (Luffy OP18 contra o Spandam) e não jogar uma carta com uma carta específica do oponente em campo (o Zoro
  & Sogeking com a Bonney do Law); um Estágio em campo por vez, jogado pelo Líder só quando não há nenhum, numa ordem
  (Franky: Shark Submerge 3, Thousand Sunny, Mini-Merry), o Estágio de fechar que só entra quando o oponente não tem
  defesa (Thousand Sunny) e quantos Estágios guardar como Counter +3000; atacar tudo antes do DON!! do finalizador
  do oponente (Franky contra a Ms. All Sunday); deixar morrer sem Counter, e oferecer ao ataque, os Personagens
  cujo K.O. rende a habilidade do Líder (Ms. All Sunday: os Baroque Works de custo 2 com 3000); a postura que muda
  com o andamento da partida (Ms. All Sunday: pressão cedo, controle de mão e mesa, defesa); e o controle de mesa
  como plano de confronto (Ms. All Sunday contra Buggy, Spandam, Xebec e Law).
  Dos guias publicados em 08/12/2026: a ordem do que o Líder baixa (Buggy: a Alvida de 9, que puxa o Mihawk de 6
  de preferência ao Crocodile & Mihawk; sem ela, o Crocodile & Mihawk com a Alvida de 4) e a carta que encerra o
  turno de Personagens e por isso vem depois da ativação do Líder (a Alvida de 9); ativar o Líder duas vezes no
  mesmo turno para duas remoções quando o oponente tem duas ameaças (dois Buggy de 10); nunca descartar a carta que
  o efeito vai jogar, e descartar primeiro as cartas sem Counter, a começar pelas cópias sobrando; só jogar uma
  carta com a condição dela cumprida (o Buggy de 10 com 5 Personagens de custo 5 ou mais); a carta guardada na mão
  para um confronto (Buggy: a Alvida de 4 e a Gravity Blade contra o Franky); a carta que só se baixa no turno do
  letal e a sequência dela (Luffy OP16: o Brook vira uma carta do oponente, vai para o lixo para desvirar outro
  atacante e o Líder desvira mais DON!!); o Evento de duas faces, [Main] quando dá o letal e Counter no resto (Let's
  Go!!); a postura de baixar o máximo de atacantes num turno e agredir no seguinte; e a preferência pela curva par
  (ir em segundo por causa dos DON!!).
  Dos guias publicados em 12/12/2026: guardar o Counter até 3 de Vida e deixar os Personagens Wisdom sem [Blocker]
  sofrerem K.O. para ganhar Vida pelo Líder, a não ser que o Personagem a mais faça diferença para o letal do turno
  seguinte (Nico Robin); o desvirar do Líder usado para atacar de novo (Nico Robin: Nami de 5 ou Nico Robin de 6);
  controlar o campo só contra deck de Personagens de poder baixo (Nico Robin); aceitar o [Trigger] só quando a
  condição dele está cumprida e faz diferença (Nico Robin); a postura de segurar o jogo com Vida, [Blocker] e
  remoção até o oponente ficar sem cartas, e só então atacar (Nico Robin contra os Luffy e o Sabo; Franky no geral,
  fechando com o Thousand Sunny); quanto DON!! dar a um Personagem pelo que o campo do oponente pede (Karoo de 3:
  [Rush], [Banish], [Unblockable]); preferir o bloqueio de um Blocker grande no turno do oponente ao Counter num
  ataque pequeno, guardando o Counter para o ataque seguinte (Karoo, Vivi de 2); correr antes de o oponente montar o
  campo (Karoo contra Buggy e Xebec); bater antes de desenvolver o campo por causa dos [Trigger] da Vida (Franky
  contra o Spandam); e a carta que só faz efeito no turno em que entra, baixada, ativada e seguida do ataque no
  mesmo turno (The Franky Family).
  Dos guias publicados em 17/12/2026: quem começa por confronto (Nico Robin: em segundo, mas começa contra o Buggy);
  deixar a Vida descer até 2 antes de começar a defender (Nico Robin) e o contrário, defender cedo para ficar em 2 ou
  3 de Vida com a mão boa (Luffy OP16); o desvirar do Líder para não perder dois Personagens no mesmo turno, já que
  a cura é uma por turno (Nico Robin); não gastar o turno de 8 DON!! com uma carta que o oponente desfaz (Sweet 3
  Generals contra a Saint Gunko); abrir o turno com o Líder e escolher Vida ou Personagem pela resposta do oponente
  (Law: se toma, Vida; se defende, Bonney de 5 e os Personagens dele); a preferência de alvo por confronto (Law:
  campo contra Xebec, Buggy, Franky e Spandam; Vida contra o Yamato); o descarte defensivo do Law de 9 com exceção
  por confronto (sempre contra o Luffy ST10-002); defender a carta que segura o plano (o Koby contra o Spandam); o
  mulligan que pede um Personagem de custo 5 junto da carta que segura a mão (Lim); qual Personagem a Lim de 1
  desvira; deixar DON!! de pé para o Evento de Counter só com a Vida baixa, disputando com a habilidade do Líder
  (Lim); quando os Personagens de 2 atacam cedo (Luffy OP16: para ganhar tempo ou quando vão ser trocados); parar de
  atacar para o oponente encher a mão antes da Hancock de 4 (Luffy OP16 contra Xebec e Buggy); e descartar no
  Counter a carta sem Counter (Gum-Gum Rain).
  Dos guias publicados em 18/12/2026: a ordem dos ataques no turno (Karoo: o menor antes do maior, para tirar uma
  carta da mão antes do grande, e os Personagens antes do Líder; contra [Trigger] de remoção, o maior primeiro); a
  carta que encerra o turno de Personagens e por isso vem por último (a Vivi de 5 do Karoo); não bater na Vida sem
  [Banish] num confronto (Karoo contra o Spandam, por causa da cura); o Personagem do oponente que se tira cedo
  (o Saint Gunko de 1, com o Pell) e o que se manda para o fundo do deck em vez de nocautear (o Saint Killingham, com
  o Mr.4); o mulligan que pede um buscador e um caminho para o meio, e troca a mão só de buscadores (Shanks Verde);
  virar antes de travar com o Líder, e travar o que se planeja nocautear no turno seguinte; pagar a habilidade do
  Líder com carta para guardar o DON!! do Evento de Counter, virando DON!! só com a mão cheia (Shanks Verde); travar
  em vez de nocautear quando o K.O. dá carta ao oponente (Shanks Verde contra Gunko e Ms. All Sunday); a trava que vai
  num Personagem ativo (Oden, Luffy de 9) e a que vai num virado (o Líder); e contar a mão do oponente à parte na
  conta do letal do Shanks de 10, que vira o campo mas não para o Counter.
  *Pronto quando:* cada conceito pedido por um guia e fora do perfil tem termo na avaliação e teste de posição.
  *Feito em:* —

- [ ] **D11. Sala do Tempo com o meta do semanal**
  A Sala do Tempo já abre um torneio simulado a partir de um evento (`data/chamber/<id>.json`) com a distribuição dos
  Líderes. Falta gerar esse evento a partir de um torneio encerrado do site, para o Time treinar contra o campo real do
  semanal com os decks do meta e os perfis do Bot do Time.
  *Pronto quando:* o Time abre uma Sala do Tempo com a distribuição de Líderes de um torneio encerrado.
  *Feito em:* —

- [ ] **D12. Atualização dos guias a cada torneio**
  Torneio encerrado regenera o dossiê (D6) e a lista média de cada Líder que já tem guia, e avisa o admin quando um
  Líder sem guia entra no top 8.
  *Pronto quando:* ao encerrar um torneio, o dossiê e a lista média dos Líderes com guia são atualizados e o aviso do
  Líder sem guia aparece na tela "Bot do Time".
  *Progresso:* 03/12/2026: a atualização a cada torneio virou a rotina semanal do D13: o pacote do meta (fase 1) traz
  o dossiê e a lista média dos Líderes do top 8 e diz quais já têm deck do meta, guia e perfil (`deck` em cada Líder).
  O aviso na tela vem com a seção do D14.
  *Feito em:* —

- [ ] **D13. Rotina semanal do meta** 🧱
  Guias, listas e perfis do Bot do Time atualizados toda semana sem o dono do projeto rodar nada à mão
  ([`plano-rotina-do-meta.md`](plano-rotina-do-meta.md)). Toda segunda, à 01h, o servidor monta o **pacote
  do meta** (Líderes do top 8 dos torneios da semana; sem torneio, os 8 mais jogados e os 8 mais vitoriosos do meta
  semanal), com o dossiê, a lista média, os confrontos e a composição de Counter de cada Líder. Uma sessão agendada
  do Claude Code baixa o pacote, escreve os rascunhos dos guias e abre o PR. O guia novo fica "não revisado" no app,
  visível só para o Dev, que responde os pontos a conferir e marca como revisado; na noite seguinte a sessão aplica as
  respostas, escreve a lista e o perfil do bot, mede no auto-jogo e abre o PR que publica o guia para o Time.
  Fases: (1) pacote do meta no servidor; (2) revisão do guia no app; (3) procedimento da sessão agendada, script de
  medição no repositório e a tarefa agendada.
  *Pronto quando:* um Líder novo no top 8 do semanal chega como rascunho de guia num PR sem ninguém rodar nada; o Dev
  revisa no app; e, na noite seguinte, a lista e o perfil do bot chegam em outro PR, com a medição.
  *Progresso:* 03/12/2026 · [PR #321](https://github.com/Xaleh/gumgumfight/pull/321), fases 1 a 3 (parte do repositório).
  Fase 1: o pacote do meta (`apps/server/src/meta/`, tabela `meta_packs`), a agenda (segunda,
  01h de Brasília, num processo à parte, esperando o torneio encerrar), as rotas `/api/meta-pack` (Dev ou a senha
  `META_PACK_TOKEN`) e o comando `npm run meta:pack -w @gumgum/server`.
  Fase 2: o rascunho do guia fica em `data/decks/meta/drafts/` (texto e pontos a conferir), fora da vista
  do Time; o Dev responde os pontos e marca como revisado no bloco "Rotina do meta" da tela "Bot do Time" (tabela
  `guide_reviews`, rotas `/api/meta-guides`), que também mostra o último pacote e o botão de gerar agora. O guia do
  Xebec é o primeiro rascunho.
  Fase 3, a parte do repositório: o procedimento da sessão agendada
  ([`rotina-do-meta-sessao.md`](rotina-do-meta-sessao.md)), o registro do que ela já fez e a medição no auto-jogo como
  comando (`npm run meta:bench -w @gumgum/server`). No mesmo dia, depois do merge: a senha do pacote no servidor e no
  ambiente da sessão e a tarefa agendada (todo dia, 02h de Brasília).
  04/12/2026 · a primeira noite não abriu PR: a sessão criada pela tarefa agendada nasce sem o repositório. A tarefa
  foi trocada por um **despachante** ([`rotina-do-meta-despachante.md`](rotina-do-meta-despachante.md)): uma sessão
  fixa, acordada às 02h, que cria uma sessão com o repositório para cada parte (rascunhos e publicação). A primeira
  rodada, disparada à mão, criou as duas sessões (pacote `2026-12-04` e o guia revisado do Xebec): 8 rascunhos
  ([PR #328](https://github.com/Xaleh/gumgumfight/pull/328)) e o Xebec publicado
  ([PR #329](https://github.com/Xaleh/gumgumfight/pull/329)), depois de corrigido um teste que estourava o tempo no
  contêiner das sessões ([PR #327](https://github.com/Xaleh/gumgumfight/pull/327)). No mesmo dia, para pesar menos
  no limite da assinatura, o despachante passou para o Sonnet 5.5 e as sessões de trabalho para o Opus 5.5. Falta
  conferir a primeira noite sem ninguém disparar.
  *Feito em:* —

- [ ] **D14. Seção "Sala do Tempo" do Time** 🧱
  O menu "Bot do Time" vira "Sala do Tempo", a casa do treino do Time
  ([`plano-rotina-do-meta.md`](plano-rotina-do-meta.md), seção 6): só entra quem tem o perfil Time, que só o Dev dá
  ou tira; o jogo contra o Bot do Time sai da tela principal e a Sala do Tempo sai da seção de torneios, e os dois vêm
  para cá; **torneio expresso** contra bots do Time com os decks do meta do momento, em que o jogador escolhe só o
  número de rodadas; os **guias** como cartões, com apresentação visual (cartas, curva, confrontos) e não só texto; e
  os botões do Dev (gerar o pacote, estado da rotina, revisar os guias). Visual de sala branca a perder de vista, com
  arte original.
  *Pronto quando:* o Time treina, joga o torneio expresso e lê os guias numa seção só, e nada disso aparece para quem
  não é do Time.
  *Progresso:* 03/12/2026: **fase 1 (a tela) pronta** ([`plano-secao-sala-do-tempo.md`](plano-secao-sala-do-tempo.md)):
  o saguão com as portas Treino, Torneio simulado, Guias (com o guia visual), Relatórios e Oficina (Dev); o nível Time
  saiu do treino da tela inicial, as salas saíram da lista de torneios e a aba "Bot do Time" saiu da Administração; a
  marca Time e as ações de atualizar passaram a ser só do Dev. 04/12/2026: **fase 2 (torneio expresso) pronta**: a
  porta Torneio expresso, em que o jogador escolhe o deck e as rodadas (2 a 7; o evento tem 2^rodadas jogadores) e o
  servidor monta o evento com os decks do meta na proporção do último pacote do meta, começa e gera cada rodada
  quando a mesa do jogador termina. 04/12/2026: começo da **fase 3**: os confrontos do guia em cartões (a arte do
  Líder, a porcentagem e a cor do lado, do verde ao vermelho) e a lista "Como jogar cada um" com a foto do Líder na
  frente de cada item. 10/12/2026: o guia abre em **formato de artigo** (versão curta em destaque, índice, abertura,
  lista num painel com as imagens, começo, meio e fim de jogo, plano de turnos em passos numerados, caixas de
  destaque, números da amostra recolhidos no fim) e as **cartas citadas no texto** mostram a carta no ponteiro e no
  toque; o texto do guia do Law foi reescrito nesse formato, como piloto, e o roteiro da rotina passou a pedir o
  formato novo. Falta o resto da fase 3 (os outros números do pacote do meta, o desempenho do Time por Líder
  adversário). No mesmo dia, os outros onze guias publicados foram reescritos no formato de artigo, sem fato novo (a
  lista, os confrontos, as tabelas da amostra e a revisão de cada um ficaram como estavam). Ainda em 10/12/2026, a pedido
  do dono do projeto, o texto que o Time lê passou a ser escrito em voz de jogador, sem mostrar o processo (amostra,
  torneio, revisão, bot, contagens); a versão com os números e a revisão de cada guia foi para
  `data/decks/meta/fontes/`, que o app não mostra. 12/12/2026: a lista "Como jogar cada um" virou um trilho de
  cartões lado a lado, com rolagem na horizontal; o cartão escolhido abre o banner nas cores do Líder e o texto
  contra ele.
  *Feito em:* —

- [ ] **D15. Revisão do rascunho dentro do guia visual**
  O Dev revisa o rascunho de um guia do meta no próprio guia visual da Sala do Tempo, e não numa caixa de texto
  separada na Oficina: cada ponto a conferir aparece no capítulo de que fala, com o campo de resposta ali, e as
  observações e o "marcar como revisado" ficam no fim do guia.
  *Pronto quando:* o Dev abre o rascunho pela Oficina, responde os pontos nos capítulos, marca como revisado, e a
  rotina da noite lê as respostas como antes.
  *Andamento:* feito em 04/12/2026, à espera do merge (`components/GuideDraftReview.tsx`; os pontos vão para o capítulo
  pelo id ou pelo texto; barra de progresso no pé; `e2e/meta-routine.spec.ts`).
  *Feito em:* —

- [ ] **D16. Rotina do meta, parte C: os relatórios do Time melhoram o bot**
  Os relatórios das partidas contra o Bot do Time (treino e torneio expresso: jogadas marcadas, nota e comentário)
  entram na rotina da noite: a sessão da parte C refaz cada partida pelo replay (com a mão do bot), cruza com as
  marcações e o guia, muda o perfil do deck quando o erro é dele (medido com o perfil novo e o da `main`) e anota no
  D10 o que o bot não sabe avaliar ([`rotina-do-meta-sessao.md`](rotina-do-meta-sessao.md), parte C).
  *Pronto quando:* com um relatório novo, a rotina da noite abre um PR "Rotina do meta: relatórios <ids>" com as
  mudanças medidas, ou diz que não há o que mudar e por quê, e o merge marca os relatórios como usados.
  *Progresso:* 04/12/2026: a rota `GET /api/meta-reports` (relatórios não tratados, com o traço do bot e sem o nome
  de quem jogou), a lista dos tratados (`data/rotina-do-meta/relatorios-tratados.json`), o procedimento e o
  despachante com a parte C. Falta a primeira noite com relatório.
  *Feito em:* —

- [x] **D17. Régua do bot: medição que enxerga 5 pontos**
  As séries de 80 partidas da rotina só enxergam diferenças de ±11 pontos, e desde a rodada 3 toda mudança do bot
  saiu "dentro do ruído". Um comando `npm run bot:regua -w @gumgum/server` compara duas versões do bot (nível,
  pesos, perfil e opções do planejador) nos decks do meta, em partidas pareadas (mesma semente, decks e quem começa
  trocados), com intervalo de 95%, parada antecipada, teto de simulações por decisão em vez de relógio (para a série
  repetir em qualquer máquina) e um processo por núcleo. O resultado vai para `docs/bot-regua-registro.md`
  ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 4.1). Roda na máquina do dono do projeto.
  *Pronto quando:* a mesma versão dos dois lados dá 50% dentro do intervalo, o `normal` contra o `team` é reprovado,
  e uma série de 1.500 partidas sai com uma linha pronta para o PR.
  *Progresso:* 12/12/2026: o comando, o teto de simulações na busca do turno (`maxSims`) e os dois testes da régua
  nos 14 decks do meta: o `normal` contra o `team` reprovado em 120 partidas (34,2%, de 26,2% a 42,1%), e o `team`
  contra ele mesmo com outros sorteios em 49,7% (46,0% a 53,5%, 380 partidas). Uma série até o teto, sem parada
  antecipada, saiu com uma linha em 1h40: 49,3% (47,5% a 51,1%) em 1.500 partidas. Como usar:
  [`bot-tempo.md`](bot-tempo.md), "Como medir"; as séries: [`bot-regua-registro.md`](bot-regua-registro.md).
  *Feito em:* 12/12/2026 · [PR #358](https://github.com/Xaleh/gumgumfight/pull/358)

- [x] **D18. Placar do Bot do Time contra o Time**
  O objetivo do bot é ganhar de gente, e isso não é medido. Na Oficina, só para o Dev: vitórias e derrotas do Bot do
  Time contra os membros do Time nos últimos 30 dias, por deck do bot e por Líder do jogador, com a nota média dos
  relatórios. A partida de treino passa a guardar o nível do bot de um jeito consultável
  ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 4.2).
  *Pronto quando:* o Dev abre o placar e vê a linha de base do bot atual, por deck.
  *Progresso:* 14/12/2026: a partida guarda o nível do bot (`matches.bot_level`), da sala do servidor, do treino do
  navegador (o `team` só de quem é do Time) e dos torneios da Sala do Tempo; as partidas antigas receberam o nível das
  notas, das marcações e dos relatórios. O placar fica na Oficina: total, por deck do bot e por Líder de quem jogou,
  com a taxa do bot, o intervalo de 95% e a nota média. A linha de base em número sai da produção, depois do deploy;
  a meta de cada fase é do dono do projeto.
  *Feito em:* 14/12/2026 · [PR #362](https://github.com/Xaleh/gumgumfight/pull/362)

- [ ] **D19. Busca de dois turnos no Bot do Time (protótipo e decisão)** 🧱
  O bot só enxerga o próprio turno. Para as 4 a 6 melhores linhas da busca, sortear a mão do oponente pelo deck
  provável do Líder dele (sem ler a mão real), simular o turno dele com o bot rápido e avaliar a posição no começo do
  turno seguinte; vence a linha de melhor média. Só no nível `team`, com relógio de 2 a 3 s por turno. Os conceitos
  do D10 que dependem do turno do oponente viram testes de posição daqui
  ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 5).
  *Pronto quando:* a busca nova foi medida na régua (D17) contra o Time atual e a decisão está registrada: adotada,
  se venceu com o limite de baixo do intervalo acima de 50% e sem quebrar teste de posição; ou descartada, na tabela
  "o que foi medido e não melhorou" do [`bot-tempo.md`](bot-tempo.md).
  *Progresso:* 17/12/2026: protótipo em `packages/engine/src/bot/lookahead.ts` (6 linhas, 6 mundos do deck provável,
  o turno do oponente pelo bot heurístico, troca de linha só com folga de 2 erros-padrão), com os testes de posição da
  fase principal passando também no Time com dois turnos. Na régua contra o Time: 51,3% (48,6% a 53,9%) em 788
  partidas, "nenhuma é 5 pontos melhor". **Não adotada**: registrada no `bot-tempo.md`; o código fica desligado, para
  a régua e para o professor da fase 3.
  *Feito em:* —

- [ ] **D20. A mecânica dos dois decks, lida das cartas**
  Nas partidas do dono do projeto (22/12/2026), o Bot do Time deixou passar 44 ataques ao Líder com Counter na mão e
  recusou a Charlotte Linlin em 65 de 78 vezes: a projeção de defesa (`incomingHits`) só conta Blockers e o Counter da
  mão, e não sabe que o Líder do Luffy OP18 ataca duas vezes. Uma função lê do texto das cartas (sem nome de carta no
  código), para os dois decks, a defesa além do Counter impresso (poder a mais quando atacado, poder pago com
  descarte, poder a menos no atacante, Counter condicional, Blockers, e o custo de cada um), quantos ataques cabem num
  turno e de onde vem a compra; o do oponente pela mão provável, sem espiar. A projeção de defesa passa a usá-la. As
  posições dos replays viram testes, sem o nome de quem jogou
  ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seções 5.2 e 5a).
  *Pronto quando:* os testes mostram o Newgate, a Linlin e o Shiki contados na defesa do Xebec e o ataque duplo do
  Líder do Luffy OP18 contado no ataque; o relatório das posições de gente diz quantas decisões mudaram; e a régua
  decidiu: adotado se vence o Time atual com o limite de baixo acima de 50%, ou registrado no
  [`bot-tempo.md`](bot-tempo.md) como medido e não adotado.
  *Progresso:* 22/12/2026: a conta em `packages/engine/src/bot/mechanics.ts` (defesa do campo, atacar de novo,
  compra), usada em `incomingHits` pelo peso `fieldMechanics`, com testes no Xebec e no Luffy OP18; o modo
  `--defesa` do diagnóstico e as 10 partidas em `data/replays-gente/`. Na régua, 50,0% (47,7% a 52,3%) em 120
  partidas, "nenhuma é 5 pontos melhor"; nas posições de gente, os mesmos 7 de 51 ataques segurados com Counter e
  menos habilidades de campo aceitas (46 contra 51). **Não adotada sozinha**: o peso fica desligado, registrado no
  `bot-tempo.md`, como base do D21.
  *Feito em:* —

- [ ] **D21. O relógio: 3 a 4 turnos à frente, por conta**
  Tempo e vantagem de cartas pesam diferente conforme quem ganha a corrida. Com os recursos do D20, uma conta (não uma
  busca) projeta 3 a 4 turnos dos dois lados e diz em quantos turnos o bot fecha a partida e em quantos ele morre. O
  valor da Vida e o da carta na mão passam a depender da diferença entre os dois relógios, no lugar de valerem o mesmo
  em qualquer confronto ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 5a). Depende do D20.
  *Pronto quando:* testes de posição mostram o relógio dos dois lados nas posições de gente (o bot com o relógio mais
  curto pressiona; com o mais longo, defende cedo); o relatório das posições de gente; e a decisão da régua, como no
  D20.
  *Progresso:* 22/12/2026: a conta em `packages/engine/src/bot/clock.ts`, com testes, e os pesos `clockKill` e
  `clockDie` na avaliação. A primeira versão fez 56,7% na régua (51,5% a 61,9%, 240 partidas) e, reconferida sem parada
  antecipada, 52,1% (49,1% a 55,1%, 800), quebrando 9 testes de posição; a que passa neles fez 50,0% (46,2% a 53,8%, 320). **Não adotado como termo da avaliação**: os pesos
  ficam em 0, registrado no `bot-tempo.md`. A conta fica para o D22 escolher o plano pela corrida.
  *Feito em:* —

- [ ] **D22. O plano de jogo escolhido a cada turno**
  Hoje cada deck tem um arquétipo fixo para a partida inteira. Cada plano (fechar rápido, controle de campo, starve,
  stall ou levar para o fim, midrange) vira um conjunto de pesos; no começo de cada turno, o bot escolhe o plano pelo
  plano do confronto (D23) e pelo relógio (D21), e troca quando a corrida muda. Sem regra "se X faça Y": o plano muda
  o que vale mais, e a busca do turno escolhe as jogadas. O arquétipo vira o plano de partida quando o confronto não
  diz nada ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 5a). Depende do D21 e do D23.
  *Pronto quando:* testes de posição mostram a troca de plano; a régua decidiu, como no D20; e uma nova série de
  partidas do dono do projeto contra a versão nova foi comparada com a de 22/12/2026.
  *Feito em:* —

- [ ] **D23. O plano do confronto nos guias e nos perfis**
  A seção "Confrontos" dos guias ganha uma estrutura fixa por Líder adversário: o plano de jogo no começo, no meio e no
  fim, o que o deck dele quer fazer e a ameaça principal, o que guardar contra ele e quando trocar de plano, a partir
  do que a rotina do meta junta (textos, vídeos, dados de torneio). O perfil ganha o campo `plan` em `matchups`, que o
  D22 lê. Absorve do D10 a preferência entre atacar Vida ou Personagem em cada confronto
  ([`plano-bot-competitivo.md`](plano-bot-competitivo.md), seção 5a).
  *Pronto quando:* o formato está no procedimento da rotina do meta, os guias dos decks do meta têm a seção nova
  revisada pelo Time, e os perfis só mudam depois dessa revisão.
  *Andamento (22/12/2026):* o formato está pronto: as linhas fixas de "Como jogar cada um" (Ele quer, Começo, Meio,
  Fim, Atacar, Guardar, Trocar de plano) e as seis palavras de plano, em `data/decks/meta/README.md` e na rotina do
  meta (partes A e B); o campo `plan` em `matchups` do perfil (`MatchupPlan`, validado); e a tela mostra as linhas
  de cada confronto. O piloto é o rascunho do Xebec (`drafts/op17-xebec.md`, ponto `matchups-planos`), à espera da
  revisão. Nenhum perfil mudou.
  *Feito em:* —

## Fase E — Social e comunidade

- [x] **E1. Perfil público do jogador**
  Página com o cartaz WANTED, bounty, Líderes mais jogados, partidas recentes com replay e decks públicos.
  *Pronto quando:* o perfil abre por link, mostra só o que é público e o jogador escolhe o que aparece.
  *Feito em:* 2026-11-25 — [PR #221](https://github.com/Xaleh/gumgumfight/pull/221)

- [x] **E2. Amigos e convite direto**
  Lista de amigos com quem está online e convite para partida por notificação push (a infraestrutura de push já existe
  em `apps/server/src/push/`).
  *Pronto quando:* dá para adicionar, aceitar e remover amigos, ver quem está online e convidar com um toque. O
  convite abre a sala direto.
  *Feito em:* 25/11/2026 · [PR #223](https://github.com/Xaleh/gumgumfight/pull/223)

- [ ] **E3. Temporadas da ranqueada**
  Ranking geral por temporada, reset parcial do bounty e recompensas cosméticas no fim.
  *Pronto quando:* a temporada tem início e fim, o ranking é por temporada, o reset roda sozinho e o histórico das
  temporadas passadas fica visível.
  *Feito em:* —

- [ ] **E4. Integração com Discord** 🧱
  Bot que avisa torneios, resultados, partidas ao vivo e o resumo do meta. Depois, login pelo Discord (hoje só existe
  o login com Google).
  *Pronto quando:* um servidor do Discord recebe os avisos configurados e dá para entrar no site com a conta do Discord.
  *Feito em:* —

- [x] **E5. Clubes e lojas** 🧱
  Grupos locais com liga recorrente por pontos e torneios semanais que se repetem sozinhos, ligados ao perfil
  Organizador.
  *Pronto quando:* um organizador cria o clube, os jogadores entram, a liga soma pontos dos torneios e o torneio da
  semana é criado sozinho.
  *Plano:* [`plano-bandos-e-liga.md`](plano-bandos-e-liga.md) (3 fases).
  *Progresso:* fase 1 de 3 (bandos, os times dos jogadores, com a mini logo na frente do nome; liga por pontos criada e
  configurada só pelo admin, com duração, torneios, pontos de cada atividade e classificação individual e por bando)
  em 2026-11-30, [PR #268](https://github.com/Xaleh/gumgumfight/pull/268); fase 2 de 3 (a mini logo na mesa, no replay,
  no Yonko, no chat do lobby e no kit; avisos da liga por notificação; resultado congelado no fim, com a arte do pódio e
  os troféus no perfil; a liga na página do bando e o convite de amigos para o bando) em 2026-11-30,
  [PR #270](https://github.com/Xaleh/gumgumfight/pull/270); fase 3 de 3 (o torneio da semana criado sozinho, a liga de
  loja entregue pelo admin a um Organizador e a uma loja parceira, e o bando verificado) em 2026-11-30.
  *Feito em:* 2026-11-30 — [PR #271](https://github.com/Xaleh/gumgumfight/pull/271)

## Fase F — Conteúdo e divulgação

Ligado ao kit de Instagram (`marketing/instagram/`).

- [ ] **F1. Arte semanal do meta**
  O resumo do meta em frases vira imagens para post e stories, gerado sozinho, no mesmo esquema do `apps/web/src/recap/draw.ts`.
  *Pronto quando:* toda semana as imagens ficam prontas para baixar, nos formatos do feed e dos stories.
  *Feito em:* —

- [x] **F2. Trecho do replay em vídeo ou GIF**
  "Jogada da semana" pronta para Reels: escolher um trecho do replay e exportar, usando o destaque de carta do modo
  transmissão.
  *Pronto quando:* dá para marcar início e fim no replay e baixar o vídeo vertical (e o GIF) sem informação escondida
  da partida.
  *Feito em:* 2026-11-25, [PR #226](https://github.com/Xaleh/gumgumfight/pull/226)

## Fase G — Acessibilidade e apoio

- [ ] **G1. Acessibilidade**
  Modo para daltonismo (as cores das cartas são centrais no jogo), escala de fonte e navegação por teclado fora da partida.
  *Pronto quando:* a cor de cada carta tem também um símbolo ou padrão, a fonte escala sem quebrar as telas e os menus
  funcionam só com o teclado.
  *Feito em:* —

- [ ] **G2. Cosméticos para quem apoia**
  Capas de carta, tapetes e molduras do WANTED com arte própria, como benefício de apoio (ver [`apoio/`](apoio/README.md)).
  Só arte original, sem material da Bandai ou da Toei.
  *Pronto quando:* quem apoia escolhe os cosméticos no perfil, eles aparecem na mesa para os dois lados e o acesso
  segue o nível de apoio.
  *Feito em:* —

- [ ] **G3. Guia do Líder no novo nível de apoio** 🧱
  Página "Guia do Líder" para o jogador: o guia do deck, a lista de referência, os matchups e os replays do top 8,
  liberada para um novo nível de apoio, ainda a criar (`apps/server/src/support/tiers.ts`). Os guias saem dos itens D7
  e D8; combina com o B3 (treino de matchup para todos).
  *Pronto quando:* quem tem o novo nível abre o guia, a lista de referência, os matchups e os replays do top 8 de cada
  Líder; quem não tem vê a chamada para apoiar.
  *Feito em:* —

## Como pedir um item

Cole numa sessão nova do Claude Code, com este repositório:

```
Item a implementar: PRÓXIMO
(troque PRÓXIMO por um ID do roadmap, ex.: A2, para escolher um item específico)

Leia docs/roadmap.md. Se o item acima for "PRÓXIMO", pegue o primeiro item ainda não marcado ([ ]),
na ordem das fases. Implemente só esse item.

Como trabalhar:
1. Leia a seção "Regras para todo item" do roadmap, o README e a parte da docs/documentacao-tecnica.md
   que o item toca. Confira no código se algo parecido já existe antes de criar coisa nova.
2. Antes de codar, me mostre um plano curto: o que vai mudar, os arquivos principais, as tabelas
   novas (se houver) e como vai testar. Se o item for grande (🧱), proponha dividir em fases e escreva
   docs/plano-<nome>.md; implemente só a primeira fase agora.
3. Crie uma branch a partir da main com um nome que descreva o item.
4. Implemente seguindo o padrão do projeto: regras no packages/engine, servidor como autoridade,
   nenhuma informação escondida vazando, textos da interface nos seis idiomas (mesmas chaves do pt-BR).
5. Escreva os testes, rode `npm run typecheck` e `npm test` e corrija até tudo passar.
6. Atualize o README (e a documentação técnica, se mudou banco, rota ou arquitetura) descrevendo o
   que passou a existir.
7. No docs/roadmap.md, marque o item como [x] (ou, se foi dividido, anote a fase concluída na linha "Progresso"
   do item) e preencha "Feito em" com a data e o link do PR.
8. Faça commit, dê push e abra o PR para a main com um resumo do que mudou e de como testar.
   NÃO faça merge na main (ela publica em produção).
9. Trello (quadro "GumGum Fight", card cujo título começa pelo ID do item, ex.: "B1 · "):
   - ao começar a implementar (depois do plano), mova o card para "Em execução";
   - ao abrir o PR, mova o card para "Em teste/Validação" e comente nele o link do PR, o que ficou
     pronto e, se o item foi dividido, qual fase foi entregue.
   Não mova para "Concluído": isso eu faço depois do merge. Se o Trello não estiver disponível
   nesta sessão, pule este passo e me avise no fim.

No fim, me diga em poucas linhas o que ficou pronto, o que ficou de fora e qual é o próximo item.
```
