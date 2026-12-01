# Áudio do GumGum Fight: origem e licenças

Os efeitos são CC0 (uso pessoal e comercial, sem crédito obrigatório). As músicas foram geradas para o
projeto com o Eleven Music e as vinhetas foram compostas para o projeto. Nenhum som ou música oficial de
One Piece é usado.

## Música (`music/`)

### Faixas de fundo

Quatro faixas instrumentais geradas para o GumGum Fight com o **Eleven Music** (ElevenLabs, modelo
`eleven_music_v2`) a partir das descrições abaixo, cortadas em loop sem emenda por `scripts/audio/loop.py`.
Uso conforme os [Music Terms da ElevenLabs](https://elevenlabs.io/music-terms) para o plano da conta que
as gerou (no plano gratuito a atribuição ao Eleven Music é obrigatória; esta página a registra).

| Arquivo | Peça | Uso |
|---|---|---|
| `menu.mp3` | **"Maré Mansa"**: violão de nylon dedilhado, piano, violoncelo e shaker, calma, em Sol maior (84 bpm, 24 compassos, 68,6 s em loop) | Menu e telas fora da mesa |
| `battle-adventure.mp3` | **"Vento em Popa"**: folk de marinheiro com banda acústica, violão, rabeca, bandolim, baixo acústico e percussão de mão, em Ré maior (112 bpm, 32 compassos, 68,6 s em loop) | Partida, faixa "Aventura" (a padrão) |
| `battle-storm.mp3` | **"Mar Bravo"**: aventura em alto-mar, tensa e heroica, violão, rabeca, violoncelo, baixo acústico e tambores, em Ré menor (132 bpm, 48 compassos, 87,3 s em loop) | Partida, faixa "Intensa" |
| `battle-lofi.mp3` | **"Calmaria"**: lofi tranquilo, piano elétrico, baixo acústico, bateria suave e violão de nylon (84 bpm, 24 compassos, 68,6 s em loop) | Partida, faixa "Lofi" |

A faixa da partida (online, contra o bot, espectador e replay) é escolhida em Configurações, "Música da partida".

Descrição enviada ao gerador (a letra foi `[Instrumental]`):

- `menu.mp3`: "Instrumental calm seaside acoustic, fingerpicked nylon guitar, soft felt piano, warm cello,
  light shaker, gentle and nostalgic, G major, 84 bpm, relaxed steady feel, no vocals"
- `battle-adventure.mp3`: "Instrumental seafaring folk, live acoustic band, fingerpicked guitar, fiddle lead,
  mandolin, upright bass, hand percussion, bright and hopeful, D major, 112 bpm, steady energy, no vocals"
- `battle-storm.mp3`: "Instrumental high-seas adventure, driving acoustic guitar, bold fiddle and cello melody,
  bodhran and tom drums, upright bass, heroic and tense, D minor, 132 bpm, steady energy, no vocals"
- `battle-lofi.mp3`: "Instrumental lo-fi hip hop, mellow Rhodes piano chords, warm upright bass, soft dusty drums,
  gentle nylon guitar melody, cozy and relaxed, A minor, 84 bpm, steady, no vocals"

Cada geração dura de 2,5 a 3 minutos; o loop é um trecho dela, escolhido e cortado assim (`M` é a pasta `music/`):

```bash
python3 scripts/audio/loop.py achar  menu-gerada.mp3 55 100 8
python3 scripts/audio/loop.py cortar menu-gerada.mp3      $M/menu.mp3             67.199 96  84  -16
python3 scripts/audio/loop.py cortar adventure-gerada.mp3 $M/battle-adventure.mp3 80.689 128 112 -15.5
python3 scripts/audio/loop.py cortar storm-gerada.mp3     $M/battle-storm.mp3     54.242 192 132 -15.5
python3 scripts/audio/loop.py cortar lofi-gerada.mp3      $M/battle-lofi.mp3      57.911 96  84  -16
```

### Vinhetas

`win.mp3`, `lose.mp3` e `draw.mp3` (vitória, derrota e empate) são composições originais, escritas em MIDI
por `scripts/audio/compose.py` e renderizadas com FluidSynth e o soundfont FluidR3 GM (MIT). Licença: a
mesma do projeto.

## Efeitos (`sfx/`)

Convertidos para MP3 mono por `scripts/audio/sfx.py` (aparados, normalizados, até 13 KB cada).

| Efeito | Arquivos de origem | Pack |
|---|---|---|
| `draw-*` | card-slide-1…4 | Kenney, Casino Audio |
| `shuffle` | card-shuffle | Kenney, Casino Audio |
| `play-*` | card-place-1…4 | Kenney, Casino Audio |
| `don-*` | chip-lay-1…3 | Kenney, Casino Audio |
| `don-pick-*` | chips-stack-1…4 | Kenney, Casino Audio |
| `attack-*` | card-shove-1…4 | Kenney, Casino Audio |
| `counter-*` | card-fan-1…2 | Kenney, Casino Audio |
| `dice-shake-*` | dice-shake-1…3 | Kenney, Casino Audio |
| `dice-throw-*` | dice-throw-1…3 | Kenney, Casino Audio |
| `block-*` | impactPlate_medium_000…002 | Kenney, Impact Sounds |
| `hit-*` | impactPunch_heavy_000…003 | Kenney, Impact Sounds |
| `ko-*` | impactMining_000…002 | Kenney, Impact Sounds |
| `ability-*` | glass_001…003 | Kenney, Interface Sounds |
| `trigger-*` | confirmation_001…002 | Kenney, Interface Sounds |
| `chat-*` | pluck_001…002 | Kenney, Interface Sounds |
| `turn` | Passturn.wav | "Card Game Sounds" (HaelDB / Cockatrice), OpenGameArt |

- Kenney (Kenney Vleugels, https://kenney.nl): Casino Audio 1.1, Impact Sounds, Interface Sounds.
  Licença Creative Commons Zero (CC0), https://creativecommons.org/publicdomain/zero/1.0/
- "Card Game Sounds", https://opengameart.org/content/card-game-sounds, CC0.
