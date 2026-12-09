// Animações da mesa: as cartas voam de uma zona para outra a cada jogada.
//
// Funciona comparando dois estados seguidos da partida, sem depender da ação que
// os separou (assim vale igual para o bot, o replay e o online, onde só chega a
// visão do jogador). A cada estado novo:
//
// 1. Antes de o React trocar a mesa, mede onde cada carta estava (renderização).
// 2. Depois da troca, descobre quais cartas mudaram de zona. Cartas que o jogador
//    não vê (deck, mão do oponente online) não têm identidade: a diferença de
//    contagem entre as zonas diz de onde para onde elas foram.
// 3. Esconde a carta no destino e desenha uma cópia voando da origem até lá.
//    Jogar uma carta passa pelo centro da mesa (vitrine), como no oplaytcg.
//
// Também anima os DON!! (deck de DON!! → área de custo → cartas) e o impacto do
// dano no Líder. O tempo total fica em `holdMotion` para o bot esperar.
//
// O servidor refaz estas contas de tempo só pelo estado (`motionHoldMs`, packages/engine/src/motion.ts)
// para não cobrar a animação do relógio de quem joga online: ao mudar um tempo, um grupo ou um limite
// aqui (`plan`, `spotPlan`, `donPlan`), mude lá também.

import { type Action, cardDef, type GameState, getPower, hasKeyword, HIDDEN_CARD, type PlayerId } from '@gumgum/engine';
import { type CSSProperties, type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { abilityText, abilityTitle, triggerText } from '../game/abilityText';
import { holdMotion } from '../game/motion';
import { freshTrigger } from '../game/trigger';
import { type Locale, t as tr } from '../i18n';
import { CardBack, CardView } from './CardView';

type Zone = 'deck' | 'hand' | 'life' | 'trash' | 'field';
interface Spot {
  player: PlayerId;
  zone: Zone;
}
/** Centro na tela e tamanho visível (sem a rotação) de uma carta. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Deitada (Vida, carta virada). */
  rot?: boolean;
  /** Giro do lado da mesa (graus): a metade direita da mesa lateral é girada 180°. */
  turn?: number;
  /** Mostra a frente da carta. */
  face?: boolean;
}
type Boxes = Map<string, Box>;

interface CardFlight {
  id: number;
  kind: 'card';
  state: GameState;
  uid: string | null;
  from: Box;
  to: Box;
  /** reveal: verso → frente; hide: frente → verso; back: só o verso; none: só a frente. */
  flip: 'none' | 'reveal' | 'hide' | 'back';
  /** Passa pelo centro da mesa, grande, antes de ir ao destino. */
  showcase?: Box;
  ko?: boolean;
  delay: number;
  duration: number;
  hide: Element | null;
}
interface DonFlight {
  id: number;
  kind: 'don';
  from: Box;
  to: Box;
  /** Vai para uma carta: some ao chegar (os anexados aparecem embaixo dela). */
  fade: boolean;
  /** reveal: sai do deck de DON!! virado e desvira no voo; hide: vira ao voltar para o deck. */
  flip: 'none' | 'reveal' | 'hide';
  /** Verso com a arte oficial (o deck de DON!! da mesa lateral e o da mesa padrão); senão o verso listrado (Yonko). */
  art: boolean;
  delay: number;
  duration: number;
  hide: Element | null;
}
interface Burst {
  id: number;
  kind: 'burst';
  at: Box;
  tone: 'ko' | 'land' | 'hit' | 'strike';
  delay: number;
  duration: number;
}
/** Texto que sobe e some no lugar do impacto ("−1 Vida", "K.O.!"). */
interface Label {
  id: number;
  kind: 'label';
  at: Box;
  text: string;
  tone: 'life' | 'ko';
  delay: number;
  duration: number;
}
/**
 * Destaque de uma carta no centro da mesa: ela sai do lugar, cresce com a tela
 * escurecida e volta. 'attack': faixa com o poder (ataque bem-sucedido);
 * 'ability': painel brilhante com o texto da habilidade ativada; 'trigger': a
 * carta sai virada da Vida, desvira com o selo "TRIGGER!" e o texto do [Trigger],
 * e vai para onde o efeito a deixou.
 */
interface Feature {
  id: number;
  kind: 'spot';
  tone: 'attack' | 'ability' | 'trigger';
  state: GameState;
  uid: string;
  from: Box;
  stage: Box;
  /** Para onde a carta vai depois do destaque (sem ele, volta para `from`). */
  to?: Box;
  /** Some no centro em vez de voltar (o [Trigger] ainda em resolução, fora das áreas). */
  fade?: boolean;
  /** Sai virada (a carta de Vida) e desvira na ida. */
  reveal?: boolean;
  hide: Element | null;
  title: string;
  subtitle: string;
  text?: string;
  /** Carta de baixo (do jogador) ou de cima: o movimento da faixa muda de lado. */
  bottom: boolean;
  delay: number;
  /** Tempos (ms) da ida, da parada e da volta. */
  flyIn: number;
  hold: number;
  back: number;
  duration: number;
}
type Item = CardFlight | DonFlight | Burst | Label | Feature;

interface PlanOptions {
  /** A ação que levou a este estado (para a vitrine de habilidade ativada). */
  lastAction?: Action;
  lang: Locale;
  /**
   * Animações suaves: as cartas só voam de um lugar ao outro, sem as paradas no centro da mesa (a vitrine da
   * carta jogada e o destaque do ataque, da habilidade ativada e do [Trigger]).
   */
  calm?: boolean;
}

/** De onde para onde as cartas sem identidade costumam ir, em ordem de preferência. */
const PAIRS: [Zone, Zone][] = [
  ['deck', 'hand'],
  ['deck', 'life'],
  ['life', 'hand'],
  ['hand', 'field'],
  ['hand', 'trash'],
  ['field', 'trash'],
  ['life', 'trash'],
  ['deck', 'trash'],
  ['hand', 'deck'],
  ['field', 'hand'],
  ['field', 'deck'],
  ['deck', 'field'],
  ['trash', 'hand'],
  ['trash', 'field'],
  ['life', 'field'],
  ['hand', 'life'],
  ['field', 'life'],
  ['trash', 'deck'],
  ['deck', 'deck'],
];

/** Uma troca maior que isso (desfazer, ferramentas manuais) aparece sem animação. */
const MAX_MOVES = 16;
const MAX_DON = 12;

