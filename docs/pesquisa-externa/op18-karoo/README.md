# Pesquisa externa: Karoo Vermelho/Azul (OP18-001)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que os
guias, vídeos, artigos japoneses, sites de estatística e listas vencedoras publicados na internet acrescentam ao guia
do Karoo que a rotina do meta escreveu a partir dos nossos torneios e que o dono do projeto revisou em 11/12/2026?

O resultado é o rascunho `data/decks/meta/drafts/op18-karoo.md` (com as perguntas em `drafts/op18-karoo.json`), que
espera a revisão na Oficina. A versão interna revisada (`data/decks/meta/fontes/op18-karoo.md`), o guia público, a
lista (`op18-karoo.json`) e o perfil do bot (`op18-karoo.profile.json`) não mudam até lá. Esta pasta guarda o material
de onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/fontes.md` | O índice das notas e das listas vencedoras achadas |
| `notas/fontes-jp.md` | Guias, artigos e vídeos japoneses (traduzidos): página oficial, tradecard, cardrush (artigo e lista vencedora), note de cinco autores, tcg-portal, dois vídeos |
| `notas/fontes-en.md` | Vídeos em inglês, lidos pela transcrição, e as fontes que não abriram (Reddit, capítulo pago do guia do Franky) |
| `notas/stats.md` | Sites de estatística (onepiece.gg, tcgcontender, tcg-portal, OPlay e OPTCGMeta citados nos artigos), as listas vencedoras de loja e a comparação com a nossa tabela de confrontos |

## Como foi feito

1. **Busca e leitura.** Uma frente em japonês, uma em inglês (vídeos e fórum) e uma de estatística e listas. Cada
   fonte foi gravada com data, link, credencial de quem fala e o tamanho da amostra de todo número.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base. As legendas e os
   apelidos estragam os nomes ("Excalgator", "Banana Gator" e F-ワニ são o Accelegator OP18-043; "Shaka" é o Chaka);
   a carta foi achada pelo efeito e pelo custo. Onde o texto da carta desmente uma fonte, a síntese diz (um vídeo
   "bloqueia com o Karoo", e nenhum dos dois Karoo tem [Blocker]).
3. **Síntese.** Por capítulo e por confronto, com a sigla da fonte e o peso (várias fontes, duas, uma, só visto em
   partida).
4. **Rascunho.** O guia revisado em 11/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A
   decisão da revisão continua sendo a regra; onde uma fonte discorda ou propõe regra nova, o texto mostra as duas
   posições e marca **(ponto a conferir)**. Os nossos números continuam sendo os da amostra e da tabela; número de
   fora entra com fonte e amostra.

Entraram 21 fontes: 6 vídeos em inglês, 2 vídeos japoneses, 9 artigos e guias japoneses (um oficial, dois de loja,
cinco note e uma wiki), uma lista vencedora de loja japonesa e 3 sites de estatística e listas.

## Limites

- **Nenhum relato de jogador com resultado em torneio presencial com o Karoo.** Não achamos ninguém que tenha ido bem
  com o deck num Regional, Treasure Cup ou CS. As três listas vencedoras são de torneio de loja (EUA 21/11, Japão
  22/11 e 05/12), sem número de jogadores e sem comentário de quem jogou. Os vídeos são de simulador ou de loja.
  Dois artigos (BANDAI-JP, TRADE) e quatro vídeos (OPCK, BERRY, VVULF, LEISURE) são de antes do lançamento, e o
  PROS é teoria da semana do lançamento.
- **As seções pagas dos artigos japoneses não foram lidas**: ANNIN, NEMU, PROS, HIYORI e KAIHEI. São as que trazem o
  mulligan, o plano por confronto turno a turno, quantas Nami usar e as contas do letal contra o Buggy.
- **A estatística por confronto é do OPlay** (simulador japonês, ranqueadas de 7 dias até 09/12, 20.217 jogos),
  citada num artigo escrito com IA; o próprio texto pede para não confundir com resultado de torneio. É de depois do
  banimento de 27/11. A do OPTCGMeta (Buggy, 100 jogos) é acumulada da ladder até 08/12, e o autor diz que o intervalo
  de confiança inclui 50%.
- **Listas em imagem não lidas**: a do TRADE, a do PROS e a do EGMAN (no site dele, não aberto). A do AKEMI foi
  reconstruída da fala, sem todas as quantidades.
- **Não abriram**: os três tópicos do Reddit (exigem login), o capítulo "VS KAROO" do guia pago do Franky, as listas
  do pankurecords (só o trecho da busca) e um vídeo de resultados de Regional que talvez não tenha Karoo. O vídeo
  oficial da Bandai foi descartado (formato Extra).
- **Nomes incertos**: o "Luffy de 6" do Franky e a "Charlotte Linlin amarela" e o "Brook" dos jogos do AKEMI ficaram
  sem número; a Gloriosa do Rocks foi identificada pelo efeito e pelo custo (OP17-046).
- **Ninguém aqui jogou os confrontos.** São relatos e estatísticas dos outros.
