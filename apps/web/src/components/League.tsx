// Liga por pontos (roadmap E5), aberta pelo menu ou por `/?liga=<id>`: a classificação de jogadores e de
// bandos, como se pontua, os torneios da liga e o extrato "Meus pontos". Tudo vem calculado do servidor
// (`GET /api/leagues/:id`); admins têm a aba "Gerenciar" (LeagueAdmin.tsx).

import { useEffect, useState } from 'react';
import { api, type LeagueDetail, type LeagueEvent, type LeagueSummary, TOURNAMENT_STATUS_LABEL } from '../api';
import { useAuth } from '../auth';
import { daysLeft, fmtLeagueDay, fmtPoints, leagueToday, leagueUrl, weekdayName } from '../crewLink';
import { type Locale, type MessageKey, useLocale, useT } from '../i18n';
import { fmtDate, fmtWeekdayTime } from '../i18n/format';
import { CrewBadge, CrewName } from './CrewBadge';
import { LeagueManager, LeagueOrganizerPanel } from './LeagueAdmin';
import { LeaguePodium } from './LeaguePodium';
import { ACTIVITY_LABEL, breakdownLine, LEAGUE_STATUS_LABEL } from './leagueLabels';
import { PageMenu } from './AppShell';

type Tab = 'players' | 'crews' | 'rules' | 'tournaments' | 'mine' | 'manage';

