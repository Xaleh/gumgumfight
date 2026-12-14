# Pesquisa externa: Buggy Azul (OP09-042)

Pesquisa de 14/12/2026, no mesmo método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o
que os guias, vídeos, fóruns, listas de torneio e estatísticas publicados na internet acrescentam ao guia do Buggy
que o dono do projeto revisou em 07/12/2026 (`data/decks/meta/fontes/op09-buggy.md`)?

O resultado é o rascunho em `data/decks/meta/drafts/op09-buggy.md`, com as perguntas em
`data/decks/meta/drafts/op09-buggy.json`. Ele **espera a revisão na Oficina**: até lá, o guia publicado, a lista
(`data/decks/meta/op09-buggy.json`) e o perfil do bot (`op09-buggy.profile.json`) não mudam. Esta pasta guarda o
material de onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa, descarte, erros) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/fontes-en.md` | Fontes em inglês: o vídeo-guia ACRE, dois vídeos de lista, duas finais de Championship comentadas (Osaka e Tóquio), um vídeo do lado do Spandam e dois tópicos do r/OnePieceTCG |
| `notas/fontes-jp.md` | Fontes japonesas (traduzidas): dois vídeos, dois artigos, uma lista vencedora de loja, um artigo do lado do Luffy verde/roxo e um relatório de estatística |
| `notas/stats.md` | Listas de torneio e estatística: Regional de Alicante, TCGplayer, Bounty, SJ Cards e o relatório semanal de あんにん |

## Como foi feito

1. **Busca e leitura.** Três frentes (inglês, japonês, estatística e listas). Cada nota grava o que a fonte diz, com
   data, link, credencial e a amostra de todo número, e separa conselho geral **[regra]**, o que só aconteceu numa
   partida **[partida]** e número **[dado]**.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). As
   legendas automáticas estragam os nomes, sobretudo as japonesas; onde a carta não foi achada pelo efeito e pelo
   custo, está escrito `[nome incerto]` e não foi para o rascunho como fato.
3. **Síntese**, por capítulo e por confronto, com a sigla das fontes e o peso (várias fontes, duas, uma, só visto em
   partida).
4. **Rascunho.** O guia revisado em 07/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A
   decisão da revisão continua sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca
   **(ponto a conferir)**. Os números sem marca continuam sendo os da nossa amostra (pacote `2026-12-04`).

## O que a conferência de carta achou

- **O "Borsalino de 6" da revisão é o Borsalino ST33-004**: é o único Borsalino de custo 6 da nossa base (azul, 6000,
  Counter +2000, [Blocker], 3 a menos na mão no turno em que uma carta da mão foi descartada por efeito). Não é Cross
  Guild: o Líder não o joga. Está em três listas de torneio (campeã de ChinoizeCup, vencedora de loja no Japão,
  campeã de Flagship citada pelo JP-KAIHEI) e no artigo do tradecard.jp.
- **O Mr.3 de 1 não pode pegar o Mr.3 de 4**: o texto exclui "Mr.3(Galdino)". O guia-base, pelo nosso registro, diz
  que ele "pegou" o Mr.3 de 4 14 vezes. A contagem não bate com a carta: vale conferir o que o arquivo grava nessa
  escolha.
- **O Teach que deixa o Buggy de 10 em campo é o Líder OP09-081**, não o Personagem P-100 que a nota cita: o P-100
  anula ao atacar, no turno dele; o Líder OP09-081 anula os [On Play] do oponente até o fim do próximo turno dele.

## Limites

- **Nenhuma fonte é de jogador com resultado presencial falando do próprio deck.** O mais forte são as listas de
  torneio (sem comentário dos jogadores) e duas finais comentadas por quem assiste. O vídeo mais completo (ACRE) não
  tem resultado próprio, e os números de confronto dele vêm de outro canal, sem amostra por confronto.
- **Estatística de antes e de depois do banimento de 27/11 misturada.** JP-LGP (19/11), CAPT, DEMK, JP-OPCK e RED-1
  são de antes; parte dos 23 jogos do JP-KAIHEI também. BOUNTY e ANNIN usam os mesmos jogos das ChinoizeCups de 16 a
  25/11 (antes do banimento) e contam como uma fonte só para esses números.
- **Formato anterior**: JP-TRADE, JP-TAKO e RED-2 são do formato anterior ao OP18. Entraram as regras de carta e a
  ordem das jogadas, não as leituras de confronto.
- **Não abriram**: a parte 2 do vídeo do Crazy Rabbit'5 (só membros), o artigo do onepiece-card.com (erro de proxy)
  e o relatório do legrandplateau (403; só o trecho da busca). As listas de KDZ Millan e Voice (top 8 de Alicante) e
  a do 2º lugar do CS de Osaka vieram vazias. O vídeo com as listas de Aruta, Bakugeki e Svinci não foi lido.
- **Seções pagas não lidas**: o guia pago do ACRE, a parte do OP18 do JP-TAKO e os capítulos de jogo do JP-KAIHEI.
- **Listas reconstruídas**: a do ACRE foi montada pelo que ele diz carta a carta e depois conferida com a do Santos
  no OPTCG.GG (é a mesma). A do tradecard.jp foi montada pelas descrições. A da campeã de Osaka, segundo o ACRE, é a
  mesma que o ANNIN dá como campeã do BCGFest Japan (Aruta, 12-1): as duas descrições batem carta a carta, mas as
  fontes dão nomes diferentes ao torneio.
- **Legendas japonesas automáticas muito ruins** (JP-CRAZY): o que não deu para ler com segurança ficou de fora.
- **Ninguém aqui jogou os confrontos.** São relatos e números dos outros, de níveis muito diferentes; a coluna
  "Credencial" das tabelas diz quanto pesar cada um.
