# Monkey.D.Luffy Verde (OP18): a lista e como jogar

**O Luffy Verde é um deck de um atacante só: o Líder (5000 de poder, 5 de Vida), com 3 DON!! anexados, desvira ao
atacar e ataca de novo.** Quase todo o DON!! vai para ele, e os Personagens existem para desvirá-lo e protegê-lo: nos
10 jogos da amostra, 71 dos 98 ataques do deck foram do Líder. O Luffy de 9 é o topo, e o Twin Jet Pistol dá
[Double Attack] ao Líder.

> **Rascunho para revisão (14/12/2026).** Pesquisa externa em cima do guia revisado em 04/12/2026, no mesmo método do
> piloto do Spandam. Foram lidas 19 fontes: oito japonesas (artigos de loja e de note, a receita oficial e um vídeo),
> oito em inglês ou espanhol (quatro vídeos de lista com partidas de simulador, um guia escrito e três tópicos de
> fórum) e três de estatística (o simulador OPTCG Web Sim, o onepiece.gg e o OPlayTCG, este pela citação de um
> artigo); mais trechos das pesquisas dos outros decks que falam deste Líder do lado do oponente. Nenhuma é de
> jogador com resultado em torneio presencial falando do próprio deck. A tabela está em "Fontes externas", no fim.
> Como ler as marcas: **(revisão)** é decisão sua de 04/12 e continua valendo como regra; **(externo: SIGLA)** é ponto
> que veio de fora, com a sigla da fonte; **(pelo texto da carta)** é dedução conferida no texto da carta, sem jogo
> por trás; **(ponto a conferir)** é onde uma fonte de fora discorda da revisão ou propõe regra nova, e a regra da
> revisão fica até você decidir; **(leitura)** é interpretação do rascunho de 04/12 que a revisão não comentou. Os
> números sem marca são os dos nossos torneios (pacote `2026-12-04`: 10 jogos, 5 vitórias, de 2 jogadores, com 826
> decisões; amostra muito pequena), e os confrontos vêm do TCG Matchmaking, fila `LWS1BillionBounty`. Todo número de
> fora leva a fonte e a amostra; boa parte é de antes do banimento de 27/11. Nenhuma fonte de fora foi jogada por
> nós. A síntese por capítulo e por confronto e as notas de cada fonte estão em `docs/pesquisa-externa/op18-luffy/`.
> A lista (`op18-luffy.json`) e o perfil do bot (`op18-luffy.profile.json`) **não mudam** com este rascunho; só mudam
> depois da sua revisão. As oito perguntas cobrem as divergências que mais mexem no texto; os outros trechos marcados
> **(ponto a conferir)** podem ser respondidos no campo de observações.

## Versão curta

- Vá em segundo.
- No mulligan, a mão precisa da Nico Robin de 4 ou do Zoro & Sogeking, ou de um buscador deles (a Nami de 1 ou o
  Shoot Down That Flag). Sem isso, troque.
- Com 3 DON!! no Líder, ele desvira ao atacar e ataca de novo. Desvire sempre que possível.
- No fim do turno, desvire o Líder de preferência com quem não sai de campo: Nico Robin de 4 e Luffy de 9.
- Na defesa, no geral, receba o primeiro dano; defenda desde a Vida cheia só contra deck agressivo.
- O Luffy de 9 é o topo, e o Twin Jet Pistol dá [Double Attack] ao Líder.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 8:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #6 5-1).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Nami | EB02-017 | 1 | +1000 | 4 | 4 |
| 4 | Gonbe | OP18-025 | 1 | +1000 | 3,5 | 4 |
| 4 | Sanji | OP18-026 | 2 | +2000 | 4 | 4 |
| 4 | Chimney | OP18-028 | 2 | +1000 | 3,5 | 4 |
| 4 | Monkey.D.Luffy | OP18-036 | 2 | +2000 | 4 | 4 |
| 2 | Roronoa Zoro | OP13-037 | 4 | +1000 | 1,25 | 2 |
| 4 | Nico Robin | OP18-031 | 4 | +1000 | 4 | 4 |
| 4 | Zoro & Sogeking | OP18-027 | 5 | não tem | 4 | 4 |
| 2 | Dracule Mihawk | OP12-030 | 8 | não tem | 1,25 | 2 |
| 4 | Monkey.D.Luffy | OP18-118 | 9 | não tem | 3,75 | 4 |
| 2 | Because the Side of Justice Will Be Whichever Side Wins!! | OP05-037 | 0 (Evento) | [Counter] +3000 | 1,25 | 2 |
| 3 | Demon Aura Nine Sword Style Asura Blades Drawn Dead Man's Game | OP12-037 | 1 (Evento) | [Counter] +3000 | 3,38 | 3 |
| 2 | Gum-Gum Twin Jet Pistol | OP16-039 | 1 (Evento) | não tem | 2,63 | 2 |
| 4 | Shoot Down That Flag. | OP18-038 | 1 (Evento) | não tem | 4 | 4 |
| 3 | Gum-Gum Giant Axe | OP18-039 | 1 (Evento) | [Counter] +2000 | 2,25 | 3 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Nami de 1 (4), Sanji (4), Zoro & Sogeking (4), Nico Robin
  de 4 (4), Luffy de 2 (4), Shoot Down That Flag (4), Luffy de 9 (3,75), Gonbe (3,5), Chimney (3,5).
- **Ficaram de fora** (média pesada de cópias): Kokoro OP18-024 (1), Roronoa Zoro OP16-035 (0,75), Franky
  OP18-034 (0,5), Megalo EB04-018 (0,38), Nami OP17-023 (0,25), Tony Tony.Chopper OP18-029 (0,25), Brook
  OP15-032 (0,13).
- **São só 3 listas, e duas construções diferentes na amostra.** A de melhor colocação (5-1) usa Gonbe, Chimney,
  Zoro de 4 e Mihawk de 8. A outra lista da amostra usa, no lugar, Nami OP17-023, Megalo, Franky OP18-034,
  Tony Tony.Chopper de 9 e Brook.
- A média seguiu a lista de melhor colocação: as 50 cartas acima são exatamente as dela.
- **A revisão confirmou a lista do 5-1 inteira**: é a do deck do meta.
- **Comum às duas**: Nami de 1, Sanji de 2, Luffy de 2, Nico Robin de 4, Zoro & Sogeking, Luffy de 9 e os
  Eventos Shoot Down That Flag, Demon Aura, Twin Jet Pistol e Giant Axe.
- **O núcleo é o mesmo lá fora.** Nami de 1, Nico Robin de 4 e Luffy de 2 estão em todas as 30 listas mais usadas do
  simulador, com 4 cópias; Zoro & Sogeking em 97% delas, Luffy de 9 em 97%, Sanji em 90%, Gonbe e Chimney em 81%,
  sempre juntos (externo: WEBSIM, 1.143 jogos). No onepiece.gg, Giant Axe, Shoot Down That Flag, Luffy de 2, Robin,
  Sanji e Zoro & Sogeking estão em todas as 27 listas de torneio (externo: ONEGG).
