# Pesquisa externa: Monkey.D.Luffy Verde/Azul (OP16-022)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que os
guias, vídeos, fóruns e estatísticas publicados na internet acrescentam ao guia do Luffy Verde/Azul, revisado pelo dono
do projeto em 07/12/2026 a partir dos nossos torneios (11 jogos, quase todos de um jogador)?

O resultado é o rascunho em `data/decks/meta/drafts/op16-luffy.md` (com os pontos a conferir em
`data/decks/meta/drafts/op16-luffy.json`), que **espera a revisão do dono do projeto na Oficina**. A lista
(`op16-luffy.json`) e o perfil do bot (`op16-luffy.profile.json`) não mudam até lá. Esta pasta guarda o material de
onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese: por capítulo (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/stats.md` | Estatística e listas: OPTCG Web Sim, opdecks.xyz (Líder, três listas e matriz), onepiece.gg, gumgum.gg (site de listas de fora, sem relação com o projeto), dois artigos do Shonen TCG |
| `notas/fontes-en.md` | Vídeos e artigos em inglês: Agre, Vampyr Gaming com Adam, TCGplayer, a descrição de uma partida do lado do Buggy, a lista oficial da Bandai e três tópicos do r/OnePieceTCG (não abriram) |
| `notas/fontes-jp.md` | Artigos e listas japoneses: Card Rush (lista e guia), TCG Portal, ろい, ワンハッピー, がぶ, あび, ばんちき, とらす, 遊々亭 |

## Como foi feito

1. **Busca e leitura.** Três frentes (estatística e listas, fontes em inglês, fontes japonesas). Cada uma gravou o que
   cada fonte diz, com data, link, credencial de quem fala e o tamanho da amostra de todo número, separando conselho
   geral do autor ([regra]) do que ele só fez numa partida ([partida]).
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). Os
   apelidos japoneses e ingleses foram resolvidos pelo efeito e pelo custo (por exemplo, 2ギャル e "Galdino de 2" são o
   Mr.3 ST30-014). Onde o texto da carta desmente a fonte, a síntese diz: o Twin Jet Pistol vira, não "limpa"; o Líder
   do Luffy OP13-001 sobe de poder, não "impede ataques"; o Mr.3 OP16-037 não passa pelo Kyo; a promo do Buggy que o
   vídeo não nomeou é o Buggy P-084 e trava os Personagens de custo 3 e 4.
3. **Síntese.** Uma por capítulo e uma por confronto, no mesmo arquivo, sempre com a sigla da fonte e o peso (várias
   fontes, duas, uma, só visto em partida).
4. **Rascunho.** O guia revisado em 07/12/2026 foi reescrito com os acréscimos marcados. A decisão da revisão continua
   sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca **(ponto a conferir)**. Os nossos
   números continuam sendo os da tabela; número de fora entra com fonte e amostra.

## Limites

- **Quase todo o conselho é do formato anterior.** O Líder foi o mais jogado do OP16 e quase sumiu no OP17 e no OP18
  (0,5% a 1% das partidas). Os quatro jogadores com resultado presencial falando do próprio deck (Adam, とらす, ろい,
  あび) são do OP16 ou do OP17, contra um meta que mudou (Nami, Teach, Rosinante, Mihawk verde). Do OP18 há um vídeo
  com três partidas de simulador (Agre), a estatística de ladder e listas sem comentário.
- **Ninguém aqui jogou o deck.** São relatos e estatísticas dos outros, de níveis muito diferentes; a coluna
  "Credencial" das tabelas diz quanto pesar cada um.
- **Não abriram**: os três tópicos do r/OnePieceTCG (o Reddit pede login; do tópico do campeão só há o que o Shonen
  TCG cita), o artigo do PROS (só o título) e quatro guias do note (uni_c_tube, legit_eel9981, kuru_atto, nozou_labs),
  quase todos pagos. A matriz de confrontos do opdecks.xyz abriu, mas não tem este Líder.
- **As seções pagas não foram lidas**: ろい (os confrontos), がぶ (a lista e todo o conteúdo do campeão da CS de Osaka),
  とらす (o plano de jogo; a parte grátis cobre cartas e confrontos) e o guia "The Green Bible" do autor do tópico do
  Reddit.
- **Listas sem fala**: as listas campeãs de OP18 (opdecks.xyz, Card Rush, gumgum.gg) não têm comentário do jogador. A
  lista da página de vídeo do Agre e a da entrevista do Adam vêm da descrição dos vídeos; os nomes das cartas do artigo
  do 遊々亭 não carregaram.
- **O banimento de 27/11**: as listas de loja do OP18 (11 a 26/11), a lista campeã do Flagship (20/11) e a lista do
  onepiece.gg (16/11) são de antes dele. A estatística do OPTCG Web Sim (22/11 a 10/12) é quase toda de depois; a do
  onepiece.gg mistura os dois.
- **As transcrições do YouTube vieram sem marcação de tempo**: os minutos das citações nas notas são estimados (erro de
  uns 2 minutos). As porcentagens de confronto do Adam são palpite dele ("I feel").
- **Nomes que ficaram incertos**: a carta de proteção do Franky que o Agre chama de "Robin" (não está na nossa lista do
  Franky) e as cartas do Enel que o Card Rush cita em japonês.
