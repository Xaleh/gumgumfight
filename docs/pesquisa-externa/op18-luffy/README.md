# Pesquisa externa: Monkey.D.Luffy Verde (OP18-022)

Pesquisa de 14/12/2026. A pergunta, a mesma do piloto do Spandam: o que os guias, vídeos, fóruns e estatísticas
publicados na internet acrescentam ao guia que a rotina do meta escreveu a partir dos nossos torneios e que o dono do
projeto revisou em 04/12/2026 (`data/decks/meta/fontes/op18-luffy.md`)?

O resultado é o rascunho em `data/decks/meta/drafts/op18-luffy.md` (com as perguntas em
`data/decks/meta/drafts/op18-luffy.json`), que **espera a revisão na Oficina**. A lista (`op18-luffy.json`), o perfil
do bot (`op18-luffy.profile.json`) e o guia publicado não mudam até essa revisão. Esta pasta guarda o material de onde
o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os 14 da nossa tabela e os outros Líderes que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/fontes-jp.md` | Artigos e vídeo japoneses (traduzidos): TRAD, ANNIN-A, ANNIN-B, NOZOU, RUSH, MERC, BAN-JP, OPCK |
| `notas/fontes-en.md` | Vídeos, um guia escrito e três tópicos do r/OnePieceTCG, em inglês e espanhol: CDK, WEZ, SILV, KOP, OPDG, RED-1, RED-2, RED-3 |
| `notas/stats.md` | Estatística: WEBSIM (OPTCG Web Sim), ONEGG (onepiece.gg), OPLAY (OPlayTCG, pela citação do ANNIN), a de CDK; e as pistas do lado do oponente nas pesquisas irmãs |

## Como foi feito

1. **Busca e leitura.** O pesquisador leu 19 fontes (8 japonesas, 8 em inglês ou espanhol, 3 de estatística) e
   gravou, para cada uma, a ficha (data, link, credencial de quem fala, amostra), a lista, os conselhos por capítulo,
   os confrontos e as citações. As transcrições dos vídeos vieram sem marcação de tempo: os minutos das citações são
   estimados. Também apontou trechos das pesquisas irmãs (Franky, Gunko, Karoo, Ms. All Sunday, Xebec, Spandam) que
   falam deste deck do lado do oponente.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base
   (`https://gumgumfight.app/api/cards`). As legendas estragam os nomes ("Gombe" é a Gonbe, "Soga King" é o Zoro &
   Sogeking, "DMG" é o Demon Aura); onde a carta não foi achada, a nota diz `[nome incerto]`.
3. **Síntese.** Por capítulo e por confronto, com a sigla da fonte e o peso (várias fontes, duas, uma, só visto em
   partida). Fontes do mesmo autor, canal ou site contam como uma.
4. **Rascunho.** O guia revisado em 04/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A
   decisão da revisão continua sendo a regra; onde uma fonte discorda dela ou propõe regra nova, o texto mostra as
   duas posições e marca **(ponto a conferir)**. Os nossos números continuam nas tabelas; número de fora entra com
   fonte e amostra.

## Limites

- **Nenhuma fonte é de jogador com resultado em torneio presencial falando do próprio deck.** Há listas de resultado
  (o 5º da ChinoizeCup #139, online, 105 jogadores; o 2º, 5-0, de uma Flagship japonesa de 02/12 com 42 jogadores),
  mas quem as comenta é um texto feito com IA (ANNIN). O resto é estatística, jogo de simulador, artigo de loja,
  teoria de antes do lançamento e fórum.
- **Seções pagas não lidas**: a parte paga dos dois artigos do ANNIN (mulligan e os planos contra Gunko, Ms. All
  Sunday, Spandam, Luffy OP13-001, Enel e Teach; o raciocínio de cada tipo de lista) e a do NOZOU (o plano do lado do
  oponente). Os confrontos do ONEGG, fora Franky e Buggy, também são pagos.
- **Listas que não vieram da imagem**: as quantidades da lista do TRAD, do OPCK e do OPDG estão em imagem e não foram
  lidas; o pesquisador listou só as cartas citadas no texto. A lista "7-0" do SILV não tem torneio nomeado.
- **A Flagship de 02/12**: o ANNIN-B diz 2º lugar com 5-0; o gumgum.gg dá o Luffy Verde em 1º num evento com a mesma
  data e o mesmo número de jogadores. Não foi conferido qual está certo.
- **gumgum.gg não é o nosso site** (o nosso é o gumgumfight.app). É um site de listas de torneio de fora e entra como
  as outras fontes externas. Não foi aberto; aparece só pela nota sobre a Flagship.
- **Estatística de antes do banimento de 27/11/2026**: WEBSIM (jogos de 8 a 24/11), a de CDK e a coleta do OPlay de
  27/11; o OPDG provavelmente também. A coleta do OPlay de 07/12 é a única com amostra grande depois do banimento, e
  foi lida só pela citação de um texto feito com IA. O ONEGG mistura as duas janelas.
- **Nomes de Líder**: o OPDG escreve "Luffy Vermelho/Roxo (OP13-001)"; na nossa base o Vermelho/Roxo é o ST10-002. A
  síntese lê o OPDG como ST10-002, com essa dúvida. O "Enel de 6", o "Luffy de 6" do Franky, o "Buggy de 10", o Mr.3,
  Kaba-ji, "MMA" e "Yokozuna" ficaram sem número conferido.
- **O WEBSIM do Franky e o daqui são o mesmo dado** visto dos dois lados, e o ONEGG do Franky (25% em 12) é o nosso
  ONEGG (75% em 12) do outro lado: não contam como fontes a mais.
- **Um número nosso que o texto da carta desmente**: o guia-base diz que a Nami de 1 pegou a Gonbe 5 vezes, mas a
  Nami só pega Straw Hat Crew, e a Gonbe não é. O rascunho aponta; a contagem precisa ser conferida no dossiê.
- As transcrições inteiras dos vídeos não foram guardadas; as notas trazem o trecho e o minuto estimado.
