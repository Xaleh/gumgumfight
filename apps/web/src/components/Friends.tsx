// Amigos (roadmap E2): a folha "Amigos" (meu código, adicionar pelo código, pedidos recebidos e
// enviados, a lista com quem está online e o botão Convidar, que abre por cima da folha a escolha do
// formato: 1 contra 1 em cada formato ou a mesa do Yonko), a faixa de convite na tela inicial e o painel
// "Chamar amigos" da sala de espera do Yonko. Com muitos amigos (FRIEND_SEARCH_MIN), as duas listas ganham um
// campo de busca pelo apelido.
//
// O servidor guarda tudo (`/api/friends`): o status de cada amigo vem da presença que o lobby e as
// mesas do Yonko já conhecem, e o convite leva o código da sala privada (ou da mesa) só para o amigo
// convidado. Os endereços (`/?amigo=`, `/?amigos=1`, `/?convite=`) ficam em friendLink.ts.

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, type FriendInvite, type FriendList, type FriendPresence } from '../api';
import { CrewName } from './CrewBadge';
import { useAuth } from '../auth';
import { type MessageKey, useLocale, useT } from '../i18n';
import { fmtBerries } from '../i18n/format';
import { poll } from '../poll';
import { friendLink } from '../friendLink';
import { FRIEND_SEARCH_MIN, searchFriends } from '../friendSearch';
import { Icon } from './Icons';

export type { FriendLink } from '../friendLink';

/** Lista de amigos, consultada a cada 10 s enquanto há login (a consulta também me conta como online). */
export function useFriends(loggedIn: boolean) {
  const [data, setData] = useState<FriendList | null>(null);
  const [failed, setFailed] = useState(false);
  const live = useRef(true);
  const load = useCallback(
    () =>
      api.friends
        .list()
        .then((d) => {
          if (!live.current) return;
          setData(d);
          setFailed(false);
        })
        .catch((e) => {
          if (live.current) setFailed(!(e instanceof ApiError && e.status === 401));
          throw e;
        }),
    [],
  );
  useEffect(() => {
    live.current = true;
    if (!loggedIn) {
      setData(null);
      return;
    }
    const cancel = poll(load, 10_000);
    return () => {
      live.current = false;
      cancel();
    };
  }, [loggedIn, load]);
  return { data, failed, refresh: () => void load().catch(() => undefined) };
}

/** Pedidos recebidos e convites: o número no item "Amigos" do menu. */
export const friendsBadge = (data: FriendList | null) => (data ? data.incoming.length + data.invites.length : 0);

/** Cor do círculo de quem não tem foto: uma das cores das cartas, sempre a mesma para o mesmo nome. */
const TONES = ['red', 'green', 'blue-card', 'purple', 'teal', 'yellow', 'black'];
const toneOf = (name: string) => TONES[[...name].reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)!) % 9973, 7) % TONES.length];

/**
 * A foto de um jogador em círculo, como a arte dos Líderes: a foto que ele enviou no jogo ou, sem ela, a inicial
 * do nome numa cor de carta. Com `status`, o aro e o ponto dizem se está online, jogando ou fora.
 */
export function FriendAvatar({ name, picture, status }: { name: string; picture?: string | null; status?: FriendPresence }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={['friend-avatar', status ?? ''].join(' ')} style={{ ['--tone' as string]: `var(--${toneOf(name)})` }} aria-hidden="true">
      <span className="friend-avatar-face">
        {picture && !failed ? <img src={picture} alt="" loading="lazy" onError={() => setFailed(true)} /> : name.trim().slice(0, 1).toUpperCase() || '?'}
      </span>
      {status && <i className="friend-avatar-dot" />}
    </span>
  );
}

const STATUS_KEY: Record<FriendPresence, MessageKey> = {
  playing: 'friends.statusPlaying',
  online: 'friends.statusOnline',
  offline: 'friends.statusOffline',
};

