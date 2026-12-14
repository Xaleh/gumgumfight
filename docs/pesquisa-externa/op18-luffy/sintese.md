# Síntese das fontes externas: Monkey.D.Luffy Verde (OP18-022)

Escrita em 14/12/2026 a partir das três notas do pesquisador (`notas/fontes-jp.md`, `notas/fontes-en.md`,
`notas/stats.md`), em cima do guia revisado em 04/12/2026 (`data/decks/meta/fontes/op18-luffy.md`). Duas partes:
**por capítulo** do guia e **por confronto**. O texto de toda carta citada foi conferido na nossa base (`card.py`)
antes de afirmar o que ela faz; onde a carta desmente a fonte (ou um número nosso), está dito. O que é conclusão a
partir do texto das cartas vem marcado **(pelo texto da carta)**.

Notas de leitura:

- **Peso** depois das siglas: *várias fontes* (3 ou mais independentes), *duas fontes*, *uma fonte*, *só visto em
  partida* (o autor fez, não recomendou).
- **Nenhuma fonte é de jogador com resultado em torneio presencial falando do próprio deck.** O que há de resultado
  são listas: a do 5º lugar da ChinoizeCup #139 (online, 105 jogadores), citada pelo ANNIN-A e pelo ONEGG, e a do 2º
  lugar (5-0) de uma Flagship japonesa de 02/12, citada pelo ANNIN-B. Os degraus mais altos aqui são a estatística
  com amostra (WEBSIM, OPLAY, ONEGG, a de CDK) e os jogadores de simulador com partidas gravadas (CDK, WEZ, SILV, KOP).
- **Fontes que não são independentes**: ANNIN-A e ANNIN-B são do mesmo autor (escreve com IA) e contam como uma;
  OPLAY só foi lido pela citação do ANNIN. CDK e CDK-S são o mesmo vídeo. RED-3 só aponta para o OPDG. As pistas do
  lado do oponente (fim da Parte 2) vêm de pesquisas irmãs e às vezes são do mesmo canal ou site de uma fonte daqui
  (o Silver do Franky é o SILV; o KAIZ do Gunko é o canal do CDK; o RUSH do Gunko e do Karoo é o mesmo site do RUSH).
- **Teoria de antes do lançamento**: TRAD (18/11), BAN-JP (20/11), a primeira versão do NOZOU (14/11), WEZ (19/11),
  KOP (15/11) e o RED-1. **Antes do banimento de 27/11**: WEBSIM (jogos de 8 a 24/11), CDK-S, a coleta do OPLAY de
  27/11, OPDG (provavelmente). Depois do banimento: OPLAY de 07/12, ANNIN-B, SILV, OPCK. O ONEGG mistura as duas
  janelas.
- **gumgum.gg não é o nosso site** (o nosso é o gumgumfight.app). É um site de listas de torneio de fora, e entra como
  qualquer fonte externa. Ele dá a Flagship japonesa de 02/12 como 1º lugar do Luffy Verde; o ANNIN-B diz 2º, 5-0.
  Não foi aberto; a nota do pesquisador não decide qual está certo.
- **Nomes de Líder**: o OPDG escreve "Luffy Vermelho/Roxo (OP13-001)". Na nossa base o OP13-001 é Vermelho/Verde e o
  Vermelho/Roxo é o ST10-002, que o CDK diz ser o "counter" de Rocks e Buggy, como o OPDG. Esta síntese lê o OPDG como
  falando do ST10-002, com essa dúvida.

## Fontes usadas

| Sigla | Autor ou canal | Data | Tipo | Credencial | Peso |
|---|---|---|---|---|---|
| WEBSIM | OPTCG Web Sim, guia do Luffy OP18-022 | jogos de 8 a 24/11/2026 | estatística de simulador ranqueado | 3.217 jogos de jogadores reais; "top-rated" = 44 jogadores, 227 jogos; antes do banimento | estatística com amostra |
| OPLAY | OPlayTCG, pela citação do ANNIN-A e do ANNIN-B | coletas de 27/11 e 07/12/2026 | estatística de ranqueada | 49.549 e 38.541 jogos | estatística com amostra (lida por citação) |
| ONEGG | onepiece.gg | 30 dias até 14/12/2026 | estatística de torneios | 27 listas, 9 eventos, 126 partidas; só 2 confrontos abertos | estatística com amostra pequena |
| CDK, CDK-S | Car D. Kaizoku | 24/11/2026 | vídeo: guia + 3 partidas; estatística própria | cerca de 3.000 jogos do top 20% do simulador, antes do banimento | simulador com jogos reais |
| WEZ | WezaldoTCG | 19/11/2026 | vídeo: lista + 3 partidas | antes do pré-lançamento | simulador, começo do formato |
| SILV | Silver OPTCG (espanhol) | 07/12/2026 | vídeo: lista "7-0" + 4 partidas (4-0) | lista "de um cara que foi 7-0", sem torneio nomeado; depois do banimento | simulador com jogos reais |
| KOP | KopTCG | 15/11/2026 | vídeo: guia + 2 partidas | criador pequeno; antes dos torneios | simulador, começo do formato |
| OPDG | OPDeckGuide | ~21/11/2026 | guia escrito completo | sem autor nem resultado | artigo sem credencial |
| OPCK | ONE PIECEカード研究所 | 28/11/2026 | vídeo explicativo, sem partida | membro com "experiência em final de torneio"; sem resultado com o deck | artigo sem credencial (teórico) |
| NOZOU | のぞう (note, só a parte aberta) | 14/11, revisto em 24/11/2026 | regras e papel das cartas | sem resultado; confere o Q&A oficial | artigo sem credencial |
| RUSH | カードラッシュ (redação) | 27/11/2026 | artigo de loja | sem autor nem amostra | artigo sem credencial |
| MERC | メルカード (loja) | 28/11/2026 | artigo de loja | sem resultado | artigo sem credencial |
| TRAD | トレカジャパン, supervisão de jogador que foi ao Nacional | 18/11/2026 | artigo de lista e turno a turno | antes do lançamento japonês | teoria de antes do lançamento |
| BAN-JP | Bandai, site oficial | 20/11/2026 | receita com plano de jogo | oficial | teoria de antes do lançamento |
| ANNIN-A, ANNIN-B | あんにん (note, só as partes abertas) | 22/11 (rev. 29/11) e 08/12/2026 | artigos pagos | escreve com IA; listas de resultado real | texto com IA |
| RED-1, RED-2, RED-3 | r/OnePieceTCG | set. a nov. 2026 | tópicos | sem credencial | fórum |