/** Os lugares da mesa: dois no jogo normal, três ou quatro no Yonko. */
const seats = (state: GameState): PlayerId[] => state.players.map((ps) => ps.id);

function spots(state: GameState): Map<string, Spot> {
  const m = new Map<string, Spot>();
  for (const ps of state.players) {
    const put = (uids: string[], zone: Zone) => {
      for (const u of uids) m.set(u, { player: ps.id, zone });
    };
    put(ps.deck, 'deck');
    put(ps.hand, 'hand');
    put(ps.life, 'life');
    put(ps.trash, 'trash');
    put(
      ps.characters.map((c) => c.uid),
      'field',
    );
    if (ps.stage) put([ps.stage.uid], 'field');
  }
  return m;
}

// ------------------------------------------------------------------ medidas

function measure(el: Element, size?: HTMLElement | null): Box | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  const s = size ?? (el as HTMLElement);
  const turn = turnOf(el);
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: s.offsetWidth || r.width, h: s.offsetHeight || r.height, ...(turn ? { turn } : {}) };
}

/** A metade direita da mesa lateral é girada 180° (para quem assiste, cada jogador vê o próprio lado de frente). */
function turnOf(el: Element) {
  return el.closest('.lat-half.right') ? 180 : 0;
}

/** Girado 90° pelo CSS (a caixa na tela fica mais larga que alta). */
function lying(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return el.offsetWidth < el.offsetHeight && r.width > r.height;
}

/** Largura de um DON!! na mesa, tirada do deck de DON!! (o da mesa lateral é deitado). */
function donWidth(root: Element) {
  const back = root.querySelector<HTMLElement>('.lat-donback');
  if (back) return back.offsetHeight;
  return root.querySelector<HTMLElement>('[data-anchor^="dondeck-"] .don-card')?.offsetWidth ?? 0;
}

function capture(root: Element | null): Boxes {
  const m: Boxes = new Map();
  if (!root) return m;
  root.querySelectorAll<HTMLElement>('.field-card [data-uid]').forEach((el) => {
    const b = measure(el);
    if (!b) return;
    const rested = el.classList.contains('rested');
    // Carta virada: rotate(90deg) no CSS, com ou sem scale (a mesa em coluna encolhe para 72%; a mesa
    // larga mantém o tamanho): a escala real sai da caixa na tela (deitada, a altura é a largura da carta).
    const k = rested ? Math.min(1, Math.max(0.5, el.getBoundingClientRect().height / (el.offsetWidth || 1))) : 1;
    m.set(`field:${el.dataset.uid}`, {
      ...b,
      ...(rested ? { w: b.w * k, h: b.h * k, rot: true } : {}),
      face: !el.classList.contains('back'),
    });
  });
  // Na mesa lateral o descarte fica deitado.
  root.querySelectorAll<HTMLElement>('.pile [data-uid], .lat-trash-card [data-uid]').forEach((el) => {
    const b = measure(el);
    if (b) m.set(`trash:${el.dataset.uid}`, { ...b, face: true, ...(lying(el) ? { rot: true } : {}) });
  });
  root.querySelectorAll<HTMLElement>('[data-hand-uid]').forEach((el) => {
    const b = measure(el);
    if (b) m.set(`hand:${el.dataset.handUid}`, { ...b, face: !el.querySelector('.card.back') });
  });
  root.querySelectorAll<HTMLElement>('[data-anchor]').forEach((el) => {
    const name = el.dataset.anchor!;
    let b: Box | null = null;
    if (name.startsWith('life-')) {
      const cards = el.querySelectorAll<HTMLElement>('.life-card');
      const top = cards[cards.length - 1];
      const r = measure(top ?? el);
      // As cartas de Vida ficam deitadas: a altura delas é a largura da carta.
      const w = top ? top.offsetHeight : el.offsetWidth * 0.7;
      if (r) b = { x: r.x, y: r.y, w, h: w * 1.396, rot: true, turn: r.turn };
    } else if (name.startsWith('hand-')) {
      const cards = el.querySelectorAll<HTMLElement>('.hand-card');
      const mid = cards[Math.floor(cards.length / 2)];
      const r = measure(mid ?? el);
      const w = mid?.offsetWidth || 60;
      if (r) b = { x: r.x, y: r.y, w, h: w * 1.396 };
    } else if (name === 'arena') {
      b = measure(el);
    } else if (name.startsWith('don-')) {
      // Na mesa lateral cada DON!! vem dentro de um `.lat-don` (e o ativo fica deitado).
      const dons = el.querySelectorAll<HTMLElement>(':scope > .don-card, :scope > .lat-don > .don-card');
      dons.forEach((d, i) => {
        const db = measure(d);
        if (db) m.set(`don:${name.slice(4)}:${i}`, lying(d) ? { ...db, rot: true } : db);
      });
      // Sem DON!! na área: um DON!! no lugar do primeiro (não a área inteira, que na mesa lateral é uma coluna).
      const r = el.getBoundingClientRect();
      const w = dons[0]?.offsetWidth || donWidth(root) || Math.min(r.width, r.height / 1.396);
      if (r.width || r.height) {
        // O lado direito da mesa lateral é girado 180°: lá o primeiro DON!! fica no fim da coluna.
        const turn = turnOf(el);
        b = el.classList.contains('lat-dons')
          ? { x: turn ? r.right - w * 0.698 : r.left + w * 0.698, y: turn ? r.bottom - w / 2 : r.top + w / 2, w, h: w * 1.396, rot: true, turn }
          : { x: r.left + r.width / 2, y: r.top + r.height / 2, w, h: w * 1.396, turn };
      }
    } else if (name.startsWith('dondeck-') && el.querySelector('.lat-donback')) {
      // Deck de DON!! da mesa lateral: deitado.
      const r = measure(el);
      if (r) b = { ...r, w: r.h, h: r.w, rot: true };
    } else {
      const inner = el.querySelector<HTMLElement>('.card, .slot-empty, .don-card');
      b = measure(inner ?? el);
    }
    if (b) m.set(`anchor:${name}`, b);
  });
  return m;
}

// ------------------------------------------------------------------ plano

