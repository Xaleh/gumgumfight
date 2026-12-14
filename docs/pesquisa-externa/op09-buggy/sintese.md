# Síntese das fontes externas: Buggy Azul (OP09-042)

Escrita em 14/12/2026 a partir das três notas do pesquisador (`notas/fontes-en.md`, `notas/fontes-jp.md`,
`notas/stats.md`). Duas partes: **por capítulo** do guia e **por confronto**. O texto de toda carta citada foi
conferido na nossa base (`card.py`) antes de afirmar o que ela faz; onde o texto desmente a fonte, está dito.
Dedução minha a partir do texto da carta vem marcada **(pelo texto da carta)**.

Pesos: *várias fontes* (3 ou mais independentes), *duas fontes*, *uma fonte*, *só visto em partida* (o autor ou o
jogador fez, não recomendou). Ordem de peso das fontes, da mais forte para a mais fraca: jogador com resultado em
torneio presencial falando do próprio deck; estatística com amostra declarada; jogador de simulador com jogos reais;
wiki ou artigo sem credencial; teoria de antes do lançamento; fórum; texto feito com IA ou sem ter jogado.

Avisos que valem para o arquivo todo:

- **Nenhuma fonte é de jogador com resultado presencial falando do próprio deck.** As mais fortes são as listas de
  torneio (Alicante, BCGFest Japan, ChinoizeCup, loja japonesa) e as duas finais comentadas (CDK-OSAKA,
  ATRO-TOKYO), que contam o que os jogadores fizeram, não o que recomendam.
- **ACRE é a fonte mais completa**, mas não tem resultado próprio: diz ter analisado "mais de 200 jogos" de outros e
  apresenta números do simulador sem amostra por confronto.
- **BOUNTY e ANNIN citam os mesmos jogos das ChinoizeCups de 16 a 25/11** (Franky 9-0 e Luffy & Ace 8-1 contra o
  Buggy): contam como uma fonte só para esses números.
- **Formato anterior**: JP-TRADE, JP-TAKO e RED-2 são de antes do OP18. As regras de carta e a ordem continuam
  valendo (as cartas são as mesmas); as leituras de confronto não.
- **Antes do banimento de 27/11**: RED-1, CAPT, DEMK, JP-OPCK, JP-CRAZY (véspera), JP-LGP e parte dos números do
  JP-KAIHEI. ACRE, CDK-OSAKA, ATRO-TOKYO, FLOSS, SJ, ANNIN, BOUNTY (lista e copas de dezembro) e OPTCG-ALI são de
  depois.

## Fontes usadas

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| ACRE | AcreageTCG (Jose) | 11/12/2026 | vídeo-guia: lista, combos, curva, 10 regras, 6 confrontos | sem resultado próprio; "mais de 200 jogos" analisados; números do simulador (69.000 jogos no total, sem amostra por confronto) | https://www.youtube.com/watch?v=sFbsCHI80dg |
| DEMK | DemkookiesTCG | 24/11/2026 | vídeo de lista comentada | nenhuma dita | https://www.youtube.com/watch?v=Ssyl8S_iMZY |
| CAPT | Captivat3 | 19/11/2026 | lista comentada + 1 partida contra Xebec no simulador | dá aula paga; sem resultado dito | https://www.youtube.com/watch?v=GEr3ERbT2OY |
| CDK-OSAKA | Car D. Kaizoku (comentário) | 29/11/2026 | final do CS de Osaka (Season 2), espelho de Buggy | partida de torneio presencial, comentada por quem assiste | https://www.youtube.com/watch?v=AOQ5VNiEoac |
| ATRO-TOKYO | Atrocious TCG (comentário) | 08/12/2026 | final do CS de Tóquio (Venue 1, Season 2): Franky x Buggy | partida de torneio presencial, comentada por quem assiste | https://www.youtube.com/watch?v=Luq8P-HwM_4 |
| FLOSS | floss (lado do Spandam) | 04/12/2026 | "como vencer o Buggy" + 1 partida | joga Spandam; números do simulador sem amostra | https://www.youtube.com/watch?v=X8IU6yHUoGw |
| RED-1 | r/OnePieceTCG, "Genuinely what is the counter play into buggy?" | 11/11/2026 | fórum | anônimos; antes do banimento | https://www.reddit.com/r/OnePieceTCG/comments/1xtbf97/genuinely_what_is_the_counter_play_into_buggy/ |
| RED-2 | r/OnePieceTCG, "Buggy Deck" | 28/10/2026 | fórum | anônimos; formato anterior | https://www.reddit.com/r/OnePieceTCG/comments/1xh7ssz/buggy_deck/ |
| JP-CRAZY | Crazy Rabbit'5 (足立先生) | 26/11/2026 | lista + plano contra Xebec e espelho | grupo de jogadores de Osaka; sem resultado dito; legenda automática ruim | https://www.youtube.com/watch?v=SxIrbqny3so |
| JP-OPCK | ONE PIECEカード研究所 | 27/11/2026 | lista modelo, como jogar, candidatos | um apresentador "já jogou final"; sem resultado com o deck | https://www.youtube.com/watch?v=Spn9ri06jBQ |
| JP-TRADE | tradecard.jp (supervisão クロちゃん) | 31/10, atualizado 09/11/2026 | artigo de lista e "como girar" | supervisor "participante do campeonato nacional"; formato anterior | https://tradecard.jp/articles/onepiece-deck-blue-buggy |
| JP-TAKO | カードゲームするタコ (note) | 13/11/2026 | análise (só a parte aberta) | diz ter 2 títulos de Flagship; formato anterior | https://note.com/tako_card2525/n/n41a7842ea25e |
| JP-FUKU | opdecks.xyz, lista de "Fuku" | 01/11/2026 | lista vencedora de loja, OP18 japonês | 1º (4-0) num evento de 23 jogadores | https://opdecks.xyz/deck/JP-OP18-blue-buggy-fuku-1st-4-0 |
| JP-KAIHEI | 海兵C (note), lado do Luffy verde/roxo | 09/12/2026 | "como vencer o Buggy" (só a parte aberta) | sem credencial; cita 23 jogos da ladder | https://note.com/onepi_kaiheic/n/n21d923a0446f |
| JP-LGP | legrandplateau (note) | 19/11/2026 | relatório de vitória por Líder | página não abriu; só o trecho da busca | https://legrandplateau.com/annin0809/n/nbee2856e23b2 |
| OPTCG-ALI | OPTCG.GG, Regional de Alicante | 29/11/2026 | resultados e listas | torneio presencial (mais de 1.500 jogadores) | https://www.optcg.gg/deck-lists/tournaments/Victory%20Road's%20Alicante%20Regionals |
| TCGP | TCGplayer (Joshua Calixto) | 02/12/2026 | artigo de meta com lista | lista do campeão de uma ChinoizeCup (online) | https://www.tcgplayer.com/content/article/The-Best-Decks-in-the-One-Piece-Card-Game-Right-Now-December-2026/d486ae7e-7f1f-4e0c-991c-f668f98ed155/ |
| BOUNTY | Bounty: One Piece TCG (blog) | 03/12/2026 | lista + números de copas online | agrega dados; melhor de 1, amostra pequena | https://www.bountytcg.app/en/blog/blue-buggy-decklist-op-18-format |
| SJ | SJ Cards (loja) | 11/12/2026 | artigo de meta (dados do OnePiece.gg, 481 partidas em 4 eventos) | agrega dados; sem amostra por confronto | https://sjcards.com/blogs/news/best-one-piece-card-game-decks-staples-op18 |
| ANNIN | あんにん (note) | 01/12/2026 | relatório de meta semanal | agrega dados (OPTCG Meta: 583 partidas de torneio; ladder: 125.832); lista campeã do BCGFest Japan | https://note.com/annin0809/n/n4c1fc3173cb1 |

