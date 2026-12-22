# Régua do bot: registro

As séries da régua do bot ([plano](plano-bot-competitivo.md), seção 4.1), uma linha por série, a mais nova embaixo.
Cada série compara duas versões do bot, A e B, em partidas pareadas nos decks do meta. "Pontos de A" é a fração das
partidas que A ganhou (partida sem fim vale meia).

| Data | A | B | Decks | Partidas | Pontos de A | Intervalo de 95% | Veredito | Semente |
|---|---|---|---|---|---|---|---|---|
| 2026-12-12 | normal | team | 14 | 120 | 34,2% | 26,2% a 42,1% | B é melhor (teste sequencial) | 100 |
| 2026-12-12 | team (salt 1) | team | 14 | 380 | 49,7% | 46,0% a 53,5% | nenhuma é 5 pontos melhor (teste sequencial) | 100 |
| 2026-12-12 | team (salt 1) | team | 14 | 1.500 | 49,3% | 47,5% a 51,1% | nenhuma é 5 pontos melhor (até o teto) | 200 |
| 2026-12-17 | team + dois turnos (6 linhas, 6 mundos) | team | 14 | 788 | 51,3% | 48,6% a 53,9% | nenhuma é 5 pontos melhor (teste sequencial) | 100 |
| 2026-12-22 | team + mecânica do deck (D20) | team | 14 | 120 | 50,0% | 47,7% a 52,3% | nenhuma é 5 pontos melhor (teste sequencial) | 100 |
| 2026-12-22 | team + relógio, 1ª versão (D21: clockKill e clockDie 2500; quebrava 9 testes de posição) | team | 14 | 240 | 56,7% | 51,5% a 61,9% | A é melhor (teste sequencial) | 100 |
| 2026-12-22 | team + relógio, versão final (D21: clockKill 2500, clockDie 1000) | team | 14 | 320 | 50,0% | 46,2% a 53,8% | nenhuma é 5 pontos melhor (teste sequencial) | 100 |
| 2026-12-22 | team + relógio, 1ª versão reconferida (D21: clockKill e clockDie 2500; commit 58aa605) | team | 14 | 800 | 52,1% | 49,1% a 55,1% | inconclusivo (o empate cabe no intervalo, e uma diferença de 5 pontos também) (até o teto) | 200 |
