# Buggy Azul (OP09): a lista e como jogar

**O Buggy quer baixar corpos grandes pela habilidade do Líder, que joga da mão um Personagem Cross Guild.** O Líder
vira 5 DON!! e descarta 1 carta para jogar o Personagem, de qualquer custo, e do turno de 5 DON!! em diante ativa em
todo turno: a Alvida de 9 fecha o turno, puxa o Mihawk de 6 ou o Crocodile & Mihawk, e depois dela não entra mais
Personagem. Com 10 DON!!, a carta mais importante é o Buggy de 10, que manda um Personagem do oponente para o fundo
do deck e só fica com o campo cheio.

> **Rascunho para revisão (14/12/2026).** Pesquisa externa em cima do guia revisado em 07/12/2026. A pergunta: o que
> os guias, vídeos, listas de torneio, fóruns e estatísticas de fora acrescentam ao que os nossos torneios mostraram?
> Foram lidas 20 fontes: um vídeo-guia longo e dois vídeos de lista em inglês, duas finais de Championship comentadas
> (Osaka e Tóquio), um vídeo e um artigo escritos do lado do oponente, dois vídeos e dois artigos japoneses (os dois
> artigos do formato anterior), uma lista vencedora de loja no Japão, as listas do Regional de Alicante, cinco sites
> de estatística e listas (um deles só pelo trecho da busca) e dois tópicos de fórum; a tabela está em "Fontes
> externas", no fim. Como ler as marcas: **(revisão)** é decisão sua de 07/12 e continua valendo como regra;
> **(externo: SIGLA)** é ponto que veio de fora, com a sigla da fonte; **(pelo texto da carta)** é dedução conferida no
> texto da carta, sem jogo por trás; **(ponto a conferir)** é onde uma fonte de fora discorda da revisão ou propõe
> regra nova, e a regra da revisão fica até você decidir; **(leitura)** continua sendo interpretação do rascunho de
> 04/12 que a revisão não comentou. Os números sem marca são os dos nossos torneios (pacote `2026-12-04`: 29 jogos,
> 20 vitórias, de 6 jogadores, em 27 partidas gravadas no Semanal NovaEraTCG #01, no Torneiozinho de teste, no
> TORNEIO GUMGUM FIGHT: CAÇADA À RECOMPENSA e no Semanal Stop 27/11/2026); os matchups vêm do TCG Matchmaking, fila
> `LWS1BillionBounty`. Todo número de fora leva a fonte e a amostra. Nenhuma fonte de fora foi jogada por nós, e
> nenhuma é de jogador com resultado presencial falando do próprio deck: são listas de torneio, finais comentadas,
> guias de simulador e estatísticas. A síntese por capítulo e por confronto e as notas de cada fonte estão em
> `docs/pesquisa-externa/op09-buggy/`. A lista (`op09-buggy.json`) e o perfil do bot (`op09-buggy.profile.json`)
> **não mudam** com este rascunho; só mudam depois da sua revisão. As oito perguntas cobrem as divergências que mais
> mexem no texto; os outros trechos marcados **(ponto a conferir)** podem ser respondidos no campo de observações.

## Versão curta

- Comece sempre que possível: quem ganhou a escolha começou nas 17 vezes, e o deck fez 15-5 começando. As fontes
  abrem uma exceção contra o Franky (ponto a conferir).
- O mulligan procura as cartas-chave: Alvida, Mihawk e Crocodile, com a Alvida de 9 acima das outras. Na amostra,
  ficou a mão de corpos grandes e saiu a mão cheia de cartas de custo 4.
- Do turno de 5 DON!! em diante, ative o Líder em todo turno: a Alvida de 9, e com o efeito dela o Mihawk de 6 ou o
  Crocodile & Mihawk. Depois da Alvida de 9 não entra mais Personagem: nunca a Alvida de 9 e depois o Líder.
- Descarte primeiro as cartas sem Counter. Nunca a carta que o efeito vai jogar, e nunca é ideal descartar um
  Counter +2000.
- Com 5 de Vida o deck quase não defende; com 2, o bloqueio passa o Counter, e o bloqueador é o Mihawk de 6.
- Com 10 DON!!, o Buggy de 10, só com 5 Personagens de custo 5 ou mais; contra 2 cartas importantes, o Líder 2
  vezes para 2 Buggy de 10.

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
  Guild (Evento) (4), Cabaji (4), Crocodile & Mihawk (4), Mohji (4), Mihawk de 6 (3,8), Mr.3 de 4 (3,76). As
  listas de torneio de fora têm o mesmo núcleo (externo: OPTCG-ALI, TCGP, ANNIN, JP-FUKU, BOUNTY).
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
  Counter) e o Borsalino de 6 no lugar do Buggy de 6. A média já não tem Hope e já tem 2 Emptee Bluffs Island.
- **O Borsalino de 6 é o Borsalino ST33-004**: é o único Borsalino de custo 6 da nossa base. Azul, 6000, Counter
  +2000, [Blocker], e na mão custa 3 a menos no turno em que uma carta da sua mão foi descartada por efeito (pelo
  texto da carta). O descarte do Mihawk de 6, do Crocodile & Mihawk e da Alvida de 4 é efeito; um artigo japonês diz
  que o descarte do Líder também conta, mas ele é custo da habilidade (externo: JP-TRADE) (ponto a conferir). Não é
  Cross Guild: o Líder e o Evento Cross Guild não o pegam (pelo texto da carta; externo: JP-TRADE). Está com 4 cópias
  na campeã de uma ChinoizeCup online e na vencedora de uma loja no Japão (4-0, 23 jogadores), e numa campeã de
  Flagship, sem a contagem (externo: TCGP, JP-FUKU, JP-KAIHEI). Quem o propõe em vídeo o põe no lugar da
  **Alvida de 4**, não do Buggy de 6: "fica barato porque você descarta com o Líder de qualquer jeito" (externo:
  CAPT) (ponto a conferir).
- **Emptee Bluffs Island**: as fontes confirmam a preferência da revisão. É a primeira troca para quem não acha a
  Alvida de 9 e o primeiro candidato de uma lista japonesa (externo: ACRE, JP-OPCK); a lista do 3º lugar do Regional
  de Alicante usa 4 (externo: OPTCG-ALI).
- **Gravity Blade e Hope**: a revisão quer a Gravity Blade e não quer o Hope. As listas de torneio se dividem: a
  campeã do BCGFest Japan (12-1) tem 2 Gravity Blade e a vencedora de loja tem 1 (externo: ANNIN, JP-FUKU); a do 3º de
  Alicante não tem Gravity Blade nem Mr.4 e usa 2 Hope (externo: OPTCG-ALI); um vídeo é contra a Gravity Blade ("se a
  curva sai, não precisa") e usa 4 Hope para "tomar as primeiras Vidas de graça" (externo: DEMK, CAPT) (ponto a
  conferir).

