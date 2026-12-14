// Construtor de decks na tela estreita (DeckBuilder.tsx): o catálogo e o deck dividem a tela pelas duas abas do
// rodapé, e a carta que já está no deck ganha um "−" no próprio catálogo (no toque não existe botão direito).

import { expect, test } from './support/fixtures';
import { label } from './support/i18n';

test('construtor no celular: tira a carta pelo catálogo e troca de aba pelo rodapé @iphone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'no desktop o catálogo e o deck ficam lado a lado');
  await page.goto('/?tela=decks');
  await page.getByRole('button', { name: label('decks.library.new'), exact: true }).first().click();

  const catalog = page.locator('.builder-catalog');
  const cells = catalog.locator('.grid-cell');
  const tabs = page.getByRole('navigation', { name: label('decks.builder.sections') });
  const catalogTab = tabs.getByRole('button', { name: label('decks.builder.tabCatalog') });
  const deckTab = tabs.getByRole('button', { name: label('decks.builder.tabDeck') });

  // Sem Líder, a grade só tem Líderes: o primeiro vira o Líder do deck.
  await cells.first().locator('.card').click();
  await expect(deckTab).toContainText('0/50');
  await expect(catalogTab).toHaveAttribute('aria-current', 'page');

  // Duas cópias da primeira carta: a contagem do rodapé acompanha e a carta ganha o "−".
  const first = cells.first();
  const minus = first.getByRole('button', { name: label('deck.removeOne'), exact: true });
  await expect(minus).toBeHidden();
  await first.locator('.card').click();
  await first.locator('.card').click();
  await expect(deckTab).toContainText('2/50');
  await expect(first.locator('.copies')).toHaveText('2/4');

  // O "−" tira uma cópia por toque, sem sair do catálogo, e some com a última.
  await minus.click();
  await expect(deckTab).toContainText('1/50');
  await minus.click();
  await expect(deckTab).toContainText('0/50');
  await expect(minus).toBeHidden();

  // O rodapé troca de aba: no deck vazio, o convite leva de volta ao catálogo.
  await deckTab.click();
  await expect(deckTab).toHaveAttribute('aria-current', 'page');
  await expect(catalog).toBeHidden();
  const deck = page.locator('.builder-deck');
  await expect(deck).toBeVisible();
  await deck.locator('.dk-deck-empty').getByRole('button', { name: label('decks.builder.tabCatalog') }).click();
  await expect(catalog).toBeVisible();
  await expect(deck).toBeHidden();

  // A carta posta no catálogo aparece no deck, e o "−" de lá vale igual.
  await first.locator('.card').click();
  await deckTab.click();
  await deck.getByRole('button', { name: label('deck.removeOne'), exact: true }).first().click();
  await expect(deckTab).toContainText('0/50');
});