const MEDALS = ['🥇', '🥈', '🥉'];
const rankCell = (rank: number | null) => (rank === null ? '—' : rank <= 3 ? `${MEDALS[rank - 1]} ${rank}` : String(rank));
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function League({
  initialId,
  onExit,
  onCrew,
  onCrews,
  onProfile,
  onTournament,
  onSelect,
}: {
  initialId?: string;
  /** Escolheu outra liga: o App põe no endereço. */
  onSelect?: (id: string) => void;
  onExit: () => void;
  onCrew: (id: string) => void;
  onCrews: () => void;
  onProfile: (playerId: string) => void;
  onTournament: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { user } = useAuth();
  const [leagues, setLeagues] = useState<LeagueSummary[] | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [id, setId] = useState<string | null>(initialId ?? null);
  // O endereço mudou por fora (Voltar do navegador, notificação): mostra a liga dele.
  useEffect(() => {
    if (initialId) setId(initialId);
  }, [initialId]);
  const [league, setLeague] = useState<LeagueDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState<Tab>('players');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadList = () =>
    api.leagues.list().then(
      (r) => {
        setLeagues(r.leagues);
        setCanManage(r.canManage);
        // Sem liga pedida: a primeira da lista (o servidor manda a que está em andamento na frente).
        setId((now) => now ?? r.leagues[0]?.id ?? null);
      },
      (e) => setError(message(e)),
    );
  const load = (leagueId: string) =>
    api.leagues.get(leagueId).then(
      (l) => {
        setLeague(l);
        setMissing(false);
        setError(null);
      },
      (e: unknown) => {
        if ((e as { status?: number })?.status === 404) setMissing(true);
        else setError(message(e));
      },
    );
  useEffect(() => {
    void loadList();
  }, [user?.id]);
  useEffect(() => {
    if (!id) return;
    setLeague((l) => (l?.id === id ? l : null));
    void load(id);
    // A classificação muda enquanto a tela está aberta (partidas, desafios, torneios).
    const timer = setInterval(() => document.visibilityState === 'visible' && void load(id), 60_000);
    return () => clearInterval(timer);
  }, [id, user?.id]);

  const copy = () => {
    if (!league) return;
    const url = leagueUrl(league.id);
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    (navigator.clipboard?.writeText(url).then(done, () => window.prompt(t('crew.copyPrompt'), url)) ?? window.prompt(t('crew.copyPrompt'), url));
  };

  const tabs: Array<[Tab, string]> = [
    ['players', t('league.tabPlayers')],
    ['crews', t('league.tabCrews')],
    ['rules', t('league.tabRules')],
    ['tournaments', t('league.tabTournaments')],
    ...(user ? ([['mine', t('league.tabMine')]] as Array<[Tab, string]>) : []),
    ...(canManage || league?.canOrganize ? ([['manage', t('league.tabManage')]] as Array<[Tab, string]>) : []),
  ];
  const period = (l: Pick<LeagueSummary, 'startsOn' | 'endsOn'>) => t('league.period', { from: fmtLeagueDay(l.startsOn, locale), to: fmtLeagueDay(l.endsOn, locale) });
  const when = (l: LeagueSummary | LeagueDetail) =>
    l.status === 'running'
      ? t('league.daysLeft', { n: daysLeft(l.endsOn, leagueToday()) })
      : l.status === 'upcoming'
        ? t('league.startsOn', { date: fmtLeagueDay(l.startsOn, locale) })
        : t(LEAGUE_STATUS_LABEL[l.status]);

  return (
    <div className="coverage league">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('watch.menu')}
        </button>
        <h2>{t('league.title')}</h2>
        <PageMenu />
      </header>
      <div className="coverage-body">
        {error && <div className="error">{error}</div>}
        {leagues === null && !error && <p className="muted">{t('common.loading')}</p>}
        {leagues && leagues.length > 1 && (
          <div className="seg tour-tabs league-pick">
            {leagues.map((l) => (
              <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => {
                  setId(l.id);
                  onSelect?.(l.id);
                }}
              >
                {l.name}
                {l.status !== 'running' && <span className="muted small"> · {t(LEAGUE_STATUS_LABEL[l.status])}</span>}
              </button>
            ))}
          </div>
        )}
        {leagues && leagues.length === 0 && !id && (
          <section className="menu-card">
            <h3>{t('league.noneTitle')}</h3>
            <p>{t('league.none')}</p>
            <button className="btn" onClick={onCrews}>
              {t('league.seeCrews')}
            </button>
          </section>
        )}
        {missing && (
          <section className="menu-card">
            <p>{t('league.notFound')}</p>
          </section>
        )}

        {league && (
          <>
            <section className="menu-card league-head">
              <div className="league-head-top">
                <h3>{league.name}</h3>
                <span className={`tour-badge league-status ${league.status}`}>{t(LEAGUE_STATUS_LABEL[league.status])}</span>
              </div>
              <p className="league-when">
                {period(league)} · <b>{when(league)}</b>
              </p>
              {league.tournamentsPlanned ? (
                <div className="league-progress" title={t('league.tournamentsOf', { done: league.tournamentsDone, planned: league.tournamentsPlanned })}>
                  <div className="league-progress-bar">
                    <i style={{ width: `${Math.min(100, (league.tournamentsDone / league.tournamentsPlanned) * 100)}%` }} />
                  </div>
                  <span className="small">{t('league.tournamentsOf', { done: league.tournamentsDone, planned: league.tournamentsPlanned })}</span>
                </div>
              ) : (
                league.tournamentsLinked > 0 && <p className="muted small">{t('league.tournamentsDone', { n: league.tournamentsDone })}</p>
              )}
              {league.description && <p className="league-description">{league.description}</p>}
              {(league.sponsor || league.organizer) && (
                <div className="league-shop">
                  {league.sponsor?.logoUrl && <img src={league.sponsor.logoUrl} alt="" loading="lazy" />}
                  <span className="small">
                    {league.sponsor &&
                      (league.sponsor.url ? (
                        <a href={league.sponsor.url} target="_blank" rel="noopener noreferrer">
                          <b>{league.sponsor.name}</b>
                        </a>
                      ) : (
                        <b>{league.sponsor.name}</b>
                      ))}
                    {league.sponsor && league.organizer && ' · '}
                    {league.organizer && t('league.organizedBy', { name: league.organizer.name })}
                  </span>
                </div>
              )}
              {league.weekly?.enabled && league.status !== 'finished' && (
                <div className="league-weekly">
                  <p>
                    <b>{t('league.weeklyLine', { day: weekdayName(league.weekly.weekday, locale), time: league.weekly.time })}</b>
                  </p>
                  <p className="small">
                    {league.weekly.open ? (
                      <button type="button" className="text-link" onClick={() => onTournament(league.weekly!.open!)}>
                        {t('league.weeklyOpen')}
                      </button>
                    ) : league.weekly.nextAt ? (
                      t('league.weeklyNext', { date: fmtWeekdayTime(league.weekly.nextAt, locale) })
                    ) : (
                      t('league.weeklyNone')
                    )}
                  </p>
                </div>
              )}
              <div className="btn-row">
                <button className="btn small" onClick={copy}>
                  {copied ? t('crew.linkCopied') : t('league.copyLink')}
                </button>
                <button className="btn small" onClick={onCrews}>
                  {t('league.seeCrews')}
                </button>
              </div>
            </section>

            {league.final && <LeaguePodium league={league} onCrew={onCrew} />}

            <section className="menu-card league-me">
              {!league.me ? (
                <p>{t('league.loginNeeded')}</p>
              ) : (
                <>
                  <p>
                    {league.me.row && league.final
                      ? t('league.myFinalPlace', { rank: league.me.row.rank, points: fmtPoints(league.me.row.points, locale) })
                      : league.me.row
                      ? t('league.myPlace', { rank: league.me.row.rank, points: fmtPoints(league.me.row.points, locale) })
                      : league.status === 'finished'
                        ? t('league.myNoneFinished')
                        : t('league.myNone')}
                  </p>
                  {league.me.crew ? (
                    <p>
                      <CrewName crew={league.me.crew.crew} onOpen={onCrew}>
                        <b>{league.me.crew.crew.name}</b>
                      </CrewName>
                      {': '}
                      {league.me.crew.rank !== null
                        ? t('league.crewPlace', { rank: league.me.crew.rank, points: fmtPoints(league.me.crew.points, locale) })
                        : t('league.crewNone')}
                    </p>
                  ) : (
                    <p>
                      {t('league.noCrew')}{' '}
                      <button type="button" className="text-link" onClick={onCrews}>
                        {t('league.findCrew')}
                      </button>
                    </p>
                  )}
                </>
              )}
            </section>

            <div className="seg tour-tabs">
              {tabs.map(([key, label]) => (
                <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
                  {label}
                </button>
              ))}
            </div>

            {tab === 'players' && (
              <section className="menu-card">
                {league.standings.players.length === 0 ? (
                  <p className="muted">{league.status === 'upcoming' ? t('league.notStarted') : t('league.noPoints')}</p>
                ) : (
                  <table className="cov-table league-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>{t('league.colPlayer')}</th>
                        <th className="num">{t('league.colPoints')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {league.standings.players.map((p) => (
                        <tr key={p.userId} className={p.userId === league.me?.userId ? 'me' : ''}>
                          <td className="league-rank">{rankCell(p.rank)}</td>
                          <td>
                            <CrewName crew={p.crew} onOpen={onCrew}>
                              {p.playerId ? (
                                <button type="button" className="league-name" onClick={() => onProfile(p.playerId!)}>
                                  {p.name}
                                </button>
                              ) : (
                                <b>{p.name}</b>
                              )}
                            </CrewName>
                            <span className="muted small league-sub">{breakdownLine(t, locale, p.breakdown)}</span>
                          </td>
                          <td className="num league-points">{fmtPoints(p.points, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {league.players > league.standings.players.length && <p className="muted small">{t('league.topOnly', { n: league.standings.players.length, total: league.players })}</p>}
                {league.me?.row && !league.standings.players.some((p) => p.userId === league.me!.userId) && (
                  <p className="small">{t('league.myPlace', { rank: league.me.row.rank, points: fmtPoints(league.me.row.points, locale) })}</p>
                )}
              </section>
            )}

            {tab === 'crews' && (
              <section className="menu-card">
                {league.standings.crews.length === 0 ? (
                  <p className="muted">{t('league.noCrewPoints')}</p>
                ) : (
                  <table className="cov-table league-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>{t('league.colCrew')}</th>
                        <th className="num">{t('league.colPoints')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {league.standings.crews.map((c) => (
                        <tr key={c.crew.id} className={c.crew.id === league.me?.crew?.crew.id ? 'me' : ''}>
                          <td className="league-rank">{rankCell(c.rank)}</td>
                          <td>
                            <span className="crew-name">
                              <CrewBadge crew={c.crew} />
                              <button type="button" className="league-name" onClick={() => onCrew(c.crew.id)}>
                                {c.crew.name}
                              </button>
                            </span>
                            <span className="muted small league-sub">
                              {t('league.crewScorers', { n: c.scorers })}
                              {c.top.length > 0 && ` · ${c.top.map((s) => `${s.name} (${fmtPoints(s.points, locale)})`).join(', ')}`}
                            </span>
                          </td>
                          <td className="num league-points">{fmtPoints(c.points, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <p className="muted small">{league.rules.crewTop ? t('league.crewRuleTop', { n: league.rules.crewTop }) : t('league.crewRuleAll')}</p>
              </section>
            )}

            {tab === 'rules' && <RulesCard league={league} />}

            {tab === 'tournaments' && (
              <section className="menu-card">
                {league.tournaments.length === 0 ? (
                  <p className="muted">{t('league.noTournaments')}</p>
                ) : (
                  <ul className="league-tournaments">
                    {league.tournaments.map((tour) => (
                      <li key={tour.id}>
                        <span className="league-tournament-info">
                          <b>{tour.name}</b>
                          <span className="muted small">
                            {[
                              t(TOURNAMENT_STATUS_LABEL[tour.status]),
                              tour.finishedAt ? fmtDate(tour.finishedAt.replace(' ', 'T') + (tour.finishedAt.includes('T') ? '' : 'Z'), locale) : tour.startsAt ? fmtDate(tour.startsAt, locale) : null,
                              t('league.tournamentPlayers', { n: tour.players }),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {tour.champion && (
                            <span className="small">
                              🏆{' '}
                              <CrewName crew={tour.champion.crew} onOpen={onCrew}>
                                {tour.champion.name}
                              </CrewName>
                            </span>
                          )}
                        </span>
                        <button className="btn small" onClick={() => onTournament(tour.id)}>
                          {t('league.openTournament')}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="muted small">{t('league.tournamentsHint')}</p>
              </section>
            )}

            {tab === 'mine' && league.me && (
              <section className="menu-card">
                <h3>{t('league.mineTitle')}</h3>
                {league.me.events.length === 0 ? (
                  <p className="muted">{t('league.mineEmpty')}</p>
                ) : (
                  <ul className="league-events">
                    {league.me.events.map((e, i) => (
                      <li key={i}>
                        <span className="league-event-info">
                          <b>{t(ACTIVITY_LABEL[e.kind])}</b>
                          <span className="muted small">{eventDetail(e, locale)}</span>
                        </span>
                        <span className={`league-event-points ${e.points < 0 ? 'drop' : 'gain'}`}>
                          {e.points > 0 ? '+' : '−'}
                          {fmtPoints(Math.abs(e.points), locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="muted small">{t('league.mineHint')}</p>
              </section>
            )}
          </>
        )}

        {/* O Organizador da liga (sem ser admin): só o torneio da semana e os torneios dele. */}
        {tab === 'manage' && !canManage && league?.canOrganize && <LeagueOrganizerPanel league={league} onChanged={() => void load(league.id)} />}
        {tab === 'manage' && canManage && (
          <LeagueManager
            key={league?.id ?? 'new'}
            league={league}
            onSaved={(savedId) => {
              setId(savedId);
              void loadList();
              void load(savedId);
            }}
            onDeleted={() => {
              setLeague(null);
              setId(null);
              setTab('players');
              void loadList();
            }}
          />
        )}
        {/* Sem nenhuma liga ainda: o admin cria a primeira daqui. */}
        {!league && canManage && tab !== 'manage' && leagues && (
          <button className="btn primary" onClick={() => setTab('manage')}>
            {t('league.admin.new')}
          </button>
        )}
      </div>
    </div>
  );
}

/** A linha pequena de uma atividade do extrato: o torneio, o dia ou o motivo do ajuste. */
function eventDetail(e: LeagueEvent, locale: Locale): string {
  const day = e.day ? fmtLeagueDay(e.day, locale) : fmtDate(e.at, locale);
  return [e.tournament?.name, e.reason, day].filter(Boolean).join(' · ');
}

/** "Como pontuar": as atividades que valem nesta liga, com os pontos de cada uma, e as regras do bando. */
function RulesCard({ league }: { league: LeagueDetail }) {
  const t = useT();
  const active = league.activities.filter((a) => league.rules.points[a] > 0);
  const hint = (a: (typeof active)[number]) =>
    t(`league.activityHint.${a}` as MessageKey, {
      n: a === 'dailyStreak' ? league.limits.streakDays : a === 'tournamentFinal' ? league.limits.finalMinPlayers : a === 'tournamentTop4' ? league.limits.top4MinPlayers : league.rules.rankedWinsPerDay,
    });
  return (
    <section className="menu-card">
      <h3>{t('league.rulesTitle')}</h3>
      {active.length === 0 ? (
        <p className="muted">{t('league.rulesNone')}</p>
      ) : (
        <ul className="league-rules">
          {active.map((a) => (
            <li key={a}>
              <span className="league-rule-info">
                <b>{t(ACTIVITY_LABEL[a])}</b>
                <span className="muted small">
                  {a === 'rankedWin' && !league.rules.rankedWinsPerDay ? t('league.activityHint.rankedWinNoCap') : hint(a)}
                </span>
              </span>
              <span className="league-rule-points">{t('league.pointsN', { n: league.rules.points[a] })}</span>
            </li>
          ))}
        </ul>
      )}
      <ul className="muted small league-notes">
        <li>{t('league.noteSum')}</li>
        <li>{t('league.noteLogin')}</li>
        <li>{league.rules.crewTop ? t('league.crewRuleTop', { n: league.rules.crewTop }) : t('league.crewRuleAll')}</li>
        <li>{t('league.noteCrewTime')}</li>
      </ul>
    </section>
  );
}