/**
 * Elementos escondidos até a carta voadora pousar (contador: várias podem ir para o mesmo lugar).
 * Cada voo esconde o destino ao montar (`holdHidden`) e o mostra de novo ao pousar, ou ao ser descartado
 * antes disso (pulo no replay, velocidade máxima, mesa trocada no meio do voo): sem isso o
 * `data-motion-hide` ficava preso no elemento e a carta sumia da mesa até o React recriá-lo.
 */
const hidden = new WeakMap<Element, number>();
function hideEl(el: Element | null) {
  if (!el) return;
  hidden.set(el, (hidden.get(el) ?? 0) + 1);
  el.setAttribute('data-motion-hide', '');
}
function showEl(el: Element | null) {
  if (!el) return;
  const n = (hidden.get(el) ?? 1) - 1;
  hidden.set(el, n);
  if (n <= 0) el.removeAttribute('data-motion-hide');
}
/**
 * Esconde `el` agora e devolve a função que o mostra de novo (só a primeira chamada conta: o pouso e a
 * limpeza do efeito chamam as duas). Para usar dentro do efeito de layout de cada voo.
 */
function holdHidden(el: Element | null): () => void {
  hideEl(el);
  let shown = false;
  return () => {
    if (shown) return;
    shown = true;
    showEl(el);
  };
}

let nextId = 1;

interface Planned {
  item: Item;
  group: number;
  step: number;
}

function plan(prev: GameState, next: GameState, before: Boxes, after: Boxes, root: Element, tempo: number, opts: PlanOptions): Item[] {
  // Desfazer volta o estado: só troca a mesa.
  if (next.log.length < prev.log.length) return [];
  const spot = opts.calm ? null : spotPlan(prev, next, before, after, root, tempo, opts);
  // Com uma carta em destaque, o resto da mesa espera ela voltar ao lugar.
  const lead = spot ? spot.duration - 100 * tempo : 0;
  const a = spots(prev);
  const b = spots(next);
  interface Move {
    from: Spot;
    to: Spot;
    src: string;
    dst: string;
  }
  const moves: Move[] = [];
  const removed = new Map<string, string[]>();
  const added = new Map<string, string[]>();
  const key = (s: Spot) => `${s.player}:${s.zone}`;
  const push = (m: Map<string, string[]>, k: string, uid: string) => {
    const l = m.get(k);
    if (l) l.push(uid);
    else m.set(k, [uid]);
  };
  for (const [uid, s] of a) {
    const t = b.get(uid);
    if (!t) push(removed, key(s), uid);
    else if (t.zone !== s.zone || t.player !== s.player) moves.push({ from: s, to: t, src: uid, dst: uid });
  }
  // A carta do [Trigger] em destaque faz o próprio caminho (da Vida ao destino).
  const own = spot?.tone === 'trigger' ? spot.uid : null;
  for (const [uid, t] of b) if (!a.has(uid) && uid !== own) push(added, key(t), uid);
  for (const p of seats(next)) {
    for (const [fz, tz] of PAIRS) {
      const r = removed.get(`${p}:${fz}`);
      const ad = added.get(`${p}:${tz}`);
      while (r?.length && ad?.length) {
        moves.push({ from: { player: p, zone: fz }, to: { player: p, zone: tz }, src: r.pop()!, dst: ad.shift()! });
      }
    }
  }
  const out: Planned[] = [];
  if (moves.length <= MAX_MOVES) {
    const arena = after.get('anchor:arena');
    const anchor = (boxes: Boxes, s: Spot) => boxes.get(`anchor:${s.zone}-${s.player}`);
    const known = (st: GameState, uid: string) => Boolean(st.cards[uid]) && st.cards[uid].cardId !== HIDDEN_CARD;
    // Jogar uma carta (ou usar um evento/Counter) passa pela vitrine no centro da mesa.
    const showy = moves.filter(
      (m) =>
        (m.to.zone === 'field' && m.from.zone !== 'field') ||
        (m.from.zone === 'hand' &&
          m.to.zone === 'trash' &&
          known(next, m.dst) &&
          (cardDef(next, m.dst).category === 'event' || prev.pending?.kind === 'counter')),
    );
    const showcaseMove = showy.length === 1 && arena && !opts.calm ? showy[0] : null;
    // Cartas de Vida novas: cada voo pousa numa delas (escondida até lá).
    const lifeSlots = seats(next).map((p) => {
      const els = Array.from(root.querySelectorAll<HTMLElement>(`[data-anchor="life-${p}"] .life-card`));
      return { els: els.slice(Math.min(prev.players[p].life.length, els.length)), next: 0 };
    });
    for (const m of moves) {
      if (m.from.zone === 'deck' && m.to.zone === 'deck') continue;
      const from = before.get(`${m.from.zone}:${m.src}`) ?? anchor(before, m.from);
      let to = after.get(`${m.to.zone}:${m.dst}`) ?? anchor(after, m.to);
      let lifeEl: Element | null = null;
      if (m.to.zone === 'life') {
        const slot = lifeSlots[m.to.player];
        lifeEl = slot.els[slot.next++] ?? null;
        const lb = lifeEl && measure(lifeEl);
        if (lb && lifeEl) to = { x: lb.x, y: lb.y, w: (lifeEl as HTMLElement).offsetHeight, h: (lifeEl as HTMLElement).offsetHeight * 1.396, rot: true, turn: lb.turn };
      }
      if (!from || !to) continue;
      const fromFace = Boolean(from.face) && known(prev, m.src);
      const toFace = Boolean(to.face) && known(next, m.dst);
      const flip = fromFace && toFace ? 'none' : toFace ? 'reveal' : fromFace ? 'hide' : 'back';
      const [st, uid] = toFace ? [next, m.dst] : fromFace ? [prev, m.src] : [next, null];
      const hideTarget = lifeEl ?? (after.has(`${m.to.zone}:${m.dst}`) ? findEl(root, m.to.zone, m.dst) : null);
      const ko = m.from.zone === 'field' && m.to.zone === 'trash';
      let showcase: Box | undefined;
      if (m === showcaseMove && arena) {
        const h = Math.min(arena.h * 0.56, 360);
        showcase = { x: arena.x, y: arena.y, w: h / 1.396, h };
      }
      const duration = (showcase ? 750 : ko ? 400 : 340) * tempo;
      const toLife = m.from.zone === 'deck' && m.to.zone === 'life';
      // No fim do mulligan a Vida sai do deck depois da troca da mão (5-2-1-7); no resto do jogo, antes.
      const group = toLife ? (prev.phase === 'mulligan' ? 2.5 : 0) : m.from.zone === 'deck' && m.to.zone === 'hand' ? 2 : 1;
      out.push({
        item: { id: nextId++, kind: 'card', state: st, uid, from, to, flip, showcase, ko, delay: 0, duration, hide: hideTarget },
        group,
        step: toLife ? 70 : 55,
      });
      if (ko) out.push({ item: { id: nextId++, kind: 'burst', at: from, tone: 'ko', delay: 0, duration: 520 }, group, step: 0 });
    }
  }
  donPlan(prev, next, before, after, root, tempo, out);

  // Cada grupo começa depois do anterior; as cartas de um grupo saem uma após a outra.
  out.sort((x, y) => x.group - y.group);
  let t = lead;
  let last = -1;
  let end = 0;
  for (const p of out) {
    if (last !== -1 && p.group !== last) t += 80 * tempo;
    last = p.group;
    p.item.delay = t;
    t += p.step * tempo;
    end = Math.max(end, p.item.delay + p.item.duration);
  }
  // Pouso da vitrine: um brilho no lugar da carta.
  for (const p of out) {
    const it = p.item;
    if (it.kind === 'card' && it.showcase && it.to) {
      out.push({
        item: { id: nextId++, kind: 'burst', at: it.to, tone: 'land', delay: it.delay + it.duration * 0.96, duration: 480 },
        group: 9,
        step: 0,
      });
    }
  }
  const items = out.map((p) => p.item);
  // O impacto do ataque vem quando a carta atacante volta ao lugar.
  const impactAt = spot?.tone === 'attack' ? spot.flyIn + spot.hold + spot.back * 0.7 : 0;
  items.push(...hits(prev, next, after, root, impactAt, spot?.tone === 'attack' ? prev.battle?.target : undefined));
  if (spot) {
    items.push(spot);
    end = Math.max(end, spot.duration + 200);
    if (spot.to) items.push({ id: nextId++, kind: 'burst', at: spot.to, tone: 'land', delay: spot.duration * 0.96, duration: 480 });
  }
  if (end > 0) holdMotion(end + 60);
  return items;
}