Do lado do oponente, pelas pesquisas irmãs (só os trechos que o pesquisador apontou em `notas/stats.md`):

| Sigla | Onde está | O que é | Peso |
|---|---|---|---|
| SILV-FR | `op18-franky/notas/fontes-en.md` (SILVER) | Silver OPTCG jogando de Franky, 01/12/2026; mesmo canal do SILV | simulador, só visto em partida |
| WEBSIM-FR | `op18-franky/notas/stats.md` (OPTCGWS) | OPTCG Web Sim, guia do Franky; o mesmo dado do WEBSIM visto do outro lado | estatística com amostra |
| WEBSIM-MAS | `op18-all-sunday/notas/stats.md` (SIM) | OPTCG Web Sim, guia da Ms. All Sunday, 8 a 23/11 | estatística com amostra |
| RUSH-GK, RUSH-KR | `op18-gunko/notas/fontes-jp.md`, `op18-karoo/notas/fontes-jp.md` (RUSH) | カードラッシュ, artigos do Gunko e do Karoo; mesmo site do RUSH | artigo sem credencial |
| KAIZ-GK | `op18-gunko/notas/fontes-en.md` (KAIZ) | Car D. Kaizoku, guia do Gunko; mesmo canal do CDK | simulador |
| ANNIN-KR | `op18-karoo/notas/fontes-jp.md` (ANNIN) | あんにん, artigo do Karoo com números do OPlay | texto com IA |
| MASH | `op17-xebec/sintese.md` | fonte teórica da pesquisa do Xebec | teoria |

Os links estão nas notas e na tabela "Fontes externas" do rascunho.

---

## Parte 1: por capítulo

### Lista

**Confirmam o guia.**

- **O núcleo é o mesmo em toda parte.** Nami de 1, Nico Robin de 4 e Luffy de 2 estão em todas as 30 listas mais
  usadas do simulador, com 4 cópias; Zoro & Sogeking em 97%, Shoot Down That Flag em 83% [WEBSIM]. No ONEGG (27
  listas), Giant Axe, Flag, Luffy de 2, Robin, Sanji e Zoro & Sogeking estão em 100% das listas [ONEGG]. *Várias
  fontes* (WEBSIM, ONEGG, e todas as listas lidas).
- **A lista do 5-1, que a revisão confirmou, existe lá fora quase igual.** A do 5º lugar da ChinoizeCup #139 (23/11,
  online, 105 jogadores, 6-1-0) tem as mesmas 42 cartas nas mesmas quantidades; muda Twin Jet 3 (nós 2), Giant Axe 4
  (nós 3), Demon Aura 2 (nós 3) e Because the Side of Justice 1 (nós 2) [ANNIN-A, ONEGG]. *Duas fontes*, a mesma lista.
- **Gonbe e Chimney juntos**: em 81% das 30 listas do simulador, sempre juntos e quase sempre 4 de cada [WEBSIM];
  nas três listas de resultado do ANNIN-B, 4 e 4 [ANNIN-B]. O ANNIN-A tirou a Kokoro por eles: desviram de forma
  repetida e ficam em campo [ANNIN-A]. *Várias fontes* (WEBSIM, ANNIN, CDK, OPDG, RUSH, MERC).
- **Luffy de 9 com 4 cópias**: 97% das listas do simulador, quase sempre 4 [WEBSIM]; 4x em 89% no ONEGG. O CDK joga 3
  ("não jogo mais de três numa partida") [CDK]. *Várias fontes*.
- **Franky OP18-034 e Chopper OP18-029 de fora**, como a revisão decidiu: o Franky só vira Personagem com Stage de
  custo 5 ou mais, que a lista não tem [ANNIN-A] (pelo texto da carta, confere); o Chopper é "fraco" ou "isca", porque
  com 9 DON!! sempre se joga o Luffy de 9 [CDK, RED-2, RED-3, ANNIN-A]. *Várias fontes*. Só fontes de antes do
  lançamento os põem na lista [TRAD, BAN-JP, WEZ, NOZOU].

**Acrescentam ou discordam.**

- **As quantidades de Evento.** Twin Jet: 3 ou 4 em 98% das listas do simulador [WEBSIM]; 3x em 89% no ONEGG; 3 na
  ChinoizeCup [ANNIN-A]; 4 na Flagship [ANNIN-B], na receita do RUSH e do MERC; nós 2. Giant Axe: 4x em 100% no ONEGG,
  quase sempre 4 no simulador (80% das listas) [WEBSIM]; nós 3. Demon Aura: 2 ou 3 [WEBSIM, ONEGG]; nós 3. *Várias
  fontes* pedem 3 ou 4 Twin Jet e 4 Giant Axe.
- **Mihawk OP12-030 e Because the Side of Justice não aparecem** entre as cartas frequentes das 30 listas do
  simulador; o Zoro OP13-037 está em 23% delas [WEBSIM]. A lista da ChinoizeCup tem 2 Mihawk e 1 Because the Side
  [ANNIN-A]. *Uma fonte* (estatística) contra a nossa lista; a lista de resultado a apoia.
- **O Twin Jet divide**: "a carta decisiva do deck" [ANNIN-B]; "isca" [RED-3]; "não me vejo usando muito", porque o
  oponente bloqueia o ataque com [Double Attack] e 1 DON!! no Evento é 1000 a menos no Líder [WEZ]. *Várias fontes* a
  favor pelo uso (98% das listas); duas contra, ambas de antes dos torneios.
