# Pesquisa externa: Saint Gunko Roxo/Preto (OP18-060)

Pesquisa de 14/12/2026. A pergunta, a mesma do piloto do Spandam: o que os guias, vídeos, fóruns e estatísticas
publicados na internet acrescentam ao guia que a rotina do meta escreveu a partir dos nossos torneios e que o dono do
projeto revisou em 04/12/2026 (`data/decks/meta/fontes/op18-gunko.md`)?

O resultado é o rascunho em `data/decks/meta/drafts/op18-gunko.md` (com as perguntas em
`data/decks/meta/drafts/op18-gunko.json`), que **espera a revisão na Oficina**. A lista (`op18-gunko.json`), o perfil
do bot (`op18-gunko.profile.json`) e o guia publicado não mudam até essa revisão. Esta pasta guarda o material de onde
o texto saiu, para quem quiser conferir uma afirmação.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `sintese.md` | A síntese em duas partes: por capítulo do guia (lista, quem começa e mulligan, começo, meio, fim, ataque, defesa e [Trigger], descarte, erros e regras) e por confronto (os 14 da nossa tabela e os outros Líderes que as fontes citam), com a sigla e o peso de cada afirmação |
| `notas/fontes-en.md` | Vídeos, a página oficial e três tópicos do r/OnePieceTCG, em inglês: VAMP, TH-MZ, KAIZ, BANDAI, MOSES-B, MOSES-RP, KAILA, FLOSS, RED-1, RED-2, RED-3 (e o METAFY, não aberto) |
| `notas/fontes-jp.md` | Artigos japoneses (traduzidos): RUSH, BOUNTY-JA, MODATAKO, ANNIN, KAIHEI-B |
| `notas/stats.md` | Estatística e listas de torneio: ONEGG (onepiece.gg), SHONEN-L e SHONEN-X (Shonen TCG) |

## Como foi feito

1. **Busca e leitura.** O pesquisador leu 19 fontes e gravou, para cada uma, a ficha (data, link, credencial de quem
   fala, amostra), a lista, os conselhos por capítulo, os confrontos e as citações. As transcrições dos vídeos vieram
   sem marcação de tempo: os minutos das citações são estimados.
2. **Conferência de carta.** Antes de afirmar o que uma carta faz, o texto foi lido na nossa base
   (`https://gumgumfight.app/api/cards`). As legendas estragam os nomes ("Shirok" é o Shamrock, "Obida" é a Alvida,
   "slip did" é o Sleeptids); onde a carta não foi achada, a nota diz `[nome incerto]`.
3. **Síntese.** Por capítulo e por confronto, com a sigla da fonte e o peso (várias fontes, duas, uma, só visto em
   partida). Fontes do mesmo autor ou da mesma redação contam como uma.
4. **Rascunho.** O guia revisado em 04/12/2026 foi reescrito com os acréscimos marcados **(externo: SIGLA)**. A
   decisão da revisão continua sendo a regra; onde uma fonte discorda dela ou propõe regra nova, o texto mostra as
   duas posições e marca **(ponto a conferir)**. Os nossos números continuam nas tabelas; número de fora entra com
   fonte e amostra.

## Limites

- **Ninguém aqui jogou os confrontos.** São relatos e estatísticas dos outros, de níveis diferentes; a coluna
  "Credencial" das tabelas de fontes diz quanto pesar cada um.
- **Seções pagas não lidas**: os dois guias do Metafy (um deles do Mirko Zanelli, do TH-MZ), e as partes pagas dos
  artigos japoneses do MODATAKO (lista atual e confrontos do OP-18), do ANNIN e do KAIHEI-B (o plano do Gunko contra o
  Buggy). A parte aberta do MODATAKO foi escrita antes do OP-18 sair.
- **Listas que não vieram da imagem**: a lista do campeão de Peoria vem da descrição do vídeo (VAMP) e confere carta a
  carta com a do ANNIN; as duas listas do KAILA aparecem só na tela e não estão na transcrição. A identificação do
  "MVP" do VAMP como Doflamingo OP14-069 é do pesquisador, pelo efeito descrito.
- **O tamanho do Regional de Peoria** (768 jogadores) vem do título de um post de loja e do ANNIN; o vídeo diz "o
  primeiro 9-0 de Gunko".
- **Estatística de antes do banimento de 27/11/2026**: SHONEN-L e SHONEN-X (ChinoizeCups #136 a #141, 16 a 25/11,
  online, melhor de 1), os 15.000 jogos de simulador do KAIZ, os números do KAIHEI-B e a ChinoizeCup do BOUNTY-JA. A
  janela de 30 dias do ONEGG mistura antes e depois, e só dois confrontos estão abertos (os outros pedem assinatura).
- **ANNIN escreve com IA** e não diz de onde vêm os números da "ladder" (Buggy 36% de 1.303, Franky 44% de 1.146,
  Spandam 58% de 1.197).
- **gumgum.gg não é o nosso site** (o nosso é o gumgumfight.app). É um site de listas de torneio de fora. A nota
  `notas/stats.md` levantou a dúvida de que os números do onepiece.gg que citam o gumgum.gg (a vitória em Peoria, as 18
  vitórias de loja desde 30/11) e o patrocínio do vídeo KAIZ fossem circulares: **não são**, e entram como as outras
  fontes de fora. O gumgum.gg não foi aberto.
- **A ligação entre o canal MosesOPTCG e o jogador "Moses1234"**, que venceu a ChinoizeCup #141 (online), é provável
  pelo nome e não foi confirmada.
- **"Robin EB05-033"** nas notas de RED-1 e RED-2 é o nome que o pesquisador deu ao Líder "GY Robin"; a EB05-033 é uma
  Personagem (a Nico Robin de custo 1 do Luffy ST10-002). A síntese lê esses comentários como sobre a Nico Robin
  EB05-010, Verde e Amarela, da nossa tabela.
- **Transcrição truncada**: o TH-MZ fala inglês com dificuldade, e os trechos marcados `[leitura incerta]` nas notas
  podem estar errados (o "Shiranui" do plano contra o Spandam foi lido como Shamrock pelo contexto).
- Os tópicos do Reddit foram abertos por um navegador automatizado (o Firecrawl e o old.reddit falharam); a página
  do opdeckguide.com citada no RED-3 e o onepiecetopdecks não foram abertos.