**Variantes de fora** (listas de torneio; a nossa continua a de referência):

- **Pacote do Buggy de 4 (ST25-004)**: 4 Buggy de 4 e 2 Mohji & Cabaji (OP16-051), com I Pray For Your Success.
  (OP18-059). Está na campeã do BCGFest Japan (29/11, 12-1), na do top 8 de Alicante, na campeã da ChinoizeCup e na
  vencedora da final do CS de Osaka (externo: ANNIN, OPTCG-ALI, TCGP, CDK-OSAKA). O Buggy de 4 descarta 1 carta e a
  si mesmo e joga um Cross Guild de custo 6 ou menos (pelo texto da carta): com 4 DON!!, um Mihawk de 6 ou um Mohji &
  Cabaji de 7000, o que conserta o começo em segundo e o espelho (externo: ACRE, CAPT, JP-OPCK, CDK-OSAKA). Saem
  Mr.1, Alvida de 4, Buggy de 6 e Emptee Bluffs Island.
- **Campeã do BCGFest Japan (12-1)**: 4 Mr.3 de 1, 4 Smoker (ST33-003), 4 Cabaji, 4 Buggy de 4, 4 Mohji, 4 Mr.3 de
  4, 4 Mihawk de 6, 2 Mohji & Cabaji, 4 Crocodile & Mihawk, 4 Alvida de 9, 4 Buggy de 10, 2 I Pray For Your
  Success., 4 Cross Guild, 2 Gravity Blade (externo: ANNIN). Um guia em vídeo a chama de campeã de Osaka e diz: "se
  o seu local é cheio de Personagens pequenos que abrem a mesa, tente esta" (externo: ACRE).
- **Top 8 de Alicante**: a mesma base com 2 Mr.4, 2 Mr.7 & Miss.Father'sDay (OP18-053), 2 Miss Buckingham Stussy
  (OP17-054), 1 Buggy de 7 e 3 Buggy de 10, no lugar dos Smoker, da Gravity Blade e de 1 Buggy de 10 (externo:
  OPTCG-ALI, ACRE).
- **3º de Alicante**: a nossa base sem Mr.4, Buggy de 7 e Gravity Blade, com 4 Emptee Bluffs Island, 3 The
  Prisoners Are Rioting!! (OP16-058) e 2 Hope, e 1 Mr.1 (externo: OPTCG-ALI).

**Tech por confronto** (cartas de fora da lista que as fontes usam, conferidas no texto da carta):

| Carta | Número | Para quê | Contra quem | Quem indica |
|---|---|---|---|---|
| Buggy de 4 | ST25-004 | Com 4 DON!!, descarta 1 e a si mesmo e joga um Cross Guild de custo 6 ou menos | Em segundo e no espelho | ACRE, CAPT, JP-OPCK, CDK-OSAKA; listas ANNIN, OPTCG-ALI, TCGP |
| Mohji & Cabaji | OP16-051 | 7000 de custo 6 para a Alvida de 9 ou o Buggy de 4 baixarem; compra 2 com 5 cartas ou menos na mão | Geral, com o Buggy de 4 | ACRE, JP-CRAZY; listas ANNIN, OPTCG-ALI, TCGP |
| Borsalino de 6 | ST33-004 | [Blocker] de 6000 com Counter +2000, 3 mais barato no turno de um descarte por efeito | Geral; no lugar da Alvida de 4 | CAPT, JP-TRADE; listas TCGP, JP-FUKU, JP-KAIHEI |
| I Pray For Your Success. | OP18-059 | Evento de 0: na Main, compra 2 descartando um Baroque Works; no Counter, +3000 descartando 1 | Geral: achar a Alvida de 9 | JP-OPCK ("de 2 a 4 obrigatórios"), JP-CRAZY; listas ANNIN, OPTCG-ALI |
| Smoker | ST33-003 | Descarta 1: manda ao fundo do deck até 2 Personagens de custo 2 ou menos | Decks de muitos Personagens pequenos | ACRE; lista ANNIN; CDK-OSAKA |
| Miss Buckingham Stussy | OP17-054 | Trava de ataque: ao entrar, um custo base 6 ou menos; virando 3 DON!! e ela, qualquer custo | Espelho (trava a Alvida de 9); trava de 10 DON!! | ACRE; lista OPTCG-ALI |
| Mr.7 & Miss.Father'sDay | OP18-053 | Counter +2000; arruma as 3 cartas do topo | Geral | ACRE; lista OPTCG-ALI |
| The Prisoners Are Rioting!! | OP16-058 | [Counter] +4000 a um [Buggy], o Líder incluído | Quem desiste da mesa e bate no Líder | DEMK, RED-2; lista OPTCG-ALI (3) |
| Crocodile de 7 | OP09-046 | Joga um Cross Guild ou Baroque Works de custo 5 ou menos | Geral (mais um corpo pelo Líder) | JP-TRADE; lista JP-FUKU (3) |
| Alvida | OP12-042 | Custo 4; ao entrar, manda ao fundo um Personagem de custo base 1 ou menos | Decks de Personagem de custo 1 ("como o Enel", sem dizer qual) | JP-OPCK |
| Boa Hancock | EB05-028 | Com 9 cartas ou mais na mão do oponente, ele descarta 4 | Espelho em segundo | DEMK, CAPT |

## Começo de jogo: a busca e a mão de corpos grandes

**Comece sempre que possível** (revisão). Começando o deck fez 15-5; em segundo, 5-4. Quem ganhou a escolha começou
nas 17 vezes. O pacote não traz o global separado por quem começa, mas aqui o resultado e a escolha dos jogadores
apontam para o mesmo lado. As fontes de fora concordam: no simulador, 56% começando e 45% em segundo em mais de
69.000 jogos (externo: ACRE); 58,1% e 45,2% na última semana, sem amostra (externo: FLOSS); 60,7% e 46,4% num
relatório japonês de 19/11, só pelo trecho (externo: JP-LGP). No espelho, 65% a 66% para quem começa (externo: ACRE,
CDK-OSAKA, sem amostra).

> **Contra o Franky, em segundo?** Dois relatos dizem que contra o Franky se vai em segundo: o Luffy PRB02-005 dele,
> com o Líder multicolor e você com 7 DON!! ou menos, faz você virar 1 DON!! ativo no começo da sua Main seguinte
> (pelo texto da carta). Começando, isso cai no turno de 5 DON!!, e o Líder não ativa. No simulador, 44% em segundo
> e 33% começando (externo: ACRE, sem amostra); "muitos jogadores de Buggy passaram a escolher ir em segundo", e na
> final do CS de Tóquio o Buggy foi em segundo (externo: ATRO-TOKYO). A regra da revisão é começar sempre (ponto a
> conferir).

**No mulligan, procure sempre as cartas-chave do deck: Alvida, Mihawk e Crocodile** (revisão).