- **O Giant Axe divide**: "contestado", só protege Luffy, carta morta se o oponente bate nos Personagens [CDK];
  "inclusão discutível", não defende Robin nem Zoro & Sogeking [OPDG]; "obrigatório", por faltar Counter de 2000
  [RED-1]. A lista "com mais jogos" do simulador não tem Giant Axe e fez 43% em 168 jogos; a "mais usada", com 4, fez
  52% em 136 [WEBSIM]. *Várias fontes*, sem consenso; a estatística e o uso pendem para dentro.
- **Kokoro OP18-024**: está em 49% das listas do simulador e na lista "mais usada" (4 cópias) [WEBSIM]; também nas de
  CDK, RUSH, MERC, KOP, OPDG. Para quê: Blocker contra deck rápido, mais do que desviradora [CDK, MERC, OPDG]. Contra:
  "tire a Kokoro" [RED-2]; saiu da lista do ANNIN-A; com a Kokoro na mão inicial, 46% de 473 jogos (1,6 erro padrão
  para baixo) [WEBSIM]. *Várias fontes* a usam, sem resultado de torneio atrás.
- **Variante sem Luffy de 9** (Flagship japonesa de 02/12, 42 jogadores, 2º, 5-0): 28 Personagens e 22 Eventos, sem
  Luffy de 9, Sanji, Zoro OP13-037, Mihawk e Because the Side; com 4 Camie EB05-012, 4 Demonic Aura Nine-Sword Style
  Asura Demon Nine Flash OP07-036 e 3 I Think He's Seen an Ugly Future... OP17-038; Twin Jet e Giant Axe 4 [ANNIN-B].
  As três listas do ANNIN-B têm Camie e OP07-036 e nenhuma Blocker; a nossa se parece com o "tipo que empurra até o
  fim" (4 Luffy de 9 e Sanji) [ANNIN-B]. *Uma fonte* (texto com IA, lista real).
- **A lista "7-0" do SILV**: sem Gonbe, Chimney, Sanji; com 4 Nami OP17-023, 2 Laboon OP15-035, 3 Arlong OP15-023, 4
  OP17-038, 4 Demon Aura e 2 For Fun OP14-037 [SILV]. Sem torneio nomeado. *Uma fonte*.
- **A falta de um buscador de Water Seven** é a queixa que mais se repete: Gonbe, Chimney (e Kokoro) não são Straw Hat
  Crew e só chegam comprando [CDK, OPCK, OPDG, ANNIN-B, MERC] (pelo texto da carta, confere). O OPCK pensaria em 2
  Chimney e 2 Gonbe para aliviar a mão; o RED-1, em 2 Chimney. *Várias fontes* para a queixa; *duas* para cortar.
- **A contagem de Counter** da lista modelo do OPCK (36 Personagens, 14 Eventos; 8 de +2000, 18 de +1000, 24 sem
  Counter) é a da nossa lista (pelo texto da carta) [OPCK].

### Quem começa e mulligan

**Confirmam o guia.**

- **Em segundo** (revisão). OPLAY: 51,6% em segundo contra 46,5% começando (49.549 jogos, antes do banimento) e 51,5%
  contra 45,3% (38.541 jogos, depois) [OPLAY]. Motivo: Robin com 4 DON!! e Zoro & Sogeking com 6, com os 3 DON!! no
  Líder no mesmo turno [OPDG, TRAD, WEZ, MERC, CDK]. Também no espelho [CDK]. *Várias fontes*.
- **A ressalva da estatística**: no simulador, quem ganhou o sorteio venceu 50% de 986 e quem perdeu 48% de 911, "sem
  resposta clara"; só 40% dos que ganharam o sorteio escolheram começar [WEBSIM]. O teste pelo sorteio não separa o
  lugar da sorte, porque quase todos já vão em segundo.
- **Exceções citadas**: contra deck lento, começar e pôr Water Seven antes "também é opção" [MERC]; um comentário de
  antes do lançamento acha que o deck quer começar [RED-1]. *Uma fonte* cada, peso baixo.
- **Gonbe + Chimney + buscador é mão boa** (revisão): "vale manter, porque os buscadores não acham Gonbe nem Chimney"
  [OPDG]. Com a Gonbe na mão inicial, 53% de 795 jogos contra 48% de 2.357 sem ela (2,3 erros padrão; o site avisa
  que, comparando 15 cartas, diferença assim pode ser acaso) [WEBSIM]. *Duas fontes*.

**Acrescentam ou discordam.**

- **A Robin acima de tudo.** "A única coisa que você precisa ver é a Robin" [SILV]; "a melhor jogada de 4 DON!!, o
  deck depende demais dela" [CDK]; "você quer muito ver a Robin na mão inicial" e troca a mão sem ela [WEZ]; Robin ou
  buscador que a ache, e "Robin + Zoro & Sogeking é a melhor mão" [OPDG]. Os melhores do simulador ficaram com 86% das
  90 mãos com Robin, 75% das com Nami, 73% das com Flag, e só 48% das com Sanji, Demon Aura ou Giant Axe; com a Robin
  na mão inicial, 52% de 1.097 contra 48% de 2.055 (2,0 erros padrão) [WEBSIM]. *Várias fontes*. A revisão põe a
  Robin e o Zoro & Sogeking no mesmo nível; as fontes põem o Zoro & Sogeking depois da Robin, e nenhuma fala da mão
  só com ele.
- **Uma peça que desvire também segura a mão**: sem Robin e sem Luffy de 2, troque se a Nami não puder buscá-los
  [TRAD]; prioridade (1) um desvirador de fim de turno (Gonbe, Kokoro, Luffy de 2), (2) buscador ou Chimney, (3) Zoro
  & Sogeking ou Counter +2000 [MERC]; "se não tiver a Robin, precisa do Luffy de 2" [SILV]. *Três fontes*, duas delas
  teóricas.
- **Troca de mão na prática**: 46% dos jogos; 42% entre os melhores [WEBSIM]. Na nossa amostra, 3 de 10, todas
  perdidas.
- **Mão só de cartas caras**: troque [MERC, NOZOU]. *Duas fontes*.

### Começo de jogo

**Confirmam o guia.**

