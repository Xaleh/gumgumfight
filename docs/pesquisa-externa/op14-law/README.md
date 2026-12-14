# Pesquisa externa: Trafalgar Law Vermelho (OP14-001)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que os
guias, vídeos, listas vencedoras e estatísticas publicados fora acrescentam ao guia que a rotina do meta escreveu a
partir dos nossos torneios?

O resultado é o rascunho em `data/decks/meta/drafts/op14-law.md`, com as perguntas em
`data/decks/meta/drafts/op14-law.json`, que **espera a revisão na Oficina**. Ele reescreve no lugar o rascunho da
rotina do mesmo dia (pacote `2026-12-14`), que ainda não tinha sido revisado; as decisões da revisão de 03/12/2026
(guia publicado, `data/decks/meta/fontes/op14-law.md`) continuam sendo a regra. Das seis perguntas da rotina, as seis
continuam abertas e foram reescritas com o que as fontes dizem; entraram duas novas (`matchups-spandam` e
`descarte-troca-law-9`). Esta pasta guarda o material de onde o texto saiu.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (o que as fontes confirmam, acrescentam e onde discordam da revisão ou dos nossos números) e por confronto (números de fora com amostra, o que o oponente faz, o plano), com a sigla e o peso de cada afirmação |
| `notas/fontes-jp.md` | Fontes japonesas (traduzidas): artigo de jogador de torecajapan, guia e listas da Card Rush, lista de Flagship do tcg-portal, artigos do note (あんにん, PROS) e vídeos (ONE PIECEカード研究所, TMGカード部, まぐちゃんねる) |
| `notas/fontes-en.md` | Fontes em inglês: vídeos de NightingaleTCG e Diamond OPTCG, o índice do guia pago da Metafy e o fio do Reddit que não abriu |
| `notas/stats.md` | Estatística e resultados: onepiece.gg (página do Líder, ChinoizeCup #147, Regional de Utrecht), TCG Contender (formato japonês, Malásia, Singapura), TheEgman, opmetagame |

## Como foi feito

1. **Busca e leitura.** Três frentes (japonês, inglês, estatística). Cada nota grava o que a fonte diz, com data,
   link, credencial de quem fala e o tamanho da amostra de todo número.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). As
   legendas estragam nomes ("Ruyuo" é o Rakuyo, "Raelian" é o Silvers Rayleigh, "ゴボニ" é a Bonney de 5); onde não
   deu para achar a carta, está escrito `[nome incerto]`. Onde o texto da carta corrige a fonte, está dito.
3. **Síntese.** Por capítulo e por confronto, com a sigla da fonte e o peso (várias fontes, duas, uma, só visto em
   partida). DIA-REG, DIA-17 e META-DIA são do mesmo autor, MAG-1 e MAG-2 do mesmo canal, e as siglas OPGG e TCGC do
   mesmo site: cada grupo conta como uma fonte.
4. **Rascunho.** O rascunho da rotina foi reescrito com os acréscimos marcados **(externo: SIGLA)**, **(pelo texto da
   carta)** e **(ponto a conferir)**, mantendo a citação da rotina e os nossos números. A lista e o perfil do bot não
   mudaram.

## Limites

- **Ninguém aqui jogou os confrontos.** São relatos e estatísticas dos outros. A fonte de mais peso (TJ-MARU) tem
  resultado com o Law num torneio não oficial; os 7 títulos de Flagship do autor são com outros Líderes. Quem levou o
  deck a um Regional (VID-NGT) ficou fora do top.
- **Seções pagas não lidas**: o artigo do TJ-MARU (os planos por confronto: só os títulos foram lidos, e o rascunho
  usa só o que os títulos dizem), o de あんにん (listas 2 e 3, mulligan por tipo), o do PROS (lista e como jogar) e o
  guia da Metafy (só o índice). O "como jogar" separado de あんにん não foi achado aberto.
- **Listas**: a do TJ-MARU está numa imagem que não veio (só se sabe o que entra e o que sai pelo texto). A do 2º lugar
  da Malásia vem de um artigo escrito com IA, que a chama de campeã; o TCG Contender dá 2º e não expandiu a lista. A do
  campeão do ChinoizeCup #147 não foi publicada: o que se sabe vem do comentário de um vídeo. A lista do Flagship de
  02/12 não traz o número de jogadores. As listas de Singapura e da Malásia no TCG Contender não abriram.
- **Estatística de antes do banimento de 27/11/2026**: os confrontos do OPTCG Meta e do OPlayTCG (até 27/11) e a
  página do onepiece.gg (30 dias, com o aviso de que inclui o período anterior; o filtro não mudou a página). O
  banimento não atingiu o Law, mas mudou os oponentes (o Luffy OP13-001 perdeu a Bonney de 5). Os confrontos do TCG
  Contender são "estimativa de IA" e não entram.
- **Números de tela não lidos**: as porcentagens de confronto que o Diamond OPTCG mostra na tela e os números da
  semana do TheEgman.
- **Legendas automáticas**: os vídeos japoneses de teoria (まぐちゃんねる) têm vozes sintéticas e legenda traduzida; o
  do ONE PIECEカード研究所 tem legenda muito ruim. Os minutos das citações são aproximados.
- **Não cobertos**: Yamato OP16-079 (o confronto novo da amostra), Luffy OP18-022, Luffy & Ace ST30-001 e Sabo (só um
  número). O fio do Reddit não abriu (o site pediu login).
- **Identificações por dedução**: o "Luffy vermelho/verde" das fontes é o OP13-001 da nossa tabela (o que tinha a
  Bonney de 5, que pede Líder Supernovas); o "de 5 que traz os outros" do Gunko, pelo texto da carta, é o Saint
  Killingham preto (OP18-083), que joga o Sleeptids do descarte. A carta "MMA" de 3000 do Gunko (MAG-2) não foi
  identificada.
