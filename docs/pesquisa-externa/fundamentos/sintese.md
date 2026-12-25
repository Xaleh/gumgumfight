# Fundamentos do jogo: síntese

O que as fontes de fundamentos dizem, por conceito, e onde cada conceito toca o bot e o conteúdo do @gumgumfight.
Até 25/12/2026 há uma fonte só, DIAMOND-1 (`notas/diamond-final-boss.md`): tudo abaixo tem o peso de **uma fonte,
conselho geral, sem número**. Cada fonte nova entra como mais uma sigla nas tabelas.

- **Parte 1:** os conceitos, em palavras nossas.
- **Parte 2:** o bot. O que ele já faz, o que falta e como medir.
- **Parte 3:** ideias de conteúdo.

## Parte 1. Os conceitos

| # | Conceito | Em uma frase | Fonte |
|---|---|---|---|
| F1 | Piso fácil, teto alto | O primeiro deck deve dar para jogar logo e ainda ter o que aprender | DIAMOND-1 |
| F2 | Identidade das cores | Cada cor faz uma coisa; duas cores somam as duas e pagam com menos Vida ou uma condição | DIAMOND-1; conferido na base (71 de 76 Líderes de uma cor têm 5 de Vida, 66 de 76 de duas cores têm 4) |
| F3 | O dado depende do deck | Cada deck prefere começar ou jogar em segundo, e alguns dependem muito disso | DIAMOND-1 |
| F4 | O mulligan é troca total, depois do dado | A mão é julgada sabendo quem começa e qual é o confronto; mão mediana em confronto ruim não se segura | DIAMOND-1 |
| F5 | Todo ataque é uma pergunta | O ataque pergunta "vai dar Counter?", e a resposta (ou a falta dela) conta algo sobre a mão dele | DIAMOND-1 |
| F6 | Counter no barato, Vida no caro | Entre dois ataques do turno, defende-se o que custa menos cartas, olhando o que ainda vem | DIAMOND-1 |
| F7 | Bater no Líder antes do Personagem | O ataque ao Líder cria o dilema (Vida ou cartas); bater só em Personagem é barato de defender e não colhe informação | DIAMOND-1 |
| F8 | Quantos turnos eu tenho? | A corrida decide o plano: quem vai morrer primeiro bate no Líder; quem tem um turno a mais escolhe entre campo, secar a mão ou armar o ataque fatal | DIAMOND-1 |
| F9 | Atrás na corrida, não se bate em Personagem | Em posição atrasada, os ataques vão para o Líder: é a única linha que ainda ganha | DIAMOND-1 |
| F10 | Mapear a curva do oponente ("Haki da Observação") | Saber quantos ataques ele faz e de quanto, turno a turno, diz quanto Counter guardar, qual Blocker ter e qual carta buscar | DIAMOND-1 |
| F11 | Notar o desvio da curva | Quando ele não faz a jogada que a curva pedia, falta uma carta: é a hora de cobrar | DIAMOND-1 |
| F12 | A ordem do turno esconde a mão ("Haki do Rei") | Atacar com o DON!! em aberto antes de baixar Personagem; baixar primeiro anuncia o turno | DIAMOND-1 |
| F13 | Sair da curva quando ele erra | A informação colhida no turno vale mais que a curva ideal | DIAMOND-1 |
| F14 | O que mais irrita o oponente? | Escolher a jogada pensando na pior resposta possível para ele | DIAMOND-1 |

## Parte 2. O bot

**O que vale aqui:** nada desta parte muda código, perfil ou guia. São hipóteses. Cada uma só é adotada depois de
medida nas posições de gente, na régua e na série de partidas do dono do projeto, como o
[`plano-bot-competitivo.md`](../../plano-bot-competitivo.md) pede. O vídeo é conselho para gente; o que ele dá ao
bot é **o nome dos conceitos e a ordem em que um jogador os usa**.

As colunas "já tem" foram conferidas no código em 25/12/2026. A fase 2b do plano (cards D20 a D23: a mecânica lida
das cartas, o relógio, o plano por turno, o plano do confronto) está no branch `claude/dreamy-bohr-sm1bvr`, ainda
fora da `main`; onde a tabela cita D20 a D23, é desse branch que se fala.

