// Links dos bandos e da liga (roadmap E5).
//   /?bando=c-0123456789   a página de um bando
//   /?bando=ABCDEFGH       o convite de um bando (o código de 8 letras que o capitão manda)
//   /?bando                a lista de bandos
//   /?liga=l-0123456789    uma liga (sem valor: a liga em andamento)

import type { Locale } from './i18n';

export const CREW_PARAM = 'bando';
export const LEAGUE_PARAM = 'liga';

const CREW_ID = /^c-[0-9a-f]{10}$/;
const LEAGUE_ID = /^l-[0-9a-f]{10}$/;
/** O alfabeto dos códigos de sala e de amigo (sem 0/O e 1/I). */
const CREW_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

/** O que o endereço pede dos bandos: a página de um, um convite ou só a lista. */
export interface CrewLink {
  id?: string;
  code?: string;
}

/** null = o endereço não fala de bandos. Um valor que não é id nem código abre só a lista. */
export function parseCrewParam(params: URLSearchParams): CrewLink | null {
  if (!params.has(CREW_PARAM)) return null;
  const v = params.get(CREW_PARAM)!.trim();
  if (CREW_ID.test(v.toLowerCase())) return { id: v.toLowerCase() };
  if (CREW_CODE.test(v.toUpperCase())) return { code: v.toUpperCase() };
  return {};
}

/** null = o endereço não fala da liga; `id` ausente = a liga em andamento. */
export function parseLeagueParam(params: URLSearchParams): { id?: string } | null {
  if (!params.has(LEAGUE_PARAM)) return null;
  const v = params.get(LEAGUE_PARAM)!.trim().toLowerCase();
  return LEAGUE_ID.test(v) ? { id: v } : {};
}

const origin = () => (typeof location === 'undefined' ? '' : location.origin);

export const crewUrl = (id: string, base = origin()) => `${base}/?${CREW_PARAM}=${encodeURIComponent(id)}`;
/** O link que o capitão manda: abre o bando e deixa entrar mesmo se ele for fechado. */
export const crewInviteUrl = (code: string, base = origin()) => `${base}/?${CREW_PARAM}=${encodeURIComponent(code)}`;
export const leagueUrl = (id: string, base = origin()) => `${base}/?${LEAGUE_PARAM}=${encodeURIComponent(id)}`;

/** Pontos da liga: até duas casas, sem zeros sobrando (1 · 0,5 · 2,25), no idioma em vigor. */
export const fmtPoints = (n: number, locale?: Locale) => n.toLocaleString(locale, { maximumFractionDigits: 2 });

/** Um dia da liga (AAAA-MM-DD, sem fuso) como data curta no idioma: o dia não muda com o fuso do navegador. */
export const fmtLeagueDay = (day: string, locale?: Locale) => new Date(`${day}T12:00:00Z`).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });

/** Dias que faltam para a liga acabar, contando hoje (0 = já acabou). `today`: AAAA-MM-DD no fuso da liga. */
export function daysLeft(endsOn: string, today: string): number {
  const d = Math.round((Date.parse(`${endsOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) + 1;
  return Math.max(0, d);
}

/** Hoje no fuso da liga (horário de Brasília, como o desafio do dia). */
export const leagueToday = (now = Date.now()) => new Date(now - 3 * 3_600_000).toISOString().slice(0, 10);

/** O nome do dia da semana no idioma (0 = domingo … 6 = sábado). */
export const weekdayName = (weekday: number, locale?: Locale) =>
  // 4 de janeiro de 2026 é um domingo: soma o dia da semana.
  new Date(Date.UTC(2026, 0, 4 + weekday, 12)).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' });
