// Torneio da semana (roadmap E5, fase 3): a liga guarda um modelo (dia da semana, hora, nome e o formulário do
// torneio) e o relógio da liga cria o próximo torneio sozinho, já marcado na liga, com check-in e início automático
// (quem cuida do check-in, do início e do W.O. é o relógio dos torneios, `tournaments/clock.ts`).
//
// Um de cada vez: o próximo só nasce quando o anterior criado pelo modelo termina (ou é apagado). Ele cai no próximo
// dia e hora do modelo que estejam dentro do período da liga e a pelo menos `MIN_LEAD_MS` de agora, e a liga para de
// criar quando chega ao número de torneios previsto.

import type { DB } from '../db';
import { isPlayerError, type PlayerError, fail } from '../errors';
import { ensurePlayer } from '../stats/store';
import { accountOwnerKey, createsTournaments, getUser } from '../auth/store';
import { createTournament, getTournament } from '../tournaments/store';
import { parseInput, type TournamentBody } from '../tournaments/routes';
import {
  addAutoTournament,
  autoTournaments,
  dayStart,
  dayOf,
  type League,
  leagueShop,
  leagueStatus,
  leagueTournamentIds,
  listLeagues,
  shiftDay,
  type WeeklyTemplate,
} from './store';

/** O próximo torneio só é marcado com pelo menos isto de antecedência (o check-in abre 30 min antes do início). */
export const MIN_LEAD_MS = 60 * 60_000;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
/** Campos do formulário que o relógio preenche (o modelo não os guarda). O torneio da semana é sempre público: `private` também sai. */
const FILLED = ['name', 'startsAt', 'checkIn', 'autoStart', 'private', 'prize', 'sponsorId', 'ticketed', 'ticketUrl'] as const;

/** O relógio gravado no modelo da liga (minutos), ou null sem modelo ou sem a escolha. */
export const savedClockMin = (weekly: Pick<WeeklyTemplate, 'tournament'> | null | undefined): number | null => {
  const v = weekly?.tournament.clockMin;
  const n = v === null || v === undefined || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * O próximo dia e hora do modelo (ms), a partir de `from`, dentro do período da liga; null = não cabe mais nenhum.
 * O dia e a hora são os de Brasília (UTC−3, sem horário de verão), como o resto da liga.
 */
export function nextOccurrence(weekly: Pick<WeeklyTemplate, 'weekday' | 'time'>, league: Pick<League, 'startsOn' | 'endsOn'>, from: number): number | null {
  const m = TIME.exec(weekly.time);
  if (!m) return null;
  const offset = (Number(m[1]) * 60 + Number(m[2])) * 60_000;
  let day = dayOf(from) < league.startsOn ? league.startsOn : dayOf(from);
  for (let i = 0; i < 8 && day <= league.endsOn; i++, day = shiftDay(day, 1)) {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    const at = dayStart(day) + offset;
    if (weekday === weekly.weekday && at >= from) return at;
  }
  return null;
}

/**
 * Confere o modelo vindo do formulário. O torneio é validado como se fosse criado agora (mesmas regras de
 * `POST /api/tournaments`), com um nome e uma data de exemplo.
 */
export function parseWeekly(raw: unknown, savedBy: string, keepClockMin?: number | null): WeeklyTemplate | PlayerError {
  if (!raw || typeof raw !== 'object') return fail('invalidBody', 'Corpo inválido.');
  const b = raw as { enabled?: unknown; weekday?: unknown; time?: unknown; name?: unknown; tournament?: unknown };
  const weekday = Number(b.weekday);
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return fail('weeklyWeekdayInvalid', 'Escolha o dia da semana do torneio.');
  const time = typeof b.time === 'string' ? b.time.trim() : '';
  if (!TIME.test(time)) return fail('weeklyTimeInvalid', 'Escolha a hora do torneio (HH:MM).');
  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (name.length < 3) return fail('weeklyNameInvalid', 'Dê um nome aos torneios da semana (pelo menos 3 letras).');
  const tournament: Record<string, unknown> = { ...((b.tournament && typeof b.tournament === 'object' ? b.tournament : {}) as Record<string, unknown>) };
  for (const k of FILLED) delete tournament[k];
  const parsed = parseInput(
    { ...(tournament as TournamentBody), name: `${name} #1`, startsAt: new Date(Date.now() + 86_400_000).toISOString(), checkIn: true, autoStart: true },
    keepClockMin,
  );
  if (isPlayerError(parsed)) return parsed;
  return { enabled: b.enabled !== false, weekday, time, name, tournament, savedBy };
}

export interface WeeklyResult {
  /** Torneios criados nesta volta: liga → torneio. */
  created: Array<{ league: string; tournament: string; startsAt: string }>;
}

/** Cria o próximo torneio da semana das ligas que precisam (uma volta do relógio). */
export function weeklyTick(db: DB, now: number): WeeklyResult {
  const out: WeeklyResult = { created: [] };
  for (const league of listLeagues(db)) {
    if (!league.published) continue;
    const status = leagueStatus(league, dayOf(now));
    if (status !== 'running' && status !== 'upcoming') continue;
    const shop = leagueShop(db, league.id);
    const weekly = shop.weekly;
    if (!weekly?.enabled) continue;
    const auto = autoTournaments(db, league.id);
    // Um de cada vez: o anterior criado pelo modelo ainda não terminou.
    if (auto.some((t) => t.status !== 'finished')) continue;
    if (league.tournamentsPlanned && leagueTournamentIds(db, league.id).length >= league.tournamentsPlanned) continue;
    const at = nextOccurrence(weekly, league, now + MIN_LEAD_MS);
    if (at === null) continue;
    // Quem organiza: o Organizador da liga (se ainda tiver o perfil) ou quem salvou o modelo.
    const owner = [shop.organizerId, weekly.savedBy].find((id) => id && createsTournaments(getUser(db, id)?.role));
    if (!owner) continue;
    // O relógio do modelo já foi validado ao salvar (e continua valendo se foi salvo antes das opções de hoje).
    const input = parseInput(
      {
        ...(weekly.tournament as TournamentBody),
        name: `${weekly.name} #${auto.length + 1}`,
        startsAt: new Date(at).toISOString(),
        checkIn: true,
        autoStart: true,
      },
      savedClockMin(weekly),
    );
    if (isPlayerError(input)) continue;
    // A loja parceira da liga aparece também na página do torneio.
    ensurePlayer(db, accountOwnerKey(owner));
    const t = createTournament(db, { ...input, sponsorId: shop.sponsorId }, owner);
    addAutoTournament(db, league.id, t.id);
    out.created.push({ league: league.id, tournament: t.id, startsAt: getTournament(db, t.id)!.startsAt! });
  }
  return out;
}
