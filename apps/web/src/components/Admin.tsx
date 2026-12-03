import { useEffect, useState } from 'react';
import { type AdminUser, api, isDev, type Role, ROLE_LABEL } from '../api';
import { useAuth } from '../auth';
import type { GameSetup } from '../game/useGame';
import { type MessageKey, useT } from '../i18n';
import { PaymentsPanel, PotPanel, SponsorsPanel, SupporterEditor } from './AdminSupport';
import { DailyAdminPanel, DailyEditor, type EditorStart } from './DailyEditor';
import { DeckCleanupPanel } from './DeckCleanup';
import { LeagueAdminPanel } from './LeagueAdmin';
import { MonitorPanel } from './Monitor';
import { ReportsPanel } from './Reports';
import { TeamBotPanel } from './TeamBot';
import { TutorialFunnelPanel } from './TutorialFunnel';
import { PageMenu } from './AppShell';

/** O que cada perfil pode fazer: chave do dicionário. */
const ROLE_HELP: Record<Role, MessageKey> = {
  player: 'admin.roleHelp.player',
  streamer: 'admin.roleHelp.streamer',
  organizer: 'admin.roleHelp.organizer',
  admin: 'admin.roleHelp.admin',
  dev: 'admin.roleHelp.dev',
};

/** Administração (só admin e dev): perfis das contas, relatos de problemas das partidas, o funil do tutorial e o monitoramento. */
export function Admin({ onExit, onReplay }: { onExit: () => void; onReplay: (setup: GameSetup) => void }) {
  const t = useT();
  const { user, refresh } = useAuth();
  const [tab, setTab] = useState<'users' | 'reports' | 'tutorial' | 'daily' | 'league' | 'payments' | 'sponsors' | 'decks' | 'team' | 'monitor'>('users');
  /** Editor de desafios do dia aberto (ocupa a tela inteira: a gravação joga na mesa). */
  const [dailyEditor, setDailyEditor] = useState<{ start: EditorStart | null } | null>(null);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    const timer = setTimeout(() => {
      api.admin
        .users(query)
        .then((u) => !stop && (setUsers(u), setError(null)))
        .catch((e) => !stop && setError(e instanceof Error ? e.message : String(e)));
    }, 250);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [query]);

  const change = async (u: AdminUser, role: Role) => {
    setSaving(u.id);
    setError(null);
    try {
      const saved = await api.admin.setRole(u.id, role);
      setUsers((list) => list?.map((x) => (x.id === u.id ? { ...x, role: saved.role } : x)) ?? null);
      // Promoveu a si mesmo a Dev: a barra de conta e o menu passam a mostrar as funções de desenvolvimento.
      if (u.id === user?.id) await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(null);
    }
  };

  const changeTeam = async (u: AdminUser, team: boolean) => {
    setSaving(u.id);
    setError(null);
    try {
      const saved = await api.admin.setTeam(u.id, team);
      setUsers((list) => list?.map((x) => (x.id === u.id ? { ...x, team: saved.team } : x)) ?? null);
      if (u.id === user?.id) await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(null);
    }
  };

  if (dailyEditor) return <DailyEditor start={dailyEditor.start} onClose={() => setDailyEditor(null)} onSaved={() => setDailyEditor(null)} />;

  return (
    <div className="coverage admin">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('admin.menu')}
        </button>
        <h2>{t('admin.title')}</h2>
        <PageMenu />
      </header>
      <div className="coverage-body">
        <div className="seg tour-tabs">
          <button className={tab === 'users' ? 'on' : ''} onClick={() => setTab('users')}>
            {t('admin.tabUsers')}
          </button>
          <button className={tab === 'reports' ? 'on' : ''} onClick={() => setTab('reports')}>
            {t('admin.tabReports')}
          </button>
          <button className={tab === 'tutorial' ? 'on' : ''} onClick={() => setTab('tutorial')}>
            {t('tutorial.admin.tab')}
          </button>
          <button className={tab === 'daily' ? 'on' : ''} onClick={() => setTab('daily')}>
            {t('daily.title')}
          </button>
          <button className={tab === 'league' ? 'on' : ''} onClick={() => setTab('league')}>
            {t('league.admin.tab')}
          </button>
          <button className={tab === 'payments' ? 'on' : ''} onClick={() => setTab('payments')}>
            {t('admin.tabPayments')}
          </button>
          <button className={tab === 'sponsors' ? 'on' : ''} onClick={() => setTab('sponsors')}>
            {t('admin.tabSponsors')}
          </button>
          <button className={tab === 'decks' ? 'on' : ''} onClick={() => setTab('decks')}>
            {t('decks.cleanup.tab')}
          </button>
          <button className={tab === 'team' ? 'on' : ''} onClick={() => setTab('team')}>
            {t('admin.tabTeam')}
          </button>
          <button className={tab === 'monitor' ? 'on' : ''} onClick={() => setTab('monitor')}>
            {t('monitor.tab')}
          </button>
        </div>
        {tab === 'monitor' && <MonitorPanel />}
        {tab === 'team' && <TeamBotPanel onReplay={onReplay} admin dev={isDev(user?.role)} />}
        {tab === 'reports' && <ReportsPanel onReplay={onReplay} />}
        {tab === 'tutorial' && <TutorialFunnelPanel />}
        {tab === 'daily' && <DailyAdminPanel onOpen={(start) => setDailyEditor({ start })} />}
        {tab === 'league' && <LeagueAdminPanel />}
        {tab === 'payments' && (
          <>
            <PaymentsPanel />
            <PotPanel />
          </>
        )}
        {tab === 'sponsors' && <SponsorsPanel />}
        {tab === 'decks' && <DeckCleanupPanel />}
        {tab === 'users' && (
          <>
            <ul className="role-help muted small">
              {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
                <li key={r}>
                  <b>{t(ROLE_LABEL[r])}</b>: {t(ROLE_HELP[r])}
                </li>
              ))}
              <li>
                <b>{t('admin.supportHelpLabel')}</b>: {t('admin.supportHelp')}
              </li>
              <li>
                <b>{t('admin.teamHelpLabel')}</b>: {t('admin.teamHelp')}
              </li>
            </ul>
            <input className="admin-search" value={query} placeholder={t('admin.searchPlaceholder')} onChange={(e) => setQuery(e.target.value)} />
            {error && <div className="error">{error}</div>}
            {users === null && !error && <p className="muted">{t('common.loading')}</p>}
            {users?.length === 0 && <p className="muted">{t('admin.noAccounts')}</p>}
            <div className="admin-users">
              {users?.map((u) => (
                <article key={u.id} className="admin-user">
                  <span className="admin-user-banner">
                    {u.picture ? (
                      <img src={u.picture} alt="" referrerPolicy="no-referrer" loading="lazy" />
                    ) : (
                      <span className="admin-user-initial" aria-hidden="true">
                        {(u.name ?? u.email ?? '?').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className={['role-tag', u.role].join(' ')}>{t(ROLE_LABEL[u.role])}</span>
                    {u.team && <span className="team-tag admin-user-team">{t('team.tag')}</span>}
                    <b className="admin-user-name">{u.name ?? t('admin.googleAccount')}</b>
                  </span>
                  <div className="admin-user-body">
                    <span className="admin-user-nick small" title={u.nickname ?? undefined}>
                      <span className="muted">{t('admin.nickname')}</span> {u.nickname ? <b>{u.nickname}</b> : <span className="muted">{t('admin.noNickname')}</span>}
                    </span>
                    {u.email && (
                      <span className="admin-user-email muted small" title={u.email}>
                        {u.email}
                      </span>
                    )}
                    <label className="admin-user-role muted small" title={u.id === user?.id ? t('admin.selfRoleTitle') : t(ROLE_HELP[u.role])}>
                      {t('admin.role')}
                      <select value={u.role} disabled={saving === u.id} onChange={(e) => change(u, e.target.value as Role)}>
                        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                          <option key={r} value={r} disabled={u.id === user?.id && r !== 'dev' && r !== u.role}>
                            {t(ROLE_LABEL[r])}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="admin-user-role admin-team muted small" title={t('admin.teamHelp')}>
                      <input type="checkbox" checked={u.team} disabled={saving === u.id} onChange={(e) => changeTeam(u, e.target.checked)} />
                      {t('admin.team')}
                    </label>
                    <SupporterEditor
                      key={`${u.supporterTier}-${u.supporterUntil}`}
                      u={u}
                      onSaved={(saved) => {
                        setUsers((list) => list?.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)) ?? null);
                        if (saved.id === user?.id) void refresh();
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