- **Quais cartas**: o perfil do bot lê como a Alvida de 9, o Mihawk de 6 e o Crocodile & Mihawk (os corpos que o
  Líder baixa no turno de 5 DON!!) e troca a mão sem nenhum deles **(leitura)**: a resposta não diz se a Alvida de 4
  também segura a mão.
- **As fontes pesam a Alvida de 9 acima das outras**: "a pergunta é: esta mão põe a Alvida em campo com 5 DON!! (6
  em segundo)?" (externo: ACRE). Fica a mão com a Alvida de 9; fica também a mão sem ela, com 2 buscadores (Mr.3 de
  1 ou o Evento Cross Guild) e um corpo para ela baixar. Sai a mão com 2 Buggy de 10 e nenhuma Alvida, e a mão com 1
  buscador e nenhuma Alvida: "um Mr.3 vê 4 cartas; o mulligan vê 5" (externo: ACRE, CAPT). Um artigo japonês troca a
  mão sem Alvida de 9, sem Crocodile & Mihawk e sem buscador de custo 1 (externo: JP-TRADE). "Dois turnos sem Alvida
  é sentença de morte" (externo: CDK-OSAKA, JP-OPCK) (ponto a conferir: a revisão não disse quais mãos se trocam).
- **Na amostra, mantiveram mão com corpos grandes (o que o Líder baixa) e trocaram mão cheia de cartas de custo 4.**
  As mãos mantidas tinham, em média, 2,2 cartas de custo 5 ou mais e 1,2 de custo 4; as trocadas, 0,9 e 2,5.
- **Quanto trocaram**: a mão foi trocada em 13 dos 29 jogos (o campeão do Torneiozinho, em nenhum dos 4); quem
  manteve venceu 11 de 16, quem trocou venceu 9 de 13.

Os turnos de 3 DON!! são de busca, e o Líder ainda não ativa (0 de 27 no T3 e T4 do registro). As fontes dizem o
mesmo: os primeiros turnos são para achar a Alvida de 9 (externo: ACRE, JP-CRAZY, JP-TRADE, DEMK).

- **Cross Guild** (Evento) saiu em 10 dos 19 turnos de 3 DON!!. Ele pegou Crocodile & Mihawk (18), Cabaji (15),
  Alvida de 9 (13) e Buggy de 10 (13).
- **Mr.3 de 1** saiu em 8 de 19. Ele pegou Mohji (20), Mr.3 de 4 (14), Cross Guild (13) e Crocodile & Mihawk (13).
  O texto da carta exclui "Mr.3(Galdino)": o Mr.3 de 1 não pode pegar o Mr.3 de 4 (pelo texto da carta; externo:
  ACRE). A contagem de 14 não bate com a carta; vale conferir o que o arquivo grava nessa escolha.
- **Com a Alvida de 9 já na mão e 3 DON!!**: os 3 DON!! no Líder e ataque de 8000 (externo: ACRE, JP-TRADE).
- **Em segundo, com 4 DON!!**: a Alvida de 4 (compra 3, descarta 2) é "boa no turno 2 em segundo" (externo:
  JP-CRAZY, JP-TRADE). Nas listas com o Buggy de 4, ele joga o Mihawk de 6 ou o Mohji & Cabaji (externo: ACRE,
  JP-TRADE, CDK-OSAKA).

## Meio de jogo: o Líder baixa a Alvida de 9

O Líder tem 5000 de poder e 5 de Vida, e a habilidade dele faz o deck andar: "[Activate: Main] Vire 5 DON!! e
descarte 1 carta da mão: jogue da mão um Personagem Cross Guild." O Personagem pode ter qualquer custo. A habilidade
vira os DON!!, não o Líder: no mesmo turno ele ainda ataca (pelo texto da carta; externo: JP-KAIHEI).

**Do turno de 5 DON!! em diante, ative o Líder em todo turno**: 19 de 19 no T5 do registro, 8 de 8 no T6, 17 de 19
no T7. Nos 19 turnos de 5 DON!!, nenhuma carta foi paga pelo custo: os 5 DON!! foram para o Líder. "Sem gastar mão,
5 DON!! põem 15 de custo em campo": Líder, Alvida de 9 (compra 2) e Mihawk de 6 (compra 2, descarta 1), e a mão fica
do mesmo tamanho (externo: JP-CRAZY, ACRE).

A ordem do que o Líder baixa (revisão):

- **Antes dos 10 DON!!, a Alvida de 9 é a prioridade.** Com o efeito dela o ideal é baixar o **Mihawk de 6** ou o
  **Crocodile & Mihawk**; com os dois na mão, o Mihawk de 6.
- **Sem a Alvida de 9**, o Líder baixa o Crocodile & Mihawk, que traz a Alvida de 4 junto. As fontes concordam: pagar
  5 DON!! pelo Líder para baixar só o Mihawk de 6 "é a jogada de 5 DON!! mais fraca, onde mais importa" (externo:
  CDK-OSAKA, JP-OPCK, BOUNTY).

> **Nunca a Alvida de 9 e depois o Líder.** Depois da Alvida de 9, não se joga Personagem no turno, e a ativação do
> Líder se perde (revisão). As fontes dizem o mesmo e estendem: **Personagens primeiro, Alvida por último**. Os
> Mr.3 de 1 e de 4 entram antes dela; depois dela ainda dá para jogar Evento, atacar, ativar o Mr.3 de 4 e usar
> Counter (externo: ACRE, CAPT, BOUNTY, JP-TRADE).

- **Mihawk de 6 ou Crocodile & Mihawk com a Alvida**: as fontes põem uma condição que a revisão não citou. O Mihawk
  de 6 é o padrão; contra deck de remoção, o Crocodile & Mihawk, pela proteção (externo: ACRE, DEMK, JP-OPCK).
  Contra o Xebec, o Crocodile & Mihawk primeiro, porque a Stussy dele só trava custo base 6 ou menos (externo: DEMK).
  E "se tiver um dos dois, já basta": não deixe de baixar a Alvida esperando a combinação ideal (externo: JP-OPCK)
  (ponto a conferir).
- **Queira 2 Alvidas, uma no turno de 5 DON!! e outra no de 7**: "abrindo com 2 Alvidas no 5 e no 7, você não perde"
  (externo: DEMK, ACRE, JP-CRAZY). No turno de 7, a outra opção é o Mr.4 para limpar a mesa (externo: JP-CRAZY).

Os corpos puxam outros:

- **Alvida de 9** joga um Cross Guild de custo 8 ou menos.
- **Crocodile & Mihawk** (custo 8) joga um Cross Guild de custo 4 ou menos. **Baixado pela Alvida de 9, ele só
  compra 2 e descarta 1**: a parte que joga o custo 4 é barrada (pelo texto da carta; externo: ACRE, JP-TRADE,
  JP-TAKO). Um guia conta que um juiz barrou essa jogada num regional (externo: ACRE).