/** Destaque no centro da mesa: ataque que acertou ou habilidade ativada. */
function spotPlan(prev: GameState, next: GameState, before: Boxes, after: Boxes, root: Element, tempo: number, opts: PlanOptions): Feature | null {
  const arena = after.get('anchor:arena');
  if (!arena || next.actionCount <= prev.actionCount) return null;
  const known = (st: GameState, uid: string) => Boolean(st.cards[uid]) && st.cards[uid].cardId !== HIDDEN_CARD;
  const h = Math.min(arena.h * 0.62, 400);
  const stage: Box = { x: arena.x, y: arena.y, w: h / 1.396, h };
  const bottomSide = (box: Box) => box.y > arena.y;
  const trig = freshTrigger(prev, next);
  if (trig?.uid) {
    const p = trig.player;
    const def = cardDef(next, trig.uid);
    const from = before.get(`anchor:life-${p}`) ?? after.get(`anchor:life-${p}`);
    if (from) {
      // Onde o efeito deixou a carta (descarte, campo, mão); ainda resolvendo, ela some no centro.
      const where = spots(next).get(trig.uid);
      const to = where ? (after.get(`${where.zone}:${trig.uid}`) ?? after.get(`anchor:${where.zone}-${where.player}`)) : undefined;
      const ability = def.abilities.find((a) => a.timing === 'trigger');
      const flyIn = 340 * tempo;
      const hold = 1000 * tempo;
      const back = 280 * tempo;
      return {
        id: nextId++,
        kind: 'spot',
        tone: 'trigger',
        state: next,
        uid: trig.uid,
        from: { ...from, face: false },
        stage,
        ...(to ? { to } : { fade: true }),
        reveal: true,
        hide: to && where ? findEl(root, where.zone, trig.uid) : null,
        title: ability ? abilityTitle(ability, opts.lang) : '[Trigger]',
        subtitle: next.players[p].name,
        text: triggerText(def, opts.lang),
        bottom: bottomSide(from),
        delay: 0,
        flyIn,
        hold,
        back,
        duration: flyIn + hold + back,
      };
    }
  }
  const b = prev.battle;
  if (b && b.step !== 'end' && known(prev, b.attacker) && prev.cards[b.target]) {
    const defender = prev.cards[b.target].owner;
    const wasLeader = prev.players[defender].leader.uid === b.target;
    const lifeLost = next.players[defender].life.length < prev.players[defender].life.length;
    const damage = (st: GameState) => st.stack.some((f) => f.kind === 'damage' && f.defender === defender);
    const koed = !wasLeader && spots(next).get(b.target)?.zone !== 'field';
    const over = !next.battle || next.battle.step === 'end';
    const hit = over && (lifeLost || (damage(next) && !damage(prev)) || koed || next.winner !== null);
    const from = before.get(`field:${b.attacker}`);
    if (hit && from) {
      const power = getPower(prev, b.attacker);
      const extras = [
        hasKeyword(prev, b.attacker, 'doubleAttack') ? tr('board.motionDoubleAttack') : '',
        hasKeyword(prev, b.attacker, 'banish') ? tr('board.motionBanish') : '',
      ].filter(Boolean);
      const flyIn = 260 * tempo;
      const hold = 450 * tempo;
      const back = 240 * tempo;
      return {
        id: nextId++,
        kind: 'spot',
        tone: 'attack',
        state: prev,
        uid: b.attacker,
        from,
        stage,
        hide: findEl(root, 'field', b.attacker),
        title: String(power),
        subtitle: [cardDef(prev, b.attacker).name, ...extras].join(' · '),
        bottom: bottomSide(from),
        delay: 0,
        flyIn,
        hold,
        back,
        duration: flyIn + hold + back,
      };
    }
  }
  const act = opts.lastAction;
  if (act?.type === 'activate' && known(next, act.uid) && next.log.length > prev.log.length) {
    const from = before.get(`field:${act.uid}`) ?? after.get(`field:${act.uid}`);
    const def = cardDef(next, act.uid);
    const ability = def.abilities[act.ability];
    if (from && ability) {
      const flyIn = 260 * tempo;
      const hold = 950 * tempo;
      const back = 240 * tempo;
      return {
        id: nextId++,
        kind: 'spot',
        tone: 'ability',
        state: next,
        uid: act.uid,
        from,
        stage,
        hide: findEl(root, 'field', act.uid),
        title: abilityTitle(ability, opts.lang),
        subtitle: def.name,
        text: abilityText(def, act.ability, opts.lang),
        bottom: bottomSide(from),
        delay: 0,
        flyIn,
        hold,
        back,
        duration: flyIn + hold + back,
      };
    }
  }
  return null;
}

