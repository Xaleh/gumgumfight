# Plano: Bandos e liga por pontos (roadmap E5)

> Status: **as 3 fases entregues** (30/11/2026). Fase 1: bandos, mini logo ao lado do nome e liga por pontos
> configurada pelo admin. Fase 2: a mini logo na mesa, no replay, no Yonko, no chat do lobby e no kit; os avisos da liga;
> o resultado congelado no fim, com a arte do pódio e os troféus no perfil; a liga na página do bando e o convite de
> amigos para o bando. Fase 3: o torneio da semana criado sozinho, a liga de loja (com o Organizador responsável e a
> loja parceira) e o bando verificado. O README ("Bandos e liga por pontos") e a documentação técnica (seções 7, 11 e
> Apêndice B) descrevem o que existe; este arquivo é o desenho.

## 1. O que é

O item E5 do roadmap ("Clubes e lojas") pedia grupos com liga recorrente por pontos. O pedido que virou esta
entrega foi mais direto:

- **times** que as pessoas criam e em que entram, com uma **mini logo** (do tamanho de um emoji) na frente do nome
  de cada membro;
- uma **liga** com pontuação **individual e por time**, em que várias atividades dão pontos (participar de um
  torneio, vencer, passar no desafio do dia…);
- **só o admin** cria a liga e configura a duração, quantos torneios ela tem e quantos pontos vale cada atividade.

O objetivo por trás é movimentar a comunidade: dar um motivo para abrir o app todo dia e para chamar os amigos.

### Por que "Bando" e não "Time"

No projeto, **Time** já é a equipe do GumGum Fight: a marca `users.team`, o Bot do Time, o antigo "torneio do time"
(Torneio da Tripulação). Um segundo "time" na mesma interface confundiria. O time dos jogadores se chama **Bando**
(bando pirata); no código, `crews` (`apps/server/src/crews/`, que não se mistura com `apps/server/src/team/`).
Nos outros idiomas: Crew, Banda, Équipage, Bande, 海賊団.

## 2. Bandos

| Pergunta | Resposta |
|---|---|
| Quem cria? | Qualquer conta (login Google). Quem cria é o **capitão**. Até 3 criações por conta a cada 24 h. |
| Quantos bandos por pessoa? | Um por vez. Para trocar, sai de um e entra em outro. |
| Como se entra? | Bando **aberto**: pela lista, um toque. Bando **fechado**: só pelo convite (`/?bando=CÓDIGO`, 8 letras). O capitão troca o código quando quiser. |
| Quantos membros? | Até 50 (`MAX_CREW_MEMBERS`). |
| O que o capitão faz? | Edita nome, descrição e emblema, envia a logo, remove membros, passa o posto, troca o convite e desfaz o bando. Admins também (moderação). |
| E se o capitão sai? | O posto passa para o membro mais antigo. Se era o último, o bando é desfeito e o nome fica livre. |
| O que é público? | Nome, emblema, logo, descrição e os membros (pelo nome público de jogador, nunca o da conta Google). O código de convite só chega aos membros. |

**Mini logo.** Cada bando tem um **emblema**: um símbolo (um emoji de uma lista fixa) sobre uma cor (de uma
paleta fixa). O capitão pode enviar uma **logo** (PNG, JPEG ou WebP, recortada e reduzida para 128 px no navegador,
até 128 KB), que passa a valer no lugar do emblema. Nada de arte de terceiros: a lista de símbolos é de emojis
comuns e a tela pede arte própria na logo (regra 10 do roadmap). Admin pode tirar a logo ou desfazer o bando.

Onde a mini logo já aparece: classificação da liga, página do bando, torneios (inscritos, mesas, classificação e
campeão), lista de amigos, perfil público e o bloco da liga na tela inicial. A mesa da partida fica para a fase 2
(o nome do jogador vive dentro do estado do motor; ver seção 6).

**Passagens.** `crew_members` guarda cada entrada com início e fim. É o que deixa a liga atribuir os pontos ao
bando **da época**: quem troca de bando não leva os pontos junto, e ninguém "empresta" pontos entrando num bando
no último dia.

## 3. Liga

Só admins (`isAdmin`: Admin e Dev) criam, editam, publicam e apagam. Uma liga tem:

- **nome** e **descrição** (regras extras, prêmios);
- **período**: dia de início e dia de fim, os dois inclusive, no horário de Brasília (o mesmo fuso do desafio
  do dia), até 366 dias;
- **quantos torneios** ela terá (opcional): vira a barra "Torneios: 3 de 8";
- **os torneios que contam**: o admin marca cada um (`league_tournaments`), antes ou depois de acontecer. A Sala
  do Tempo não pode ser marcada (é um evento simulado);