- **Buggy de 7** joga um Cross Guild de custo 6 ou menos.

O que entra pelo Líder, nas 370 escolhas feitas depois de ativar (elas misturam a carta jogada e a descartada, que o
arquivo não separa): Mihawk de 6 (60), Alvida de 9 (59), Crocodile & Mihawk (49) e Buggy de 10 (41). Em 22 das 370
escolhas a resposta foi "nada": ativaram e não jogaram Personagem, ou não havia o que escolher **(leitura)**.

O DON!! anexado foi para o Líder (141), a Alvida de 9 (46), o Crocodile & Mihawk (25), o Buggy de 10 (23) e o
Mihawk de 6 (21).

## Fim de jogo: o Buggy de 10 com o campo cheio

**Com 10 DON!!, o Buggy de 10 é o mais importante** (revisão). Ele tem 12000, manda um Personagem do oponente para o
fundo do deck e volta ele mesmo para o fundo se você não tiver 5 Personagens de custo 5 ou mais. O próprio Buggy de
10 conta: bastam 4 outros (pelo texto da carta; externo: ACRE, JP-OPCK). Cabaji, Mohji e Alvida de 4 contam como
custo 5 só com 2 Personagens de **custo base** 5 ou mais; dois de custo 4 não contam um para o outro (pelo texto da
carta; externo: JP-TRADE).

> **Buggy de 10 só com a condição cumprida.** Não vale baixar só pela remoção (revisão). O deck precisa estar sempre
> com o campo cheio, e baixar o Buggy de 10 sem a condição desperdiça uma ativação do Líder que serviria para
> cumpri-la. Três fontes abrem a exceção da emergência: vale baixá-lo só para tirar um Personagem, voltando ele para
> o fundo, decidindo pela mão (externo: ACRE, JP-TRADE, BOUNTY) (ponto a conferir).

- **O Líder não tem "uma vez por turno"**: com 10 DON!! dá para ativar duas vezes. Foram 90 ativações na amostra.
- **Com 2 cartas importantes no campo do oponente**, ative o Líder 2 vezes para baixar 2 Buggy de 10 (revisão).
- **Com 10 DON!! e a mesa ainda curta**, um guia ativa o Líder 2 vezes para montar: primeiro o Crocodile & Mihawk
  (que joga Mohji, Cabaji ou Alvida de 4), depois a Alvida de 9, que joga mais um 7000: "três 7000 e um de custo 4
  num turno; nunca o contrário" (externo: ACRE).
- **Mr.3 de 4** descarta a si mesmo: compra 2, e um Personagem de custo 9 ou menos não ataca até o fim do próximo
  turno do oponente. Foi jogado 8 vezes nos turnos de 9 DON!! e ativado 16 vezes; os alvos foram Zoro EB04-007 (3),
  Alvida de 9 (2), Bonney de 5, Law de 9 e Shamrock.
- **9 DON!!: Mr.3 de 4 trava um atacante, o Líder baixa o Buggy de 10 e tira o outro.** "Você vai ver isso quase
  todo jogo de Buggy que começa" (externo: CAPT, ACRE, DEMK, JP-OPCK).
- **No fim, com pouca mão**, 2 Mr.3 de 4 em campo e ative os dois para comprar 4 (externo: CAPT).
- **Contra o Líder Marshall.D.Teach (OP09-081)**, que anula os [On Play] do oponente até o fim do próximo turno dele,
  o Buggy de 10 fica em campo mesmo sem os 5, porque a parte que o mandaria ao fundo também é anulada (pelo texto da
  carta; externo: ACRE). O guia diz "o Teach preto"; a nota dá o P-100, mas esse anula só ao atacar, no turno dele.
- **Ataques por turno**: 3,1 com 9 DON!! e 3,7 com 10 DON!!.

## Plano de turnos para treinar

1. **3 DON!!: busque.** Cross Guild (Evento) ou Mr.3 de 1. O Líder ainda não ativa. Com a Alvida de 9 já na mão, os
   3 DON!! no Líder e ataque de 8000 (externo: ACRE, JP-TRADE).
2. **4 DON!!: Alvida de 4 ou um Mr.3.** A Alvida de 4 compra 3 e descarta 2. Também saíram o Mr.3 de 1, o Mr.3 de 4
   e o Cabaji. No espelho em segundo, o Mr.3 de 4 fica em pé para travar uma Alvida no turno seguinte (externo:
   JP-CRAZY).
3. **5 DON!!: o Líder baixa a Alvida de 9.** Os 5 DON!! vão para o Líder, e nenhuma carta é paga pelo custo. Com o
   efeito da Alvida de 9, baixe o Mihawk de 6 ou o Crocodile & Mihawk. Sem ela, o Líder baixa o Crocodile & Mihawk,
   que traz a Alvida de 4 junto.
4. **7 DON!!: o Líder de novo.** A mesma ordem do turno de 5 DON!!, e o resto do DON!! busca: Cross Guild (Evento)
   ou Mr.3 de 1. O turno chega a 2,1 ataques. As fontes deixam a mesa em pé neste turno (ponto a conferir; ver
   "Ataque").
5. **9 DON!!: o Líder e o Mr.3 de 4.** O Mr.3 de 4 compra 2 e impede um Personagem de custo 9 ou menos de atacar; o
   Líder baixa o Buggy de 10, que tira o outro (externo: ACRE, CAPT, DEMK).
6. **10 DON!!: Buggy de 10.** Só com 5 Personagens de custo 5 ou mais em campo. Contra 2 cartas importantes do
   oponente, o Líder 2 vezes para 2 Buggy de 10.

## Ataque: Vida ou Personagens

A maior parte dos ataques vai no Líder: 275 ataques no Líder e 80 em Personagens (23% em Personagens). Bate em
Personagem no meio do jogo: 50 dos 177 ataques com o oponente em 4 ou 3 de Vida (28%).

> **Deixar a mesa em pé até o Buggy de 10?** Várias fontes não atacam com os Personagens nos turnos de 5 e 7 DON!!:
> deixados em pé, eles não viram alvo, e no turno de 9 ou 10 DON!! os 4 corpos seguram o Buggy de 10; depois, a mesa
> toda ataca de uma vez (externo: DEMK, JP-TRADE, JP-TAKO, JP-CRAZY contra o Xebec). Um guia registra as duas escolas
> sem escolher: firmar a mesa, ou atacar logo com os 7000 (externo: ACRE). Do lado do oponente, o conselho é forçar o
> Buggy a atacar com os Personagens (externo: RED-1). Na amostra, o turno de 7 DON!! teve 2,1 ataques, e os
> atacantes mais usados depois do Líder foram a Alvida de 9 (91) e o Crocodile & Mihawk (65) (ponto a conferir).

