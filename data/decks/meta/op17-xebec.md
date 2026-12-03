# Rocks.D.Xebec Azul (OP17): guia do deck

> **Rascunho para revisão (02/12/2026).** Substitui o rascunho de exemplo. Escrito a partir das decisões
> gravadas no Semanal NovaEraTCG #01 (30/11/2026, 73 jogadores): 38 jogos de 10 jogadores com este Líder; o
> melhor colocado ficou em 8º (4-1) e o deck fez 16-22 no torneio. Os matchups vêm do TCG Matchmaking, fila
> "LW Standard 1Billion" (últimos 7 dias, jogadores de 1 bilhão ou mais). A amostra do torneio é pequena:
> leia os números como "o que estes jogadores fizeram". Onde está marcado **(leitura)** é interpretação minha.
>
> A lista e o perfil do bot que estão no repositório (`op17-xebec.json` e `op17-xebec.profile.json`) ainda são
> os do rascunho antigo e não batem com as listas do torneio; ficam para o passo do perfil.

## Lista de referência (8º lugar, 4-1)

| Qtd | Carta | Número | Custo | Counter |
|---|---|---|---|---|
| 4 | Buckin | OP08-051 | 1 | +1000 |
| 4 | Kyo | OP17-045 | 2 | não tem |
| 4 | Don Marlon | OP17-052 | 3 | não tem |
| 4 | Miss Buckingham Stussy | OP17-054 | 3 | não tem |
| 4 | Kaido | OP17-042 | 4 | não tem |
| 4 | Gloriosa | OP17-046 | 4 | não tem |
| 2 | Captain John | OP17-044 | 4 | não tem |
| 4 | Charlotte Linlin | OP17-049 | 5 | não tem |
| 4 | Edward.Newgate | OP17-040 | 6 | não tem |
| 4 | Shiki | OP17-048 | 7 | não tem |
| 4 | Rocks.D.Xebec | OP17-118 | 10 | +2000 condicional |
| 4 | There's No Authority in the World That Lasts Forever!!! | OP17-055 | 0 (Evento) | [Counter] +2000 |
| 4 | Rocks Pirates | OP17-056 | 0 (Evento) | [Counter] +2000 |

**Núcleo** (nas 10 listas do torneio, sempre 4 cópias): Stussy, Gloriosa, Linlin, Newgate, Shiki, Xebec de 10
e os dois Eventos; Kyo e Don Marlon com 3 ou 4. **Flex**: Buckin (2 a 4), Kaido (2 a 4), Captain John (0 a 3),
Streusen (0 a 3), Boa Hancock EB05-028 (0 a 2) e cópias únicas de Jinbe, Ganzui, Barbell e Wang Zhi.

## Plano de jogo

Deck de **controle pela mão**. Quase nenhum Personagem tem Counter impresso: a defesa são os dois Eventos de
custo 0 (+2000 cada), a Gloriosa e o Kaido como [Blocker], o Newgate (+3000 no Líder descartando 1) e a Linlin
(+1000 descartando 1). A mão é o recurso, e o Líder a repõe.

- **O Líder ataca em todo turno e quase sempre descarta para tentar comprar 2**: 213 de 219 ataques do Líder
  (97%), no começo, no meio e no fim, com a mão cheia ou com 3 cartas ou menos (27 de 28).
- Os corpos crescem em ordem: Kyo (2), Don Marlon ou Stussy (3), Linlin (5), Newgate (6), Shiki (7) e o Xebec
  de 10, que compra 1 e baixa até 2 Rocks Pirates da mão.
- O jogo é longo: 27 dos 38 jogos chegaram ao turno 13 ou passaram dele (mediana no turno 14; o mais longo foi ao 22).

## Quem começa

Sem conclusão. No torneio escolheram começar em 12 de 24 vezes; quem começou venceu 13 de 22 e quem foi em
segundo, 3 de 16. No global da temporada é o contrário: 51,3% começando (151.558 jogos) e 54,7% em segundo
(175.885). Fica para você decidir.

## Mulligan

Trocaram a mão em 22 dos 38 jogos. O arquivo só traz a mão por faixa de custo, então o critério é **(leitura)**:
manter mão com Kyo (a jogada do turno de 3 DON!! em 11 de 22 vezes) ou outra jogada de 3, mais um Evento de
custo 0; trocar mão sem jogada até o turno de 5 DON!!.

## Curva (por DON!! do turno)

| DON!! | O que mais jogaram |
|---|---|
| 3 | **Kyo** (11 de 22), Stussy (5), Don Marlon (4) |
| 4 (em segundo) | Don Marlon (5 de 16), Gloriosa, Kaido, Captain John |
| 5 | **Charlotte Linlin** (12 de 22), Gloriosa (5) |
| 6 (em segundo) | Newgate (6 de 17), Gloriosa, Linlin |
| 7 | **Shiki** (6 de 19), Gloriosa, Newgate, Linlin |
| 8 (em segundo) | Shiki (5 de 15), Stussy, Gloriosa |
| 9 | Newgate (6 de 20), Gloriosa, Shiki, Kyo |
| 10 | **Xebec de 10** (28 vezes), Gloriosa (17), Stussy (13), Newgate (9), Shiki (7) |

