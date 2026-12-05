// Seção "Cartas": o catálogo do construtor de decks só para consultar. A mesma busca e os mesmos
// filtros (CardFilterBar), a mesma grade e a mesma prévia ao passar o mouse; tocar ou clicar numa
// carta abre ela ampliada, com o texto (no construtor, o clique adiciona ao deck).

import { needsManual } from '@gumgum/engine';
import { useEffect, useMemo, useState } from 'react';
import { api, type ApiCard } from '../api';
import { parseCardQuery } from '../cardSearch';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import { PageMenu } from './AppShell';
import { CardFilterBar, type CardFilters, cardRarities, cardSetOf, matchesCardFilters, NO_FILTERS, useSearchAliases } from './CardFilterBar';
import { useCardPeek } from './CardInfo';
import { StaticCard } from './CardView';
import { LegalityBadge } from './DeckBuilder';

/** Cartas por página da grade ("Mostrar mais" traz outra página). */
const PAGE = 60;

export function CardGallery({ onExit }: { onExit: () => void }) {
  const t = useT();
  const [cards, setCards] = useState<ApiCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS);
  const [onlyAutomated, setOnlyAutomated] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const searchAliases = useSearchAliases();
  const narrow = useMediaQuery('(max-width: 1100px)');
  const peek = useCardPeek();

  useEffect(() => {
    api
      .cards()
      .then(setCards)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  // Filtro novo: a grade volta para a primeira página.
  useEffect(() => setLimit(PAGE), [filters, onlyAutomated]);

  const all = cards ?? [];
  const sets = useMemo(() => [...new Set(all.map(cardSetOf))].sort(), [all]);
  const spoilerSets = useMemo(() => new Set(all.filter((c) => c.spoiler).map(cardSetOf)), [all]);
  const rarities = useMemo(() => cardRarities(all), [all]);
  const filtered = useMemo(() => {
    const q = parseCardQuery(filters.query, searchAliases);
    return all.filter((c) => (!onlyAutomated || !needsManual(c)) && matchesCardFilters(c, filters, q)).sort((a, b) => a.id.localeCompare(b.id));
  }, [all, filters, searchAliases, onlyAutomated]);

  return (
    <div className="builder cards-page">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('watch.menu')}
        </button>
        <h2>{t('cards.title')}</h2>
        <PageMenu />
      </header>

      <section className="builder-catalog">
        <div className="catalog-top">
          <CardFilterBar
            value={filters}
            onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
            narrow={narrow}
            rarities={rarities}
            sets={sets}
            spoilerSets={spoilerSets}
            extraActive={onlyAutomated ? 1 : 0}
          >
            <label className="check">
              <input type="checkbox" checked={onlyAutomated} onChange={(e) => setOnlyAutomated(e.target.checked)} />
              {t('deck.onlyAutomated')}
            </label>
          </CardFilterBar>
          <div className="catalog-hint muted small">
            {peek.canHover ? t('cards.hintMouse') : t('cards.hintTouch')} {cards && t('deck.cardsCount', { n: filtered.length })}
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {!cards && !error && <div className="muted">{t('deck.loadingCards')}</div>}
        {cards && filtered.length === 0 && <div className="muted">{t('cards.none')}</div>}

        <div className="card-grid">
          {filtered.slice(0, limit).map((c) => (
            <div key={c.id} className="grid-cell">
              <StaticCard
                card={c}
                onClick={() => peek.setZoom(c)}
                onHover={peek.setHovered}
                onLongPress={peek.setZoom}
                badge={
                  <>
                    {needsManual(c) && (
                      <span className="manual-badge" title={t('deck.manualTitle')}>
                        ⚙
                      </span>
                    )}
                    <LegalityBadge id={c.id} />
                  </>
                }
              />
              <div className="grid-caption" title={c.name}>
                {c.id}
              </div>
            </div>
          ))}
        </div>
        {filtered.length > limit && (
          <button className="btn more" onClick={() => setLimit((l) => l + PAGE)}>
            {t('deck.showMore', { n: filtered.length - limit })}
          </button>
        )}
      </section>
      {peek.layer}
    </div>
  );
}
