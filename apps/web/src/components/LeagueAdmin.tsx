// Administração da liga por pontos (só admins; roadmap E5): criar e editar a liga (período, quantos torneios,
// os pontos de cada atividade), marcar os torneios que contam e dar ajustes manuais de pontos.
// Aparece na aba "Gerenciar" da tela da Liga e na aba "Liga" da Administração.

import { type FormEvent, useEffect, useState } from 'react';
import {
  api,
  type CrewSummary,
  LEAGUE_ACTIVITIES,
  type LeagueActivity,
  type LeagueCandidate,
  type LeagueDetail,
  type LeagueInput,
  type LeagueRules,
  type LeagueSummary,
  TOURNAMENT_STATUS_LABEL,
} from '../api';
import { fmtPoints, leagueToday } from '../crewLink';
import { type MessageKey, useLocale, useT } from '../i18n';
import { ACTIVITY_LABEL, LEAGUE_STATUS_LABEL } from './leagueLabels';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** A pontuação sugerida para uma liga nova (a mesma do servidor). */
const DEFAULT_RULES: LeagueRules = {
  points: { tournamentJoin: 1, tournamentWin: 2, tournamentFinal: 1, tournamentTop4: 0.5, tournamentMatchWin: 0, daily: 0.5, dailyStreak: 1, rankedWin: 0.25, firstMatch: 0.25 },
  rankedWinsPerDay: 4,
  crewTop: 0,
};

const shiftDay = (day: string, delta: number) => new Date(Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);

interface Draft {
  name: string;
  description: string;
  startsOn: string;
  endsOn: string;
  /** Texto do campo (vazio = sem número definido). */
  tournamentsPlanned: string;
  points: Record<LeagueActivity, string>;
  rankedWinsPerDay: string;
  crewTop: string;
  published: boolean;
}

const draftOf = (league: LeagueDetail | null): Draft => {
  const rules = league?.rules ?? DEFAULT_RULES;
  const today = leagueToday();
  return {
    name: league?.name ?? '',
    description: league?.description ?? '',
    startsOn: league?.startsOn ?? today,
    endsOn: league?.endsOn ?? shiftDay(today, 29),
    tournamentsPlanned: league?.tournamentsPlanned ? String(league.tournamentsPlanned) : '',
    points: Object.fromEntries(LEAGUE_ACTIVITIES.map((a) => [a, String(rules.points[a])])) as Record<LeagueActivity, string>,
    rankedWinsPerDay: String(rules.rankedWinsPerDay),
    crewTop: String(rules.crewTop),
    published: league?.published ?? false,
  };
};

const num = (text: string) => Number(text.replace(',', '.'));

/** O que o formulário manda para o servidor (que confere tudo de novo). */
const inputOf = (d: Draft): LeagueInput => ({
  name: d.name,
  description: d.description.trim() || null,
  startsOn: d.startsOn,
  endsOn: d.endsOn,
  tournamentsPlanned: d.tournamentsPlanned.trim() ? Number(d.tournamentsPlanned) : null,
  rules: {
    points: Object.fromEntries(LEAGUE_ACTIVITIES.map((a) => [a, num(d.points[a] || '0')])) as Record<LeagueActivity, number>,
    rankedWinsPerDay: Number(d.rankedWinsPerDay || '0'),
    crewTop: Number(d.crewTop || '0'),
  },
  published: d.published,
});

/**
 * Editor de uma liga (`league`) ou de uma liga nova (null). `onSaved` recebe o id para a tela recarregar.
 * Com a liga já criada, abaixo do formulário ficam os torneios que contam e os ajustes de pontos.
 */