Não abriram: JP-CRAZY2 (só membros), JP-OPC (erro de proxy). JP-LGP entrou só pelo trecho da busca.

---

## Parte 1: por capítulo

### Lista

**Confirmam o núcleo** (várias fontes): 4 Alvida de 9, 4 Crocodile & Mihawk, 4 Mihawk de 6, 4 Buggy de 10 (3 em uma
lista), 4 Mr.3 de 1, 4 Evento Cross Guild, Mr.3 de 4 e Cabaji e Mohji em 4 [OPTCG-ALI, TCGP, ANNIN, JP-FUKU, ACRE,
DEMK, CAPT, JP-TRADE, BOUNTY]. O núcleo das listas de torneio, segundo BOUNTY, é o mesmo da nossa média.

**As listas de torneio de fora** (dado de torneio):

| Lista | Torneio | Onde difere da nossa |
|---|---|---|
| Svinci | 3º do Regional de Alicante (29/11, presencial) | +2 Emptee Bluffs (4), +3 The Prisoners Are Rioting!!, +2 Hope; 1 Mr.1; sem Mr.4, Buggy de 7, Gravity Blade |
| Santos | 5º a 8º em Alicante | pacote do Buggy ST25-004 (4) com 2 Mohji & Cabaji; 2 Mr.7, 2 Stussy, 2 I Pray For Your Success.; 3 Buggy de 10; sem Mr.1, Alvida de 4, Buggy de 6, Gravity Blade, Emptee Bluffs |
| Aruta | campeão do BCGFest Japan (29/11, 12-1) | Buggy ST25-004 (4), Mohji & Cabaji (2), Smoker ST33-003 (4), I Pray (2), Gravity Blade (2); sem Mr.1, Mr.4, Alvida de 4, Buggy de 6, Buggy de 7, Emptee Bluffs |
| Ninjatrain | campeão de ChinoizeCup (online) | Borsalino ST33-004 (4), Buggy ST25-004 (4), Mohji & Cabaji (2), Buggy de 7 (2), Hope (2); sem Mr.1, Mr.4, Alvida de 4, Buggy de 6, Gravity Blade, Emptee Bluffs |
| Fuku | 1º de loja no Japão (4-0, 23 jogadores) | Borsalino ST33-004 (4), Crocodile OP09-046 (3), Alvida de 4 (4), Buggy de 7 (2), Gravity Blade (1); sem Mr.1, Mr.4, Buggy de 6, Emptee Bluffs |

ACRE chama a lista do Aruta (43 das 50 cartas iguais à do Santos, com Smoker, Gravity Blade e o 4º Buggy de 10) de
"campeã de Osaka"; ANNIN a dá como campeã do BCGFest Japan. As duas descrições batem carta a carta.