function findEl(root: Element, zone: Zone, uid: string): Element | null {
  const q = CSS.escape(uid);
  if (zone === 'hand') return root.querySelector(`[data-hand-uid="${q}"]`);
  if (zone === 'field') return root.querySelector(`.field-card [data-uid="${q}"]`);
  if (zone === 'trash') return root.querySelector(`.pile [data-uid="${q}"], .lat-trash-card [data-uid="${q}"]`);
  return null;
}

/** DON!!: do deck de DON!! para a área de custo, da área para as cartas e de volta. */
function donPlan(prev: GameState, next: GameState, before: Boxes, after: Boxes, root: Element, tempo: number, out: Planned[]) {
  let count = 0;
  for (const p of seats(next)) {
    const a = prev.players[p];
    const b = next.players[p];
    const attached = (ps: typeof a) => {
      const m = new Map<string, number>();
      for (const fc of [ps.leader, ...ps.characters, ...(ps.stage ? [ps.stage] : [])]) m.set(fc.uid, fc.don);
      return m;
    };
    const pa = attached(a);
    const pb = attached(b);
    const incs: string[] = [];
    const decs: string[] = [];
    for (const [uid, n] of pb) for (let i = (pa.get(uid) ?? 0); i < n; i++) incs.push(uid);
    for (const [uid, n] of pa) for (let i = (pb.get(uid) ?? 0); i < n; i++) decs.push(uid);
    const poolA = a.donActive + a.donRested;
    const poolB = b.donActive + b.donRested;
    let deckOut = Math.max(0, a.donDeck - b.donDeck);
    let deckIn = Math.max(0, b.donDeck - a.donDeck);
    /** DON!! que chegam à área de custo (das cartas e do deck de DON!!). */
    let poolGain = Math.max(0, poolB - poolA + incs.length);
    const deckBox = (boxes: Boxes) => boxes.get(`anchor:dondeck-${p}`);
    const poolEls = Array.from(root.querySelectorAll<HTMLElement>(`[data-anchor="don-${p}"] > .don-card, [data-anchor="don-${p}"] > .lat-don > .don-card`));
    let newSlot = 0;
    /** Os DON!! novos entram por último entre os ativos. */
    const poolDst = (): [Box | undefined, Element | null] => {
      const i = Math.max(0, b.donActive - 1 - newSlot++);
      return [after.get(`don:${p}:${i}`) ?? after.get(`anchor:don-${p}`), poolEls[i] ?? null];
    };
    let used = 0;
    const poolSrc = () => before.get(`don:${p}:${Math.max(0, a.donActive - 1 - used++)}`) ?? before.get(`anchor:don-${p}`);
    const cardBox = (boxes: Boxes, uid: string) => boxes.get(`field:${uid}`);
    const art = Boolean(root.querySelector('.lat-donback, .don-card.back.art'));
    const add = (from: Box | undefined, to: Box | undefined, hide: Element | null, group: number, fade = false, flip: DonFlight['flip'] = 'none') => {
      if (!from || !to || count >= MAX_DON) return;
      count++;
      out.push({ item: { id: nextId++, kind: 'don', from, to, fade, flip, art, delay: 0, duration: 300 * tempo, hide }, group, step: 50 });
    };
    // Das cartas para a área de custo (Fase de Recuperação) ou para o deck de DON!!.
    for (const uid of decs) {
      if (poolGain > 0) {
        poolGain--;
        const [to, el] = poolDst();
        add(cardBox(before, uid), to, el, 1);
      } else if (deckIn > 0) {
        deckIn--;
        add(cardBox(before, uid), deckBox(after), null, 1, true, 'hide');
      }
    }
    // Do deck de DON!!: primeiro para a área de custo, o resto direto para as cartas.
    const fromDeckToPool = Math.min(deckOut, poolGain);
    for (let i = 0; i < fromDeckToPool; i++) {
      const [to, el] = poolDst();
      add(deckBox(before), to, el, 3, false, 'reveal');
    }
    deckOut -= fromDeckToPool;
    for (const uid of incs) {
      if (deckOut > 0) {
        deckOut--;
        add(deckBox(before), cardBox(after, uid), null, 3, true, 'reveal');
      } else add(poolSrc(), cardBox(after, uid), null, 1, true);
    }
    // Da área de custo de volta ao deck de DON!! (custos DON!! −N).
    for (let i = 0; i < deckIn; i++) add(poolSrc(), deckBox(after), null, 1, true, 'hide');
  }
}

/** Faz a carta tremer e piscar (CSS em [data-motion-hit]). */
function shake(el: Element | null, delay: number) {
  if (!el) return;
  setTimeout(() => {
    el.removeAttribute('data-motion-hit');
    void (el as HTMLElement).offsetWidth; // recomeça a animação
    el.setAttribute('data-motion-hit', '');
    setTimeout(() => el.removeAttribute('data-motion-hit'), 700);
  }, delay);
}

/**
 * Dano: o Líder treme e brilha quando a Vida diminui. Num ataque bem-sucedido
 * (`target`), o impacto vem depois da carta atacante (em `delay`), com o aviso
 * "−1 Vida" ou "K.O.!" no alvo.
 */
