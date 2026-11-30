import { describe, expect, it } from 'vitest';
import { LEAGUE_ACTIVITIES } from '../src/api';
import { ACTIVITY_LABEL, breakdownLine, LEAGUE_STATUS_LABEL } from '../src/components/leagueLabels';
import { CREW_PARAM, crewInviteUrl, crewUrl, daysLeft, fmtLeagueDay, fmtPoints, LEAGUE_PARAM, leagueToday, leagueUrl, parseCrewParam, parseLeagueParam } from '../src/crewLink';
import { translate } from '../src/i18n';
import de from '../src/i18n/league/de';
import en from '../src/i18n/league/en';
import es from '../src/i18n/league/es';
import fr from '../src/i18n/league/fr';
import ja from '../src/i18n/league/ja';
import ptBR from '../src/i18n/league/pt-BR';

describe('links dos bandos (?bando=) e da liga (?liga=)', () => {
  it('bando: o id abre a página, o código de 8 letras é um convite e o resto abre só a lista', () => {
    expect(parseCrewParam(new URLSearchParams({ [CREW_PARAM]: 'c-0123456789' }))).toEqual({ id: 'c-0123456789' });
    expect(parseCrewParam(new URLSearchParams({ [CREW_PARAM]: ' C-0123456789 ' }))).toEqual({ id: 'c-0123456789' });
    expect(parseCrewParam(new URLSearchParams({ [CREW_PARAM]: 'abcdefgh' }))).toEqual({ code: 'ABCDEFGH' });
    // 0, O, 1 e I não existem nos códigos.
    for (const v of ['', 'ABCDEFG0', 'ABCDEFGI', 'c-123', '../api/admin', 'ABCDEFGHJ']) expect(parseCrewParam(new URLSearchParams({ [CREW_PARAM]: v }))).toEqual({});
    expect(parseCrewParam(new URLSearchParams())).toBeNull();
  });

  it('liga: com o id abre aquela liga; sem id, a liga em andamento', () => {
    expect(parseLeagueParam(new URLSearchParams({ [LEAGUE_PARAM]: 'L-0123456789' }))).toEqual({ id: 'l-0123456789' });
    expect(parseLeagueParam(new URLSearchParams({ [LEAGUE_PARAM]: '' }))).toEqual({});
    expect(parseLeagueParam(new URLSearchParams({ [LEAGUE_PARAM]: 't-0123456789' }))).toEqual({});
    expect(parseLeagueParam(new URLSearchParams())).toBeNull();
  });

  it('os endereços para compartilhar voltam ao mesmo lugar', () => {
    const base = 'https://gumgumfight.app';
    expect(crewUrl('c-0123456789', base)).toBe('https://gumgumfight.app/?bando=c-0123456789');
    expect(parseCrewParam(new URL(crewUrl('c-0123456789', base)).searchParams)).toEqual({ id: 'c-0123456789' });
    expect(parseCrewParam(new URL(crewInviteUrl('ABCDEFGH', base)).searchParams)).toEqual({ code: 'ABCDEFGH' });
    expect(parseLeagueParam(new URL(leagueUrl('l-0123456789', base)).searchParams)).toEqual({ id: 'l-0123456789' });
  });
});

describe('liga: pontos e datas na tela', () => {
  it('pontos com até duas casas, no idioma', () => {
    expect(fmtPoints(3, 'pt-BR')).toBe('3');
    expect(fmtPoints(0.5, 'pt-BR')).toBe('0,5');
    expect(fmtPoints(2.25, 'en')).toBe('2.25');
    expect(fmtPoints(-0.5, 'en')).toBe('-0.5');
  });

  it('o dia da liga não muda com o fuso do navegador', () => {
    expect(fmtLeagueDay('2026-12-01', 'pt-BR')).toBe('01/12/2026');
    expect(fmtLeagueDay('2026-12-31', 'en')).toBe('12/31/2026');
  });

  it('dias que faltam contam o de hoje; o dia vira à meia-noite de Brasília', () => {
    expect(daysLeft('2026-12-10', '2026-12-10')).toBe(1);
    expect(daysLeft('2026-12-10', '2026-12-01')).toBe(10);
    expect(daysLeft('2026-12-10', '2026-12-11')).toBe(0);
    expect(leagueToday(Date.parse('2026-12-02T02:59:59Z'))).toBe('2026-12-01');
    expect(leagueToday(Date.parse('2026-12-02T03:00:00Z'))).toBe('2026-12-02');
  });

  it('a linha de onde vieram os pontos junta as atividades em grupos e esconde os zerados', () => {
    const t = (key: Parameters<typeof translate>[1]) => translate('pt-BR', key);
    expect(
      breakdownLine(t, 'pt-BR', {
        tournamentJoin: { count: 2, points: 2 },
        tournamentWin: { count: 1, points: 2 },
        daily: { count: 3, points: 1.5 },
        dailyStreak: { count: 0, points: 0 },
        adjustment: { count: 1, points: -0.5 },
      }),
    ).toBe('Torneios 4 · Desafio do dia 1,5 · Ajustes -0,5');
    expect(breakdownLine(t, 'pt-BR', {})).toBe('');
  });
});

describe('dicionário dos bandos e da liga', () => {
  it('os seis idiomas têm as mesmas chaves do pt-BR e os mesmos parâmetros', () => {
    const params = (s: string) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();
    for (const dict of [en, es, ja, fr, de] as Array<Record<string, string>>) {
      expect(Object.keys(dict).sort()).toEqual(Object.keys(ptBR).sort());
      for (const [k, v] of Object.entries(ptBR)) expect(params(dict[k]), k).toEqual(params(v));
    }
  });

  it('toda atividade e toda situação da liga têm nome, e toda atividade tem a explicação', () => {
    const keys = new Set(Object.keys(ptBR));
    for (const key of [...Object.values(ACTIVITY_LABEL), ...Object.values(LEAGUE_STATUS_LABEL)]) expect(keys.has(key), key).toBe(true);
    for (const a of LEAGUE_ACTIVITIES) {
      expect(keys.has(`league.activityHint.${a}`), a).toBe(true);
      expect(keys.has(`league.admin.activityHelp.${a}`), a).toBe(true);
    }
  });
});