- **A lista do 5-1 tem uma gêmea de fora.** A do 5º lugar da ChinoizeCup #139 (23/11, online, 105 jogadores, 6-1-0)
  tem as mesmas 42 cartas nas mesmas quantidades e muda só os Eventos: Twin Jet 3, Giant Axe 4, Demon Aura 2 e
  Because the Side of Justice 1 (externo: ANNIN-A, ONEGG). As quantidades de fora pendem para o mesmo lado: Twin Jet
  com 3 ou 4 em 98% das listas do simulador e 3 em 89% das de torneio; Giant Axe com 4 em todas as listas de torneio;
  Mihawk e Because the Side of Justice fora das cartas frequentes do simulador, e o Zoro de 4 em 23% (externo:
  WEBSIM, ONEGG) **(ponto a conferir)**.
- **Twin Jet e Giant Axe dividem as fontes.** Twin Jet: "a carta decisiva do deck" (externo: ANNIN-B); "isca", e o
  oponente bloqueia o ataque com [Double Attack] (externo: RED-3, WEZ, as duas de antes dos torneios). Giant Axe: só
  protege cartas chamadas Luffy, carta morta se o oponente bate nos Personagens, "discutível" (externo: CDK, OPDG);
  "obrigatório", por faltar Counter de 2000 (externo: RED-1). No simulador, a lista "com mais jogos" não tinha Giant
  Axe e fez 43% em 168 jogos; a "mais usada", com 4, fez 52% em 136 (externo: WEBSIM).
- **Franky OP18-034 e Chopper OP18-029 continuam de fora**, como na revisão: o Franky só vira Personagem com Stage de
  custo 5 ou mais, que a lista não tem (pelo texto da carta; externo: ANNIN-A); com 9 DON!! sempre se joga o Luffy de
  9 no lugar do Chopper (externo: CDK, RED-2, RED-3, ANNIN-A). Só as fontes de antes do lançamento os usam.
- **Variante sem Luffy de 9** (Flagship japonesa de 02/12, 42 jogadores, 2º lugar com 5-0; outro site de listas a dá
  em 1º): 28 Personagens e 22 Eventos, sem Luffy de 9, Sanji, Zoro de 4, Mihawk e Because the Side of Justice; com 4
  Camie (EB05-012), 4 Demonic Aura Nine-Sword Style Asura Demon Nine Flash (OP07-036), 3 I Think He's Seen an Ugly
  Future... (OP17-038), Twin Jet 4 e Giant Axe 4. Nenhuma Blocker. Segura o jogo com Eventos de Counter em vez de
  empurrar até o Luffy de 9 (externo: ANNIN-B) **(ponto a conferir)**.
- **Variante do simulador**: a lista "mais usada" lá troca Zoro de 4, Mihawk e Because the Side of Justice por 4
  Kokoro (OP18-024) e sobe Twin Jet e Giant Axe para 4 (externo: WEBSIM, 55 jogadores, 136 jogos, 52%). A Kokoro está
  em metade das listas do simulador e nas de CDK, RUSH, MERC, KOP e OPDG, como Blocker contra deck rápido mais do que
  como desviradora (externo: CDK, MERC, OPDG). Contra: com a Kokoro na mão inicial, 46% de 473 jogos (externo: WEBSIM),
  e uma lista de resultado a tirou porque Gonbe e Chimney desviram de forma repetida (externo: ANNIN-A).
- **Falta um buscador de Water Seven.** Gonbe, Chimney e Kokoro não são Straw Hat Crew e só chegam comprando (pelo
  texto da carta; externo: CDK, OPCK, OPDG, ANNIN-B, MERC). Duas fontes pensam em 2 Chimney (externo: OPCK, RED-1).

**Tech por confronto** (cartas de fora da lista que as fontes usam; o texto foi conferido na nossa base):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Kokoro | OP18-024 | [Blocker]; no fim do turno, descarta-se para desvirar o Líder | Deck rápido; Ms. All Sunday sem Robin | CDK, MERC, OPDG, KOP; WEBSIM (49% das listas) |
| Roronoa Zoro de 7 | OP16-035 | Vira 1 carta do oponente; descartando 1, dá 3 DON!! virados ao Líder. Preenche o turno de 8 DON!! | Geral; virou o Smoothie numa partida | CDK, OPDG; WEBSIM (38% das listas) |
| I Think He's Seen an Ugly Future... | OP17-038 | [Counter] +3000 descartando 1 (custo 0); [Main] vira 4 cartas suas para virar 1 Personagem de qualquer custo | Blocker grande; mão com cartas travadas | WEZ, CDK, SILV, ANNIN-B; WEBSIM (41% das listas) |
| Demonic Aura Nine-Sword Style Asura Demon Nine Flash | OP07-036 | +3000 no turno; vira 1 Personagem seu de custo 3+ para virar 1 do oponente de custo 5 ou menos | Fechar o jogo | CDK, OPDG, ANNIN-B; WEBSIM (26% das listas) |
| Camie | EB05-012 | Counter +2000; ao entrar, vira 1 Personagem de custo 6 ou menos | Na variante sem Luffy de 9 | ANNIN-B |
| I Know You're Strong... So I'll Go All Out from the Very Start!!! | OP13-040 | [Counter] +3000 no Líder; [Main] trava 2 Personagens virados de custo 7 ou menos no Refresh | Ms. All Sunday, Gunko (ataques de 7000) | WEZ, CDK, BAN-JP |
| Laboon | OP15-035 | Counter +2000; troca a remoção por efeito de Personagem de base 7000 ou menos por virar 2 cartas suas | Deck de muita remoção | CDK, OPDG, SILV |
| For Fun | OP14-037 | [Main] vira 3 cartas suas: K.O. em Personagem virado de base 7000 ou menos; ou [Counter] +3000 | Law: matar a Bonney de 5 (EB05-001) | SILV |
| Nami | OP17-023 | Counter +2000; vira no lugar do K.O. de um Straw Hat Crew ou East Blue | Deck que dá K.O. | SILV; estava na outra lista da amostra |
| Nami de 4 | OP14-031 | [Blocker]; vira 2 Personagens de custo 8 ou menos e desvira 5 DON!! no fim do turno | Controle de campo | CDK, OPDG |

## Começo de jogo: achar a Nico Robin de 4 e o Zoro & Sogeking

**Vá em segundo** (revisão). Na amostra, começando, 1-1; em segundo, 4-4. Quem ganhou a escolha foi em segundo nas 3
vezes. São 10 jogos, e o pacote não traz o global separado por quem começa. Lá fora, em segundo o deck fez 51,6%
contra 46,5% começando, em 49.549 jogos antes do banimento, e 51,5% contra 45,3% em 38.541 jogos depois (externo:
OPLAY). O motivo que as fontes dão: em segundo, a Robin sai com 4 DON!! e o Zoro & Sogeking com 6, com os 3 DON!! no
Líder no mesmo turno (externo: OPDG, TRAD, WEZ, MERC, CDK). Vale também no espelho (externo: CDK). O simulador não vê
diferença pelo sorteio (50% de 986 para quem ganhou, 48% de 911 para quem perdeu), mas lá só 40% dos que ganharam
escolheram começar (externo: WEBSIM). Uma loja diz que, contra deck lento, começar e baixar Water Seven antes também é
opção (externo: MERC).