**O que acrescentam**:

- **Buggy ST25-004 com Mohji & Cabaji** está em três das cinco listas de torneio e na vencedora da final de Osaka
  [OPTCG-ALI, ANNIN, TCGP, CDK-OSAKA]: com 4 DON!!, ele descarta 1 e a si mesmo e joga um Cross Guild de custo 6 ou
  menos (Mihawk de 6 ou Mohji & Cabaji), um 7000 em segundo ou no espelho [ACRE, CAPT, JP-OPCK, CDK-OSAKA]
  (*várias fontes*). Na nossa amostra ele ficou de fora (média 0,68).
- **I Pray For Your Success.** (OP18-059): "de 2 a 4 são obrigatórios" para não faltar Alvida; o [Counter] dá +3000
  descartando 1 [JP-OPCK, JP-CRAZY; listas de Santos e Aruta] (*duas fontes* de opinião, duas listas). Pelo texto da
  carta, a parte [Main] só descarta carta de tipo Baroque Works: não a Alvida, o Mihawk, o Cabaji, o Mohji nem o
  Buggy de 10 [ACRE].
- **Borsalino ST33-004** em três listas (Ninjatrain, Fuku, a campeã de Flagship que JP-KAIHEI cita) e em JP-TRADE
  (4 cópias) [TCGP, JP-FUKU, JP-KAIHEI, JP-TRADE, CAPT] (*várias fontes*). É o único Borsalino de custo 6 da nossa
  base: azul, 6000, Counter +2000, [Blocker], e custa 3 a menos na mão no turno em que uma carta da mão foi descartada
  por efeito (pelo texto da carta). Não é Cross Guild: o Líder e o Evento não o pegam [JP-TRADE]. JP-TRADE diz que o
  descarte do Líder também conta; o texto fala em "descartada por efeito", e o descarte do Líder é custo da
  habilidade: a leitura é da fonte (descarte do Mihawk de 6, do Crocodile & Mihawk e da Alvida de 4 é efeito, sem
  dúvida). CAPT o põe no lugar da **Alvida de 4**, não do Buggy de 6.
- **Emptee Bluffs Island**: "a primeira troca a fazer se você continua sem achar a Alvida" [ACRE]; "1º candidato"
  [JP-OPCK]; 3 cópias [DEMK, CAPT]; 4 na lista do 3º de Alicante [OPTCG-ALI] (*várias fontes*). Confirma a revisão.
- **Gravity Blade**: a revisão diz "essencial". Usam: Aruta (2), Fuku (1), o finalista que perdeu em Osaka
  [ANNIN, JP-FUKU, CDK-OSAKA]; JP-TRADE a quer "quando o oponente abre muitos Personagens". Não usam: Svinci, Santos,
  Ninjatrain; DEMK é contra ("se a curva sai, não precisa") [OPTCG-ALI, TCGP, DEMK]. **Discordância entre as
  fontes**, e parte delas discorda da revisão.
- **Hope**: a revisão prefere sem. Usam 4 [DEMK, CAPT], 2 [Svinci, Ninjatrain]. Motivo: busca de custo 4 ou mais com
  [Trigger]; "tomar as 2 ou 3 primeiras Vidas de graça" [CAPT, DEMK] (*duas fontes*, sem resultado).
- **Mr.1**: ACRE tira ("a anulação da Alvida faz quase o mesmo"); BOUNTY: "põe um ataque do Líder por cima dos
  Blockers no fechamento"; FLOSS, do lado do oponente, avisa que as listas de top 8 usavam; ACRE diz que os 20%
  melhores do simulador estariam indo para a lista japonesa com 4 Mr.1 no lugar do Smoker ("cedo para dizer").
- **Buggy de 7 (P-084)**: tech contra deck de muitos Personagens de custo 3 e 4; "quase sempre você só o descarta
  para o Líder" [ACRE]; "só baixo contra agressivo" [CAPT]; DEMK tirou. Pelo texto da carta, a trava vale para todos
  os Personagens de custo 3 ou 4, inclusive os seus [ACRE, JP-TRADE]: Cabaji, Mohji e Alvida de 4 só escapam quando
  ganham +1 de custo.
