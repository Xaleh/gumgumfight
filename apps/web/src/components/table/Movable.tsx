// O balão de decisão que o jogador arrasta para onde atrapalha menos: a alça, a etiqueta "Fixado" com o
// "Voltar ao lugar" e o contorno do lugar de origem. As contas do limite e o que fica guardado no aparelho estão
// em ../../game/movable.ts.

import { type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Box, clampOffset, fromShare, isHome, loadSpot, type Offset, saveSpot, type Spot, toShare } from '../../game/movable';
import { useT } from '../../i18n';
import { useSettings } from '../../settings';

/** No corpo do balão, onde o arrasto não começa: o que já responde ao toque (botões, cartas). */
const NO_DRAG = 'button, a, input, select, textarea, [data-uid]';
/** Quanto o ponteiro anda até o arrasto começar (um toque parado não mexe no balão). */
const THRESHOLD = 4;
/** O passo das setas do teclado na alça (com Shift, quatro vezes isto). */
const NUDGE = 12;
/** Quanto dura a volta ao lugar de origem (a mesma do CSS, `.movable.gliding`). */
const GLIDE_MS = 220;
/** O contorno do lugar de origem passa isto do balão, para cada lado. */
const SPOT_PAD = 4;

const HOME: Offset = { x: 0, y: 0 };

const KEYS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** O deslocamento que está na tela agora (no meio da volta ao lugar, o valor do meio do caminho). */
function shiftOf(node: HTMLElement): Offset {
  const value = getComputedStyle(node).translate;
  if (!value || value === 'none') return HOME;
  const [x, y = '0'] = value.split(' ');
  return { x: parseFloat(x) || 0, y: parseFloat(y) || 0 };
}

const moved = (rect: Box, by: Offset): Box => ({ left: rect.left - by.x, top: rect.top - by.y, right: rect.right - by.x, bottom: rect.bottom - by.y });

/**
 * Um balão da mesa que se arrasta. Fora do lugar, ele leva a etiqueta "Fixado" e o botão de voltar; a posição fica
 * guardada no aparelho (`spot`) e vale nas próximas decisões. O balão nunca sai de `bounds`, e volta a caber
 * quando a tela muda de tamanho.
 */