> **A mão fica com uma carta-chave ou um buscador.** A mão precisa da Nico Robin de 4 ou do Zoro & Sogeking, ou de
> como buscá-los (revisão): são as cartas-chave do deck, e a mão sem elas nem um buscador se troca. Os buscadores da
> lista que pegam os dois (Straw Hat Crew) são a Nami de 1 e o Shoot Down That Flag.

- **Gonbe e Chimney** não são buscáveis: a mão que abre com os dois e mais um buscador ou a Robin é boa, porque
  habilita a agressão do Líder (revisão). Uma fonte diz o mesmo (externo: OPDG); no simulador, com a Gonbe na mão
  inicial, 53% de 795 jogos contra 48% de 2.357 sem ela (externo: WEBSIM; o site avisa que pode ser acaso).
- **As fontes põem a Robin acima do Zoro & Sogeking.** "A única coisa que você precisa ver é a Robin" (externo: SILV);
  o deck "depende demais dela" (externo: CDK); trocam a mão sem Robin (externo: WEZ, SILV); a melhor mão é Robin com
  Zoro & Sogeking (externo: OPDG). Os melhores do simulador ficaram com 86% das 90 mãos com Robin e com só 48% das mãos
  com Sanji, Demon Aura ou Giant Axe (externo: WEBSIM). Nenhuma fonte fala da mão só com o Zoro & Sogeking, que a
  revisão aceita **(ponto a conferir)**.
- **Uma peça que desvire o Líder também conta**: sem Robin, o Luffy de 2, a Gonbe ou a Kokoro seguram a mão com um
  buscador (externo: TRAD, MERC, SILV, as duas primeiras teóricas).
- **O que a amostra mostra**: trocaram a mão em 3 dos 10 jogos e perderam os 3; quem manteve venceu 5 de 7. Por faixa
  de custo, as mãos mantidas e as trocadas são quase iguais (1,7 carta de custo 2 ou menos nas duas). **A amostra não
  mostra o critério.** No simulador, trocaram a mão em 46% dos jogos (42% entre os melhores) (externo: WEBSIM).

Os primeiros turnos:

- **Nico Robin de 4** foi a jogada de 5 dos 8 turnos de 4 DON!! da amostra. Lá fora é a mesma curva: em segundo, os
  melhores do simulador jogaram Nami (42%) ou Flag (35%) no primeiro turno, **Robin (77%)** no segundo e **Zoro &
  Sogeking (70%)** no terceiro (externo: WEBSIM, 130 jogos). Começando, a Robin sai com 5 DON!! (externo: WEBSIM, CDK,
  OPDG).
- **Nami de 1** pegou Sanji (6), Gonbe (5) e Luffy de 2 (4). Pelo texto da carta, a Nami só pega Straw Hat Crew, e a
  Gonbe (Animal, Water Seven) não é: a contagem de "Gonbe" não bate com a carta e precisa ser conferida no dossiê.
- **Shoot Down That Flag** pegou Luffy de 9 (9), Zoro & Sogeking (5), Nico Robin de 4 (5), Sanji (5) e Twin Jet Pistol
  (5).
- **O primeiro ataque duplo**: em segundo, veio no terceiro turno em 65% dos jogos do simulador; começando, no quarto
  em 55% e já no segundo, com os 3 DON!! no Líder, em 29% (externo: WEBSIM).

## Meio de jogo: o Líder com 3 DON!! ataca duas vezes

A habilidade do Líder: "[DON!! x3] [When Attacking] [Once Per Turn] Você pode desvirar este Líder. Se fizer isso, ele
não desvira na sua próxima fase de Refresh."

> **Desvire o Líder sempre que possível.** A habilidade só vale com 3 DON!! ou mais nele, e sempre que possível o
> Líder desvira, para não ficar travado sem atacar no turno seguinte (revisão). Para desvirá-lo no fim do turno,
> prefira quem não sai de campo: Nico Robin de 4 e Luffy de 9.

**Antes do segundo ataque, confira como desvirar o Líder no fim do turno.** As fontes acrescentam uma condição à
regra: o efeito é "pode", e sem nada que desvire o Líder no fim do turno não se força o segundo ataque (externo: TRAD,
RUSH, MERC, OPDG, NOZOU). E há um terceiro caminho: usar o efeito e **não** atacar de novo. O Líder fica ativo e
começa o turno seguinte ativo, porque o efeito só o impede de desvirar no Refresh (Q&A oficial Q1514; externo: TRAD,
NOZOU, ANNIN-B, CDK, OPDG; pelo texto da carta). Serve para ficar com os 7000 do Zoro & Sogeking no turno do oponente
ou para não dar mais um [Trigger] (externo: OPDG). Do outro lado, uma fonte manda não atacar com os 3 DON!! cedo e
montar o campo primeiro (externo: KOP), e numa partida o Líder atacou 8000 + 8000 no turno de 3 DON!! sem como
desvirar, para não esperar a Robin (externo: SILV) **(ponto a conferir)**.

**O preço da habilidade**: quando o Líder desvira ao atacar, ele não desvira na próxima fase de Refresh. As cartas que
consertam isso desviram o Líder no fim do turno:

- **Nico Robin de 4** desvira uma carta Water Seven e 1 DON!!. Não precisa sair de campo. No simulador, foi ela que
  desvirou o Líder 6.226 vezes, mais que todas as outras juntas: Luffy de 9 1.437, Gonbe 740, Luffy de 2 726, Chimney
  726, Kokoro 183 (externo: WEBSIM). "É o coração do deck" (externo: ANNIN-A). O texto diz "carta Water Seven": ela
  escolhe o Líder mesmo sem outro Water Seven em campo (pelo texto da carta; externo: NOZOU, KOP).
- **Luffy de 9** (desvira 3 DON!!) é a outra carta que a revisão prefere, porque também não sai de campo. Sem a Robin,
  é ele que assume o desvirar (externo: CDK). Com os dois em campo, a Robin pode atacar e ser desvirada pelo Luffy de
  9 (externo: CDK, OPDG).
- **Luffy de 2** descarta a si mesmo: compra 1 e desvira o Líder. Lá fora ele é mais usado como Counter +2000 do que
  pelo efeito (externo: CDK, OPDG, NOZOU). Com Robin e Luffy de 2 em campo, o Luffy de 2 pode desvirar o Líder e a
  Robin desvirar outro Water Seven, como um 6000 virado que o oponente quer tirar em batalha (externo: NOZOU).
- **Gonbe**, se estiver virado no fim do turno, desvira o Líder. Com poder 0, pode atacar só para ficar virada; o
  jeito mais certo de virá-la é a Chimney (externo: KOP, MERC).