- **Alvida de 4**: contra em ACRE, DEMK, CAPT ("o 5000 ficou fraco"); a favor em JP-CRAZY ("boa no turno 2 em
  segundo") e na lista do Fuku (4). A revisão a quer na mão contra Franky.

**Onde discordam da revisão**: (1) o Borsalino que o dono do projeto citou é o ST33-004 (o único de custo 6), mas a
fonte que o propõe o troca pela Alvida de 4, e as listas que o usam tiram também Buggy de 6, Mr.1 e Mr.4; (2) a
Gravity Blade "essencial" não está na lista mais bem colocada de Alicante; (3) o pacote do Buggy ST25-004, que a
nossa média deixou de fora, está nas listas campeãs.

### Quem começa e mulligan

- **Começar** (*várias fontes*): ACRE (56% começando, 45% em segundo, 69.000 jogos do simulador), FLOSS (58,1% e
  45,2%, simulador, "última semana"), JP-LGP (60,7% e 46,4%, só o trecho), DEMK, CAPT, JP-TRADE, TCGP. No espelho,
  66% para quem começa e 33% para quem vai em segundo [CDK-OSAKA, simulador, sem amostra]; ACRE: 65% e 35%.
  Confirma a revisão.
- **Exceção, Franky** (*duas fontes*): vá em segundo [ACRE: 44% em segundo, 33% começando, sem amostra;
  ATRO-TOKYO: "muitos jogadores de Buggy passaram a escolher ir em segundo", e na final o Buggy foi em segundo]. O
  motivo é o Luffy PRB02-005: com o Líder do oponente multicolor e você com 7 DON!! ou menos, você vira 1 DON!! ativo
  no começo da Main seguinte (pelo texto da carta; o Franky OP18-021 é verde/roxo). Começando, cai no turno de 5 DON!!
  e o Líder não ativa. **Discorda da revisão** ("comece sempre que possível").
- **Mulligan** (*várias fontes*): tudo gira em torno da Alvida de 9. "A pergunta é: esta mão põe a Alvida em campo
  com 5 DON!! (6 em segundo)?" [ACRE]. Fica: Alvida na mão; ou 2 buscadores e um corpo para ela baixar [ACRE].
  Troca: 2 Buggy de 10 sem Alvida [ACRE]; 1 buscador e nenhuma Alvida ("um Mr.3 vê 4 cartas, o mulligan vê 5")
  [ACRE, CAPT]; mão sem Alvida de 9, sem Crocodile & Mihawk e sem buscador de custo 1 [JP-TRADE]. "Dois turnos sem
  Alvida é sentença de morte" [CDK-OSAKA, JP-OPCK]. A revisão disse "Alvida, Mihawk e Crocodile"; as fontes pesam a
  Alvida de 9 bem acima das outras duas e dizem quando trocar. **Acrescenta** (não contradiz).

### Começo de jogo

- **Turnos de 1 e 3 DON!!: buscar** [ACRE, JP-CRAZY, JP-TRADE, DEMK] (*várias fontes*). Confirma o nosso registro.
- **3 DON!! com a Alvida já na mão**: os 3 DON!! no Líder e ataque de 8000 [ACRE, JP-TRADE, JP-CRAZY com trecho
  confuso] (*duas fontes* claras).
- **Em segundo, 4 DON!!**: Buggy ST25-004 virando Mihawk de 6 ou Mohji & Cabaji [ACRE, CAPT (teoria), JP-TRADE,
  CDK-OSAKA em partida]; Alvida de 4 [JP-TRADE, JP-CRAZY]; ou Mr.3 de 4 deixado em pé no espelho [JP-CRAZY].
- **Hope**: "o deck não faz nada com 3 DON!!" [DEMK].

### Meio de jogo (o Líder e a Alvida)

- **Personagens primeiro, Alvida por último** (*várias fontes*) [ACRE, CAPT, BOUNTY, JP-TRADE, JP-TAKO]: depois da
  Alvida de 9 não se joga Personagem no turno, nem pelo Líder, nem pelo Buggy ST25-004 (pelo texto da carta).
  Confirma a revisão ("nunca a Alvida de 9 e depois o Líder") e estende: Mr.3, Mr.7, Stussy e Mr.3 de 4 entram antes;
  depois dela ainda dá para jogar Evento, atacar, ativar o Mr.3 de 4 e usar Counter [ACRE].
- **O Crocodile & Mihawk que a Alvida baixa não joga o custo 4**: compra 2 e descarta 1 só [ACRE, JP-TRADE, JP-TAKO]
  (*várias fontes*; pelo texto da carta). ACRE conta que um juiz barrou isso num regional.
- **Alvo da Alvida**: Mihawk de 6 por padrão [DEMK, ACRE, JP-OPCK, JP-CRAZY]; Crocodile & Mihawk contra deck de
  remoção [ACRE, DEMK, JP-OPCK] (*várias fontes*); contra Xebec, "talvez" o Crocodile & Mihawk, porque a Stussy só
  trava custo base 6 ou menos [DEMK]. "Se tiver um dos dois, já basta: não deixe de baixar a Alvida esperando a
  combinação ideal" [JP-OPCK]. A revisão: "com os dois na mão, o Mihawk de 6". **Acrescenta a condição** (deck de
  remoção), que a revisão não citou.
- **Com 10 DON!!, duas ativações: Crocodile & Mihawk primeiro, depois a Alvida, nunca o contrário** [ACRE]: três 7000
  e um custo 4 no turno (*uma fonte*). Não contradiz a revisão (Buggy de 10 com a condição cumprida), é o turno de
  montar a mesa quando ela ainda não tem 4 corpos.
- **Turno de 7 DON!!**: baixar de novo pelo Líder ou o Mr.4 para limpar a mesa [JP-CRAZY]; "queira 2 Alvidas, uma no 5
  e outra no 7" [DEMK, ACRE contra Gunko, JP-CRAZY contra Xebec] (*várias fontes*).
- **Pagar 5 DON!! por um Mihawk de 6 pelo Líder não é bom negócio**; por Alvida de 9 ou Buggy de 10, é [BOUNTY,
  JP-OPCK, CDK-OSAKA] (*várias fontes*). Confirma a revisão (sem Alvida, Crocodile & Mihawk com Alvida de 4).
