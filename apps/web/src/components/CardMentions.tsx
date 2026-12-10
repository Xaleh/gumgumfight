// As cartas citadas no texto de um guia viram um trecho sublinhado: com o mouse em cima (ou com o foco do teclado)
// aparece a carta com a imagem e o texto; o clique (e o toque, no celular) abre a carta ampliada. Quem acha as cartas
// no texto é `cardMentions.ts`; aqui fica o desenho, que o `Markdown` usa por contexto.

import type { CardData } from '@gumgum/engine';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import { CardHoverPreview, StaticCardZoom } from './CardInfo';
import { buildMentionIndex, findMentions } from './cardMentions';
import { MentionContext, type MentionRenderer } from './Markdown';

interface Peek {
  /** A carta sob o mouse, ao lado do elemento (uma carta da lista) ou embaixo dele (um nome no texto). */
  hover: (card: CardData | null, anchor?: HTMLElement, placement?: 'side' | 'below') => void;
  zoom: (card: CardData) => void;
}

const PeekContext = createContext<Peek | null>(null);

/** A carta sob o mouse e a carta ampliada do guia (dentro de um `CardMentionProvider`). */
export function useGuidePeek(): Peek {
  const peek = useContext(PeekContext);
  if (!peek) throw new Error('useGuidePeek fora de um CardMentionProvider');
  return peek;
}

function Mention({ card, children }: { card: CardData; children: ReactNode }) {
  const t = useT();
  const { hover, zoom } = useGuidePeek();
  return (
    <span
      className="card-mention"
      role="button"
      tabIndex={0}
      data-card={card.id}
      aria-label={t('timeroom.guide.seeCard', { name: card.name, id: card.id })}
      onMouseEnter={(e) => hover(card, e.currentTarget, 'below')}
      onMouseLeave={() => hover(null)}
      onFocus={(e) => hover(card, e.currentTarget, 'below')}
      onBlur={() => hover(null)}
      onClick={() => zoom(card)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        zoom(card);
      }}
    >
      {children}
    </span>
  );
}

/**
 * As cartas conhecidas do guia (as da lista e as citadas pelo número) para o texto dentro dele: o `Markdown` passa a
 * mostrar a carta de cada nome citado. `ownLeader`: o Líder do deck, que só vira menção pelo número.
 */
export function CardMentionProvider({
  cards,
  ownLeader,
  listIds,
  children,
}: {
  cards: readonly CardData[];
  ownLeader: string | null;
  /** Os números das cartas da lista do deck: entre duas cartas de mesmo apelido, vale a da lista. */
  listIds?: readonly string[];
  children: ReactNode;
}) {
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const [hovered, setHovered] = useState<{ card: CardData; anchor: HTMLElement; placement: 'side' | 'below' } | null>(null);
  const [zoomed, setZoomed] = useState<CardData | null>(null);
  const index = useMemo(() => buildMentionIndex(cards, ownLeader, listIds), [cards, ownLeader, listIds]);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const peek = useMemo<Peek>(
    () => ({
      hover: (card, anchor, placement = 'side') => setHovered(card && anchor ? { card, anchor, placement } : null),
      zoom: (card) => {
        setHovered(null);
        setZoomed(card);
      },
    }),
    [],
  );
  // A página rolou: a carta sai (ela fica presa à tela, não ao texto).
  useEffect(() => {
    if (!hovered) return;
    const off = () => setHovered(null);
    window.addEventListener('scroll', off, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', off, { capture: true });
  }, [hovered]);
  const render = useCallback<MentionRenderer>(
    (text, key) => {
      const found = findMentions(text, index);
      if (!found.length) return text;
      const out: ReactNode[] = [];
      let at = 0;
      found.forEach((m, i) => {
        const card = byId.get(m.id);
        if (!card) return;
        if (m.start > at) out.push(text.slice(at, m.start));
        out.push(
          <Mention key={`${key}-${i}`} card={card}>
            {text.slice(m.start, m.end)}
          </Mention>,
        );
        at = m.end;
      });
      if (at < text.length) out.push(text.slice(at));
      return out;
    },
    [index, byId],
  );
  return (
    <PeekContext.Provider value={peek}>
      <MentionContext.Provider value={render}>{children}</MentionContext.Provider>
      {canHover && hovered && !zoomed && hovered.anchor.isConnected && <CardHoverPreview card={hovered.card} anchor={hovered.anchor} placement={hovered.placement} />}
      {zoomed && <StaticCardZoom card={zoomed} className="dk-zoom" onClose={() => setZoomed(null)} />}
    </PeekContext.Provider>
  );
}
