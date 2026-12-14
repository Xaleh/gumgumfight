# Pesquisa externa: Ms. All Sunday Azul (OP18-041)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que os
guias, vídeos, fóruns e estatísticas publicados na internet acrescentam ao guia da Ms. All Sunday, revisado pelo dono
do projeto em 04/12/2026 a partir dos nossos torneios (9 jogos de 3 jogadores, a menor amostra da rodada)?

O resultado é o rascunho em `data/decks/meta/drafts/op18-all-sunday.md` (com os pontos a conferir em
`data/decks/meta/drafts/op18-all-sunday.json`), que **espera a revisão do dono do projeto na Oficina**. A lista
(`op18-all-sunday.json`) e o perfil do bot (`op18-all-sunday.profile.json`) não mudam até lá. Esta pasta guarda o
material de onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese: por capítulo (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação, e os erros de fonte que o texto das cartas desmente |
| `notas/stats.md` | Estatística: OPTCG Web Sim (3.247 jogos do ranking do simulador) e onepiece.gg (76 partidas de torneio) |
| `notas/fontes-en.md` | Fontes em inglês: o guia do OPDeckGuide, dois vídeos (Car D. Kaizoku; real_joshua com Vampire Gaming), a lista oficial da Bandai, a lista do ChinoizeCup no Bounty e dois tópicos do r/OnePieceTCG |
| `notas/fontes-jp.md` | Fontes japonesas: a lista vencedora de Osaka (TCG Portal), a wiki do TCG Portal, Card Rush, Mercard, PROS e あんにん (só as partes abertas) e dois vídeos (Crazy Rabbit, ONE PIECEカード研究所) |

## Como foi feito

1. **Busca e leitura.** Três frentes (estatística, fontes em inglês, fontes japonesas). Cada uma gravou o que cada
   fonte diz, com data, link, credencial de quem fala e o tamanho da amostra de todo número. Ao todo, 17 fontes
   (uma delas, o segundo tópico do Reddit, só divulga o guia do OPDeckGuide).
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). As
   legendas e as fontes usam apelidos ("Painter" é a Mr.3 & Miss.Goldenweek, "Rusher" é o Mr.1 & Miss Doublefinger,
   "Gravity Blade Merry Christmas" é o Mr.4); a carta foi achada pelo efeito e pelo custo, e onde não deu está
   escrito `[nome incerto]`.
3. **Síntese.** Por capítulo e por confronto, no mesmo arquivo, sempre com a sigla da fonte e o peso (várias fontes,
   duas, uma, só visto em partida).
4. **Rascunho.** O guia revisado em 04/12/2026 foi reescrito com os acréscimos marcados. A decisão da revisão continua
   sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca **(ponto a conferir)**. Os nossos
   números continuam sendo os da tabela; número de fora entra com fonte e amostra.

## Limites

- **Ninguém aqui jogou o deck, e nenhuma fonte é de jogador com resultado presencial falando do próprio deck.** As
  duas listas vencedoras de torneio presencial (1º lugar em Osaka em 05/12 e o campeão de um Standard Battle em
  22/11) vêm sem comentário de quem jogou; a segunda chega por um artigo que o autor declara escrever com IA. O mais
  forte é a estatística do simulador; depois vêm jogadores de simulador e guias sem credencial.
- **O deck não tem resultado em torneio grande**: não entrou no corte dos Regionais e CS de dezembro que o
  onepiece.gg acompanha, e no Japão aparece só em torneios de loja (Tier 4 na wiki do TCG Portal).
- **Quase toda a estatística é de antes do banimento de 27/11**: o OPTCG Web Sim (jogos de 8 a 23/11), os números do
  vídeo do Car D. Kaizoku (semana antes do banimento) e a lista do ChinoizeCup (16/11). O onepiece.gg mistura as duas
  janelas. A fonte do simulador diz não saber como o banimento muda os números.
- **As seções pagas não foram lidas**: PROS (a lista e "como pensar a lista") e あんにん (cartas-chave, mulligan,
  turno a turno e os confrontos contra Gunko, Law, Buggy, Luffy vermelho-verde e Rocks).
- **A lista do Card Rush foi lida em imagem**, e a identidade de um dos Mr.1 de custo 2 ficou incerta. A lista do
  vídeo da ONE PIECEカード研究所 só aparece na tela: o texto dá a contagem por tipo e algumas cartas.
- **A transcrição do vídeo do Crazy Rabbit veio traduzida para inglês e embaralhada**: a lista do slide não aparece,
  nomes de carta estão trocados e o turno exato do Mr.0 não é confiável. Pesa pouco.
- **Não abriram**: o artigo "青オールサンデー完全攻略" do look6hand (o link era de outro artigo), duas listas
  vencedoras de 23 e 24/11 achadas só no resultado da busca, e o artigo de pré-lançamento do 遊々亭.
- **O Reddit foi lido por um provedor de dados** (a página direta pede login).
- **A amostra nossa é de 9 jogos**: onde os números de fora divergem dos nossos (o Counter com a Vida cheia, os
  confrontos contra Sabo e Luffy & Ace), a diferença pode ser só do tamanho da amostra, do banimento ou da fila.
