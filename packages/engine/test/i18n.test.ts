import { describe, expect, it } from 'vitest';
import { translateToPt } from '../src/i18n/pt';
import { cards } from './helpers';

describe('tradução automática para português', () => {
  it('traduz por completo os textos dos decks iniciais', () => {
    for (const c of cards) {
      for (const t of [c.text, c.trigger].filter(Boolean) as string[]) {
        const r = translateToPt(t);
        expect(r.complete, `${c.id}: ${r.text}`).toBe(true);
      }
    }
  });

  it('traduz modelos comuns', () => {
    expect(translateToPt("[On Play] K.O. up to 1 of your opponent's Characters with a cost of 3 or less.").text).toBe(
      '[Ao Jogar] Nocauteie (K.O.) até 1 Personagem do oponente com custo 3 ou menos.',
    );
    expect(translateToPt('[DON!! x1] [When Attacking] [Once Per Turn] Draw 1 card.').text).toBe(
      '[DON!! x1] [Ao Atacar] [Uma Vez por Turno] Compre 1 carta.',
    );
    expect(translateToPt('[Activate: Main] [Once Per Turn] ③ (You may rest the specified number of DON!! cards in your cost area.): Set this Leader as active.').text).toBe(
      '[Ativar: Principal] [Uma Vez por Turno] ③ (Você pode virar a quantidade indicada de DON!! da sua área de custo.): Deixe este Líder ativo.',
    );
  });

  it('traduz "Leader or Characters" (redação das cartas novas) como "Leader or Character cards"', () => {
    const cases: Array<[string, string]> = [
      [
        "Give up to 1 of your opponent's Leader or Characters −3000 power during this turn.",
        'Dê −3000 de poder a até 1 Líder ou Personagem do oponente durante este turno.',
      ],
      [
        "Give up to 2 of your opponent's Leader or Characters −1000 power during this turn.",
        'Dê −1000 de poder a até 2 Líderes ou Personagens do oponente durante este turno.',
      ],
      [
        'Up to 1 of your Leader or Characters gains +4000 power during this battle.',
        'Até 1 dos seus Líderes ou Personagens recebe +4000 de poder durante esta batalha.',
      ],
      [
        'Up to 1 of your {Alabasta} type Leader or Characters gains +2000 power during this turn.',
        'Até 1 dos seus Líderes ou Personagens do tipo {Alabasta} recebe +2000 de poder durante este turno.',
      ],
      ["Rest up to 1 of your opponent's Leader or Characters.", 'Vire até 1 Líder ou Personagem do oponente.'],
    ];
    for (const [en, pt] of cases) expect(translateToPt(en)).toEqual({ text: pt, complete: true });
  });

  it('traduz o bônus com "Give … +N power" (redação de promos e spoilers)', () => {
    const cases: Array<[string, string]> = [
      [
        '[On Play] Give up to 1 of your Characters +2000 power during this turn.',
        '[Ao Jogar] Dê +2000 de poder a até 1 dos seus Personagens durante este turno.',
      ],
      [
        'Give up to 1 of your Leader or Characters +1000 power during this battle.',
        'Dê +1000 de poder a até 1 dos seus Líderes ou Personagens durante esta batalha.',
      ],
      [
        'Give up to 2 of your {Alabasta} type Characters +1000 power during this turn.',
        'Dê +1000 de poder a até 2 dos seus Personagens do tipo {Alabasta} durante este turno.',
      ],
      ['Give up to 1 Character +3000 power for this turn.', 'Dê +3000 de poder a até 1 Personagem durante este turno.'],
    ];
    for (const [en, pt] of cases) expect(translateToPt(en)).toEqual({ text: pt, complete: true });
  });

  it('traduz "up to one" por extenso e "with an original power of N" (redação de promos não oficiais)', () => {
    const cases: Array<[string, string]> = [
      [
        'Give up to one of your Characters with an original power of 6000 +2000 power during this turn.',
        'Dê +2000 de poder a até 1 dos seus Personagens com 6000 de poder base durante este turno.',
      ],
      [
        "[On Play] K.O. up to one of your opponent's Characters with a cost of 3 or less.",
        '[Ao Jogar] Nocauteie (K.O.) até 1 Personagem do oponente com custo 3 ou menos.',
      ],
      ['[On Play] Draw up to two cards.', '[Ao Jogar] Compre até 2 cartas.'],
      [
        "K.O. up to 1 of your opponent's Characters with a base power of 5000 or less.",
        'Nocauteie (K.O.) até 1 Personagem do oponente com 5000 de poder base ou menos.',
      ],
    ];
    for (const [en, pt] of cases) expect(translateToPt(en)).toEqual({ text: pt, complete: true });
  });

  it('marca como parcial quando sobra inglês', () => {
    const r = translateToPt('[On Play] Swap the positions of all Characters on the field.');
    expect(r.complete).toBe(false);
    expect(r.text.startsWith('[Ao Jogar]')).toBe(true);
  });

  it('aceita <br> como quebra de linha', () => {
    expect(translateToPt('[Rush] (This card can attack on the turn in which it is played.)<br>[Blocker]').text).toContain('\n');
  });
});
