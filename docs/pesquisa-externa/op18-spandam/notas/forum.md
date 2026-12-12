# Fórum (r/OnePieceTCG, nov–dez/2026): raciocínio de jogadores sobre o Spandam OP18-079

Leitura feita em 2026-12-11. Tudo abaixo é o que os tópicos dizem; nada foi completado com conhecimento próprio.

## Como as fontes foram abertas (e o que não abriu)

- `firecrawl_scrape` **não abre o Reddit** ("site not supported"). `old.reddit.com` pelo TinyFish devolve
  `login_required`. O que funcionou: `mcp__TinyFish__fetch_content` em `www.reddit.com` (texto do post e dos
  comentários, sem pontos) e o provedor de Reddit do catálogo do Firecrawl (`alexandria_library_read`,
  `scrapecreators` / `reddit/post-comments`), que devolve **pontos (score) por comentário e a árvore de respostas**.
  Os pontos entre colchetes abaixo vêm desse provedor, lidos em 2026-12-11.
- **Os 10 tópicos abriram** (texto e comentários). Respostas escondidas atrás de "mais respostas" foram abertas só
  no tópico 4 (o do Kuzanity); nos outros, a comparação com o texto do TinyFish não mostrou comentário faltando.
- **Nenhuma imagem abriu** (`i.redd.it` é bloqueado pela rede da sessão; pelo TinyFish o Reddit devolve um desafio
  anti-robô). Ficaram sem leitura, portanto, **todas as listas de deck postadas como imagem**: a lista do Kuzanity
  e a tabela de confrontos dele (tópico 4), a lista original e a refeita do tópico 6, a lista do Chadbigears801
  (tópico 6), a lista do autor do tópico 7 e as listas de Minimum_Mix3335, GodisIrish, paokoutsopodi e
  4got2takemymeds. O que se sabe dessas listas é só o que o texto dos comentários deixa inferir (marcado como
  "inferido do texto").

## Nota de nomes (cartas que o fórum chama por apelido)

- "promo Teach", "10c Teach", "P-100", "10 cost negate everything Teach" = um Marshall.D.Teach promocional de custo
  10 que anula efeitos (o fórum o chama de "p-100"). **Não é** o Marshall.D.Teach OP16-119 de custo 8 da nossa
  lista. "8c Teach", "SEC Teach" = Marshall.D.Teach OP16-119.
- "Zehaha", "Zehahaha" = Zehahahahaha! OP16-116. "Borsa" = Borsalino EB04-058. "Fuk" = Fukurou OP18-109.
  "0c event", "Iron Body" = Iron Body Empty Tree OP18-116. "Generals", "3 Sweet" = Sweet 3 Generals OP17-114.
  "2c Zoro", "black Zoro" = Roronoa Zoro OP17-095. "Vice Admirals", "VA", "admirals" = os Vice-Almirantes de custo 7.
  "black Lucci", "EB04 Lucci" = Rob Lucci EB04-048 (custo 4). "8c Lucci" = Rob Lucci OP18-113.
- "Blocker Admiral" / "the rush [admiral]" / "the one with Banish" = Vice-Almirantes específicos; os tópicos não
  dizem o nome, então não identifiquei qual é qual `[nome incerto]`.
- Do lado do oponente: "Nola" (custo 1, proteção contra remoção por -1 DON!!, sem limite por turno, segundo o
  fórum), "Laboon" (OP15), "promo Robin 3c 4k", "Croc Mihawk" / "Mihawk & Crocodile" (carta do Buggy que protege
  descartando, 1 vez por turno), "10c Buggy", "Shamrock" (Banish, deck da Gunko), "SEC Luffy", "10c Shanks",
  "9c Chopper", "9c Queen", "Stussy" 9c (OP07-085, atordoa/remove corpos grandes).
- `[nome incerto]`: "kyo" (tópico 3, carta do Xebec que o jogador segura até tarde), "dereshi" e "nero" (tópico
  8c, cartas CP "gananciosas"/"menos relevantes"), "Black Vortex" (evento preto de Barba Negra usado como Counter).

---

## Fonte 1 — "Spandam matchup" (lado do Franky)

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1yak2hd/spandam_matchup/ · autor do post
   u/Horror-You-4907 · 2026-12-02 · tópico de fórum, 18 pontos (100% positivos), 20 comentários · jogos reais
   (formato já lançado). Credenciais: nenhuma declarada, exceto RadicalBeam ("As a Spandam player myself") e um
   relato de terceiros (DidiHD cita o vencedor de Alicante com Franky).
2. **Lista**: nenhuma.
3. **Conselhos gerais (lidos ao contrário: o que o oponente faz contra o Spandam)**
   - Defesa/Trigger (o que o Spandam explora): a remoção por [Trigger] não tem limite de uma vez por turno; o
     oponente sabe disso e passa a **atacar antes de baixar cartas** (thatditzyguy [6], aikepoun [5], ScyKn_ [2],
     Yankees4cookies [1], RadicalBeam [1]: 5 pessoas). Regra repetida: sem Personagem na mesa, ataca primeiro com o
     Líder; com Personagens, ataca primeiro com eles e só depois desce cartas, para não baixar algo que vai para o
     fundo do deck.
   - Resposta do Spandam a essa ordem, segundo um jogador de Franky: "But then they rest and run into them"
     (thatditzyguy [2]): o Spandam vira os Personagens que atacaram e bate neles no turno seguinte.
   - Pressão do Rob Lucci: como Lucci tira Vida ao entrar e ao sofrer K.O., o oponente é empurrado a usar Counter
     cedo e fica com mão pequena, "while his heals all become card advantage" (thatditzyguy [6]).
   - Quantidade de Triggers que viram Personagem: "roughly 12-16 triggers (16-20 if you count Spandam trigger) that
     rest characters in the deck (depending on build)" (Majestic_Track_2841 [1]): por isso a carta de proteção do
     oponente raramente sobrevive.
