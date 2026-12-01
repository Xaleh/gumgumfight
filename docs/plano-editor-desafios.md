# Plano: editor de desafios do dia (roadmap B4.1)

O Desafio do dia (B4) nasceu com um catálogo em código (`apps/server/src/daily/catalog.ts`), testado com as cartas do
repositório (que vão só até OP02 e alguns Starter Decks). As coleções atuais (OP17, OP18…) só existem no banco de
produção, importadas da optcgapi e da lista oficial no dia do lançamento. Por isso, para usar os decks do meta, o
desafio passa a ser montado e conferido numa tela da Administração, com as cartas reais do servidor.

**Regras que não mudam em nenhuma fase:** o servidor confere todo desafio antes de ele entrar na fila (a solução tem que
resolver e a linha errada tem que falhar, com as cartas e os textos do motor de produção); a solução nunca vai para o
navegador de quem joga; a mesa de quem joga continua sendo só a visão dele (`viewFor`).

## Fases

### Fase 1 — Desafios no banco e o editor de mesa ✅

- Tabela `daily_challenges`: o desafio (`spec`, o `ChallengeSpec` com as listas dos dois decks congeladas no momento
  de salvar), a solução e a linha errada gravadas como ações, o nível, uma nota interna, quem criou e quando.
- A fila passa a ser o catálogo em código (a semente) mais os desafios do banco, na ordem de criação; os ainda não
  publicados vão primeiro, como antes.
- Rotas de admin: listar os desafios (do catálogo e do banco, com os dias em que saíram), salvar (o servidor monta a mesa,
  joga a solução e a linha errada e recusa o que não confere, ou que usa carta ⚙ na mesa) e apagar um desafio que
  ainda não saiu.
- Tela **Administração › Desafio do dia**: a lista e o editor. No editor: objetivo, nível, turno, o deck de cada lado
  (qualquer deck: do meta, pronto ou de jogador), as áreas de cada lado (mão, Personagens virados, com DON!! ou
  recém-jogados, Stage, Líder, Vida em quantidade ou cartas exatas, topo do deck, descarte, DON!! ativos e virados),
  a mão revelada e, no "sobreviva", o roteiro de ataques. A mesa aparece montada ao lado. Depois, **gravar jogando**: o
  admin joga na mesa (com o oponente respondendo pelas regras do desafio) e marca a tentativa como solução ou como
  linha errada.

### Fase 2 — Fila com datas e números ✅

- Tabela `daily_queue`: a ordem manual dos que ainda não saíram e a data fixa de um desafio (um por dia; vale para os
  do catálogo também). `publish` usa o desafio fixado no dia; os fixados ficam fora da fila automática. Uma data que
  passou sem ninguém abrir o desafio deixa de valer.
- Na aba: **Datas fixas** (soltar), **Próximos na fila** com o dia previsto de cada um, ↑↓ entre os que ainda não
  saíram (botões em vez de arrastar: funcionam no celular e no teclado) e o campo para fixar a data; **Já saíram**
  com abriram, tentaram, resolveram e a média de tentativas de quem resolveu. "Abriu" é quem abriu a mesa do desafio
  (a consulta sem `brief`), gravado em `daily_results` com 0 tentativas.
- **Editar** um desafio da Administração que ainda não saiu (conferido de novo; mudar só dificuldade, nota ou mão
  revelada mantém a solução gravada) e **Duplicar** qualquer desafio, inclusive os do catálogo (sem a solução, que lá é
  escrita por número de carta), como ponto de partida.
- "Despublicar o de amanhã" virou soltar a data fixa: o dia só é publicado quando alguém o abre, então o de amanhã é
  sempre o primeiro da fila ou o fixado, e os dois se mudam pela fila.

### Fase 3 — Defensor configurável ✅

- `ChallengeSpec.defense` (só no "ache o letal"): `eventCounters` (o oponente usa os Eventos [Counter] que dão poder,
  pagando DON!!) e `triggers` (ativa o [Trigger] da Vida). Com eles, as escolhas dos efeitos do oponente seguem regras
  fixas (`effectChoice`: ajuda na carta atacada, dano no atacante, descarte mínimo, custo opcional pago), sempre
  determinísticas. Desafio sem `defense` joga como antes.
- O painel do desafio lista como o oponente se defende; a mão aberta no enunciado aparece de frente na mesa (as cartas
  que ele compra depois continuam de verso). Antes, a mesa sempre mostrava a mão do oponente de verso.
- `ChallengeSpec.intro`: enunciado livre por idioma (`pt-BR` é a base; sem tradução, aparece o português), escrito no
  editor.
- Novo desafio no catálogo, `mellow`: o oponente tem o Love-Love Mellow na mão aberta e 2 DON!!; é preciso gastar o
  Evento com um ataque fraco (sem a defesa nova, a linha errada resolveria).
- Ficaram de fora: Eventos de Counter que não dão poder (devolver, K.O., impedir bloqueio), que o defensor ignora, e
  "respostas fixas" escritas à mão por desafio; com os dois interruptores e as regras de escolha, os desafios com decks
  atuais já ficam conferíveis.

### Fase 4 — Nível dos desafios ✅

Os desafios do catálogo eram curtos (4 a 7 decisões) e todos com os mesmos dois decks. Esta fase gradua a fila.

- **Analisador** (`packages/engine/src/challenge-solver.ts`): joga todas as linhas de um desafio e mede decisões,
  armadilhas, chance ao acaso e soluções diferentes; a régua Fácil / Médio / Difícil sai desses números. Roda na linha
  de comando (`npm run daily:analyze -w @gumgum/server`) e no editor (**Medir dificuldade**, em fatias, sem parar o
  servidor).
- **Catálogo novo**: 28 desafios novos e 3 antigos mantidos (4 aposentados, que ficam só no histórico), com 8 pares de
  decks e nos três níveis. Cada um foi escolhido entre mesas medidas pelo analisador e tem a solução, uma linha errada,
  a explicação nos seis idiomas e, nos médios e difíceis, a dica. `daily-catalog.test.ts` mede todos de novo a cada
  rodada de testes: se o motor ou uma carta mudar um desafio, o teste aponta.
- **Vida aberta** (`revealLife`): no letal, a Vida do oponente fica virada para cima. A carta que sai dela vai para a
  mão e conta como Counter, então uma conta exata dependia de uma carta que o jogador não via.
- **Ritmo da semana**: o dia escolhe o nível (segunda e terça Fácil, quarta a sexta Médio, fim de semana Difícil).
- **Dica e explicação**: a dica aparece se o jogador pedir, depois de errar, e marca o resultado compartilhado; a
  explicação aparece depois de resolver. Nenhuma das duas sai do servidor antes da hora.
- **Recalibrar**: a Administração vê a taxa de acerto por desafio (somando os dias em que saiu), o nível que os números
  indicam e os que ninguém erra ou ninguém resolve; corrige o nível e tira da fila sem mexer na mesa.
- Ficaram de fora: escolhas de mais de uma carta num efeito (a busca tenta uma carta por vez) e mesas grandes demais
  para a busca terminar, que saem como medida incompleta.