- **O Líder não vira a si mesmo**: no turno da habilidade ele ainda ataca [JP-KAIHEI] (pelo texto da carta).
- **A habilidade "se lê pela mão"**: com 2 ou 3 cartas a cadeia afina [JP-KAIHEI, lado do oponente; FLOSS conta as
  cartas da mão do Buggy].

### Fim de jogo (Buggy de 10)

- **A "regra dos cinco"** conta o próprio Buggy de 10: bastam 4 outros de custo 5 ou mais [ACRE, JP-OPCK, RED-1]
  (*várias fontes*; pelo texto da carta, o Buggy de 10 já está em campo quando a condição é checada). Mohji, Cabaji
  e Alvida de 4 contam como custo 5 só com 2 Personagens de **custo base** 5 ou mais; dois de custo 4 não contam um
  para o outro [JP-TRADE] (pelo texto da carta).
- **Em emergência, Buggy de 10 só pela remoção** [ACRE, JP-TRADE "decida pela mão", BOUNTY "conte antes"] (*várias
  fontes*). **Discorda da revisão** ("não vale baixar só pela remoção").
- **9 DON!!: Mr.3 de 4 trava um, Líder com Buggy de 10 tira o outro** [ACRE, DEMK, CAPT, JP-OPCK] (*várias fontes*);
  "você vai ver isso quase todo jogo de Buggy que começa" [CAPT]. Confirma o nosso registro (Mr.3 de 4 jogado 8 vezes
  no turno de 9 DON!!).
- **Trava de 10 DON!!**: Stussy (3) trava um custo base 6 ou menos; Mr.3 de 4 (4) trava um custo 9 ou menos; virando
  3 DON!!, a Stussy trava um terceiro de qualquer custo [ACRE] (*uma fonte*; a Stussy não está na nossa lista).
- **No fim, com pouca mão, 2 Mr.3 de 4 em campo e ative os dois** [CAPT].
- **Buggy de 10 e o Teach**: ACRE diz que, se o Teach anular o [On Play], o Buggy de 10 fica em campo mesmo sem os 5.
  A nota escreve "Teach preto (P-100)", mas **o texto da carta desmente o número**: o P-100 anula ao atacar, no
  turno dele. Quem anula os [On Play] do oponente até o fim do próximo turno dele é o **Líder** Marshall.D.Teach
  OP09-081. Com o [On Play] anulado, a parte que manda o Buggy de 10 ao fundo também não acontece (pelo texto da
  carta).

### Ataque

- **A Alvida ataca primeiro** e anula o Blocker, a carta que dá poder ao Líder dele ou a que protege a mesa; depois o
  resto [ACRE, JP-CRAZY, DEMK, CDK-OSAKA em partida] (*várias fontes*). Antes de atacar com ela, decida se vai
  protegê-la [ACRE].
- **Anular antes de dar K.O.**: um Personagem anulado e K.O. no mesmo turno não ativa o [On K.O.] [ACRE] (*uma
  fonte*).
- **Fundo do deck vale mais que K.O.** contra Gunko (Shamrock volta do lixo) e Robin (ganha Vida com K.O.) [ACRE,
  JP-KAIHEI] (*duas fontes*; pelo texto das cartas).
- **Não atacar com a mesa cedo** (nos turnos de 5 e 7 DON!!) para o Buggy de 10 ficar [DEMK, JP-TRADE, JP-TAKO,
  ACRE registra as duas escolas, JP-CRAZY contra Xebec] (*várias fontes*). Do lado do oponente: "force o Buggy a
  atacar com os Personagens" [RED-1]; "jogadores bons de Buggy não atacam meus Personagens pequenos" [RED-1]. A
  revisão não falou disso; a nossa amostra tem 2,1 ataques por turno no de 7 DON!! (**ponto a conferir**).
- **Contra Líder de 5000 que defende bem, 8000 ou mais**; conte os Counters no lixo dele [ACRE]; contra a Linlin
  OP17-049 do Xebec, 6000 em vez de 5000 [ACRE, CAPT].
- **FLOSS** (lado do Spandam): o Buggy só atacou a mesa dele no fim, e "devia ter feito isso o jogo todo".

### Defesa, Counter e [Trigger]

- **Não gaste Counter cedo**: "dá para tomar as 2 ou 3 primeiras Vidas com segurança"; guarde os +2000 [ACRE, CAPT,
  DEMK] (*várias fontes*). Confirma o nosso registro (com 5 de Vida tomou 27 de 32 ataques).
- **Mas com muito Counter na mão, use**: "não adianta acabar o jogo com 12 cartas na mão" [ACRE].
- **Não gaste Blocker e mais um +2000 para salvar um Personagem que você repõe** [ACRE]; cuidado ao bloquear com o
  Mihawk cedo, o oponente ataca nele para tirar o corpo [DEMK]. Confirma o nosso registro (o Mihawk de 6 foi atacado
  58 vezes).
- **Crocodile & Mihawk**: protege qualquer Cross Guild de remoção por efeito, uma vez por turno por cópia, por 1
  carta da mão; não protege de K.O. em combate [ACRE, JP-KAIHEI, JP-TAKO, CAPT] (*várias fontes*; pelo texto da carta:
  "removido do campo por efeito do oponente"). Gaste a proteção só no Personagem cuja saída deixa menos de 4 de
  custo 5 no próximo turno [JP-TAKO].