| Conceito | O bot já tem | O que falta | Onde entra |
|---|---|---|---|
| F3 O dado | `goFirst` no perfil, um valor por deck, o mesmo contra qualquer Líder (`profile.ts`); sem perfil, joga em segundo | A escolha por confronto | Hipótese H1 |
| F4 Mulligan | `keepHand` (`profile.ts`): as cartas de `keep` e o mínimo de Personagens baratos. Não olha quem começa nem o Líder do outro lado | Critério por quem começa e por confronto | Hipótese H1 |
| F5 A pergunta | `handModel` (`handguess.ts`) tira do deck provável só as **cartas que o bot viu**. O que o oponente **fez** (defendeu ou deixou passar, e com quanto) não muda a estimativa | Ler a resposta | Hipótese H2 |
| F6 Counter no barato | `incomingHits` (`evaluate.ts`): os Counters param os ataques mais baratos, contando os que ainda vêm e o DON!! ativo do oponente | Nada na conta. O defeito dos replays é de **valor**: a carta na mão vale mais que a Vida ([plano, seção 5.2](../../plano-bot-competitivo.md)) | D21 e D22 |
| F7 Líder antes do Personagem | O risco de Counter (`counterAdjust`, `counterWill` em `planner.ts`) desconta cada ataque; o bot replaneja depois de cada resposta, então pivota sozinho | A ordem não vale nada por si: o dilema criado e a informação colhida não entram na conta | Hipótese H3 |
| F8 Quantos turnos | O relógio (`clock.ts`, D21): em quantos turnos cada lado fecha, 4 turnos à frente. Medido e não adotado como termo da avaliação; fica como medida para o D22 | O plano escolhido pela corrida (D22) | D22 |
| F9 Atrás, bate no Líder | Nada. O arquétipo vale a partida inteira | Uma regra de troca de plano | D22 (ver abaixo) |
| F10 A curva dele | D20 lê das cartas quantos ataques cabem num turno; o D23 escreve "Ele quer" por confronto, em palavras | A curva como **números por turno**: quantos ataques e de quanto em cada turno de DON!! | Hipótese H4 |
| F11 O desvio da curva | Nada | Depende de H4 | Hipótese H4 |
| F12 A ordem do turno | A busca escolhe a linha pela posição no **fim** do turno. Duas linhas que chegam à mesma posição valem o mesmo, baixando antes ou depois de atacar | Desempate pela ordem que mostra menos | Hipótese H5 |
| F13 e F14 | A busca de dois turnos (D19) é a versão de "a pior resposta dele"; medida em 51,3% e não adotada | Nada novo do vídeo | — |

### O que o vídeo confirma do que já está no plano

- **O relógio é a pergunta certa (F8, D21 e D22).** A ordem em que o vídeo decide é a do D22: primeiro a corrida,
  depois o plano, e o plano decide se o ataque vai no Líder ou no Personagem. O vídeo dá três estados, que servem de
  gabarito para o D22:

  | Estado da corrida | O que o vídeo manda | Plano do D22 |
  |---|---|---|
  | Morro antes de matar, sem como segurar | Tudo no Líder, a melhor conta para fechar | corrida |
  | Aguento um turno a mais | Campo, ou secar a mão dele para armar o ataque fatal, ou obrigá-lo a atacar | controle de campo, secar a mão |
  | Ele não sobrevive ao meu turno | A pergunta vira se eu sobrevivo ao dele | segurar |

- **F9 é uma troca de plano concreta para testar no D22:** quando o relógio do bot é o mais curto (ele morre
  primeiro), ataque em Personagem vale menos. Hoje, com Vida alta do oponente, o bot prefere o K.O. de Personagem
  caro (`fieldCardValue`).
- **F6 confirma que a conta de defesa do bot está certa** e que o erro dos replays é outro. A pergunta do vídeo
  para quem defende ("a esta altura, dá para ficar com a Vida tão baixa?") é a que o relógio responde.
- **F10 confirma a direção de 22/12:** o jogador profissional conhece o deck do outro lado. O vídeo acrescenta o
  formato em que esse conhecimento é usado na mesa (H4).

### Hipóteses novas