- **Robin com 4 DON!! e Zoro & Sogeking com 6** é a curva de todos: os melhores do simulador, em segundo (130 jogos),
  jogaram Nami (42%) ou Flag (35%) no turno 1, **Robin (77%)** no turno 2 e **Zoro & Sogeking (70%)** no turno 3
  [WEBSIM]; o mesmo nas curvas escritas [CDK, OPDG, TRAD, WEZ, KOP, BAN-JP]. *Várias fontes*.
- **Começando**: Robin no turno de 5 DON!! (59% no turno 3) e Zoro & Sogeking no de 7 [WEBSIM, CDK, OPDG]; no turno
  2, "nada da mão" em 51% dos jogos [WEBSIM]. *Várias fontes*.

**Acrescentam.**

- **Ataque duplo cedo**: em segundo, o primeiro ataque duplo veio no turno 3 em 65% dos jogos; começando, no turno 4
  em 55% e **no turno 2, com os 3 DON!! no Líder, em 29%** [WEBSIM]. O SILV, começando, atacou 8000 + 8000 no turno
  de 3 sem como desvirar, porque "são dois ataques de 8000 em vez de um de 6000 no turno seguinte" [SILV, só visto em
  partida]. Contra: "muita gente erra atacando com ele cedo, por diversão, e no fim não tem campo" [KOP].
- **Robin no turno de 4, atacando sem DON!!**: o Líder ataca com 5000, a Robin desvira o Líder e 1 DON!! no fim, e o
  DON!! fica para um Counter de custo 1 [TRAD]. *Uma fonte* (teoria).
- **Começando, Luffy de 2 no turno de 3 DON!!** para desvirar o Líder no turno seguinte, depois do primeiro ataque
  duplo [TRAD]. *Uma fonte* (teoria).
- **A Nami não pega Gonbe** (pelo texto da carta): ela pega Straw Hat Crew que não seja Nami, e a Gonbe é Animal e
  Water Seven. A nossa amostra registra "Nami de 1 pegou Gonbe (5)": o registro não bate com o texto da carta.

### Meio de jogo

**Confirmam o guia.**

- **A Robin é quem mais desvira o Líder.** Robin 6.226 vezes, Luffy de 9 1.437, Gonbe 740, Luffy de 2 726, Chimney
  726, Kokoro 183 [WEBSIM]. "O coração do deck" [ANNIN-A]; "deixa a habilidade do Líder de graça" [CDK]; se a Robin
  morreu, o Luffy de 9 assume [CDK]. Confirma a preferência da revisão por Robin e Luffy de 9. *Várias fontes*.
- **O efeito do Líder dispara quase sempre**: 3,1 vezes por jogo, em 98% de 3.219 jogos; ataque duplo num turno em
  97% dos jogos, 2,7 turnos por jogo [WEBSIM]. É o número que a nossa amostra não consegue medir.
- **O Zoro & Sogeking é a jogada de 6** e "talvez a melhor carta do deck" [KOP, WEZ, CDK, OPDG]. *Várias fontes*.
- **Luffy de 2 sai de campo** (revisão): é "provavelmente o melhor" desvirador porque compra [KOP], mas a maioria o usa
  mais como Counter +2000 [CDK, OPDG, NOZOU]. *Várias fontes*.

**Acrescentam ou discordam.**

- **Antes do segundo ataque, confira como desvirar o Líder no fim do turno.** O efeito é "pode": sem como desvirar,
  não use [TRAD]; "não force o segundo ataque" [RUSH]; "confira sempre" [MERC]; "planeje o estado do Líder no fim do
  turno antes do segundo ataque" [OPDG]; "poder atacar duas vezes não é dever atacar duas vezes" [NOZOU]. *Várias
  fontes*. A revisão diz "desvire sempre que possível, para não ficar travado"; as fontes acrescentam a condição e o
  terceiro caminho abaixo.
- **Usar o efeito e não atacar de novo**: o Líder fica ativo e começa o turno seguinte ativo (Q&A oficial Q1514)
  [TRAD, NOZOU, ANNIN-B, CDK, OPDG]. "Não desvirar no Refresh não é ficar virado" [NOZOU]. Para que serve: ficar com os
  7000 do Zoro & Sogeking ou não dar mais um [Trigger] [OPDG]. Pelo texto da carta, confere: o efeito só impede o
  Líder de desvirar no Refresh, e um Líder já ativo não precisa desvirar. *Várias fontes*.
- **Gonbe + Chimney são o terceiro ataque.** Depois dos dois ataques, a Chimney desvira o Líder para o terceiro, e a
  Gonbe virada por ela ainda desvira o Líder no fim do turno [ANNIN-A, CDK, OPDG, OPCK, RUSH, MERC]. Pelo texto da
  carta, confere: a Chimney é [Activate: Main] e não depende do efeito do Líder. O guia trata a Chimney como mais um
  desvirador de fim de turno ("ativada só 2 vezes"). *Várias fontes*.
- **A Gonbe pode atacar só para ficar virada** (poder 0) [KOP, MERC]; o jeito mais certo de virá-la é a Chimney
  [MERC]. Erro visto: atacar com a Gonbe numa Blocker de 6000 [KOP, só visto em partida].
- **Jogue o Zoro & Sogeking ou o Luffy de 9 antes de anexar DON!! ao Líder**, e use os DON!! que eles desviram para os
  3 do Líder [MERC, WEZ]. *Duas fontes*.
- **Robin ou Luffy de 2 no fim do turno**: com os dois em campo, o Luffy de 2 pode desvirar o Líder e a Robin desvirar
  outro Water Seven (um 6000 virado que o oponente quer tirar em batalha) [NOZOU]. Com Robin e Luffy de 9, a Robin pode
  atacar, porque o Luffy de 9 a desvira [CDK, OPDG]. *Duas fontes*.
- **O que derruba os 7000 do Zoro & Sogeking**: o Líder virado por efeito, o Zoro & Sogeking fora de campo, ou menos
  de 3 DON!! no Líder [NOZOU] (pelo texto da carta, confere: vale no turno do oponente, Líder ativo, 3 DON!! ou mais).
  Vários preferem ficar com os 7000 a atacar mais: "prefiro ser 7000 o tempo todo" [SILV]; "em geral é melhor não
  atacar com o Zoro & Sogeking no meio do jogo" [OPDG]; "turtle and race" [CDK]. *Várias fontes*.
