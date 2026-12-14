# Pesquisa externa: Shanks Verde (OP17-020)

Pesquisa de 14/12/2026, no método do piloto do Spandam (`docs/pesquisa-externa/op18-spandam/`). A pergunta: o que os
guias, vídeos, artigos japoneses, fóruns, sites de estatística e listas vencedoras publicados na internet acrescentam
ao guia do Shanks Verde?

Este deck é diferente dos outros da rodada: o guia-base (`data/decks/meta/fontes/op17-green-shanks.md`) foi escrito a
partir de um guia mandado pelo Time e da lista do deck "G Shanks", **sem amostra dos nossos torneios, sem revisão do
dono do projeto e sem capítulo de Confrontos**. Por isso, todo número que entra no rascunho é de fora.

O resultado é o rascunho `data/decks/meta/drafts/op17-green-shanks.md` (com as perguntas em
`drafts/op17-green-shanks.json`), que espera a revisão na Oficina. O guia-base, o guia público, a lista
(`op17-green-shanks.json`) e o perfil do bot (`op17-green-shanks.profile.json`) não mudam até lá. Esta pasta guarda o
material de onde o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os Líderes do meta e os outros que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/stats.md` | Sites de estatística e listas: Nakama Companion (confrontos de torneio online OP18), onepiece.gg, a lista do 5-0 da Flagship de 30/11 (gumgum.gg), o artigo do Shonen TCG (formato anterior) |
| `notas/fontes-en.md` | Vídeos em inglês, lidos pela transcrição: dois do YawningShark60, o stream do Fudelio TCG, o guia do Car D. Kaizoku (formato anterior) |
| `notas/fontes-jp.md` | Guias, artigos e vídeos japoneses (traduzidos): wiki do tcg-portal, note de あんにん, のぞう e 海兵C, dois vídeos do ONE PIECEカード研究所 |
| `notas/forum.md` | Três tópicos do r/OnePieceTCG |

## Como foi feito

1. **Busca e leitura.** Uma frente em japonês, uma em inglês (vídeos e fórum) e uma de estatística e listas. Cada
   fonte foi gravada com data, link, credencial de quem fala e o tamanho da amostra de todo número.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base. As legendas e os
   apelidos estragam os nomes ("Cron Olli" é a Crone Oli OP17-021, "Bomb Shanks" é o Shanks ST16-004, "fish" é o
   pacote Vander Decken IX + Kawamatsu); a carta foi achada pelo efeito e pelo custo. Onde o texto da carta desmente
   uma fonte ou o guia-base, a síntese diz: a Perona OP12-034 busca Slash e Evento verde, não Piratas do Ruivo; o Vander
   Decken IX só nocauteia descartando um Fish-Man; o Hongo só vira custo 2 ou menos; o Bonk Punch & Monster é
   [Blocker], ao contrário do que diz um guia do lado do Gunko.
3. **Síntese.** Por capítulo e por confronto, com a sigla da fonte e o peso (várias fontes, duas, uma, só visto em
   partida).
4. **Rascunho.** O guia-base foi reescrito com os acréscimos marcados **(externo: SIGLA)**, mantendo os capítulos dele
   e acrescentando "Detalhes que decidem", "Confrontos" (com os números de fora, cada um com fonte e amostra) e
   "Fontes" (as listas de fora, o tech por confronto e a tabela das fontes). Onde uma fonte discorda do guia-base ou
   propõe regra nova, o texto mostra as duas posições e marca **(ponto a conferir)**.

Entraram 17 fontes: 4 vídeos em inglês, 2 vídeos japoneses (um deles só pelos capítulos públicos), 1 artigo em inglês,
4 artigos e guias japoneses (uma wiki e três note), 3 sites de estatística e listas e 3 tópicos de fórum. Uma não abriu
(o relatório de taxas LGP).

## Limites

- **Nenhum relato de jogador com resultado em torneio presencial falando do próprio Shanks.** Há duas listas que
  venceram Flagship no Japão depois do banimento (30/11, 5-0; 06/12), sem comentário de quem jogou. O texto sobre a
  lista de 30/11 (ANNIN) é declaradamente feito com IA. Os vídeos são de simulador; o FUDE é um stream de testes.
- **Quatro fontes são do formato anterior** (OP17, antes do OP18): SHONEN, KAIZOKU, NOZOU e RED-3. Valem para regra de
  carta e direção, não para número do meta atual.
- **Antes e depois do banimento de 27/11** (o KAIHEIC diz 28/11): nenhuma fonte separa. O NAKAMA não diz de quando são
  as partidas (os torneios com Shanks que ele lista são de 17 a 19/11); o OPGG avisa que a janela pega os dois lados;
  o ANNIN cobre os 7 dias até 29/11.
- **Amostras pequenas**: o NAKAMA tem 7 listas OP18 e confrontos de 12 a 175 partidas; o OPGG tem 47 partidas e diz que
  é pouco para dar nota. Os números do ANNIN (OPlayTCG) são de ranqueada, não de torneio.
- **As seções pagas não foram lidas**: a do ANNIN (mulligan, turno a turno, confrontos com Buggy, Gunko, Rocks e Enel,
  cartas cortadas) e a do KAIHEIC (Gunko contra Shanks, do capítulo 2 em diante). O vídeo só para membros do OPCK
  (tabela dos 8 confrontos principais) não abriu; só os capítulos.
- **O stream do FUDE (3h48) foi lido por busca de trechos**, não inteiro. As transcrições dos vídeos vieram sem tempo;
  os minutos das citações são estimados.
- **Nomes incertos**: o "Blackbeard" cujo [Trigger] desliga a Crone Oli (Spandam), a "Pudding" e o "Kaido" do Franky,
  a carta de [Double Attack] do Luffy OP18-022, a "Robin no Gyro" e o "Rocky" do OPCK ficaram sem número.
- **Ninguém aqui jogou os confrontos.** São relatos e estatísticas dos outros.