4. **Confronto Franky OP18-021**: leitura unânime de que é **muito ruim para o Franky** ("You just take the L"
   [24], o comentário mais votado; "The winner in Alicante that won with Franky said: You just scoop" [3]; "its a
   very bad matchup for you" [0]). Nosso número (69% para o Spandam) vai na mesma direção.
   - O que o Franky tenta: (a) proteção contra remoção: Nola (Pahmeow [1], Blaziken16 [1]: "protection for -1 don
     and there's no limit per turn"), promo Robin 3c ou Laboon (aikepoun [5]), Zoro com Banish ou King
     (UnitedWeSmash [1]), Chopper 9c "cannot be bottom decked" (BiteZealousideal6691 [0]); (b) ir largo e travar a
     Kalifa: "Go wide, chain stun Kalifa w Zoro&Sogeking" (ScyKn_ [2]); (c) atacar primeiro com Sanji/Pudding para
     forçar o Spandam a gastar a remoção neles; (d) "Shark submerge early stops early turn 5k swings from leader
     and Big Mom Pirates" (ScyKn_); (e) em certos turnos, virar Personagens com o Franky e bater neles em vez de ir
     na Vida (BiteZealousideal6691 [0]).
   - Discordância: pokepaka121 [1] e Majestic_Track_2841 [1] dizem que proteção não resolve porque os Triggers
     disparam várias vezes por turno e há Triggers demais.
   - Outros confrontos citados de passagem: "Spandam beats Franky but loses to Buggy" (Majestic_Track_2841 [1]);
     deck de Elbaf só de gigantes "fucks him" porque atrapalha decks que dependem de custo (CaptWrath [1]).
5. **Citações**
   - "You just take the L" (Put-Dependent, [24]).
   - "IF YOU HAVE CHARACTERS on board swing with CHARACTERS FIRST. cuz they will just remove characters with
     triggers." (Yankees4cookies, [1]).
   - "lucci having on play/KO burn so you're incentived to counter early, run low hand size while his heals all
     become card advantage" (thatditzyguy, [6]).
6. **Confiança**: opiniões curtas de jogadores do lado do Franky, sem resultado declarado. O consenso (ordem de
   ataque, confronto ruim para o Franky) tem 5+ vozes; as cartas de proteção são sugestões soltas de 1 ponto.

## Fonte 2 — "How to beat Spandam as GY Robin?" (lado da Nico Robin EB05-010)

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1ya8mbi/how_to_beat_spandam_as_gy_robin/ ·
   u/Tall_Amphibian_6282 · 2026-12-01 · fórum, 5 pontos, 10 comentários · jogos reais. Credencial: ManyNoots "won
   both times" (2 partidas numa noite).
2. **Lista**: nenhuma.
3. **Conselhos gerais (o que o oponente sente)**: o autor descreve o plano do Spandam visto de fora: cura
   constante, Triggers que removem Personagens "without letting me heal of it", mesa mais forte.
4. **Confronto Nico Robin EB05-010** (nosso número: 46% para o Spandam):
   - Plano que funcionou para a Robin: **buscador no primeiro turno e 3 ataques com 3/4 DON!!**, pressão cedo
     "while there's nothing impactful for him to remove from your field"; "EB05 Robin is also key in the matchup to
     cheat bodies out faster than he can bottom deck them with triggers" (ManyNoots [8]).
   - Proteção: OP15 Laboon ou OP15 Bonney, "should save all your 6k and below wisdoms characters"; alongar o jogo
     "and hope to god he decks out" (stuckontwice [4]).
   - Regra: a Robin 4c da OP18 só protege **no turno do oponente**, então não salva de remoção por Trigger; "Only
     thing she protects from in that matchup is buster call" (Purple_Series_8006 [3], orpheus2021 [1]).
   - No tópico 5, blibbidibitt [1]: "Having great success with GY Robin. I usually win most of the match ups."
5. **Citações**
   - "get a searcher out on your first turn and then ping 3 swings on 3/4 Don that puts a ton of pressure on him"
     (ManyNoots, [8]).
   - "she doesn't save from trigger removal. Only thing she protects from in that matchup is buster call"
     (Purple_Series_8006, [3]).
6. **Confiança**: uma experiência de 2 partidas e sugestões de cartas. A regra da Robin 4c é afirmada por 3 pessoas.

## Fonte 3 — "Xebec vs Spandam" (lado do Rocks.D.Xebec OP17-039)

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1xvo162/xebec_vs_spandam/ · u/izx123 · 2026-11-14 ·
   fórum ("Competitive Scene"), 13 pontos, 5 comentários · jogos reais. Sem credenciais; um comentário remete ao
   canal "abbster TCG".
2. **Lista**: nenhuma.
3. **Conselhos gerais**: não há do lado do Spandam.
4. **Confronto Rocks.D.Xebec** (nosso número: 39% para o Spandam; o fórum concorda que é ruim para o Spandam):
   - "you flood the board so easily and he has 0 way to deal with big bodies outside of his triggers. it's a very
     favored MU for rocks" (halfcastdota [12]).
   - O erro do jogador de Xebec era **descartar 2 cartas a cada Trigger para proteger a mesa**; o conselho é não
     proteger: "Don't overprotect your board" (Academic-Natural-718 [3]); "Look at abbster TCG, he never protect
     them and Just play for 2 or more 10 c" (27Nicola [4]).
   - Plano detalhado (SpiritedView111 [1], 2026-12-06): "starve" o Spandam, encher a mesa, **limpar a mesa do
     Spandam antes de ir na Vida**; a partir do turno de 8 DON!! começa a bater na Vida "knowing I can replace with
     rocks in subsequent turns"; "spandem can't do anything about rocks for the most part so once you have 2 on
     board you're in a great spot"; jogo longo; segura "kyo" `[nome incerto]` para mais tarde.
   - No tópico 8c, XYZAffair0 [1]: contra o Teach de custo 10 do Spandam, "a good Rocks will just play Stussy".
   - No tópico 4, o Kuzanity lista Rocks entre os confrontos em que comprar o Vice-Almirante Blocker na mão antes
     do Buster Call "dói" (junto de Luffy OP18 e Gunko).
5. **Citações**
   - "he has 0 way to deal with big bodies outside of his triggers. it's a very favored MU for rocks"
     (halfcastdota, [12]).
   - "focus on clearing his board first before going at his life" (SpiritedView111, [1]).
6. **Confiança**: 4 vozes na mesma direção, a mais votada com 12 pontos; ninguém do lado do Spandam respondeu.

## Fonte 4 — AMA do Kuzanity ("inventor of Zehahaha! Spandam", "rank 5 on the OplayTCG ladder")

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1xv1olw/hi_im_kuzanity_inventor_of_zehahaha_spandam_and/
   · u/Additional-Art-3620 (Kuzanity) · 2026-11-13 · fórum (AMA), 106 pontos mas só 69% positivos, 50 comentários
   · jogos reais em simulador.
   - **Credencial declarada**: "currently rank 5 on the OplayTCG ladder"; "I'm currently 19-5 on this list (was
     20-1 in testing)". Um comentário diz que ele tem vídeo no YouTube.
   - **Contestação forte da comunidade** (registrar junto com a credencial): "rank 5 / *Looks inside* / 19 and 5"
     [145, o comentário mais votado]; "on god nobody is playing this decklist fam, its horrid" [82]; "24 games is a
     little too small of a sample pool especially on OPlay, i haven't seen a lot of top players switch from batsu
     sim" [33]; "this build is so trash" [18]; estimativa de que equivaleria a "beginner+ level" no outro simulador
     [18]; "I was using sabo and tore them up. They zehhaha and then proceeded to die the next turn" [2]. As
     respostas do próprio autor têm entre 11 e -1 pontos.
2. **Lista**: a imagem não abriu. **Inferido do texto**: Zehahahahaha! + Teach promocional de custo 10 + Buster
   Call + os 5 Vice-Almirantes com **1 cópia do Vice-Almirante Blocker** + Borsalino; **sem Rob Lucci OP18-113** e,
   ao que um comentário indica, sem Lilith. Motivos dados:
   - Sem Lucci: "he doesn't help with this gameplan and ends up a brick most of the time" [6]; "when I was building
     this deck I mainly cared about two things: Staying alive with one life as long as possible and getting enough
     counters to survive the turn after buster call. The only contribution Lucci gives towards those two goals is
     the trigger" [-1]. **Condição em que ele poria Lucci**: "I would run Luccis if I see more Buggys and Spandam,
     as it's great in the mirror to counter engine and because the Buggy matchup is so bad that you need to get
     them to low life to hope for a sneaky win."
   - Só 1 Vice-Almirante Blocker: comprá-lo na mão no turno do Buster Call aconteceu 2 vezes em 24 jogos; "in most
     matchups it doesn't really change the math that much. Only matchups where it hurts are op 18 luffy, gunko and
     rocks. I personally think it's not worth it, but it's probably fine to add a second blocker if you're trying
     to learn the deck" [1].
   - Teach de custo 10 em vez do "Blocker Teach": "Blocker teach is leader locked to a blackbeard pirates leader"
     [1].
   - Pergunta sem resposta dele: se Borsalino e o Teach OP16-119 são necessários; plano geral de jogo; o que fazer
     se o oponente joga Stussy para travar o Teach.
3. **Conselhos gerais**
   - Meio/fim de jogo, ritmo: "you can heal 2 life per turn starting from turn 7. Your triggers buy you the time
     needed to set it up" [6]: o Teach de custo 10 é lento, mas a cura e os Triggers pagam o tempo.
   - **Buster Call, quando sim** [11]: só duas coisas importam: (a) os **limiares de dano letal do oponente** e (b)
     ter na mão uma carta que cura. Contra deck de Baroque Works precisa de **14k em Counters** ("mr.1 can make
     their leader unblockable with 8 don remaining"); contra deck verde, **16k em Counters** "to stop 14k shanks
     and 5k swing from enemy leader". "you often don't need to play 5 vice admirals. Most of the time you can win
     with 3 or 4 on the field, so prioritize getting above killing thresholds rather than maximizing buster call
     value."
   - **Turno seguinte ao Buster Call** [11]: "you heal back to 2, best combo is often borsalino + leader. And you
     just swing with everything else, making your opponent spend a lot of counters just to stay alive. I've only
     lost 3 times after playing a buster call if I recall correctly."
   - Buster Call, quando não (lhwang001 [4]): precisa de Counter suficiente se o oponente tem como passar do
     Blocker ("unlockable, resting, rush etc"); "if they have anti removal, it won't be a great play".
   - Frequência: "I end up playing out Teach + Buster call around 40% of the games" [5].
   - O que o Teach de custo 10 anula: "He stops Enel heal, RG Luffy counters, Boa ability and much more" [5].
4. **Confrontos**
   - **Buggy OP09-042**: o pior. "he can play multiple Mihawk & Crocodiles and he can bottom deck your promo teach
     with 10c Buggy" [6]. Só ganha levando o Buggy a Vida baixa para "a sneaky win" (por isso Lucci entraria).
   - **Espelho ("pure Spandam")**: ruim para a lista dele [1]; Lucci é "great in the mirror".
   - **Favoráveis, segundo ele**: todos os outros; "Gunkos, Elbaph decks and Boa have been by far the easiest" [1]
     (tabela em imagem, não abriu). Atenção: sobre a Gunko isso **contradiz** nosso número (44% para o Spandam) e
     dois comentários de outros tópicos (Blaziken16 no tópico 5; Magicfatman no tópico 7).
   - **Luffy verde OP18-022, Gunko, Rocks**: são os confrontos em que comprar o Vice-Almirante Blocker antes do
     Buster Call atrapalha.
   - **Enel OP15-058** e **Luffy vermelho/verde ("RG Luffy", OP13-001)**: o Teach de custo 10 "stops Enel heal, RG
     Luffy counters". Réplica de outros: "Doesnt RG Luffy straight up kill promo teach with decken?" (JaDaHe [6]);
     "Yes but just the fact that he can drop Shanks and swing a 14k and a 5k and bypass that Blocker entirely makes
     the MU one sided by default" (Million_X [6]; **ambíguo** para qual lado; pelo contexto, fala do Luffy passando
     do Blocker depois do Buster Call).
   - **Sabo OP13-004**: relato de um oponente que venceu essa lista com Sabo logo após o Zehahahahaha! [2].
5. **Citações**
   - "With buster call you only need to worry about two things, your opponent's killing thresholds and having a
     card that can heal in hand." (resposta sobre o plano do Buster Call, [11]).
   - "Most of the time you can win with 3 or 4 on the field, so prioritize getting above killing thresholds rather
     than maximizing buster call value." (idem).
   - "The turn after the buster call, you heal back to 2, best combo is often borsalino + leader." (idem).
   - "The hardest matchup is Buggy, since he can play multiple Mihawk & Crocodiles and he can bottom deck your
     promo teach with 10c Buggy." ([6]).
   - "I would run Luccis if I see more Buggys and Spandam, as it's great in the mirror" ([-1]).
6. **Confiança**: afirmações explícitas do autor, com números dele (19-5; 3 derrotas após Buster Call; ~40% dos
   jogos). A amostra é pequena e a comunidade rejeitou a lista em peso. O raciocínio do Buster Call (contar o dano
   letal do oponente, ter cura na mão, não precisar dos 5 Vice-Almirantes) é a parte mais aproveitável e não foi
   contestada no mérito; a lista em si foi.

## Fonte 5 — "OP18 - Spandam leader deck" (como enfrentar o Spandam)

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1xs5bv0/op18_spandam_leader_deck/ · u/cypherpunkb ·
   2026-11-09 · fórum, 3 pontos (64% positivos), 6 comentários · jogos reais em simulador. Sem credenciais.
2. **Lista**: nenhuma.
3. **Conselhos gerais**: nenhum do lado do Spandam. O autor resume o que incomoda: Lucci tira Vida direto e o
   Líder repõe Vida por 2 DON!!.
4. **Confrontos**
   - **Decks de Alabasta** (não diz o Líder; Karoo OP18-001 aparece no comentário seguinte): "the alabasta decks
     have been easy to run over him with" (Scarlet-sleeper [11]).
   - **Gunko OP18-060 e Karoo OP18-001**: "Beaten it with gunko a number of times and Karoo a load of times. Rush
     is very helpful into the matchup and the banish from shamrock is incredibly important." (Blaziken16 [8]).
   - **Luffy OP13-001**: o autor não consegue vencer o Spandam com ele; "That's throwing rock into paper"
     (Scarlet-sleeper [5]): ruim para o Luffy, coerente com nossos 76%.
   - **Buggy**: "if you just want a deck that almost auto wins the matchup play buggy lmao" (Character-Highway983
     [2]).
   - **Nico Robin EB05-010**: "Having great success with GY Robin" (blibbidibitt [1]).
   - Geral: "having some sort of removal protection makes it a bit easier" [2].
5. **Citações**
   - "Rush is very helpful into the matchup and the banish from shamrock is incredibly important." (Blaziken16,
     [8]).
6. **Confiança**: relatos de uma linha, sem números; servem como direção (quem bate no Spandam: Rush, Banish,
   Buggy, Alabasta).

## Fonte 6 — "OP18 Spandam Deck build"

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1yepn4t/op18_spandam_deck_build/ · u/ToothPale3243 ·
   2026-12-07 · fórum ("Deck Tech"), 15 pontos, 22 comentários · jogos reais (simulador e loja). Credencial:
   Chadbigears801 "Went 5-0 yesterday" (não diz o evento) e vai jogar uma Treasure Cup.
2. **Lista** (imagens não abriram; **inferido do texto**): a lista do autor tem Borsalino, Teach OP16-119, 1 Teach
   promocional de custo 10, Jabra, Kumadori, Kaku, Rob Lucci, Fukurou, Iron Body e um evento de custo 4; "49/50
   cards are yellow". Diferenças e motivos discutidos:
   - **Tirar Borsalino**: "Drop Borsalino, put in 2 zehaha. Especially if you're running 5 teach. This deck has
     insane healing and doesn't need Borsalino." (Chadbigears801 [4]). No tópico 7, knave_of_knives [2] concorda:
     "Borsa isn't needed at all". (2 pessoas; ninguém defendeu Borsalino nesses tópicos, mas o Kuzanity o usa como
     a melhor cura pós-Buster Call.)
   - **Pôr Zehahahahaha! e mais Teach de custo 10**: "you have to find room for 1 more promo teach and at least 2x
     Zehahaha events" (SpoodermanGG [3]); "you need to run another p-100 teach" (PitifulReply5566 [2]). Ressalva do
     próprio SpoodermanGG: "I found the build to be too bricky and too reliant on the combo to actually win games
     consistently."
   - **Roronoa Zoro OP17-095 x2**: "for anti removal (it helped vs the mirror 100%)"; "It depends on how many
     mirror match's you vs, if not many, then zoro isn't needed really" (Chadbigears801 [4], [2]). 4got2takemymeds
     [1]: "The Zoro is really helpful in the current meta, especially with Buggy."
   - **Cortes sugeridos**: Jabra, Kumadori e Kaku (SpoodermanGG [1]); 1 Lucci e 1 Jabra por +2 Iron Body:
     "You run a lot of bricks. And with all the anti-removal, a rest effect is sometimes better than the 8-cost
     bottom deck." (Bobblefighterman [1]).
   - **Baby 5 x4** no lugar de parte de Borsalino/Fukurou: "The draw 2 trigger helps to find your combo pieces"
     (SpoodermanGG [1]); Chadbigears801 testou 2 e "not sold on them".
   - **Stussy OP07-085**: "can help with bigger body removal with some of the 10 cost being above the threshold
     for most board control via triggers" (4got2takemymeds [1]).
   - **Rob Lucci EB04-048 pouco usado**, e por quê: "Alvida easily negates lucci's power buff" [4]; "also stussy,
     purpkillingham and sommers victim" [2]; "there just isn't enough (good) trashing your own deck without
     diluting your number of CP cards" [2]; "with Gunko being the most popular deck right now base cost 4
     characters aren't the best" [1].
3. **Conselhos gerais**
   - Trigger: virar (rest) às vezes vale mais que mandar para o fundo do deck, porque o campo está cheio de
     proteção contra remoção (Bobblefighterman [1]).
   - Limite dos Triggers de remoção: alguns Personagens de custo 10 ficam acima do alcance deles
     (4got2takemymeds [1]).
4. **Confrontos**: Espelho (Zoro ajuda); Buggy (Zoro ajuda); Gunko ("the most popular deck right now").
5. **Citações**
   - "Drop Borsalino, put in 2 zehaha. Especially if you're running 5 teach. This deck has insane healing and
     doesn't need Borsalino." (Chadbigears801, [4]).
   - "with all the anti-removal, a rest effect is sometimes better than the 8-cost bottom deck" (Bobblefighterman,
     [1]).
6. **Confiança**: opiniões de construção com poucos pontos; o único resultado é um "5-0" sem contexto. Sem as
   imagens, as quantidades exatas das listas ficaram desconhecidas.

## Fonte 7 — "OP-18 Spandam deck help"

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1y4ckuw/op18_spandam_deck_help/ · u/heyaa384 ·
   2026-11-24 · fórum ("Deck Tech"), 17 pontos (79% positivos), 33 comentários · jogos reais (loja local, desde o
   pré-lançamento). Sem credenciais de torneio.
2. **Lista** (imagem não abriu; **inferido do texto**): quase só amarela, com **3 Buster Call** e sem Teach. O
   debate é sobre Buster Call:
   - **Contra** (5 vozes): "Buster Call isn't a very good card and it kinda ruins the build, especially at 3"
     (knave_of_knives [10]); "buster call build is bait and it's more likely you won't be able to pull it off
     properly without just dying from it" (yoitsbrand [7]); "Buster Call is bad" (SurvivingProbst [1]); "trap
     card... doesn't it just lose to a random Unblockable or rest effect" (PascoTheBest [-1], [1]); paokoutsopodi
     [-7] ("playing bad cards on purpose").
   - **A favor, com condição** (4 vozes): "It changes the deck from a deck with a bunch of expesive removal that
     your opponent gets to control to a deck of 2k counters and tiggers that uses Bustercall less as a finisher and
     more of a turning point. But you need 2 of each of the vice admirals. 1 is why people think its bait"
     (DevilFruitDuels [1]); "its just difficult to use well" (GodisIrish [0]); "my buster call deck plays pretty
     well into gunko and other newer decks, however it does struggle against antiremoval zoro" (Minimum_Mix3335
     [1]); "semi bait, but it's so damn fun" (Rahlyn [2]).
   - **O autor**: "more of a secondary wincon if I can't play out multiple big bodies in a row. I've really not
     been using it much as of recent since a lot of my local players have actually started using removal
     protection. Definitely thinking of dropping it down to 2 copies" [1].
   - **Se usar Buster Call: 2 cópias e um segundo Vice-Almirante Blocker**, "because if you draw into the blocker
     the turn that you need to use buster call, you can't play it from hand" (HosweyStizo [1], SurvivingProbst [1];
     no tópico 4, RisinngJayce [2]: 3 pessoas). O Kuzanity discorda (não vale a vaga).
   - **Teach OP16-119 é obrigatório**: "Look into utilizing Teach in the build so you can set up your triggers"
     (yoitsbrand [7]); "You also need Teach" (knave_of_knives [10]); sem substituto real, "Maybe 3 Sweet" [2].
   - **Ahiru EB05-051 contra proteção**: "You need some sort of way to deal with anti-removal, like EB05 Ahiru"
     (knave_of_knives [10]); "Rests your opponents anti removal so you can swing into it" (LaggieThePenguin [6]).
   - **Zehahahahaha! + Teach OP16-119**: "It's a gross combo and his trigger kills board protection. Negates than
     KOs. Bye 2 cost Zoro." (CaptWrath [1]).
   - **"Black Vortex"** `[nome incerto]` como Counter: "if youve got a removal trigger top of life, when attacked
     use black vortex as counter: negate the anti removal and then KO whoever you want within the same battle"
     (xAsama [1]).
   - **Pacote Big Mom**: "This build emphasizes on Ahiru (absurdly broken card, very slept on), Pudding, Generals
     (also insanely broken), and the big boy triggers... Linlin can also make Fukuro a 8k but she's mostly there
     for Ahiru, Pudding and Generals" (paokoutsopodi [-7]; nota negativa, em parte pelo tom).
   - **Stussy OP07-085**: "useful if you don't hit your buster call and need a little help until you get it"
     (orewaluffyx [0]); outro jogador vai de 3 para 2 cópias.
   - Três arquétipos descritos por Minimum_Mix3335 [1]: Buster Call; "basically pure cp"; e "life spam, basically
     they cant clear your board without you gaining life from on k.o so its lose lose".
