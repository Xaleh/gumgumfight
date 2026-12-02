// Detalhamento do deck (plano Capitão): a taxa de vitória de cada carta e contra cada Líder, com as partidas
// de pessoas que usaram o deck salvo (todas as versões da lista). A curva de custo é calculada no navegador.
//
// Por carta, à moda dos sites de draft: partidas com a carta no deck, partidas em que ela passou pela mão
// ("comprada") e em que foi jogada, e a taxa de vitória em cada caso. Comparar "comprada" com "não comprada"
// mostra o quanto a carta puxa o resultado.

import type { DB } from '../db';

export interface DeckCardStats {
  id: string;
  /** Partidas com a carta na lista. */
  games: number;
  wins: number;
  /** Partidas em que a carta passou pela mão (inclui a mão inicial). */
  drawn: number;
  drawnWins: number;
  /** Partidas em que a carta foi jogada da mão (inclui Counter). */
  played: number;
  playedWins: number;
}

export interface DeckLeaderStats {
  leader: string;
  games: number;
  wins: number;
  draws: number;
  /** Partidas em que o deck começou jogando. */
  first: number;
  firstWins: number;
}

export interface DeckDetails {
  deckId: string;
  games: number;
  wins: number;
  draws: number;
  cards: DeckCardStats[];
  /** Contra cada Líder, do mais enfrentado para o menos. */
  leaders: DeckLeaderStats[];
}

const num = (v: unknown) => Number(v ?? 0);

export function deckDetails(db: DB, deckId: string): DeckDetails {
  const total = db
    .prepare(
      `SELECT COUNT(*) AS games, SUM(s.won) AS wins, SUM(m.winner IS NULL) AS draws
         FROM match_seats s JOIN matches m ON m.id = s.match_id
        WHERE s.deck_id = ? AND s.controller = 'human'`,
    )
    .get(deckId) as { games: number; wins: number | null; draws: number | null };
  const cards = (
    db
      .prepare(
        `SELECT c.card_id AS id, COUNT(*) AS games, SUM(s.won) AS wins,
                SUM(c.drawn > 0) AS drawn, SUM(CASE WHEN c.drawn > 0 THEN s.won ELSE 0 END) AS drawnWins,
                SUM(c.played > 0) AS played, SUM(CASE WHEN c.played > 0 THEN s.won ELSE 0 END) AS playedWins
           FROM match_seats s JOIN match_cards c ON c.match_id = s.match_id AND c.seat = s.seat
          WHERE s.deck_id = ? AND s.controller = 'human'
          GROUP BY c.card_id ORDER BY games DESC, c.card_id`,
      )
      .all(deckId) as Array<Record<string, unknown>>
  ).map(
    (r): DeckCardStats => ({
      id: String(r.id),
      games: num(r.games),
      wins: num(r.wins),
      drawn: num(r.drawn),
      drawnWins: num(r.drawnWins),
      played: num(r.played),
      playedWins: num(r.playedWins),
    }),
  );
  const leaders = (
    db
      .prepare(
        `SELECT s.opp_leader AS leader, COUNT(*) AS games, SUM(s.won) AS wins, SUM(m.winner IS NULL) AS draws,
                SUM(s.went_first) AS first, SUM(CASE WHEN s.went_first THEN s.won ELSE 0 END) AS firstWins
           FROM match_seats s JOIN matches m ON m.id = s.match_id
          WHERE s.deck_id = ? AND s.controller = 'human'
          GROUP BY s.opp_leader ORDER BY games DESC, s.opp_leader`,
      )
      .all(deckId) as Array<Record<string, unknown>>
  ).map(
    (r): DeckLeaderStats => ({
      leader: String(r.leader),
      games: num(r.games),
      wins: num(r.wins),
      draws: num(r.draws),
      first: num(r.first),
      firstWins: num(r.firstWins),
    }),
  );
  return { deckId, games: num(total.games), wins: num(total.wins), draws: num(total.draws), cards, leaders };
}