- **Alvida de 9**, ao atacar, anula o efeito de um Personagem do oponente no turno: 97 escolhas; as mais comuns
  foram Teach de 8 (9), Kalifa (5), Vivi OP18-011 (5), Sweet 3 Generals (5). **Ela ataca primeiro** e anula o
  Blocker, a carta que dá poder ao Líder dele ou a que protege a mesa; depois ataca o resto (externo: ACRE, JP-CRAZY,
  DEMK). Antes de atacar com ela, decida se vai protegê-la: virada, ela é o alvo do oponente no turno seguinte
  (externo: ACRE).
- **Anule antes de dar K.O.**: um Personagem anulado que sofre K.O. no mesmo turno não ativa o [On K.O.] (externo:
  ACRE).
- **Fundo do deck vale mais que K.O.** contra quem joga do lixo ou ganha com K.O.: o Saint Shamrock (OP18-119) da
  Gunko volta do lixo, e o Líder da Robin (EB05-010) ganha Vida quando um Personagem dela sofre K.O. (pelo texto da
  carta; externo: ACRE, JP-KAIHEI).
- **Mr.4 & Miss.MerryChristmas** (virando 5 DON!!: manda para o fundo do deck um Personagem de custo 6 ou menos e
  outro de 5 ou menos) e **Gravity Blade** (Evento de 7: dois Personagens de custo 6 ou menos para o fundo do deck)
  são a remoção.
- **Contra Líder de 5000 que defende bem, ataque com 8000 ou mais**, e conte os Counters que já foram para o lixo
  dele (externo: ACRE).
- **Alvos que apareceram**: Stussy de 3 (7), Karoo OP18-004 (6), Pell (5), Luffy de 1 do Law (4), Charlotte Pudding
  (4), Captain John (4), Sweet 3 Generals (4), Zoro & Sogeking (4).

## Defesa: Counter, bloqueio e Trigger

**Com 5 de Vida o deck quase não defende** (tomou 27 de 32 ataques). Com 4, Counter em 17 de 47; com 3, 25 de 56.
**Com 2 de Vida o bloqueio passa o Counter**: 19 bloqueios e 18 Counters em 52 ataques. As fontes ensinam o mesmo:
"em geral dá para tomar com segurança as 2 ou 3 primeiras Vidas"; guarde os +2000 para quando o oponente bater
grande (externo: ACRE, CAPT, DEMK). Mas com muito Counter na mão, use: "não adianta acabar o jogo com 12 cartas na
mão e perder" (externo: ACRE).

- **O Mihawk de 6 é o bloqueador** (46 dos 54 bloqueios) e **o alvo do oponente**: foi atacado 58 vezes, mais do
  que todos os outros Personagens juntos (42), e protegido com Counter em 24. As fontes avisam: o oponente ataca o
  Mihawk de propósito para tirar o corpo, e não vale gastar Blocker e mais um +2000 para salvar um Personagem que
  você repõe no turno seguinte (externo: DEMK, ACRE).
- **Cabaji e Mohji** (custo 4, Counter +2000) ganham [Blocker] com 2 Personagens de custo base 5 ou mais em campo;
  na amostra serviram quase só de Counter (41 usos, contra 6 bloqueios). "Se você está baixando eles com 5 ou 7
  DON!!, já perdeu" (externo: DEMK).
- **Crocodile & Mihawk** salva da remoção por efeito qualquer Personagem Cross Guild seu, por 1 carta da mão, uma
  vez por turno por cópia. Não salva de K.O. em combate (pelo texto da carta; externo: ACRE, JP-KAIHEI, JP-TAKO).
  Gaste a proteção só no Personagem cuja saída deixaria menos de 4 de custo 5 para o turno seguinte (externo:
  JP-TAKO).
- **Quanto pagar**: defenderam 44 de 84 ataques que pediam 1000, 18 de 43 dos que pediam 2000 e 15 de 48 dos que
  pediam 3000; dos que pediam 4000 e dos que pediam 5000, 2 de 20 cada.
- **Com qual carta**: Mohji 23, Cabaji 18, Buggy de 6 13, Mr.1 13, Mr.3 de 4 12, Alvida de 9 10, Mr.3 de 1 9, Alvida
  de 4 8.
- **Proteger Personagem**: 38 de 100 ataques a Personagens levaram Counter. Além do Mihawk de 6: Crocodile & Mihawk
  (8 de 13) e Alvida de 9 (5 de 15).
- **Contra a Boa Hancock (EB05-028) do oponente**, que faz descartar 4 quem tem 9 cartas ou mais, fique abaixo de 9
  cartas na mão, mesmo que isso custe um Counter (externo: CAPT, DEMK).
- **Trigger**: as cartas da lista média com [Trigger] são Gravity Blade (2) e Cross Guild (Evento) (4). Na amostra,
  a pergunta da carta da Vida apareceu 95 vezes e a resposta foi "sim" em 11. O arquivo não registra qual carta saiu
  da Vida. Nas listas com Hope, o [Trigger] dele e o do Evento Cross Guild são busca de graça na Vida (externo: DEMK,
  CAPT).

## Detalhes que decidem

O deck descarta muito, e o arquivo não registra o quê:

- **Líder**: descarta 1 a cada ativação. O descarte faz parte do custo; não esqueça (externo: ACRE).
- **Mihawk de 6**: compra 2, descarta 1.
- **Crocodile & Mihawk**: compra 2, descarta 1; e descarta 1 para um Cross Guild não sair do campo por efeito.
- **Alvida de 4**: compra 3, descarta 2.
- **Emptee Bluffs Island** (Estágio: 2 cartas da mão para o fundo do deck, compra 2): ativado 16 vezes.

O que sai e o que fica (revisão):

> **Nunca descarte a carta que o efeito vai jogar.** Indo baixar o Mihawk de 6 ou o Crocodile & Mihawk, eles ficam.

- **Fora disso, descarte primeiro as cartas sem Counter**, começando pelas cópias sobrando dessas mesmas cartas. As
  fontes descartam a carta travada: um Buggy de 10 sobrando, um Evento, o Buggy de 7 (externo: ACRE). Na final do CS
  de Tóquio, contra o Franky, o Buggy descartou um Buggy de 10 com 6 DON!! para guardar Counter (externo: ATRO-TOKYO).
