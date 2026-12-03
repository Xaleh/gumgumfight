// Gera os Reels (MP4 1080x1920, 30 fps) a partir de cenas em HTML com animações CSS.
//   node marketing/instagram/src/reel.mjs            → todos
//   node marketing/instagram/src/reel.mjs reel-02    → só os que têm "reel-02" no nome
// Cada quadro é desenhado no Chromium (as animações são avançadas à mão, então o vídeo sai
// liso em qualquer máquina) e o ffmpeg junta tudo. Os trechos de partida vêm de
// src/clips/ (partida.mp4 é gravado com record.mjs; a pasta não vai para o git).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const SRC = dirname(fileURLToPath(import.meta.url));
const KIT = join(SRC, '..');
const ICONS = JSON.parse(readFileSync(join(SRC, 'icons.json'), 'utf8'));
const FPS = 30;
const URL_TEXT = 'gumgumfight.app';

const icon = (name) => `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
/** Anima a entrada de um bloco: `pop` (salta) ou `up` (sobe), começando em `d` segundos. */
const a = (kind, d, html, style = '') => `<div class="a-${kind}" style="--d:${d}s;${style}">${html}</div>`;

/** Cena com título em cima e o celular embaixo; a tela do celular é um clipe ou uma rolagem. */
function phoneScene({ dur, eyebrow, title, lead, clip, pan, deep = true }) {
  const screen = pan
    ? `<img class="pan" src="shots/${pan.img}" style="--from:${pan.from}px;--to:${pan.to}px;animation-duration:${dur}s" alt="">`
    : '<img data-clip alt="">';
  return {
    dur,
    clip: clip && { start: clip, width: 720 },
    cls: `${deep ? 'deep ' : ''}burst spin`,
    html: `<div class="layer col center" style="padding:250px 70px 0;gap:18px">
      ${a('up', 0.05, `<div class="eyebrow">${eyebrow}</div>`)}
      ${a('pop', 0.12, `<div class="h h3">${title}</div>`)}
      ${a('up', 0.3, `<div class="lead sm" style="max-width:900px">${lead}</div>`)}
      ${a('pop', 0.2, `<div class="phone" style="--pw:640px;--rot:-2deg"><div>${screen}</div></div>`, 'margin-top:34px')}
    </div>`,
  };
}

function modeScene({ color, ico, tag, title, lead }) {
  return {
    dur: 2.3,
    cls: 'deep burst spin',
    html: `<div class="layer col" style="padding:0 70px 180px;justify-content:center">
      ${a('pop', 0.02, `<div class="mode col" style="--c:${color};gap:30px">
        <div class="ico">${icon(ico)}</div>
        <div class="tag" style="margin-top:10px">${tag}</div>
        <div class="h h2" style="margin-top:-6px">${title}</div>
        <div class="lead" style="margin-top:8px">${lead}</div>
      </div>`)}
    </div>`,
  };
}

const intro = (eyebrow, title, dur = 2.5) => ({
  dur,
  cls: 'burst spin vignette',
  html: `<div class="layer col center" style="--by:42%;padding:0 70px 160px;justify-content:center;gap:0">
    ${a('pop', 0.05, `<img src="mark.svg" style="height:520px;filter:drop-shadow(14px 18px 0 #1f0904)" alt="">`)}
    ${a('up', 0.45, `<div class="eyebrow" style="font-size:38px">${eyebrow}</div>`, 'margin-top:60px')}
    ${a('pop', 0.6, `<div class="h h1">${title}</div>`, 'margin-top:26px')}
  </div>`,
});

const outro = (dur = 3.2) => ({
  dur,
  cls: 'burst spin vignette',
  html: `<div class="layer col center" style="--by:44%;padding:0 70px 200px;justify-content:center;gap:44px">
    ${a('pop', 0.05, `<div class="h h1 y">Bora<br>jogar?</div>`)}
    ${a('up', 0.4, `<div class="lead" style="max-width:820px">No navegador, de graça,<br>no celular ou no PC.</div>`)}
    ${a('pop', 0.65, `<div class="btn">${URL_TEXT}</div>`)}
    ${a('up', 0.95, `<div class="chip">Link na bio</div>`)}
    ${a('up', 1.1, `<img src="logo.svg" style="height:92px;margin-top:40px" alt="">`)}
  </div>`,
});

/** Trecho de partida em tela cheia, com uma legenda no topo. */
const fullClip = (start, dur, caption) => ({
  dur,
  clip: { start, width: 1080 },
  cls: 'deep',
  html: `<img data-clip class="full" alt=""><div class="scrim"></div>
    <div class="layer col" style="padding:255px 60px 0;gap:20px;align-items:flex-start">
      ${a('up', 0.05, `<img src="logo.svg" style="height:84px" alt="">`)}
      ${caption ? a('pop', 0.2, `<div class="h h4 y">${caption}</div>`, 'margin-top:8px') : ''}
    </div>`,
});


// ------------------------------------------------ série "Mihawk aprende a jogar"
// Vídeos de apoio para intercalar com as gravações do cosplay: telas do app sem texto por cima,
// cartelas e encerramentos. Os roteiros estão em mihawk/README.md.
const MIHAWK = 'mihawk.mp4';
/** Trecho de partida limpo, em tela cheia. */
const raw = (start, dur, file = MIHAWK) => ({ dur, clip: { file, start, width: 1080 }, cls: 'deep', html: '<img data-clip class="full" alt="">' });
/** Captura de tela alta, rolando de `from` a `to` (px). */
const scroll = (img, from, to, dur) => ({ dur, cls: 'deep', html: `<img class="scroll" src="shots/${img}" style="--from:${from}px;--to:${to}px;animation-duration:${dur}s" alt="">` });
/** Captura de tela parada (1080x1920), aproximando `to` vezes no ponto (cx, cy) e levando-o para o centro do quadro. */
function zoom(img, dur, to, cx = 540, cy = 960) {
  // O deslocamento é limitado para a imagem nunca descobrir as bordas do quadro.
  const shift = (center, size) => Math.min(center * (to - 1), Math.max((size - center) * (1 - to), size / 2 - center));
  const style = `--zt:${to};--tx:${shift(cx, 1080).toFixed(1)}px;--ty:${shift(cy, 1920).toFixed(1)}px;transform-origin:${cx}px ${cy}px;animation-duration:${dur}s`;
  return { dur, cls: 'deep', html: `<img class="zoom" src="shots/${img}" style="${style}" alt="">` };
}
const timeCard = (text) => ({
  dur: 2,
  cls: 'deep',
  html: `<div class="layer col center" style="justify-content:center;padding:0 70px 200px">${a('up', 0.08, `<div class="h h2" style="font-size:150px">${text}</div>`)}</div>`,
});
const episodeEnd = (n, title, next) => ({
  dur: 3,
  cls: 'deep burst spin vignette',
  html: `<div class="layer col center" style="--by:44%;padding:0 70px 230px;justify-content:center;gap:30px">
    ${a('up', 0.05, `<div class="eyebrow" style="font-size:38px">Mihawk aprende a jogar</div>`)}
    ${a('pop', 0.15, `<div class="h h1 y">Ep. ${n}</div>`)}
    ${a('up', 0.35, `<div class="lead" style="font-size:56px">${title}</div>`)}
    ${a('up', 0.7, `<div class="chip" style="font-size:36px">${next}</div>`, 'margin-top:24px')}
    ${a('pop', 0.9, `<div class="btn" style="font-size:58px">${URL_TEXT}</div>`, 'margin-top:14px')}
    ${a('up', 1.1, `<img src="logo.svg" style="height:84px;margin-top:34px" alt="">`)}
  </div>`,
});
const LEAGUES = [['Yonkou', '฿ 250.001+'], ['Shichibukai', '฿ 100.001+'], ['Supernova', '฿ 50.001+'], ['Novo Mundo', '฿ 20.001+'], ['Paradise', '฿ 5.001+'], ['East Blue', '฿ 0']];
const leagues = () => ({
  dur: 4.5,
  cls: 'deep burst spin',
  html: `<div class="layer col" style="--by:50%;padding:260px 80px 0;gap:26px">
    ${a('up', 0.05, `<div class="eyebrow" style="font-size:36px">Ranqueada</div>`)}
    ${a('pop', 0.12, `<div class="h h3">As <em>seis ligas</em></div>`)}
    <div class="ladder big" style="margin-top:34px">
      ${LEAGUES.map(([name, bounty], i) => a('up', 0.4 + (LEAGUES.length - 1 - i) * 0.32, `<div class="${name === 'Shichibukai' ? 'top' : name === 'East Blue' ? 'here' : ''}">${name}${name === 'East Blue' ? ' <i>você está aqui</i>' : ''}${name === 'Shichibukai' ? ' <i>o antigo título</i>' : ''} <span>${bounty}</span></div>`)).join('')}
    </div>
  </div>`,
});

// ------------------------------------------------------- novos modos de jogo
// Gravações em src/clips/modos-*.mp4, feitas com record-modos.mjs.
const TEAL = '#35c9b6';
/** Amostra sem texto: um trecho da gravação cortado direto pelo ffmpeg (sem passar pelo navegador). */
const sample = (file, start, dur) => ({ cut: { file: `modos-${file}.mp4`, start, dur } });
/** Título em cima e o celular grande com um trecho da gravação. `link` põe o botão do link (stories). */
function showcase({ dur, eyebrow, title, lead, file, start, link = false, color = TEAL, prefix = 'modos', speed = 1 }) {
  return {
    dur,
    clip: { file: `${prefix}-${file}.mp4`, start, width: 720, speed },
    cls: 'deep burst spin',
    html: `<div class="layer col center" style="padding:${link ? 262 : 238}px 60px 0;gap:14px">
      ${a('up', 0.04, `<div class="eyebrow" style="color:${color}">${eyebrow}</div>`)}
      ${a('pop', 0.1, `<div class="h h3">${title}</div>`)}
      ${a('up', 0.26, `<div class="lead sm" style="max-width:940px">${lead}</div>`)}
      ${a('pop', 0.16, `<div class="phone" style="--pw:${link ? 640 : 720}px;--rot:0deg"><div><img data-clip alt=""></div></div>`, 'margin-top:26px')}
    </div>
    ${link ? `<div class="layer col center" style="top:auto;bottom:350px;z-index:6;gap:18px">${a('up', 0.7, '<span class="swipe">toque no link ↓</span>')}${a('pop', 0.85, `<div class="btn" style="font-size:58px">${URL_TEXT}</div>`)}</div>` : ''}`,
  };
}
const story = (opts) => showcase({ ...opts, link: true });

// ------------------------------------------------------------ modo espectador
// Gravações da tela do computador (1920x1080) em src/clips/espectador-*.mp4.
/** Título em cima e uma tela de computador com um trecho da gravação. `speed` acelera o trecho. */
function desk({ dur, eyebrow, title, lead, file, start, speed = 1, chips = [], prefix = 'espectador' }) {
  return {
    dur,
    clip: { file: `${prefix}-${file}.mp4`, start, width: 1000, speed },
    cls: 'deep burst spin',
    html: `<div class="layer col center" style="padding:250px 40px 0;gap:14px">
      ${a('up', 0.04, `<div class="eyebrow">${eyebrow}</div>`)}
      ${a('pop', 0.1, `<div class="h h3">${title}</div>`)}
      ${lead ? a('up', 0.26, `<div class="lead sm" style="max-width:940px">${lead}</div>`) : ''}
      ${a('pop', 0.16, `<div class="monitor" style="--mw:1000px"><div class="scr"><img data-clip alt=""></div></div>`, 'margin-top:60px')}
      ${chips.length ? a('up', 0.5, `<div class="chips" style="justify-content:center;margin-top:30px">${chips.map((c) => `<span class="chip">${c}</span>`).join('')}</div>`) : ''}
    </div>`,
  };
}
/** Título em cima e o celular com uma captura parada (aproximando devagar). */
function mobileStill({ dur, eyebrow, title, lead, img, top = '0' }) {
  return {
    dur,
    cls: 'burst spin',
    html: `<div class="layer col center" style="padding:250px 60px 0;gap:14px">
      ${a('up', 0.04, `<div class="eyebrow">${eyebrow}</div>`)}
      ${a('pop', 0.1, `<div class="h h3">${title}</div>`)}
      ${a('up', 0.26, `<div class="lead sm" style="max-width:940px">${lead}</div>`)}
      ${a('pop', 0.16, `<div class="phone" style="--pw:600px;--rot:-2deg"><div><img class="slowzoom" src="shots/${img}" style="top:${top};animation-duration:${dur}s" alt=""></div></div>`, 'margin-top:34px')}
    </div>`,
  };
}

const BLUE = '#6aa9ff';
/** `showcase` com as gravações das funcionalidades (src/clips/func-*.mp4). */
const fx = (opts) => showcase({ prefix: 'func', ...opts });

const reels = {
  'reel-01-apresentacao': [
    intro('One Piece Card Game', 'Direto do<br><em>navegador</em>'),
    phoneScene({ dur: 4, eyebrow: 'Treino', title: 'Treine contra o <em>bot</em>', lead: 'Qualquer deck, sem fila e sem pressa.', clip: 54.4 }),
    phoneScene({ dur: 3.8, eyebrow: 'Online', title: 'Jogue <em>online</em>', lead: 'Casual, ranqueada ou sala privada com os amigos.', pan: { img: 'pan-modos.jpg', from: 0, to: -1250 }, deep: false }),
    phoneScene({ dur: 3.6, eyebrow: 'Decks', title: 'Monte <em>seus decks</em>', lead: 'Mais de 3.000 cartas e decks prontos.', pan: { img: 'pan-decks.jpg', from: -180, to: -1150 } }),
    phoneScene({ dur: 3.6, eyebrow: 'Nunca jogou?', title: 'Aprenda em <em>14 lições</em>', lead: 'Na mesa de verdade, sem login.', pan: { img: 'pan-aprender.jpg', from: 0, to: -900 }, deep: false }),
    outro(3.4),
  ],
  'reel-02-partida': [
    fullClip(47.2, 3.1, 'Seu turno!'),
    fullClip(54.3, 4.3, 'Ataque, counter...'),
    fullClip(68.4, 4.8, '...e vida a menos'),
    outro(3.0),
  ],
  'reel-03-modos-de-jogo': [
    intro('Escolha seu modo', '<em>5 jeitos</em><br>de jogar', 2.2),
    modeScene({ color: '#e0523f', ico: 'trophy', tag: 'Competitivo', title: 'Ranqueada', lead: 'Vale bounty. De East Blue até Yonkou.' }),
    modeScene({ color: '#2fae78', ico: 'swords', tag: 'Casual', title: 'Partida rápida', lead: 'Sem bounty em jogo. Ideal para testar um deck novo.' }),
    modeScene({ color: '#4d8fe0', ico: 'key', tag: 'Com amigos', title: 'Sala privada', lead: 'Crie uma sala e mande o código.' }),
    modeScene({ color: '#a765c9', ico: 'bot', tag: 'Treino', title: 'Contra o bot', lead: 'Qualquer deck, sem fila e sem pressa.' }),
    modeScene({ color: '#e6bb1e', ico: 'crown', tag: 'Eventos', title: 'Torneios', lead: 'Suíço, mata-mata e melhor de 3 ou de 5.' }),
    outro(3.0),
  ],
  'mihawk/videos/insert-banido': [{
    dur: 2.5,
    cls: 'deep burst spin vignette',
    html: `<div class="layer col center" style="--by:46%;justify-content:center;padding:0 80px 220px">
      ${a('pop', 0.04, `<div class="notice"><div class="k">Lista de banidas</div><div class="t">Líder<br>Dracule Mihawk</div><div class="s">OP14-020 · todos os formatos<br>desde 12/10/2026</div></div>`)}
      ${a('stamp', 0.75, `<div class="stamp">Banido</div>`, 'position:absolute;left:0;right:0;top:985px;display:flex;justify-content:center')}
    </div>`,
  }],
  'mihawk/videos/app-01-abrindo': [scroll('mihawk-pan-inicio.jpg', 0, -700, 4)],
  'mihawk/videos/app-02-deck-do-buggy': [zoom('mihawk-deck-buggy.jpg', 3.5, 1.08, 540, 690)],
  'mihawk/videos/app-03-carta-crocodile-e-mihawk': [zoom('mihawk-deck.jpg', 4, 2.3, 666, 1322)],
  'mihawk/videos/app-04-tutorial': [scroll('pan-aprender.jpg', 0, -760, 2.8), zoom('mihawk-licao1.jpg', 2.6, 1.08, 540, 230)],
  'mihawk/videos/app-05-bot-facil': [zoom('mihawk-bot.jpg', 3.5, 1.09, 540, 800)],
  'mihawk/videos/app-06-partida-inicio': [raw(0.4, 6)],
  'mihawk/videos/app-07-partida-ataques': [raw(35.4, 7.2)],
  'mihawk/videos/app-08-partida-zoro': [raw(30.6, 4.8)],
  'mihawk/videos/app-09-partida-fim': [raw(180.3, 5.5), zoom('mihawk-resultado.jpg', 2.6, 1.06, 540, 420)],
  'mihawk/videos/app-10-cartaz-east-blue': [zoom('mihawk-cartaz.jpg', 4, 1.9, 290, 400)],
  'mihawk/videos/app-11-sala-privada': [zoom('mihawk-sala.jpg', 4, 1.09, 540, 700)],
  'mihawk/videos/insert-57-minutos-depois': [timeCard('57 minutos<br><em>depois…</em>')],
  'mihawk/videos/insert-algum-tempo-depois': [timeCard('Algum tempo<br><em>depois…</em>')],
  'mihawk/videos/insert-ligas': [leagues()],
  'mihawk/videos/fim-ep1': [episodeEnd(1, 'Banido', 'No próximo: o tutorial')],
  'mihawk/videos/fim-ep2': [episodeEnd(2, 'O aluno', 'No próximo: Mihawk joga de Buggy')],
  'mihawk/videos/fim-ep3': [episodeEnd(3, 'Ordens do palhaço', 'No próximo: a ranqueada')],
  'mihawk/videos/fim-ep4': [episodeEnd(4, 'Shichibukai no East Blue', 'No próximo: o desafio')],
  'mihawk/videos/fim-ep5': [episodeEnd(5, 'Um oponente digno', 'Aprenda você também')],
  'mihawk/videos/fim-desafie-o-mihawk': [{
    dur: 3.5,
    cls: 'burst spin vignette',
    html: `<div class="layer col center" style="--by:44%;padding:0 70px 230px;justify-content:center;gap:36px">
      ${a('up', 0.05, `<div class="eyebrow" style="font-size:38px">Procura-se um oponente digno</div>`)}
      ${a('pop', 0.15, `<div class="h h1">Desafie<br>o <em>Mihawk</em></div>`)}
      ${a('up', 0.5, `<div class="lead" style="max-width:860px">Sala privada no GumGum Fight.<br>O código sai nos stories.</div>`)}
      ${a('pop', 0.85, `<div class="btn" style="font-size:58px">${URL_TEXT}</div>`, 'margin-top:14px')}
      ${a('up', 1.1, `<img src="logo.svg" style="height:84px;margin-top:34px" alt="">`)}
    </div>`,
  }],
  // Amostras sem texto, para montar posts, stories e Reels à mão.
  'novos-modos/amostras/selado-01-colecoes': sample('selado', 0.3, 5.5),
  'novos-modos/amostras/selado-02-abrindo-o-booster': sample('selado', 6.2, 10),
  'novos-modos/amostras/selado-03-abrindo-os-outros': sample('selado', 17.6, 10.4),
  'novos-modos/amostras/selado-04-montando-o-deck': sample('selado-deck', 1, 12.3),
  'novos-modos/amostras/selado-05-partida': sample('selado-deck', 13.6, 14),
  'novos-modos/amostras/pack-rush-01-colecoes': sample('packrush', 0.4, 9),
  'novos-modos/amostras/pack-rush-02-abrindo-o-booster': sample('packrush', 9.8, 9.8),
  'novos-modos/amostras/pack-rush-03-abrindo-os-outros': sample('packrush', 20, 10.5),
  'novos-modos/amostras/draft-01-criando-o-pod': sample('draft', 0.3, 7.7),
  'novos-modos/amostras/draft-02-escolhas': sample('draft', 8, 13.5),
  'novos-modos/amostras/draft-03-suas-escolhas': sample('draft', 21.5, 3.7),
  'novos-modos/amostras/draft-04-montando-o-deck': sample('draft-fim', 0.2, 8.6),
  'novos-modos/amostras/cubo-01-a-lista': sample('cubo', 0.3, 10.7),
  'novos-modos/amostras/cubo-02-escolhas': sample('cubo', 11.2, 11),
  'novos-modos/amostras/all-blue-01-formato-e-decks': sample('allblue', 0.3, 9.2),
  'novos-modos/amostras/all-blue-02-partida': sample('allblue', 11.3, 15.7),

  'novos-modos/reels/reel-novos-modos': [
    intro('Novidade no GumGum Fight', '5 modos<br><em>novos</em>', 2.2),
    showcase({ dur: 4.2, eyebrow: 'Limitado', title: '<em>Selado</em>', lead: 'Abra 6 boosters e monte um deck de 40.', file: 'selado', start: 7.5 }),
    showcase({ dur: 3.8, eyebrow: 'Limitado', title: 'Pack <em>Rush</em>', lead: 'Seis boosters sorteados entre várias coleções.', file: 'packrush', start: 11.4 }),
    showcase({ dur: 4, eyebrow: 'Pod de 8', title: '<em>Draft</em>', lead: 'Pegue 1 carta e passe o resto.', file: 'draft', start: 9.2 }),
    showcase({ dur: 3.8, eyebrow: 'Draft', title: 'Draft <em>Cubo</em>', lead: 'As 420 cartas mais usadas, uma de cada.', file: 'cubo', start: 12.9 }),
    showcase({ dur: 3.8, eyebrow: 'Formato da comunidade', title: 'All <em>Blue</em>', lead: 'Só C, UC, R e promo. O Líder é livre.', file: 'allblue', start: 5.6, color: '#6aa9ff' }),
    outro(3.2),
  ],
  'novos-modos/reels/reel-selado': [
    showcase({ dur: 6.8, eyebrow: 'Novo modo: Selado', title: 'Abra <em>6 boosters</em>', lead: 'Escolha a coleção e abra na hora.', file: 'selado', start: 7.3 }),
    showcase({ dur: 3.4, eyebrow: 'Novo modo: Selado', title: 'Vire <em>as cartas</em>', lead: 'Uma a uma, ou todas de uma vez.', file: 'selado', start: 13.3 }),
    showcase({ dur: 4.4, eyebrow: 'Novo modo: Selado', title: 'Monte um <em>deck de 40</em>', lead: 'Qualquer cor, com qualquer Líder.', file: 'selado-deck', start: 5.3 }),
    showcase({ dur: 4.6, eyebrow: 'Novo modo: Selado', title: 'E <em>jogue</em>', lead: 'Contra o bot ou numa sala privada.', file: 'selado-deck', start: 22.6 }),
    outro(3.2),
  ],
  'novos-modos/reels/reel-pack-rush': [
    showcase({ dur: 5, eyebrow: 'Novo modo: Pack Rush', title: 'Misture <em>as coleções</em>', lead: 'Escolha de 2 a 12 coleções.', file: 'packrush', start: 2.7 }),
    showcase({ dur: 8.6, eyebrow: 'Novo modo: Pack Rush', title: 'Cada booster, <em>um sorteio</em>', lead: 'Você só descobre a coleção quando abre.', file: 'packrush', start: 10.4 }),
    outro(3),
  ],
  'novos-modos/reels/reel-draft': [
    showcase({ dur: 4.6, eyebrow: 'Novo modo: Draft', title: 'Pod <em>de 8</em>', lead: 'Chame os amigos: os lugares vazios viram bots.', file: 'draft', start: 4.3 }),
    showcase({ dur: 8.4, eyebrow: 'Novo modo: Draft', title: 'Pegue 1, <em>passe o resto</em>', lead: '4 boosters por jogador: 48 escolhas.', file: 'draft', start: 8.3 }),
    showcase({ dur: 4.6, eyebrow: 'Novo modo: Draft', title: 'Monte <em>e jogue</em>', lead: 'As escolhas viram um deck de 40.', file: 'draft-fim', start: 3.6 }),
    outro(3),
  ],
  'novos-modos/reels/reel-draft-cubo': [
    showcase({ dur: 5.4, eyebrow: 'Novo modo: Draft Cubo', title: 'Cubo <em>GumGum</em>', lead: 'As 420 cartas mais usadas, uma cópia de cada.', file: 'cubo', start: 3.4 }),
    showcase({ dur: 8.4, eyebrow: 'Novo modo: Draft Cubo', title: 'Nada <em>se repete</em>', lead: 'E no Cubo vale qualquer Líder do jogo.', file: 'cubo', start: 12.6 }),
    outro(3),
  ],
  'novos-modos/reels/reel-all-blue': [
    showcase({ dur: 3.2, eyebrow: 'Novo formato', title: 'All <em>Blue</em>', lead: 'Só C, UC, R e promo. SR e SEC ficam de fora.', file: 'allblue', start: 3, color: '#6aa9ff' }),
    showcase({ dur: 3.8, eyebrow: 'Novo formato', title: 'Líder <em>livre</em>', lead: 'E seis decks prontos para começar.', file: 'allblue', start: 6.2, color: '#6aa9ff' }),
    showcase({ dur: 6, eyebrow: 'Novo formato', title: 'Deck barato, <em>jogo de verdade</em>', lead: 'Fila casual, sala privada, bot e torneios.', file: 'allblue', start: 21, color: '#6aa9ff' }),
    outro(3),
  ],

  // Stories em vídeo: o modo em poucos segundos, com o botão do link.
  'novos-modos/stories/story-selado': [story({ dur: 8, eyebrow: 'Novo modo', title: '<em>Selado</em>', lead: 'Abra 6 boosters, monte um deck de 40 e jogue.', file: 'selado', start: 7.3 })],
  'novos-modos/stories/story-pack-rush': [story({ dur: 8, eyebrow: 'Novo modo', title: 'Pack <em>Rush</em>', lead: 'Seis boosters sorteados entre as coleções que você escolher.', file: 'packrush', start: 10.6 })],
  'novos-modos/stories/story-draft': [story({ dur: 8, eyebrow: 'Novo modo', title: '<em>Draft</em>', lead: 'Pod de 8. Pegue 1 carta e passe o resto.', file: 'draft', start: 8.3 })],
  'novos-modos/stories/story-draft-cubo': [story({ dur: 8, eyebrow: 'Novo modo', title: 'Draft <em>Cubo</em>', lead: 'As 420 cartas mais usadas, uma cópia de cada.', file: 'cubo', start: 12.6 })],
  'novos-modos/stories/story-all-blue': [story({ dur: 7.5, eyebrow: 'Novo formato', title: 'All <em>Blue</em>', lead: 'Só C, UC, R e promo. O Líder é livre.', file: 'allblue', start: 5.6, color: '#6aa9ff' })],
  // Story animado de chamada: o mesmo do teaser-novidades.jpg, com o brilho pulsando.
  'novos-modos/stories/teaser-novidades': [{
    dur: 7,
    cls: 'deep burst spin vignette',
    html: `<div class="layer col center" style="--by:28%;padding:240px 70px 0;gap:0">
      ${a('pop', 0.05, `<div class="mystery pulse">${['RUSH', 'DRAFT', 'CUBE'].map((b, i) => `<div class="mp mp${i}"><img src="boosters/${b}.webp" alt=""><span class="bob" style="--bd:${i * 0.35}s">?</span></div>`).join('')}</div>`)}
      ${a('up', 0.55, '<div class="eyebrow" style="font-size:40px">Vem aí</div>', 'margin-top:48px')}
      ${a('pop', 0.75, '<div class="h h2" style="font-size:126px">Preparados<br>para as <em>novidades</em><br>do GumGum Fight?</div>', 'margin-top:26px')}
      ${a('up', 1.3, '<div class="chip" style="font-size:34px">Fique de olho nos próximos stories</div>', 'margin-top:50px')}
      ${a('up', 1.5, '<img src="logo.svg" style="height:90px" alt="">', 'margin-top:44px')}
    </div>`,
  }],
  'espectador/reels/reel-maos': [
    intro('Modo espectador', 'Quem vê<br>as <em>mãos</em>?', 2.4),
    desk({ dur: 3.6, eyebrow: 'Sem liberar', title: 'Só a <em>mesa</em>', lead: 'Quem assiste vê o campo, mas não as mãos.', file: 'mesa', start: 3.4 }),
    mobileStill({ dur: 3.8, eyebrow: 'Sala privada', title: 'Quem cria <em>decide</em>', lead: 'Marque "Liberar as mãos para transmissão".', img: 'espectador-celular-sala.jpg', top: '-80px' }),
    mobileStill({ dur: 3.2, eyebrow: 'Na mesa', title: 'Os dois <em>sabem</em>', lead: 'O aviso "Mãos liberadas" fica na tela de quem joga.', img: 'espectador-celular-mesa.jpg' }),
    desk({ dur: 7, eyebrow: 'Liberou', title: 'As duas <em>mãos</em>', lead: 'Para quem transmite, com pelo menos 1 min de atraso.', file: 'maos', start: 1.6, chips: ['Ninguém espia pela live'] }),
    desk({ dur: 5.5, eyebrow: 'Modo transmissão', title: 'Direto <em>para o OBS</em>', lead: 'Um link para a sua live, com a carta jogada em destaque.', file: 'obs', start: 3 }),
    outro(3),
  ],
  'espectador/reels/reel-do-seu-jeito': [
    intro('Modo espectador', 'Assista<br><em>do seu jeito</em>', 2.2),
    desk({ dur: 7, eyebrow: 'Playmat', title: 'Escolha <em>a cor</em>', lead: 'Azul, vermelho, verde ou branco.', file: 'mesa', start: 24.4, speed: 2 }),
    desk({ dur: 6, eyebrow: 'Layout', title: 'Lateral <em>ou em pé</em>', lead: 'Como na câmera de cima, ou como no celular.', file: 'mesa', start: 40.9, speed: 1.6 }),
    desk({ dur: 7, eyebrow: 'Chat', title: 'Liga <em>e desliga</em>', lead: 'As mensagens dos jogadores somem só para você.', file: 'mesa', start: 15, chips: ['Olá! 👋', 'Boa partida! 🤝'] }),
    desk({ dur: 4.2, eyebrow: 'Cartas', title: 'Toque <em>para ler</em>', lead: 'Qualquer carta à vista abre com o efeito.', file: 'mesa', start: 53.7 }),
    outro(3),
  ],
  // Amigos: gravações em src/clips/amigos-*.mp4 (pedido do Jinbe, aceite e convite da Nami, Usopp recebendo).
  'amigos/reels/reel-jogue-com-os-amigos': [
    intro('Novidade no GumGum Fight', 'Jogue com<br>os <em>amigos</em>', 2.2),
    showcase({ dur: 5.4, eyebrow: 'Passo 1', title: 'Digite o <em>código</em>', lead: 'Cada conta tem um código de amigo de 8 letras.', prefix: 'amigos', file: 'pedido', start: 2.6 }),
    showcase({ dur: 4.2, eyebrow: 'Passo 2', title: 'Aceite <em>o pedido</em>', lead: 'Um toque e vocês são amigos.', prefix: 'amigos', file: 'convite', start: 2.4 }),
    showcase({ dur: 4.6, eyebrow: 'Na lista', title: 'Quem está <em>online</em>', lead: 'Jogando, online ou offline, com foto e recompensa.', prefix: 'amigos', file: 'convite', start: 10.6 }),
    showcase({ dur: 4.2, eyebrow: 'Passo 3', title: 'Convide <em>e escolha</em>', lead: 'Standard, Extra Grand Battle, All Blue ou Livre.', prefix: 'amigos', file: 'convite', start: 12.9 }),
    showcase({ dur: 5, eyebrow: 'Do outro lado', title: 'Um toque <em>e jogo</em>', lead: 'O convite chega na hora. É tocar em Entrar.', prefix: 'amigos', file: 'recebe', start: 1.2 }),
    outro(3),
  ],
  'amigos/reels/reel-convite-chegou': [
    showcase({ dur: 6, eyebrow: 'Convite de amigo', title: 'Bora uma <em>partida?</em>', lead: 'Seu amigo chama, você toca em Entrar e a partida começa.', prefix: 'amigos', file: 'recebe', start: 0.8 }),
    outro(3),
  ],
  'amigos/stories/story-convite': [story({ dur: 7, eyebrow: 'Amigos', title: 'Chama <em>a galera</em>', lead: 'Adicione pelo código e convide para uma partida.', prefix: 'amigos', file: 'convite', start: 11.4 })],
  // Funcionalidades: gravações em src/clips/func-*.mp4 (desafio do dia, bandos, All Blue, Yonko, replay e sandbox).
  'funcionalidades/desafio-do-dia/reels/reel-desafio-do-dia': [
    intro('Desafio do dia', 'Um puzzle<br>por <em>dia</em>', 2.2),
    fx({ dur: 4, eyebrow: 'Todo dia, à meia-noite', title: 'Leia <em>o enunciado</em>', lead: 'Ache o letal, ou sobreviva ao turno.', file: 'desafio', start: 5.7 }),
    fx({ dur: 5, eyebrow: 'Você joga', title: 'Ache <em>a linha</em>', lead: 'Na mesa de verdade, carta por carta.', file: 'desafio', start: 10.6, speed: 2 }),
    fx({ dur: 6, eyebrow: 'Um turno só', title: 'Feche <em>a conta</em>', lead: 'O oponente bloqueia e usa Counter.', file: 'desafio', start: 21.2, speed: 2 }),
    fx({ dur: 4.2, eyebrow: 'Resolvido!', title: 'Entenda <em>por quê</em>', lead: 'Depois de resolver, o app explica a linha certa.', file: 'desafio', start: 34.3 }),
    outro(3),
  ],
  'funcionalidades/desafio-do-dia/stories/story-desafio-do-dia': [fx({ link: true, dur: 7.5, eyebrow: 'Desafio do dia', title: 'Resolveu <em>o de hoje?</em>', lead: 'Um puzzle novo todo dia, sem login.', file: 'desafio', start: 21.2, speed: 1.6 })],

  'funcionalidades/bandos/reels/reel-bandos': [
    intro('Novidade no GumGum Fight', 'Monte o<br>seu <em>bando</em>', 2.2),
    fx({ dur: 5.6, eyebrow: 'Crie', title: 'Nome, <em>emblema</em> e cor', lead: 'Quem cria vira o capitão.', file: 'bando-criar', start: 2.6 }),
    fx({ dur: 3.2, eyebrow: 'Pronto', title: 'Você é o <em>capitão</em>', lead: 'Mande o código ou o link do convite.', file: 'bando-criar', start: 10.3 }),
    fx({ dur: 6.4, eyebrow: 'Ou entre num', title: 'Ache o <em>seu bando</em>', lead: 'Pela lista, ou pelo convite do capitão.', file: 'bando-entrar', start: 0.6 }),
    fx({ dur: 5.2, eyebrow: 'Na liga', title: 'Os pontos <em>somam</em>', lead: 'Cada membro pontua para o bando.', file: 'bando-liga', start: 0.3, speed: 1.3 }),
    outro(3),
  ],
  'funcionalidades/bandos/stories/story-bandos': [fx({ link: true, dur: 7, eyebrow: 'Bandos', title: 'Monte o <em>seu bando</em>', lead: 'Junte os amigos e joguem pelo mesmo nome.', file: 'bando-criar', start: 3.4 })],

  'funcionalidades/all-blue/reels/reel-all-blue': [
    intro('Formato da comunidade', 'All<br><em>Blue</em>', 2.2),
    fx({ dur: 3.6, eyebrow: 'O formato', title: 'Sem SR, <em>sem SEC</em>', lead: 'Só valem cartas C, UC, R e promo.', file: 'allblue', start: 0.5, color: BLUE }),
    fx({ dur: 4.6, eyebrow: 'Decks prontos', title: 'Líder <em>livre</em>', lead: 'Seis decks para começar na hora.', file: 'allblue', start: 3.7, color: BLUE }),
    fx({ dur: 4.6, eyebrow: 'No construtor', title: 'Filtro <em>All Blue</em>', lead: 'O catálogo mostra só as cartas que valem.', file: 'allblue-construtor', start: 0.8, color: BLUE }),
    fx({ dur: 6, eyebrow: 'Para jogar', title: 'Bot, fila <em>e salas</em>', lead: 'Fila casual própria, sala privada, treino e torneios.', file: 'allblue', start: 28, speed: 1.4, color: BLUE }),
    outro(3),
  ],
  'funcionalidades/all-blue/stories/story-all-blue': [fx({ link: true, dur: 7.5, eyebrow: 'Formato da comunidade', title: 'All <em>Blue</em>', lead: 'Só C, UC, R e promo. O Líder é livre.', file: 'allblue', start: 4.4, color: BLUE })],

  'funcionalidades/yonko/reels/reel-yonko': [
    intro('Todos contra todos', '<em>Yonko</em><br>mesa de 4', 2.2),
    fx({ dur: 4.6, eyebrow: 'Mesa dos 4 Imperadores', title: 'Cada um <em>por si</em>', lead: 'O último de pé vence.', file: 'yonko-sala', start: 0.4 }),
    desk({ dur: 7, eyebrow: 'Na mesa', title: 'Ataque em <em>qualquer mesa</em>', lead: 'Quatro capitães, cada um com o seu playmat.', prefix: 'func', file: 'yonko-mesa', start: 27.5, speed: 1.5 }),
    desk({ dur: 6, eyebrow: 'Todos contra todos', title: 'Counter é de <em>quem apanha</em>', lead: 'Só quem foi atacado bloqueia e usa Counter.', prefix: 'func', file: 'yonko-mesa', start: 38.5, speed: 1.5 }),
    fx({ dur: 5, eyebrow: 'Para jogar', title: 'Amigos <em>ou bots</em>', lead: 'Mesa online com código, ou contra três bots.', file: 'yonko-sala', start: 4.9 }),
    outro(3),
  ],
  'funcionalidades/yonko/stories/story-yonko': [fx({ link: true, dur: 7, eyebrow: 'Novo modo', title: '<em>Yonko</em>', lead: 'Mesa de 4, cada um por si. O último de pé vence.', file: 'yonko-sala', start: 0.4 })],

  'funcionalidades/replay/reels/reel-replay-e-recorte': [
    intro('Replay', 'Reveja cada<br><em>jogada</em>', 2.2),
    fx({ dur: 4.4, eyebrow: 'Replays', title: 'Abra <em>o arquivo</em>', lead: 'Toda partida vira um replay para baixar.', file: 'replay', start: 3.2 }),
    fx({ dur: 6, eyebrow: 'Do seu jeito', title: 'Passo <em>a passo</em>', lead: 'De 0,25× a 8×, com os cliques de cada jogador.', file: 'replay', start: 9.5, speed: 1.6 }),
    fx({ dur: 6, eyebrow: 'Trecho', title: 'Marque <em>início e fim</em>', lead: 'Escolha a jogada que você quer mostrar.', file: 'replay', start: 22.5, speed: 1.5 }),
    fx({ dur: 6, eyebrow: 'Pronto', title: 'Vídeo <em>ou GIF</em>', lead: 'Vertical, do tamanho dos Reels e dos stories.', file: 'replay-gif', start: 0.4 }),
    outro(3),
  ],
  'funcionalidades/replay/stories/story-recorte': [fx({ link: true, dur: 7.5, eyebrow: 'Replay', title: 'Recorte <em>a sua jogada</em>', lead: 'Vídeo ou GIF, direto do replay.', file: 'replay-gif', start: 0.4 })],

  'funcionalidades/sandbox/reels/reel-sandbox': [
    intro('Sandbox de regras', 'E se eu<br><em>tivesse…?</em>', 2.2),
    fx({ dur: 3.6, eyebrow: 'Mesa livre', title: 'Monte <em>a situação</em>', lead: 'Líder, Personagens, mão, Vida e DON!!.', file: 'sandbox', start: 2 }),
    fx({ dur: 4.4, eyebrow: 'Mesa de um replay', title: 'Escolha <em>o turno</em>', lead: 'A mesa volta para aquele momento da partida.', file: 'sandbox', start: 5.5 }),
    fx({ dur: 5, eyebrow: 'No editor', title: 'Mexa <em>antes de jogar</em>', lead: 'Troque cartas, Vida e DON!! como quiser.', file: 'sandbox', start: 9.8, speed: 1.6 }),
    fx({ dur: 7, eyebrow: 'Os dois lados', title: 'Rejogue <em>diferente</em>', lead: 'A mesa vira para quem tem de agir.', file: 'sandbox', start: 18.2, speed: 1.6 }),
    outro(3),
  ],
  'funcionalidades/sandbox/stories/story-sandbox': [fx({ link: true, dur: 7.5, eyebrow: 'Sandbox de regras', title: 'Rejogue <em>aquele turno</em>', lead: 'Carregue o replay e jogue de novo, do seu jeito.', file: 'sandbox', start: 18.2, speed: 1.5 })],
};



const css = `
html, body { width: 1080px; height: 1920px; overflow: hidden; background: #0b1726; }
.scene { position: absolute; inset: 0; display: none; height: 1920px; }
.scene.on { display: block; }
.scene.burst::before { inset: -60%; }
.spin::before { animation: spin 40s linear both; }
.phone img.pan { animation: pan linear both; top: 0; }
img.full { position: absolute; inset: 0; width: 1080px; height: 1920px; }
.scrim { position: absolute; inset: 0 0 auto 0; height: 640px; background: linear-gradient(#0b1726 0%, rgba(11, 23, 38, 0.88) 45%, transparent 100%); z-index: 1; }
.a-pop { animation: pop 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.25) both; animation-delay: var(--d, 0s); }
.a-up { animation: up 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: var(--d, 0s); }
.pulse::before { animation: glow 1.6s ease-in-out infinite alternate; }
@keyframes glow { from { opacity: 0.45; transform: translate(-50%, -50%) scale(0.88); } to { opacity: 1; transform: translate(-50%, -50%) scale(1.08); } }
.bob { animation: bob 1.2s ease-in-out infinite alternate; animation-delay: var(--bd, 0s); }
@keyframes bob { from { transform: translateY(-14px) rotate(-6deg); } to { transform: translateY(14px) rotate(6deg); } }
.slowzoom { animation: slowzoom linear both; transform-origin: 50% 30%; }
@keyframes slowzoom { from { transform: scale(1); } to { transform: scale(1.06); } }
@keyframes pop { 0% { opacity: 0; transform: scale(0.6) rotate(-6deg); } 100% { opacity: 1; transform: none; } }
/* Cartela "Banido": aviso em papel e carimbo. */
.notice { width: 900px; background: #f6e7c1; border: 10px solid var(--brown); border-radius: 26px; padding: 64px 40px 330px; color: var(--brown); text-align: center; box-shadow: 16px 20px 0 var(--ink); transform: rotate(-3deg); }
.notice .k { font-weight: 900; font-size: 38px; letter-spacing: 8px; text-transform: uppercase; }
.notice .t { font-family: Bangers, sans-serif; font-size: 126px; line-height: 1; margin: 26px 0 30px; white-space: nowrap; }
.notice .s { font-weight: 800; font-size: 40px; line-height: 1.35; }
.stamp { font-family: Bangers, sans-serif; font-size: 190px; line-height: 1; letter-spacing: 8px; color: var(--red); border: 18px solid var(--red); border-radius: 28px; padding: 14px 44px 4px; transform: rotate(-13deg); background: rgba(246, 231, 193, 0.82); text-transform: uppercase; }
.a-stamp { animation: stamp 0.16s cubic-bezier(0.4, 0, 0.9, 0.3) both; animation-delay: var(--d, 0s); }
@keyframes stamp { from { opacity: 0; transform: scale(2.6); } to { opacity: 1; transform: none; } }
@keyframes up { from { opacity: 0; transform: translateY(70px); } to { opacity: 1; transform: none; } }
@keyframes spin { to { transform: rotate(60deg); } }
@keyframes pan { from { transform: translateY(var(--from)); } to { transform: translateY(var(--to)); } }
img.scroll { position: absolute; left: 0; top: 0; width: 1080px; animation: pan cubic-bezier(0.45, 0, 0.55, 1) both; }
img.zoom { position: absolute; inset: 0; width: 1080px; height: 1920px; animation: zoom cubic-bezier(0.3, 0, 0.3, 1) both; }
@keyframes zoom { from { transform: none; } to { transform: translate(var(--tx), var(--ty)) scale(var(--zt)); } }
.ladder.big > div > div { font-size: 54px; padding: 26px 34px; border-radius: 30px; }
.ladder.big > div > div span { font-size: 40px; }
.ladder.big i { font-style: normal; font-weight: 800; font-size: 28px; padding: 6px 16px; border-radius: 999px; background: var(--red); color: var(--cream); margin-left: 10px; vertical-align: middle; }
.ladder.big .top i { background: var(--brown); }
.ladder.big .here { border-color: var(--red); }
`;

const filters = process.argv.slice(2);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });

for (const [name, scenes] of Object.entries(reels)) {
  if (filters.length && !filters.some((f) => name.includes(f))) continue;
  if (!Array.isArray(scenes)) {
    // Amostra: corte direto da gravação, com a taxa limitada para o arquivo não pesar.
    const out = join(KIT, `${name}.mp4`);
    mkdirSync(dirname(out), { recursive: true });
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(scenes.cut.start), '-t', String(scenes.cut.dur), '-i', join(SRC, 'clips', scenes.cut.file), '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '4500k', '-bufsize', '9000k', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', out]);
    console.log(name, 'pronto');
    continue;
  }
  const tmp = mkdtempSync(join(tmpdir(), 'ggf-reel-'));
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="kit.css"><style>${css}</style></head><body>
${scenes.map((s, i) => `<section class="slide story scene ${s.cls}" id="s${i}">${s.html}</section>`).join('\n')}</body></html>`;
  const file = join(SRC, `.reel-${name.replace(/\//g, '-')}.html`);
  writeFileSync(file, html);
  await tab.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
  await tab.evaluate(() => document.fonts.ready);
  let n = 0;
  for (const [i, scene] of scenes.entries()) {
    const frames = Math.round(scene.dur * FPS);
    let clipFrames = [];
    if (scene.clip) {
      const dir = join(tmp, `clip${i}`);
      mkdirSync(dir);
      execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(scene.clip.start), '-t', String((scene.dur + 0.2) * (scene.clip.speed ?? 1)), '-i', join(SRC, 'clips', scene.clip.file ?? 'partida.mp4'), '-vf', `setpts=PTS/${scene.clip.speed ?? 1},fps=${FPS},scale=${scene.clip.width}:-2:flags=lanczos`, '-q:v', '2', join(dir, '%05d.jpg')]);
      clipFrames = readdirSync(dir).sort().map((f) => pathToFileURL(join(dir, f)).href);
    }
    await tab.evaluate((id) => { document.querySelectorAll('.scene').forEach((s) => s.classList.toggle('on', s.id === id)); }, `s${i}`);
    for (let f = 0; f < frames; f++) {
      await tab.evaluate(async ({ t, src }) => {
        const img = document.querySelector('.scene.on [data-clip]');
        if (img && src) { img.src = src; await img.decode(); }
        for (const anim of document.getAnimations()) { anim.pause(); anim.currentTime = t; }
      }, { t: (f / FPS) * 1000, src: clipFrames[Math.min(f, clipFrames.length - 1)] });
      await tab.screenshot({ path: join(tmp, `${String(n++).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 94 });
    }
    console.log(name, `cena ${i + 1}/${scenes.length}`);
  }
  // Um nome com pasta ("mihawk/videos/x") sai nessa pasta do kit; sem pasta, em reels/.
  const target = join(KIT, name.includes('/') ? '' : 'reels', `${name}.mp4`);
  mkdirSync(dirname(target), { recursive: true });
  // Trilha muda: o áudio é escolhido no próprio Instagram.
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', join(tmp, '%06d.jpg'), '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-maxrate', '6000k', '-bufsize', '12000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', target]);
  rmSync(tmp, { recursive: true, force: true });
  rmSync(file);
  console.log(name, 'pronto');
}
await browser.close();