- **Xebec de 10, o que ele baixa**: 2 cartas em 14 das 28 vezes, 1 em 12, nenhuma em 2. O mais comum: Shiki
  sozinho (8), Kyo + Shiki (5), Linlin + Gloriosa (3), Newgate sozinho (3).
- **Don Marlon** recuperou do lixo o Evento There's No Authority 12 vezes e o Rocks Pirates 4.
- **DON!! anexado**: Líder 146, Kyo 61, Shiki 40, Linlin 26, Stussy 26. O Kyo de 4000 ataca com DON!! desde cedo.
- **Eventos pelo efeito [Main]**: praticamente nunca (1 uso de cada em 38 jogos). Eles são guardados para o Counter.

## Descarte (habilidade do Líder e Newgate)

Cartas descartadas nos ataques do Líder (o arquivo junta o descarte do Líder com o do Newgate de +3000):

| Fase | Mais descartadas |
|---|---|
| Até o turno 4 | Don Marlon 7, There's No Authority 5, Kyo 5, Newgate 4, Rocks Pirates 4 |
| Turnos 5 a 8 | Don Marlon 16, Kyo 14, Linlin 12, Newgate 7, Captain John 6, Shiki 6, Kaido 6 |
| Turno 9 em diante | Kyo 17, Newgate 16, Linlin 14, Gloriosa 13, Shiki 12, Don Marlon 12, Captain John 10 |

- Quase nunca descartados: o **Xebec de 10** (6 em 264 descartes), o **Buckin** (11) e, do meio do jogo em
  diante, os **Eventos** (4 dos 13 descartes de Evento foram depois do turno 4).
- **(leitura)** Cedo, descartar um Evento é aceitável porque o Don Marlon o traz de volta; depois, descartam-se
  as cópias repetidas dos Personagens de custo baixo e médio, e os Eventos ficam para a defesa.

## Ataque: Vida ou Personagens

| Vida do oponente | No Líder | Em Personagem |
|---|---|---|
| 5 | 42 | 5 |
| 4 | 77 | 36 |
| 3 | 112 | 50 |
| 2 | 69 | 45 |
| 1 | 43 | 2 |
| 0 | 26 | 0 |

- 73% dos ataques foram no Líder. Com o oponente em 2 a 4 de Vida, cerca de um terço vai em Personagem; com 1
  ou 0, tudo vai na Vida.
- O **Shiki** ([Rush: Character], −3000 num Personagem descartando um Rocks Pirates) é quem mais bate em
  Personagem. Alvos mais comuns: Shiki do espelho, Captain John, Van Augur, Stussy, Zoro EB04-007, Alvida, Sabo.
- Por confronto: 40% dos ataques em Personagem contra o Teach e 33% no espelho; 12% contra o Franky e 17% contra
  a Robin.

## Habilidades

- **Stussy, ao entrar** (um Personagem de custo base 6 ou menos não ataca até o fim do próximo turno do
  oponente): em 7 de 26 vezes não havia alvo.
- **Stussy, ativar** (virar 3 DON!! e ela mesma: um Personagem do oponente não ataca): 21 usos, sempre no maior
  atacante do outro lado. Alvos: Xebec de 10 do espelho (8), Teach de 8 (3), Shanks de 10 (2), Luffy de 10 (2),
  Alvida (2), Franky de 6 (2).
- **Gloriosa, ao entrar** (um Personagem de custo 5 ou menos para o fundo do deck): Mr.3 & Miss.Goldenweek (5),
  Saint Killingham (4), Baby 5 (3), Linlin do espelho (3).
- **Captain John** (virar para comprar 1 e descartar 1; virado, o oponente só pode atacar ele): 17 ativações.
  Foi atacado 51 vezes e protegido com Counter em 20.
- **Kaido, ao entrar** (revelar 3 Rocks Pirates da mão para dar −3000): o alvo que mais apareceu foi o Zoro EB04-007 (3 vezes).

## Counter e bloqueio

Ataques ao Líder com margem positiva, por Vida de quem defende:

| Vida | Ataques | Usou Counter | Bloqueou | Tomou |
|---|---|---|---|---|
| 5 | 58 | 17 | 3 | 38 |
| 4 | 78 | 38 | 7 | 33 |
| 3 | 67 | 32 | 8 | 27 |
| 2 | 55 | 23 | 12 | 20 |
| 1 | 35 | 19 | 0 | 16 |
| 0 | 33 | 15 | 4 | 14 |

- Diferente dos outros decks, **este defende desde os 5 de Vida** (29%) e fica perto de metade dos ataques daí
  em diante, porque o Counter custa 0.
