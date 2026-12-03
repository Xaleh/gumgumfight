// A escolha da ordem de cartas (`pending.arrange`: as que voltam para o fundo do deck numa busca, as do topo, a
// Vida): a fileira mostra a ordem que vale agora (a carta mais à esquerda fica mais acima na pilha), dá para
// arrastar as cartas para trocar a ordem e, sem mexer em nada, confirmar manda a ordem mostrada. Tocar nas cartas
// continua marcando a ordem com números (as marcadas vão na frente, as outras seguem na ordem da fileira); arrastar
// apaga as marcas, porque a fileira passa a ser a ordem.

import type { Pending } from '@gumgum/engine';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { useSettings } from '../../settings';

type Select = Extract<Pending, { kind: 'selectTargets' }>;

/** A escolha é só a ordem de todas as opções? */
export const isArrange = (p: Pending | null | undefined): p is Select & { arrange: true } =>
  p?.kind === 'selectTargets' && Boolean(p.ordered && p.arrange);

/**
 * A ordem mostrada numa escolha de ordem (`shown`, começa na ordem das opções do motor), a ordem que vai na resposta
 * (`order`: as marcadas primeiro, na ordem dos toques, e depois as outras na ordem mostrada) e `move`, que troca uma
 * carta de lugar na fileira e apaga as marcas. Fora de uma escolha de ordem, tudo vazio.
 */
export function useArrange(pending: Pending | null | undefined, picked: string[], setPicked: (uids: string[]) => void) {
  const arrange = isArrange(pending) ? pending : null;
  const [saved, setSaved] = useState<{ of: string; uids: string[] } | null>(null);
  const options = arrange?.options ?? [];
  // A ordem arrastada vale só para esta pergunta (outra pergunta começa de novo na ordem do motor). A pergunta é
  // reconhecida pelas cartas, não pelo objeto: na mesa online o estado chega de novo sem a pergunta mudar.
  const key = arrange ? `${arrange.source}|${options.join(',')}` : '';
  const shown = arrange && saved?.of === key ? saved.uids : options;
  const marked = picked.filter((u) => options.includes(u));
  const order = arrange ? [...marked, ...shown.filter((u) => !marked.includes(u))] : [];
  const move = (uid: string, to: number) => {
    if (!arrange) return;
    const rest = shown.filter((u) => u !== uid);
    rest.splice(Math.max(0, Math.min(to, rest.length)), 0, uid);
    setSaved({ of: key, uids: rest });
    if (picked.length) setPicked([]);
  };
  return { arrange, shown, order, move };
}

/** Quanto o dedo (ou o mouse) anda antes de a carta sair do lugar: menos que isso é um toque. */
const DRAG_START = 8;
/** As cartas que abrem espaço deslizam até o lugar novo (com as animações ligadas). */
const SLIDE_MS = 160;

/**
 * A fileira arrastável: `cards` na ordem mostrada e `render` desenha cada carta (com o toque e o destaque de
 * sempre). A carta segue o dedo; passando por cima de outra, toma o lugar dela (`onMove`). O toque longo para ler
 * continua com a mesa (o arrasto só começa quando o dedo anda).
 */
