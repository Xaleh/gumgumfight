// Bandos (roadmap E5): os times de jogadores. A lista (com busca), a criação, a entrada pela lista ou
// pelo convite (`/?bando=CÓDIGO`) e a página de cada bando, com os membros e o painel do capitão.
// Tudo é decidido no servidor (`/api/crews`): aqui só se mostra o que ele manda.

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { type AdminSponsor, api, type CrewDetail, isAdmin, type CrewInput, type CrewLeagueStanding, type CrewList, type CrewSummary } from '../api';
import { useAuth } from '../auth';
import { type CrewLink, crewInviteUrl, crewUrl, fmtLeagueDay, fmtPoints } from '../crewLink';
import { useLocale, useT } from '../i18n';
import { fmtBerries, fmtDate } from '../i18n/format';
import { crewLogo } from '../picture';
import { CrewBadge, CrewName } from './CrewBadge';
import { useFriends } from './Friends';
import { tierName } from './Online';
import { PageMenu } from './AppShell';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function Crews({
  link,
  onExit,
  onProfile,
  onLeague,
  onOpen,
}: {
  /** O que o endereço pediu: um bando, um convite ou só a lista. */
  link?: CrewLink;
  /** Abriu um bando (ou voltou para a lista, null): o App põe no endereço e no histórico. */
  onOpen?: (link: CrewLink | null) => void;
  onExit: () => void;
  onProfile: (playerId: string) => void;
  /** Abre a liga (com `id`: aquela liga; sem: a em andamento). */
  onLeague: (id?: string) => void;
}) {
  const t = useT();
  const { user } = useAuth();
  const [list, setList] = useState<CrewList | null>(null);
  const [query, setQuery] = useState('');
  /** Página aberta: um bando pelo id ou pelo convite; null = a lista. */
  const fromLink = (l?: CrewLink) => (l?.id ? { id: l.id } : l?.code ? { code: l.code } : null);
  const [open, setOpenNow] = useState<{ id: string } | { code: string } | null>(() => fromLink(link));
  const setOpen = (next: { id: string } | { code: string } | null) => {
    setOpenNow(next);
    onOpen?.(next);
  };
  // O endereço mudou por fora (Voltar do navegador, notificação): abre o bando dele.
  useEffect(() => setOpenNow(fromLink(link)), [link?.id, link?.code]);
  const [error, setError] = useState<string | null>(null);

  const load = (q = query) => api.crews.list(q).then(setList, (e) => setError(message(e)));
  useEffect(() => {
    const timer = setTimeout(() => void load(query), query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, user?.id]);

  if (open) {
    return (
      <CrewPage
        key={'id' in open ? open.id : open.code}
        target={open}
        onBack={() => {
          setOpen(null);
          void load();
        }}
        onExit={onExit}
        onProfile={onProfile}
        onLeague={onLeague}
      />
    );
  }

  const mine = list?.mine ? list.crews.find((c) => c.id === list.mine) : undefined;
  return (
    <div className="coverage crews">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('watch.menu')}
        </button>
        <h2>{t('crew.title')}</h2>
        <PageMenu />
      </header>
      <div className="coverage-body">
        <section className="menu-card crew-intro">
          <p>{t('crew.intro')}</p>
          <button type="button" className="text-link" onClick={() => onLeague()}>
            {t('crew.seeLeague')}
          </button>
        </section>
        {error && <div className="error">{error}</div>}
        {!user && <div className="notice">{t('crew.loginNeeded')}</div>}

        {list?.mine && (
          <section className="menu-card">
            <h3>{t('crew.mine')}</h3>
            {mine ? <CrewRow crew={mine} onOpen={() => setOpen({ id: mine.id })} /> : <button className="btn" onClick={() => setOpen({ id: list.mine! })}>{t('crew.openMine')}</button>}
          </section>
        )}

        {user && list && !list.mine && (
          <>
            <CrewForm list={list} onDone={(crew) => setOpen({ id: crew.id })} />
            <JoinByCode onFound={(code) => setOpen({ code })} />
          </>
        )}

        <section className="menu-card">
          <h3>{t('crew.listTitle')}</h3>
          <input className="admin-search" value={query} maxLength={24} placeholder={t('crew.searchPlaceholder')} aria-label={t('crew.searchPlaceholder')} onChange={(e) => setQuery(e.target.value)} />
          {list === null && !error && <p className="muted small">{t('common.loading')}</p>}
          {list && list.crews.length === 0 && <p className="muted small">{query ? t('crew.searchNone') : t('crew.listEmpty')}</p>}
          <ul className="crew-list">
            {list?.crews.map((c) => (
              <li key={c.id}>
                <CrewRow crew={c} mine={c.id === list.mine} onOpen={() => setOpen({ id: c.id })} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function CrewRow({ crew, mine, onOpen }: { crew: CrewSummary; mine?: boolean; onOpen: () => void }) {
  const t = useT();
  return (
    <button type="button" className="crew-row" onClick={onOpen}>
      <CrewBadge crew={crew} size="medium" />
      <span className="crew-row-info">
        <b>
          {crew.name}
          {mine && <span className="tour-badge gold">{t('crew.mineTag')}</span>}
        </b>
        {crew.description && <span className="muted small crew-row-desc">{crew.description}</span>}
      </span>
      <span className="crew-row-side muted small">
        <span>{t('crew.membersCount', { n: crew.members })}</span>
        <span>{crew.open ? t('crew.openTag') : t('crew.closedTag')}</span>
      </span>
    </button>
  );
}

function JoinByCode({ onFound }: { onFound: (code: string) => void }) {
  const t = useT();
  const [code, setCode] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (code.length === 8) onFound(code);
  };
  return (
    <section className="menu-card">
      <h3>{t('crew.joinByCode')}</h3>
      <form className="crew-code-form" onSubmit={submit}>
        <input
          className="admin-search"
          value={code}
          maxLength={8}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t('crew.codePlaceholder')}
          aria-label={t('crew.codePlaceholder')}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        />
        <button type="submit" className="btn primary" disabled={code.length !== 8}>
          {t('crew.seeCrew')}
        </button>
      </form>
    </section>
  );
}

/** Formulário de criar (sem `crew`) ou de editar um bando: nome, descrição, emblema e se é aberto. */
function CrewForm({
  list,
  crew,
  onDone,
}: {
  list: Pick<CrewList, 'emblems' | 'colors' | 'limits'>;
  crew?: CrewDetail;
  onDone: (crew: CrewDetail) => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<Required<CrewInput>>({
    name: crew?.name ?? '',
    description: crew?.description ?? '',
    emblem: crew?.emblem ?? list.emblems[0],
    color: crew?.color ?? list.colors[0],
    open: crew?.open ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof CrewInput>(key: K, value: Required<CrewInput>[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const name = draft.name.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    (crew ? api.crews.update(crew.id, draft) : api.crews.create(draft)).then(onDone, (err) => setError(message(err))).finally(() => setBusy(false));
  };
  return (
    <section className="menu-card">
      <h3>{crew ? t('crew.editTitle') : t('crew.createTitle')}</h3>
      {!crew && <p className="muted small">{t('crew.createHint')}</p>}
      <form className="crew-form" onSubmit={submit}>
        <div className="crew-form-preview">
          <CrewBadge crew={{ id: '', name: name || t('crew.namePlaceholder'), emblem: draft.emblem, color: draft.color, logo: crew?.logo ?? null }} size="large" />
          <div className="crew-form-fields">
            <label className="field">
              <span className="field-label">{t('crew.nameLabel')}</span>
              <input
                className="admin-search"
                value={draft.name}
                minLength={list.limits.nameMin}
                maxLength={list.limits.nameMax}
                placeholder={t('crew.namePlaceholder')}
                onChange={(e) => set('name', e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">{t('crew.descriptionLabel')}</span>
              <textarea className="crew-textarea" rows={2} value={draft.description ?? ''} maxLength={list.limits.descriptionMax} onChange={(e) => set('description', e.target.value)} />
            </label>
          </div>
        </div>
        <div className="field">
          <span className="field-label">{t('crew.emblemLabel')}</span>
          <div className="crew-picker" role="radiogroup" aria-label={t('crew.emblemLabel')}>
            {list.emblems.map((e) => (
              <button key={e} type="button" role="radio" aria-checked={draft.emblem === e} className={draft.emblem === e ? 'on' : ''} onClick={() => set('emblem', e)}>
                {e}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">{t('crew.colorLabel')}</span>
          <div className="crew-picker colors" role="radiogroup" aria-label={t('crew.colorLabel')}>
            {list.colors.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={draft.color === c} aria-label={c} className={draft.color === c ? 'on' : ''} style={{ background: c }} onClick={() => set('color', c)} />
            ))}
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={draft.open} onChange={(e) => set('open', e.target.checked)} />
          <span>
            {t('crew.openLabel')} <span className="muted small">{t('crew.openHint')}</span>
          </span>
        </label>
        {error && <div className="error">{error}</div>}
        <div className="btn-row">
          <button type="submit" className="btn primary" disabled={busy || name.length < list.limits.nameMin}>
            {crew ? t('common.save') : t('crew.create')}
          </button>
        </div>
      </form>
    </section>
  );
}

function CrewPage({
  target,
  onBack,
  onExit,
  onProfile,
  onLeague,
}: {
  target: { id: string } | { code: string };
  onBack: () => void;
  onExit: () => void;
  onProfile: (playerId: string) => void;
  onLeague: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { user } = useAuth();
  const [crew, setCrew] = useState<CrewDetail | null>(null);
  const [options, setOptions] = useState<CrewList | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  /** O convite pelo qual a página foi aberta: deixa entrar mesmo num bando fechado. */
  const invite = 'code' in target ? target.code : undefined;

  const load = () =>
    ('id' in target ? api.crews.get(target.id) : api.crews.byCode(target.code)).then(setCrew, (e: unknown) => {
      if ((e as { status?: number })?.status === 404) setMissing(true);
      else setError(message(e));
    });
  useEffect(() => {
    void load();
  }, [user?.id]);
  useEffect(() => {
    if (crew?.canManage && !options) api.crews.list().then(setOptions, () => undefined);
  }, [crew?.canManage]);

  /** Roda uma ação do servidor e mostra o bando que ela devolve (ou recarrega). */
  const run = (action: () => Promise<CrewDetail | void>, done?: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    return action()
      .then((next) => {
        if (next) setCrew(next);
        if (done) setNotice(done);
      })
      .catch((e) => setError(message(e)))
      .finally(() => setBusy(false));
  };
  const copy = (text: string) => {
    const done = () => setNotice(t('crew.linkCopied'));
    (navigator.clipboard?.writeText(text).then(done, () => window.prompt(t('crew.copyPrompt'), text)) ?? window.prompt(t('crew.copyPrompt'), text));
  };
  const leave = () => {
    if (!crew) return;
    const last = crew.members.length === 1;
    if (!window.confirm(last ? t('crew.leaveLastConfirm') : t('crew.leaveConfirm', { name: crew.name }))) return;
    void run(() => api.crews.leave(crew.id).then(onBack));
  };

  return (
    <div className="coverage crews">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('watch.menu')}
        </button>
        <button className="btn small" onClick={onBack}>
          {t('crew.allCrews')}
        </button>
        <h2>{t('crew.pageTitle')}</h2>
        <PageMenu />
      </header>
      <div className="coverage-body">
        {error && <div className="error">{error}</div>}
        {notice && <div className="notice" role="status">{notice}</div>}
        {missing && (
          <section className="menu-card">
            <p>{invite ? t('crew.inviteGone') : t('crew.notFound')}</p>
          </section>
        )}
        {!crew && !missing && !error && <p className="muted">{t('common.loading')}</p>}
        {crew && (
          <>
            <section className="menu-card crew-head">
              <CrewBadge crew={crew} size="large" />
              <div className="crew-head-info">
                <h3>{crew.name}</h3>
                {crew.verified && (
                  <p className="crew-verified">
                    ✔ {t('crew.verifiedTag')}
                    {crew.store && (
                      <span className="muted small">
                        {crew.store.url ? (
                          <a href={crew.store.url} target="_blank" rel="noopener noreferrer">
                            {crew.store.name}
                          </a>
                        ) : (
                          crew.store.name
                        )}
                      </span>
                    )}
                  </p>
                )}
                {crew.description && <p>{crew.description}</p>}
                <p className="muted small">
                  {t('crew.membersOf', { n: crew.members.length, max: crew.max })} · {crew.open ? t('crew.openTag') : t('crew.closedTag')} · {t('crew.since', { date: fmtDate(crew.createdAt.replace(' ', 'T') + 'Z', locale) })}
                </p>
                <div className="btn-row">
                  {!crew.mine && crew.canJoin && (crew.open || invite) && (
                    <button className="btn primary" disabled={busy} onClick={() => void run(() => api.crews.join(crew.id, invite), t('crew.joined', { name: crew.name }))}>
                      {t('crew.join')}
                    </button>
                  )}
                  <button className="btn small" onClick={() => copy(crewUrl(crew.id))}>
                    {t('crew.copyPage')}
                  </button>
                  {crew.mine && (
                    <button className="btn small danger" disabled={busy} onClick={leave}>
                      {t('crew.leave')}
                    </button>
                  )}
                </div>
                {!user && <p className="muted small">{t('crew.loginToJoin')}</p>}
                {user && !crew.mine && !crew.canJoin && crew.members.length >= crew.max && <p className="muted small">{t('crew.full')}</p>}
                {user && !crew.mine && !crew.canJoin && crew.members.length < crew.max && <p className="muted small">{t('crew.alreadyInOther')}</p>}
                {user && !crew.mine && crew.canJoin && !crew.open && !invite && <p className="muted small">{t('crew.inviteOnly')}</p>}
              </div>
            </section>

            {crew.mine && crew.code && (
              <section className="menu-card crew-invite">
                <h3>{t('crew.inviteTitle')}</h3>
                <p className="muted small">{crew.open ? t('crew.inviteHintOpen') : t('crew.inviteHintClosed')}</p>
                <div className="crew-invite-row">
                  <strong className="crew-code">{crew.code}</strong>
                  <button className="btn primary" onClick={() => copy(crewInviteUrl(crew.code!))}>
                    {t('crew.copyInvite')}
                  </button>
                  {crew.canManage && (
                    <button
                      className="btn small"
                      disabled={busy}
                      onClick={() => window.confirm(t('crew.renewConfirm')) && void run(() => api.crews.renewCode(crew.id).then(({ code }) => setCrew((c) => (c ? { ...c, code } : c))), t('crew.renewed'))}
                    >
                      {t('crew.renewCode')}
                    </button>
                  )}
                </div>
              </section>
            )}

            <section className="menu-card">
              <h3>{t('crew.membersTitle')}</h3>
              <ul className="crew-members">
                {crew.members.map((m) => (
                  <li key={m.userId}>
                    <span className="crew-member-info">
                      <b>
                        {m.name}
                        {m.captain && <span className="tour-badge gold">{t('crew.captainTag')}</span>}
                      </b>
                      <span className="muted small">
                        {tierName(t, m.tier)} · {fmtBerries(m.bounty, locale)}
                      </span>
                    </span>
                    <span className="btn-row">
                      {m.playerId && (
                        <button className="btn small" onClick={() => onProfile(m.playerId!)}>
                          {t('crew.profile')}
                        </button>
                      )}
                      {crew.canManage && !m.captain && (
                        <>
                          <button
                            className="btn small"
                            disabled={busy}
                            onClick={() => window.confirm(t('crew.captainConfirm', { name: m.name })) && void run(() => api.crews.setCaptain(crew.id, m.userId))}
                          >
                            {t('crew.makeCaptain')}
                          </button>
                          <button
                            className="btn small danger"
                            disabled={busy}
                            onClick={() => window.confirm(t('crew.kickConfirm', { name: m.name })) && void run(() => api.crews.kick(crew.id, m.userId))}
                          >
                            {t('crew.kick')}
                          </button>
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <CrewLeagueCard crewId={crew.id} onProfile={onProfile} onLeague={onLeague} />
            {isAdmin(user?.role) && <CrewVerifyAdmin crew={crew} onSaved={setCrew} />}
            {crew.mine && <CrewInviteFriends crew={crew} />}

            {crew.canManage && (
              <section className="menu-card crew-manage">
                <h3>{t('crew.manageTitle')}</h3>
                <div className="btn-row">
                  <button className="btn small" onClick={() => setEditing((v) => !v)}>
                    {editing ? t('common.cancel') : t('crew.edit')}
                  </button>
                  <button className="btn small" disabled={busy} onClick={() => file.current?.click()}>
                    {crew.logo ? t('crew.changeLogo') : t('crew.sendLogo')}
                  </button>
                  {crew.logo && (
                    <button className="btn small" disabled={busy} onClick={() => void run(() => api.crews.removeLogo(crew.id))}>
                      {t('crew.removeLogo')}
                    </button>
                  )}
                  <button
                    className="btn small danger"
                    disabled={busy}
                    onClick={() => window.confirm(t('crew.disbandConfirm', { name: crew.name })) && void run(() => api.crews.disband(crew.id).then(onBack))}
                  >
                    {t('crew.disband')}
                  </button>
                </div>
                <p className="muted small">{t('crew.logoHint')}</p>
                <input
                  ref={file}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (!picked) return;
                    void run(async () => {
                      const image = await crewLogo(picked).catch(() => {
                        throw new Error(t('account.photoUnreadable'));
                      });
                      return api.crews.setLogo(crew.id, image);
                    });
                  }}
                />
              </section>
            )}
            {crew.canManage && editing && options && (
              <CrewForm
                list={options}
                crew={crew}
                onDone={(next) => {
                  setCrew(next);
                  setEditing(false);
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** O bando nas ligas em andamento: a posição, os pontos e quanto cada um trouxe (some se não houver liga). */
function CrewLeagueCard({ crewId, onProfile, onLeague }: { crewId: string; onProfile: (playerId: string) => void; onLeague: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const [leagues, setLeagues] = useState<CrewLeagueStanding[] | null>(null);
  useEffect(() => {
    api.crews.league(crewId).then((r) => setLeagues(r.leagues), () => setLeagues([]));
  }, [crewId]);
  if (!leagues?.length) return null;
  return (
    <>
      {leagues.map((l) => (
        <section key={l.id} className="menu-card crew-league">
          <h3>{t('crew.leagueTitle', { name: l.name })}</h3>
          <p>
            {l.rank !== null ? t('crew.leaguePlace', { rank: l.rank, n: l.crews, points: fmtPoints(l.points, locale) }) : t('crew.leagueNone')}{' '}
            <span className="muted small">{t('crew.leagueUntil', { date: fmtLeagueDay(l.endsOn, locale) })}</span>
          </p>
          {l.scorers.length > 0 && (
            <ul className="league-events">
              {l.scorers.map((s) => (
                <li key={s.userId}>
                  <span className="league-event-info">
                    {s.playerId ? (
                      <button type="button" className="league-name" onClick={() => onProfile(s.playerId!)}>
                        {s.name}
                      </button>
                    ) : (
                      <b>{s.name}</b>
                    )}
                    {!s.member && <span className="muted small">{t('crew.leagueFormer')}</span>}
                  </span>
                  <span className="league-event-points gain">{fmtPoints(s.points, locale)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="muted small">
            {l.crewTop ? t('league.crewRuleTop', { n: l.crewTop }) : t('league.crewRuleAll')}
            {l.adjustment !== 0 && ` ${t('crew.leagueAdjustment', { points: fmtPoints(l.adjustment, locale) })}`}
          </p>
          <button type="button" className="text-link" onClick={() => onLeague(l.id)}>
            {t('league.home.open')}
          </button>
        </section>
      ))}
    </>
  );
}

/** Chamar amigos para o bando: a lista de amigos aceitos que ainda não estão nele, com um botão cada. */
function CrewInviteFriends({ crew }: { crew: CrewDetail }) {
  const t = useT();
  const { data } = useFriends(true);
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const friends = (data?.friends ?? []).filter((f) => f.crew?.id !== crew.id);
  const invite = (id: string) => {
    setError(null);
    api.crews.invite(crew.id, id).then(
      () => setSent((s) => new Set(s).add(id)),
      (e) => setError(message(e)),
    );
  };
  return (
    <section className="menu-card crew-invite-friends">
      <h3>{t('crew.inviteFriendsTitle')}</h3>
      <p className="muted small">{t('crew.inviteFriendsHint')}</p>
      {error && <div className="error">{error}</div>}
      {data === null ? (
        <p className="muted small">{t('common.loading')}</p>
      ) : friends.length === 0 ? (
        <p className="muted small">{t('crew.inviteFriendsNone')}</p>
      ) : (
        <ul className="league-events">
          {friends.map((f) => (
            <li key={f.id}>
              <span className="league-event-info">
                <CrewName crew={f.crew}>
                  <b>{f.name}</b>
                </CrewName>
                {f.crew && <span className="muted small">{t('crew.inviteFriendsOther', { crew: f.crew.name })}</span>}
              </span>
              <button className="btn small" disabled={sent.has(f.id)} onClick={() => invite(f.id)}>
                {sent.has(f.id) ? t('crew.inviteFriendsSent') : t('crew.inviteFriendsSend')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Admin: o selo de bando verificado de loja ou clube, com a loja parceira dele. */
function CrewVerifyAdmin({ crew, onSaved }: { crew: CrewDetail; onSaved: (crew: CrewDetail) => void }) {
  const t = useT();
  const [sponsors, setSponsors] = useState<AdminSponsor[] | null>(null);
  const [storeId, setStoreId] = useState(crew.store?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.admin.sponsors().then(setSponsors, () => setSponsors([]));
  }, []);
  const save = (verified: boolean) => {
    setBusy(true);
    setError(null);
    api.crews
      .setVerified(crew.id, verified, verified && storeId ? storeId : null)
      .then(onSaved, (e) => setError(message(e)))
      .finally(() => setBusy(false));
  };
  return (
    <section className="menu-card">
      <h3>{t('crew.verifyTitle')}</h3>
      <p className="muted small">{t('crew.verifyHint')}</p>
      {error && <div className="error">{error}</div>}
      <div className="league-admin-row">
        <select className="admin-search" value={storeId} aria-label={t('crew.verifyStore')} onChange={(e) => setStoreId(e.target.value)}>
          <option value="">{t('crew.verifyNoStore')}</option>
          {sponsors?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="btn primary" disabled={busy} onClick={() => save(true)}>
          {crew.verified ? t('crew.verifyUpdate') : t('crew.verifyGive')}
        </button>
        {crew.verified && (
          <button className="btn danger" disabled={busy} onClick={() => save(false)}>
            {t('crew.verifyRemove')}
          </button>
        )}
      </div>
    </section>
  );
}
