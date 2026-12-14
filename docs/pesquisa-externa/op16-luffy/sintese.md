# Síntese das fontes externas: Monkey.D.Luffy Verde/Azul (OP16-022)

Escrito em 14/12/2026 a partir das três notas do pesquisador (`notas/stats.md`, `notas/fontes-en.md`,
`notas/fontes-jp.md`). O guia-base é a versão interna revisada em 07/12/2026 (`data/decks/meta/fontes/op16-luffy.md`).
O texto de toda carta citada foi conferido na nossa base (`card.py`); onde o texto da carta desmente a fonte, está
dito. O que é conclusão minha a partir do texto das cartas vem marcado **(pelo texto da carta)**.

Pesos depois das siglas: *várias fontes* (3 ou mais independentes), *duas fontes*, *uma fonte*, *só visto em
partida* (o autor fez numa partida, não recomendou como regra). Listas iguais publicadas em dois sites (a lista
campeã de 26/11 no OPDECKS e no GUMGUM) contam como uma fonte.

**Aviso que vale para o arquivo todo: quase todo o material com conselho é do formato anterior.** O Líder saiu no
OP16 (fim de maio de 2026), foi o mais jogado daquele formato e quase sumiu no OP17 e no OP18 (0,5% a 1% das
partidas). Do formato atual (OP18) há só um vídeo com jogos (AGRE, 02/12), a estatística de ladder (OPTCGWS), listas
sem comentário (OPDECKS, RUSH-FS, GUMGUM, ONEGG) e a descrição de uma partida do lado do Buggy (BUGGY-MDB). Os
jogadores com resultado presencial falando do próprio deck (ADAM, TRUS, ROI, ABYSS, GABU) são todos de OP16 ou OP17,
contra um meta que mudou (Nami, Teach, Rosinante, Mihawk verde). O plano do deck não mudou; os confrontos, em grande
parte, sim. O "gumgum.gg" (sigla GUMGUM) é um site de listas de fora, sem relação com o nosso projeto.

Ordem de peso usada, do maior para o menor:

1. Jogador com resultado presencial falando do próprio deck: ADAM (top 8 do Regional do México, OP16), TRUS (top 4
   da CS de Hokkaido, OP16), ROI (1º numa Flagship, OP17), ABYSS (7-2 na CS de Fukuoka, OP16). GABU (1º na CS de
   Osaka) só tem o resultado: o conteúdo é pago.
2. Estatística com amostra declarada: OPTCGWS (1.676 jogos de ladder, OP18), STCG-1 e STCG-2 (326 listas de
   torneio, OP16), ONEGG (28 partidas, pequena demais), e as listas de torneio do OPDECKS, RUSH-FS e GUMGUM.
3. Jogador de simulador com jogos reais: AGRE (OP18, três partidas ganhas).
4. Artigo ou wiki sem credencial com o deck: TCGP (usa a lista campeã de um Treasure Cup), RUSH, ONEH, BANCHI (tem
   resultado com outros decks), PORTAL.
5. Teoria de antes do lançamento: BANDAI, YUYU.
6. Fórum: RED-RAPH, só pelo que o STCG-1 cita.

## Fontes usadas

| Sigla | Autor ou canal | Data | Tipo | Credencial | URL |
|---|---|---|---|---|---|
| AGRE | Agre (YouTube) | 02/12/2026 (OP18) | lista comentada + 3 partidas no simulador (Buggy, Luffy ST10-002, Xebec) | nenhuma de torneio; ganhou as três | https://www.youtube.com/watch?v=WOMq-KPYjMg |
| ADAM | Vampyr Gaming com Adam | 30/06/2026 (OP16) | entrevista com lista | top 8 do Regional do México (1º no suíço); top 16 em Toronto | https://www.youtube.com/watch?v=Yxjax_ZAspE |
| TCGP | Joshua Calixto (TCGplayer) | 17/07/2026 (OP16) | artigo-guia | criador de conteúdo; lista do 1º de um Treasure Cup (10-0) | https://www.tcgplayer.com/content/article/Blue-Green-Luffy-Deck-Guide-One-Piece-Card-Game/b95e6516-819c-47d2-93d7-ccdd36caf43c/ |
| BUGGY-MDB | Maxwell D. Burton | 20/11/2026 (OP18) | partida de ladder, lado do Buggy | nenhuma; só a descrição abriu | https://www.youtube.com/watch?v=60xBZdCS1UU |
| BANDAI | Bandai, "Recommended Decks" | 12/06/2026 (OP16) | lista oficial comentada | fabricante; teoria | https://en.onepiece-cardgame.com/feature/deck/deck_103.php |
| RED-RAPH | r/OnePieceTCG, "Resources & Cheatsheets from a Multiple-Time Champion" | OP16 | fórum | diz ser campeão várias vezes; **não abriu**, só o que o STCG-1 cita | https://www.reddit.com/r/OnePieceTCG/comments/1uw6z4x/blue_green_luffy_resources_cheatsheets_from_a/ |
| OPTCGWS | OPTCG Web Sim, página do Líder | 22/11 a 10/12/2026 (OP18) | estatística de ladder | 1.676 jogos, 46% de vitórias | https://optcgwebsim.com/decks/op16-022-monkey-d-luffy/ |
| OPDECKS | opdecks.xyz, Líder e 3 listas | 11/11 a 26/11/2026 (OP18) | listas de torneio de loja (Japão) | agregador; 0,5% dos resultados do OP18 | https://www.opdecks.xyz/leader/monkey-d-luffy-op16-022 |
| OPDECKS-WM | opdecks.xyz, matriz de confrontos | dez/2026 (OP18) | estatística de ladder | o Líder não está na matriz | https://www.opdecks.xyz/winmatrix |
| ONEGG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneio | 5 listas, 28 partidas ("too few to rate") | https://onepiece.gg/meta/op16-022-monkeydluffy/ |
| GUMGUM | gumgum.gg (site de listas de fora, sem relação com o projeto) | 16/11 a 26/11/2026 (OP18) | listas de torneio | 4 listas; só a tabela abriu | https://gumgum.gg/one-piece/decklists/leader/OP16-022/monkey-d-luffy/OP18 |
| STCG-1 | Shonen TCG, "OP-16 Green Blue Luffy Deck Guide" | 04/06, revisto 19/10/2026 (OP16) | artigo com estatística de torneio | redação; 238 eventos, 326 listas | https://www.shonentcg.com/blog/op-16-luffy-deck-guide |
| STCG-2 | Shonen TCG, "OP-16 Impel Down Luffy Deck Guide" | 24/06, revisto 21/10/2026 (OP16) | artigo (lista da Bandai x listas de torneio) | redação; mesma base | https://www.shonentcg.com/blog/op-16-impel-down-luffy-deck-guide |
| RUSH-FS | Card Rush, lista de T_TOSA_TCG | 20/11/2026 (OP18) | lista de torneio | 1º numa Flagship de 17 jogadores; sem texto | https://cardrush.media/onepiece/decks/2286 |
| PORTAL | TCG Portal | atualizado 25/11/2026 | estatística + guia | wiki de dados; base de listas do OP17 | https://tcg-portal.jp/onepiece/deck-guides/82 |
| RUSH | Card Rush (redação) | 06/10/2026 (OP17) | guia de loja + adoção | 11 listas de torneio | https://cardrush.media/onepiece/articles/39 |
| ROI | ろい (note; só a parte grátis) | 14/09/2026 (OP17) | guia pago | 1º numa Flagship, 4-1 no classificatório de loja | https://note.com/moneyzerodome/n/n5b7e589842ea |
| ONEH | ワンハッピー編集部 | 30/07/2026 (OP16) | guia de loja | lista do 1º da CS de Osaka; texto da redação | https://www.onehappy.co.jp/blog/blue-green-luffy/ |
| GABU | がぶ (note; só a introdução) | 26/07/2026 (OP16.5) | guia pago | 1º na CS de Osaka (11 vitórias seguidas) | https://note.com/clean_tulip152/n/n9d36e3187a21 |
| ABYSS | あび (note, inteiro) | 12/07/2026 (OP16) | relato de 9 partidas | 7-2 na CS de Fukuoka (14º); 5 Flagships ganhas | https://note.com/abyss_but/n/n474542938c75 |
| BANCHI | ばんちき (note, inteiro) | 26/06/2026 (OP16) | guia grátis | top 8 em CS de Hiroshima com outros decks | https://note.com/akaban_vault/n/n8e9dc360e255 |
| TRUS | とらす (note; parte grátis) | 13/06/2026 (OP16) | guia pago | top 4 na CS de Hokkaido (06/06/2026) | https://note.com/trus_poke/n/nc56e26aeecb9 |
| YUYU | ぐでたま (Yuyu-tei) | 29/05/2026 (lançamento) | apresentação de deck | teoria | https://yuyu-tei.jp/show/opc/content/26749 |