export function LeagueManager({ league, onSaved, onDeleted }: { league: LeagueDetail | null; onSaved: (id: string) => void; onDeleted: () => void }) {
  const t = useT();
  const [creating, setCreating] = useState(!league);
  const [draft, setDraft] = useState<Draft>(() => draftOf(league));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const editing = creating ? null : league;
  useEffect(() => {
    setDraft(draftOf(editing));
    setSaved(false);
  }, [editing?.id, creating]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setSaved(false);
    setDraft((d) => ({ ...d, [key]: value }));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const input = inputOf(draft);
    (editing ? api.leagues.update(editing.id, input) : api.leagues.create(input))
      .then(({ id }) => {
        setSaved(true);
        setCreating(false);
        onSaved(id);
      })
      .catch((err) => setError(message(err)))
      .finally(() => setBusy(false));
  };
  const remove = () => {
    if (!editing || !window.confirm(t('league.admin.deleteConfirm', { name: editing.name }))) return;
    setBusy(true);
    api.leagues
      .remove(editing.id)
      .then(onDeleted, (err) => setError(message(err)))
      .finally(() => setBusy(false));
  };

  return (
    <>
      <section className="menu-card league-admin">
        <div className="league-head-top">
          <h3>{editing ? t('league.admin.editTitle') : t('league.admin.newTitle')}</h3>
          {league && (
            <button type="button" className="btn small" onClick={() => setCreating((v) => !v)}>
              {creating ? t('common.cancel') : t('league.admin.new')}
            </button>
          )}
        </div>
        <form className="tour-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="league-name">{t('league.admin.name')}</label>
            <input id="league-name" className="admin-search" value={draft.name} maxLength={60} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="league-description">{t('league.admin.description')}</label>
            <textarea id="league-description" rows={3} maxLength={600} value={draft.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="tour-form-row">
            <div className="field">
              <label htmlFor="league-start">{t('league.admin.startsOn')}</label>
              <input id="league-start" type="date" className="admin-search" value={draft.startsOn} onChange={(e) => set('startsOn', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="league-end">{t('league.admin.endsOn')}</label>
              <input id="league-end" type="date" className="admin-search" value={draft.endsOn} min={draft.startsOn} onChange={(e) => set('endsOn', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="league-planned">{t('league.admin.tournamentsPlanned')}</label>
              <input
                id="league-planned"
                type="number"
                inputMode="numeric"
                min={1}
                max={200}
                className="admin-search"
                value={draft.tournamentsPlanned}
                placeholder="—"
                onChange={(e) => set('tournamentsPlanned', e.target.value)}
              />
            </div>
          </div>
          <p className="small muted">{t('league.admin.datesHint')}</p>

          <h4>{t('league.admin.pointsTitle')}</h4>
          <p className="small muted">{t('league.admin.pointsHint')}</p>
          <div className="league-points-grid">
            {LEAGUE_ACTIVITIES.map((a) => (
              <label key={a} className="league-points-field" title={t(`league.admin.activityHelp.${a}` as MessageKey)}>
                <span>
                  {t(ACTIVITY_LABEL[a])}
                  <span className="muted small">{t(`league.admin.activityHelp.${a}` as MessageKey)}</span>
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={1000}
                  step={0.05}
                  className="admin-search"
                  value={draft.points[a]}
                  aria-label={t(ACTIVITY_LABEL[a])}
                  onChange={(e) => set('points', { ...draft.points, [a]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <div className="tour-form-row">
            <div className="field">
              <label htmlFor="league-cap">{t('league.admin.rankedCap')}</label>
              <input id="league-cap" type="number" inputMode="numeric" min={0} max={100} className="admin-search" value={draft.rankedWinsPerDay} onChange={(e) => set('rankedWinsPerDay', e.target.value)} />
              <p className="small muted">{t('league.admin.zeroNoLimit')}</p>
            </div>
            <div className="field">
              <label htmlFor="league-crewtop">{t('league.admin.crewTop')}</label>
              <input id="league-crewtop" type="number" inputMode="numeric" min={0} max={100} className="admin-search" value={draft.crewTop} onChange={(e) => set('crewTop', e.target.value)} />
              <p className="small muted">{t('league.admin.crewTopHint')}</p>
            </div>
          </div>
          <label className="check">
            <input type="checkbox" checked={draft.published} onChange={(e) => set('published', e.target.checked)} />
            <span>
              {t('league.admin.published')} <span className="muted small">{t('league.admin.publishedHint')}</span>
            </span>
          </label>
          {error && <div className="error">{error}</div>}
          {saved && <div className="notice" role="status">{t('league.admin.saved')}</div>}
          <div className="btn-row">
            <button type="submit" className="btn primary" disabled={busy || draft.name.trim().length < 3}>
              {editing ? t('common.save') : t('league.admin.create')}
            </button>
            {editing && (
              <button type="button" className="btn danger" disabled={busy} onClick={remove}>
                {t('league.admin.delete')}
              </button>
            )}
          </div>
        </form>
      </section>
      {editing && <LeagueTournamentsAdmin league={editing} onChanged={() => onSaved(editing.id)} />}
      {editing && <LeagueAdjustmentsAdmin league={editing} onChanged={() => onSaved(editing.id)} />}
    </>
  );
}

/** Os torneios que contam para a liga: tirar um e marcar outro da lista dos mais recentes. */
function LeagueTournamentsAdmin({ league, onChanged }: { league: LeagueDetail; onChanged: () => void }) {
  const t = useT();
  const [candidates, setCandidates] = useState<LeagueCandidate[] | null>(null);
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = () => api.leagues.candidates(league.id).then((r) => setCandidates(r.tournaments), (e) => setError(message(e)));
  useEffect(() => {
    void load();
  }, [league.id, league.tournaments.length]);
  const run = (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    action()
      .then(() => {
        setPick('');
        onChanged();
      })
      .catch((e) => setError(message(e)))
      .finally(() => setBusy(false));
  };
  return (
    <section className="menu-card league-admin">
      <h3>{t('league.admin.tournamentsTitle')}</h3>
      <p className="small muted">{t('league.admin.tournamentsHint')}</p>
      {error && <div className="error">{error}</div>}
      {league.tournaments.length === 0 && <p className="muted small">{t('league.noTournaments')}</p>}
      <ul className="league-tournaments">
        {league.tournaments.map((tour) => (
          <li key={tour.id}>
            <span className="league-tournament-info">
              <b>{tour.name}</b>
              <span className="muted small">
                {t(TOURNAMENT_STATUS_LABEL[tour.status])} · {t('league.tournamentPlayers', { n: tour.players })}
                {tour.status === 'finished' && !tour.counted ? ` · ${t('league.admin.notCounted')}` : ''}
              </span>
            </span>
            <button className="btn small danger" disabled={busy} onClick={() => run(() => api.leagues.removeTournament(league.id, tour.id))}>
              {t('league.admin.removeTournament')}
            </button>
          </li>
        ))}
      </ul>
      <div className="league-admin-row">
        <select className="admin-search" value={pick} aria-label={t('league.admin.pickTournament')} onChange={(e) => setPick(e.target.value)}>
          <option value="">{candidates === null ? t('common.loading') : candidates.length ? t('league.admin.pickTournament') : t('league.admin.noCandidates')}</option>
          {candidates?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.official ? '⚓ ' : ''}
              {c.name} ({t(TOURNAMENT_STATUS_LABEL[c.status])}, {t('league.tournamentPlayers', { n: c.players })})
            </option>
          ))}
        </select>
        <button className="btn primary" disabled={busy || !pick} onClick={() => run(() => api.leagues.addTournament(league.id, pick))}>
          {t('league.admin.addTournament')}
        </button>
      </div>
    </section>
  );
}

/** Ajustes manuais: bônus ou desconto para um jogador (da classificação ou pelo id do perfil) ou para um bando. */
function LeagueAdjustmentsAdmin({ league, onChanged }: { league: LeagueDetail; onChanged: () => void }) {
  const t = useT();
  const locale = useLocale();
  const [kind, setKind] = useState<'player' | 'crew'>('player');
  const [target, setTarget] = useState('');
  const [profileId, setProfileId] = useState('');
  const [points, setPoints] = useState('1');
  const [reason, setReason] = useState('');
  const [crews, setCrews] = useState<CrewSummary[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (kind === 'crew' && !crews) api.crews.list().then((r) => setCrews(r.crews), (e) => setError(message(e)));
  }, [kind]);
  const run = (action: () => Promise<unknown>, after?: () => void) => {
    setBusy(true);
    setError(null);
    action()
      .then(() => {
        after?.();
        onChanged();
      })
      .catch((e) => setError(message(e)))
      .finally(() => setBusy(false));
  };
  // O campo aceita o id do perfil (p-…) ou o link do perfil colado inteiro.
  const pastedProfile = /p-[0-9a-f]{12}/i.exec(profileId)?.[0].toLowerCase();
  const who = kind === 'crew' ? (target ? { crewId: target } : null) : target ? { userId: target } : pastedProfile ? { playerId: pastedProfile } : null;
  const value = num(points);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!who) return;
    run(
      () => api.leagues.adjust(league.id, who, value, reason),
      () => {
        setReason('');
        setProfileId('');
      },
    );
  };
  return (
    <section className="menu-card league-admin">
      <h3>{t('league.admin.adjustTitle')}</h3>
      <p className="small muted">{t('league.admin.adjustHint')}</p>
      {error && <div className="error">{error}</div>}
      <form className="tour-form" onSubmit={submit}>
        <div className="seg small">
          <button
            type="button"
            className={kind === 'player' ? 'on' : ''}
            onClick={() => {
              setKind('player');
              setTarget('');
            }}
          >
            {t('league.colPlayer')}
          </button>
          <button
            type="button"
            className={kind === 'crew' ? 'on' : ''}
            onClick={() => {
              setKind('crew');
              setTarget('');
            }}
          >
            {t('league.colCrew')}
          </button>
        </div>
        <div className="tour-form-row">
          <div className="field">
            <label htmlFor="league-adjust-target">{kind === 'crew' ? t('league.colCrew') : t('league.colPlayer')}</label>
            <select id="league-adjust-target" className="admin-search" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">{kind === 'crew' ? t('league.admin.pickCrew') : t('league.admin.pickPlayer')}</option>
              {kind === 'crew'
                ? crews?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emblem} {c.name}
                    </option>
                  ))
                : league.standings.players.map((p) => (
                    <option key={p.userId} value={p.userId}>
                      {p.rank}. {p.name} ({fmtPoints(p.points, locale)})
                    </option>
                  ))}
            </select>
          </div>
          {kind === 'player' && !target && (
            <div className="field">
              <label htmlFor="league-adjust-profile">{t('league.admin.profileId')}</label>
              <input id="league-adjust-profile" className="admin-search" value={profileId} placeholder="p-0123456789ab" onChange={(e) => setProfileId(e.target.value)} />
            </div>
          )}
          <div className="field">
            <label htmlFor="league-adjust-points">{t('league.admin.adjustPoints')}</label>
            <input id="league-adjust-points" type="number" inputMode="decimal" step={0.05} min={-1000} max={1000} className="admin-search" value={points} onChange={(e) => setPoints(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="league-adjust-reason">{t('league.admin.adjustReason')}</label>
          <input id="league-adjust-reason" className="admin-search" value={reason} maxLength={200} placeholder={t('league.admin.adjustReasonPlaceholder')} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="btn-row">
          <button type="submit" className="btn primary" disabled={busy || !who || !Number.isFinite(value) || value === 0 || reason.trim().length < 3}>
            {t('league.admin.adjustAdd')}
          </button>
        </div>
      </form>
      {(league.adjustments ?? []).length > 0 && (
        <ul className="league-events">
          {league.adjustments!.map((a) => (
            <li key={a.id}>
              <span className="league-event-info">
                <b>
                  {a.crewId ? `${t('league.colCrew')}: ` : ''}
                  {a.target}
                </b>
                <span className="muted small">{a.reason}</span>
              </span>
              <span className={`league-event-points ${a.points < 0 ? 'drop' : 'gain'}`}>
                {a.points > 0 ? '+' : '−'}
                {fmtPoints(Math.abs(a.points), locale)}
              </span>
              <button className="btn small danger" disabled={busy} onClick={() => run(() => api.leagues.removeAdjustment(league.id, a.id))}>
                {t('league.admin.adjustRemove')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Aba "Liga" da Administração: escolhe uma liga (rascunhos incluídos) ou cria uma nova. */
export function LeagueAdminPanel() {
  const t = useT();
  const [leagues, setLeagues] = useState<LeagueSummary[] | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [league, setLeague] = useState<LeagueDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadList = () => api.leagues.list().then((r) => setLeagues(r.leagues), (e) => setError(message(e)));
  const load = (leagueId: string) => api.leagues.get(leagueId).then(setLeague, (e) => setError(message(e)));
  useEffect(() => {
    void loadList();
  }, []);
  useEffect(() => {
    setLeague(null);
    if (id) void load(id);
  }, [id]);
  return (
    <>
      <p className="muted small">{t('league.admin.intro')}</p>
      {error && <div className="error">{error}</div>}
      {leagues === null && !error && <p className="muted">{t('common.loading')}</p>}
      <div className="seg tour-tabs league-pick">
        {leagues?.map((l) => (
          <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => setId(l.id)}>
            {l.name}
            <span className="muted small"> · {t(LEAGUE_STATUS_LABEL[l.status])}</span>
          </button>
        ))}
        <button className={id === null ? 'on' : ''} onClick={() => setId(null)}>
          + {t('league.admin.new')}
        </button>
      </div>
      {(id === null || league) && (
        <LeagueManager
          key={id ?? 'new'}
          league={id ? league : null}
          onSaved={(savedId) => {
            setId(savedId);
            void loadList();
            void load(savedId);
          }}
          onDeleted={() => {
            setId(null);
            void loadList();
          }}
        />
      )}
    </>
  );
}