- **O Zoro & Sogeking sai fácil no meta de agora** [OPCK]. O Sweet 3 Generals (OP17-114) dá −3000 no turno de quem o
  joga e deixa o Zoro & Sogeking com 3000 [OPCK] (pelo texto da carta, confere).
- **O turno de 8 DON!! "não tem bom Water Seven"**: Zoro OP16-035 (vira 1 carta e põe 3 DON!! virados no Líder) ou
  outro Zoro & Sogeking [CDK, OPDG]. No simulador, o turno 4 em segundo foi Zoro & Sogeking (32%), Robin (21%) ou Twin
  Jet (18%) [WEBSIM]. O guia tem Twin Jet no passo de 8.

### Fim de jogo

**Confirmam o guia.**

- **Demon Aura como [Main] para virar Blockers** ou os DON!! que o oponente guardou para Counter, e o resto do DON!!
  no Líder [BAN-JP, CDK, KOP, SILV, OPDG]. *Várias fontes*.
- **Twin Jet no Líder para o letal** [ANNIN-B, RUSH, CDK, OPDG]; também pode ir no Luffy de 9 (10000 com [Double
  Attack]) [ANNIN-B] (pelo texto da carta: "1 dos seus [Monkey.D.Luffy]", confere). *Várias fontes*.
- **Luffy de 9 é o topo** e assume o desvirar sem a Robin [CDK, RUSH, OPDG].

**Acrescentam.**

- **A conta do letal com Gonbe e Chimney**, com 10 DON!!: os dois na mão custam 3, sobram 7 no Líder, três ataques de
  12000; os dois já em campo, três de 15000; com Twin Jet, 6 no Líder e três ataques de 11000 com [Double Attack]
  [OPDG, CDK, OPCK]. "A combinação não é necessária: dois ataques de 14000 ou 15000 podem bastar" [OPDG]. *Várias
  fontes*.
- **Guarde a segunda Chimney** para quando o oponente começar a gastar Counter [OPCK]. "Só com os ataques do Luffy
  quase nunca se esgota os Counters dele": ataque também com os Personagens [OPCK]; os de 5000 e 6000 contam depois
  que ele gastou Counter no Líder [OPDG]. *Duas fontes*.
- **Mihawk e Luffy de 9 não saem no mesmo turno**: a Mihawk proíbe custo base 7 ou mais naquele turno [ANNIN-A]
  (pelo texto da carta, confere). A Mihawk desvira 4 DON!! para os dois ataques do Líder [ANNIN-A].
- **O Demon Aura como [Main] custa 4 DON!!** (1 + 3 virados): antes, conte a mão do oponente, as Blockers e se você
  sobrevive se falhar; se sobrevive, jogue o Luffy de 9 e guarde o Evento [OPDG]. Guardou o Demon Aura para o turno de
  fechar [CDK, só visto em partida].
- **No último turno, todos os DON!! no Líder**: 10 DON!!, 15000, dois ataques [BAN-JP, SILV]. Uma vez, preferiu o
  Zoro & Sogeking (virar a Blocker) ao Evento, para manter os 7000 [SILV, só visto em partida].
- **Luffy de 9 não tem [Rush]** [NOZOU] (pelo texto da carta, confere). A trava dele vale até o fim do próximo turno
  do oponente: a Blocker travada volta a bloquear no seu turno seguinte [OPDG] (pelo texto da carta, confere).

### Ataque

**Confirmam o guia.**

- **Quase tudo no Líder**: "jogue na curva e sempre bata na cara" [WEZ]; "pôr o Líder e bater forte duas vezes"
  [SILV]; "agressivo é o caminho" [RED-2]. O objetivo é muitas vezes gastar a mão do oponente, mais do que a Vida
  [ANNIN-A]. *Várias fontes*.

**Acrescentam.**

- **Nem todo ataque vai no Líder**: tirar o Ohm (OP15-061) do Enel roxo e a Pudding e o Daifuku do Enel amarelo
  reduz a pressão [OPDG]. *Uma fonte*.
- **Contra Ms. All Sunday, não dê K.O. nos Personagens dela** [OPDG] (pelo texto da carta, confere: o Líder dela,
  quando um Baroque Works de 3000 ou mais sofre K.O., compra 1 e faz você descartar 1). "Vá na Vida" [RUSH].
  *Duas fontes*.
- **Trave a Blocker** com o Luffy de 9 (qualquer custo) ou o Zoro & Sogeking (custo 6 ou menos) antes de atacar
  [WEZ, MERC]. A trava do Zoro & Sogeking só impede de virar um Personagem ativo; não segura um já virado [NOZOU]
  (pelo texto da carta, confere).
- **Arranque Eventos de 2000 com ataques pequenos** (Zoro & Sogeking, Robin) antes dos grandes [WEZ, só visto em
  partida].

### Defesa e [Trigger]

**Confirmam o guia.**

- **Receber o primeiro dano** (revisão): no simulador, Counters por turno do oponente: 0,12 com 5 de Vida, 0,66 com
  4, 1,05 com 3, 1,42 com 2, 1,75 com 1 [WEBSIM]. Na nossa amostra, Counter em 10 de 20 ataques com 5 de Vida: o
  simulador segue a revisão, não a amostra.
- **Bloqueio quase não existe**: as três listas do ANNIN-B têm 0 Blocker [ANNIN-B]; no simulador, quem mais bloqueou
  foi a Kokoro (153 vezes no total) [WEBSIM].
- **Counters mais usados**: Luffy de 2 (2.233), Sanji (2.198), Robin (1.202), Chimney (1.076), Gonbe (920); Eventos:
  Giant Axe 2.486, Demon Aura 832, OP17-038 376, OP13-040 193 [WEBSIM]. Bate com a nossa ordem (Luffy de 2, Demon
  Aura, Sanji).

**Acrescentam.**