3. **Conselhos gerais**
   - Meio de jogo: usar o Teach para **arrumar a Vida com Triggers** ("set up your triggers") (yoitsbrand [7]).
   - Plano de vitória: "Spandam doesn't just win via swinging face" (paokoutsopodi [-7]).
   - Buster Call não é finalizador e sim "a turning point" (DevilFruitDuels [1]); perde para Unblockable ou efeito
     de virar o Blocker (PascoTheBest [1]).
4. **Confrontos**
   - **Gunko OP18-060**: "shamrocks banish every turn just seems unbeatable and with how much draw/search they
     have its not like you can hope they just miss on it" (Magicfatman [1], pergunta sem resposta); do outro lado,
     Minimum_Mix3335 diz que a versão de Buster Call vai bem contra Gunko.
   - Decks com proteção contra remoção (Zoro OP17-095 e outros): ruins para a versão de Buster Call.
5. **Citações**
   - "You need some sort of way to deal with anti-removal, like EB05 Ahiru. You also need Teach."
     (knave_of_knives, [10]).
   - "I feel like buster call build is bait and it's more likely you won't be able to pull it off properly without
     just dying from it." (yoitsbrand, [7]).
   - "But you need 2 of each of the vice admirals. 1 is why people think its bait" (DevilFruitDuels, [1]).