- **Por margem pedida**: 1000 em 61% das vezes (70 de 114), 2000 em 66% (47 de 71), 3000 em 34% (13 de 38),
  4000 em 19% (8 de 42), 5000 ou mais em 10% (6 de 61). Ou seja: um Evento resolve, dois quase nunca.
- **Com qual carta**: There's No Authority 48, Rocks Pirates 43, Buckin 29 (17 delas com 5 ou 4 de Vida),
  Xebec de 10 26 (19 delas com 3 a 1 de Vida), Boa Hancock 5. O Buckin sai primeiro; o Xebec de 10 só vira
  Counter quando a Vida aperta.
- **Proteger Personagem**: 83 de 279 ataques a Personagens levaram Counter (30%). Protegidos: Captain John
  (20 de 51), Stussy (19 de 43), Shiki (12 de 37), Kyo (11 de 30), Newgate (7 de 17). **Nunca a Gloriosa**
  (0 de 38) e quase nunca o Kaido (3 de 21): os dois [Blocker] são para morrer.
- **Blockers usados**: Gloriosa 36, Kaido 15. Com 2 de Vida o bloqueio aparece mais (12 de 55).

## Trigger

Nenhuma das 10 listas tem carta com Trigger.

## Matchups

Global, "LW Standard 1Billion" (vitórias do Xebec; entre parênteses, os jogos):

| Confronto | Vitórias | Leitura |
|---|---|---|
| Marshall.D.Teach OP09-081 | 73% (89) | favorável |
| Trafalgar Law OP14-001 | 62% (383) | favorável |
| Spandam OP18-079 | 61% (385) | favorável |
| Ms. All Sunday OP18-041 | 60% (223) | favorável |
| Luffy OP13-001 | 59% (654) | favorável |
| Franky OP18-021 | 58% (398) | favorável |
| Sabo OP13-004 | 58% (279) | favorável |
| Enel OP15-058 | 56% (599) | levemente favorável |
| Luffy OP18-022 | 55% (194) | levemente favorável |
| Espelho | 50% (1.434) | |
| Luffy ST10-002 | 48% (858) | equilibrado |
| Nico Robin EB05-010 | 48% (301) | equilibrado |
| Luffy & Ace ST30-001 | 48% (295) | equilibrado |
| Kaido OP17-058 | 46% (100) | levemente desfavorável |
| Buggy OP09-042 | 44% (826) | desfavorável |
| Saint Gunko OP18-060 | 40% (1.166) | desfavorável |

Na temporada inteira (fila OP17), os piores confrontos são o Mihawk OP14-020 (26% em 31.561 jogos) e o Luffy
OP17-079 (38% em 36.743).

No torneio: 3-0 contra Ms. All Sunday, 2-1 contra Karoo, 4-4 no espelho; 0-3 contra Gunko, 0-2 contra Spandam,
0-2 contra Buggy, 1-2 contra Franky e contra o Luffy ST10-002. Os resultados contra Spandam e Franky foram o
oposto do global.

Como jogar cada um **(leitura, para você corrigir)**:

- **Gunko (desfavorável)**: 0-3 no torneio. A Gloriosa pega o Saint Killingham de 5, mas os corpos grandes dele
  passam do alcance dela e da Stussy ao entrar (custo 6 ou menos); guardar a Stussy para ativar no maior atacante.
- **Buggy (desfavorável)**: 0-2 no torneio, jogos curtos (turnos 11 e 13). Não sei dizer o plano com esta amostra.
- **Law (favorável)**: os Eventos de +2000 anulam os ataques de 7000 que ele monta com a troca de poder; a
  Gloriosa manda a Bonney de 5 para o fundo do deck.
- **Espelho**: ativar a Stussy no Xebec de 10 do outro lado (8 dos 21 usos); o Shiki bate no Shiki. Foi onde
  mais se usou Counter no Líder (33 de 49 vezes em que dava).
- **Teach**: é o confronto com mais ataques em Personagem (40%); a Stussy ativa em cima do Teach de 8.
- **Franky**: quase só Vida (12% em Personagem) e muita defesa do próprio Líder (Counter em 19 de 27).

## Pontos para você conferir

1. Começar ou ir em segundo: o torneio e o global apontam para lados opostos.
2. O critério de mulligan (o arquivo não diz quais cartas estavam na mão).
3. A ordem de descarte: o arquivo mistura o descarte do Líder com o do Newgate.
4. As notas de "como jogar" de cada matchup: os números são dados, o texto é leitura.
5. A lista de referência: a do 8º lugar não usa Streusen nem Boa Hancock, que aparecem em outras listas.
6. O Xebec de 10 como Counter de +2000 (só vale se todos os seus Personagens em campo não têm Counter): o
   Buckin em campo desliga isso. Não medi quantas vezes isso atrapalhou.
