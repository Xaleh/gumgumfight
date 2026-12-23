import { describe, expect, it } from 'vitest';
import type { ActiveRoom, TournamentMine } from '../src/api';
import { homeMatches } from '../src/homeMatches';

const room = (roomId: string, status: ActiveRoom['status'], queue: ActiveRoom['queue'], tournamentId?: string): ActiveRoom => ({
  roomId,
  token: `t-${roomId}`,
  status,
  queue,
  code: queue === 'private' ? 'ABC123' : null,
  ...(tournamentId ? { tournamentId } : {}),
});
const entry = (id: string): TournamentMine => ({
  id,
  name: `Copa ${id}`,
  status: 'running',
  startsAt: null,
  checkInOpensAt: null,
  checkedIn: false,
  round: 1,
  label: 'Rodada 1',
  deadline: null,
  roundStarted: true,
  match: null,
});

describe('tela inicial: partidas abertas e torneios em jogo', () => {
  it('sem partida aberta: todos os torneios em jogo ganham atalho', () => {
    const [x, y] = [entry('x'), entry('y')];
    expect(homeMatches([], [x, y])).toEqual({ tournaments: [x, y], playing: [], waiting: null });
  });

  it('jogando um torneio: o atalho dele leva de volta à mesa, e o do outro torneio continua à mão', () => {
    const [x, y] = [entry('x'), entry('y')];
    expect(homeMatches([room('r1', 'playing', 'tournament', 'x')], [x, y])).toEqual({ tournaments: [x, y], playing: [], waiting: null });
  });

  it('duas mesas de torneio ao mesmo tempo: um atalho por torneio, sem faixa repetida', () => {
    const [x, y] = [entry('x'), entry('y')];
    const active = [room('r1', 'playing', 'tournament', 'x'), room('r2', 'playing', 'tournament', 'y')];
    expect(homeMatches(active, [x, y])).toEqual({ tournaments: [x, y], playing: [], waiting: null });
  });

  it('mesa de torneio sem atalho (os torneios ainda não chegaram): a faixa "voltar à partida" aparece', () => {
    const r1 = room('r1', 'playing', 'tournament', 'x');
    expect(homeMatches([r1], [])).toEqual({ tournaments: [], playing: [r1], waiting: null });
    // O atalho de outro torneio não cobre esta mesa.
    const y = entry('y');
    expect(homeMatches([r1], [y])).toEqual({ tournaments: [y], playing: [r1], waiting: null });
  });

  it('partida fora de torneio em andamento: só a faixa dela (o torneio espera a partida acabar)', () => {
    const r1 = room('r1', 'playing', 'casual');
    expect(homeMatches([r1], [entry('x')])).toEqual({ tournaments: [], playing: [r1], waiting: null });
  });

  it('sala em espera: a privada aparece; a de torneio já está no atalho do torneio', () => {
    const priv = room('r1', 'waiting', 'private');
    expect(homeMatches([priv], [])).toEqual({ tournaments: [], playing: [], waiting: priv });
    const x = entry('x');
    expect(homeMatches([room('r2', 'waiting', 'tournament', 'x')], [x])).toEqual({ tournaments: [x], playing: [], waiting: null });
    // Com uma partida em andamento, a sala em espera não disputa a atenção.
    expect(homeMatches([priv, room('r3', 'playing', 'tournament', 'x')], [x]).waiting).toBeNull();
  });

  it('servidor sem o torneio na sala (resposta antiga): qualquer atalho de torneio cobre a mesa', () => {
    const x = entry('x');
    expect(homeMatches([room('r1', 'playing', 'tournament')], [x])).toEqual({ tournaments: [x], playing: [], waiting: null });
  });
});