- **The Prisoners Are Rioting!!**: Counter +4000 a um [Buggy], o Líder incluído (pelo texto da carta); serve para
  guardar os Counters de Personagem [DEMK, RED-2; lista do Svinci].
- **Boa Hancock do oponente** (EB05-028, faz descartar 4 quem tem 9 cartas ou mais): no espelho, fique abaixo de 9
  [CAPT, DEMK].
- **[Trigger]**: Hope e o Evento Cross Guild são "busca grátis" na Vida [DEMK, CAPT]. Nada mais sobre [Trigger].

### Descarte

- **Descarte o que trava**: Buggy de 10 sobrando, Evento, o Buggy de 7 [ACRE]; contra Franky, um Buggy de 10 (vale
  menos ali) para guardar Counter [ATRO-TOKYO, em partida]. Confirma a revisão ("primeiro as cartas sem Counter").
- **Emptee Bluffs**: CAPT manda ao fundo do deck **os Counters** no começo do jogo ("você vai dar a volta no deck e
  reencontrá-los") e usa os descartes do Líder e dos efeitos para as cartas travadas; com a mão boa, não usa. A
  revisão diz que o Estágio filtra **as cartas sem Counter**. **Discorda da revisão** (*uma fonte*).
- **I Pray For Your Success.** pede carta Baroque Works para a parte [Main] [ACRE] (pelo texto da carta).

### Erros e regras

- Esquecer de descartar ao usar o Líder [ACRE].
- O Líder não joga Mr.3 de 4, Stussy, Mr.4, Mr.7 nem Borsalino (não são Cross Guild) [ACRE, JP-TRADE] (pelo texto da
  carta).
- **O Mr.3 de 1 não acha o Mr.3 de 4** (o texto exclui "Mr.3(Galdino)") [ACRE] (pelo texto da carta). **O nosso
  registro diz que o Mr.3 de 1 "pegou" o Mr.3 de 4 14 vezes**: a contagem não bate com a carta, e vale conferir o que
  o arquivo grava nessa escolha.
- O Evento Cross Guild não acha o Mr.3 de 4 (não é Cross Guild) [ACRE] (pelo texto da carta).
- "Se você joga na ordem certa, o deck quase se joga sozinho" [ACRE].

---

## Parte 2: por confronto

Os nossos números são do global (fila `LWS1BillionBounty`). Os de fora, com a amostra que a fonte declara.

### Spandam OP18-079 (nosso 79%, 237 jogos; 5-1 na amostra)

- **Números de fora**: 69% [ACRE, sem amostra]; cerca de 70% [FLOSS, simulador]; 72% [JP-LGP, só o trecho]; 10-1 em
  copas online melhor de 1 [BOUNTY]. *Várias fontes*, todas abaixo do nosso número, todas favoráveis.
- **O que ele faz**: força bruta com os [Trigger] de remoção; cada remoção que o Crocodile & Mihawk segura custa uma
  carta da mão; conta a mão do Buggy e ataca quando ela acaba [FLOSS]. Tirar Alvida e Crocodile & Mihawk cedo
  [FLOSS].
- **Plano**: dois Crocodile & Mihawk em campo "é o jogo": a proteção é por cópia, e com dois seguram 2 remoções por
  turno [ACRE, CAPT] (*duas fontes*). Depois de 2 ataques, pare e reconstrua [ACRE]. Deixe sempre um Blocker [ACRE].
  Com 10 DON!!, o Buggy de 10 em vez do Líder para não gastar carta [ACRE]. Ataque a mesa dele mais cedo [FLOSS,
  do lado do oponente].

### Ms. All Sunday OP18-041 (nosso 77%, 109 jogos)

- Só RED-1 (o autor do tópico joga com ela, antes do banimento): reclama que a segunda Alvida anula o que o protegia
  e o Buggy de 10 tira qualquer carta. Sem número (*fórum*).

### Luffy OP18-022 (nosso 65%, 127 jogos)

- Nenhuma fonte trata.

### Saint Gunko OP18-060 (nosso 60%, 743 jogos)

- **Números de fora**: 60% (67% começando, 52% em segundo) [ACRE, sem amostra]; 62%, o melhor confronto do Buggy na
  semana [SJ, sem amostra por confronto]; 55,6% (10-8) em torneio e 59% na ladder [ANNIN]. *Várias fontes*, batem com
  o nosso.
- **O que ele faz**: Saint Killingham OP18-064 trava 2 atacantes (um de 7000 de poder base ou menos e um de 5000 ou
  menos); Shamrock OP18-119 e Killingham voltam do lixo; uma carta de K.O. em custo base 4 ou menos, nome incerto
  [ACRE] (pelo texto das cartas, Killingham e Shamrock).
- **Plano**: 2 Alvidas (a Killingham trava uma); fundo do deck, não K.O. (Buggy de 10 e Mr.4); anular antes de dar
  K.O.; um +2000 para proteger o Blocker [ACRE] (*uma fonte*, com uma partida de top 16 que ela conta).

### Luffy OP13-001 (nosso 56%, 418 jogos)

- RED-1 e JP-TAKO falam de um "Luffy vermelho/verde" desfavorável, antes do banimento (o deck perdeu a Bonney). Na
  nossa base, o OP13-001 e o Luffy & Ace ST30-001 são vermelho/verde; a fonte não diz qual. JP-TAKO: não ataque com
  os grandes, deixe-os em pé, acumule custo 5 e vire no turno do Buggy de 10 (*uma fonte*, formato anterior).

### Rocks.D.Xebec OP17-039 (nosso 56%, 826 jogos; 4-0 na amostra)

- **Números de fora**: 50% (57% começando, 42% em segundo) [ACRE, sem amostra]; 25-19 em copas online [BOUNTY]; o
  Buggy fez 16-10 contra ele em torneio na semana de 23 a 30/11 [ANNIN]; "equilibrado" [FLOSS]; "um dos melhores
  decks contra o Buggy" [CAPT]; favorável começando [DEMK]. As fontes se dividem entre equilibrado e levemente
  favorável; o nosso é levemente favorável.
- **O que ele faz**: Edward.Newgate OP17-040 (+3000 ao Líder dele por 1 carta), Shiki OP17-048 ([Rush: Character],
  -3000 num nosso ao atacar ou ao ser atacado), Gloriosa OP17-046 (fundo do deck em custo 5 ou menos), Kyo OP17-045
  (salva Personagem dele de remoção por 2 cartas, sem limite por turno), Captain John OP17-044 (virado, só ele pode
  ser atacado), Charlotte Linlin OP17-049 (+1000 na defesa por 1 carta), Kaido OP17-042 (-3000), Stussy (trava)
  [ACRE, CAPT, JP-CRAZY] (pelo texto das cartas).
- **Plano**: começar [ACRE, DEMK, CAPT]. Duas Alvidas na mesa [JP-CRAZY, DEMK]. A Alvida anula Kyo, Newgate, Linlin ou
  Kaido antes de remover [ACRE, CAPT, DEMK, JP-CRAZY] (*várias fontes*). **No turno de 7 DON!!, não ataque: deixe
  Alvida e Mihawk em pé**, porque o Shiki só ataca Personagem virado [ACRE, JP-CRAZY] (*duas fontes*). O Shiki não sai
  com o Mr.4 (custo 7); só Mr.3 de 4 e Buggy de 10 [JP-CRAZY] (pelo texto da carta). Não bloqueie o Shiki com o
  Mihawk; use Counter [ACRE, CAPT]. Espere os dois Shiki usarem o efeito e mande ao fundo; o ideal é o Shiki que ainda
  não usou [ACRE, CAPT]. Com a Linlin em campo, ataque com 6000 [ACRE, CAPT]. Contra o John, a Alvida ataca nele e o
  anula [ACRE]. Crocodile & Mihawk antes do Mihawk de 6 por causa da Stussy [DEMK]. O que ganha do lado do Xebec:
  pôr coisas demais para uma Alvida só anular [CAPT, RED-1].

### Espelho (nosso 50%, 506 jogos; 2-2 na amostra)

- **Números de fora**: 50% (65% começando, 35% em segundo) [ACRE]; 66% e 33% [CDK-OSAKA, simulador]. *Duas fontes*,
  sem amostra.
- **Plano**: a Alvida anula o Crocodile & Mihawk dele, e o Buggy de 10 passa [ACRE, DEMK, CDK-OSAKA em partida]
  (*várias fontes*). Em segundo: **Mr.3 de 4 no turno 2, em pé**, que trava uma Alvida no turno 4; **Crocodile &
  Mihawk em número igual às Alvidas dele mais 1**; baixar 2 Blockers de uma vez; o alvo do Buggy de 10 é quase sempre
  a Alvida dele [JP-CRAZY] (*uma fonte*). Buggy ST25-004 ajuda quem vai em segundo [CDK-OSAKA]. Boa Hancock em
  segundo [DEMK]. Na final de Osaka, quem começou não achou a Alvida em dois turnos e perdeu [CDK-OSAKA] (*só visto
  em partida*).

### Enel OP15-058 (nosso 49%, 369 jogos)

- JP-TAKO (formato anterior, sem números) dá o Enel roxo como levemente desfavorável e manda calcular qual
  Personagem, se sair, deixa menos de 4 de custo 5 para o turno seguinte, e só protegê-lo. Na nossa base, o OP15-058 é
  roxo; a fonte não dá o número. JP-OPCK sugere a Alvida OP12-042 (fundo do deck em custo base 1 ou menos) se os decks
  de Personagem de custo 1, "como o Enel", crescerem, sem dizer qual Enel. *Uma fonte* cada.

### Sabo OP13-004 (nosso 44%, 203 jogos)

- Nenhuma fonte trata.

### Law OP14-001 (nosso 43%, 263 jogos; 1-2 na amostra)

- Um comentário do RED-1 (antes do banimento) dá o "Law vermelho" como um dos piores ("o Law me destruiu ontem").
  JP-CRAZY cita o Koby de 1 do Law vermelho entre as cartas de proteção que a Alvida anula (nome incerto). SJ: Law
  com 56% de vitória geral, o maior da lista da semana. *Fórum e uma fonte*.

### Nico Robin EB05-010 (nosso 43%, 236 jogos)

- O Líder dela ganha Vida quando um Personagem "Wisdom" sem [Blocker] sofre K.O.: fundo do deck não dá a cura
  [ACRE] (pelo texto da carta). Mr.4 contra ela, "cuidado com a Robin de 4" (nome incerto) [JP-OPCK]; Buggy de 7
  "contra agressivo", citando a Robin verde/amarela [CAPT]. *Uma fonte* cada; sem número.

### Luffy ST10-002 (nosso 41%, 512 jogos; 2-1 na amostra)

- **Números de fora**: 40% (45% começando, 34% em segundo) [ACRE]; 39% contra "Luffy vermelho" [JP-LGP, só o
  trecho; não diz qual]. Batem com o nosso.
- **Plano**: Mr.3 de 4 trava um atacante grande e o Buggy de 10 tira o outro; o Buggy de 10 é a melhor resposta ao
  Luffy de 10 do "turno extra" (pela descrição, OP05-119, que tem esse efeito); manter o Mihawk vivo: tomar um
  ataque, bloquear e dar Counter no outro [ACRE] (*uma fonte*).

### Franky OP18-021 (nosso 36%, 285 jogos; 1-0 na amostra)

- **Números de fora**: 36% (Franky 64%) [SJ, sem amostra por confronto]; 44% em segundo e 33% começando [ACRE];
  0-9 em copas online melhor de 1 [BOUNTY e ANNIN, mesmos jogos]; "perde para Franky" [FLOSS]. Campeão de Alicante foi
  um Franky, que eliminou o Buggy no top 4 [ACRE, OPTCG-ALI]; o Franky venceu a final de Tóquio contra o Buggy
  [ATRO-TOKYO]. *Várias fontes*: o pior confronto, como na nossa tabela.
- **O que ele faz**: o Luffy PRB02-005 tira 1 DON!! no turno de 5 de quem começa (pelo texto da carta); o Líder dá
  +3000 de Counter aos Estágios na mão (pelo texto da carta); o Zoro & Sogeking OP18-027 impede um Personagem de
  custo 6 ou menos de ser virado, e o Mihawk não bloqueia (pelo texto da carta); ataques repetidos de 7000 que pedem
  várias cartas cada [ATRO-TOKYO]; tenta provocar o ataque tudo-ou-nada [ATRO-TOKYO].
- **Plano**: ir em segundo [ACRE, ATRO-TOKYO] (*duas fontes*); ataques de 8000 ou mais (7000 ele defende com um
  Estágio); vários ataques médios em vez de um grande; mais Mihawks; Mr.3 de 4 nos atacantes; o Buggy de 10 pesa
  menos aqui; não deixar corpos virados; não gastar dois +2000 para salvar uma Vida cedo, porque ele não joga
  Counter +2000 [ACRE]. Dois Mr.3 de 4 travando dois atacantes em vez do tudo-ou-nada [ATRO-TOKYO, opinião do
  comentarista]. A revisão: Alvida de 4 na mão e Gravity Blade guardada; nenhuma fonte fala dessas duas cartas contra
  o Franky.

### Luffy & Ace ST30-001 (nosso 30%, 182 jogos)

- **Números de fora**: 1-8 em copas online melhor de 1 [BOUNTY e ANNIN, mesmos jogos]. Confirma o lado.
- Buggy de 7 "só contra agressivo" [CAPT]; a revisão já pede o Buggy de 7 e a Gravity Blade. Nenhuma fonte traz
  plano para este confronto.

### Outros Líderes que as fontes citam

- **Luffy verde/roxo EB02-010**: 52,2% para ele (12-11, 23 jogos da ladder, antes e depois do banimento)
  [JP-KAIHEI]. O Sanji OP18-026 se descarta no lugar de um Straw Hat Crew que sairia por efeito: absorve Gravity
  Blade e Buggy de 10; todos os Personagens dele têm custo 6 ou menos, no alcance da Gravity Blade [JP-KAIHEI] (pelo
  texto das cartas).
- **Marshall.D.Teach OP09-081**: o Líder anula os [On Play] do Buggy; o Buggy de 10 fica em campo mesmo sem os 5
  [ACRE] (o número da nota estava errado; ver "Fim de jogo").
- **Verdes** (Jinbe, Carrot), **Shirahoshi**, **Boa azul/amarela** (Blockers vindos de [Trigger]): comentários de
  fórum [RED-1], sem número.
- **Formato anterior** [JP-TAKO]: Kaido roxo favorável, Enel amarelo favorável, Hancock azul/amarela equilibrado,
  Shirahoshi verde/amarela levemente desfavorável.

## Padrões que se repetem

1. **A Alvida de 9 decide**: mulligan, busca, "dois turnos sem Alvida é derrota" (*várias fontes*).
2. **A ordem do turno**: Personagens antes da Alvida (*várias fontes*), como a revisão.
3. **Deixar a mesa em pé** até o Buggy de 10 ficar (*várias fontes*), contra o que a amostra mostra no turno de 7.
4. **Fundo do deck, não K.O.**, contra quem joga do lixo ou ganha com K.O. (*duas fontes* e o texto das cartas).
5. **A Alvida ataca primeiro e anula a proteção**; o oponente responde pondo coisas demais para ela anular.
6. **Franky**: o pior confronto em todas as fontes; ir em segundo contra ele (*duas fontes*).
