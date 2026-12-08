# Buggy Azul (OP09): guia do deck

> **Revisado pelo dono do projeto em 07/12/2026** (rascunho de 04/12/2026). Escrito pela rotina do meta a partir do pacote `2026-12-04`
> (torneios da semana). Este Líder entrou no pacote por: top 8 do Semanal NovaEraTCG #01 (#7); top 8 do
> Torneiozinho de teste (#1); top 8 do Torneiozinho de teste (#2). Amostra: 29 jogos (20 vitórias) de 6
> jogadores, em 27 partidas gravadas nos torneios do pacote, com 2546 decisões; 1 replay do pacote não pôde
> ser refeito. Torneios do pacote: Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores), Torneiozinho de teste
> (30/11/2026, 11 jogadores), TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA (29/11/2026, 12 jogadores), Semanal
> Stop 27/11/2026 (27/11/2026, 9 jogadores). Os matchups vêm do TCG Matchmaking, fila `LWS1BillionBounty`. A
> amostra é pequena: leia os números como "o que estes jogadores fizeram", não como estatística. Onde está
> marcado **(leitura)** é interpretação do rascunho que a revisão não comentou. Os sete pontos do rascunho (a
> ordem do Líder, o descarte, o Buggy de 10, o mulligan, a lista, quem começa e os confrontos) foram conferidos na
> revisão (seção "Revisão", no fim). A lista (`op09-buggy.json`) e o perfil do bot (`op09-buggy.profile.json`)
> saíram deste guia.

## Lista de referência (média das listas, pesada pelos resultados)

