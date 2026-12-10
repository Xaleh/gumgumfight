import { buildCardDef, type CardData, type CardDef, type CardStatus } from '@gumgum/engine';
import { Fragment, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { GLOSSARY, lessonNumber } from '../game/tutorial/lessons';
import { splitTerms } from '../game/tutorial/terms';
import { hasKey, type MessageKey, useT, useTryT } from '../i18n';
import { cardText, useSettings } from '../settings';
import { StaticCard, StatusTag, statusText, statusUntil } from './CardView';

const CATEGORY: Record<CardDef['category'], MessageKey> = {
  leader: 'card.cat.leader',
  character: 'card.cat.character',
  event: 'card.cat.event',
  stage: 'card.cat.stage',
};

/**
 * Mensagem com elementos no lugar dos `{nome}` (links, negrito, código): passe `t(chave)` sem parâmetros
 * e os elementos em `slots`. Parâmetros sem elemento ficam como estão.
 */
export function fillSlots(message: string, slots: Record<string, ReactNode>): ReactNode {
  return message.split(/\{(\w+)\}/).map((part, i) => <Fragment key={i}>{i % 2 ? (part in slots ? slots[part] : `{${part}}`) : part}</Fragment>);
}

/** Nome, atributos e texto da carta no idioma escolhido (com "ver original"); `statuses` = efeitos temporários em campo. */
export function CardTextInfo({ def, power, cost, statuses }: { def: CardDef; power?: number; cost?: number; statuses?: CardStatus[] }) {
  const { locale } = useSettings();
  const t = useT();
  const tryT = useTryT();
  const [showOriginal, setShowOriginal] = useState(false);
  useEffect(() => setShowOriginal(false), [def.id]);
  /** Termo do glossário aberto (toque num termo entre colchetes do texto). */
  const [term, setTerm] = useState<string | null>(null);
  useEffect(() => setTerm(null), [def.id]);
  const shown = cardText(def, showOriginal ? 'en' : locale);
  const translated = locale === 'pt-BR' && shown.source !== 'original';

  return (
    <div className="detail-text">
      <div className="detail-name">{def.name}</div>
      <div className="muted small">
        {def.id} · {t(CATEGORY[def.category])} · {def.types.join(' / ')}
        {def.attributes?.length ? ` · ${def.attributes.join('/')}` : ''}
      </div>
      <div className="detail-stats">
        {def.cost !== undefined && (
          <span>
            {cost !== undefined && cost !== def.cost
              ? t('card.costNPrinted', { n: cost, printed: def.cost })
              : t('card.costN', { n: cost ?? def.cost })}
          </span>
        )}
        {def.life !== undefined && <span>{t('card.lifeN', { n: def.life })}</span>}
        {def.power !== undefined && (
          <span>
            {power !== undefined && power !== def.power
              ? t('card.powerNBase', { n: power, base: def.power })
              : t('card.powerN', { n: power ?? def.power })}
          </span>
        )}
        {def.counter ? <span>{t('card.counterN', { n: def.counter })}</span> : null}
      </div>
      {statuses && statuses.length > 0 && (
        <ul className="detail-statuses" aria-label={t('card.activeEffects')}>
          {statuses.map((s, i) => (
            <li key={i}>
              <StatusTag status={s} />
              <span>
                {statusText(s, tryT)} <span className="muted">{statusUntil(s, tryT)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {shown.text && (
        <p className="effect">
          <TermText text={shown.text} active={term} onTerm={setTerm} />
        </p>
      )}
      {shown.trigger && (
        <p className="effect trigger">
          <b>{t('card.trigger')}</b> <TermText text={shown.trigger} active={term} onTerm={setTerm} />
        </p>
      )}
      {term && <TermDefinition id={term} />}
      {locale === 'pt-BR' && (def.text || def.trigger) && (
        <p className="small muted translation-note">
          {translated && shown.source === 'partial' && <>{t('card.translationPartial')} </>}
          {translated && shown.source === 'auto' && <>{t('card.translationAuto')} </>}
          {translated && shown.source === 'manual' && <>{t('card.translationManual')} </>}
          <a onClick={() => setShowOriginal((v) => !v)}>{showOriginal ? t('card.seeTranslated') : t('card.seeOriginal')}</a>
        </p>
      )}
      {def.spoiler && (
        <p className="spoiler-note small">
          {fillSlots(t('card.spoilerNote'), {
            spoiler: <b>{t('card.spoilerWord')}</b>,
            source: def.spoiler.url ? (
              <a href={def.spoiler.url} target="_blank" rel="noreferrer noopener">
                {def.spoiler.source}
              </a>
            ) : (
              def.spoiler.source
            ),
          })}
        </p>
      )}
      {def.manual && (
        <p className="warn small">
          {def.abilities.some((a) => !a.manual && a.steps.length) ? t('card.manualPartial') : t('card.manualAll')}
        </p>
      )}
    </div>
  );
}

/** Texto da carta com os termos do glossário ([Blocker], [Ao Jogar], DON!! −1...) como botões. */
function TermText({ text, active, onTerm }: { text: string; active: string | null; onTerm: (id: string | null) => void }) {
  return (
    <>
      {splitTerms(text).map((p, i) =>
        p.term ? (
          <button
            key={i}
            type="button"
            className={['term-link', active === p.term ? 'on' : ''].join(' ')}
            aria-expanded={active === p.term}
            onClick={(e) => {
              e.stopPropagation();
              onTerm(active === p.term ? null : p.term!);
            }}
          >
            {p.text}
          </button>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}

/** Definição do glossário do tutorial e a lição que ensina o termo. */
function TermDefinition({ id }: { id: string }) {
  const t = useT();
  const g = GLOSSARY.find((x) => x.id === id);
  const def = `tutorial.term.${id}`;
  const lessonName = g ? `tutorial.${g.lesson}.name` : '';
  if (!g || !hasKey(def)) return null;
  return (
    <div className="term-def" role="note">
      <strong>{g.label}</strong> {t(def)}
      {hasKey(lessonName) && <span className="muted small"> {t('tutorial.termLesson', { n: lessonNumber(g.lesson), name: t(lessonName) })}</span>}
    </div>
  );
}

/** Painel de detalhes para uma carta fora de partida (construtor de deck). */
export function CardInfo({ card, emptyHint }: { card: CardData | null; emptyHint?: string }) {
  const t = useT();
  const def = useMemo(() => (card ? buildCardDef(card) : null), [card]);
  if (!def) return <div className="detail empty">{emptyHint ?? t('card.hoverHint')}</div>;
  return (
    <div className="detail">
      <div className="detail-card">
        <StaticCard card={card!} />
      </div>
      <CardTextInfo def={def} />
    </div>
  );
}

/** Carta ampliada em modal, com o texto do efeito (toque longo no construtor de deck). Fecha no fundo, no ✕ ou com Esc. */
export function StaticCardZoom({ card, onClose, className }: { card: CardData; onClose: () => void; className?: string }) {
  const t = useT();
  const def = useMemo(() => buildCardDef(card), [card]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={['modal-backdrop zoom-backdrop', className ?? ''].join(' ')} onClick={onClose}>
      <div className="zoom" role="dialog" aria-label={def.name} onClick={(e) => e.stopPropagation()}>
        <button className="zoom-close" onClick={onClose} aria-label={t('common.close')}>
          ✕
        </button>
        <div className="zoom-card">
          <StaticCard card={card} />
        </div>
        <div className="zoom-text">
          <CardTextInfo def={def} />
        </div>
      </div>
    </div>
  );
}

/**
 * Popover com a carta ampliada e o texto do efeito, ao lado do elemento sob o mouse (construtor de deck).
 * Fica à direita da carta quando cabe, senão à esquerda, sempre dentro da tela; não captura o mouse.
 * `placement="below"`: embaixo do elemento (ou em cima, se não couber), para um nome de carta no meio de um texto.
 */
export function CardHoverPreview({ card, anchor, placement = 'side' }: { card: CardData; anchor: HTMLElement; placement?: 'side' | 'below' }) {
  const def = useMemo(() => buildCardDef(card), [card]);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;
    if (placement === 'below') {
      const gap = 8;
      const fitsBelow = a.bottom + gap + h <= vh - pad;
      const fitsAbove = a.top - gap - h >= pad;
      const top = fitsBelow || !fitsAbove ? Math.min(vh - h - pad, a.bottom + gap) : a.top - gap - h;
      el.style.left = `${Math.max(pad, Math.min(vw - w - pad, a.left))}px`;
      el.style.top = `${Math.max(pad, top)}px`;
      return;
    }
    const gap = 14;
    let left = a.right + gap;
    if (left + w > vw - pad) left = a.left - gap - w;
    // Não cabe de nenhum lado (tela estreita): centraliza sobre a carta.
    if (left < pad) left = Math.max(pad, Math.min(vw - w - pad, a.left + a.width / 2 - w / 2));
    const top = Math.max(pad, Math.min(vh - h - pad, a.top + a.height / 2 - h / 2));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [card, anchor, placement]);
  if (!anchor.isConnected) return null;
  return (
    <div className="card-hover" ref={ref} role="tooltip" aria-live="polite">
      <div className="detail-card">
        <StaticCard card={card} />
      </div>
      <CardTextInfo def={def} />
    </div>
  );
}

/** Popover e zoom de carta, como no construtor de decks. */
export function useCardPeek() {
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const [hovered, setHoveredState] = useState<{ card: CardData; anchor: HTMLElement } | null>(null);
  const [zoom, setZoom] = useState<CardData | null>(null);
  const setHovered = useCallback((card: CardData | null, anchor?: HTMLElement) => setHoveredState(card && anchor ? { card, anchor } : null), []);
  useEffect(() => {
    if (!hovered) return;
    const off = () => setHoveredState(null);
    window.addEventListener('scroll', off, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', off, { capture: true });
  }, [hovered]);
  useEffect(() => {
    if (hovered && !hovered.anchor.isConnected) setHoveredState(null);
  });
  const layer = (
    <>
      {canHover && hovered && !zoom && <CardHoverPreview card={hovered.card} anchor={hovered.anchor} />}
      {zoom && <StaticCardZoom card={zoom} onClose={() => setZoom(null)} />}
    </>
  );
  return { canHover, setHovered, setZoom, layer };
}
