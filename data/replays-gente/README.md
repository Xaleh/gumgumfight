# Partidas de gente contra o Bot do Time

Replays de partidas reais contra o Bot do Time, para medir o bot contra gente
([`docs/plano-bot-competitivo.md`](../../docs/plano-bot-competitivo.md), seções 5.2 e 5a). Cada pasta é uma série no
mesmo confronto, no formato do "⤓ Baixar replay" da mesa, sem o nome de quem jogou: o nome, o bando e o deck do
jogador viraram "Jogador", e o arquivo não guarda o endereço da partida.

| Pasta | Confronto | Partidas | Resultado |
|---|---|---|---|
| `2026-12-22-op18-luffy-x-op17-xebec` | Luffy Verde (OP18-022) do jogador contra o Xebec Azul (OP17-039) do bot | 10 | Jogador 9, bot 1 |

Uso: o diagnóstico (`npm run bot:diagnose`, com `--defesa` para as decisões de defesa), como no
[`docs/bot-tempo.md`](../../docs/bot-tempo.md), "O diagnóstico".
