// O que a tela inicial mostra de partidas abertas e de torneios em jogo. Uma conta pode jogar dois torneios ao
// mesmo tempo (uma mesa em cada aba ou aparelho), então há um atalho por torneio; fora dos torneios continua uma
// partida por vez. Sem React, para poder testar.

import type { ActiveRoom, TournamentMine } from './api';

export interface HomeMatches {
  /** Torneios com atalho próprio (check-in, entrar na sala, voltar ao jogo). */
  tournaments: TournamentMine[];
  /** Partidas em andamento sem atalho de torneio: a faixa "voltar à partida". */
  playing: ActiveRoom[];
  /** Sala à espera do oponente para mostrar (a de torneio já está no atalho dele). */
  waiting: ActiveRoom | null;
}

export function homeMatches(active: ActiveRoom[], entries: TournamentMine[]): HomeMatches {
  const playing = active.filter((r) => r.status === 'playing');
  // Jogando fora de um torneio, a mesa do torneio só abre quando essa partida acabar: o atalho dele espera.
  const tournaments = playing.some((r) => r.queue !== 'tournament') ? [] : entries;
  /** A sala é a mesa de um torneio que já tem atalho? (Sem o torneio na resposta, qualquer atalho serve.) */
  const covered = (r: ActiveRoom) =>
    r.queue === 'tournament' && (r.tournamentId === undefined ? tournaments.length > 0 : tournaments.some((e) => e.id === r.tournamentId));
  return {
    tournaments,
    playing: playing.filter((r) => !covered(r)),
    waiting: playing.length ? null : (active.find((r) => r.status === 'waiting' && !covered(r)) ?? null),
  };
}