6. **Confiança**: debate de opinião sem resultados. Os dois comentários mais votados (10 e 7) são contra o Buster
   Call como plano principal e a favor do Teach; a defesa do Buster Call vem de comentários de 0 a 2 pontos.

## Fonte 8a — "Tech for franky against spandam" (lado do Franky)

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1yeegmn/tech_for_franky_against_spandam/ · u/NXS0122 ·
   2026-12-06 · fórum ("Deck Tech"), 14 pontos, 17 comentários · jogos reais. Sem credenciais.
2. **Lista**: nenhuma.
3. **Conselhos gerais (o que revela sobre o Spandam)**
   - Ponto fraco declarado: "Spandam sucks at managing multiple big bodies, it's why he's bad into Buggy and Sabo.
     Only Buster Call can help but it trashes all his life" (paokoutsopodi [0], que joga Spandam).
   - Ponto forte declarado: "he can just outpace you in life gain and there's a point where you have to split your
     attacks between board and life or you risk losing too many resources on the clapback" (Put-Dependent [18]).
   - Uso do Trigger de virar: "Most times spandam is going to use the rest trigger to rest it [a Nola]"
     (IndividualOk7004 [1]).
4. **Confronto Franky OP18-021**: "the worst matchup imaginable" para o Franky (Put-Dependent [18]).
   - **Nola** é a resposta preferida (6 pessoas neste tópico: [18], [8], [5], [4], [2], [1]; mais 2 no tópico 1 e 1
     no 8b): fica na mesa e deixa o Franky atacar com tudo no turno; "I run 2-3 nolas and it makes a huge
     difference" [4]. Defeito: não é buscável. Voz contrária: "laboon or sanji would just be better... -1 don seems
     pretty steep" (UnitedWeSmash [1]).
   - **Versão ramp/controle com corpos grandes** é a que "tem chance": "ramp builds that play 15 stages and SEC
     Luffy + 10Shanks" [18]; "drops 9c Luffy and 9c Zoro" [2]; "The control version has no problems, just dont
     overextend your shanks/chopper into their buster call" (Negative-Disk3048 [1]).
   - **Queen 9c**: "for the banish and to stun their big mom characters... get cards out of their hand or deny
     them triggers" (IndividualOk7004 [1]).
   - **Robin 3c** contra Spandam: "Robin doesn't help you with Triggers" [8], "terrible tech into Spandam" [7];
     uma voz discorda: "3c Robin is both turns" [2]. A **Robin 4c verde da OP18** só protege no turno do oponente:
     "works against everyone but Spandam".