**H1. Dado e mulligan por confronto (F3, F4).** O perfil ganharia, em `matchups.<Líder>`, a escolha de quem começa e
um critério de mulligan (por exemplo, `needKeep` só nos confrontos desfavoráveis e quando joga em segundo).
- *De onde vem o dado:* da nossa amostra de torneios (a partida guarda quem começou, `firstPlayer`, e quem venceu) e
  do TCG Matchmaking. Falta conferir se a amostra por confronto tem tamanho para dizer alguma coisa.
- *Como medir:* a régua, por confronto. *Cuidado:* a variante de mulligan do Law (03/12/2026) ficou dentro do ruído
  em 320 partidas por versão; o efeito esperado é pequeno.

**H2. Ler a resposta do oponente (F5).** Hoje a chance de Counter numa carta escondida vem só da composição do deck
provável. A hipótese: ela também muda com o que ele fez. Quem deixou passar um ataque que uma carta de +1000 parava,
com 2 de Vida, tem menos Counter do que a composição diz; quem parou um ataque barato com Vida alta está protegendo
alguma coisa.
- *Como medir antes de escrever código:* os replays de torneio têm a mão real. Dá para medir, com o extrator de
  decisões (`npm run decisions -w @gumgum/server`), se a decisão anterior do defensor prevê o Counter que ele tinha na mão, e quanto
  melhor que a composição sozinha. Se não prever, a hipótese morre sem custo.
- *Limite:* é leitura de comportamento, nunca da mão. Continua valendo a regra de não espiar.

**H3. A ordem dos ataques como dilema (F7).** Posições de teste do tipo "7000 no Líder antes do 6000 no Personagem":
o bot hoje pode escolher qualquer ordem que dê a mesma posição esperada. O primeiro passo é só medir, nas partidas
de gente, quantas vezes o bot abriu o turno batendo em Personagem com o Líder do oponente ao alcance, e o que o
jogador fez. Sem essa contagem, não dá para saber se há defeito.

**H4. A curva do oponente em números (F10, F11).** A linha "Ele quer" do D23 ganharia uma tabela curta por turno de
DON!!: quantos ataques e de quanto, na melhor curva. O vídeo dá o exemplo do Law vermelho (5000 ou 7000; depois
5000 e 7000; depois três de 7000), que **não foi conferido** nos nossos replays.
- *De onde vem:* dos replays de torneio (os ataques de cada Líder por turno estão gravados), não de vídeo. O vídeo
  só diz que é esse o formato que o jogador usa.
- *Para que serve:* dá ao relógio (D21) uma projeção medida no lugar da conta aproximada; dá valor ao Counter de
  +2000 nas buscas e nos descartes conforme a curva do outro lado (hoje `handCounter` é fixo); e dá a F11 um
  gabarito: o turno em que ele bateu menos do que a curva previa.

**H5. Atacar antes de baixar (F12).** Desempate: entre duas linhas com a mesma posição final, preferir a que ataca
antes de baixar as cartas que não mudam os ataques (sem [Rush], sem efeito ao entrar que mexa no combate).
- *Por que é barato:* a posição final é a mesma, então a régua não deve mexer; um teste de posição confere.
- *Por que pode valer:* contra gente, o DON!! em aberto é ameaça (o `incomingHits` do próprio bot conta o DON!!
  ativo do oponente nos ataques que faltam, e um jogador faz a mesma conta). De quebra, o Personagem baixado depois
  não fica exposto a um [Trigger] da Vida.
- *Limite:* **a régua não vê isso.** Bot contra bot não defende pior por ver a carta na mesa. Só as partidas do
  dono do projeto dizem se muda alguma coisa.

### O que o vídeo não resolve

- O defeito principal dos replays (o bot não gasta Counter enquanto tem Vida) continua sendo de valor, e o caminho
  continua sendo o D22.
- O vídeo é de fundamentos. Fim de jogo com conta exata, [Trigger], descarte e confronto por confronto ficam para
  outras fontes (a parte 2 prometida, e os guias por deck em `docs/pesquisa-externa/<id>/`).

## Parte 3. Ideias de conteúdo