- **Contra deck rápido**: não insistir no segundo ataque, terminar o turno com o Líder de pé, Robin desvirando 1
  DON!! para o Giant Axe [MERC]; guarde 1 DON!! ativo para Giant Axe ou Demon Aura; "no fim de jogo, abrir mão de
  1000 de poder pode valer a pena" [OPDG]. *Duas fontes*. Quais decks são "agressivos", a revisão não disse; as fontes
  citam Luffy & Ace ("eu devia ter defendido aquele 6000") [SILV] e os ataques grandes do Gunko (guardou OP13-040
  para os de 7000, aceitou os de 10000) [WEZ], ambos *só visto em partida*.
- **Giant Axe**: comprou carta em 95% dos 2.486 usos, então o Líder quase sempre estava ativo no turno do oponente
  [WEBSIM]. 5000 + 2000 não segura 8000; com o Zoro & Sogeking, 7000 + 2000 segura e compra [NOZOU]. Só vale em Luffy:
  não defende Robin nem Zoro & Sogeking [CDK, OPDG, SILV] (pelo texto da carta, confere). *Várias fontes*.
- **A proteção da Robin**: só no turno do oponente, só contra efeito (não contra K.O. em batalha) e só com a Robin
  **ativa** (Q&A Q1517 e Q1518) [NOZOU]; "não funciona contra [Trigger]" [CDK, OPDG] (pelo texto da carta, confere:
  "[Opponent's Turn]", e o [Trigger] da Vida do oponente resolve no seu turno). Se você espera remoção, não ataque com
  a Robin [NOZOU]. Quando ela vira para proteger, fica exposta [OPDG]. *Várias fontes*.
- **Sanji protege no seu turno também** e protege a si mesmo (Q1515); só Straw Hat Crew [NOZOU] (pelo texto da carta,
  confere). Gonbe, Chimney e Kokoro não são Straw Hat Crew: só a Robin os protege, no turno do oponente [MERC].
- **[Trigger] da lista**: o do Twin Jet vira o Líder do oponente, "às vezes te salva" [CDK] (pelo texto da carta,
  confere); o do Flag compra em vez de buscar [CDK]. O segundo ataque dá mais um [Trigger] ao oponente: às vezes não
  fazer [OPDG].

### Descarte

As fontes não falam de descarte próprio além do custo das cartas. O Luffy de 9 com 5 Personagens em campo: descarta
a Nami para entrar [TRAD] (teoria). O Zoro OP16-035 descarta 1 para dar 3 DON!! ao Líder [CDK, OPDG].

### Erros e regras

- **Sem 3 DON!! no Líder, o efeito não funciona** [TRAD, OPCK]. **Luffy de 2 se descarta como custo**: use-o no turno
  em que usou o efeito do Líder [TRAD]; como sai por custo próprio, Sanji e Robin não o substituem [NOZOU].
- **A Robin escolhe o Líder**: o texto diz "carta Water Seven", não "Personagem" [NOZOU, KOP] (pelo texto da carta,
  confere). O mesmo vale para o Luffy de 9 [KOP, CDK].
- **O Zoro & Sogeking não desvira DON!! já anexado**: conte os DON!! virados na área de custo [NOZOU]. DON!! anexado
  fica até o seu próximo Refresh, e por isso os 7000 funcionam no turno do oponente [MERC].
- **O Twin Jet só vira Personagem com Líder Impel Down**; aqui é só o [Double Attack] [TRAD] (pelo texto da carta,
  confere).
- **O Zoro OP13-037 não é Water Seven** (pelo texto da carta): a Robin e o Luffy de 9 não o desviram; ele desvira a si
  mesmo no fim do turno [TRAD].

---

## Parte 2: por confronto

Números nossos: global da fila `LWS1BillionBounty`. Números de fora: WEBSIM (simulador, 8 a 24/11, antes do
banimento, espelho fora), ONEGG (torneio, 30 dias, só Franky e Buggy abertos), OPLAY (só Enel e Teach, pela citação
do ANNIN-A, antes do banimento). No WEBSIM, 10 dos 13 confrontos da nossa tabela (sem o espelho) ficam a até 8
pontos dos nossos; os que destoam são Buggy (46% contra 35%), Robin (63% contra 50%) e Luffy & Ace (52% contra 64%).
A janela é outra, e a amostra lá é maior em todos.

### Luffy ST10-002 (nosso: 66%, 116 jogos; favorável)

- **Leitura de fora**: 66% em 170 [WEBSIM]; favorável, "3 de Vida" [CDK]; favorável [OPDG, lido como ST10-002]. *Três
  fontes*, mesmo lado.
- **Meta**: o Luffy Vermelho/Roxo é o "counter" de Rocks e Buggy; se ele crescer, o Luffy Verde se dá melhor [CDK].
- **Plano**: nenhuma fonte dá.

### Luffy & Ace ST30-001 (nosso: 64%, 33; favorável)

- **Leitura de fora**: 52% em 81 [WEBSIM]. *Uma fonte*, mais perto do equilibrado que o nosso.
- **Plano**: numa vitória por desistência, a lição foi defender o ataque de 6000 cedo, porque o oponente encadeou
  ataques maiores depois [SILV, só visto em partida]. É o único confronto em que uma fonte pede Counter desde cedo.

### Saint Gunko OP18-060 (nosso: 58%, 166; favorável)

- **Leitura de fora**: 59% em 479 [WEBSIM]; "você vai demolir os Gunko" [CDK]; levemente favorável [RUSH]; "muito
  bom" [WEZ]. Do lado dele: levemente desfavorável [RUSH-GK]; "bate na cara, você não faz nada" [KAIZ-GK]. *Várias
  fontes*, mesmo lado.