## Parte 1: por capítulo

### Lista

**Confirmam o guia:**

- **8 Prisoner of Impel Down** é o número de quase todo mundo [ADAM ("oito é o mínimo"), TRUS ("8 é o número certo"),
  STCG-1 ("não corte Prisoner por tech"), OPDECKS (as três listas de OP18), RUSH-FS, AGRE; RUSH média 8,64; PORTAL
  8,7; OPTCGWS de 6 a 10]. *Várias fontes.* Duas listas campeãs de Treasure Cup do OP16 jogavam 9 [STCG-1, TCGP]; a
  lista da Bandai, 10 [BANDAI].
- **O núcleo** (4 Luffy de 1, 4 Mr.1, 4 Mr.2, 4 Crocodile, 4 Mr.3 de 4, 4 Buggy de 5) está em todas as listas
  [STCG-1 (100% e 95%), OPDECKS, RUSH-FS, AGRE, OPTCGWS]. *Várias fontes.* **Domino** (4) e **Hancock de 4** (2)
  estão em 98% dos jogos das 30 listas mais jogadas no ladder [OPTCGWS] e nas listas de OP18 [OPDECKS, AGRE,
  RUSH-FS]. *Várias fontes.*
- **Brook em 1** é o comum [STCG-1: 88% das 326 listas do OP16; RUSH: 100% das 11 do OP17, média 1,09; OPTCGWS: 69%
  dos jogos no OP18; PORTAL 67%]. *Várias fontes.* O motivo é o da revisão: vira uma carta do oponente e se descarta
  para desvirar um atacante [STCG-1, AGRE, ROI].

**Acrescentam ou discordam:**

- **Hancock de 7 em 2 (a lista de referência tem 1, por escolha da revisão).** No OP18, as três campeãs de loja do
  OPDECKS, a campeã do Flagship de 20/11 [RUSH-FS], a lista do AGRE e a "top list" do OPTCGWS jogam 2. AGRE: "muita
  gente cortava esta carta; discordo fortemente; nunca vou ter menos que duas". No formato anterior: 3 [ADAM, ROI,
  ONEH], 4 [BANCHI], 1 [TRUS, que explica: o turno em que ela entra trava o resto, e o deck não tem como jogar fora
  cartas sem Counter]. PORTAL dá média de 2,7 (listas do OP17). *Várias fontes* para 2 ou mais. Discorda da escolha da
  revisão (que ficou com a lista de 1), sem discordar de nenhuma regra dela.
- **Mr.3 de 2 (ST30-014) em 3, não 4**: as três campeãs do OPDECKS, AGRE ("pensei em 4, mas via demais"), ADAM, ROI e
  a lista do TCGP; RUSH-FS joga 2. *Várias fontes.* É a vaga que a segunda Hancock de 7 ocupa nas listas de OP18.
- **Demon Aura (OP12-037)**: fora das três campeãs do OPDECKS, da RUSH-FS e da do AGRE; dentro da "top list" do
  OPTCGWS (62% dos jogos), em 81,8% das listas do RUSH e em 66% das do STCG-1. AGRE a acha "perfeitamente válida" numa
  versão agressiva e prefere o Brook porque "geralmente se precisa virar uma coisa só". *Várias fontes* dos dois
  lados.
- **Gum-Gum Rain (OP02-068)**, que a lista não tem: ADAM ("obrigatória"; diz que ganhou 3 ou 4 jogos), BANCHI (o deck
  tem poucas formas de jogar fora as cartas sem Counter e trava no fim), RUSH (81,8% das listas), STCG-1 (61%),
  OPTCGWS (49% dos jogos), RUSH-FS, a campeã de 11/11 do OPDECKS e a lista do ONEGG. AGRE a vê só como opção por ser
  Impel Down. *Várias fontes.* Pelo texto da carta: Evento de custo 0, tipo Impel Down (os buscadores acham), [Counter]
  descartando 1 carta da mão: +3000; [Trigger]: devolve à mão um Personagem de custo 2 ou menos.