function hits(prev: GameState, next: GameState, after: Boxes, root: Element, delay: number, target?: string): Item[] {
  const out: Item[] = [];
  const strike = (box: Box, el: Element | null, label: string, tone: Label['tone']) => {
    shake(el, delay);
    out.push({ id: nextId++, kind: 'burst', at: box, tone: 'strike', delay, duration: 620 });
    out.push({ id: nextId++, kind: 'label', at: box, text: label, tone, delay: delay + 40, duration: 750 });
  };
  const lifeTargets = new Set<string>();
  for (const p of seats(next)) {
    const lost = prev.players[p].life.length - next.players[p].life.length;
    if (lost <= 0) continue;
    const uid = next.players[p].leader.uid;
    const box = after.get(`field:${uid}`);
    const el = root.querySelector(`.field-card [data-uid="${CSS.escape(uid)}"]`);
    if (!box) continue;
    lifeTargets.add(uid);
    if (target === uid) strike(box, el, tr('board.motionLifeLost', { n: lost }), 'life');
    else {
      shake(el, delay);
      out.push({ id: nextId++, kind: 'burst', at: box, tone: 'hit', delay, duration: 600 });
    }
  }
  if (target && !lifeTargets.has(target)) {
    // Personagem nocauteado (já saiu da mesa: usa onde ele estava) ou Líder sem Vida perdida ainda ([Trigger]).
    const owner = prev.cards[target]?.owner;
    const isLeader = owner !== undefined && prev.players[owner].leader.uid === target;
    const box = after.get(`field:${target}`) ?? (isLeader ? undefined : after.get(`anchor:trash-${owner}`));
    const el = root.querySelector(`.field-card [data-uid="${CSS.escape(target)}"]`);
    if (box) strike(box, el, isLeader ? tr('board.motionLifeLost', { n: 1 }) : tr('board.motionKO'), isLeader ? 'life' : 'ko');
  }
  return out;
}

// ------------------------------------------------------------------ hook e camada

/**
 * Anima a mesa entre um estado e o seguinte. Chame no componente que desenha a
 * mesa (antes dela) e coloque `layer` dentro dele.
 */
export function useBoardMotion(
  state: GameState,
  {
    enabled,
    tempo,
    lastAction,
    lang,
    calm,
    root: rootSelector = '.mat',
  }: {
    enabled: boolean;
    tempo: number;
    lastAction?: Action;
    lang: Locale;
    calm?: boolean;
    /** O elemento que contém a mesa inteira (zonas, mãos e âncoras): `.mat` no jogo de dois, `.yk` no Yonko. */
    root?: string;
  },
): { layer: ReactNode; busy: boolean } {
  const [items, setItems] = useState<Item[]>([]);
  const optsRef = useRef<PlanOptions>({ lastAction, lang, calm });
  optsRef.current = { lastAction, lang, calm };
  const last = useRef<GameState | null>(null);
  const transition = useRef<{ prev: GameState; next: GameState; boxes: Boxes } | null>(null);

  // Ainda na renderização: o DOM mostra o estado anterior. Mede onde cada carta está.
  if (last.current !== state) {
    if (last.current && enabled) transition.current = { prev: last.current, next: state, boxes: capture(document.querySelector(rootSelector)) };
    else transition.current = null;
    last.current = state;
  }

  useLayoutEffect(() => {
    const t = transition.current;
    transition.current = null;
    const root = document.querySelector(rootSelector);
    if (!t || t.next !== state || !root) return;
    const planned = plan(t.prev, t.next, t.boxes, capture(root), root, tempo, optsRef.current);
    if (planned.length) setItems((cur) => [...cur, ...planned]);
  }, [state, tempo, rootSelector]);

  // Mesa mudada sem animação (pulo no replay, animações desligadas): o que ainda voava some junto.
  useLayoutEffect(() => {
    if (!enabled) setItems((cur) => (cur.length ? [] : cur));
  }, [state, enabled]);

  const done = useCallback((id: number) => setItems((cur) => cur.filter((i) => i.id !== id)), []);

  // Vitrine ou destaque na tela: os avisos da partida esperam.
  const busy = items.some((it) => it.kind === 'spot' || (it.kind === 'card' && Boolean(it.showcase)));
  if (!items.length) return { layer: null, busy: false };
  const spot = items.find((it): it is Feature => it.kind === 'spot');
  return {
    busy,
    layer: (
      <div className={['motion-layer', spot ? `spot-${spot.tone}` : ''].join(' ')} aria-hidden="true">
        {spot && <div key={`bd${spot.id}`} className="spot-backdrop" style={vars({ '--dur': `${spot.duration}ms` })} />}
        {items.map((it) =>
          it.kind === 'card' ? (
            <CardFlightView key={it.id} f={it} onDone={done} />
          ) : it.kind === 'don' ? (
            <DonFlightView key={it.id} f={it} onDone={done} />
          ) : it.kind === 'burst' ? (
            <BurstView key={it.id} b={it} onDone={done} />
          ) : it.kind === 'label' ? (
            <LabelView key={it.id} l={it} onDone={done} />
          ) : (
            <SpotView key={it.id} s={it} onDone={done} />
          ),
        )}
      </div>
    ),
  };
}

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** transform que leva um elemento de tamanho `base` (preso em 0,0) até a caixa `b`. */
function place(b: Box, base: { w: number; h: number }, opts: { lift?: number; tilt?: number; grow?: number } = {}) {
  const s = (b.w / base.w) * (opts.grow ?? 1);
  const rot = (b.rot ? 90 : 0) + (b.turn ?? 0) + (opts.tilt ?? 0);
  return `translate(${(b.x - base.w / 2).toFixed(1)}px, ${(b.y - base.h / 2 - (opts.lift ?? 0)).toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${s.toFixed(3)})`;
}

/**
 * Cada quadro gira pelo caminho mais curto a partir do anterior (270° → 0° vira −90° → 0°,
 * não uma volta de 270°): a metade direita da mesa lateral soma 180° aos 90° da carta deitada.
 */
function unwind(frames: Keyframe[]): Keyframe[] {
  let prev: number | null = null;
  return frames.map((k) => {
    if (typeof k.transform !== 'string') return k;
    const transform = k.transform.replace(/rotate\((-?[\d.]+)deg\)/, (_, a: string) => {
      let deg = Number(a);
      if (prev !== null) deg -= Math.round((deg - prev) / 360) * 360;
      prev = deg;
      return `rotate(${deg.toFixed(1)}deg)`;
    });
    return { ...k, transform };
  });
}

function midBox(a: Box, b: Box): Box {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (a.w + b.w) / 2, h: (a.h + b.h) / 2, rot: a.rot && b.rot, turn: ((a.turn ?? 0) + (b.turn ?? 0)) / 2 };
}

const EASE = 'cubic-bezier(.25,.8,.3,1)';

/** Para a animação sem dar o voo por terminado (o StrictMode monta os efeitos duas vezes). */
function stop(anim: Animation) {
  anim.onfinish = null;
  anim.oncancel = null;
  anim.cancel();
}