- **Chimney** vira o Gonbe e a si mesma: desvira o Líder. Foi ativada só 2 vezes na amostra. Lá fora ela é o
  **terceiro ataque**: depois dos dois ataques do Líder, a Chimney o desvira no seu turno (é [Activate: Main]), e a
  Gonbe virada por ela ainda desvira o Líder no fim do turno (pelo texto da carta; externo: ANNIN-A, CDK, OPDG, OPCK,
  RUSH, MERC).

Os ataques por turno confirmam o segundo ataque: 1,0 até 5 DON!!; 2,4 com 6 DON!!; 2,8 com 8. O DON!! vai para o
Líder: 155 dos 173 DON!! anexados foram nele. Com 8 DON!!, 4,6 DON!! anexados por turno; com 10, 5,4. No simulador, o
efeito do Líder disparou 3,1 vezes por jogo, em 98% de 3.219 jogos, e o Líder atacou duas vezes num turno em 97% dos
jogos (externo: WEBSIM).

**Zoro & Sogeking** é a jogada de 6 DON!!: saiu em 4 dos 8 turnos. Ele desvira 2 DON!! ao entrar e, no turno do
oponente, o Líder ativo com 3 ou mais DON!! fica com 7000 de base. "Talvez a melhor carta do deck" (externo: KOP).

- **Ordem**: baixe o Zoro & Sogeking (ou o Luffy de 9) **antes** de anexar DON!! ao Líder e use os DON!! que ele
  desvira para os 3 do Líder (externo: MERC, WEZ). DON!! já anexado não é alvo do "desvire 2 DON!!" (externo: NOZOU).
- **O que derruba os 7000**: o Líder virado por efeito, o Zoro & Sogeking fora de campo ou menos de 3 DON!! no Líder
  (pelo texto da carta; externo: NOZOU). Vários preferem ficar com os 7000 a atacar mais: "prefiro ser 7000 o tempo
  todo" (externo: SILV); não ataque com o Zoro & Sogeking no meio do jogo, para ele ficar em campo (externo: OPDG).
- **Ele sai fácil**: o Sweet 3 Generals (OP17-114) dá −3000 no turno de quem o joga e deixa o Zoro & Sogeking com
  3000 (pelo texto da carta; externo: OPCK).

## Fim de jogo: Luffy de 9, Twin Jet Pistol e Demon Aura

O Luffy de 9 (desvira 3 DON!!) é o topo. Com 10 DON!!, o que mais jogaram foi Twin Jet Pistol (5), Demon Aura (4) e
Luffy de 9 (4), com 2,3 ataques por turno. O Luffy de 9 não tem [Rush]: não ataca no turno em que entra (pelo texto
da carta; externo: NOZOU).

- **Twin Jet Pistol** (Evento de 1: um Luffy ganha [Double Attack]) foi jogado 11 vezes, sempre no Líder. Também pode
  ir no Luffy de 9, que bate 10000 com [Double Attack]: "decida pelo campo do turno" (pelo texto da carta; externo:
  ANNIN-B).
- **Demon Aura** como [Main] (vira 3 DON!!: vira até 2 Personagens ou DON!! do oponente) saiu 4 vezes com 10 DON!!;
  alvos: Borsalino (2), Crocodile, Kaku. Lá fora é o mesmo uso: virar as Blockers ou os DON!! que o oponente guardou
  para Counter e pôr o resto no Líder (externo: BAN-JP, CDK, KOP, SILV, OPDG). Ele custa 4 DON!! no total: antes,
  conte a mão do oponente, as Blockers e se você sobrevive se falhar; se sobrevive, jogue o Luffy de 9 e guarde o
  Evento (externo: OPDG).
- **Mihawk de 8** e Luffy de 9 foram as jogadas dos 2 turnos de 9 DON!! da amostra, 1 vez cada. Não dá para baixar os
  dois no mesmo turno: a Mihawk proíbe Personagem de custo base 7 ou mais naquele turno (pelo texto da carta; externo:
  ANNIN-A).
- **O terceiro ataque com Gonbe e Chimney**, com 10 DON!!: os dois na mão custam 3, sobram 7 DON!! no Líder e são três
  ataques de 12000; os dois já em campo, três de 15000; com Twin Jet, 6 DON!! no Líder e três ataques de 11000 com
  [Double Attack] (externo: OPDG, CDK, OPCK). "A combinação não é necessária: dois ataques de 14000 ou 15000 podem
  bastar" (externo: OPDG). Guarde a segunda Chimney para quando o oponente começar a gastar Counter (externo: OPCK)
  **(ponto a conferir)**.
- **No último turno, todo o DON!! no Líder**: com 10 DON!!, 15000 duas vezes (externo: BAN-JP, SILV). Só os ataques
  do Líder quase nunca esgotam os Counters do oponente: ataque também com os Personagens depois que ele gastar Counter
  no Líder (externo: OPCK, OPDG).

## Plano de turnos para treinar

1. **3 DON!!: um buscador ou o Luffy de 2.** Nami de 1, Luffy de 2 ou Shoot Down That Flag. A Nami de 1 e o
   Shoot Down That Flag buscam a Nico Robin de 4 e o Zoro & Sogeking. Em segundo, o primeiro turno é de 2 DON!!: Nami
   ou Flag (externo: WEBSIM, TRAD, CDK, OPDG).
2. **4 DON!!: Nico Robin de 4.** Foi a jogada de 5 dos 8 turnos de 4 DON!!. Ela desvira uma carta Water Seven e
   1 DON!! e não sai de campo. O DON!! que ela desvira paga um Evento de Counter no turno do oponente (externo: TRAD,
   KOP, WEZ).
3. **6 DON!!: Zoro & Sogeking.** Desvira 2 DON!! ao entrar. Com 3 DON!! no Líder, ataque, desvire e ataque de novo: os
   ataques vão de 1,0 para 2,4 por turno. Baixe o Zoro & Sogeking antes de anexar os DON!! e termine o turno com a
   Robin desvirando o Líder: ele fica com 7000 no turno do oponente (externo: MERC, CDK, OPDG).
4. **8 DON!!: Twin Jet Pistol no Líder.** O Líder ganha [Double Attack]. O Zoro & Sogeking também saiu neste turno.
   Lá fora o turno de 8 "não tem bom Water Seven": outro Zoro & Sogeking ou o Zoro de 7 (OP16-035), que não está na
   lista (externo: CDK, OPDG).
5. **9 DON!!: Luffy de 9 ou Mihawk de 8.** O Luffy de 9 desvira 3 DON!! e é o topo. Os dois não cabem no mesmo turno
   (pelo texto da carta).
6. **10 DON!!: Luffy de 9, Twin Jet Pistol ou Demon Aura.** O Demon Aura como [Main] vira até 2 Personagens ou DON!!
   do oponente. No fim do turno, desvire o Líder com quem não sai de campo. Com Gonbe e Chimney, são três ataques do
   Líder (externo: OPDG, CDK, OPCK) **(ponto a conferir)**.

## Ataque: Vida ou Personagens