- **O que ele faz**: os Holy Knights voltam do lixo depois do K.O.; ataques grandes cedo [RUSH, WEZ].
- **Plano**: tirar Vida antes que o reviver se monte; usar os desviradores antes que os pequenos sejam removidos
  [RUSH]. Trave em vez de dar K.O.: "o que volta depois de K.O., deixe sem poder atacar" [NOZOU]. O Luffy de 9 trava o
  Gunko de 10 no turno em que ele entra; o Zoro & Sogeking anula os ataques de 6000 deles ("eles têm que gastar DON!!
  para atacar você"); guardou OP13-040 para os de 7000 e aceitou os de 10000; foi na Vida em vez de limpar o campo
  [WEZ, só visto em partida]. O oponente não percebeu os 7000 do Líder [KOP, só visto em partida]. Do lado dele: remover
  primeiro os pequenos que ajudam o ataque [RUSH-GK].

### Nico Robin EB05-010 (nosso: 50%, 66; equilibrado)

- **Leitura de fora**: 63% em 144 [WEBSIM]; favorável [CDK]. *Duas fontes*, mais favorável que o nosso.
- **Plano**: uma vitória no turno 4 com Twin Jet contra "a Robin" [RED-2, só visto em partida; nome incerto]. Nada
  mais.

### Espelho (nosso: 50%, 24)

- **Leitura de fora**: equilibrado; vá em segundo [CDK]. *Uma fonte*.

### Sabo OP13-004 (nosso: 49%, 39; equilibrado)

- **Leitura de fora**: 50% em 107 [WEBSIM]; desfavorável [CDK]; "meio difícil, aparentemente" [SILV]. *Três fontes*,
  entre equilibrado e desfavorável.
- **Plano**: Robin no 4, Zoro & Sogeking no 6; o oponente "não pôs DON!! no Líder nenhuma vez" [SILV, só visto em
  partida].

### Ms. All Sunday OP18-041 (nosso: 48%, 33; equilibrado)

- **Leitura de fora**: 56% em 154 [WEBSIM]; do lado dela, 41% em 133 para ela [WEBSIM-MAS]; favorável [CDK, OPDG];
  levemente favorável [RUSH]; "um dos poucos que pode ser mais apertado" [WEZ]. *Várias fontes* do lado favorável; o
  nosso número é de 33 jogos.
- **O que ela faz**: quando um Baroque Works de 3000 ou mais dela sofre K.O., ela compra 1 e você descarta 1 (pelo
  texto da carta); campo grande com Blockers [WEZ, OPDG].
- **Plano**: não dê K.O. nos Personagens dela [OPDG]; "não se ocupe com os pequenos, vá na Vida", atacando antes de
  os B.W. criarem vantagem de mão [RUSH]. Kokoro se não tiver Robin; Gonbe + Chimney só se ela não puder removê-los;
  Demon Aura nas Blockers [OPDG]. "O Zoro & Sogeking é a estrela": 7000 e trava um atacante; dois deles obrigam a
  limpar os dois; trava o Mr.3 [nome incerto] e depois o Luffy de 9 trava a Blocker [WEZ]. *Várias fontes* para "Vida,
  não Personagens".

### Rocks.D.Xebec OP17-039 (nosso: 45%, 194; levemente desfavorável)

- **Leitura de fora**: 44% em 357 [WEBSIM]; desfavorável [CDK, OPDG]; levemente desfavorável [RUSH]; "muito bom
  contra Rocks, se me perguntar" [WEZ, uma partida, começando]. No guia do Xebec, 54% em 13 para ele; uma fonte
  teórica de lá diz que os 7000 do Líder seguram os ataques do Xebec [MASH, pela síntese do Xebec]. *Várias fontes*,
  mesmo lado do nosso.
- **O que ele faz**: Gloriosa (OP17-046) manda custo 5 ou menos para o fundo do deck (pelo texto da carta): ameaça o
  Zoro & Sogeking [OPDG] e tenta tirar a Robin [WEZ]; a Robin ativa vira no lugar de quem sairia, no turno dele (pelo
  texto da carta). Newgate de 6 (OP17-040) dá +3000 ao Líder dele; Shiki (OP17-048) dá −3000; Linlin de 5 (OP17-049)
  dá +1000 na defesa. "Com os grandes em campo, os ataques do Líder não bastam" [RUSH]. Do lado dele, ganha tirando
  Gonbe e Chimney e pondo grandes cedo [RUSH].
- **Plano**: Robin o quanto antes [OPDG, WEZ, CDK]; tirar Vida antes dos grandes; Luffy de 9 para reaproveitar DON!!
  [RUSH]. Zoro & Sogeking trava a Linlin [OPDG] ou o Newgate [WEZ, CDK, só visto em partida]; Luffy de 9 trava o Shiki
  [WEZ] ou o Newgate [CDK]. Twin Jet para forçar Counters mesmo sem fechar; "forçar o Rocks a gastar 4 ou 5 Counters"
  prepara o turno seguinte; "às vezes vale perder a Robin para manter o Zoro & Sogeking e os 7000" [OPDG]. Numa
  vitória, Chimney + Gonbe para três ataques de 12000 no fim [CDK, só visto em partida]. *Várias fontes* para Robin cedo
  e travar os grandes.

### Franky OP18-021 (nosso: 42%, 72; desfavorável)

- **Leitura de fora, dividida**: 46% em 147 [WEBSIM] (o mesmo dado que o guia do Franky lê como 54% para ele
  [WEBSIM-FR]); 75% em 12 [ONEGG]; equilibrado [CDK]; levemente desfavorável [RUSH]. Do lado dele, um jogador de
  simulador perdeu e chamou o confronto de "impossível" sem Blocker na lista [SILV-FR, só visto em partida]. *Várias
  fontes*, entre equilibrado e desfavorável; a de torneio (ONEGG) tem 12 partidas.
- **O que ele faz**: o Stage na mão vale Counter +3000 (pelo texto da carta: Líder dele); o "Luffy de 6" [nome
  incerto] ataca de novo no fim [RUSH].
- **Plano**: pensar na ordem em que obriga o oponente a gastar a defesa [RUSH]. *Uma fonte*.

### Enel OP15-058 (nosso: 40%, 88; desfavorável)

- **Leitura de fora**: 39% em 113 [WEBSIM]; 39% [OPLAY, antes do banimento]; desfavorável [CDK, OPDG]; **favorável**
  [RUSH]. *Várias fontes* do lado desfavorável; o RUSH destoa.
- **O que ele faz**: remove a Robin com facilidade [SILV]; o "Enel de 6" [nome incerto] é o grande; o Ohm (OP15-061)
  dá −1000 ao atacar [OPDG] (pelo texto da carta).
- **Plano**: tirar o Ohm; Zoro & Sogeking e Luffy de 9 no Enel de 6; manter os 7000 [OPDG, RUSH, CDK]. Numa derrota
  por 1000, preferiu ficar com 7000 a atacar mais, e faltou a Gonbe para o terceiro ataque no fim [CDK, só visto em
  partida]. Numa vitória, perdeu a Robin, usou os Luffy de 2 para desvirar e fechou com Demon Aura virando Blockers e
  11000 com [Double Attack] [SILV, só visto em partida]. *Várias fontes* para travar o Enel de 6 e ficar com 7000.

### Luffy OP13-001 (nosso: 38%, 105; desfavorável)

- **Leitura de fora**: 42% em 161 [WEBSIM]; desfavorável, "a nova lista, ainda mais defensiva" [CDK]. *Duas fontes*,
  mesmo lado. O plano do ANNIN-A está na parte paga. A análise do lado do Gunko manda ignorar os dados desse Líder de
  antes do banimento [KAIZ-GK].

### Buggy OP09-042 (nosso: 35%, 127; desfavorável)

- **Leitura de fora, dividida**: 46% em 272 [WEBSIM]; 20% em 15 [ONEGG]; desfavorável [CDK, OPDG]; **levemente
  favorável** [RUSH]. *Várias fontes* do lado desfavorável; o simulador o põe perto do equilibrado.
- **O que ele faz**: Blockers seguram os ataques seguidos e o [Double Attack] (Kaba-ji e "MMA" [nomes incertos])
  [RUSH]; o "Buggy de 10" entra no fim [RUSH].
- **Plano**: os dois ataques tiram Vida cedo; fechar antes do Buggy de 10; não esquecer de desvirar com a Robin
  [RUSH]. *Uma fonte*.

### Trafalgar Law OP14-001 (nosso: 26%, 65; desfavorável)

- **Leitura de fora**: 28% em 136 [WEBSIM]; desfavorável [CDK, OPDG]; o Law "nos esmaga" começando, pelo simulador
  [SILV]. *Várias fontes*, mesmo lado.
- **O que ele faz**: a Bonney de 5 (EB05-001) dá −1000 ao Líder com 6000 ou mais até o fim do próximo turno do Luffy
  (pelo texto da carta). "Desfaz o poder do Zoro & Sogeking" [CDK, OPDG]; "somos 7000 e a Bonney nos deixa em 5000...
  ou seja, 3000" [SILV, tradução automática]. Pelo texto da carta, cada Bonney tira 1000 no turno dele (7000 vira
  6000) e o efeito dura até o fim do seu turno: o Líder ataca com 4000, ou 3000 com duas, como diz a revisão.