function CardFlightView({ f, onDone }: { f: CardFlight; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const base = f.showcase ?? f.to;

  useLayoutEffect(() => {
    const el = ref.current;
    const inn = inner.current;
    const show = holdHidden(f.hide);
    const finish = () => {
      show();
      onDone(f.id);
    };
    if (!el || !inn || typeof el.animate !== 'function') {
      finish();
      return;
    }
    const dist = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
    const tilt = (f.id % 2 ? 1 : -1) * Math.min(10, 3 + dist / 80);
    let frames: Keyframe[];
    if (f.showcase) {
      const sc = f.showcase;
      frames = [
        { transform: place(f.from, base), offset: 0, easing: EASE },
        { transform: place(sc, base, { grow: 1.04 }), offset: 0.26, easing: 'ease-out' },
        { transform: place(sc, base), offset: 0.34 },
        { transform: place(sc, base), offset: 0.7, easing: 'cubic-bezier(.55,0,.35,1)' },
        { transform: place(f.to, base), offset: 1 },
      ];
    } else {
      const mid = midBox(f.from, f.to);
      frames = [
        { transform: place(f.from, base), offset: 0, easing: 'ease-in-out' },
        { transform: place(mid, base, { lift: Math.min(46, 12 + dist * 0.08), tilt, grow: 1.12 }), offset: 0.5, easing: 'ease-in-out' },
        { transform: place(f.to, base), offset: 1 },
      ];
      if (f.ko) {
        frames = [
          { transform: place(f.from, base, { grow: 1.12 }), filter: 'brightness(1.8) saturate(0.4)', offset: 0, easing: 'ease-out' },
          { transform: place(f.from, base, { grow: 1.05, tilt: -tilt }), filter: 'brightness(1.3) saturate(0.6)', offset: 0.22, easing: 'ease-in' },
          { transform: place(f.to, base, { tilt }), filter: 'brightness(0.9) saturate(0.7)', offset: 1 },
        ];
      }
    }
    const anim = el.animate(unwind(frames), { duration: f.duration, delay: f.delay, fill: 'both' });
    // Virar a carta: no centro da vitrine ou no meio do voo.
    const [f0, f1] = f.showcase ? [0.3, 0.46] : [0.2, 0.7];
    const persp = 'perspective(900px)';
    let flipAnim: Animation | null = null;
    if (f.flip === 'reveal' || f.flip === 'hide') {
      const [s, e] = f.flip === 'reveal' ? [180, 0] : [0, 180];
      flipAnim = inn.animate(
        [
          { transform: `${persp} rotateY(${s}deg)`, offset: 0 },
          { transform: `${persp} rotateY(${s}deg)`, offset: f0, easing: 'ease-in-out' },
          { transform: `${persp} rotateY(${e}deg)`, offset: f1 },
          { transform: `${persp} rotateY(${e}deg)`, offset: 1 },
        ],
        { duration: f.duration, delay: f.delay, fill: 'both' },
      );
    }
    anim.onfinish = finish;
    anim.oncancel = finish;
    return () => {
      stop(anim);
      flipAnim?.cancel();
      // Voo descartado antes de pousar: o destino volta a aparecer.
      show();
    };
    // Cada voo roda uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flipped = f.flip === 'back' || f.flip === 'reveal';
  return (
    <div
      ref={ref}
      className={['flight', f.showcase ? 'showcase' : '', f.ko ? 'ko' : ''].join(' ')}
      style={vars({ width: `${base.w}px`, height: `${base.h}px`, '--cw': `${base.w}px`, '--hcw': `${base.w}px` })}
    >
      <div ref={inner} className="flight-inner" style={{ transform: `perspective(900px) rotateY(${flipped ? 180 : 0}deg)` }}>
        {f.uid && f.flip !== 'back' && (
          <div className="flight-face front">
            <CardView state={f.state} uid={f.uid} eager />
          </div>
        )}
        <div className="flight-face back">
          <CardBack />
        </div>
      </div>
    </div>
  );
}

function DonFlightView({ f, onDone }: { f: DonFlight; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const inn = inner.current;
    const show = holdHidden(f.hide);
    const finish = () => {
      show();
      onDone(f.id);
    };
    if (!el || !inn || typeof el.animate !== 'function') {
      finish();
      return;
    }
    const base = f.from;
    // Para uma carta: chega do tamanho de um DON!! e some sobre ela. Para o deck de DON!!: pousa nele, virado.
    const to = f.fade && f.flip !== 'hide' ? { ...f.to, w: base.w, h: base.h, rot: false } : f.to;
    const dist = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
    const anim = el.animate(
      unwind([
        { transform: place(f.from, base), offset: 0, easing: 'ease-out' },
        { transform: place(midBox(f.from, to), base, { lift: Math.min(40, 10 + dist * 0.1), tilt: 14, grow: 1.35 }), offset: 0.45, easing: 'ease-in' },
        { transform: place(to, base), opacity: 1, offset: 0.9 },
        { transform: place(to, base, { grow: f.fade ? 0.6 : 1 }), opacity: f.fade ? 0 : 1, offset: 1 },
      ]),
      { duration: f.duration, delay: f.delay, fill: 'both' },
    );
    // Virar: desvira na subida ao sair do deck; vira na descida ao voltar para ele.
    let flipAnim: Animation | null = null;
    if (f.flip !== 'none') {
      const [s, e, f0, f1] = f.flip === 'reveal' ? [180, 0, 0.08, 0.45] : [0, 180, 0.45, 0.85];
      flipAnim = inn.animate(
        [
          { transform: `perspective(600px) rotateY(${s}deg)`, offset: 0 },
          { transform: `perspective(600px) rotateY(${s}deg)`, offset: f0, easing: 'ease-in-out' },
          { transform: `perspective(600px) rotateY(${e}deg)`, offset: f1 },
          { transform: `perspective(600px) rotateY(${e}deg)`, offset: 1 },
        ],
        { duration: f.duration, delay: f.delay, fill: 'both' },
      );
    }
    anim.onfinish = finish;
    anim.oncancel = finish;
    return () => {
      stop(anim);
      flipAnim?.cancel();
      show();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Enquanto espera a vez, o DON!! que sai do deck fica sobre ele mostrando o verso (como o próprio deck).
  return (
    <div ref={ref} className="flight-don" style={vars({ '--dw': `${f.from.w}px`, width: `${f.from.w}px`, height: `${f.from.h}px` })}>
      <div ref={inner} className="flight-inner" style={{ transform: `perspective(600px) rotateY(${f.flip === 'reveal' ? 180 : 0}deg)` }}>
        <span className="don-card flight-face front" />
        <span className={['don-card', 'back', 'flight-face', f.art ? 'art' : ''].join(' ')} />
      </div>
    </div>
  );
}

function BurstView({ b, onDone }: { b: Burst; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') {
      onDone(b.id);
      return;
    }
    // Começa invisível: com `fill: both`, o primeiro quadro aparece durante a espera.
    const anim = el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.35)', opacity: 0, offset: 0 },
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0.95, offset: 0.1 },
        { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 0, offset: 1 },
      ],
      { duration: b.duration, delay: b.delay, fill: 'both', easing: 'cubic-bezier(.2,.7,.3,1)' },
    );
    anim.onfinish = () => onDone(b.id);
    anim.oncancel = () => onDone(b.id);
    return () => stop(anim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const size = Math.max(b.at.w, b.at.h) * 1.5;
  return <div ref={ref} className={['burst', b.tone].join(' ')} style={{ left: b.at.x, top: b.at.y, width: size, height: size }} />;
}

function LabelView({ l, onDone }: { l: Label; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') {
      onDone(l.id);
      return;
    }
    const anim = el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0, offset: 0 },
        { transform: 'translate(-50%, -60%) scale(1.25)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%, -70%) scale(1)', opacity: 1, offset: 0.7 },
        { transform: 'translate(-50%, -110%) scale(0.95)', opacity: 0, offset: 1 },
      ],
      { duration: l.duration, delay: l.delay, fill: 'both', easing: 'ease-out' },
    );
    anim.onfinish = () => onDone(l.id);
    anim.oncancel = () => onDone(l.id);
    return () => stop(anim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={ref} className={['impact-label', l.tone].join(' ')} style={{ left: l.at.x, top: l.at.y }}>
      {l.text}
    </div>
  );
}