- **a pontuação de cada atividade** e dois tetos (tabela abaixo);
- **publicada ou rascunho**: o rascunho só existe para admins.

Pode haver mais de uma liga ao mesmo tempo (uma geral e uma de loja, por exemplo), e um torneio pode contar para
mais de uma.

### Atividades e pontos (padrão sugerido; tudo configurável, zero desliga)

| Atividade | Padrão | Como conta |
|---|---|---|
| `tournamentJoin` Participar de um torneio | 1 | Jogou um torneio da liga. Quem só levou W.O. por ausência não participou. |
| `tournamentWin` Vencer o torneio | 2 | 1º da classificação final. Soma com a participação (campeão = 3). |
| `tournamentFinal` Vice-campeão | 1 | 2º lugar, em torneios com 4 jogadores ou mais. |
| `tournamentTop4` 3º ou 4º lugar | 0,5 | Em torneios com 8 jogadores ou mais. |
| `tournamentMatchWin` Vitória em partida de torneio | 0 | Cada série vencida num torneio da liga (W.O. a favor conta; bye não). |
| `daily` Desafio do dia | 0,5 | Cada dia resolvido dentro do período. |
| `dailyStreak` Sequência no desafio | 1 | Bônus a cada 7 dias seguidos, contados dentro da liga. |
| `rankedWin` Vitória na ranqueada | 0,25 | Contra outro jogador, até `rankedWinsPerDay` por dia (padrão 4; 0 = sem teto). |
| `firstMatch` Primeira partida do dia | 0,25 | A primeira partida online do dia contra outro jogador: partida rápida, sala privada ou ranqueada (a de torneio pontua pelo torneio). |
| Ajuste da organização | — | Bônus ou desconto dado à mão pelo admin, com motivo (evento presencial, fair play, punição). |

Os limites de 4 e 8 jogadores existem para um torneio de 3 pessoas não premiar todo mundo com pódio.

### Pontuação do bando

Soma dos pontos que cada jogador fez **enquanto estava no bando**. O admin pode limitar aos **N membros que mais
pontuaram** (`crewTop`; 0 = todos), para um bando de 50 não ganhar só por ter mais gente. Ajustes dados direto ao
bando somam por cima. Bando desfeito sai da classificação; os pontos individuais ficam.

### De onde vêm os pontos: nada é gravado

A classificação **não é uma tabela**: ela é refeita no servidor (`leagues/points.ts`) a partir dos fatos que o
jogo já grava, e que o navegador não consegue forjar:

- torneios: `tournaments`, `tournament_players`, `tournament_matches` (classificação final por `standings`);
- desafio do dia: `daily_results` (só donos `user:<id>`);
- partidas: `match_seats` (fila, vitória, oponente humano, `played_at`), com o índice novo `seats_played`.

Consequências boas: uma atividade nunca conta duas vezes; mudar a pontuação no meio da liga vale para o período
inteiro (o admin pode calibrar depois de ver os primeiros dias); apagar a liga não perde nada; e não há "gancho"
espalhado pelo código de torneio, desafio e partida que possa esquecer de pontuar. O custo é recalcular: a tabela
fica em memória por 15 s (ou até mudar uma liga ou um bando), e o cálculo são três consultas agregáveis por liga.

Só contas pontuam. Quem joga sem login aparece no jogo normalmente, mas não entra na liga (a tela avisa).

### Telas

- **Liga** (menu → Liga, ou `/?liga=<id>`): cabeçalho com período, dias que faltam e a barra de torneios; o cartão
  "você" (sua posição, a do seu bando, ou o convite para entrar num bando); abas **Jogadores**, **Bandos**,
  **Como pontuar**, **Torneios**, **Meus pontos** (o extrato: cada atividade que deu ponto, com data e motivo) e,
  para admins, **Gerenciar**.
- **Bandos** (menu → Bandos, ou `/?bando`): seu bando, criar, entrar com convite, a lista com busca, e a página
  de cada bando com os membros e o painel do capitão.
- **Tela inicial**: o bloco **Liga** aparece quando há liga publicada em andamento ou por começar.
- **Administração → Liga**: o mesmo painel da aba Gerenciar.
- **Torneio**: a página mostra "Vale pontos na liga X" quando ele foi marcado.

## 4. Banco

Cinco tabelas novas (migração em `crews/store.ts` e `leagues/store.ts`, chamadas pelo `db.ts`) e um índice:

- `crews`, `crew_members` (passagens, com índice único parcial "uma passagem aberta por conta");
- `leagues` (as regras em JSON), `league_tournaments`, `league_adjustments`;
- `seats_played` em `match_seats(played_at)`.

Nada existente muda de forma. Detalhes na seção 7 da [documentação técnica](documentacao-tecnica.md).

## 5. Testes

- Servidor: `apps/server/test/crews.test.ts` (criar, nomes, entrar aberto/fechado/cheio, capitão, saída e
  sucessão, limite de criação, logo, mini logo no perfil, amigos e torneio) e `apps/server/test/leagues.test.ts`
  (só admin, validações, rascunho, situação pelas datas, torneio com participação/vitória/vice, W.O., desafio do
  dia e sequência, ranqueada com teto, primeira partida, ajustes, bando da época, top N, cache).
- Fase 2, servidor: `apps/server/test/league-phase2.test.ts` (o bando no resumo da sala, no replay gravado, no
  Yonko, no chat do lobby e no kit; o relógio: congelamento, troféus, aviso final uma vez, começo, última semana,
  ultrapassagem e bando que sobe; a liga na página do bando; o convite de amigos).
- Web: `apps/web/test/crewLink.test.ts` (links, pontos, datas, a linha de origem dos pontos e as mesmas chaves
  nos seis idiomas).
- Fase 3, servidor: `apps/server/test/league-phase3.test.ts` (o próximo dia e hora do modelo, a criação de um
  torneio de cada vez com check-in e início automático, o limite de torneios, o período, as permissões do Organizador
  responsável e da liga de loja, o selo de bando verificado).
- Ponta a ponta: `e2e/league.spec.ts` (capitão cria o bando, amigo entra pelo convite, admin cria a liga e dá
  ajustes, classificação com a mini logo; e a criação de bando no iPhone).

## 6. Fases

### Fase 1 — Bandos e liga (entregue)

O que está nas seções 2 a 5.

### Fase 2 — A mini logo em toda parte e a liga chamando o jogador (entregue)

- **Mini logo na mesa**: o resumo da sala online (`Room.info().players[i].crew`, por `RoomDeps.crewOf`) e o das mesas
  do Yonko (`YonkoDeps.crewOf`) trazem o bando de cada lugar; o navegador o passa à faixa do nome por um contexto do
  React (`TableCrews`), sem nada no motor. Vale para quem joga e para quem assiste. O **replay** guarda o bando de cada
  lado no fim da partida (`crews`, no replay gravado e no de `Room.replay()`): ele mostra o bando da época, e uma logo
  trocada depois cai para o emblema. O **chat do lobby** mostra o bando de agora de quem escreveu, e o **kit de
  divulgação** põe o emblema e o nome do bando embaixo do nome do campeão (a logo enviada não entra no cartaz).
- **Avisos da liga** (categoria nova **Liga** nas notificações, `push_subscriptions.league`), pelo relógio da liga
  (`leagues/clock.ts`, a cada 10 min):
  - "a liga começou", a todos que querem esses avisos, só nos 2 primeiros dias (uma liga antiga não é anunciada);
  - "última semana", a 7 dias do fim, só em ligas de 14 dias ou mais;
  - "você foi ultrapassado", para quem estava entre os 10 primeiros e caiu de posição;
  - "seu bando subiu", para os membros de um bando que subiu e chegou ao pódio;
  - o resultado final de cada um (para os que estão no resultado congelado).
  Cada aviso sai uma vez (`league_notices`); os de posição, no máximo um por pessoa ou bando por dia e liga. A
  primeira volta numa liga em andamento só anota as posições (`league_ranks`).
- **Fim de liga**: no primeiro passo do relógio (ou na primeira leitura da página) depois do último dia, o resultado é
  congelado em `leagues.final` (as 100 primeiras linhas de cada classificação) e o pódio vira troféu
  (`league_trophies`): os 3 primeiros jogadores e, nos 3 primeiros bandos, quem pontuou por eles. Se o admin mexer na
  liga depois (regras, datas, torneios, ajustes), o resultado é refeito, sem repetir o aviso. A tela da liga mostra o
  **pódio final** e a **arte para compartilhar** (feed ou stories, `drawLeaguePodium` em `recap/draw.ts`), e o
  **perfil público** mostra os troféus.
- **A liga na página do bando** (`GET /api/crews/:id/league`): a posição do bando em cada liga em andamento e quanto
  cada um trouxe, inclusive quem saiu (os pontos ficam com o bando).