- **Plano**: matar a Bonney com For Fun (OP14-037, fora da lista); ganhou porque o oponente ficou sem Counter de 2000
  [SILV, só visto em partida]. Confirma a revisão (remover a Bonney); a ferramenta é de fora da lista.

### Spandam OP18-079 (nosso: 25%, 63; desfavorável)

- **Leitura de fora**: 25% em 179, o pior contra Líder com 100 jogos ou mais [WEBSIM]; desfavorável [CDK, OPDG,
  RUSH]. Ordem de turno: 21% em 57 ganhando o sorteio, 34% em 47 perdendo, "sem resposta clara" [WEBSIM]. *Várias
  fontes*, mesmo lado.
- **O que ele faz**: Cura e [Trigger] de CP seguram os ataques; os [Trigger] que viram o Líder cortam a sequência;
  remove os pequenos de apoio [RUSH, OPDG]. A proteção da Robin não vale contra [Trigger] [CDK, OPDG] (pelo texto da
  carta); o Sanji vale [WEZ] (pelo texto da carta). Do lado dele, o [Trigger] da Kalifa vira o Líder, e ele a guarda
  contra este deck (guia do Spandam).
- **Plano**: não usar o Twin Jet cedo com muita Vida do Spandam: com 2 de Vida é a hora; "não gaste a mão toda numa
  ofensiva que um único [Trigger] interrompe"; Luffy de 9 como plano sem Robin [OPDG]. "Montar o dano antes de pisar
  nos [Trigger]" [RUSH] (a frase japonesa, 打点を整える, pode ser lida como "ajustar a força dos ataques antes"; não é
  claro se manda baixar antes ou atacar antes). Sanji x4 para proteger a Robin [WEZ]. Do lado dele, o Spandam ganha
  tirando Gonbe e Chimney e pondo grandes cedo [RUSH]. A revisão (Vida antes de baixar cartas, poucos Personagens,
  Twin Jet) fica de pé; o OPDG acrescenta a hora do Twin Jet.

### Outros Líderes que as fontes citam

- **Karoo OP18-001**: 50% em 82 [WEBSIM]; levemente desfavorável: o Karoo de 3 reforçado pela Vivi de 2 tem [Banish]
  e não pode ser bloqueado; passe os ataques do Líder primeiro e guarde Counter para a volta [RUSH]. Do lado dele:
  levemente favorável para o Karoo, atacar cedo e guardar mão porque Gonbe e Chimney aumentam os ataques [RUSH-KR];
  47% em 834 para o Karoo, no OPlay [ANNIN-KR].
- **Kaido OP17-058**: 59% em 54 [WEBSIM]; favorável; Zoro & Sogeking no King; mire a Linlin com o Luffy de 9, não uma
  Blocker achando que ela segue travada no seu turno [OPDG].
- **Marshall.D.Teach preto**: 61%, favorável [OPLAY, pelo ANNIN-A]. Na nossa amostra, 1-0 contra um Teach.
- **Enel amarelo OP05-098**: desfavorável; controle de campo (Pudding, Daifuku); às vezes não fazer o segundo ataque
  para não dar [Trigger] [OPDG].
- **"Y Enel"** [CDK]: vitória arriscada contra um oponente que jogou Big Mom, Smoothie e Teach; o Zoro OP16-035 virou
  o Smoothie e deu 3 DON!! ao Líder [CDK, só visto em partida]. Líder não identificado.
