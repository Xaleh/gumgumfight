// Chaves do dicionário da liga usadas pela tela (League.tsx), pelo painel do admin (LeagueAdmin.tsx) e pela Home.

import type { LeagueEventKind, LeaguePlayerRow, LeagueStatus } from '../api';
import { fmtPoints } from '../crewLink';
import type { Locale, MessageKey, Translate } from '../i18n';

export const LEAGUE_STATUS_LABEL: Record<LeagueStatus, MessageKey> = {
  draft: 'league.status.draft',
  upcoming: 'league.status.upcoming',
  running: 'league.status.running',
  finished: 'league.status.finished',
};

/** Nome de cada atividade que dá pontos. */
export const ACTIVITY_LABEL: Record<LeagueEventKind, MessageKey> = {
  tournamentJoin: 'league.activity.tournamentJoin',
  tournamentWin: 'league.activity.tournamentWin',
  tournamentFinal: 'league.activity.tournamentFinal',
  tournamentTop4: 'league.activity.tournamentTop4',
  tournamentMatchWin: 'league.activity.tournamentMatchWin',
  daily: 'league.activity.daily',
  dailyStreak: 'league.activity.dailyStreak',
  rankedWin: 'league.activity.rankedWin',
  firstMatch: 'league.activity.firstMatch',
  adjustment: 'league.activity.adjustment',
};

/** De onde vieram os pontos de um jogador, em quatro grupos (a linha pequena embaixo do nome). */
const GROUPS: Array<{ label: MessageKey; kinds: LeagueEventKind[] }> = [
  { label: 'league.group.tournaments', kinds: ['tournamentJoin', 'tournamentWin', 'tournamentFinal', 'tournamentTop4', 'tournamentMatchWin'] },
  { label: 'league.group.daily', kinds: ['daily', 'dailyStreak'] },
  { label: 'league.group.matches', kinds: ['rankedWin', 'firstMatch'] },
  { label: 'league.group.adjustment', kinds: ['adjustment'] },
];

/** "Torneios 3 · Desafio do dia 2,5": os grupos que renderam (ou tiraram) pontos. */
export function breakdownLine(t: Translate, locale: Locale, breakdown: LeaguePlayerRow['breakdown']): string {
  return GROUPS.map(({ label, kinds }) => ({ label, points: kinds.reduce((n, k) => n + (breakdown[k]?.points ?? 0), 0) }))
    .filter((g) => g.points !== 0)
    .map((g) => `${t(g.label)} ${fmtPoints(Math.round(g.points * 100) / 100, locale)}`)
    .join(' · ');
}