- **Com 10 DON!!, não descarte o Buggy de 10.**
- **Nunca é ideal descartar uma carta com Counter +2000** (Cabaji, Mohji, Mr.1, Buggy de 6).
- **O que o Emptee Bluffs Island manda para o fundo**: a revisão diz que o Estágio filtra as cartas sem Counter. Um
  vídeo faz o contrário no começo do jogo: manda para o fundo os Counters ("você vai dar a volta no deck e
  reencontrá-los"), deixa os descartes do Líder e dos efeitos para as cartas travadas e, com a mão boa, nem usa o
  Estágio (externo: CAPT) (ponto a conferir).

Regras e erros comuns:

- **O Líder só joga Cross Guild**: não joga Mr.3 de 4, Mr.4, Borsalino de 6, Mr.7 nem Stussy. O Evento Cross Guild
  também não acha o Mr.3 de 4 (pelo texto da carta; externo: ACRE, JP-TRADE).
- **I Pray For Your Success.** (nas listas que usam) só descarta carta de tipo Baroque Works na parte [Main]: não a
  Alvida, o Mihawk, o Cabaji, o Mohji nem o Buggy de 10 (pelo texto da carta; externo: ACRE).
- **O Buggy de 7 trava todos os Personagens de custo 3 ou 4**, inclusive os seus; Cabaji, Mohji e Alvida de 4 só
  escapam quando ganham +1 de custo (pelo texto da carta; externo: ACRE, JP-TRADE). "Na maior parte do tempo você só
  vai descartá-lo para pagar o Líder" (externo: ACRE).
- **"Se você joga na ordem certa, o deck quase se joga sozinho"** (externo: ACRE).

## Confrontos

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

Números de fora: o guia em vídeo mais completo dá, do simulador e sem amostra por confronto, Gunko 60%, Xebec 50%,
espelho 50%, Luffy ST10-002 40% e Spandam 69%, e o Franky como o pior (externo: ACRE). Um relatório de 481 partidas
de torneio dá 36% contra o Franky e o Gunko como o melhor confronto da semana, 62% (externo: SJ, sem amostra por
confronto). Em torneio, na semana de 23 a 30/11, o Buggy fez 16-10 contra o Xebec e 10-8 contra a Gunko (externo:
ANNIN). Nas copas online de novembro, melhor de 1: 10-1 contra Spandam, 25-19 contra Xebec, 0-9 contra Franky e 1-8
contra Luffy & Ace (externo: BOUNTY; ANNIN cita os mesmos jogos). Os lados batem com a nossa tabela; o Xebec fica
entre equilibrado e levemente favorável.

Como jogar:

- **Luffy & Ace (30%, 182 jogos)**: depende do **Buggy de 7** (P-084), que impede de atacar os Personagens de custo
  3 e 4, como o Luffy que revela Eventos. A **Gravity Blade** é muito importante. Fora isso, é achar Alvidas e
  Mihawks suficientes para aguentar os ataques frequentes e retomar o campo com as anulações de efeito, a Gravity
  Blade e o Buggy de 10 (revisão). Na amostra não há jogo contra ele. Lá fora, 1-8 em copas online (externo:
  BOUNTY); um vídeo baixa o Buggy de 7 "só contra deck agressivo" (externo: CAPT). As fontes não trazem plano.
- **Franky (36%, 285 jogos)**: o Franky depende de achar o Luffy que descansa DON!! na curva perfeita, o que anula
  a habilidade do nosso Líder e atrasa o jogo. **Manter a Alvida de 4 na mão** para esse caso e **guardar as
  Gravity Blade** para tirar do campo o Franky de 6 e o que ele baixar (revisão). 1-0 na amostra. Lá fora é o pior
  confronto em todas as fontes: o Franky venceu o Regional de Alicante, tirando o Buggy no top 4, e a final do CS de
  Tóquio contra o Buggy (externo: ACRE, OPTCG-ALI, ATRO-TOKYO). O plano de fora: ir em segundo, para o Luffy
  PRB02-005 não cair no turno de 5 DON!! (externo: ACRE, ATRO-TOKYO) (ponto a conferir); atacar com 8000 ou mais,
  porque 7000 no Líder de 5000 ele defende com um Estágio (o Líder dele dá +3000 de Counter aos Estágios na mão, pelo
  texto da carta); vários ataques de 7000 a 8000 em vez de um grande; mais Mihawks, porque o Zoro & Sogeking
  (OP18-027) impede um Personagem de custo 6 ou menos de ser virado e o Mihawk não bloqueia; o Mr.3 de 4 nos
  atacantes dele; não gastar dois +2000 para salvar uma Vida cedo, porque ele não joga Counter +2000 e a mão dele
  acaba (externo: ACRE). O Buggy de 10 tira só um corpo e pesa menos aqui (externo: ACRE, ATRO-TOKYO). O Franky tenta
  provocar o ataque tudo-ou-nada; dois Mr.3 de 4 travando dois atacantes seguram melhor (externo: ATRO-TOKYO, opinião
  do comentarista). Nenhuma fonte fala da Alvida de 4 nem da Gravity Blade neste confronto.

As notas abaixo eram **(leitura)** no rascunho de 04/12: a revisão não as comentou. As fontes de fora entram com
as marcas.

- **Spandam (79%, 237 jogos)**: o melhor confronto; 5-1 na amostra. Lá fora: 69% (externo: ACRE), cerca de 70%
  (externo: FLOSS), 72% (externo: JP-LGP, só o trecho), 10-1 em copas online (externo: BOUNTY). Ele tenta remover na
  força bruta com os [Trigger]: cada remoção que o Crocodile & Mihawk segura custa uma carta da sua mão, e ele conta a
  sua mão e ataca quando ela acaba (externo: FLOSS). **Dois Crocodile & Mihawk em campo "é o jogo"**: a proteção é por
  cópia, então seguram 2 remoções por turno (externo: ACRE, CAPT). Depois de 2 ataques, pare e reconstrua a mesa;
  deixe sempre um Blocker; com 10 DON!!, o Buggy de 10 em vez do Líder, para não gastar carta (externo: ACRE). O
  jogador de Spandam diz que o Buggy devia atacar a mesa dele mais cedo (externo: FLOSS).
- **Ms. All Sunday (77%), Luffy OP18-022 (65%)**: favoráveis. As fontes de fora quase não tratam: só um tópico de
  fórum de quem joga com a Ms. All Sunday, reclamando da segunda Alvida e do Buggy de 10 (externo: RED-1).
- **Gunko (60%, 743 jogos)**: favorável. Lá fora, 60% (externo: ACRE), 62% (externo: SJ), 10-8 em torneio e 59% na
  ladder (externo: ANNIN). O Saint Killingham (OP18-064) trava 2 atacantes, um de até 7000 de poder base e outro de
  até 5000, e volta do lixo; o Shamrock volta do lixo por 1 carta (pelo texto da carta). Queira 2 Alvidas (a
  Killingham trava uma); mande ao fundo do deck, não dê K.O. (Buggy de 10 e Mr.4); anule antes de dar K.O.; deixe um
  +2000 para proteger o Blocker (externo: ACRE). Contra uma carta dele que dá K.O. em custo base 4 ou menos, o
  Crocodile & Mihawk com a Alvida, no lugar do Mihawk de 6 (externo: ACRE; o nome da carta é incerto).
- **Luffy OP13-001 (56%, 418 jogos)**: levemente favorável. Um comentário de fórum e um artigo japonês, os dois de
  antes do banimento, dão um "Luffy vermelho/verde" como desfavorável; na nossa base, o OP13-001 e o Luffy & Ace são
  vermelho/verde, e as fontes não dizem qual (externo: RED-1, JP-TAKO). O conselho do artigo: não atacar com os
  grandes, deixá-los em pé e virar no turno do Buggy de 10 (externo: JP-TAKO).
- **Xebec (56%, 826 jogos)**: o confronto mais jogado, levemente favorável; 4-0 na amostra. Lá fora, de equilibrado
  a levemente favorável: 50% (externo: ACRE), 16-10 em torneio (externo: ANNIN), 25-19 online (externo: BOUNTY);
  "um dos melhores decks contra o Buggy" (externo: CAPT). Comece (externo: ACRE, DEMK, CAPT). O que dói: o Kyo
  (OP17-045) salva da remoção qualquer Personagem dele por 2 cartas da mão, sem limite por turno; o Shiki (OP17-048)
  tem [Rush] contra Personagem e dá -3000; a Gloriosa (OP17-046) manda ao fundo um custo 5 ou menos; o Edward.Newgate
  (OP17-040) dá +3000 ao Líder dele; o Captain John (OP17-044), virado, obriga a atacar nele (pelo texto da carta).
  O plano: **duas Alvidas na mesa** (externo: JP-CRAZY, DEMK); a Alvida ataca primeiro e anula o Kyo, o Newgate ou o
  John antes da remoção (externo: ACRE, CAPT, DEMK, JP-CRAZY); **no turno de 7 DON!!, não ataque: deixe Alvida e
  Mihawk em pé**, porque o Shiki só ataca Personagem virado (externo: ACRE, JP-CRAZY); o Shiki tem custo 7 e não sai
  com o Mr.4, só com o Mr.3 de 4 e o Buggy de 10 (pelo texto da carta; externo: JP-CRAZY); não bloqueie o Shiki com o
  Mihawk, use Counter; espere os dois Shiki usarem o efeito e mande ao fundo o que ainda não usou (externo: ACRE,
  CAPT); com a Charlotte Linlin (OP17-049) em campo, ataque com 6000, não 5000 (externo: ACRE, CAPT). O que o Xebec
  faz para ganhar: pôr coisas demais para uma Alvida só anular (externo: CAPT, RED-1).
- **Luffy ST10-002 (41%, 512 jogos)**: desfavorável no global; 2-1 na amostra. Lá fora, 40% (externo: ACRE) e 39%
  contra um "Luffy vermelho" (externo: JP-LGP, só o trecho). O plano: Mr.3 de 4 trava um atacante grande e o Buggy de
  10 tira o outro; o Buggy de 10 é a melhor resposta ao Luffy de 10 do turno extra (pela descrição, o OP05-119);
  mantenha o Mihawk vivo: tome um ataque, bloqueie e dê Counter no outro (externo: ACRE).
- **Law (43%)**: desfavorável; 1-2 na amostra. O guia do Law registra que contra o Buggy o Law corre na Vida. Lá fora,
  só um comentário de fórum de antes do banimento o dá entre os piores (externo: RED-1).
- **Nico Robin (43%)**: desfavorável. O Líder dela ganha 1 Vida quando um Personagem "Wisdom" sem [Blocker] sofre
  K.O.: o fundo do deck não dá a cura (pelo texto da carta; externo: ACRE). Uma lista japonesa recomenda o Mr.4 contra
  ela (externo: JP-OPCK).
- **Enel (49%)**: equilibrado. Um artigo japonês do formato anterior dá o Enel roxo como levemente desfavorável e
  manda calcular qual Personagem, se sair, deixa menos de 4 de custo 5 para o turno seguinte, e só proteger esse
  (externo: JP-TAKO). Na nossa base, o OP15-058 é roxo; a fonte não dá o número.
- **Espelho**: 506 jogos no global; 2-2 na amostra. Lá fora, 65% a 66% para quem começa (externo: ACRE, CDK-OSAKA). A
  Alvida ataca e anula o Crocodile & Mihawk dele, e aí o Buggy de 10 passa (externo: ACRE, DEMK, CDK-OSAKA). Em
  segundo: o Mr.3 de 4 no turno 2, em pé, trava uma Alvida dele no turno 4; tenha Crocodile & Mihawk em número igual
  às Alvidas dele mais 1; baixe 2 Blockers de uma vez; o alvo do Buggy de 10 é quase sempre a Alvida dele (externo:
  JP-CRAZY). Na final do CS de Osaka, quem começou não achou a Alvida em dois turnos e perdeu para quem foi em segundo
  com o Buggy de 4 (externo: CDK-OSAKA).
- **Sabo (44%)**: levemente desfavorável. As fontes de fora não tratam.

Outros Líderes: contra o **Luffy verde/roxo EB02-010**, 12-11 para ele em 23 jogos da ladder; o Sanji (OP18-026) se
descarta no lugar de um Straw Hat Crew que sairia por efeito e absorve a Gravity Blade e o Buggy de 10, e todos os
Personagens dele têm custo 6 ou menos, no alcance da Gravity Blade (pelo texto da carta; externo: JP-KAIHEI). Contra
o **Marshall.D.Teach OP09-081**, o Buggy de 10 fica em campo (ver "Fim de jogo"). Um tópico de fórum cita os verdes
(Jinbe, Carrot) como os que mais impedem de montar a mesa, sem número (externo: RED-1).

## Os números da amostra

As tabelas dos 29 jogos da amostra, para conferir o que o guia diz.

### Curva (por DON!! do turno)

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

A tabela conta só as cartas pagas pelo custo; o que entra pela habilidade do Líder não aparece. Por isso os turnos
de 5 e 6 DON!! aparecem como "sem baixar nada".

### Habilidade do Líder, por turno do registro

As ativações em cada turno: 0 de 27 no T3 e T4; 19 de 19 no T5; 8 de 8 no T6; 17 de 19 no T7; 6 de 8 no T8; 13 de
18 no T9; 8 de 8 no T10; 11 de 16 no T11.

### Ataque por Vida do oponente

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 26 | 6 |
| 4 | 49 | 20 |
| 3 | 78 | 30 |
| 2 | 60 | 15 |
| 1 | 41 | 8 |
| 0 | 21 | 1 |

Atacantes: Líder 126, Alvida de 9 91, Crocodile & Mihawk 65, Buggy de 10 31, Mr.3 de 1 15, Mihawk de 6 15.

### Counter e bloqueio por Vida

Ataques ao Líder, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 32 | 3 | 2 | 27 |
| 4 | 47 | 17 | 4 | 26 |
| 3 | 56 | 25 | 9 | 22 |
| 2 | 52 | 18 | 19 | 15 |
| 1 | 33 | 16 | 8 | 9 |
| 0 | 17 | 9 | 5 | 3 |

**Por margem pedida**: 1000 em 52% (44 de 84), 2000 em 42% (18 de 43), 3000 em 31% (15 de 48), 4000 em 2 de 20,
5000 em 2 de 20.

### Fontes externas

Lidas em 14/12/2026. A coluna "Credencial" diz quanto pesar cada uma: resultado em torneio presencial pesa mais que
jogo de simulador, e estatística com amostra declarada pesa mais que opinião. Nenhuma é de jogador com resultado
presencial falando do próprio deck. As seções pagas não foram lidas (onde diz "só a parte aberta"). As fontes do
formato anterior (JP-TRADE, JP-TAKO, RED-2) entraram só com regras de carta e ordem de jogada.

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| ACRE | AcreageTCG (Jose), "Master Blue Buggy!" | 11/12/2026 | vídeo-guia: lista, combos, curva, 10 regras, 6 confrontos | sem resultado próprio; "mais de 200 jogos" analisados; números do simulador (69.000 jogos no total, sem amostra por confronto); vende guia pago, não lido | https://www.youtube.com/watch?v=sFbsCHI80dg |
| DEMK | DemkookiesTCG | 24/11/2026 | vídeo de lista comentada | nenhuma; antes do banimento | https://www.youtube.com/watch?v=Ssyl8S_iMZY |
| CAPT | Captivat3 | 19/11/2026 | lista + 1 partida contra Xebec no simulador | dá aula paga; sem resultado dito; antes do banimento | https://www.youtube.com/watch?v=GEr3ERbT2OY |
| CDK-OSAKA | Car D. Kaizoku | 29/11/2026 | final do CS de Osaka (Season 2), espelho, comentada | partida de torneio presencial; o comentarista não joga o deck | https://www.youtube.com/watch?v=AOQ5VNiEoac |
| ATRO-TOKYO | Atrocious TCG | 08/12/2026 | final do CS de Tóquio (Venue 1, Season 2), Franky x Buggy, comentada | partida de torneio presencial; o comentarista não joga o deck | https://www.youtube.com/watch?v=Luq8P-HwM_4 |
| FLOSS | floss, lado do Spandam | 04/12/2026 | "como vencer o Buggy" + 1 partida | joga Spandam; números do simulador sem amostra | https://www.youtube.com/watch?v=X8IU6yHUoGw |
| RED-1 | r/OnePieceTCG, "Genuinely what is the counter play into buggy?" | 11/11/2026 | fórum | anônimos; antes do banimento; só os comentários de cima | https://www.reddit.com/r/OnePieceTCG/comments/1xtbf97/genuinely_what_is_the_counter_play_into_buggy/ |
| RED-2 | r/OnePieceTCG, "Buggy Deck" | 28/10/2026 | fórum | anônimos; formato anterior | https://www.reddit.com/r/OnePieceTCG/comments/1xh7ssz/buggy_deck/ |
| JP-CRAZY | Crazy Rabbit'5 (足立先生) | 26/11/2026 | lista + plano contra Xebec e espelho | grupo de jogadores de Osaka; sem resultado dito; legenda automática ruim | https://www.youtube.com/watch?v=SxIrbqny3so |
| JP-OPCK | ONE PIECEカード研究所 | 27/11/2026 | lista modelo, como jogar, candidatos | um apresentador "já jogou final"; sem resultado com o deck | https://www.youtube.com/watch?v=Spn9ri06jBQ |
| JP-TRADE | tradecard.jp (supervisão クロちゃん) | 31/10, atualizado 09/11/2026 | artigo de lista e "como girar" | supervisor "participante do campeonato nacional"; formato anterior | https://tradecard.jp/articles/onepiece-deck-blue-buggy |
| JP-TAKO | カードゲームするタコ (note; só a parte aberta) | 13/11/2026 | análise | diz ter 2 títulos de Flagship; formato anterior | https://note.com/tako_card2525/n/n41a7842ea25e |
| JP-FUKU | opdecks.xyz, lista de Fuku | 01/11/2026 | lista vencedora de loja, OP18 japonês | 1º (4-0) num evento de 23 jogadores; sem comentário | https://opdecks.xyz/deck/JP-OP18-blue-buggy-fuku-1st-4-0 |
| JP-KAIHEI | 海兵C (note; só a parte aberta), lado do Luffy verde/roxo | 09/12/2026 | "como vencer o Buggy" | sem credencial; 23 jogos da ladder | https://note.com/onepi_kaiheic/n/n21d923a0446f |
| JP-LGP | legrandplateau (note) | 19/11/2026 | relatório de vitória por Líder | a página não abriu; só o trecho da busca, sem amostra; antes do banimento | https://legrandplateau.com/annin0809/n/nbee2856e23b2 |
| OPTCG-ALI | OPTCG.GG, Regional de Alicante (Victory Road) | 29/11/2026 | resultados e listas do top 32 | torneio presencial, mais de 1.500 jogadores; Buggy em 10 das 32 listas, 3º e três no top 8 | https://www.optcg.gg/deck-lists/tournaments/Victory%20Road's%20Alicante%20Regionals |
| TCGP | TCGplayer (Joshua Calixto) | 02/12/2026 | artigo de meta com lista | lista do campeão de uma ChinoizeCup (online) | https://www.tcgplayer.com/content/article/The-Best-Decks-in-the-One-Piece-Card-Game-Right-Now-December-2026/d486ae7e-7f1f-4e0c-991c-f668f98ed155/ |
| BOUNTY | Bounty: One Piece TCG (blog) | 03/12/2026 | lista + números de copas online | agrega dados; melhor de 1, amostra pequena (o próprio artigo pede cautela) | https://www.bountytcg.app/en/blog/blue-buggy-decklist-op-18-format |
| SJ | SJ Cards (loja) | 11/12/2026 | artigo de meta, dados do OnePiece.gg | 481 partidas em 4 eventos de 03 a 10/12; sem amostra por confronto | https://sjcards.com/blogs/news/best-one-piece-card-game-decks-staples-op18 |
| ANNIN | あんにん (note) | 01/12/2026 | relatório de meta semanal | agrega dados do OPTCG Meta (583 partidas de torneio) e da ladder; lista campeã do BCGFest Japan (12-1) | https://note.com/annin0809/n/n4c1fc3173cb1 |

Não abriram: a parte 2 do vídeo do Crazy Rabbit'5 (só membros) e o artigo do onepiece-card.com (erro de proxy). As
notas de cada fonte e a síntese estão em `docs/pesquisa-externa/op09-buggy/`.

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
ativação do Líder e qual carta saiu da Vida. A pesquisa externa de 14/12/2026 achou ainda que o registro de busca do
Mr.3 de 1 conta o Mr.3 de 4, que a carta não deixa pegar.