A maior parte dos ataques vai no Líder do oponente: no total, 83 ataques no Líder e 15 em Personagens (15% em
Personagens). As fontes dizem o mesmo: "jogue na curva e sempre bata na cara" (externo: WEZ, SILV, RED-2), e muitas
vezes o objetivo é gastar a mão do oponente, mais do que a Vida (externo: ANNIN-A).

- **Personagem, com o oponente em 3 de Vida**: 10 de 29 ataques; fora disso, 5 em 69.
- **Alvos**: Nami EB05-055 (3), Prisoner of Impel Down (2) e cópias únicas.
- **Zoro & Sogeking**, ao entrar, impede um Personagem de custo 6 ou menos de ser virado; **Megalo** (na outra lista)
  dá K.O. em um Personagem virado de 8000 ou menos. A trava do Zoro & Sogeking impede de atacar e bloquear um
  Personagem ativo; num já virado, não faz nada (pelo texto da carta; externo: NOZOU, MERC).
- **Blocker**: trave-a antes de atacar, com o Luffy de 9 (qualquer custo) ou o Zoro & Sogeking (custo 6 ou menos)
  (externo: WEZ, MERC). A trava dura só até o fim do próximo turno do oponente: a Blocker volta a bloquear no seu
  turno seguinte (pelo texto da carta; externo: OPDG).
- **Quando bater em Personagem**: contra o Enel roxo, tirar o Ohm (OP15-061), que dá −1000 ao atacar (externo: OPDG).
  Contra a Ms. All Sunday, **não** dê K.O. nos Personagens dela: o Líder dela compra 1 e faz você descartar 1 (pelo
  texto da carta; externo: OPDG, RUSH).

## Defesa: Counter, bloqueio e Trigger

> **No geral, receba o primeiro dano.** Defender desde a Vida cheia só contra deck agressivo: depende do oponente
> (revisão). A resposta não diz quais confrontos são "agressivos".

**Na amostra, usou Counter desde a Vida cheia**: 10 de 20 ataques com 5 de Vida, 9 de 18 com 4, 12 de 21 com 3,
7 de 16 com 2, 6 de 11 com 1. **No simulador, a curva é a da revisão**: 0,12 carta de Counter por turno do oponente
com 5 de Vida, 0,66 com 4, 1,05 com 3, 1,42 com 2 e 1,75 com 1 (externo: WEBSIM).

- **Contra deck rápido**: não insista no segundo ataque e termine o turno com o Líder de pé (externo: MERC); guarde 1
  DON!! ativo para Giant Axe ou Demon Aura, porque "no fim de jogo, abrir mão de 1000 de poder pode valer a pena"
  (externo: OPDG). Os confrontos em que uma fonte defendeu cedo: Luffy & Ace ("eu devia ter defendido aquele 6000")
  e os ataques grandes do Gunko (guardou o Counter para os de 7000 e tomou os de 10000) (externo: SILV, WEZ, só visto
  em partida) **(ponto a conferir)**.
- **Quanto pagar**: defenderam mais os ataques que pediam 1000 (26 de 40) do que os que pediam 2000 (8 de 17) ou 3000
  (6 de 22); 5000 em 4 de 6.
- **Com qual carta**: Luffy de 2 (8), Demon Aura (7, +3000 no Líder), Sanji (7), Nico Robin de 4 (5) e Giant Axe (5,
  +2000 em um Luffy e, com o Líder ativo, compra 1) foram os Counters mais usados. No simulador, a mesma ordem: Luffy
  de 2 e Sanji nos Personagens, Giant Axe (2.486) e Demon Aura (832) nos Eventos (externo: WEBSIM).
- **Giant Axe**: comprou carta em 95% dos 2.486 usos no simulador, então o Líder quase sempre estava ativo no turno do
  oponente (externo: WEBSIM). Só vale em Luffy: não defende a Robin nem o Zoro & Sogeking (pelo texto da carta;
  externo: CDK, OPDG, SILV). 5000 + 2000 não segura um ataque de 8000; com o Zoro & Sogeking, 7000 + 2000 segura e
  compra (externo: NOZOU).
- **Bloqueio quase não existe**: 1 bloqueio (Mihawk de 8) em 90 ataques ao Líder. As listas de fora quase não têm
  Blocker; a Kokoro, onde está, é a que mais bloqueia (externo: ANNIN-B, WEBSIM).
- **Proteger Personagem**: 3 de 16. Protegidos: Zoro & Sogeking (2 de 4) e Nico Robin de 4 (1 de 4).
- **A proteção da Robin** vale só no turno do oponente, só contra efeito (não contra K.O. em batalha) e só com a
  Robin **ativa** (Q&A Q1517 e Q1518; externo: NOZOU). Não vale contra [Trigger], que resolve no seu turno (pelo texto
  da carta; externo: CDK, OPDG). Se você espera remoção, não ataque com a Robin (externo: NOZOU). Gonbe, Chimney e
  Kokoro não são Straw Hat Crew: o Sanji não os protege, só a Robin (pelo texto da carta; externo: MERC).
- **Trigger**: as cartas da lista média com [Trigger] são Because the Side of Justice (2), Twin Jet Pistol (2) e
  Shoot Down That Flag (4). Na amostra, a pergunta da carta da Vida apareceu 41 vezes e a resposta foi "sim" em 3. O
  arquivo não registra qual carta saiu da Vida. O [Trigger] do Twin Jet vira o Líder do oponente e "às vezes te
  salva"; o do Flag compra 1 em vez de buscar (pelo texto da carta; externo: CDK). Do outro lado, cada segundo ataque
  é mais um [Trigger] para o oponente (externo: OPDG).

## Detalhes que decidem

- **Sanji de 2** e **Nico Robin de 4** substituem a remoção de um Personagem por efeito (o Sanji indo para o lixo, a
  Robin virando); **Nami OP17-023** vira no lugar de um K.O. O Sanji vale também no seu turno e protege a si mesmo
  (Q&A Q1515); uma remoção pede um só substituto (pelo texto da carta; externo: NOZOU).
- **Luffy de 2 sai de campo para desvirar o Líder**: ele se descarta para isso. Por isso a preferência da revisão por
  Nico Robin de 4 e Luffy de 9. Como sai por custo próprio, Sanji e Robin não o salvam (externo: NOZOU); use-o no
  turno em que usou o efeito do Líder (externo: TRAD).
- **O registro não mostra o Líder desvirando**: a habilidade dispara no ataque, então o registro de "ativações por
  turno" está zerado. O que há é a escolha depois do ataque do Líder: em 15 das 18 vezes registradas, a escolha foi o
  próprio Líder **(leitura: é o "sim" para desvirar)**. No simulador, o efeito disparou em 98% dos jogos (externo:
  WEBSIM).
- **Roronoa Zoro de 4** não é Water Seven: a Robin e o Luffy de 9 não o desviram; ele desvira a si mesmo no fim do
  turno (pelo texto da carta).