/** Faixa "Convite de amigo" na tela inicial, um por convite. */
export function FriendInvites({ invites, onJoin, onDecline }: { invites: FriendInvite[]; onJoin: (invite: FriendInvite) => void; onDecline: (code: string) => void }) {
  const t = useT();
  return (
    <>
      {invites.map((i) => (
        <div key={i.code} className="home-banner friend-invite" role="status">
          <FriendAvatar name={i.from.name} picture={i.from.picture} />
          <div className="home-banner-text">
            <strong>{t('friends.inviteKicker')}</strong>
            <span>{t('friends.inviteBanner', { name: i.from.name, format: i.kind === 'yonko' ? t('friends.inviteYonko') : i.format })}</span>
          </div>
          <div className="btn-row">
            <button type="button" className="btn" onClick={() => onDecline(i.code)}>
              {t('friends.inviteDecline')}
            </button>
            <button type="button" className="btn primary" onClick={() => onJoin(i)}>
              {t('friends.inviteJoin')}
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

/** Um formato para o qual dá para convidar: 1 contra 1 nas regras de cartas de `label`, ou a mesa do Yonko. */
export interface InviteOption {
  key: string;
  /** 1 contra 1 (sala privada) ou a mesa do Yonko: cada grupo tem o deck dele. */
  group: 'duel' | 'yonko';
  /** Curto, para o botão: "Standard", "Livre (vale tudo)", "Yonko · mesa de 4". */
  label: string;
  /** O deck que vai para a partida. */
  deck?: string;
  /** Por que não dá para convidar neste formato (null: dá). */
  blocked: string | null;
}

type Friend = FriendList['friends'][number];

/** Campo de busca de uma lista de amigos. Esc limpa a busca (e só fecha a folha com o campo já vazio). */
function FriendSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT();
  return (
    <div className="friends-search">
      <Icon name="search" size={16} />
      <input
        type="search"
        value={value}
        placeholder={t('friends.search')}
        aria-label={t('friends.search')}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !value) return;
          e.stopPropagation();
          onChange('');
        }}
      />
      {value && (
        <button type="button" className="friends-search-clear" aria-label={t('friends.searchClear')} onClick={() => onChange('')}>
          ✕
        </button>
      )}
    </div>
  );
}

/**
 * A escolha do formato de um convite, por cima da folha de amigos (a lista não cresce nem rola): os formatos do
 * 1 contra 1 e a mesa do Yonko como botões, com o deck de cada grupo dito uma vez e, embaixo, o motivo dos que
 * não dá para escolher.
 */
function InvitePicker({ friend, options, busy, onPick, onClose }: { friend: Friend; options: InviteOption[]; busy: boolean; onPick: (key: string) => void; onClose: () => void }) {
  const t = useT();
  const groups: Array<{ id: InviteOption['group']; title: string; options: InviteOption[] }> = [
    { id: 'duel' as const, title: t('friends.duel'), options: options.filter((o) => o.group === 'duel') },
    { id: 'yonko' as const, title: t('yonko.homeKicker'), options: options.filter((o) => o.group === 'yonko') },
  ].filter((g) => g.options.length > 0);
  /** Os motivos de um grupo: um só, se é o mesmo para todos (sem deck); senão, um por formato apagado. */
  const reasons = (list: InviteOption[]) => {
    const blocked = list.filter((o) => o.blocked);
    if (blocked.length === list.length && new Set(blocked.map((o) => o.blocked)).size === 1) return [blocked[0].blocked!];
    return blocked.map((o) => `${o.label}: ${o.blocked}`);
  };
  return (
    <div className="invite-picker-backdrop" onClick={onClose}>
      <div className="invite-picker" role="dialog" aria-modal="true" aria-labelledby="invite-picker-title" onClick={(e) => e.stopPropagation()}>
        <div className="invite-picker-head">
          <FriendAvatar name={friend.name} picture={friend.picture} status={friend.status} />
          <div className="invite-picker-who">
            <strong id="invite-picker-title">{t('friends.inviteTo', { name: friend.name })}</strong>
            <span className="muted small">{t('friends.inviteHint')}</span>
          </div>
          <button type="button" className="zoom-close static" autoFocus onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        {groups.map((g) => (
          <section key={g.id} className={`invite-group ${g.id}`}>
            <div className="invite-group-head">
              <span className="invite-kicker">{g.title}</span>
              {g.options[0].deck && <span className="muted small">{t('friends.inviteDeck', { deck: g.options[0].deck })}</span>}
            </div>
            <div className="invite-chips">
              {g.options.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  className="invite-chip"
                  aria-label={g.id === 'duel' ? t('friends.inviteDuel', { format: o.label }) : o.label}
                  disabled={busy || Boolean(o.blocked)}
                  onClick={() => onPick(o.key)}
                >
                  {o.label}
                </button>
              ))}
            </div>
            {reasons(g.options).map((r) => (
              <p key={r} className="muted small invite-why">
                {r}
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

/**
 * Folha "Amigos". Convidar abre os formatos (`inviteOptions`); `onInvite` cria a sala (ou a mesa) do formato
 * escolhido e avisa o amigo; `inviteBlocked` diz por que não dá para convidar agora (partida em andamento).
 */
export function FriendsSheet({
  loggedIn,
  data,
  failed,
  refresh,
  initialCode,
  linked,
  inviteOptions,
  onInvite,
  inviteBlocked,
  onClose,
}: {
  loggedIn: boolean;
  data: FriendList | null;
  failed: boolean;
  refresh: () => void;
  initialCode?: string;
  /** Chegou por um link de amigo. */
  linked?: boolean;
  inviteOptions: InviteOption[];
  onInvite: (friend: { id: string; name: string }, option: string) => Promise<void>;
  inviteBlocked: string | null;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [code, setCode] = useState(initialCode ?? '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(linked ? t('friends.linkAdd') : null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  /** Amigo com os formatos do convite abertos. */
  const [choosing, setChoosing] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  // Esc fecha primeiro a escolha do formato; sem ela aberta, a folha.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (choosing ? setChoosing(null) : onClose());
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, choosing]);

  const act = async (fn: () => Promise<string | null | void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const msg = await fn();
      if (msg) setNotice(msg);
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const add = () =>
    act(async () => {
      const r = await api.friends.request(code.trim().toUpperCase());
      setCode('');
      return r.status === 'accepted' ? t('friends.nowFriends', { name: r.name }) : t('friends.requestSent', { name: r.name });
    });

  const copy = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(friendLink(data.code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sem área de transferência: o código continua à vista */
    }
  };

  const online = data?.friends.filter((f) => f.status !== 'offline').length ?? 0;
  /** Com muitos amigos, a lista ganha a busca pelo apelido. */
  const searchable = (data?.friends.length ?? 0) >= FRIEND_SEARCH_MIN;
  const shown = searchable ? searchFriends(data?.friends ?? [], query) : (data?.friends ?? []);
  /** O amigo do convite em aberto (some se ele saiu da lista, entrou numa partida ou o convite ficou impedido). */
  const invited = inviteBlocked ? undefined : data?.friends.find((f) => f.id === choosing && f.status !== 'playing');

  return (
    <div className="modal-backdrop sheet-backdrop page-sheet" onClick={onClose}>
      <div className="sheet friends-sheet" role="dialog" aria-modal="true" aria-labelledby="friends-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3 id="friends-title">{t('friends.title')}</h3>
          <button className="zoom-close static" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {!loggedIn ? (
            <p className="muted">{t('friends.loginNeeded')}</p>
          ) : !data ? (
            failed ? <p className="error">{t('friends.loadFailed')}</p> : <p className="muted small">{t('common.loading')}</p>
          ) : (
            <>
              <section className="friends-me">
                <FriendAvatar name={data.me.name} picture={data.me.picture} />
                <div className="friends-me-who">
                  <span className="friends-kicker">{t('friends.myCode')}</span>
                  <strong className="friend-code">{data.code}</strong>
                  <span className="friends-me-name">{data.me.name}</span>
                </div>
                <button type="button" className="btn primary friends-copy" onClick={() => void copy()}>
                  <Icon name="copy" size={16} />
                  {copied ? t('friends.copied') : t('friends.copyLink')}
                </button>
                <p>{t('friends.shareHint')}</p>
                {!data.me.picture && <p className="friends-photo-hint">{t('friends.photoHint')}</p>}
              </section>

              <form
                className="mode-field friends-add"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.length === 8) void add();
                }}
              >
                <label htmlFor="friend-code">{t('friends.addLabel')}</label>
                <div className="code-row">
                  <input
                    id="friend-code"
                    value={code}
                    maxLength={8}
                    placeholder={t('friends.addPlaceholder')}
                    autoComplete="off"
                    autoCapitalize="characters"
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  />
                  <button type="submit" className="btn primary" disabled={busy || code.length !== 8}>
                    {t('friends.add')}
                  </button>
                </div>
              </form>
              {notice && (
                <p className="home-notice friends-notice" role="status">
                  {notice}
                </p>
              )}
              {error && <p className="error">{error}</p>}

              {data.incoming.length > 0 && (
                <section className="friends-requests">
                  <h4>
                    {t('friends.incoming')} <span className="friends-count">{data.incoming.length}</span>
                  </h4>
                  <ul className="friends-list">
                    {data.incoming.map((f) => (
                      <li key={f.id}>
                        <FriendAvatar name={f.name} />
                        <span className="friend-name">
                          {f.name}
                          <small>{t('friends.wants')}</small>
                        </span>
                        <span className="btn-row">
                          <button type="button" className="btn" disabled={busy} onClick={() => void act(() => api.friends.remove(f.id))}>
                            {t('friends.decline')}
                          </button>
                          <button
                            type="button"
                            className="btn primary"
                            disabled={busy}
                            onClick={() => void act(async () => (await api.friends.accept(f.id), t('friends.nowFriends', { name: f.name })))}
                          >
                            {t('friends.accept')}
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h4>
                  {t('friends.listTitle')} {data.friends.length > 0 && <span className={['friends-count', online ? 'on' : ''].join(' ')}>{t('friends.onlineCount', { n: online })}</span>}
                </h4>
                {data.friends.length === 0 ? (
                  <div className="friends-empty">
                    <Icon name="user" size={26} />
                    <p className="muted small">{t('friends.empty')}</p>
                  </div>
                ) : (
                  <>
                    {searchable && <FriendSearch value={query} onChange={setQuery} />}
                    {shown.length === 0 && <p className="muted small friends-none">{t('friends.searchNone')}</p>}
                    <ul className="friends-list">
                      {shown.map((f) => (
                        <li key={f.id} className={`friend-${f.status}`}>
                          <FriendAvatar name={f.name} picture={f.picture} status={f.status} />
                          <span className="friend-name">
                            <CrewName crew={f.crew}>{f.name}</CrewName>
                            <small>
                              <span className={`friend-status ${f.status}`}>{t(STATUS_KEY[f.status])}</span>
                              {f.bounty > 0 && <span className="friend-bounty">{fmtBerries(f.bounty, locale)}</span>}
                            </small>
                          </span>
                          <span className="btn-row">
                            <button
                              type="button"
                              className="friend-remove"
                              disabled={busy}
                              aria-label={`${t('friends.remove')}: ${f.name}`}
                              title={t('friends.remove')}
                              onClick={() => window.confirm(t('friends.removeConfirm', { name: f.name })) && void act(() => api.friends.remove(f.id))}
                            >
                              <Icon name="close" size={16} />
                            </button>
                            <button
                              type="button"
                              className="btn primary"
                              disabled={busy || Boolean(inviteBlocked) || f.status === 'playing'}
                              title={inviteBlocked ?? t('friends.inviteTitle', { name: f.name })}
                              aria-haspopup="dialog"
                              onClick={() => setChoosing(f.id)}
                            >
                              {t('friends.invite')}
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {inviteBlocked && data.friends.length > 0 && <p className="muted small">{inviteBlocked}</p>}
              </section>

              {data.outgoing.length > 0 && (
                <section>
                  <h4>{t('friends.outgoing')}</h4>
                  <ul className="friends-list">
                    {data.outgoing.map((f) => (
                      <li key={f.id}>
                        <FriendAvatar name={f.name} />
                        <span className="friend-name">
                          {f.name}
                          <small>{t('friends.waiting')}</small>
                        </span>
                        <button type="button" className="btn" disabled={busy} onClick={() => void act(() => api.friends.remove(f.id))}>
                          {t('friends.cancelRequest')}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
        {invited && (
          <InvitePicker
            friend={invited}
            options={inviteOptions}
            busy={busy}
            onClose={() => setChoosing(null)}
            onPick={(key) => {
              setChoosing(null);
              void act(() => onInvite(invited, key));
            }}
          />
        )}
      </div>
    </div>
  );
}

/** Entre dois convites para o mesmo amigo (o intervalo do servidor): o botão volta depois disso. */
const INVITE_AGAIN_MS = 15_000;

/**
 * Painel "Chamar amigos" de uma mesa já aberta (a sala de espera do Yonko): a lista de amigos com o status
 * e um botão por amigo, que manda o aviso sem sair da mesa. Só com login; `full`: a mesa não tem lugar vago.
 */
export function TableFriends({ invite, full }: { invite: (friendId: string) => Promise<unknown>; full: boolean }) {
  const t = useT();
  const { user } = useAuth();
  const { data } = useFriends(Boolean(user));
  const [sent, setSent] = useState<Record<string, 'sending' | 'sent'>>({});
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  if (!user || !data) return null;
  const searchable = data.friends.length >= FRIEND_SEARCH_MIN;
  const shown = searchable ? searchFriends(data.friends, query) : data.friends;

  const mark = (id: string, state?: 'sending' | 'sent') =>
    setSent((s) => {
      const { [id]: _, ...rest } = s;
      return state ? { ...rest, [id]: state } : rest;
    });
  const call = async (id: string) => {
    mark(id, 'sending');
    setError(null);
    try {
      await invite(id);
      mark(id, 'sent');
      timers.current.push(setTimeout(() => mark(id), INVITE_AGAIN_MS));
    } catch (e) {
      mark(id);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <section className="yk-panel table-friends">
      <h3>{t('friends.tableTitle')}</h3>
      {data.friends.length === 0 ? (
        <p className="muted small">{t('friends.tableEmpty')}</p>
      ) : (
        <>
          <p className="muted small">{t('friends.tableHint')}</p>
          {error && <p className="error">{error}</p>}
          {searchable && <FriendSearch value={query} onChange={setQuery} />}
          {shown.length === 0 && <p className="muted small friends-none">{t('friends.searchNone')}</p>}
          <ul className="friends-list">
            {shown.map((f) => (
              <li key={f.id} className={`friend-${f.status}`}>
                <FriendAvatar name={f.name} picture={f.picture} status={f.status} />
                <span className="friend-name">
                  {f.name}
                  <small>
                    <span className={`friend-status ${f.status}`}>{t(STATUS_KEY[f.status])}</span>
                  </small>
                </span>
                <button type="button" className="btn small primary" disabled={full || f.status === 'playing' || Boolean(sent[f.id])} onClick={() => void call(f.id)}>
                  {sent[f.id] === 'sent' ? t('friends.inviteSent') : t('friends.invite')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