export function Movable({
  spot,
  bounds,
  className,
  body,
  skirt = 0,
  children,
}: {
  spot: Spot;
  /** Seletor da área onde o balão pode ficar: um elemento em volta dele. */
  bounds: string;
  className: string;
  /** Arrasta pelo corpo todo (fora dos botões e das cartas), além da alça. */
  body?: boolean;
  /** Espaço (px) que a etiqueta "Fixado" ocupa embaixo do balão, quando ela fica do lado de fora dele. */
  skirt?: number;
  children: ReactNode;
}) {
  const t = useT();
  const { animations } = useSettings();
  const el = useRef<HTMLDivElement>(null);
  /** O deslocamento aplicado, em px. */
  const [pos, setPos] = useState<Offset>(HOME);
  const posRef = useRef(pos);
  /** O lugar que o jogador escolheu, em fração da área (`null`: o de origem). */
  const [want] = useState<{ current: Offset | null }>(() => ({ current: loadSpot(spot) }));
  const [dragging, setDragging] = useState(false);
  /** A volta ao lugar de origem desliza (só com as animações ligadas). */
  const [glide, setGlide] = useState(false);
  /** O contorno do lugar de origem, na caixa do pai do balão: durante o arrasto e com o ponteiro no "Voltar ao lugar". */
  const [home, setHome] = useState<CSSProperties | null>(null);
  const glideTimer = useRef<ReturnType<typeof setTimeout>>();
  /** Solta os ouvintes do arrasto em curso (a mesa pode fechar o balão no meio dele). */
  const release = useRef<(() => void) | null>(null);

  const apply = (next: Offset) => {
    posRef.current = next;
    setPos(next);
  };

  /** O balão no lugar de origem, a área onde ele cabe e o contorno do lugar de origem, medidos agora. */
  const measure = () => {
    const node = el.current;
    const area = node?.closest<HTMLElement>(bounds);
    if (!node || !area) return null;
    const shift = shiftOf(node);
    const own = moved(node.getBoundingClientRect(), shift);
    // A alça pode ficar para fora do balão: ela também tem de caber na área.
    const grip = node.querySelector<HTMLElement>(':scope > .move-grip')?.getBoundingClientRect();
    const whole = grip ? moved(grip, shift) : own;
    const parent = node.offsetParent?.getBoundingClientRect();
    const border = node.offsetParent instanceof HTMLElement ? { x: node.offsetParent.clientLeft, y: node.offsetParent.clientTop } : HOME;
    return {
      shift,
      area: area.getBoundingClientRect() as Box,
      home: {
        left: Math.min(own.left, whole.left),
        top: Math.min(own.top, whole.top),
        right: Math.max(own.right, whole.right),
        bottom: Math.max(own.bottom + skirt, whole.bottom),
      },
      spot: parent
        ? {
            left: own.left - parent.left - border.x - SPOT_PAD,
            top: own.top - parent.top - border.y - SPOT_PAD,
            width: own.right - own.left + SPOT_PAD * 2,
            height: own.bottom - own.top + SPOT_PAD * 2,
          }
        : null,
    };
  };

  const reset = () => {
    want.current = null;
    saveSpot(spot, null);
    clearTimeout(glideTimer.current);
    if (animations !== 'off' && (posRef.current.x || posRef.current.y)) {
      setGlide(true);
      glideTimer.current = setTimeout(() => setGlide(false), GLIDE_MS + 60);
    }
    setHome(null);
    apply(HOME);
  };

  /** O balão parou em `at`: perto do lugar de origem volta para ele; senão a posição fica guardada. */
  const settle = (at: Offset, area: Box) => {
    if (isHome(at)) return reset();
    want.current = toShare(at, area);
    saveSpot(spot, want.current);
  };

  const begin = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const m = measure();
    if (!m) return;
    release.current?.();
    const id = e.pointerId;
    const from = { x: e.clientX, y: e.clientY };
    let active = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      // O botão do mouse foi solto fora da janela (o `pointerup` não chegou): o arrasto acaba onde está.
      if (ev.pointerType === 'mouse' && ev.buttons === 0) return end(ev);
      const dx = ev.clientX - from.x;
      const dy = ev.clientY - from.y;
      if (!active) {
        if (Math.hypot(dx, dy) < THRESHOLD) return;
        active = true;
        clearTimeout(glideTimer.current);
        setGlide(false);
        setDragging(true);
        setHome(m.spot);
      }
      apply(clampOffset({ x: m.shift.x + dx, y: m.shift.y + dy }, m.home, m.area));
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      release.current = null;
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      stop();
      if (!active) return;
      setDragging(false);
      setHome(null);
      settle(posRef.current, m.area);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    release.current = stop;
  };

  /** As setas, com o foco na alça, andam com o balão. */
  const onKey = (e: KeyboardEvent) => {
    const dir = KEYS[e.key];
    if (!dir) return;
    // A tecla não chega aos atalhos da mesa.
    e.preventDefault();
    e.stopPropagation();
    const m = measure();
    if (!m) return;
    const step = e.shiftKey ? NUDGE * 4 : NUDGE;
    const next = clampOffset({ x: m.shift.x + dir[0] * step, y: m.shift.y + dir[1] * step }, m.home, m.area);
    setGlide(false);
    apply(next);
    settle(next, m.area);
  };

  // A posição guardada entra já na primeira pintura, e é refeita quando a área ou o balão mudam de tamanho
  // (a tela gira, a janela encolhe, o texto da pergunta troca): o balão nunca fica para fora.
  useLayoutEffect(() => {
    const node = el.current;
    const area = node?.closest<HTMLElement>(bounds);
    if (!node || !area) return;
    const fit = () => {
      if (release.current || !want.current) return;
      const m = measure();
      if (!m) return;
      const next = clampOffset(fromShare(want.current, m.area), m.home, m.area);
      const now = posRef.current;
      if (Math.abs(next.x - now.x) > 0.5 || Math.abs(next.y - now.y) > 0.5) apply(next);
    };
    fit();
    // O balão pode entrar com uma animação que o desloca (`pop-in`): a medida certa é a do fim dela.
    let live = true;
    for (const entry of node.getAnimations?.() ?? []) entry.finished.then(() => live && fit(), () => undefined);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    ro?.observe(node);
    ro?.observe(area);
    return () => {
      live = false;
      ro?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds]);

  useEffect(
    () => () => {
      release.current?.();
      clearTimeout(glideTimer.current);
    },
    [],
  );

  const away = pos.x !== 0 || pos.y !== 0;
  /** O contorno do lugar de origem com o ponteiro (ou o foco) no "Voltar ao lugar": mostra para onde o balão vai. */
  const showHome = () => setHome(measure()?.spot ?? null);
  const hideHome = () => {
    if (!dragging) setHome(null);
  };

  return (
    <>
      {home && away && (
        <span className="move-spot" style={home} aria-hidden="true">
          <small>{t('game.balloonSpot')}</small>
        </span>
      )}
      <div
        ref={el}
        className={[className, 'movable', body ? 'by-body' : '', away ? 'moved' : '', dragging ? 'dragging' : '', glide ? 'gliding' : ''].join(' ')}
        style={away || glide ? { translate: `${pos.x}px ${pos.y}px` } : undefined}
        onPointerDown={(e) => {
          if (!body || (e.target as HTMLElement).closest(NO_DRAG)) return;
          // A mesa não começa um gesto dela por baixo do arrasto.
          e.stopPropagation();
          begin(e);
        }}
      >
        <button
          type="button"
          className="move-grip"
          aria-label={t('game.balloonMove')}
          title={t('game.balloonMove')}
          onPointerDown={(e) => {
            e.stopPropagation();
            begin(e);
          }}
          onKeyDown={onKey}
        >
          <svg viewBox="0 0 8 14" width="8" height="14" fill="currentColor" aria-hidden="true">
            {[2, 7, 12].flatMap((cy) => [2, 6].map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.25" />))}
          </svg>
        </button>
        {away && (
          <span className="move-chip">
            <span className="move-pinned">
              <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 3h6l-1 6 4 4H6l4-4-1-6zM12 13v8" />
              </svg>
              {t('game.balloonPinned')}
            </span>
            <button type="button" className="move-reset" onClick={reset} onPointerEnter={showHome} onPointerLeave={hideHome} onFocus={showHome} onBlur={hideHome}>
              ↺ {t('game.balloonReset')}
            </button>
          </span>
        )}
        {children}
      </div>
    </>
  );
}