function SpotView({ s, onDone }: { s: Feature; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const base = s.stage;
  useLayoutEffect(() => {
    const el = ref.current;
    const show = holdHidden(s.hide);
    const finish = () => {
      show();
      onDone(s.id);
    };
    if (!el || typeof el.animate !== 'function') {
      finish();
      return;
    }
    const tIn = s.flyIn / s.duration;
    const tOut = (s.flyIn + s.hold) / s.duration;
    const tilt = s.bottom ? -7 : 7;
    const last = s.fade
      ? { transform: place(s.stage, base, { grow: 0.86 }), opacity: 0, offset: 1 }
      : { transform: place(s.to ?? s.from, base), opacity: 1, offset: 1 };
    const anim = el.animate(
      unwind([
        { transform: place(s.from, base), opacity: 1, offset: 0, easing: 'cubic-bezier(.2,.9,.3,1)' },
        { transform: place(s.stage, base, { tilt, grow: 1.06 }), opacity: 1, offset: tIn * 0.85, easing: 'ease-out' },
        { transform: place(s.stage, base), opacity: 1, offset: tIn },
        { transform: place(s.stage, base), opacity: 1, offset: tOut, easing: 'cubic-bezier(.5,0,.4,1)' },
        last,
      ]),
      { duration: s.duration, delay: s.delay, fill: 'both' },
    );
    // A carta de Vida sobe virada e desvira antes de chegar ao centro.
    const persp = 'perspective(900px)';
    const flipAnim =
      s.reveal && inner.current
        ? inner.current.animate(
            [
              { transform: `${persp} rotateY(180deg)`, offset: 0 },
              { transform: `${persp} rotateY(180deg)`, offset: tIn * 0.25, easing: 'ease-in-out' },
              { transform: `${persp} rotateY(0deg)`, offset: tIn * 0.9 },
              { transform: `${persp} rotateY(0deg)`, offset: 1 },
            ],
            { duration: s.duration, delay: s.delay, fill: 'both' },
          )
        : null;
    anim.onfinish = finish;
    anim.oncancel = finish;
    return () => {
      stop(anim);
      flipAnim?.cancel();
      show();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const def = cardDef(s.state, s.uid);
  const color = def.colors[0] ?? 'red';
  const plate = (
    <div className="spot-plate">
      <div className="plate-title">
        <span className="plate-icon">{s.tone === 'trigger' ? '⚡' : '✦'}</span>
        {s.title}
      </div>
      {s.text && <p className="plate-text">{s.text}</p>}
    </div>
  );
  if (s.tone === 'trigger') {
    return (
      <div
        ref={ref}
        className={['flight', 'spot', 'spot-trigger', `c-${color}`].join(' ')}
        style={vars({
          width: `${base.w}px`,
          height: `${base.h}px`,
          '--cw': `${base.w}px`,
          '--in': `${s.flyIn}ms`,
          '--hold': `${s.hold}ms`,
          '--out': `${s.back}ms`,
        })}
      >
        <div className="trigger-flash" />
        <div ref={inner} className="flight-inner" style={{ transform: 'perspective(900px) rotateY(180deg)' }}>
          <div className="flight-face front">
            <CardView state={s.state} uid={s.uid} eager />
          </div>
          <div className="flight-face back">
            <CardBack />
          </div>
        </div>
        <div className="trigger-seal">
          <b>
            <span className="seal-icon">⚡</span>TRIGGER!
          </b>
          <small>{s.subtitle}</small>
        </div>
        {plate}
      </div>
    );
  }
  return (
    <div
      ref={ref}
      className={['flight', 'spot', `spot-${s.tone}`, `c-${color}`].join(' ')}
      style={vars({
        width: `${base.w}px`,
        height: `${base.h}px`,
        '--cw': `${base.w}px`,
        '--in': `${s.flyIn}ms`,
        '--hold': `${s.hold}ms`,
        '--out': `${s.back}ms`,
      })}
    >
      <CardView state={s.state} uid={s.uid} eager />
      {s.tone === 'attack' ? (
        <div className={['spot-sash', s.bottom ? 'from-left' : 'from-right'].join(' ')}>
          <b>
            <span className="sash-icon">⚔</span>
            {s.title}
          </b>
          <small>{s.subtitle}</small>
        </div>
      ) : (
        plate
      )}
    </div>
  );
}