- **O Twin Jet só vira Personagens com Líder Impel Down**; aqui vale só o [Double Attack] (pelo texto da carta;
  externo: TRAD).

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Luffy ST10-002 | 66% (116) | favorável |
| Luffy & Ace ST30-001 | 64% (33) | favorável |
| Saint Gunko OP18-060 | 58% (166) | favorável |
| Nico Robin EB05-010 | 50% (66) | equilibrado |
| Espelho | 50% (24) | espelho |
| Sabo OP13-004 | 49% (39) | equilibrado |
| Ms. All Sunday OP18-041 | 48% (33) | equilibrado |
| Rocks.D.Xebec OP17-039 | 45% (194) | levemente desfavorável |
| Franky OP18-021 | 42% (72) | desfavorável |
| Enel OP15-058 | 40% (88) | desfavorável |
| Luffy OP13-001 | 38% (105) | desfavorável |
| Buggy OP09-042 | 35% (127) | desfavorável |
| Law OP14-001 | 26% (65) | desfavorável |
| Spandam OP18-079 | 25% (63) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 1-1 contra Nico Robin, 1-0 contra Nami, 1-0 contra Luffy
OP16-022, 1-0 contra Marshall.D.Teach, 0-1 contra Franky, 0-1 contra Spandam, 1-0 contra Perona, 0-1 contra
Luffy & Ace, 0-1 contra Law.

Números de fora: o guia do OPTCG Web Sim (3.217 jogos de 8 a 24/11, antes do banimento de 27/11, espelho fora) fica a
até 8 pontos dos nossos em 10 dos 13 confrontos: Gunko 59% de 479 jogos, Xebec 44% de 357, Spandam 25% de 179, Luffy
ST10-002 66% de 170, Luffy OP13-001 42% de 161, Ms. All Sunday 56% de 154, Franky 46% de 147, Law 28% de 136, Enel 39%
de 113, Sabo 50% de 107 (externo: WEBSIM). Destoam o Buggy (46% de 272), a Robin (63% de 144) e o Luffy & Ace (52% de
81). Em torneio, o onepiece.gg dá 20% de 15 partidas contra o Buggy e 75% de 12 contra o Franky (externo: ONEGG); o
OPlay dá 39% contra o Enel e 61% contra o Teach preto (externo: OPLAY).

Como jogar:

- **Spandam (25%, 63 jogos)**: bater sempre na Vida antes de baixar cartas novas, para não ter problema com os
  [Trigger] da Vida dele, e jogar sem muitos Personagens em campo. Tirar proveito do Evento que dá [Double Attack]
  ao Luffy (o Twin Jet Pistol) (revisão). 0-1 na amostra. As fontes concordam que é o pior confronto: 25% de 179 no
  simulador (externo: WEBSIM, CDK, OPDG, RUSH). A proteção da Robin não vale contra os [Trigger] dele, que resolvem no
  seu turno; a do Sanji vale (pelo texto da carta; externo: CDK, OPDG, WEZ). Um guia escrito acrescenta a hora do Twin
  Jet: não usar cedo com muita Vida do Spandam, e sim quando ele estiver com 2; "não gaste a mão toda numa ofensiva
  que um único [Trigger] interrompe"; sem a Robin, o plano é o Luffy de 9 (externo: OPDG) **(ponto a conferir)**. Do
  lado dele, o Spandam ganha tirando Gonbe e Chimney e baixando grandes cedo (externo: RUSH).
- **Law (26%, 65 jogos)**: um confronto bem complicado. Não usar o Zoro & Sogeking quando a Bonney do Law estiver
  em campo: ela reduz o poder do Líder e isso volta no seu turno, deixando o Líder com 4000 (ou 3000, com duas
  Bonney). Remover a Bonney e controlar o campo (revisão). 0-1 na amostra. O texto da Bonney de 5 (EB05-001) confirma
  a conta: −1000 no Líder com 6000 ou mais, até o fim do seu próximo turno (pelo texto da carta). As fontes dizem o
  mesmo: a Bonney "desfaz" o Zoro & Sogeking (externo: CDK, OPDG, SILV); 28% de 136 no simulador (externo: WEBSIM).
  Numa partida, a Bonney saiu com For Fun (OP14-037), que não está na lista (externo: SILV, só visto em partida).

As notas abaixo são **(leitura)**: a revisão não as comentou. O que veio de fora leva a marca.

- **Buggy (35%), Luffy OP13-001 (38%), Enel (40%), Franky (42%)**: desfavoráveis.
  - **Buggy**: desfavorável para duas fontes (externo: CDK, OPDG); o simulador o põe em 46% de 272 e uma loja diz
    levemente favorável (externo: WEBSIM, RUSH). O plano da loja: os dois ataques tiram Vida cedo, feche antes de o
    Buggy de 10 (OP09-051) entrar e não esqueça de desvirar com a Robin; as Blockers dele seguram os ataques seguidos
    (externo: RUSH).
  - **Luffy OP13-001**: desfavorável, "a lista nova é ainda mais defensiva" (externo: CDK); 42% de 161 no simulador
    (externo: WEBSIM).
  - **Enel**: 39% de 113 no simulador e 39% no OPlay (externo: WEBSIM, OPLAY); uma loja diz favorável (externo: RUSH).
    Ele remove a Robin com facilidade (externo: SILV). Plano: tirar o Ohm; Zoro & Sogeking e Luffy de 9 no Enel de custo
    6 dele (número não conferido); ficar com os 7000 (externo: OPDG, RUSH, CDK). Numa derrota por 1000, faltou a Gonbe
    para o terceiro ataque (externo: CDK, só visto em partida); numa vitória, sem Robin, os Luffy de 2 desviraram o
    Líder e o Demon Aura virou as Blockers no fim (externo: SILV, só visto em partida).
  - **Franky**: as fontes se dividem: 46% de 147 no simulador, equilibrado, levemente desfavorável, 75% de 12 em
    torneio (externo: WEBSIM, CDK, RUSH, ONEGG). O Stage na mão dele vale Counter +3000: pense na ordem em que o
    obriga a gastar a defesa (pelo texto da carta; externo: RUSH). Do lado dele, um jogador de simulador perdeu e
    chamou o confronto de "impossível" sem Blocker na lista (externo: SILV-FR).
- **Luffy ST10-002 (66%), Luffy & Ace (64%), Gunko (58%)**: favoráveis.
  - **Gunko**: as fontes concordam (externo: WEBSIM, 59% de 479; CDK, RUSH, WEZ); do lado dele, "bate na cara e você não
    faz nada" (externo: KAIZ-GK, RUSH-GK). Plano: tirar Vida antes que o reviver se monte e usar os desviradores antes
    que os pequenos sejam removidos (externo: RUSH); travar em vez de dar K.O. no que volta do lixo (externo: NOZOU); o
    Luffy de 9 trava o Gunko de 10 (OP18-065) no turno em que ele entra, e o Zoro & Sogeking anula os ataques de 6000
    (externo: WEZ).
  - **Luffy & Ace**: 52% de 81 no simulador, mais apertado que o nosso (externo: WEBSIM). Numa partida, a lição foi
    defender o ataque de 6000 cedo (externo: SILV, só visto em partida).
  - **Luffy ST10-002**: favorável também lá fora (externo: WEBSIM, CDK, OPDG). Ele é bom contra Xebec e Buggy; se
    crescer no meta, o Luffy Verde ganha com isso (externo: CDK).
