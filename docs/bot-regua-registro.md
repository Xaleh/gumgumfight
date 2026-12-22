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
