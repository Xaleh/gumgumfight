# Pesquisa externa: Monkey.D.Luffy Vermelho/Roxo (ST10-002)

Pesquisa de 14/12/2026, no mesmo método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o
que os guias, vídeos, fóruns, listas de torneio e estatísticas publicados na internet acrescentam ao guia do RP Luffy
que o dono do projeto revisou em 04/12/2026 (`data/decks/meta/fontes/st10-rp-luffy.md`)?

O resultado é o rascunho em `data/decks/meta/drafts/st10-rp-luffy.md`, com as perguntas em
`data/decks/meta/drafts/st10-rp-luffy.json`. Ele **espera a revisão na Oficina**: até lá, o guia publicado, a lista
(`data/decks/meta/st10-rp-luffy.json`) e o perfil do bot (`st10-rp-luffy.profile.json`) não mudam. Esta pasta guarda o
material de onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa, descarte, erros) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação, e o que a conferência de carta achou |
| `notas/fontes-en.md` | Fontes em inglês e espanhol: o artigo de lista da Bounty (top 4 do Victory Road), os vídeos de Johnny TCG e Silver OPTCG com partidas no simulador, e dois vídeos de HM94GAMEZ que não tinham legenda |
| `notas/fontes-jp.md` | Fontes japonesas (traduzidas): a wiki do TCG PORTAL, o guia e as listas da カードラッシュ, a parte aberta do artigo do PROS, uma partida do ZOKUCHI RECORDS, uma lista vencedora de loja, um artigo de loja de antes do banimento e uma página de listas só em imagem |
| `notas/stats.md` | Estatística e resultados: MetaHub (escada do simulador, post semanal e o regional de Kissimmee), o artigo de resultados da Bounty, o guia do tcgcontender, Limitless (formato anterior), dois tópicos do r/OnePieceTCG e um vídeo do Facebook que não abriu |

## Como foi feito

1. **Busca e leitura.** Três frentes (inglês e espanhol, japonês, estatística e resultados). Cada nota grava o que a
   fonte diz, com data, link, credencial e a amostra de todo número, e separa conselho geral **[regra]** do que só
   aconteceu numa partida **[partida]**.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). As
   legendas automáticas estragam os nomes ("Zoro Joro" é o Zoro-Juurou, "Amaru Gon" é o Mamaragan); onde a carta não
   foi achada pelo efeito e pelo custo, está escrito `[nome incerto]` e não foi para o rascunho como fato.
3. **Síntese**, por capítulo e por confronto, com a sigla das fontes e o peso (várias fontes, duas, uma, só visto em
   partida).
4. **Rascunho.** O guia revisado em 04/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A
   decisão da revisão continua sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca
   **(ponto a conferir)**. Os números sem marca continuam sendo os da nossa amostra (pacote `2026-12-04`).

## O que a conferência de carta achou

- **A ambiguidade da revisão sobre o Luffy de 10 se resolve pelo texto da carta**: com o Líder já usado no turno,
  depois do DON!! −10 não sobra DON!! para a habilidade do Luffy (custa virar 1) nem para a Nico Robin (custa 1). O que
  fica para depois é o Luffy de 10. Quatro fontes dizem o mesmo.
- **A Nico Robin depois do Luffy de 10 só funciona com o oponente em 8 DON!! ou mais**, e contra o Enel OP15-058
  nunca (o deck de DON!! dele tem 6 cartas).
- **A contagem do guia-base sobre o que os buscadores pegaram não bate com as cartas**: Nami e Thousand Sunny só acham
  Straw Hat Crew, e o guia diz que o Sunny pegou Mr.2.Bon.Kurei e Mamaragan e que a Nami pegou Yamato e Jewelry
  Bonney. Nenhuma das quatro é Straw Hat Crew. Vale conferir o que o arquivo grava nessa escolha.
- **O Teach Líder OP09-081 anula os nossos [On Play]**, inclusive o turno extra do Luffy de 10: explica os 11,6% do
  simulador num confronto que não está na nossa tabela.

## Limites

- **Nenhuma fonte é de jogador com resultado presencial falando do próprio deck.** O mais forte são listas de torneio
  sem comentário (top 4 do Victory Road, vencedoras japonesas de Flagship e Extra Grand Battle), a colocação no
  regional de Kissimmee (listas fechadas, não lidas) e a estatística do simulador. Os três vídeos com jogos são de
  simulador e sem credencial.
- **Ninguém aqui jogou os confrontos.** São relatos e números dos outros; a coluna "Credencial" das tabelas diz quanto
  pesar cada um.
- **Não abriram ou não deu para ler**: os dois vídeos de HM94GAMEZ (sem legenda; só a descrição, com partidas contra
  Karoo, All Sunday, Gunko e Franky), as listas da トレカジャパン (só imagem, inclusive a de 8-1 do Extra Grand Battle de
  Alicante), o vídeo do 2º lugar no Coliseum Final da Malásia (Facebook) e as listas do RP Luffy no regional de
  Kissimmee (fechadas na página). A Limitless só tem resultados até junho de 2025.
- **Seção paga não lida**: o artigo do PROS (a lista, o mulligan começando e em segundo e o começo de jogo).
- **Listas reconstruídas**: as do CRUSH foram lidas pelos nomes das imagens; a vencedora do Flagship de 06/12 do
  PORTAL está só em imagem, e dela só se sabe a contagem por custo.
- **Banimento**: SILVER (23/11), ZOKU (20/11), SAIKYO (23/11) e MERCA (19/11) são de antes do banimento de 27/11
  (11/28 nas fontes japonesas); SILVER, ZOKU e SAIKYO já jogam sabendo dele. META-B pega a semana de 23 a 29/11, com o
  banimento no meio. META-A, BOUNTY, JOHNNY, PORTAL, CRUSH e META-K são de depois.
- **Estatística de simulador**: META-A, META-B e BOUNTY são partidas online, quase todas melhor de 1, com jogadores de
  todo nível; confrontos com menos de 500 jogos (Sabo, Luffy & Ace, Teach, Enel OP05-098, Karoo) têm margem larga.
  BOUNTY não dá os jogos por confronto nem diz qual é o "tracker" dos 22 resultados de torneio.
- **Conflito de nome**: os dois artigos da Bounty dão nomes diferentes ao jogador do top 4 do Victory Road; não foi
  resolvido e não importa para o guia.
- **MERCA e CONTENDER valem pouco**: a loja diz que a parte do fim de jogo é inferência do texto das cartas; o
  CONTENDER parece gerado por máquina, erra cartas e dá um conselho que contradiz todas as fontes com jogo.
- As transcrições inteiras dos vídeos não foram guardadas; as notas trazem o trecho e o minuto.

## Links das fontes sem conteúdo aproveitável

- HM94-A: https://www.youtube.com/watch?v=vOyjTggewZ8 (15/10/2026, formato EB05)
- HM94-B: https://www.youtube.com/watch?v=gIa_r4P5sNE (25/11/2026)
- TJAPAN: https://torecajapan.jp/articles/100064 (atualizado em 14/12/2026)
- LIMITLESS: https://onepiece.limitlesstcg.com/decks/29 (só formato anterior)
- FB-COLISEUM: página zentcghobbies no Facebook (não abriu)