export function ArrangeCards({
  className,
  cards,
  onMove,
  render,
}: {
  className: string;
  cards: string[];
  onMove: (uid: string, to: number) => void;
  render: (uid: string) => ReactNode;
}) {
  const { animations } = useSettings();
  const box = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const press = useRef<{ uid: string; id: number; x: number; y: number; ox: number; oy: number; px: number; py: number; on: boolean } | null>(null);
  /** Onde cada carta estava antes da última troca (para deslizar as que abriram espaço). */
  const before = useRef<Map<string, DOMRect> | null>(null);
  const justDragged = useRef(false);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const slot = (uid: string) => box.current?.querySelector<HTMLElement>(`[data-arrange="${CSS.escape(uid)}"]`) ?? null;
  /** Leva a carta arrastada para baixo do dedo, descontando o quanto o lugar dela mudou na fileira. */
  const follow = () => {
    const p = press.current;
    const el = p?.on ? slot(p.uid) : null;
    if (!p || !el) return;
    el.style.transform = `translate(${p.px - p.x - (el.offsetLeft - p.ox)}px, ${p.py - p.y - (el.offsetTop - p.oy)}px)`;
  };

  /**
   * A carta (fora a arrastada) cujo lugar na fileira está sob o ponto. Conta o lugar de layout, sem a animação: a
   * carta que desliza para abrir espaço ainda passa sob o dedo, e trocar com ela desfaria a troca.
   */
  const slotAt = (x: number, y: number, except: string): string | undefined => {
    const b = box.current;
    if (!b) return undefined;
    const r = b.getBoundingClientRect();
    const left = r.left + b.clientLeft - b.scrollLeft;
    const top = r.top + b.clientTop - b.scrollTop;
    for (const el of b.querySelectorAll<HTMLElement>('[data-arrange]')) {
      if (el.dataset.arrange === except) continue;
      const l = left + el.offsetLeft;
      const t = top + el.offsetTop;
      if (x >= l && x <= l + el.offsetWidth && y >= t && y <= t + el.offsetHeight) return el.dataset.arrange;
    }
    return undefined;
  };

  useLayoutEffect(() => {
    follow();
    const prev = before.current;
    before.current = null;
    if (!prev || animations === 'off' || !box.current) return;
    for (const el of box.current.querySelectorAll<HTMLElement>('[data-arrange]')) {
      const uid = el.dataset.arrange!;
      const from = prev.get(uid);
      if (!from || uid === press.current?.uid) continue;
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (dx || dy) el.animate?.([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: SLIDE_MS, easing: 'ease-out' });
    }
  });

  const onPointerDown = (e: React.PointerEvent, uid: string) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || press.current) return;
    const el = e.currentTarget as HTMLElement;
    press.current = { uid, id: e.pointerId, x: e.clientX, y: e.clientY, ox: el.offsetLeft, oy: el.offsetTop, px: e.clientX, py: e.clientY, on: false };
    const move = (ev: PointerEvent) => {
      const p = press.current;
      if (!p || ev.pointerId !== p.id) return;
      p.px = ev.clientX;
      p.py = ev.clientY;
      if (!p.on) {
        if (Math.hypot(p.px - p.x, p.py - p.y) < DRAG_START) return;
        p.on = true;
        setDragging(p.uid);
      }
      ev.preventDefault();
      follow();
      const target = slotAt(p.px, p.py, p.uid);
      if (!target) return;
      const at = cardsRef.current.indexOf(target);
      if (at < 0) return;
      const rects = new Map<string, DOMRect>();
      for (const s of box.current!.querySelectorAll<HTMLElement>('[data-arrange]')) rects.set(s.dataset.arrange!, s.getBoundingClientRect());
      before.current = rects;
      onMoveRef.current(p.uid, at);
    };
    const end = (ev: PointerEvent) => {
      const p = press.current;
      if (!p || ev.pointerId !== p.id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      press.current = null;
      if (!p.on) return;
      const el = slot(p.uid);
      if (el) el.style.transform = '';
      setDragging(null);
      // O clique que o navegador manda depois de soltar não marca a carta.
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false), 60);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return (
    <div
      ref={box}
      className={[className, 'arrange', dragging ? 'arranging' : ''].join(' ')}
      onClickCapture={(e) => {
        if (!justDragged.current) return;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      {cards.map((uid) => (
        <div key={uid} className={['arrange-slot', dragging === uid ? 'dragging' : ''].join(' ')} data-arrange={uid} onPointerDown={(e) => onPointerDown(e, uid)}>
          {render(uid)}
        </div>
      ))}
    </div>
  );
}

