// ST37-017 I'm Gonna Defeat You! (spoiler do Cardkaizoku): o site traz "Give up to 3 ..." no [Trigger], mas a
// imagem da carta diz "Give up to 1 of your opponent's Leader or Characters −3000 power during this turn.".
// SOURCE_TEXT_FIXES corrige o número; o texto mostrado, a tradução e o efeito passam a valer para 1 alvo.

import { describe, expect, it } from 'vitest';
import { parseCard } from '../src/cards';
import { fixCard } from '../src/errata';
import { translateCardPt } from '../src/i18n/render';
import type { CardData } from '../src/types';

/** A carta como veio do Cardkaizoku (15/12/2026). */
const fromSource: CardData = {
  id: 'ST37-017',
  name: "I'm Gonna Defeat You!",
  category: 'event',
  colors: ['red'],
  cost: 6,
  types: ['Alabasta', 'Straw Hat Crew'],
  text: "[Main] If the only Characters on your field are {Alabasta} type Characters, trash up to 1 of your opponent's Characters with 10000 base power or less.",
  trigger: "Give up to 3 of your opponent's Leader or Character cards -3000 power during this turn.",
};

describe('ST37-017 I\'m Gonna Defeat You!: o [Trigger] com o número da carta impressa', () => {
  const card = fixCard(fromSource);

  it('o texto do [Trigger] passa a dizer "up to 1"', () => {
    expect(card.trigger).toBe("Give up to 1 of your opponent's Leader or Character cards -3000 power during this turn.");
    expect(card.text).toBe(fromSource.text);
  });

  it('a tradução diz "até 1 Líder ou Personagem"', () => {
    const pt = translateCardPt(card);
    expect(pt.complete).toBe(true);
    expect(pt.trigger).toBe('Dê −3000 de poder a até 1 Líder ou Personagem do oponente durante este turno.');
  });

  it('o efeito do [Trigger] escolhe no máximo 1 alvo', () => {
    const parsed = parseCard(card);
    expect(parsed.unparsed).toEqual([]);
    expect(parsed.abilities.find((a) => a.timing === 'trigger')).toEqual({
      timing: 'trigger',
      steps: [{ do: 'power', target: { side: 'opponent', kinds: ['leader', 'character'], upTo: 1 }, amount: -3000, duration: 'turn' }],
    });
  });
});