5. **Citações**
   - "there's a point where you have to split your attacks between board and life or you risk losing too many
     resources on the clapback" (Put-Dependent, [18]).
   - "Spandam sucks at managing multiple big bodies, it's why he's bad into Buggy and Sabo." (paokoutsopodi, [0]).
   - "just dont overextend your shanks/chopper into their buster call" (Negative-Disk3048, [1]).
6. **Confiança**: consenso claro sobre Nola e sobre o confronto ser ruim para o Franky; o resto são vozes únicas.

## Fonte 8b — "How Franky can defeat Spandam"

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1yc52v1/how_franky_can_defeat_spandam/ ·
   u/Infinite-Breath-1857 · 2026-12-03 · post só de imagem (feita por IA, segundo o comentário mais votado; não
   abriu), 0 pontos (13% positivos), 3 comentários. **Quase sem conteúdo.**
2. a 4. "Probably 1c Nola or laboon" (Guilty_Ship_6799 [17]); "for a searchable option, could go with the promo
   robin" (Fun-Boat3965 [2]); "Nope it cant did the match spandam ate franky" (Far_Fly_3345 [1]).
6. **Confiança**: baixa; só reforça Nola/Laboon/promo Robin.

## Fonte 8c — "Spandam Mirror Match" (do lado do Spandam)

