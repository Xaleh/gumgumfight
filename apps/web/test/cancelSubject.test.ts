import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyAction, type CardData, createScenario, type DeckList, type GameConfig } from '@gumgum/engine';
import { describe, expect, it } from 'vitest';
import { cancelSubject } from '../src/components/table/shared';
import { translate } from '../src/i18n';

const DATA = join(__dirname, '../../../data');
const load = (p: string) => JSON.parse(readFileSync(join(DATA, p), 'utf8'));
const cards: CardData[] = ['st01', 'st03'].flatMap((set) => load(`cards/${set}.json`).cards as CardData[]);
const decks: [DeckList, DeckList] = [load('decks/st01-luffy.json'), load('decks/st03-crocodile.json')];
const config: GameConfig = { seed: 3, cards, players: [{ name: 'Você', deck: decks[0] }, { name: 'Bot', deck: decks[1], isBot: true }] };
const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) => translate('pt-BR', key, params);

// Chamado de torneio: o botão "Cancelar" na escolha de um efeito puxado pelo [Ao Jogar] de outra carta desfazia
// a jogada inteira sem dizer qual. O botão agora nomeia a ação que volta.
describe('o que o botão Cancelar desfaz', () => {
  it('na escolha do [Ao Jogar], nomeia a jogada da carta', () => {
    let s = createScenario(config, { turn: 5, active: 1, sides: [{ characters: ['ST01-013'] }, { hand: ['ST03-009'], donActive: 7 }] });
    s = applyAction(s, { type: 'playCard', player: 1, uid: s.players[1].hand[0] });
    expect(s.pending?.kind).toBe('selectTargets');
    expect(cancelSubject(t, s)).toBe('desfaz a jogada de Donquixote Doflamingo');
  });

  it('sem ação em andamento, cai no texto genérico', () => {
    const s = createScenario(config, { turn: 5, active: 0, sides: [{}, {}] });
    expect(cancelSubject(t, s)).toBe('desfaz a ação');
  });
});
