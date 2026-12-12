# Karoo Vermelho/Azul (OP18): a lista e como jogar

**O Karoo é um deck agressivo de Personagens com [Rush]: o Líder dá [Rush] e +1000 a todo Personagem que é Animal e
Alabasta, e o deck quer bater o mais rápido possível.** A Vivi de 2 é a carta-chave: dá mais +1000 e, no turno do
oponente, vira [Blocker] de 6000. O Karoo de 3 sobe para [Banish] e [Unblockable] com DON!!, e a Vivi de 5 baixa
um Karoo de 5 junto. O Líder tem 5000 de poder e 4 de Vida; no jogo longo, o deck sofre.

> **Revisado pelo dono do projeto em 11/12/2026** (rascunho de 07/12/2026). Escrito pela rotina do meta a partir do
> pacote `2026-12-07` (torneios da semana). Este Líder entrou no pacote por: top 8 do Torneiozinho de teste (#4).
> Amostra: 10 jogos (2 vitórias), em 10 partidas gravadas nos torneios do pacote, com 807 decisões; 1 replay do
> pacote não pôde ser refeito. Torneios do pacote: TORNEIO GUMGUM FIGHT: FERIADÃO NA GRAND LINE (encerrado em
> 07/12/2026, 28 jogadores), Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de teste (30/11/2026,
> 11 jogadores). Os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. **A amostra é muito pequena** (10
> jogos, 8 deles de um jogador, e só 2 vitórias): quase tudo aqui é "o que estes jogadores fizeram", não um padrão
> do deck. Os sete pontos do rascunho foram conferidos na revisão (seção "Revisão", no fim), e onde a revisão
> responde, vale ela. Onde ainda está marcado **(leitura)**, é interpretação do rascunho que a revisão não
> comentou. A lista (`op18-karoo.json`) e o perfil do bot (`op18-karoo.profile.json`) saíram deste guia.

## Versão curta

- Vá em segundo, sempre.
- A Vivi de 2 é a carta-chave: fique com a mão que tem ela, ou cartas de compra e buscadores para achá-la (a Vivi de
  1 busca).
- Bata o mais rápido possível: o deck é puramente agressivo, e no jogo longo fica muito ruim. Ataque Personagem só
  quando for conveniente para não morrer.
- O DON!! no Karoo de 3 depende do que o oponente tem em campo: 5000 dá [Rush], 6000 [Banish] e 7000
  [Unblockable], e um 7000 com [Banish] exige muito do oponente.
- Num ataque pequeno, bloqueie com a Vivi de 2 (6000 no turno do oponente) em vez de gastar Counter, e guarde o
  Counter para segurar o ataque seguinte na Vivi virada.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 3 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 6: cada
lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de melhor
colocação (FERIADÃO NA GRAND LINE · #11 3-2). A média é a lista do deck do meta; a revisão deixou claro que as
listas variam em algumas vagas (ver abaixo).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 2 | Eyelashes | OP18-015 | 1 | +2000 | 1,5 | 2 |
| 2 | Igaram | OP18-002 | 1 | +1000 | 1 | 2 |
| 4 | Nefeltari Vivi | OP13-012 | 1 | +1000 | 4 | 4 |
| 2 | Mr.4 & Miss.MerryChristmas | OP18-051 | 2 | +1000 | 2,17 | 2 |
| 4 | Nefeltari Vivi | OP18-011 | 2 | +1000 | 4 | 4 |
| 4 | Karoo | OP18-004 | 3 | +1000 | 4 | 4 |
| 2 | Koza | OP18-006 | 3 | +2000 | 1,67 | 2 |
| 2 | Mr.3(Galdino) | OP16-056 | 4 | +1000 | 1 | 2 |
| 4 | Super Spot-Billed Duck Troops | OP18-009 | 4 | não tem | 3,33 | 4 |
| 2 | Tony Tony.Chopper | OP18-010 | 4 | +2000 | 1,67 | 2 |
| 2 | Chaka | OP18-008 | 5 | +1000 | 1,5 | 2 |
| 2 | Charlotte Linlin | OP17-049 | 5 | não tem | 1 | 2 |
| 4 | Karoo | EB02-001 | 5 | +1000 | 4 | 4 |
| 4 | Nefeltari Vivi | EB03-024 | 5 | +1000 | 3,67 | 4 |
| 4 | Sea Cat | OP18-003 | 5 | +2000 | 3,83 | 4 |
| 1 | Gol.D.Roger | OP09-118 | 10 | não tem | 0,5 | 1 |
| 4 | Quack!!! | OP18-019 | 1 (Evento) | [Counter] +3000 | 2 | 4 |
| 1 | This Kingdom is Doomed. You Can't Save It! | OP18-058 | 3 (Evento) | não tem | 0,5 | 1 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Vivi de 1 (4), Vivi de 2 (4), Karoo de 3 (4), Karoo de 5 (4),
  Sea Cat (3,83), Vivi de 5 (3,67).
- **A média seguiu a lista de melhor colocação**: as 50 cartas acima são exatamente as dela. As cartas de fora do
  arquétipo Alabasta (Charlotte Linlin, Mr.3 de 4, Mr.4 & Miss.MerryChristmas, Roger, This Kingdom is Doomed) vêm
  dela.
- **As listas variam em algumas vagas** (revisão): a outra construção, com **Pell** (OP18-013), **Leo** (OP15-052),
  **Accelegator** (OP18-043) e 4 Chopper, é a preferida do dono do projeto, mas é questão de gosto. A lista dela no
  dossiê: 3 Leo, 3 Eyelashes, 3 Mr.4, 4 Chopper, 3 Accelegator, 3 Chaka e 4 Pell, sem Igaram, Koza, Mr.3, Linlin,
  Roger, Quack!!! e This Kingdom is Doomed.
- **Vivi EB02-026 e Fight and Die with Me!!! (EB05-009)**: a revisão não disse se entram. A Vivi EB02-026 saiu em 3
  turnos de 4 DON!! na amostra, e o Fight and Die with Me!!! foi um dos Counters mais usados (5), mas os dois estão
  fora da média.
- **Ficaram de fora** (média pesada de cópias): Nefeltari Vivi EB02-026 (1,33), Fight and Die with Me!!! EB05-009
  (1,33), Pell OP18-013 (1,33), Gravity Blade Raging Tiger OP06-058 (1), And That's When Somebody Makes Fun of
  Their Friend's Dream!!!! EB02-030 (0,67), Nefeltari Vivi EB04-025 (0,67), Jinbe OP14-049 (0,67), Let's Go,
  Karoo!! OP18-018 (0,67), Leo OP15-052 (0,5), Accelegator OP18-043 (0,5).
- **Composição de Counter** do pacote: 85% do deck serve de Counter e 28% é de 2000 ou mais.

## Começo de jogo: achar a Vivi de 2

**Vá em segundo, sempre** (revisão). Os jogadores foram em segundo em todos os 10 jogos, e escolheram ir em segundo
nas 7 vezes em que a escolha foi deles; em segundo, 2-8. Não há jogo começando para comparar.

> **A Vivi de 2 é a carta-chave.** A mão precisa ter cartas para achá-la: cartas de compra e buscadores (revisão).

Trocaram a mão em 4 dos 10 jogos (1 vitória); mantiveram em 6 (1 vitória). Das 4 mãos trocadas, 3 não tinham
nenhuma carta de custo 2 ou menos; todas as 6 mantidas tinham pelo menos uma (1,5 em média).

- **Vivi de 2** (OP18-011: +1000 nos Animal e Alabasta; no turno do oponente, [Blocker] e +6000).
- **Vivi de 1** (OP13-012) é o buscador: as escolhas depois dela foram Karoo de 5 (6), Vivi de 1 (5), Vivi de 2
  (5) e Quack!!!, Mr.4, Sea Cat e Duck Troops (4 cada).
- **Igaram** (ao entrar, descarta um Alabasta: compra 2) e **Mr.4 & Miss.MerryChristmas** são as outras cartas
  baratas. **(leitura)** O Igaram é a carta de compra da lista.
- No turno de 4 DON!!, o mais jogado foi o Karoo de 3 (5), depois a Vivi de 1 (3), a Vivi EB02-026 (3, de fora da
  lista), o Duck Troops e a Vivi de 2.

## Meio de jogo: o Karoo de 3 e as Vivis

A habilidade do Líder: "Todos os seus Personagens com os tipos {Animal} e {Alabasta} ganham [Rush] e +1000 de
poder. [Once Per Turn] Quando um Personagem seu do tipo {Alabasta} sofre K.O., compre 1 carta." As duas partes são
automáticas; o dossiê não registra quantas cartas a compra do K.O. rendeu.

- **Quem ganha [Rush]**: os dois Karoo, Sea Cat, Super Spot-Billed Duck Troops, Chopper e Eyelashes. **(leitura)**
  O +1000 e o [Rush] fazem do Karoo de 5 (7000, sem efeito) um atacante de 8000 no turno em que entra, e do Sea Cat
  (6000, sem efeito) um de 7000.
- **Karoo de 3** (4000; com 5000 ganha [Rush], com 6000 [Banish], com 7000 [Unblockable]): recebeu tanto DON!!
  quanto o Líder (32 cada). Com o +1000 do Líder e o +1000 da Vivi de 2, ele já está em 6000.

> **Quanto DON!! no Karoo de 3.** Avalie sempre o que tem do outro lado e ponha na balança: um ataque de 7000 com
> [Banish] exige bastante do oponente (revisão).

- **Vivi de 5** (EB03-024: [Blocker]; ao entrar, baixa um Alabasta ou Straw Hat Crew de custo 5 ou menos da mão) é
  a jogada de 6 DON!! (6 vezes em 9 turnos); depois dela entraram Karoo de 5 (4), Vivi de 1 (4) e Pell (3).
- **Super Spot-Billed Duck Troops** (vai para o lixo, com 9 DON!! ou mais: baixa um Karoo da mão) foi ativado 1
  vez, e baixou o Karoo de 5.

## Fim de jogo: Chaka, Roger e a pressa

O deck não tem um fecho próprio: ele quer ganhar antes. **(leitura)** No jogo longo, o oponente monta o campo e o
Karoo sofre (revisão, nos confrontos com Buggy e Xebec). Com 10 DON!!, o deck fez 2,5 ataques por turno e sobrou
1,3 DON!! por turno; 3 de 29 turnos não baixaram nada.

- **Chaka** (ao entrar, descarta um Personagem de 5000 ou menos: compra 2 e ganha [Banish]) entrou 5 vezes, todas
  com 10 DON!!.
- **Roger de 10** entrou 2 vezes com 10 DON!!: com a Vida de um dos jogadores em 0, se o oponente ativa um
  [Blocker], você vence (finalizador contra Blocker, como no guia do Law).
- Com 10 DON!!, o mais jogado foi a Vivi de 2 (7), o Karoo de 3 (7), a Vivi de 5 (5), o Chaka (5) e a Vivi de 1
  (4): o deck repõe o campo.

## Plano de turnos para treinar

1. **2 DON!!: Vivi de 2.** Ou a Vivi de 1 para buscá-la.
2. **4 DON!!: Karoo de 3.** Com [Rush] pelo Líder e o +1000 da Vivi de 2, ele já ataca a 6000. Sem ele, Vivi de 1,
   Vivi de 2 ou Duck Troops.
3. **6 DON!!: Vivi de 5 com o Karoo de 5.** A Vivi baixa da mão um Karoo de 5, que entra com [Rush] a 8000. Sem
   ela, Karoo de 5 ou Sea Cat.
4. **8 DON!!: Vivi de 5 e Karoo de 3 com DON!!.** Ponha no Karoo de 3 o DON!! que o campo do oponente pede.
5. **10 DON!!: repor o campo.** Chaka, Vivi de 2, Karoo de 3; o Roger de 10 contra decks de muitos [Blocker].

Em segundo, a amostra só tem turnos de DON!! par.

## Ataque: Vida ou Personagens

No total: 107 ataques no Líder e 20 em Personagens (16%). Bateram em Personagem quando o oponente ainda tinha 5 de
Vida ou mais (13 de 36 ataques) e quase nunca com 4 ou menos (7 de 91). **(leitura)** Vida acima de 5 é a de
Líderes que ganham Vida durante o jogo.

> **Bater em Personagem só quando for conveniente.** O deck é puramente agressivo: ataque o campo só quando for
> conveniente para não morrer (revisão).

- **Atacantes**: o Líder (41), o Karoo de 3 (29), Duck Troops (13), Karoo de 5 (11), Pell (11, da outra lista),
  Chaka (6).
- **Alvos**: Zoro & Sogeking (3), Kalifa (3), Silvers Rayleigh (3), Jabra (2), Kaku (2), Kyo (2).

## Defesa: o bloqueio da Vivi, o Counter e o Trigger

**O bloqueio vale tanto quanto o Counter**: 19 bloqueios e 20 Counters em 69 ataques ao Líder. Blockers: Vivi de 2
(15) e Vivi de 5 (11), contando os bloqueios por Personagens.

> **Bloqueie com a Vivi de 2.** No turno do oponente ela fica com 6000: num ataque pequeno, é melhor bloquear com
> ela e tentar segurar o ataque seguinte na Vivi virada com os Counters (revisão).

- **Quanto pagar**: ninguém usou Counter para uma margem de 1000 (0 de 8); 2000 em 8 de 18, 3000 em 7 de 23, 4000 em
  2 de 4, 5000 em 2 de 7.
- **Com qual carta**: Chopper 5 (só com 1 ou 0 de Vida), Fight and Die with Me!!! 5 (fora da lista média), Sea Cat
  4, Koza 3, Chaka 3, Quack!!! 3.
- **Proteger Personagem**: 18 de 68 ataques a Personagens levaram Counter. Protegidos: Karoo de 3 (5 de 18), Vivi
  de 2 (5 de 15), Pell (4 de 9). A Vivi de 5 (0 de 12) foi deixada.
- **Eyelashes** (vai para o lixo no ataque do oponente: −3000 no atacante) não aparece na contagem de Counter do
  dossiê.
- **Charlotte Linlin** (no ataque do oponente, descarta 1 carta: +1000 no Líder ou num Personagem) recebeu 9 DON!!
  na amostra; o dossiê não separa quantas vezes a defesa dela foi usada.
- **Trigger**: a lista só tem Trigger no This Kingdom is Doomed (1 cópia). A pergunta da carta da Vida apareceu 25
  vezes e a resposta foi "sim" em 1.

## Detalhes que decidem

- **O descarte do Chaka**: nas escolhas depois dele aparecem Mr.4 (2), Duck Troops e Leo. **(leitura)** São as
  cartas descartadas: as que não fazem diferença no fim do jogo.
- **Igaram** (ao entrar, descarta um Alabasta: compra 2) entrou 1 vez.
- **A compra do Líder**: um Personagem Alabasta que sofre K.O. compra 1, uma vez por turno; o dossiê não registra
  quantas vezes.

## Confrontos

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos). Com menos de 30 jogos, a
leitura fica "poucos jogos":

| Confronto | Vitórias | Leitura |
|---|---|---|
| Saint Gunko OP18-060 | 57% (42) | favorável |
| Enel OP15-058 | 39% (33) | desfavorável |
| Rocks.D.Xebec OP17-039 | 28% (43) | desfavorável |
| Buggy OP09-042 | 25% (32) | desfavorável |
| Spandam OP18-079 | 58% (19) | poucos jogos |
| Sabo OP13-004 | 58% (12) | poucos jogos |
| Luffy OP18-022 | 54% (13) | poucos jogos |
| Law OP14-001 | 47% (15) | poucos jogos |
| Nico Robin EB05-010 | 45% (11) | poucos jogos |
| Ms. All Sunday OP18-041 | 43% (7) | poucos jogos |
| Luffy ST10-002 | 40% (25) | poucos jogos |
| Franky OP18-021 | 39% (18) | poucos jogos |
| Luffy OP13-001 | 29% (24) | poucos jogos |
| Luffy & Ace ST30-001 | 13% (15) | poucos jogos |

Nos torneios do pacote (vitórias-derrotas): 1-2 contra Spandam, 1-2 contra Xebec, 0-2 contra Buggy, 0-1 contra
Franky, 0-1 contra Gunko.

Como jogar cada um:

- **Buggy e Xebec (desfavoráveis)**: bater o mais rápido possível, antes de esses decks construírem o campo deles;
  no jogo longo, o confronto fica muito ruim para o Karoo (revisão). 0-2 e 1-2 na amostra.

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Enel (39%, 33 jogos)**: desfavorável; nenhum jogo na amostra.
- **Gunko (57%, 42 jogos)**: o único favorável com amostra razoável; 0-1 na amostra.
- Na amostra não há jogos suficientes contra nenhum Líder para dizer como jogar o confronto.

## Os números da amostra

As tabelas dos 10 jogos da amostra, para conferir o que o guia diz.

### Curva (por DON!! do turno)

Em todos os jogos o deck foi em segundo, por isso a amostra só tem turnos de DON!! par.

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sobra de DON!! |
|---|---|---|---|---|
| 4 | 10 | Karoo de 3 (5), Vivi de 1 (3), Vivi EB02-026 (3), Duck Troops, Vivi de 2 | 1,4 | 0,3 |
| 6 | 9 | Vivi de 5 (6), Duck Troops (2), Vivi de 1, Pell | 2,1 | 0,9 |
| 8 | 9 | Vivi de 1 (2), Pell (2), Karoo de 3 (2), Vivi de 5 (2), Mr.3, Mr.4, Igaram | 2,3 | 0,6 |
| 10 | 29 | Vivi de 2 (7), Karoo de 3 (7), Vivi de 5 (5), Chaka (5), Vivi de 1 (4), Roger (2) | 2,5 | 1,3 |

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 8 | 1 | 0 |
| 7 | 5 | 2 |
| 6 | 7 | 4 |
| 5 | 10 | 7 |
| 4 | 19 | 3 |
| 3 | 26 | 2 |
| 2 | 17 | 2 |
| 1 | 17 | 0 |
| 0 | 5 | 0 |

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 4 | 12 | 2 | 2 | 8 |
| 3 | 23 | 8 | 9 | 6 |
| 2 | 14 | 2 | 5 | 7 |
| 1 | 13 | 5 | 2 | 6 |
| 0 | 7 | 3 | 1 | 3 |

## Revisão

Respostas do dono do projeto em 11/12/2026 aos pontos deixados em aberto no rascunho:

1. **Lista**: o dono do projeto prefere a lista com Pell, Leo e Accelegator, mas acha que é questão de gosto; o guia
   deixa claro que as listas variam em algumas vagas. A resposta não troca a lista de referência, que continua a
   média (a do 3-2), nem diz se a Vivi EB02-026 e o Fight and Die with Me!!! entram.
2. **Quem começa**: em segundo, sempre.
3. **Mulligan**: a carta-chave é a Vivi de 2; a mão precisa ter cartas para achá-la, cartas de compra e/ou
   buscadores. A resposta não diz quais mãos trocar nem cita a Vivi de 1 e o Karoo de 3 pelo nome.
4. **DON!! no Karoo de 3**: avaliar sempre o que tem do outro lado e pôr na balança, porque um ataque de 7000 com
   [Banish] exige bastante do oponente.
5. **Ataque em Personagens**: o deck é puramente agressivo; atacar o campo só quando for conveniente para não
   morrer.
6. **Counter ou bloqueio**: sim, preferir o bloqueio da Vivi de 2 (6000 no turno do oponente) e tentar segurar o
   ataque seguinte na Vivi virada com os Counters. A resposta fala em "um ataque de 500"; o guia lê como um ataque
   pequeno, de margem baixa.
7. **Matchups**: contra o Buggy e o Xebec, bater o mais rápido possível, antes de esses decks construírem o campo;
   no jogo longo, o jogo fica muito ruim para o Karoo.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta saiu da Vida, quantas cartas a
compra do Líder rendeu e quantas vezes a defesa da Charlotte Linlin foi usada.
