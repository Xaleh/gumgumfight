# Pesquisa externa: Rocks.D.Xebec Azul (OP17-039)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que
os guias, vídeos, artigos japoneses, sites de estatística e listas vencedoras publicados na internet acrescentam ao
guia do Xebec revisado em 03/12/2026 (`data/decks/meta/fontes/op17-xebec.md`)?

O resultado é o rascunho `data/decks/meta/drafts/op17-xebec.md`, com as perguntas em
`data/decks/meta/drafts/op17-xebec.json`, que **espera a revisão do dono do projeto na Oficina**. A lista
(`data/decks/meta/op17-xebec.json`), o perfil do bot e o guia publicado não mudam até essa revisão. Esta pasta guarda
o material de onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa, descarte, regras) e por confronto (os 16 da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/fontes-en.md` | Vídeos e guia em inglês: VAMP (campeão de Pomona), EDO, NINJA (lado do Franky), GUNKO-M (lado do Gunko), OPDG; e a tabela das fontes que não abriram |
| `notas/fontes-jp.md` | Fontes japonesas, traduzidas: NOTE-Y (só a parte aberta), CRUSH, TIER1, YUYU, MASH, BANDAI |
| `notas/stats.md` | Estatística e listas vencedoras: SHONEN-X, ONEGG, EXPL, BOUNTY, TCGP, MX-FORUM, as listas de Utrecht, Alicante, Miyagi, TCG Nexus e Pomona |

## Como foi feito

1. **Busca e leitura.** Um pesquisador leu as fontes em inglês, em japonês e os sites de estatística e gravou o que
   cada uma diz, com data, link, credencial de quem fala, formato do jogo e o tamanho da amostra de todo número.
   Separou o que é conselho geral (`[regra]`) do que só aconteceu numa partida (`[partida]`).
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base. As legendas
   automáticas estragam nomes ("Kio" é o Kyo OP17-045, "Lynlin" é a Linlin OP17-049); onde não deu para achar a
   carta pelo efeito e pelo custo, está `[nome incerto]`.
3. **Síntese.** `sintese.md`, por capítulo e por confronto, com a sigla e o peso (várias fontes, duas, uma, só visto
   em partida).
4. **Rascunho.** O guia revisado em 03/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A
   decisão da revisão continua sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca
   **(ponto a conferir)**. Os oito pontos que mais mexem no texto viraram perguntas no `.json`.

## Limites

- **Ninguém aqui jogou os confrontos.** São relatos e estatísticas dos outros. A coluna "Credencial" das tabelas de
  fontes diz quanto pesar cada um. A fonte de mais peso do lado do Xebec (VAMP, o campeão de Pomona) é do **formato
  anterior**, com o Luffy OP13-001 jogando a Bonney EB05-001, par banido em 27/11.
- **Formato anterior**: VAMP, EDO, OPDG, TIER1, YUYU, BANDAI e a parte aberta do NOTE-Y são de antes do OP18. Do
  formato atual há só listas, estatística e as duas entrevistas do lado do oponente (NINJA, GUNKO-M).
- **A estatística do SHONEN-X é de 16 a 25/11/2026**, em cups online de simulador, melhor de 1, parte antes do
  banimento de 27/11; as amostras por confronto vão de 8 a 54 jogos. A janela de 30 dias do ONEGG também começa antes
  do banimento.
- **A seção paga do NOTE-Y não foi lida**: é onde estão as listas, a filosofia de jogo e a lista do autor para o
  OP18. Os percentuais dele são cálculo de probabilidade, não resultado.
- **Listas**: a de Alicante (2º lugar) veio com 46 cartas na página; os 4 There's No Authority que faltam foram
  deduzidos pela contagem de tipos (48 Rocks Pirates e 3 Former Rocks Pirates no onepiecedb.io). A de Utrecht veio
  por nome, sem número de carta: o "Jinbe" é provavelmente o OP14-049, não confirmado. As listas do CRUSH são imagem e
  não deram os nomes das cartas, só a taxa de uso. A lista e a tabela de confrontos do OPDG são imagem e não vieram.
- **Não abriram**: seis tópicos do r/OnePieceTCG (inclusive "How to beat Franky with Rocks?" e "Xebec vs Spandam",
  dos quais só há o título ou o trecho da busca), o onepiece-card.com e o relatório de taxa de vitória do LEGRAND
  (403; o autor declara escrever com IA, e o trecho da busca não foi usado).
- **Não lido**: o vídeo de partida "Gunko VS Xebec | 13th Don!! Showdown" e o vídeo de teoria do Joy Boys (primeira
  semana).
- **O plano do lado do Xebec contra o Franky e contra o Gunko** não aparece em nenhuma fonte lida: só o que esses
  oponentes fazem.
- As transcrições inteiras dos vídeos não foram guardadas; as notas trazem o trecho e o minuto aproximado (as
  legendas vieram sem marcação de tempo).