- **Xebec (45%, 194 jogos)**: o confronto mais jogado, levemente desfavorável. Lá fora, 44% de 357 e desfavorável para
  três fontes (externo: WEBSIM, CDK, OPDG, RUSH). A Gloriosa (OP17-046) manda custo 5 ou menos para o fundo do deck: a
  Robin ativa vira no lugar de quem sairia, no turno dele (pelo texto da carta). Plano: Robin o quanto antes; tirar
  Vida antes dos grandes; Zoro & Sogeking travando a Linlin de 5 (OP17-049) ou o Newgate de 6 (OP17-040), Luffy de 9
  travando o Shiki (OP17-048); Twin Jet para forçar Counters mesmo sem fechar, porque "forçar o Rocks a gastar 4 ou 5
  Counters prepara o turno seguinte"; às vezes vale perder a Robin para manter o Zoro & Sogeking e os 7000 (externo:
  OPDG, RUSH, WEZ, CDK) **(ponto a conferir)**.
- **Nico Robin EB05-010 (50%)**, **Sabo (49%)**, **Ms. All Sunday (48%)**: equilibrados na nossa tabela.
  - **Robin**: 63% de 144 no simulador e favorável para um vídeo (externo: WEBSIM, CDK).
  - **Sabo**: 50% de 107 no simulador; desfavorável para um vídeo, "meio difícil" para outro (externo: WEBSIM, CDK,
    SILV).
  - **Ms. All Sunday**: 56% de 154 no simulador, e o guia dela no mesmo site dá 41% de 133 para ela; favorável para
    três fontes (externo: WEBSIM, WEBSIM-MAS, CDK, OPDG, RUSH). Vá na Vida e não dê K.O. nos Personagens dela; Demon
    Aura nas Blockers; Gonbe e Chimney só se ela não puder removê-los (externo: OPDG, RUSH). O Zoro & Sogeking "é a
    estrela": dois deles obrigam a limpar os dois para voltar a 5000 (externo: WEZ).
- **Espelho (50%)**: vá em segundo (externo: CDK).
- Na amostra, os 10 jogos foram contra 9 Líderes diferentes: não há dado de como jogar os outros confrontos.

Outros Líderes: contra o Karoo OP18-001, 50% de 82 no simulador; uma loja diz levemente desfavorável, pelo Karoo de 3
(OP18-004) reforçado pela Vivi de 2 (OP18-011), com [Banish] e sem poder ser bloqueado: passe os ataques do Líder
primeiro e guarde Counter para a volta (externo: WEBSIM, RUSH). Do lado dele, 47% de 834 para o Karoo, e o plano dele é
atacar cedo e guardar mão para os ataques que Gonbe e Chimney somam (externo: ANNIN-KR, RUSH-KR). Contra o Kaido
OP17-058, 59% de 54 e favorável: Zoro & Sogeking no King de custo 6 (EB04-031), e o Luffy de 9 na Linlin dele, não numa
Blocker que voltaria a bloquear no seu turno (externo: WEBSIM, OPDG). Contra o Marshall.D.Teach preto, 61% no OPlay
(externo: OPLAY); 1-0 na amostra. Contra o Enel amarelo OP05-098, desfavorável: controle do campo dele e, às vezes, nada
de segundo ataque para não dar [Trigger] (externo: OPDG).

## Os números da amostra

As tabelas dos 10 jogos da amostra, para conferir o que o guia diz.

### Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 2 | Nami de 1 (1), Luffy de 2 (1), Shoot Down That Flag (1) | 1,0 | 0 de 2 |
| 4 | 8 | Nico Robin de 4 (5), Zoro de 4 (1), Nami de 1 (1), Gonbe (1) | 1,0 | 0 de 8 |
| 5 | 2 | Nico Robin de 4 (2) | 1,0 | 0 de 2 |
| 6 | 8 | Zoro & Sogeking (4), Nami de 1 (2), Twin Jet Pistol (2), Chimney (1) | 2,4 | 0 de 8 |
| 7 | 2 | Shoot Down That Flag (1), Zoro & Sogeking (1), Franky (1) | 2,5 | 0 de 2 |
| 8 | 8 | Twin Jet Pistol (3), Franky (2), Nami de 1 (1), Zoro & Sogeking (1) | 2,8 | 0 de 8 |
| 9 | 2 | Mihawk de 8 (1), Luffy de 9 (1) | 2,5 | 0 de 2 |
| 10 | 15 | Twin Jet Pistol (5), Demon Aura (4), Luffy de 9 (4), Zoro & Sogeking (1) | 2,3 | 3 de 15 |

- Sobra de DON!!: zero em quase todas as faixas. Nenhum turno sem baixar carta até 9 DON!!.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 6 | 0 |
| 4 | 17 | 3 |
| 3 | 19 | 10 |
| 2 | 21 | 1 |
| 1 | 6 | 0 |
| 0 | 14 | 1 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 20 | 10 | 0 | 10 |
| 4 | 18 | 9 | 0 | 9 |
| 3 | 21 | 12 | 0 | 9 |
| 2 | 16 | 7 | 1 | 8 |
| 1 | 11 | 6 | 0 | 5 |
| 0 | 4 | 1 | 0 | 3 |

