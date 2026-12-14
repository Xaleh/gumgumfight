# Pesquisa externa: Nico Robin Verde/Amarelo (EB05-010)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que os
guias, vídeos, fóruns e estatísticas publicados na internet acrescentam ao guia que a rotina do meta escreveu a partir
dos nossos torneios (revisado pelo dono do projeto em 11/12/2026, pacote `2026-12-09`)?

O resultado é o rascunho `data/decks/meta/drafts/eb05-robin.md` (com as perguntas em `drafts/eb05-robin.json`), que
espera a revisão do dono do projeto na Oficina. Até lá, o guia publicado, a versão interna
(`data/decks/meta/fontes/eb05-robin.md`), a lista e o perfil do bot não mudam. Esta pasta guarda o material de onde o
texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), cada afirmação com a sigla da fonte e o peso |
| `notas/fontes-en.md` | Vídeos e artigo oficial em inglês: BANDAI, KAIZOKU, CAPY, APOLLO, PECAN, KAIZOKU-18, NOBLE |
| `notas/fontes-jp.md` | Fontes japonesas, traduzidas: TCGPORTAL, PROS, KAIHEI-FRANKY, KAIHEI-BUGGY, JP-CS |
| `notas/stats.md` | Estatística e listas: SHONEN, ONEPIECEGG, GUMGUM (o site gumgum.gg, de fora, sem relação com este projeto) |
| `notas/forum.md` | Dois tópicos do r/OnePieceTCG (RED-1, RED-2) |

## Como foi feito

1. **Busca e leitura.** O pesquisador leu 17 fontes e gravou o que cada uma diz, com data, link, credencial de quem
   fala e o tamanho da amostra de todo número, separando regra dita pelo autor, o que ele só fez em partida e o
   cruzamento dele com o texto das cartas.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto e o atributo foram lidos na nossa base
   (`card.py`). Três afirmações de fonte não batem com a carta e estão anotadas na síntese: o [Trigger] da You're the
   One Who Should Disappear. (OP06-115) vale só com 0 de Vida (uma fonte diz 2 ou menos); o Silvers Rayleigh
   (OP14-108) é Slash, não Wisdom; o Saint Killingham (OP18-064) impede de atacar, não vira o Personagem.
3. **Síntese.** Uma por capítulo e uma por confronto, em `sintese.md`, com o peso de cada ponto (várias fontes, duas,
   uma, só visto em partida).
4. **Rascunho.** O guia revisado em 11/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A decisão
   da revisão continua sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca **(ponto a
   conferir)**, e as sete divergências que mais mexem no texto viraram perguntas no `.json`.

## Limites

- **Ninguém aqui jogou os confrontos.** São relatos e estatísticas dos outros, de níveis muito diferentes; a coluna
  "Credencial" das tabelas de fontes diz quanto pesar cada um. Só duas fontes são de jogador com resultado
  presencial falando do próprio deck (CAPY, 8-0 em dois torneios de loja; APOLLO, top 16 no Regional de Knoxville), e
  as duas são do formato anterior.
- **Quase tudo é de antes do banimento de 27/11/2026**, e boa parte é do formato anterior (EB-05, sem cartas do
  OP18): BANDAI, KAIZOKU, CAPY, PROS, RED-1, RED-2, a parte de Knoxville do APOLLO e a maior parte do SHONEN. As
  partidas do OP18 de PECAN, KAIZOKU-18 e NOBLE são de 25 e 26/11, antes do banimento; o 5-15 do SHONEN contra a
  Saint Gunko é de cartas do OP18 jogadas antes de legais. A janela de 30 dias do ONEPIECEGG mistura antes e depois.
  Depois do banimento: as três listas do GUMGUM e os números do KAIHEI-FRANKY.
- **As seções pagas não foram lidas**: o PROS (faltam 5.984 caracteres, inclusive a jogada), o KAIHEI-FRANKY e o
  KAIHEI-BUGGY (só o capítulo 1 de cada, escrito do lado do oponente). Ficaram sem abrir: a nota do king_yashamaru
  sobre a Robin controle, duas notas pagas do OP18, a receita oficial japonesa (deck_116), um tópico de guia no
  Reddit e dois vídeos japoneses (um só para membros).
- **Listas reconstruídas da fala**: a lista do APOLLO não está na descrição do vídeo e as quantidades de Sweet 3
  Generals e You'll Frighten Me... ♡ não foram ditas; na prévia do OP18 ele "subiu uma" carta que o pesquisador leu
  como um Atlas. As listas do TCGPORTAL (campeã de Aichi), do PROS e do RED-2 estão em imagem e não foram lidas carta a
  carta.
- **Os confrontos do meio da tabela do ONEPIECEGG estão atrás de paywall**: só Spandam (67% em 18) e Luffy OP13-001
  (20% em 10) foram lidos.
- **Nomes de Líder**: "Luffy Vermelho/Verde" das fontes foi lido como o OP13-001 pelo par com a Bonney e pelo texto do
  Líder; "Luffy Verde/Azul", Kaido Roxo, Nami Azul/Amarela, Bonney Vermelha/Amarela, Zoro e Vivi não foram
  identificados na nossa base.
- **A transcrição do JP-CS** (partida de CS de loja japonês) é ruído de legenda automática e não entrou no texto.
- As transcrições inteiras dos vídeos não foram guardadas; as notas trazem o trecho e o minuto estimado.