- **Chamar amigos para o bando** (`POST /api/crews/:id/invite`): qualquer membro chama um amigo aceito que ainda não está
  no bando; o amigo recebe a notificação (categoria Amigos) com o link do convite, que entra mesmo num bando fechado.
  Até 20 convites por hora por conta, e o mesmo amigo de novo só depois de 6 horas. A decisão de abrir para qualquer
  membro, e não só para o capitão, é porque o código de convite já está à vista de todos eles.

### Fase 3 — Torneio da semana e clubes de loja (entregue)

- **Torneio da semana criado sozinho** (`leagues/weekly.ts`): a liga guarda um modelo (`leagues.weekly`: dia da
  semana, hora de Brasília, nome e o formulário do torneio, validado pelas mesmas regras de `POST /api/tournaments`).
  O relógio da liga cria o próximo torneio, já marcado na liga (`league_tournaments.auto = 1`), com check-in e início
  automático, quando o anterior criado pelo modelo termina. Ele cai no próximo dia e hora dentro do período da liga e
  a pelo menos 1 hora de agora; o nome vira "<nome> #3"; a loja parceira da liga vai também para a página do torneio.
  O relógio para quando a liga chega ao número de torneios previsto, ou quando não cabe mais nenhum no período. O
  check-in, o início e o W.O. são os do relógio dos torneios (`tournaments/clock.ts`).
- **Liga de loja**: o pedido original foi que só o admin crie a liga, e isso ficou. Em vez de o Organizador criar a
  liga dele, o admin cria a liga e a **entrega** a uma conta Organizador (`leagues.organizer_id`) e a uma **loja
  parceira** (`leagues.sponsor_id`, das lojas de `sponsors`), que aparece no cabeçalho. O Organizador responsável
  cuida do torneio da semana e marca na liga os torneios que ele organiza (só os dele); a pontuação, as datas, a
  publicação e os ajustes continuam com o admin.
- **Bando verificado de loja ou clube**: selo dado pelo admin na página do bando (`crews.verified`), com a loja
  parceira dele (opcional, `crews.store_id`). A mini logo ganha um aro azul em toda parte e o nome acessível diz
  "verificado"; a página do bando mostra o selo e a loja.

## 7. Ideias para movimentar a comunidade

Ordenadas pelo quanto parecem render por esforço. As três primeiras já cabem na liga de hoje, só com configuração.

1. **Ligas curtas, uma atrás da outra.** Quatro semanas, com reinício. Liga longa desanima quem começa atrasado;
   liga curta dá chance nova todo mês. A duração é só um campo.
2. **Semana em dobro.** Uma liga de 7 dias com os pontos dobrados (lançamento de coleção, feriado). Como a
   pontuação é por liga, é criar uma liga paralela com outro nome.
3. **Bônus de evento presencial pelo ajuste.** O admin dá pontos ao bando que levou mais gente à loja, ou a quem
   subiu no pódio do regional. O ajuste já existe e mostra o motivo ao jogador.
4. **Missões da semana** (atividade nova): "jogue com 3 Líderes diferentes", "vença com um deck de cada cor",
   "jogue um Selado". Três por semana, sorteadas, valendo pontos. É a que mais faz as pessoas variarem o que jogam.
5. **Duelo de bandos** (atividade nova): partida ranqueada ou privada entre membros de bandos diferentes vale um
   bônus para o bando vencedor. Cria rivalidade direta, que é o que mais gera conversa no grupo.
6. **Desafio do dia em bando**: bônus para o bando quando N membros resolvem o desafio no mesmo dia. Faz um
   membro cobrar o outro.
7. **Pontos por trazer gente**: quem convida um amigo que joga o primeiro torneio ganha pontos (o código de amigo
   já identifica quem convidou).
8. **Pontos por assistir e por ensinar**: ser Judge de um torneio da liga, ou completar o tutorial, dão pontos.
   Valoriza quem ajuda a comunidade e não só quem ganha.
9. **Recompensas cosméticas** (casa com G2): moldura do WANTED, capa de carta ou tapete para o bando campeão e
   para o top 3 individual, valendo até a liga seguinte.
10. **Mural do bando**: uma linha do tempo simples na página do bando ("Fulano venceu o Torneio da Semana",
    "o bando subiu para o 1º lugar"), gerada das mesmas atividades da liga.
11. **Resumo semanal no Discord e no Instagram** (casa com E4 e F1): a classificação da liga como imagem pronta
    para post, toda segunda.

Cuidados que valem para qualquer atividade nova: precisa sair de um fato que o servidor grava (nunca de um clique
do navegador), ter teto por dia quando dá para repetir, e exigir oponente humano diferente quando envolve partida.