- **Por margem pedida**: 1000 em 65% (26 de 40), 2000 em 47% (8 de 17), 3000 em 27% (6 de 22), 5000 em 4 de 6.
- **Com qual carta**: Luffy de 2 8, Demon Aura 7 (+3000 no Líder), Sanji 7, Nico Robin de 4 5, Giant Axe 5 (+2000 em
  um Luffy e, com o Líder ativo, compra 1), Nami OP17-023 4, Megalo 4.

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: nenhuma é de jogador com resultado em torneio
presencial falando do próprio deck; estatística com amostra declarada pesa mais que jogo de simulador, e este mais
que artigo sem credencial, teoria de antes do lançamento, fórum e texto feito com IA. As seções pagas dos artigos
japoneses não foram lidas (onde diz "só a parte aberta").

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| WEBSIM | OPTCG Web Sim, "Luffy (OP18-022) OP-18 Guide" | jogos de 8 a 24/11/2026 | estatística de simulador ranqueado | 3.217 jogos de jogadores reais; "top-rated" = 44 jogadores, 227 jogos; antes do banimento de 27/11 | https://optcgwebsim.com/learn/luffy-op18-022-guide/ |
| OPLAY | OPlayTCG, pela citação do ANNIN-A e do ANNIN-B | coletas de 27/11 e 07/12/2026 | estatística de ranqueada | 49.549 jogos (antes do banimento) e 38.541 (depois); não aberto, lido pela citação de um texto feito com IA | https://note.com/annin0809/n/n67b44f55ec89 · https://note.com/annin0809/n/n13c1d0fb4242 |
| ONEGG | onepiece.gg, página de meta do Líder | 30 dias até 14/12/2026 | estatística de torneios | 27 listas, 9 eventos, 126 partidas; mistura antes e depois do banimento; só 2 confrontos abertos | https://onepiece.gg/meta/op18-022-monkeydluffy/ |
| CDK | Car D. Kaizoku, "[OP18] Green Luffy Deck Guide + Gameplay" | 24/11/2026 | vídeo: guia + 3 partidas de simulador | estatística própria (cerca de 3.000 jogos do top 20%, antes do banimento); sem resultado presencial | https://www.youtube.com/watch?v=3mskvl1-bvY |
| SILV | Silver OPTCG (em espanhol) | 07/12/2026 | vídeo: lista + 4 partidas de simulador (4-0) | lista "de um cara que foi 7-0", sem torneio nomeado; depois do banimento | https://www.youtube.com/watch?v=h9WIlFwzLLw |
| WEZ | WezaldoTCG | 19/11/2026 | vídeo: lista + 3 partidas de simulador | criador de conteúdo; antes do pré-lançamento | https://www.youtube.com/watch?v=d5--Sl4w3wI |
| KOP | KopTCG | 15/11/2026 | vídeo: guia + 2 partidas de simulador | criador pequeno; antes dos torneios | https://www.youtube.com/watch?v=wtbBz671-q8 |
| OPDG | OPDeckGuide | ~21/11/2026 | guia escrito completo | sem autor, resultado nem amostra; a lista em imagem não foi lida | https://opdeckguide.com/deck-guides/monkey-d-luffy-op18/ |
| OPCK | ONE PIECEカード研究所 | 28/11/2026 | vídeo explicativo, sem partida | um apresentador com "experiência em final de torneio"; sem resultado com este deck | https://www.youtube.com/watch?v=3lhR3gW8958 |
| NOZOU | のぞう (só a parte aberta) | 14/11, revisto em 24/11/2026 | artigo pago: regras e papel das cartas | sem resultado; confere o Q&A oficial | https://note.com/nozou_labs/n/n7632031492d4 |
| RUSH | カードラッシュ | 27/11/2026 | artigo de loja: lista, mulligan, confrontos | sem autor nem amostra | https://cardrush.media/onepiece/articles/102 |
| MERC | メルカード | 28/11/2026 | artigo de loja: lista à venda, mulligan, turno a turno | sem resultado | https://www.mercardop.jp/article-detail/129 |
| TRAD | トレカジャパン, supervisão de jogador que foi ao Nacional | 18/11/2026 | artigo de lista e turno a turno | teoria de antes do lançamento japonês | https://tradecard.jp/articles/onepiece-deck-green-luffy |
| BAN-JP | Bandai, site oficial japonês | 20/11/2026 | receita com plano de jogo | oficial; teoria de antes do lançamento | https://www.onepiece-cardgame.com/feature/deck/deck_118.php |
| ANNIN-A | あんにん (só a parte aberta) | 22/11, atualizado 29/11/2026 | artigo pago | escreve com IA; lista do 5º lugar da ChinoizeCup #139 (online, 105 jogadores) | https://note.com/annin0809/n/n67b44f55ec89 |
| ANNIN-B | あんにん (só a parte aberta) | 08/12/2026 | artigo pago: três listas comparadas | escreve com IA; listas de Flagship japonesa (2º, 5-0), ShumaiCup (1º) e BCGFest (7-2) | https://note.com/annin0809/n/n13c1d0fb4242 |
| RED-1 | r/OnePieceTCG, tópico de lista | set. a nov. 2026 | fórum | nenhuma; antes do lançamento | https://www.reddit.com/r/OnePieceTCG/comments/1wlk18t/ |
| RED-2 | r/OnePieceTCG, primeiras impressões | ~21/11/2026 | fórum | nenhuma | https://www.reddit.com/r/OnePieceTCG/comments/1y1p95s/ |
| RED-3 | r/OnePieceTCG, "OP18 Luffy Deck Guide" | 21/11/2026 | fórum (aponta o OPDG) | nenhuma | https://www.reddit.com/r/OnePieceTCG/comments/1y26k97/ |
| SILV-FR | Silver OPTCG, jogando de Franky (lado do oponente) | 01/12/2026 | vídeo: 4 partidas de simulador | mesmo canal do SILV | https://www.youtube.com/watch?v=idJiYvwpe8g |
| WEBSIM-MAS | OPTCG Web Sim, "Ms. All Sunday OP-18 Guide" (lado do oponente) | jogos de 8 a 23/11/2026 | estatística de simulador | 3.247 jogos; antes do banimento | https://optcgwebsim.com/learn/ms-all-sunday-op18-guide |
| KAIZ-GK | Car D. Kaizoku, guia do Gunko (lado do oponente) | 19/11/2026 | vídeo: guia + 3 partidas | mesmo canal do CDK; antes do banimento | https://www.youtube.com/watch?v=ZY-K8CHIfg4 |
| RUSH-GK | カードラッシュ, artigo do Gunko (lado do oponente) | 27/11/2026 | artigo de loja | mesmo site do RUSH | https://cardrush.media/onepiece/articles/104 |
| RUSH-KR | カードラッシュ, artigo do Karoo (lado do oponente) | 27/11/2026 | artigo de loja | mesmo site do RUSH | https://cardrush.media/onepiece/articles/103 |
| ANNIN-KR | あんにん, artigo do Karoo (lado do oponente) | 24/11, atualizado 09/12/2026 | artigo pago com números do OPlay | escreve com IA | https://note.com/annin0809/n/n9e7a8ba15401 |

## Revisão

Respostas do dono do projeto em 04/12/2026 aos pontos deixados em aberto no rascunho:

1. **Líder**: a habilidade só vale com 3 DON!! ou mais nele, e sempre que possível o Líder desvira, para não
   ficar travado sem atacar no turno seguinte. Para desvirá-lo no fim do turno, preferir os Personagens que não
   saem de campo (Nico Robin de 4, Luffy de 9).
2. **Lista**: a do 5-1 inteira.
3. **Quem começa**: em segundo.
4. **Mulligan**: trocar a mão sem como buscar a Nico Robin de 4 e o Zoro & Sogeking (as cartas-chave). Gonbe e
   Chimney não são buscáveis: os dois com um buscador ou a Robin fazem uma boa mão.
5. **Counter cedo**: depende do oponente: contra deck agressivo vale defender; no geral, é melhor receber o
   primeiro dano.
6. **Matchups**: contra o Spandam, bater na Vida antes de baixar cartas novas, com poucos Personagens e o Evento
   de [Double Attack]; contra o Law, não usar o Zoro & Sogeking com a Bonney dele em campo, removê-la e controlar
   o campo. As outras notas não foram comentadas e seguem como leitura do rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, e quantas vezes
o Líder desvirou ao atacar (a habilidade dispara no ataque e o registro de ativações fica zerado).
