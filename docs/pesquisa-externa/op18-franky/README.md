# Pesquisa externa: Franky Verde/Roxo (OP18-021)

Pesquisa de 13 e 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o
que os guias, vídeos, fóruns e estatísticas publicados na internet acrescentam ao guia do Franky, revisado pelo dono do
projeto em 04/12 e em 11/12/2026 a partir dos nossos torneios?

O resultado é o rascunho em `data/decks/meta/drafts/op18-franky.md` (com os pontos a conferir em
`data/decks/meta/drafts/op18-franky.json`), que **espera a revisão do dono do projeto na Oficina**. A lista
(`op18-franky.json`) e o perfil do bot (`op18-franky.profile.json`) não mudam até lá. Esta pasta guarda o material de
onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese: por capítulo (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte e detalhes) e por confronto (os 14 Líderes da nossa tabela e os outros que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/fontes.md` | O índice das fontes e as listas vencedoras mais recentes encontradas |
| `notas/stats.md` | Estatística e artigos de dados: OPTCG Web Sim, quatro artigos do Shonen TCG, onepiece.gg |
| `notas/fontes-en.md` | Vídeos em inglês e espanhol (Mr. Pow, Silver OPTCG, Atrocious TCG) e três tópicos do r/OnePieceTCG |
| `notas/fontes-jp.md` | Vídeos e artigos japoneses: まぐちゃんねる, 紅茶派閥, のぞう, TCG攻略note LABO, 山川洋明, 海兵C, ナツメ |

## Como foi feito

1. **Busca e leitura.** Três frentes (estatística, fontes em inglês e espanhol, fontes japonesas). Cada uma gravou o
   que cada fonte diz, com data, link, credencial de quem fala e o tamanho da amostra de todo número.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base (`card.py`). As
   legendas estragam nomes ("Soja King" é o Zoro & Sogeking, "Mamarogen" é o Mamaragan, "Mokuba" é o White Hobby
   Horse 1); a carta foi achada pelo efeito e pelo custo, e onde não deu está escrito `[nome incerto]`.
3. **Síntese.** Uma por capítulo e uma por confronto, no mesmo arquivo, sempre com a sigla da fonte e o peso (várias
   fontes, duas, uma, só visto em partida).
4. **Rascunho.** O guia revisado em 11/12/2026 foi reescrito com os acréscimos marcados. A decisão da revisão continua
   sendo a regra; onde uma fonte discorda, o texto mostra as duas posições e marca **(ponto a conferir)**. Os nossos
   números continuam sendo os da tabela; número de fora entra com fonte e amostra.

## Limites

- **Ninguém aqui jogou o deck.** São relatos e estatísticas dos outros. Só duas fontes são de jogador com resultado
  presencial falando do próprio deck (o vídeo do 紅茶派閥, top 4 de Área, e as notas do 山川洋明, torneios de loja).
- **As seções pagas não foram lidas**: as notas da のぞう, do LABO (três artigos), do 山川洋明, do 海兵C e da ナツメ
  foram lidas só na parte aberta. Os planos por confronto do LABO-C e do 海兵C, e a lista e os confrontos da ナツメ,
  estão no pago. A parte aberta da ナツメ não tem nada de jogo.
- **A lista do top 4 de Área do 紅茶派閥 foi reconstruída da fala**: ela só aparece na tela, e as quantidades de
  Mini-Merry, White Hobby Horse 1 e Franky Family não foram ditas. Duas cartas ficaram com o nome incerto ("Brook" de
  6, que pelo efeito parece o OP09-073, e "Roro", que parece o Trafalgar Law OP09-069).
- **As listas do 山川洋明 estão em imagem** e não foram lidas; o texto aberto se contradiz sobre o custo máximo (6, e
  depois um Chopper de 9).
- **As legendas dos vídeos foram traduzidas automaticamente** (japonês e espanhol para inglês); os minutos das
  citações em inglês sem marca de tempo são estimados.
- **Quase toda a estatística é de antes do banimento de 27/11**: o OPTCG Web Sim (jogos de 8 a 24/11) e os artigos do
  Shonen TCG (cups de 16 a 25/11). O onepiece.gg mistura as duas janelas (o filtro só pós-banimento não foi aberto) e
  esconde 8 de 10 confrontos atrás de paywall. O 海兵C usa uma foto do OPTCGMeta de 04/12.
- **Os números do OPlayTCG** (43.659 jogos e os confrontos) vêm citados pelos vídeos da まぐちゃんねる; a fonte não foi
  aberta. Os vídeos são roteiro com vozes sintéticas, sem autor identificado.
- **O Reddit foi lido por um provedor de dados**; o old.reddit não abriu.
- **Um número do nosso guia não fecha com o texto da carta**: o Franky de 6 "trouxe" o Iceburg 7 vezes, mas o Iceburg
  não é Straw Hat nem Franky Family. Está dito no rascunho e na síntese.
