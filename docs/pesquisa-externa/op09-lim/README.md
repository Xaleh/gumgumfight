# Pesquisa externa: Lim Verde/Roxo (OP09-022)

Pesquisa de 14/12/2026, no mesmo método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o
que os guias, vídeos, fóruns, resultados de torneio e estatísticas publicados na internet acrescentam ao guia da Lim
que o dono do projeto revisou em 04/12/2026 (`data/decks/meta/fontes/op09-lim.md`)?

O resultado é o rascunho em `data/decks/meta/drafts/op09-lim.md`, com as perguntas em
`data/decks/meta/drafts/op09-lim.json`. Ele **espera a revisão na Oficina**: até lá, o guia publicado, a lista
(`data/decks/meta/op09-lim.json`) e o perfil do bot (`op09-lim.profile.json`) não mudam. Esta pasta guarda o
material de onde o texto saiu, para quem quiser conferir uma afirmação.

**O pedido da pesquisa citou o Líder como OP09-061**, que na nossa base é um Monkey.D.Luffy roxo/preto. A Lim Líder é
**OP09-022** (5000, 4 de Vida, Verde/Roxo), o `leader` do `op09-lim.json`; o pesquisador corrigiu e todas as buscas
foram por OP09-022 (a nota está no começo de `notas/stats.md`).

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte e regras) e por confronto (os 8 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação, e o que a conferência de carta achou |
| `notas/fontes-jp.md` | Fontes japonesas (traduzidas): três artigos pagos de jogadores com resultado (só a parte aberta), um quarto só com a imagem da lista, dois guias de loja e uma avaliação de cartas do OP18 |
| `notas/fontes-en.md` | Fontes em inglês: dois vídeos de lista (um com 3 partidas narradas), um vídeo de lista com guia, um guia escrito, um tópico do r/OnePieceTCG e a página oficial da Bandai |
| `notas/stats.md` | Estatística e resultados: OPTCG Web Sim (OP18), Straw Hat Stats (OP17), Limitless TCG, TCG PORTAL e o trecho do Car D. Kaizoku |

## Como foi feito

1. **Busca e leitura.** Três frentes (inglês, japonês, estatística e resultados). Cada nota grava o que a fonte diz,
   com data, link, credencial e a amostra de todo número, e separa conselho geral **[regra]**, o que só aconteceu
   numa partida **[partida]** e a leitura do pesquisador **[leitura minha]**.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). As
   legendas estragam os nomes ("Doofy" é o Doflamingo OP09-031, "Anel" é o Enel OP10-025); onde a carta não foi
   achada pelo efeito e pelo custo, está escrito `[nome incerto]` e não foi para o rascunho como fato.
3. **Síntese**, por capítulo e por confronto, com a sigla das fontes e o peso (várias fontes, duas, uma, só visto em
   partida).
4. **Rascunho.** O guia revisado em 04/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**, e
   **(externo: SIGLA, formato anterior)** quando a fonte é de antes do OP18. A decisão da revisão continua sendo a
   regra; onde uma fonte discorda ou propõe regra nova, o texto mostra as duas posições e marca **(ponto a
   conferir)**. Os números sem marca continuam sendo os da nossa amostra (pacote `2026-12-04`, 9 jogos).

## O que a conferência de carta achou

- **Yasopp (OP17-031), Kikunojo, Nola e o Luffy de 9 não são ODYSSEY**: o Líder não os joga e a Lim de 3 não os
  busca. Nenhuma fonte de fora usa o Yasopp.
- **A Nico Robin OP18-031 desvira o Luffy de 9**, que também é Water Seven; a nota do pesquisador dizia que, na Lim,
  ela só desviraria a si mesma.
- **O Shanks de 10 (OP13-028) impede a habilidade do Líder no turno**, pelo texto da nossa base ("you cannot play
  cards from your hand during this turn"). Duas fontes dizem que, pelo texto japonês, o Líder ainda funciona. A
  carta não está na nossa lista.
- **O I Know You're Strong (OP13-040)**, da nossa lista, é um Electrical Luna menor (até 2 Personagens virados de
  custo 7 ou menos não desviram): pode ser o "mini Luna" que a revisão citou sem dar o nome.

## Limites

- **Quase todo o material é do formato anterior.** Nenhum guia, vídeo, artigo ou tópico sobre a Lim foi escrito no
  formato OP18. Os mais novos são de fevereiro e maio de 2026; o resto é de dezembro de 2024 a janeiro de 2026. Só
  três fontes são do OP18: o OPTCG Web Sim (estatística, sem conselho), o Car D. Kaizoku (só o trecho da busca) e a
  avaliação de cartas da Tier One (teoria de antes do lançamento, sem falar da Lim). As regras de carta e a lógica do
  Líder valem; as leituras de confronto quase nunca, porque os Líderes de então não são os do OP18.
- **Nenhuma fonte usa a nossa lista**: Nola, Yasopp, Luffy de 9 e I Know You're Strong não aparecem fora.
- **As seções pagas dos artigos japoneses não foram lidas**: os confrontos do DCH e do NEON, e toda a parte de jogo
  do TORA (lista, escolhas e "como jogar"), que é o jogador com o resultado mais forte (7-2 no Regional de
  Hiroshima). A lista do HOKU está numa imagem que não deu para ler.
- **O guia do 遊々亭 veio sem os nomes das cartas** (não renderizaram); quase nada dele foi usado.
- **A estatística do OPTCG Web Sim é de 29/11 a 13/12/2026**, depois do banimento de 27/11, mas a página não mostrou
  a porcentagem por confronto (só o número de jogos, nenhum confronto com mais de 23) nem quantos jogos foram
  começando e em segundo. A lista "metahero" do site não foi convertida.
- **O Straw Hat Stats é do formato OP17** (22 a 29/10/2026), antes do OP18 e do banimento.
- **O Car D. Kaizoku não abriu** (pede assinatura): só o trecho da busca, sem janela nem origem dos jogos.
- **O tópico do Reddit** foi lido por um provedor de terceiros (o site não abriu direto).
- **As transcrições dos vídeos não têm marcação de tempo**; os minutos das citações são estimados.
- Os resultados presenciais (Limitless TCG, TCG PORTAL) param em 13/12/2025 e 03/03/2026.