1. **Ficha**: https://www.reddit.com/r/OnePieceTCG/comments/1ycer34/spandam_mirror_match/ ·
   u/Future_future9784 · 2026-12-04 · fórum ("Competitive Scene"), 10 pontos (86% positivos), 17 comentários ·
   jogos reais. Credenciais: o autor joga Spandam como deck principal ("doing well against most decks played EXCEPT
   the mirror"); **o Kuzanity (u/Additional-Art-3620) responde aqui** ("From my experience as a spandam main").
2. **Lista do autor (descrita em texto)**: sem Buster Call; com Roronoa Zoro OP17-095; "Zehahaha with 4 x 8c and
   2 x 10c" (4 Teach OP16-119 e 2 Teach de custo 10); alguns CP pretos de Counter +2000; de Vice-Almirantes "only
   admirals I have is the rush"; quer encaixar Rob Lucci EB04-048 "but I need a lot in my trash before it's safe
   to put out".
   - Crítica ao Teach de custo 10: "The 10c is bad... They are both bricks in hand in most matchups that you
     cannot efficiently trash or cycle out. Rocks matchup is useless because a good Rocks will just play Stussy.
     Franky is already the most favored meta matchup for Spandam so there isn't much of a need to make it better."
     (XYZAffair0 [1]). Defesa do autor [1]: útil contra muitos Blockers, contra Franky ("their stages are just
     bricks in hand"), "stops shiki effect"; "it does need to be played at the right time and not too early and
     does hurt when it's in life".
3. **Conselhos gerais**
   - **O que pôr na Vida**: "I've been placing the 0 cost event and khalifa in life any given opportunity so I can
     rest their characters" (autor [3]): Iron Body Empty Tree e Kalifa vão para a Vida pelo Trigger de virar.
   - **Descarte para o Líder**: "for 2 k counters that aren't admiral's use Black Cipher pol cards because then
     they can be pitched if needed" (autor [3]): Counter +2000 que seja CP serve também de custo do Líder.
   - **Ataque**: "once you get body's like jabra, kaku, lucci ect add don and swing at their rested so they either
     have to counter out or take the hit, however make sure you're keeping at least two chars as active" (autor
     [3]).
   - **Combo de cura/dano**: "burn there life by using Lucci and zehahaha (using zehaha to cheat out the 8 cost,
     then heal with leader, or cheat out the 10 cost and then leader heal" (autor [3]).
   - **Mão**: "Try and keep a good hand size" (autor [3]).
   - **Ler o oponente pelo descarte**: ver um Vice-Almirante descartado é o principal sinal de Buster Call, "and
     even then that isn't a sure sign" (Million_X [2]).
4. **Confrontos**
   - **Espelho (50% nos nossos dados)**. Kuzanity [5], três regras:
     1. "Try to stay at 3+ health. If you take one damage at 2 the opponent can Lucci or Zehahaha and you have to
        spend a lot of tempo to just not die."
     2. "Swing with your puddings/ shitters but don't protect them. You want to force him to either spend cards or
        force bad uses of his triggers."
     3. Descobrir se o outro usa Buster Call: "If he uses funkfreed, nero and other less relevant cp characters
        chances are that he doesn't have it. In addition to that if he runs counter events with a cost other than
        0 he won't have buster call as it's not relevant for his gameplan. If he has no plays until t6 or he plays
        greedy cards like dereshi in order to maximise hand size he probably plays buster call."
     - Million_X [2]: "Prepare for a slog fest": os dois curam, os Triggers removem os corpos um do outro, a
       proteção do Zoro acaba; ganha quem "can actually stack several landing blows". Sugere o **Vice-Almirante
       com Banish**: "That base 7k is pretty difficult for Spandam to climb... your opponent is going to run out
       of cards trying to keep up" (opinião, sem relato de jogo).
     - Chadbigears801 (tópico 6): 2 Zoro OP17-095 "helped vs the mirror 100%". Kuzanity (tópico 4): Rob Lucci
       OP18-113 é "great in the mirror".
     - GhostsFromSpace [1]: no espelho aparecem versões com Pudding e Borsalino e até pacote Big Mom.
   - **Buggy OP09-042 (21% nos nossos dados)**: "If the buggy sees half of what he wants to see on curve you just
     lose" (Gokuswag12 [7]); "The only way to win against Buggy is Buster Call. They either need to whiff Croc
     Mihawk, or you need to get 2 removal triggers so you can remove it since it's only OPT. If they get 2 croc
     mihawks on board you lose." (XYZAffair0 [1]); Existing_Function143 [5], versão sem Vice-Almirantes e toda de
     cura: "it just runs me down". **Plano do autor do tópico** [3]: Teach de custo 10 ("has saved me multiple
     times"); **empilhar Vida** para que a proteção por descarte do "croc" só possa ser usada um número limitado de
     vezes; Iron Body e Kalifa na Vida para virar Personagens; o máximo de corpos grandes mais Zoro; tirar Vida com
     Lucci e Zehahahahaha!; manter mão; "starve them" batendo nos Personagens virados com DON!! anexado, deixando
     pelo menos 2 Personagens ativos; "heavily dependent on what cards you manage to draw".
   - **Franky OP18-021**: "already the most favored meta matchup for Spandam" (XYZAffair0 [1]).
   - **Rocks.D.Xebec**: o Teach de custo 10 não serve porque "a good Rocks will just play Stussy" (XYZAffair0 [1]).
5. **Citações**
   - "Try to stay at 3+ health. If you take one damage at 2 the opponent can Lucci or Zehahaha" (Kuzanity, [5]).
   - "Swing with your puddings/ shitters but don't protect them." (Kuzanity, [5]).
   - "if he runs counter events with a cost other than 0 he won't have buster call" (Kuzanity, [5]).
   - "If they get 2 croc mihawks on board you lose." (XYZAffair0, [1]).
   - "I've been placing the 0 cost event and khalifa in life any given opportunity so I can rest their characters"
     (Future_future9784, [3]).
6. **Confiança**: as três regras do espelho são afirmação explícita do jogador com a credencial mais forte destes
   tópicos (ainda assim contestada no tópico 4) e não foram rebatidas. O plano contra Buggy é o que um jogador diz
   fazer, sem número de vitórias, e dois comentários (7 e 1 pontos) dizem que o confronto é quase perdido de saída.

---

## Síntese entre os tópicos, por capítulo do guia

Cada linha traz quantas vozes sustentam o ponto. Em fórum, cada voz pesa pouco.

- **Quem começa / mulligan / turnos de 1 a 4 DON!!**: **nenhum tópico comenta** do lado do Spandam. Do lado do
  oponente, a Robin ganha com buscador no turno 1 e 3 ataques com 3/4 DON!! (1 voz, [8]), ou seja, o começo lento
  do Spandam é o que a Robin explora; e um sinal de lista com Buster Call é "no plays until t6" (Kuzanity).
- **Meio de jogo**
  - A cura passa a ser de 2 Vidas por turno a partir do turno 7 (Kuzanity); os Triggers compram o tempo até lá.
  - Teach OP16-119 serve para **arrumar os Triggers na Vida** (2 vozes, [7] e [10]) e é dito insubstituível.
  - O que pôr na Vida: Iron Body Empty Tree e Kalifa, pelo Trigger de virar (1 voz). Nenhum tópico discute topo
    contra fundo da Vida.
  - Zehahahahaha! baixa o Teach de custo 8 ou o de custo 10 e, no mesmo turno, o Líder cura (1 voz); o Trigger do
    Teach "negates then KOs", passando por proteção como a do Zoro (1 voz).
  - Ficar com **3 ou mais de Vida** no espelho (Kuzanity).
- **Fim de jogo / Buster Call**
  - Quando sim: Counter na mão acima do dano letal do oponente (14k contra Baroque Works, 16k contra verde com
    Shanks) e uma cura na mão; 3 ou 4 Vice-Almirantes bastam; no turno seguinte, Borsalino + Líder voltam a 2 de
    Vida e todo o resto ataca (Kuzanity). É "turning point", não finalizador (1 voz).
  - Quando não: oponente com proteção contra remoção (3 vozes), com Unblockable, efeito de virar ou Rush para
    passar do Blocker (2 vozes); contra Franky de controle o oponente já sabe não estender Shanks/Chopper.
  - Construção: 2 cópias em vez de 3 (3 vozes); segundo Vice-Almirante Blocker (3 vozes a favor, Kuzanity contra);
    "2 de cada Vice-Almirante" (1 voz).
  - Balanço: a maioria e os comentários mais votados acham Buster Call isca ou carta secundária; contra Buggy uma
    voz diz que é o único caminho.
- **Ataque**
  - Com Jabra, Kaku e Lucci na mesa, anexar DON!! e bater nos **Personagens virados** para o oponente gastar
    Counter ou perder o corpo, mantendo 2 Personagens ativos (1 voz, contra Buggy).
  - Contra quem ataca antes de baixar cartas (o padrão de quem enfrenta Spandam), o Spandam "rest and run into
    them" (1 voz, vista do lado do Franky).
  - No espelho, atacar com Pudding e corpos pequenos sem protegê-los, para forçar gasto de carta ou Trigger mal
    usado (Kuzanity).
- **Defesa / Trigger**
  - A remoção por Trigger não tem limite por turno, e isso dita a ordem de jogo do oponente (5 vozes).
  - Virar às vezes vale mais que mandar para o fundo, por causa da proteção contra remoção em campo (1 voz).
  - Há corpos de custo 10 fora do alcance dos Triggers (2 vozes); Stussy OP07-085 é a resposta citada (2 vozes).
  - Ahiru EB05-051 vira a carta de proteção do oponente para o Spandam bater nela (2 vozes, [10] e [6]).
- **Descarte**: Counter +2000 que seja CP preto, e não Vice-Almirante, porque também paga o Líder (1 voz).
  Descartar Vice-Almirante denuncia Buster Call (1 voz). Nada sobre Pudding ou Funkfreed.
- **Erros comuns / regras**
  - Robin 4c da OP18 só protege no turno do oponente: não protege de Trigger, só de Buster Call (4 vozes).
  - Vice-Almirante Blocker na mão não entra pelo Buster Call (3 vozes).
  - "Blocker Teach" é restrito a Líder dos Piratas do Barba Negra (Kuzanity).
  - Teach de custo 10 na Vida "hurts" e na mão é "brick" que não dá para ciclar (2 vozes).
- **Cartas em disputa**: Borsalino (2 vozes dizem que não precisa; Kuzanity o usa como melhor cura pós-Buster
  Call); Rob Lucci OP18-113 (Kuzanity corta, mas poria contra Buggy e espelho; outros o usam para tirar Vida);
  Teach de custo 10 (3 vozes pedem mais cópias, 1 voz chama de ruim); Zoro OP17-095 (3 vozes a favor, para espelho
  e Buggy); Baby 5 (1 a favor, 1 em dúvida); Rob Lucci EB04-048 (pouco usado; 4 motivos dados).

## Síntese por confronto

| Oponente | Leitura do fórum | O que o oponente faz | O que o Spandam faz |
|---|---|---|---|
| Franky OP18-021 | Muito bom para o Spandam (unânime; "most favored meta matchup") | Ataca antes de baixar; Nola/Laboon/promo Robin; versão ramp com corpos grandes; trava a Kalifa; Queen 9c com Banish | Triggers sem limite por turno; vira quem atacou e bate; cura mais rápido que o dano; Teach de custo 10 deixa os Stages mortos (1 voz) |
| Nico Robin EB05-010 | Robin diz vencer (2 vozes) | Buscador no T1, 3 ataques com 3/4 DON!!; EB05 Robin baixa corpos mais rápido que os Triggers; Laboon/Bonney | Não comentado |
| Rocks.D.Xebec OP17-039 | Muito bom para o Rocks ([12]) | Enche a mesa, não protege, 2+ Rocks de custo 10, limpa a mesa do Spandam antes da Vida; Stussy contra Teach 10 | Não comentado; "0 way to deal with big bodies outside of his triggers" |
| Buggy OP09-042 | O pior (todos) | Vários "Croc Mihawk" (proteção por descarte, 1 por turno); Buggy 10c manda o Teach para o fundo | Buster Call (1 voz: único caminho); 2 Triggers de remoção no mesmo turno; empilhar Vida; Lucci para Vida baixa; Zoro |
| Espelho | Arrastado; ruim para a versão Zehahahahaha!/Buster Call | Igual | Ficar com 3+ de Vida; atacar com corpos pequenos sem proteger; ler se há Buster Call; Zoro; Lucci; Vice-Almirante com Banish (opinião) |
| Saint Gunko OP18-060 | Dividido: Kuzanity diz "easiest"; 2 vozes dizem que a Gunko vence | Banish do Shamrock todo turno, Rush | Versão Buster Call "plays pretty well into gunko" (1 voz) |
| Karoo OP18-001 / "Alabasta" | Bom para eles (2 vozes, [11] e [8]) | Rush | Não comentado |
| Luffy OP13-001 | Ruim para o Luffy ([5]) | Decken mata o Teach 10; Shanks 14k + Líder 5k passam do Blocker pós-Buster Call | Teach 10 anula os Counters do "RG Luffy" (Kuzanity) |
| Luffy OP18-022 (verde) | Favorável segundo Kuzanity | Shanks 14k | 16k de Counter antes do Buster Call; Blocker na mão atrapalha |
| Enel OP15-058 | Favorável segundo Kuzanity | Cura do Enel | Teach 10 "stops Enel heal" |
| Baroque Works (Ms. All Sunday OP18-041?) | Não avaliado | Mr.1 deixa o Líder Unblockable com 8 DON!! sobrando | 14k de Counter antes do Buster Call |
| Sabo OP13-004 | Ruim para o Spandam (2 vozes) | Vários corpos grandes | Não comentado |
| Elbaf (gigantes), Boa | Elbaf: 1 voz diz que vence o Spandam, Kuzanity diz "easiest"; Boa: "easiest" (Kuzanity) | Elbaf atrapalha efeitos por custo | Teach 10 anula a habilidade da Boa |

Observação: no tópico 4 o texto diz "baroque works deck" sem nome de Líder; a ligação com Ms. All Sunday é minha
suposição e por isso está com "?".

## As 10 citações mais úteis (para conferência)

1. "With buster call you only need to worry about two things, your opponent's killing thresholds and having a card
   that can heal in hand." (Kuzanity, tópico 4).
2. "Most of the time you can win with 3 or 4 on the field, so prioritize getting above killing thresholds rather
   than maximizing buster call value." (Kuzanity, tópico 4).
3. "The turn after the buster call, you heal back to 2, best combo is often borsalino + leader." (Kuzanity,
   tópico 4).
4. "Try to stay at 3+ health. If you take one damage at 2 the opponent can Lucci or Zehahaha" (Kuzanity, tópico
   8c).
5. "Swing with your puddings/ shitters but don't protect them." (Kuzanity, tópico 8c).
6. "You need some sort of way to deal with anti-removal, like EB05 Ahiru. You also need Teach." (knave_of_knives,
   tópico 7, [10]).
7. "he has 0 way to deal with big bodies outside of his triggers. it's a very favored MU for rocks" (halfcastdota,
   tópico 3, [12]).
8. "If they get 2 croc mihawks on board you lose." (XYZAffair0, tópico 8c).
9. "Rush is very helpful into the matchup and the banish from shamrock is incredibly important." (Blaziken16,
   tópico 5, [8]).
10. "IF YOU HAVE CHARACTERS on board swing with CHARACTERS FIRST. cuz they will just remove characters with
    triggers." (Yankees4cookies, tópico 1).

## Confiança geral

- **Afirmação explícita de quem joga Spandam**: Kuzanity (tópicos 4 e 8c), Future_future9784 (8c),
  Chadbigears801 (6), RadicalBeam (1), paokoutsopodi (7 e 8a). Só o Kuzanity traz números, e são de 24 jogos em
  simulador, contestados por dezenas de votos.
- **Só opinião de construção, sem resultado**: quase tudo dos tópicos 6 e 7.
- **Lado do oponente**: tópicos 1, 2, 3, 5, 8a e 8b; bons para saber o que o Spandam vai enfrentar (ordem de
  ataque, Nola, corpos grandes, Rush, Banish), fracos como prova de taxa de vitória.
- **Lacunas**: nenhum tópico fala de quem começa, de mulligan, dos turnos iniciais, de topo contra fundo da Vida,
  de quando o Líder ataca em vez de curar, nem de Law, Luffy ST10-002, Luffy & Ace ou Ms. All Sunday pelo nome. As
  listas em imagem não foram lidas.
