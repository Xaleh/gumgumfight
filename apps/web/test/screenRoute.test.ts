import { describe, expect, it } from 'vitest';
import { holdsBack, isTable, sameScreen, type Screen, screenFromUrl, screenSearch } from '../src/screenRoute';
import type { SandboxSpec } from '@gumgum/engine';
import type { GameSetup } from '../src/game/useGame';

const url = (search: string) => new URL(`https://gumgum.test/${search}`);
const roundTrip = (s: Screen) => screenFromUrl(url(screenSearch(s)));

describe('endereço de cada tela', () => {
  it('torneios: a lista, um torneio e o lobby dele, com o mesmo endereço do link e da notificação', () => {
    expect(screenSearch({ name: 'tournaments' })).toBe('?torneio');
    expect(screenSearch({ name: 'tournaments', id: 't-abc' })).toBe('?torneio=t-abc');
    expect(screenSearch({ name: 'tournaments', id: 't-abc', lobby: true })).toBe('?torneio=t-abc&lobby=1');
    expect(screenFromUrl(url('?torneio=t-abc'))).toEqual({ name: 'tournaments', id: 't-abc' });
    expect(screenFromUrl(url('?torneio=t-abc&lobby=1'))).toEqual({ name: 'tournaments', id: 't-abc', lobby: true });
    expect(screenFromUrl(url('?torneio'))).toEqual({ name: 'tournaments' });
    // Torneio privado: o código do convite fica no endereço (o login por redirecionamento volta para ele).
    expect(screenSearch({ name: 'tournaments', id: 't-abc', invite: 'Ab3_-xyz' })).toBe('?torneio=t-abc&acesso=Ab3_-xyz');
    expect(screenFromUrl(url('?torneio=t-abc&acesso=Ab3_-xyz'))).toEqual({ name: 'tournaments', id: 't-abc', invite: 'Ab3_-xyz' });
    expect(screenFromUrl(url('?torneio&acesso=x'))).toEqual({ name: 'tournaments' });
  });

  it('ida e volta: a tela lida do endereço é a mesma', () => {
    const screens: Screen[] = [
      { name: 'tournaments' },
      { name: 'tournaments', id: 't-1' },
      { name: 'profile', id: 'p-0123456789ab' },
      { name: 'league' },
      { name: 'league', id: 'l-0123456789' },
      { name: 'crews' },
      { name: 'crews', link: { id: 'c-0123456789' } },
      { name: 'crews', link: { code: 'ABCDEFGH' } },
      { name: 'daily' },
      { name: 'yonko' },
      { name: 'yonko', code: 'AB12CD' },
      { name: 'learn' },
      { name: 'stats' },
      { name: 'watch-list' },
      { name: 'builder' },
      { name: 'builder', link: { text: '1xOP01-001\n4xOP01-016', name: 'Meu deck', format: 'standard' } },
      { name: 'sandbox' },
      { name: 'sealed', hub: 'sealed' },
      { name: 'sealed', hub: 'draft' },
      { name: 'admin' },
      { name: 'team' },
      { name: 'coverage' },
      { name: 'cards' },
    ];
    for (const s of screens) expect(roundTrip(s)).toEqual(s);
  });

  it('a home e as mesas ficam no endereço da home; a partida online, no da sala', () => {
    const game: Screen = { name: 'game', setup: { mode: 'bot' } as GameSetup, key: 1 };
    expect(screenSearch({ name: 'menu' })).toBe('');
    expect(screenSearch(game)).toBe('');
    expect(screenSearch({ name: 'online', seat: { roomId: 'r-1', token: 'x' } })).toBe('?partida=r-1');
    // A partida precisa do assento, que vem do servidor: o endereço sozinho não abre a tela.
    expect(screenFromUrl(url('?partida=r-1'))).toBeNull();
    expect(screenFromUrl(url(''))).toBeNull();
    expect(screenFromUrl(url('?tela=nada'))).toBeNull();
  });

  it('desafio do dia sem o `=`', () => {
    expect(screenSearch({ name: 'daily' })).toBe('?desafio');
  });
});

describe('histórico', () => {
  const bot: Screen = { name: 'game', setup: { mode: 'bot' } as GameSetup, key: 1 };
  const replay: Screen = { name: 'game', setup: { mode: 'replay' } as GameSetup, key: 2 };

  it('mesas não são revisitadas; o Voltar do navegador não tira ninguém de uma partida em jogo', () => {
    expect(isTable(bot)).toBe(true);
    expect(isTable({ name: 'tournaments', id: 't-1' })).toBe(false);
    expect(holdsBack(bot)).toBe(true);
    expect(holdsBack(replay)).toBe(false);
    expect(holdsBack({ name: 'online', seat: { roomId: 'r', token: 't' } })).toBe(true);
    expect(holdsBack({ name: 'watch', target: { roomId: 'r', hands: false } })).toBe(false);
  });

  it('mesma tela: mesmo nome e mesmo endereço', () => {
    expect(sameScreen({ name: 'tournaments', id: 't-1' }, { name: 'tournaments', id: 't-1' })).toBe(true);
    expect(sameScreen({ name: 'tournaments', id: 't-1' }, { name: 'tournaments' })).toBe(false);
    expect(sameScreen({ name: 'menu' }, { name: 'menu', friendLink: { at: 1 } })).toBe(true);
    expect(sameScreen(bot, bot)).toBe(false);
  });

  it('o editor do Sandbox é uma tela só, com qualquer mesa (a volta da partida não empilha outra entrada)', () => {
    const spec: SandboxSpec = { turn: 2, active: 0, sides: [{ leader: { id: 'ST01-001' } }, { leader: { id: 'ST02-001' } }] };
    expect(screenSearch({ name: 'sandbox', spec })).not.toBe(screenSearch({ name: 'sandbox' }));
    expect(sameScreen({ name: 'sandbox' }, { name: 'sandbox', spec, from: 'learn' })).toBe(true);
    expect(sameScreen({ name: 'sandbox' }, { name: 'learn' })).toBe(false);
  });
});