Média das 8 listas deste Líder dos torneios Standard encerrados no site nos últimos 60 dias (peso total 25:
cada lista pesa pelas vitórias que fez; entram as 50 cópias de mais peso). A coluna "Melhor lista" é a de
melhor colocação (Semanal NovaEraTCG #01 · #7 4-2).

| Qtd | Carta | Número | Custo | Counter | Média | Melhor lista |
|---|---|---|---|---|---|---|
| 4 | Mr.3(Galdino) | OP09-056 | 1 | +1000 | 4 | 4 |
| 3 | Mr.1(Daz.Bonez) | OP18-047 | 2 | +2000 | 1,76 | 4 |
| 2 | Mr.4 & Miss.MerryChristmas | OP18-051 | 2 | +1000 | 1,28 | 3 |
| 4 | Mr.3(Galdino) | OP16-056 | 4 | +1000 | 3,76 | 4 |
| 2 | Alvida | ST25-001 | 4 | +1000 | 1,68 | 2 |
| 4 | Cabaji | ST25-002 | 4 | +2000 | 4 | 4 |
| 4 | Mohji | ST25-005 | 4 | +2000 | 4 | 4 |
| 4 | Dracule Mihawk | OP09-048 | 6 | não tem | 3,8 | 4 |
| 2 | Buggy | OP12-049 | 6 | +2000 | 1,44 | não usa |
| 1 | Buggy | P-084 | 7 | não tem | 0,8 | 1 |
| 4 | Crocodile & Mihawk | ST25-003 | 8 | não tem | 4 | 4 |
| 4 | Alvida | EB05-021 | 9 | +1000 | 4 | 4 |
| 4 | Buggy | OP09-051 | 10 | não tem | 4 | 4 |
| 4 | Cross Guild | OP09-057 | 1 (Evento) | não tem | 4 | 4 |
| 2 | Gravity Blade Raging Tiger | OP06-058 | 7 (Evento) | não tem | 1,8 | não usa |
| 2 | Emptee Bluffs Island | OP09-060 | 1 (Estágio) | não tem | 0,96 | 2 |

- **Núcleo** (média pesada de 3,5 cópias ou mais): Alvida de 9 (4), Buggy de 10 (4), Mr.3 de 1 (4), Cross
  Guild (Evento) (4), Cabaji (4), Crocodile & Mihawk (4), Mohji (4), Mihawk de 6 (3,8), Mr.3 de 4 (3,76).
- **Ficaram de fora** (média pesada de cópias): Hope EB02-031 (0,88), Boa Hancock EB05-028 (0,8), Buggy
  ST25-004 (0,68), Mr.3(Galdino) PRB02-009 (0,56), Mohji & Cabaji OP16-051 (0,52), The Prisoners Are
  Rioting!! OP16-058 (0,4), Gum-Gum King Cobra OP11-059 (0,32), I Pray For Your Success. OP18-059 (0,32),
  Wang Zhi OP17-041 (0,24).
- **Onde a média foge da melhor lista** (a do 7º do Semanal, 4-2): a média usa 2 Buggy de 6 (OP12-049, sem
  efeito, Counter +2000) e 2 Gravity Blade Raging Tiger, que essa lista não usa; e tem 1 Mr.1 e 1 Mr.4 &
  Miss.MerryChristmas a menos.
- **Flex nas listas da amostra**: Mr.1 (0 a 4), Mr.4 & Miss.MerryChristmas (0 a 3), Alvida de 4 (0 a 4), Buggy
  de 6 (0 a 4), Buggy de 7 P-084 (0 a 2), Hope (0 a 4), Gravity Blade (0 a 3), Emptee Bluffs Island (0 ou 2).
- O campeão do Torneiozinho de teste (4-0, 11 jogadores) usa Boa Hancock, Mr.3 PRB02-009 e Buggy ST25-004, que
  ficaram de fora da média.
- **A lista de referência é a média** (revisão). A **Gravity Blade** é essencial. Como gosto pessoal, o dono do
  projeto prefere não usar Hope, jogar 2 Estágios Emptee Bluffs Island (pela consistência: filtram as cartas sem
  Counter) e o Borsalino de 6 no lugar do Buggy de 6. A média já não tem Hope e já tem 2 Emptee Bluffs Island; a
  troca do Buggy de 6 pelo Borsalino fica como opção (a resposta não diz qual Borsalino, e a amostra não tem
  nenhum).

## Plano de jogo

Deck de **corpos grandes baixados pelo Líder**: o Líder (5000 de poder, 5 de Vida) vira 5 DON!! e descarta 1
carta para jogar da mão um Personagem Cross Guild de qualquer custo.

- **Do turno de 5 DON!! em diante, o Líder ativa em todo turno**: 19 de 19 no T5 do registro, 8 de 8 no T6, 17
  de 19 no T7. Nos 19 turnos de 5 DON!!, nenhuma carta foi paga pelo custo: os 5 DON!! foram para o Líder.
- **O que entra pelo Líder** (370 escolhas depois de ativar, que misturam a carta jogada e a descartada):
  Mihawk de 6 (60), Alvida de 9 (59), Crocodile & Mihawk (49), Buggy de 10 (41).
- **Os corpos puxam outros**: Crocodile & Mihawk (8) joga um Cross Guild de custo 4 ou menos; a Alvida de 9
  joga um de custo 8 ou menos; o Buggy de 7 joga um de 6 ou menos.
- **A ordem do que o Líder baixa** (revisão): antes dos 10 DON!!, a **Alvida de 9** é a prioridade, e com o efeito
  dela o ideal é baixar o **Mihawk de 6** ou o **Crocodile & Mihawk**; com os dois na mão, o Mihawk de 6. Sem a
  Alvida de 9, o Líder baixa o Crocodile & Mihawk, que traz a Alvida de 4 junto. **Nunca a Alvida e depois o
  Líder**: depois da Alvida de 9, não se joga Personagem no turno, e a ativação se perde.
- **Com 10 DON!!, o Buggy de 10 é o mais importante** (revisão). Com 2 cartas importantes no campo do oponente,
  ativar o Líder 2 vezes para baixar 2 Buggy de 10.
- **Buggy de 10** (12000; manda um Personagem do oponente para o fundo do deck, e volta ele mesmo para o fundo
  se você não tiver 5 Personagens de custo 5 ou mais). **Só com a condição cumprida** (revisão): não vale baixar
  só pela remoção. O deck precisa estar sempre com o campo cheio, e baixar o Buggy sem a condição desperdiça uma
  ativação do Líder que serviria para cumpri-la.
- **Cabaji e Mohji** (custo 4, Counter +2000) ganham [Blocker] com 2 Personagens de custo base 5 ou mais em
  campo; na amostra serviram quase só de Counter (41 usos, contra 6 bloqueios).
- Os turnos de 3 DON!! são de busca: Cross Guild (Evento) em 10 de 19, Mr.3 de 1 em 8 de 19.

## Quem começa

**Começar sempre que possível** (revisão). Começando o deck fez 15-5; em segundo, 5-4. Quem ganhou a escolha começou nas 17 vezes. O pacote
não traz o global separado por quem começa, mas aqui o resultado e a escolha dos jogadores apontam para o mesmo
lado.

## Mulligan

Trocaram a mão em 13 dos 29 jogos (o campeão do Torneiozinho, em nenhum dos 4); quem manteve venceu 11 de 16,
quem trocou venceu 9 de 13.

- As mãos mantidas tinham, em média, 2,2 cartas de custo 5 ou mais e 1,2 de custo 4; as trocadas, 0,9 e 2,5.
  **Mantiveram mão com corpos grandes (o que o Líder baixa) e trocaram mão cheia de cartas de custo 4.**
- **Sempre procurar as cartas-chave do deck: Alvida, Mihawk e Crocodile** (revisão). O perfil do bot lê como a
  Alvida de 9, o Mihawk de 6 e o Crocodile & Mihawk (os corpos que o Líder baixa no turno de 5 DON!!) e troca a
  mão sem nenhum deles **(leitura)**: a resposta não diz se a Alvida de 4 também segura a mão.

## Curva (por DON!! do turno)

| DON!! | Turnos | O que mais jogaram | Ataques por turno | Sem baixar nada |
|---|---|---|---|---|
| 3 | 19 | Cross Guild (Evento) (10), Mr.3 de 1 (8), I Pray For Your Success. (1), Hope (1) | 1,0 | 5 de 19 |
| 4 | 8 | Alvida de 4 (2), Mr.3 de 1 (1), Mr.3 de 4 (1), Cabaji (1) | 1,5 | 2 de 8 |
| 5 | 19 | nada | 0,8 | 19 de 19 |
| 6 | 8 | Mr.3 de 1 (1) | 1,1 | 7 de 8 |
| 7 | 19 | Cross Guild (Evento) (6), Mr.3 de 1 (4), Hope (2), Emptee Bluffs Island (1) | 2,1 | 3 de 19 |
| 8 | 8 | Mr.3 de 1 (4), Cross Guild (Evento) (2), Gravity Blade (1), Emptee Bluffs Island (1) | 2,0 | 1 de 8 |
| 9 | 19 | Mr.3 de 4 (8), Cross Guild (Evento) (3), Mr.3 de 1 (2), Mohji (2) | 3,1 | 3 de 19 |
| 10 | 51 | Mr.3 de 4 (7), Mr.3 de 1 (5), Mihawk de 6 (3), Mr.4 & Miss.MerryChristmas (2) | 3,7 | 28 de 51 |

- A tabela conta só as cartas pagas pelo custo; o que entra pela habilidade do Líder não aparece. Por isso os
  turnos de 5 e 6 DON!! aparecem como "sem baixar nada".
- Com 9 DON!! e com 10 DON!!, 3,1 e 3,7 ataques por turno.
- DON!! anexado: 141 no Líder, 46 na Alvida de 9, 25 em Crocodile & Mihawk, 23 no Buggy de 10, 21 no Mihawk de 6.
- **Mr.3 de 4** (descarta a si mesmo: compra 2, e um Personagem de custo 9 ou menos não ataca até o fim do
  próximo turno do oponente): jogado 8 vezes nos turnos de 9 DON!! e ativado 16 vezes; alvos: Zoro EB04-007 (3),
  Alvida de 9 (2), Bonney de 5, Law de 9, Shamrock.
- O que os buscadores pegaram: o **Mr.3 de 1** pegou Mohji (20), Mr.3 de 4 (14), Cross Guild (13), Crocodile &
  Mihawk (13); o **Cross Guild** pegou Crocodile & Mihawk (18), Cabaji (15), Alvida de 9 (13), Buggy de 10 (13).

## Habilidade do Líder

"[Activate: Main] Vire 5 DON!! e descarte 1 carta da mão: jogue da mão um Personagem Cross Guild."

- **Não tem "uma vez por turno"**: com 10 DON!! dá para ativar duas vezes. Foram 90 ativações na amostra.
- **Por turno do registro**: 0 de 27 no T3 e T4; 19 de 19 no T5; 8 de 8 no T6; 17 de 19 no T7; 6 de 8 no T8;
  13 de 18 no T9; 8 de 8 no T10; 11 de 16 no T11.
- **Em 22 das 370 escolhas a resposta foi "nada"**: ativaram e não jogaram Personagem, ou não havia o que
  escolher **(leitura)**.
- O arquivo não separa a carta descartada da carta jogada. A ordem de descarte, da revisão, está em "Descarte".
- A ordem do que baixar está em "Plano de jogo" (revisão): Alvida de 9 antes dos 10 DON!!, o Buggy de 10 com 10.

## Ataque: Vida ou Personagens

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 26 | 6 |
| 4 | 49 | 20 |
| 3 | 78 | 30 |
| 2 | 60 | 15 |
| 1 | 41 | 8 |
| 0 | 21 | 1 |

- No total: 275 ataques no Líder e 80 em Personagens (23% em Personagens).
- Bate em Personagem no meio do jogo: 50 dos 177 ataques com o oponente em 4 ou 3 de Vida (28%).
- Alvos: Stussy de 3 (7), Karoo OP18-004 (6), Pell (5), Luffy de 1 do Law (4), Charlotte Pudding (4), Captain
  John (4), Sweet 3 Generals (4), Zoro & Sogeking (4).
- Atacantes: Líder 126, Alvida de 9 91, Crocodile & Mihawk 65, Buggy de 10 31, Mr.3 de 1 15, Mihawk de 6 15.
- **Alvida de 9**, ao atacar, anula o efeito de um Personagem do oponente no turno: 97 escolhas; as mais comuns
  foram Teach de 8 (9), Kalifa (5), Vivi OP18-011 (5), Sweet 3 Generals (5).
- **Mr.4 & Miss.MerryChristmas** (virando 5 DON!!: manda para o fundo do deck um Personagem de custo 6 ou menos
  e outro de 5 ou menos) e **Gravity Blade** (Evento de 7: dois Personagens de custo 6 ou menos para o fundo
  do deck) são a remoção.

## Counter e bloqueio

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 32 | 3 | 2 | 27 |
| 4 | 47 | 17 | 4 | 26 |
| 3 | 56 | 25 | 9 | 22 |
| 2 | 52 | 18 | 19 | 15 |
| 1 | 33 | 16 | 8 | 9 |
| 0 | 17 | 9 | 5 | 3 |

- **Com 5 de Vida quase não defende** (tomou 27 de 32 ataques). Com 4, Counter em 17 de 47; com 3, 25 de 56.
- **Com 2 de Vida o bloqueio passa o Counter**: 19 bloqueios e 18 Counters em 52 ataques.
- **Por margem pedida**: 1000 em 52% (44 de 84), 2000 em 42% (18 de 43), 3000 em 31% (15 de 48), 4000 em 2 de
  20, 5000 em 2 de 20.
- **Com qual carta**: Mohji 23, Cabaji 18, Buggy de 6 13, Mr.1 13, Mr.3 de 4 12, Alvida de 9 10, Mr.3 de 1 9,
  Alvida de 4 8.
- **O Mihawk de 6 é o bloqueador** (46 dos 54 bloqueios) e **o alvo do oponente**: foi atacado 58 vezes, mais
  do que todos os outros Personagens juntos (42), e protegido com Counter em 24.
- **Proteger Personagem**: 38 de 100 ataques a Personagens levaram Counter. Além do Mihawk: Crocodile & Mihawk
  (8 de 13) e Alvida de 9 (5 de 15).

## Trigger

Cartas da lista média com [Trigger]: Gravity Blade (2), Cross Guild (Evento) (4). Na amostra, a pergunta da
carta da Vida apareceu 95 vezes e a resposta foi "sim" em 11. O arquivo não registra qual carta saiu da
Vida.

## Descarte

- **Líder** (descarta 1 a cada ativação), **Mihawk de 6** (compra 2, descarta 1), **Crocodile & Mihawk** (compra
  2, descarta 1; e descarta 1 para um Cross Guild não sair do campo por efeito) e **Alvida de 4** (compra 3,
  descarta 2): o deck descarta muito, e o arquivo não registra o quê.
- **Emptee Bluffs Island** (Estágio: 2 cartas da mão para o fundo do deck, compra 2): ativado 16 vezes.

O que sai e o que fica (revisão):

- **Nunca descartar a carta que o efeito vai jogar**: indo baixar o Mihawk de 6 ou o Crocodile & Mihawk, eles
  ficam.
- Fora disso, **descartar primeiro as cartas sem Counter**, começando pelas cópias sobrando dessas mesmas cartas.
- **Com 10 DON!!, não descartar o Buggy de 10.**
- **Nunca é ideal descartar uma carta com Counter +2000** (Cabaji, Mohji, Mr.1, Buggy de 6).

## Matchups

Global, fila `LWS1BillionBounty` (vitórias deste Líder; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Spandam OP18-079 | 79% (237) | favorável |
| Ms. All Sunday OP18-041 | 77% (109) | favorável |
| Luffy OP18-022 | 65% (127) | favorável |
| Saint Gunko OP18-060 | 60% (743) | favorável |
| Luffy OP13-001 | 56% (418) | levemente favorável |
| Rocks.D.Xebec OP17-039 | 56% (826) | levemente favorável |
| Espelho | 50% (506) | espelho |
| Enel OP15-058 | 49% (369) | equilibrado |
| Sabo OP13-004 | 44% (203) | levemente desfavorável |
| Law OP14-001 | 43% (263) | desfavorável |
| Nico Robin EB05-010 | 43% (236) | desfavorável |
| Luffy ST10-002 | 41% (512) | desfavorável |
| Franky OP18-021 | 36% (285) | desfavorável |
| Luffy & Ace ST30-001 | 30% (182) | desfavorável |

Nos torneios do pacote (vitórias-derrotas): 5-1 contra Spandam, 4-0 contra Rocks.D.Xebec, 2-2 contra o
espelho, 2-1 contra Luffy ST10-002, 1-2 contra Law, 1-1 contra Lim, 1-1 contra Saint Gunko, 1-1 contra
Edward.Newgate, 2-0 contra Karoo, 1-0 contra Franky.

Como jogar:

- **Luffy & Ace (30%, 182 jogos)**: depende do **Buggy de 7** (P-084), que impede de atacar os Personagens de custo
  3 e 4, como o Luffy que revela Eventos. A **Gravity Blade** é muito importante. Fora isso, é achar Alvidas e
  Mihawks suficientes para aguentar os ataques frequentes e retomar o campo com as anulações de efeito, a Gravity
  Blade e o Buggy de 10 (revisão). Na amostra não há jogo contra ele.
- **Franky (36%, 285 jogos)**: o Franky depende de achar o Luffy que descansa DON!! na curva perfeita, o que anula
  a habilidade do nosso Líder e atrasa o jogo. **Manter a Alvida de 4 na mão** para esse caso e **guardar as
  Gravity Blade** para tirar do campo o Franky de 6 e o que ele baixar (revisão). 1-0 na amostra.

As notas abaixo são **(leitura)**: a revisão não as comentou.

- **Spandam (79%, 237 jogos)**: o melhor confronto; 5-1 na amostra.
- **Ms. All Sunday (77%), Luffy OP18-022 (65%), Gunko (60%, 743 jogos)**: favoráveis.
- **Xebec (56%, 826 jogos)**: o confronto mais jogado, levemente favorável; 4-0 na amostra.
- **Luffy ST10-002 (41%, 512 jogos)**: desfavorável no global; 2-1 na amostra.
- **Law (43%)**: desfavorável; 1-2 na amostra. O guia do Law registra que contra o Buggy o Law corre na Vida.
- **Espelho**: 506 jogos no global; 2-2 na amostra.

## Revisão

Respostas do dono do projeto em 07/12/2026 aos pontos deixados em aberto no rascunho:

1. **Ordem do Líder**: antes dos 10 DON!!, a Alvida de 9, e com ela o Mihawk de 6 (de preferência) ou o Crocodile
   & Mihawk; sem a Alvida de 9, o Crocodile & Mihawk com a Alvida de 4. Com 10 DON!!, o Buggy de 10; contra 2
   cartas importantes, o Líder 2 vezes para 2 Buggy. Nunca a Alvida e depois o Líder.
2. **Descarte**: nunca a carta que o efeito vai jogar; primeiro as cartas sem Counter, a começar pelas cópias
   sobrando; com 10 DON!!, nunca o Buggy de 10; nunca é ideal descartar Counter +2000.
3. **Buggy de 10**: só com a condição dos 5 Personagens de custo 5 ou mais; não vale baixar só pela remoção.
4. **Mulligan**: procurar as cartas-chave, Alvida, Mihawk e Crocodile. A resposta não diz qual Alvida, nem quais
   mãos se trocam.
5. **Lista**: a média é a lista de referência; a Gravity Blade é essencial. Por gosto, o dono do projeto jogaria
   sem Hope, com 2 Emptee Bluffs Island e com o Borsalino de 6 no lugar do Buggy de 6 (a lista publicada é a
   média).
6. **Quem começa**: começar sempre que possível.
7. **Matchups**: como jogar contra Luffy & Ace (Buggy de 7, Gravity Blade, Alvidas e Mihawks) e contra o Franky
   (Alvida de 4 na mão, Gravity Blade guardada). As outras notas não foram comentadas e seguem como leitura do
   rascunho.

O que os dados ainda não medem: quais cartas estavam na mão no mulligan, qual carta foi descartada a cada
ativação do Líder e qual carta saiu da Vida.