- **Gravity Blade em 2 (a lista tem 1)**: AGRE, ADAM e a campeã de 14/11 do OPDECKS. Presença: 68% [STCG-1], 65%
  [OPTCGWS], 67% [PORTAL], 45% [RUSH]. ADAM: "a melhor carta quando você a tem, em todo confronto menos o Enel". AGRE
  diz que o [Trigger] dela "quase nunca aparece". *Várias fontes* para jogar; *duas* para 2 cópias no OP18 ou perto.
- **Let's Go!! de 2 a 4 (a lista tem 3)**: 2 [AGRE, ADAM ("nunca menos de dois"), ROI ("para não depender demais"),
  "top list" do OPTCGWS], 3 [TRUS, ONEH, duas campeãs do OPDECKS], 4 [a campeã de 26/11 do OPDECKS, RUSH-FS]; médias de
  3,1 [RUSH] e 3,7 [PORTAL]. Divididas; o 3 da lista fica no meio.
- **Ivankov (OP16-026)**: 0 [AGRE, duas campeãs do OPDECKS, RUSH-FS], 2 [a campeã de 26/11, a "top list" do
  OPTCGWS], 31% dos jogos [OPTCGWS]. TRUS (4) e BANCHI (poucas) o querem para o turno de 4 DON!! em segundo sem
  Crocodile nem Buggy. A lista tem 1. Sem divergência forte.
- **Jinbe (OP16-027)**: 2 na RUSH-FS (no lugar de 2 Mr.3 de 2), 4 na do TRUS ("um Mr.1/Mr.2 com 2000 de Counter").
  ADAM vai cortá-lo ("não compra, não dá DON!!") e TCGP o acha "geralmente pior que o Mr.3 de 2". *Várias fontes* de
  que é carta de gosto. Na nossa média ele já ficou de fora (0,57).