As regras do escritório de conteúdo valem inteiras: número só conferido, dado com fonte e período, combo só depois
de jogado no Sandbox, e conteúdo de terceiros é pesquisa (a ideia entra com crédito; a fala, a imagem e o vídeo
deles não são reaproveitados). "Haki da Observação" e "Haki do Rei" como nomes de conceito são do Diamond OPTCG: ou
levam crédito, ou o post usa nome nosso.

**A lacuna na grade.** As três séries de hoje (Como está o meta?, Deck da vez, Combo da marotagem) falam de **o que
jogar**. Nenhuma fala de **como decidir**. Os fundamentos são assunto que não envelhece com a coleção e que só um
simulador consegue mostrar jogando.

| # | Ideia | Formato | Conceito | O gancho do simulador | O que conferir antes |
|---|---|---|---|---|---|
| C1 | **"Você defende o 5 ou o 7?"** Dois ataques, uma mão, qual leva Counter | Reel, com enquete nos Stories no dia anterior | F6 | A posição montada no Sandbox | A posição jogada no Sandbox, com cartas reais e a conta de Counter conferida |
| C2 | **"Pare de bater só em Personagem"** O mesmo turno jogado de dois jeitos | Reel | F7 | As duas linhas gravadas no Sandbox, lado a lado | As cartas dos dois ataques e o custo de defender cada linha |
| C3 | **"Quantos turnos você tem?"** A pergunta que decide o turno | Carrossel | F8, F9 | Três posições do simulador, uma por estado da corrida | As três posições montadas e contadas |
| C4 | **"A ordem do seu turno entrega a sua mão"** | Reel | F12 | O mesmo turno com o Personagem baixado antes e depois dos ataques | Um caso em que a ordem não muda o resultado da jogada, só o que o oponente sabe |
| C5 | **"Todo ataque é uma pergunta"** O que o oponente contou ao não defender | Carrossel | F5 | Um replay público de torneio do simulador, parado no ataque | Autorização ou anonimato de quem jogou; o replay conferido |
| C6 | **"Como esse deck bate"**: a curva de ataques por turno, uma página nova no Deck da vez | Página do carrossel já existente | F10 | Sai dos nossos replays de torneio (H4) | **Número nosso**, com torneio e período. O exemplo do Law do vídeo não entra sem conferir |
| C7 | **"Mulligan: quando trocar a mão"** | Carrossel | F4 | A chave do mulligan de cada deck já está nos guias da Sala do Tempo | O que o guia publicado de cada deck diz |
| C8 | **"Qual cor é a sua?"** A identidade das seis cores | Carrossel, com enquete nos Stories | F2 | Os Starter Decks estão no simulador: dá para testar cada cor | O dado da Vida é nosso (base de cartas, 25/12/2026); um Líder de exemplo por cor conferido |
| C9 | **"Primeiro deck: piso fácil, teto alto"** | Carrossel ou reel | F1 | "Teste no simulador antes de comprar": o vídeo mesmo avisa que o Líder recomendado é caro | A recomendação do ST38 é opinião do Diamond OPTCG e entra com crédito; a nossa sai dos dados de meta |
| C10 | **"Semana do fundamento"**: um conceito por semana, com o post e um Desafio do dia sobre ele | Série | todos | Fecha o ciclo: o post ensina, o desafio treina, o Sandbox deixa repetir | Um desafio por conceito, montado e conferido no editor. Os desafios de hoje são de quem ataca ("ache o letal"): F7, F8 e F12 cabem; os de defesa (F6) pediriam um tipo novo de desafio |

**Por onde começar.** C1 e C2 são os mais fáceis de provar na tela e têm resposta que o público discute. C6 é o de
maior valor próprio, porque usa dado que só nós temos, mas depende de H4. C10 é a forma de série se a ideia agradar:
os fundamentos entrariam na grade como uma quarta série ou no lugar de uma segunda-feira, e essa escolha é do
Xaleh.

**Para vídeo longo.** O formato do vídeo (aula de fundamentos de 14 minutos, uma pergunta por bloco) funciona como
roteiro de uma aula em português gravada no simulador, com as posições de C1 a C5 jogadas ao vivo. Não há canal de
YouTube do projeto registrado nesta pasta; fica como possibilidade.
