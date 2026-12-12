# Brief comum da síntese (Spandam Preto/Amarelo, OP18)

Sete pesquisadores leram fontes externas sobre o deck do Líder Spandam OP18-079 e gravaram o que cada fonte diz em:

- `jp-a.md` (guias japoneses: tradecard, note de annin0809, tcg-portal)
- `jp-b.md` (guias japoneses: PROS, のぞう, Bandai, 遊々亭, わっぽん, カードラッシュ, さかのこ)
- `video-a.md` (vídeos: lista do Regional de Alicante, dois de simulador)
- `video-b.md` (vídeos: Pawse Plays, Kuzanity, AkemiTCG, Vv, The OP Grinder)
- `forum.md` (dez tópicos do r/OnePieceTCG)
- `stats.md` (optcgwebsim, Shonen TCG, opdecks, onepiece.gg, TCGplayer)
- `oponentes.md` (guias do lado do oponente: Buggy, Sabo, Gunko, Rocks, Robin)

Há ainda duas fontes lidas antes, que não estão nesses arquivos e que você também deve usar:

- `pawse-spandam.txt (transcrição, não guardada)`: a transcrição inteira do vídeo "The Best Way to Build
  Spandam in OP18" (Pawse Plays, 24/11/2026, https://www.youtube.com/watch?v=_OaqCVvMtDQ), com jogos contra Gunko,
  Nico Robin, Rocks.D.Xebec e Luffy vermelho/verde. A legenda erra nomes ("Zipper Mouth" = Fukurou, "Katakuri" às
  vezes = Kaku, "Kio" = carta de proteção do Xebec de nome incerto, "Zeff haha" = Zehahahahaha!).
- Shonen TCG, "How to Beat Xebec in OP-18" (30/11/2026, https://www.shonentcg.com/blog/how-to-beat-xebec-op18): a
  remoção do Xebec para em custo: Gloriosa OP17-046 manda custo 5 ou menos para o fundo do deck, o Evento Rocks
  Pirates OP17-056 devolve custo 6 ou menos, Stussy OP17-054 impede de atacar custo-base 6 ou menos (ou qualquer um
  por 3 DON!!), Jinbe OP14-049 devolve custo 7 ou menos; então corpo de custo 8 ou mais fica. O Xebec tem pouco
  Counter (8 Eventos de +2000, poucos Personagens com Counter) e o Líder dele descarta 1 carta a cada ataque. Boa
  Hancock EB05-028 faz descartar 4 se a mão tiver 9 ou mais. Em seis ChinoizeCup, Spandam fez 4-8 contra Xebec. Os
  autores dizem que não jogaram os confrontos.
- Shonen TCG, "OP-18 Matchup Chart" (29/11/2026, https://www.shonentcg.com/blog/op-18-matchup-chart): Spandam 31-43
  no geral nas seis ChinoizeCup (41,9%), 1-10 contra Buggy.

O guia que já temos, com a nossa estatística e as decisões do dono do projeto ("revisão"), está em
`data/decks/meta/fontes/op18-spandam.md`. Leia-o inteiro: a síntese existe para melhorar esse
guia. Não edite nenhum arquivo do repositório.

Para conferir o texto de uma carta na nossa base (obrigatório antes de afirmar o que uma carta faz):
`python3 -I card.py OP18-100` (por número) ou
`python3 -I card.py "Crocodile & Mihawk"` (por pedaço do nome). Se a fonte
citar uma carta por um nome estragado, tente achá-la pelo efeito e pelo custo; se não achar, escreva
`[nome incerto]`. Quando o texto da carta desmentir a fonte, diga.

## Regras da síntese

- **Só o que as fontes dizem.** Nada de completar com conhecimento próprio. Dedução sua a partir do texto das
  cartas é permitida só se vier marcada como **(dedução)**.
- **Cada afirmação leva a sigla das fontes** entre colchetes (ex.: `[WAP][TCGP]`), e o peso: *várias fontes* (3 ou
  mais independentes), *duas fontes*, *uma fonte*, ou *só visto em partida* (o autor fez, não recomendou).
- **Peso das fontes, do maior para o menor**: jogador com resultado em torneio presencial falando do próprio deck;
  estatística com amostra declarada; jogador de simulador com jogos reais; wiki ou artigo sem credencial; teoria de
  antes do lançamento; comentário de fórum; texto que o próprio autor diz ser gerado por IA ou sem ter jogado.
- **Diga onde as fontes discordam entre si** e onde discordam do nosso guia ou da nossa estatística. Não escolha um
  lado: descreva os dois e em que condição cada um valeria.
- **Lista diferente da nossa**: conselho que depende de carta fora da nossa lista de referência leva o aviso
  "(depende de X, fora da nossa lista)". Nossa lista: 4 Spandam OP18-105, 2 Funkfreed, 4 Blueno, 4 Pudding, 4
  Borsalino, 4 Fukurou, 4 Kalifa, 4 Jabra, 4 Kaku, 5 Vice-Almirantes (1 de cada), 3 Teach OP16-119, 4 Rob Lucci
  OP18-113, 2 Iron Body Empty Tree, 2 Buster Call.
- Português do Brasil, frases diretas, sem travessão longo. Nomes de carta em inglês como na nossa base; carta de
  fora da nossa lista leva o número na primeira vez.
- No começo do seu arquivo, uma **tabela das fontes usadas**: sigla, autor ou canal, data, tipo, credencial, URL.
  Combine as siglas com o outro sintetizador: use exatamente as siglas da lista abaixo, e crie siglas novas só para
  fonte que não esteja nela.

Siglas: `ALI` vídeo da lista de Gianluca Di Clemente (Regional de Alicante) · `PAW1` Pawse Plays 24/11 · `PAW2` Pawse
Plays "Buster Call is win more" · `KUZ` Kuzanity (vídeo e tópico) · `AKE` AkemiTCG · `VV` o vídeo "Early BY Spandam
Testing" · `PROB` "OP18 Spandam Is Going To Be A PROBLEM" · `HOWG` "How Good is OP18 Spandam?" · `OPG` The OP
Grinder · `WEBSIM` optcgwebsim · `SHO` Shonen TCG (qualquer artigo; diga qual) · `OPD` opdecks · `OPGG` onepiece.gg ·
`TCGP` TCGplayer · `TRADE` tradecard.jp · `ANN` note de annin0809 · `PORTAL` tcg-portal.jp · `PROS` note do PROS ·
`NOZ` note de のぞう · `BANDAI` página oficial · `YUYU` 遊々亭 · `WAP` わっぽん · `RUSH` カードラッシュ · `SAKA` さかのこ ·
`RED` tópico do Reddit (diga qual) · `ZAN` Mirko Zanelli (Gunko) · `ACRE` AcreageTCG (Buggy) · `NIGHT` NightingaleTCG
(Sabo) · `MEZZO` Mezzotcg · `SIMON` Simonyaps / "Rocks vs The Meta".