- **Brook em 2**: ADAM ("se quero ver uma carta, jogo duas"), ROI (2 Brook e 3 Hancock de 7 para um "segundo caminho
  de letal" que não dependa do Let's Go!!), ONEH (lista campeã de Osaka). Sem Brook: a campeã de 26/11, a lista do
  ONEGG, BANCHI, TRUS. *Várias fontes* dos dois lados; todas do formato anterior, menos as duas listas sem Brook.
- **Tech de fora** (todas conferidas no texto da carta):
  - **Diable Jambe Flambé Shot (OP18-040)**, Evento de 4: K.O. num Personagem virado de custo 7 ou menos. Com o Líder,
    "sai por 2 na maioria das situações" [AGRE, 2 cópias]. Uma lista do ladder com 2 fez 33% em 30 jogos [OPTCGWS].
    Não é Impel Down: os buscadores não acham (pelo texto da carta). *Uma fonte* que recomenda.
  - **Mr.3 OP16-037** (de 2, Impel Down; ao entrar vira um Personagem do oponente de custo 5 ou menos): AGRE testou
    para virar o alvo antes da Flambé Shot; 33% das listas [PORTAL]; 1 na lista campeã de Osaka [ONEH]. Pelo texto da
    carta, virar não passa pelo Kyo (OP17-045), que troca qualquer remoção por 2 cartas da mão: só cria o alvo virado
    que a Flambé Shot pede. O AGRE fala em "passar por proteção"; o texto não sustenta isso para o Kyo.
  - **Luffy de 4 (ST30-012)**: [Rush] por 1 DON!! e, ao atacar, vira um [Blocker] do oponente. AGRE: o golpe a mais
    contra Spandam; pune Buggy e Gunko com 1 ou 2 Blockers. ADAM ("caro demais") e TCGP ("resolve um problema que o
    deck não tem") contra. A lista do ONEGG tem 1. *Fontes divididas.*
  - **Gum-Gum Twin Jet Pistol (OP16-039)**: dá [Double Attack] a um [Monkey.D.Luffy] (o Líder é um) e, com Líder
    Impel Down, vira até 2 Personagens do oponente de custo 3 ou menos. AGRE fala em "limpar" o campo baixo do Law; pelo
    texto da carta ela vira, não tira. Na campeã de 14/11 [OPDECKS] e numa lista do ladder [OPTCGWS].
  - **Gum-Gum Jet Culverin (OP11-061)**: fundo do deck num custo base 4 ou menos. Contra Enel (Reiju, Franky) e no
    espelho [TCGP, ABYSS; listas do STCG-1 e do TCGP]. Formato anterior.
  - **Crocodile de 6 (ST30-010)**, [Blocker]; um Personagem virado do oponente não desvira: contra Blockers [TRUS, 2
    cópias]. *Uma fonte.*
  - **Miss Olive (OP16-050)**, Impel Down de 5 com [Blocker], devolve um Personagem para comprar 2 e descartar 1
    [BANCHI; 9% das listas do RUSH]. *Uma fonte.*
  - **Electrical Luna** e **I Know You're Strong** (as duas na nossa média, fora da melhor lista): AGRE acha o I Know
    You're Strong "tempo negativo", útil só contra Gunko; ADAM prefere o Gravity Blade ("tira em vez de adiar"); TCGP:
    "Hancock e o Mr.3 de 4 costumam ser todo o congelamento de que você precisa"; BANCHI: a Luna combina mal com Mr.3
    de 4 e Hancock de 7, que já impedem de virar. *Várias fontes* contra. Confirma a lista da revisão, sem as duas.
  - **Gloriosa (OP17-046)** e **Miss Buckingham Stussy (OP17-054)** aparecem em listas (2 Gloriosa e 1 Stussy na do
    ONEGG; 2 Gloriosa numa do OPTCGWS, 44% em 63 jogos). Pelo texto da carta, nenhuma das duas é Impel Down: em campo,
    desligam o Líder, como o Brook. AGRE testou a Gloriosa e a tirou: "pode ficar presa no campo e arruinar o jogo".
  - **Gum-Gum Champion Rifle (EB01-028)**: na lista do TCGP; AGRE a descarta (o formato tem buscadores baratos demais
    para o oponente devolver à mão).

**Listas vencedoras de fora (variantes):**

- **1º no Standard Battle da cardshop Starch, 26/11/2026, 6 jogadores** [OPDECKS, GUMGUM]: 3 Mr.3 de 2, 2 Hancock de 4,
  2 Ivankov, 2 Hancock de 7, sem Brook, 4 Let's Go!!, 1 Gravity Blade, sem Demon Aura. A mais recente com resultado.
- **1º no EGB da Cardbox (11/11) e no Meetup Battle da Function cards (14/11)** [OPDECKS]: 3 Mr.3 de 2, sem Ivankov,
  1 Brook, 2 Hancock de 7, 3 Let's Go!!, 1 ou 2 Gravity Blade, mais 1 Gum-Gum Rain ou 1 Twin Jet Pistol.
- **1º numa Flagship de 17 jogadores, 20/11/2026** [RUSH-FS]: 2 Jinbe no lugar de 2 Mr.3 de 2, sem Ivankov, 2 Hancock
  de 7, 4 Let's Go!!, 1 Gum-Gum Rain no lugar de Demon Aura e Gravity Blade.
- **A do AGRE (02/12, simulador)**: 3 Mr.3 de 2, 2 Hancock de 7, sem Ivankov, 2 Let's Go!!, 2 Gravity Blade, 2 Flambé
  Shot, sem Demon Aura.
- **No ladder** [OPTCGWS]: a lista mais usada (24 jogadores, 75 jogos, 47%) é "quase a nossa": 2 Let's Go!! e 1
  Gum-Gum Rain no lugar do terceiro Let's Go!!. A "top list" (50%, sem número de jogos) tem 1 Hancock de 4, 2 Ivankov,
  2 Hancock de 7, 1 Gum-Gum Rain, 2 Let's Go!! e não tem Gravity Blade.
- Todas as listas de loja e a RUSH-FS são de antes do banimento de 27/11. O ponto comum: **+1 Hancock de 7 e −1 Mr.3
  de 2** em relação à nossa.

### Quem começa e mulligan

- **Em segundo**: "basicamente, vá em segundo" [RUSH], "ir em segundo é o ideal" [TCGP], e AGRE, BANDAI, ROI
  (Crocodile "no turno 2 indo em segundo"), TRUS e BANCHI (Ivankov no turno 2 em segundo). *Várias fontes.* O motivo
  que todas dão: com 2 DON!! no primeiro turno, baixe um de 2, ative o Líder para desvirar 2 e baixe outro de 2 ou o
  Luffy de 1: "dois atacantes no turno 1" [AGRE, BANDAI, RUSH, TCGP]. Pelo texto da carta, a conta fecha: o Líder pede
  só Personagens Impel Down em campo e desvira até 2 DON!!. **Confirma a leitura da revisão** ("curva par" lida como
  ir em segundo), que a revisão não disse com essas palavras.
- **Exceção, Enel OP15-058**: TRUS indica começar (começando, um pouco desfavorável; em segundo, desfavorável); ADAM
  diz que é o único confronto em que perder o dado pesa (~45-55 com o dado, ~38 sem). *Duas fontes*, formato anterior.
  ADAM também começaria contra Nami (fora do meta atual).
- **Começando**: o plano é o Buggy de 5 com Prisoner no turno de 5 DON!!, ou o Crocodile se não houver Buggy [TCGP,
  AGRE ("Buggy é basicamente o único jeito de vencer indo primeiro"), TRUS ("quero o Buggy em todo confronto até o
  turno 3, indo primeiro ou segundo"), ONEH]. *Várias fontes.* Contra o Xebec, começando, "precisa vencer muito
  rápido"; em segundo, "você se desenvolve e vence devagar" [AGRE]. *Uma fonte.*
- **Nossos números**: começando 3-2, em segundo 2-4 (11 jogos). Nenhuma fonte de fora traz taxa separada por quem
  começa (OPTCGWS não separa).
- **Mulligan pelos de 2**: Luffy de 1, Mr.1 e Mr.2 [RUSH, ADAM ("se você não os vê contra Kaido, você perde"), STCG-1
  e STCG-2 (cálculo: o núcleo de 12 cartas está na mão de 5 em 76% e em 94% com a troca), RED-RAPH pelo STCG-1].
  *Várias fontes.* **Confirma a revisão.**
- **Mulligan pelo Buggy de 5**: AGRE, começando: "estou fazendo mulligan duro por formas de achar o Buggy"; ADAM:
  "perder o Buggy no 5 é das coisas que mais odeio no deck; então faço mulligan por ele"; TRUS (Buggy até o turno 3);
  RED-RAPH (Mr.2, Crocodile e Buggy na mão inicial contra Nami). *Várias fontes* (dois jogadores de torneio do OP16,
  um de simulador do OP18). **Acrescenta à revisão**, que não disse quais mãos se trocam. Pelo texto da carta, o Luffy
  de 1, o Domino e o Ivankov acham o Buggy (todos buscam Impel Down).

### Começo de jogo

- **Crocodile em laço**: ataque com o Mr.1 ou o Mr.2, baixe o Crocodile, devolva à mão o de 2 que atacou e baixe de
  novo: compra outra carta e o corpo volta **em pé**, então o oponente não pode trocar nele [TCGP ("o importante é
  rebaixar em pé"), ADAM, ONEH, TRUS, AGRE]. *Várias fontes.* Bate com a nossa amostra (Mr.1 em 14 escolhas depois do
  Crocodile). ADAM: com 5 DON!!, se você quer bater na Vida sem dar campo, o Crocodile ganha carta e não expõe corpo; o
  Buggy baixado sem atacar perde tempo. AGRE também devolve o Mr.3 de 2 ou a Hancock de 4 para usar de novo.
- **Crocodile no turno de 4 DON!! em segundo**: "a carta que quero no turno 2 indo em segundo" [ROI], 6000 no turno 2
  [TRUS], "especialmente indo em segundo" [AGRE]. *Várias fontes.* Bate com a amostra (5 vezes em 6 turnos de 4 DON!!).
- **Mr.2 antes do Mr.1**: o Mr.2 não tem Counter e o Mr.1 tem (+1000), então se baixa o Mr.2 e se guarda o Mr.1
  [ADAM, TRUS, TCGP ("um pouco melhor de baixar")]; o Mr.2 ataca copiando o Líder do oponente e "sempre pede 2000"
  [ONEH]. *Várias fontes.* Mas **contra Líder que sobe de poder, guarde o Mr.2** [TRUS, AGRE, TCGP, BANCHI]. *Várias
  fontes.* TRUS acha o Mr.1 melhor em campo (2000 de base, ataca pequenos sem DON!!). Na nossa amostra, nos turnos de 3
  DON!! saiu mais o Mr.1 (4) que o Mr.2 (2). A revisão não comentou a ordem.
- **Compre antes de buscar**: baixe os de 2 que compram antes do buscador, para ter a chance de comprar um Luffy de 1
  [AGRE, "acho"]. *Uma fonte, com dúvida do autor.*
- **Luffy de 1 com nomes diferentes**: evite baixá-lo com nomes repetidos no campo [AGRE, BANDAI]; o bônus conta o
  próprio Luffy de 1 e o Brook [AGRE]. "A carta que dá consistência", 4 cópias sempre [ADAM]; "a melhor carta para
  abrir indo primeiro" [TCGP]. *Várias fontes.*
- **Jogue os buscadores quando não vai atacar** [AGRE, só visto em partida: errou ao baixar o Mr.2 em vez de devolver
  o Domino com o Crocodile].
- **Ivankov no turno de 4 DON!! em segundo**, sem Crocodile nem Buggy [TRUS, BANCHI]. *Duas fontes.* Mas "muitas
  vezes não há dois de 2 na mão para usar os 2 DON!! do Líder" [BANCHI].

### Meio de jogo

- **O Líder**: "pague um Personagem, desvire dois dos DON!! gastos e pague outro: todo Impel Down de 2 sai de graça
  uma vez por turno" [STCG-2]; "leia como: a carta que você joga custa 2 a menos", com o cuidado de que os DON!!
  precisam estar virados para desvirar [AGRE]. Os 2 DON!! podem virar carta (Mr.1, Mr.2, Mr.3 de 4) em vez de ataque
  [TRUS]. *Várias fontes.* Confirma "ative em todo turno".
- **Hancock de 4 (EB05-028)**: "devastadora". Rocks e Buggy compram muito e chegam a 9 cartas; o Sabo começa com Líder
  de 4000 e é fácil levá-lo a 9 atacando. "Se você consegue baixá-la cedo, nove em dez vezes ganha o jogo." Mesmo sem
  baixar, **guarde uma na mão**: o oponente joga em volta dela [AGRE]. *Uma fonte* (simulador, OP18). Numa partida ele
  atacou com 8000 para forçar o Buggy a ter a mão cheia [AGRE, só visto em partida]. Pelo texto da carta: com 9 ou mais
  cartas na mão do oponente, ele descarta 4. Na amostra ela saiu 2 vezes, no turno de 6 DON!!.
- **Mr.3 de 4 (OP16-056)**: "o seu mais um turno" [AGRE]; "compra turnos extras por 2 DON!!" com o Líder [TCGP]; dá
  ao deck "mais resistência do que parece" [TRUS, ROI]; dá para atacar e depois ativar [BANDAI]. *Várias fontes.* Linha
  comum com 9 ou 10 DON!!: Hancock de 7 trava um atacante, o Líder desvira 2 e o Mr.3 de 4 trava o segundo [AGRE, TCGP,
  RUSH]. "Não dependa demais dele" [AGRE].
- **Buggy de 5**: o centro do deck [ROI, TRUS]; "o jeito número 1 de reconstruir o campo", há jogos com quatro Buggy
  [AGRE]. Com 1 carta da mão faz dois corpos de 6000, um com [Blocker] [AGRE]. *Várias fontes.*
- **Dois corpos de uma vez**: "em 90% dos confrontos, se você baixa dois pequenos no 3 e depois Buggy + Prisoner,
  você ganha, porque eles não removem duas coisas de uma vez" [ADAM]. *Uma fonte*, jogador de torneio.
- **Não deixe tudo virado no turno do oponente**: "se todos os seus estão deitados no turno dele, ele pode limpar a
  mesa" [YUYU]; tenha um plano para repor ou proteger os de 2 antes de virar o campo para atacar, porque o oponente
  sabe do Let's Go!! [AGRE]; mantenha sempre um campo razoável, rebaixando em pé com o Crocodile [BANCHI]. *Várias
  fontes.*
- **Mr.3 de 2 (ST30-014)**: "o mais quebrado", DON!! de graça [ADAM]; "paga o próprio custo e o de outro" [AGRE]; põe o
  Prisoner em 8000 [STCG-2]. Pelo texto da carta: dá até 2 DON!! virados a até 2 Personagens de 6000 de base
  (Prisoner, Buggy de 5, Crocodile, Brook) e não tem limite por turno.
- **Mr.2 contra Líder que sobe de poder**: "às vezes dois ou três deles deixam o oponente aterrorizado" [AGRE]; faz o
  oponente errar [ADAM, contra Nami]. *Duas fontes.*

### Fim de jogo

- **Hancock de 7 com Brook**: com a Hancock em campo, baixe o Brook, vire um DON!! do oponente, ataque com a Hancock
  (com 4 DON!!, 13000), mande o Brook para o lixo e desvire a Hancock; sem Personagem fora de Impel Down, ative o
  Líder e ataque de novo com 13000 a 15000 [Unblockable] [AGRE]. ROI joga 2 Brook e 3 Hancock de 7 para ter esse
  segundo caminho de letal; ABYSS fechou várias partidas assim e usou o Brook para virar o Blocker. *Várias fontes.*
  **Confirma a sequência da revisão.** ABYSS também diz quando: "quando o tabuleiro foi limpo ou um Let's Go!! só não
  fecha" [uma fonte].
- **Brook com Mr.3 de 2**: o Mr.3 dá 4 DON!!, o Brook vai ao lixo e desvira o Mr.3, que dá mais 2 [ADAM]. *Uma
  fonte.* Pelo texto das cartas a linha existe (o Mr.3 de 2 tem custo base 2 e o Brook desvira custo base 8 ou menos).
- **Brook para virar o Líder do oponente**: contra o Luffy OP18-022, que fica com 7000 enquanto está em pé, o Brook o
  virou e ele caiu para 5000 [AGRE, só visto em partida].
- **Let's Go!!**: "até 12 ataques" [RUSH, ADAM, TCGP, BANCHI]; se não dá o combo, é Counter de +3000, "risco baixo"
  [TCGP]. *Várias fontes.* **Confirma a revisão.**
- **O turno antes do letal**: não ataque com todos; deixe Impel Down em pé para ter os 5 nomes no turno seguinte
  [ONEH]; "se precisa dos corpos para o Let's Go!!, considere não atacar com alguns" e, com duas cópias de um nome,
  ataque com uma só [TCGP]; "aguente 1 turno e Let's Go!!" contra quem limpa a mesa [BANCHI]. *Várias fontes.*
  Acrescenta ao guia.
- **O quinto nome**: com só 4 nomes diferentes, o Mr.3 de 2 (ou o Ivankov baixando um de 2) faz o quinto; depois do
  Let's Go!! o Mr.3 de 2 desvira e dá "mais 4 DON!!" [ADAM, TCGP, ROI]. *Várias fontes.*
- **Letal sem Let's Go!!**: com 5 Personagens, baixe o Luffy de 1 empurrando um Personagem que tem DON!!; os DON!!
  voltam e você ganha 1 [TRUS]. *Uma fonte.*
- **"Late game, count"**: se você sobrevive ao turno seguinte, pressione a mão do oponente; "muitas vezes Hancock e
  um campo largo bastam" [TCGP]. AGRE se corrigiu numa partida: um ataque do Mr.2 deveria ter sido de 7000 para
  garantir o letal seguinte [só visto em partida].
- **Let's Go!! contra Nami é "lixo"** (guerra de recursos, não corrida) [ADAM]; contra o Luffy OP13-001 é "basicamente
  o único jeito de vencer" [AGRE].

### Ataque

- **Não exponha o campo todo cedo**: "o erro mais comum é atacar com tudo logo depois de baixar"; vá o mais largo
  possível mantendo os Personagens em pé e ataque quando vale [TCGP]; AGRE não ataca logo com os de 2: "quero
  montá-los, comprar carta e atacar quando tiver Blocker para defendê-los ou tantos Personagens que perder um não
  importa"; RUSH e ROI chamam o deck de quase aggro, mas ONEH, YUYU e BANCHI pedem o mesmo cuidado. *Várias fontes.*
  Acrescenta à regra da revisão ("baixe o máximo num turno, agrida no seguinte"), sem contradizê-la.
- **Quando atacar com o pequeno**: "não é um deck aggro de só ir na cara; é um deck de tempo" [ADAM]. Ataque com um
  corpo pequeno quando quer ganhar tempo (o oponente precisa atacá-lo) ou quando ele vai ser substituído pelo Buggy +
  Prisoner no turno seguinte [ADAM, TCGP]; não ataque quando precisa de campo largo no turno seguinte [ADAM]. Os de
  6000 ficam vários turnos; os pequenos atacam uma vez, por valor [TCGP]. *Duas fontes.* Aqui ADAM e AGRE pesam
  diferente: ADAM ataca com os pequenos para ganhar tempo; AGRE os guarda até ter proteção. A condição comum: o
  pequeno ataca quando perdê-lo não custa o turno seguinte.
- **Poder dos ataques**: na dúvida, 5000 a 6000 em todos; gastar cedo os Counters de 2000 do oponente vale muito
  [BANCHI]; muitos ataques de 5000 a 6000 gastam o Counter dele [ONEH]. Contra Nami, 7000 e não 9000, "você quer
  cartas" [ADAM]. "Pense em ataques ímpares; com 1 carta na mão dele, ataque pedindo 2000" [ABYSS]. *Várias fontes*
  para o 5000 a 6000.
- **Personagem**: contra o Buggy, muito atrás, AGRE atacou a Alvida de 9 e o Blocker para forçar o oponente a escolher
  entre dar a mão e perder o campo; "não é o estilo que se pensa do deck" [só visto em partida]. Na amostra, 16% dos
  ataques foram em Personagens, no meio do jogo.

### Defesa e [Trigger]

- **Vida alta**: "fique saudável usando o ataque como defesa": o deck compra o bastante para defender os ataques
  cedo e ficar em 2 ou 3 de Vida sem perder mão demais; com Vida saudável o oponente tende a atacar o campo [TCGP].
  "Manter a vida alta vale muito neste deck"; com cartas sobrando, defenda o ataque do Líder do oponente [BANCHI].
  ADAM perdeu o único jogo de sexta por tomar Vida procurando o Brook. *Duas fontes de regra* (nenhuma com resultado
  com o deck), *uma de partida*. **Discorda da leitura dos nossos números** (Counter em 3 de 14 ataques com 4 de Vida
  e 3 de 16 com 3), que o guia escreveu como "defenda pouco com 4 e 3 de Vida". A revisão não comentou esse ponto.
- **O deck trava no fim por gastar Counter** [ADAM: Mr.3 de 4 e Gum-Gum Rain remediam]; ABYSS perdeu para Enel sem
  Counters (2 de 2000 em 7 a 8 cartas). *Duas fontes.*
- **Prisoner protegido**: contra o Newgate do Xebec atacando o Prisoner, AGRE daria os dois Mr.3 de 2 (+2000 cada) para
  salvá-lo [só visto em partida]. Mr.3 de 2 também é Counter de 2000 [ROI].
- **Mr.3 de 4 como Counter cedo**: só contra quem pune atacar com os Personagens dele, como o espelho [BANCHI]. *Uma
  fonte.*
- **[Trigger]**: o do Gravity Blade "quase nunca aparece" [AGRE]. Nenhuma fonte fala em recusar [Trigger]. Na
  amostra, a pergunta da carta da Vida apareceu 32 vezes, com "sim" em 2.

### Descarte

O deck não tem descarte por efeito na lista de referência. As fontes falam do problema contrário: **cartas sem Counter
que sobram na mão no fim** (Crocodile, Mr.2, Hancock de 7). Gum-Gum Rain [ADAM, BANCHI] e Miss Olive [BANCHI]
resolvem; TRUS joga 1 Hancock de 7 por isso. O Mr.1 só ganha poder com 5 cartas na mão, e no turno do Let's Go!! às
vezes não há [ROI, TRUS]. *Várias fontes.*

### Erros e regras

- **O Brook desliga o Líder** enquanto está em campo: ADAM tentou ativar o Líder com o Brook em campo e os juízes
  confirmaram que não pode; mande o Brook para o lixo pela habilidade dele (ou empurre-o com o sexto Personagem) antes
  de ativar [ADAM, ONEH, STCG-1, STCG-2, AGRE, ABYSS]. *Várias fontes.* **Confirma o guia.**
- **Gloriosa e Stussy também desligam** (pelo texto da carta; nenhuma das duas é Impel Down).
- **Mr.1 com DON!! e 5 cartas na mão**: pelo texto da carta, 2000 de base, +3000 com 5 cartas e +1000 do DON!!
  anexado no seu turno: ataca com 6000. TCGP: "os dois [Mr.1 e Mr.2] batem 6000 com 1 DON!!". O guia-base dizia que
  ele "vai a 5000": é o poder sem contar o DON!!.
- **Buggy de 7 (P-084)**, a promo do Buggy: AGRE avisa que ela torna arriscado encher o campo de Personagens baratos
  [`nome incerto` nas notas]. Pelo texto da carta: com Líder Buggy, os Personagens de custo 3 e 4 não atacam. Na nossa
  lista, isso pega Crocodile, Mr.3 de 4, Hancock de 4 e Ivankov; os de 2 e o Luffy de 1 atacam. A lista do Buggy da
  nossa base tem 1 cópia, como o AGRE diz ("a maioria cortou ou joga 1").
- **Mr.3 de 2 não tem limite por turno**: depois do Let's Go!! ele desvira e dá DON!! de novo [TCGP; pelo texto da
  carta].

## Parte 2: por confronto

A ordem é a da nossa tabela (fila `LWS1BillionBounty`). Os números de fora são do OPTCGWS (ladder do simulador, 22/11
a 10/12/2026, quase todo depois do banimento de 27/11), só confrontos com 30 jogos ou mais, do lado do Luffy.

| Confronto | Nossa tabela | OPTCGWS | Fontes com plano |
|---|---|---|---|
| Saint Gunko OP18-060 | 56% (41) | 52% (169) | AGRE |
| Rocks.D.Xebec OP17-039 | 48% (58) | 44% (163) | AGRE; RUSH (OP17) |
| Buggy OP09-042 | 38% (32) | 44% (147) | AGRE, BUGGY-MDB |
| Luffy & Ace ST30-001 | 71% (7) | 42% (31) | nenhuma |
| Luffy ST10-002 | 61% (23) | 50% (113) | AGRE |
| Franky OP18-021 | 50% (18) | 56% (140) | AGRE |
| Ms. All Sunday OP18-041 | 50% (8) | 31% (42) | nenhuma |
| Enel OP15-058 | 48% (21) | 41% (75) | ADAM, TRUS, STCG-1, ROI, GABU, ABYSS, BANCHI, TCGP (formato anterior) |
| Nico Robin EB05-010 | 43% (14) | 48% (94) | nenhuma |
| Spandam OP18-079 | 41% (17) | 36% (115) | AGRE |
| Luffy OP13-001 | 38% (26) | 35% (60) | AGRE, ABYSS |
| Sabo OP13-004 | 36% (11) | 35% (51) | AGRE |
| Luffy OP18-022 | 33% (9) | 54% (48) | AGRE (partida) |
| Law OP14-001 | 23% (13) | 32% (112) | AGRE |

Leitura geral: com amostra bem maior que a nossa, o OPTCGWS confirma Law, Spandam, Luffy OP13-001 e Sabo como ruins
e Gunko e Franky como os melhores. Três confrontos de "poucos jogos" na nossa tabela mudam de lado lá: Ms. All Sunday
(50% de 8 para 31% de 42), Luffy & Ace (71% de 7 para 42% de 31) e Luffy OP18-022 (33% de 9 para 54% de 48). AGRE
resume: "atropela" Gunko e decks de meio-termo; muito bom contra Rocks e Buggy; ruim contra o Luffy OP13-001; "Law não
é incrível"; "Spandam é meio pesadelo"; "é só desviar do Luffy Vermelho/Verde e talvez do Spandam".

- **Saint Gunko OP18-060 (56% de 41; 52% de 169 fora)**: "atropele indo rápido" [AGRE]; a Flambé Shot é "mais ou
  menos inútil"; o Gravity Blade tira "o deck inteiro menos o Shamrock" (OP18-119, custo 8: pelo texto da carta, fora
  do custo 6 ou menos); Hancock de 7 + Brook funciona bem; o I Know You're Strong só serve aqui [AGRE]. *Uma fonte*,
  simulador.
- **Rocks.D.Xebec OP17-039 (48% de 58; 44% de 163 fora)**: "muito bom" para o Luffy [AGRE, ganhou a partida]. Peças
  dele (pelo texto da carta e da nossa lista do Xebec): Gloriosa (OP17-046, 4 cópias; manda ao fundo um custo 5 ou
  menos: tira um atacante e um nome do Luffy de 1), Shiki (OP17-048, custo 7, −3000 ao atacar), Kyo (OP17-045, troca a
  remoção de um Personagem por 2 cartas da mão), Edward.Newgate de 6 (OP17-040) e o Xebec de 10 (OP17-118). Plano
  [AGRE]: começando, baixe nomes diferentes e busque, sem pressa; no turno seguinte Buggy + Prisoner e ataque com
  tudo; Gravity Blade no turno de 7 DON!! se ele não tem proteção (alvos: os dois Newgate); Hancock de 7 trava o de 10
  e o Mr.3 de 4 trava o Shiki; Flambé Shot no Shiki. **Se o Xebec tomar um ataque e ficar perto de 9 cartas, pare de
  atacar** para deixá-lo exposto à Hancock de 4 [AGRE]. Começando, "precisa vencer muito rápido"; em segundo, vence
  devagar [AGRE]. No formato anterior, o Rocks azul era "um pouco desfavorável": remove os pequenos e bate forte; tire
  o máximo de Vida cedo [RUSH]. *Uma fonte* do formato atual. A pausa para a Hancock de 4 é o ponto que mais conversa
  com a revisão ("agredir para deixá-los desconfortáveis").
- **Buggy OP09-042 (38% de 32; 44% de 147 fora)**: as fontes discordam do lado. AGRE acha favorável ao Luffy (ganhou);
  BUGGY-MDB, do lado do Buggy, diz que é desfavorável ao Luffy: "não têm como lidar com a Alvida, fora encadear Mr.3 de
  4 e Hancock de 7" (uma partida). Os números dos dois lados dizem desfavorável. AGRE: o Buggy vira favorito se o Luffy
  não vê atacantes cedo, não vê Buggy + Prisoner, ou se o Buggy vê muitos buscadores que limpam os de 2. Peças dele
  (pelo texto da carta e da nossa lista do Buggy): Alvida de 9 (EB05-021, anula o efeito de um Personagem ao atacar),
  Mihawk de 6 (OP09-048, [Blocker]), Crocodile & Mihawk (ST25-003, troca a remoção por 1 carta da mão, uma vez por
  turno), Buggy de 7 (P-084, impede os de custo 3 e 4 de atacar) e 2 Gravity Blade. O "Evento tipo Gravity Blade que
  mandou 2 Crocodile ao fundo" que o AGRE não soube nomear bate com o próprio Gravity Blade, que a lista do Buggy da
  nossa base joga (pelo texto da carta; dedução). Plano [AGRE]: Mr.3 de 4 para travar a Alvida de 9; Flambé Shot no
  Mihawk de 6 depois que ele bloqueia ou ataca; Gravity Blade nos dois Mihawk; pressão de mão com a Hancock de 4;
  Brook no único Blocker; começou a defender os ataques de 7000 com o Buggy mostrando 10 DON!!. *Uma fonte* de plano;
  *duas* de lado, opostas.
- **Luffy & Ace ST30-001 (71% de 7; 42% de 31 fora)**: nenhuma fonte com plano. O número de fora desmente o nosso
  favorável, com 31 jogos.
- **Luffy ST10-002 (61% de 23; 50% de 113 fora)**: "no papel assusta", mas o Mr.2 copia o poder do Líder dele (6000)
  e a Hancock de 7 com Brook fecha, com o Brook virando o DON!! que ele usaria [AGRE, ganhou]. Bloqueou e deu 2000
  para não tomar dano demais: "o Luffy de 10 assusta muito" (OP05-119, que dá um turno extra; pelo texto da carta)
  [AGRE]. Ele acha que o certo para o Luffy ST10-002 é ir na Vida, não no campo [AGRE, comentário de partida]. *Uma
  fonte.*
- **Franky OP18-021 (50% de 18; 56% de 140 fora)**: só a Robin protege [AGRE; `nome incerto`: a carta não está na
  nossa lista do Franky]; a Flambé Shot força a proteção e o Gravity Blade tira o resto. *Uma fonte.*
- **Ms. All Sunday OP18-041 (50% de 8; 31% de 42 fora)**: nenhuma fonte com plano. O número de fora é o pior da
  tabela deles.
- **Enel OP15-058 (48% de 21; 41% de 75 fora)**: o confronto mais discutido do formato anterior, e o único da nossa
  tabela que já existia. 28-52 em rodadas do OP16 [STCG-1: "nenhuma troca de carta nestas listas conserta isso"];
  "não é tão ruim quanto dizem": ~45-55 com o dado, ~38 sem [ADAM, que perdeu o top 8 para Enel]; desfavorável [RUSH,
  ONEH, ROI ("desfavorável contra remoção forte de tabuleiro")]; GABU ganhou de Enel em todas as partidas da Flagship
  e da CS; ABYSS fez 2-1. Quem começa: começar [TRUS]. Plano: Hancock de 7 trava o Enel e um Blocker, vá rápido,
  "plante corpos" e, se o Enel gastar recurso perseguindo o campo, ganhe a guerra de recursos [ADAM]; o Mr.3 de 4 é "o
  único jeito de vencer o Enel" [ADAM]; o Gravity Blade não serve [ADAM]; a Hancock de 7 é fraca ali [BANCHI, contra o
  ADAM]; Jet Culverin em Reiju ou Franky [TCGP, ABYSS]. ABYSS ganhou com Brook virando a Rebecca (OP05-091), Mr.3 de 2
  e o Líder ativado depois que o Brook saiu. *Várias fontes*, todas do formato anterior e divididas no lado.
- **Nico Robin EB05-010 (43% de 14; 48% de 94 fora)**: nenhuma fonte com plano. (As fontes japonesas falam de uma
  Robin roxa e amarela, de outro Líder.)
- **Spandam OP18-079 (41% de 17; 36% de 115 fora)**: "meio pesadelo", muita remoção; o Luffy de 4 (ST30-012) com
  [Rush] seria o golpe a mais [AGRE]. *Uma fonte.* O plano geral contra quem limpa a mesa [BANCHI, formato anterior]:
  deixe virado o que é descartável para gastar a mão dele, absorva ataques com o campo, rebaixe em pé, aguente 1 turno
  e Let's Go!!.
- **Luffy OP13-001 (38% de 26; 35% de 60 fora)**: "o problema" [AGRE]. O alvo principal da Hancock de 7, o Luffy de 9
  (OP18-118), se chama Monkey.D.Luffy e a Hancock não o trava (pelo texto da carta: "other than [Monkey.D.Luffy]"). O
  Let's Go!! é "basicamente o único jeito de vencer" [AGRE]. AGRE diz que o Líder dele "impede ataques"; pelo texto da
  carta, ele ganha +2000 por DON!! que vira quando é atacado, com 5 ou menos DON!! ativos. Plano do ABYSS (formato
  anterior, contra o Luffy Vermelho/Verde): ataque com o Líder a 5000 e o resto a 7000; ele segura a mão com medo do
  Mr.1 e do Mr.2 com DON!!; quando gastar a defesa, pare, baixe Hancock de 7 ou Crocodile e trave; Demon Aura no
  último turno para deixá-lo com 1 DON!!. Pelo texto da carta, a Demon Aura vira até 2 DON!! dele, o que corta o bônus
  do Líder. *Duas fontes.*
- **Sabo OP13-004 (36% de 11; 35% de 51 fora)**: Hancock de 4 cedo (o Líder dele tem 4000 com 4 ou mais de Vida, pelo
  texto da carta, e é fácil levá-lo a 9 cartas atacando); o Let's Go!! é bom plano, porque ele "quase não joga Loki"
  [AGRE]. Pelo texto da carta, o Loki (OP17-119) dá K.O. em Personagens de custo somado 4 ou menos: dois de 2 de uma
  vez. *Uma fonte.*
- **Luffy OP18-022 (33% de 9; 54% de 48 fora)**: o Mr.2 é resposta a Líder que sobe [AGRE]; numa partida, o Brook virou
  o Líder dele, que fica com 7000 em pé, e ele caiu para 5000 [AGRE, só visto em partida].
- **Law OP14-001 (23% de 13; 32% de 112 fora)**: "não é incrível"; o Gravity Blade tirando as Bonney de 5 (EB05-001,
  pelo texto da carta e da nossa lista do Law) "é basicamente o único jeito de vencer"; o Twin Jet Pistol vira o campo
  baixo dele [AGRE]. *Uma fonte.*

**Outros Líderes (todos do formato anterior, fora da nossa tabela):** Teach OP16-080, 79-45 em rodadas do OP16
[STCG-1], "o melhor" [ADAM], favorável [TRUS, ONEH, ABYSS]; ataque com 7000 antes, para evitar o [Trigger] [ADAM];
cuidado com o Sanjuan.Wolf (OP16-106) [ONEH]. Nami OP11-041, 49-73 [STCG-1], "guerra de recursos", favorável com Gravity Blade
[ADAM], equilibrado [TRUS]. Kalgara, 9-27 [STCG-1], "o pior que já joguei" [ADAM]. Rosinante: vá largo, o Gravity Blade
"deixa o jogo de graça" [ADAM]; equilibrado [TRUS]. **Espelho**: vá o mais largo possível, Luffy de 1 em 3 ou mais
[ADAM]; Mr.3 de 4 como Counter cedo [BANCHI]; Jet Culverin no Crocodile e no Mr.3 dele [ABYSS]. Nenhum desses entra na
tabela; o espelho não tem linha na nossa.
