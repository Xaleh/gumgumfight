// Ingressos dos torneios: o painel de quem vê o torneio (comprar, "já comprei", "tenho um código" e os
// códigos a repassar), os campos do ingresso no formulário do torneio, o cadastro das lojas de ingressos
// (Shopify) e, para o organizador, os ingressos vendidos e a lista de convidados.
//
// O ingresso é comprado na loja do organizador. O botão "Comprar ingresso" abre o checkout dela levando a
// conta de quem compra; quando o pedido é pago, a loja avisa o site e o ingresso cai na conta. O painel
// consulta o servidor enquanto espera essa confirmação.

import { useCallback, useEffect, useState } from 'react';
import { api, type TicketAdmin, type TicketStore, type TicketStoreInput, type TournamentDetail, type TournamentInput } from '../api';
import { useAuth } from '../auth';
import { useLocale, useT } from '../i18n';
import { fmtDateTime } from '../i18n/format';
import { poll } from '../poll';

// Neste arquivo `t` é o torneio; a função de tradução (`useT()`) se chama `tr`.

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Botão que copia um texto (o código de um ingresso, o endereço do webhook). */
function CopyButton({ text }: { text: string }) {
  const tr = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn small"
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => setCopied(true),
          () => undefined,
        )
      }
    >
      {copied ? tr('tix.copied') : tr('tix.copy')}
    </button>
  );
}

/** Selo "Com ingresso" (lista de torneios e título da página). */
export function TicketBadge() {
  const tr = useT();
  return <span className="tour-badge tix-badge">{tr('tix.badge')}</span>;
}

// ------------------------------------------------------------------ quem vê o torneio

/**
 * O ingresso de quem vê o torneio com ingresso. Sem ingresso: comprar (o link leva a conta), resgatar pelo
 * pedido ou usar um código. Com ingresso: a confirmação e os códigos dos ingressos comprados a mais.
 * `onChanged`: o ingresso chegou (ou saiu): a página recarrega o torneio.
 */
export function TicketPanel({ t, onChanged }: { t: TournamentDetail; onChanged: () => void }) {
  const tr = useT();
  const { user } = useAuth();
  const ticket = t.ticket;
  const mine = t.myTicket;
  const [mode, setMode] = useState<'claim' | 'code' | null>(null);
  const [order, setOrder] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const has = Boolean(mine?.has);
  const waiting = Boolean(user && ticket?.online && mine && !mine.has && t.status !== 'finished');
  // Enquanto a conta não tem ingresso, a compra pode ser confirmada pela loja a qualquer momento.
  useEffect(() => {
    if (!waiting) return;
    return poll(() => api.tournaments.ticket(t.id).then((v) => void (v.myTicket?.has && onChanged())), 5000, { immediate: false });
  }, [waiting, t.id, onChanged]);

  // Torneio encerrado não tem mais o que comprar; o Judge (que não joga) entra sem ingresso.
  if (!ticket || !mine || t.status === 'finished' || (t.isJudge && !t.canManage && !mine.has)) return null;

  const submit = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setMode(null);
      setOrder('');
      setEmail('');
      setCode('');
      onChanged();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="menu-card tour-me tix-panel">
      <h2>{tr('tix.gateTitle')}</h2>
      {(ticket.title || ticket.store) && (
        <p className="muted small">
          {[ticket.title ? tr('tix.lineProduct', { title: ticket.title }) : null, ticket.store ? tr('tix.lineStore', { store: ticket.store }) : null].filter(Boolean).join(' · ')}
        </p>
      )}
      {has ? (
        <>
          <p className="tour-my-result">{tr(mine.guest ? 'tix.confirmedGuest' : 'tix.confirmed')}</p>
          {mine.spare.length > 0 && (
            <div className="tix-spare">
              <p className="small">
                <b>{tr('tix.spareTitle', { n: mine.spare.length })}</b>
              </p>
              <ul className="tix-codes">
                {mine.spare.map((c) => (
                  <li key={c}>
                    <code>{c}</code>
                    <CopyButton text={c} />
                  </li>
                ))}
              </ul>
              <p className="muted small">{tr('tix.spareHint')}</p>
            </div>
          )}
          {mine.buyUrl && !mine.guest && t.status === 'registration' && (
            <p className="small tix-more">
              <a href={mine.buyUrl} target="_blank" rel="noopener noreferrer">
                {tr('tix.buyMore')}
              </a>
            </p>
          )}
        </>
      ) : !user ? (
        <p className="muted small">{tr(ticket.online ? 'tix.gateSignIn' : 'tix.gateGuestsOnly')}</p>
      ) : !ticket.online ? (
        <p className="small">{tr('tix.gateGuestsOnly')}</p>
      ) : (
        <>
          <p className="small">{tr('tix.gateIntro')}</p>
          <div className="btn-row">
            {mine.buyUrl && (
              <a className="btn primary" href={mine.buyUrl} target="_blank" rel="noopener noreferrer">
                {tr('tix.buy')}
              </a>
            )}
            <button className={['btn', mode === 'claim' ? 'on' : ''].join(' ')} aria-expanded={mode === 'claim'} onClick={() => setMode(mode === 'claim' ? null : 'claim')}>
              {tr('tix.claimToggle')}
            </button>
            <button className={['btn', mode === 'code' ? 'on' : ''].join(' ')} aria-expanded={mode === 'code'} onClick={() => setMode(mode === 'code' ? null : 'code')}>
              {tr('tix.codeToggle')}
            </button>
          </div>
          {mode === null && <p className="muted small">{tr('tix.waiting')}</p>}
          {mode === 'claim' && (
            <form
              className="tix-form"
              onSubmit={(e) => {
                e.preventDefault();
                void submit(() => api.tournaments.claimTicket(t.id, order.trim(), email.trim()));
              }}
            >
              <p className="muted small">{tr('tix.claimHint')}</p>
              <div className="tour-form-row">
                <div className="field">
                  <label htmlFor="tix-order">{tr('tix.claimOrder')}</label>
                  <input id="tix-order" className="admin-search" value={order} maxLength={40} placeholder={tr('tix.claimOrderPlaceholder')} onChange={(e) => setOrder(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="tix-email">{tr('tix.claimEmail')}</label>
                  <input id="tix-email" className="admin-search" type="email" autoComplete="email" value={email} maxLength={200} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <button className="btn primary" type="submit" disabled={busy || !order.trim() || !email.includes('@')}>
                {tr('tix.claimSubmit')}
              </button>
            </form>
          )}
          {mode === 'code' && (
            <form
              className="tix-form"
              onSubmit={(e) => {
                e.preventDefault();
                void submit(() => api.tournaments.redeemTicket(t.id, code.trim()));
              }}
            >
              <p className="muted small">{tr('tix.codeHint')}</p>
              <div className="field">
                <label htmlFor="tix-code">{tr('tix.codeLabel')}</label>
                <input
                  id="tix-code"
                  className="admin-search tix-code-input"
                  value={code}
                  maxLength={12}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={tr('tix.codePlaceholder')}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              </div>
              <button className="btn primary" type="submit" disabled={busy || code.replace(/[^A-Za-z0-9]/g, '').length < 8}>
                {tr('tix.codeSubmit')}
              </button>
            </form>
          )}
          {error && <div className="error">{error}</div>}
        </>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ lojas de ingressos

/** Situação da loja: ligada (já avisou algo), esperando o primeiro aviso, ou sem o segredo. */
function StoreStatus({ store }: { store: Pick<TicketStore, 'hasSecret' | 'lastEventAt'> }) {
  const tr = useT();
  const locale = useLocale();
  if (!store.hasSecret) return <span className="tix-status warn">{tr('tix.storeNoSecret')}</span>;
  if (!store.lastEventAt) return <span className="tix-status warn">{tr('tix.storeWaiting')}</span>;
  return <span className="tix-status ok">{tr('tix.storeConnected', { date: fmtDateTime(store.lastEventAt, locale) })}</span>;
}

const TOPIC_LABEL = { 'orders/paid': 'tix.topicPaid', 'orders/cancelled': 'tix.topicCancelled', 'refunds/create': 'tix.topicRefund' } as const;

/** Passo a passo para ligar a loja: o endereço do webhook, os eventos e o segredo. */
function StoreSteps({ store, topics }: { store: TicketStore; topics: string[] }) {
  const tr = useT();
  const url = `${window.location.origin}${store.webhookPath}`;
  return (
    <div className="tix-steps">
      <b className="small">{tr('tix.stepsTitle')}</b>
      <ol className="small">
        <li>{tr('tix.step1')}</li>
        <li>
          {tr('tix.step2')}
          <span className="tix-url">
            <code>{url}</code>
            <CopyButton text={url} />
          </span>
          <ul>
            {topics.map((topic) => (
              <li key={topic}>{topic in TOPIC_LABEL ? tr(TOPIC_LABEL[topic as keyof typeof TOPIC_LABEL]) : topic}</li>
            ))}
          </ul>
        </li>
        <li>{tr('tix.step3')}</li>
        <li>{tr('tix.step4')}</li>
      </ol>
    </div>
  );
}

/** Cadastro das lojas de ingressos de quem organiza: nome, endereço e o segredo dos webhooks. */
function TicketStores({ stores, topics, onChange, onClose }: { stores: TicketStore[]; topics: string[]; onChange: (stores: TicketStore[], touched?: TicketStore) => void; onClose: () => void }) {
  const tr = useT();
  /** Loja em edição: uma existente, 'new' ou nenhuma. */
  const [editing, setEditing] = useState<string | null>(stores.length ? null : 'new');
  const [form, setForm] = useState<TicketStoreInput>({ name: '', domain: '', secret: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = stores.find((s) => s.id === editing) ?? null;

  const open = (store: TicketStore | null) => {
    setEditing(store ? store.id : 'new');
    setForm({ name: store?.name ?? '', domain: store?.domain ?? '', secret: '' });
    setError(null);
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    run(async () => {
      const saved = current ? await api.ticketStores.update(current.id, form) : await api.ticketStores.create(form);
      onChange(current ? stores.map((s) => (s.id === saved.id ? saved : s)) : [...stores, saved], saved);
      // A loja nova fica aberta: o passo a passo com o endereço do webhook aparece agora.
      setEditing(saved.id);
      setForm({ name: saved.name, domain: saved.domain, secret: '' });
    });

  return (
    <div className="tix-stores">
      <div className="tix-stores-head">
        <b>{tr('tix.storesTitle')}</b>
        <button type="button" className="btn small" onClick={onClose}>
          {tr('tix.storesClose')}
        </button>
      </div>
      <p className="muted small">{tr('tix.storesIntro')}</p>
      {stores.length === 0 && editing !== 'new' && <p className="small">{tr('tix.storesEmpty')}</p>}
      <ul className="tix-store-list">
        {stores.map((s) => (
          <li key={s.id} className={editing === s.id ? 'on' : ''}>
            <span className="tix-store-name">
              <b>{s.name}</b>
              <span className="muted small"> · {s.domain}</span>
              {s.tournaments > 0 && <span className="muted small"> · {tr('tix.storeUsedBy', { n: s.tournaments })}</span>}
            </span>
            <StoreStatus store={s} />
            <span className="btn-row">
              <button type="button" className="btn small" disabled={busy} onClick={() => (editing === s.id ? setEditing(null) : open(s))}>
                {tr('tix.storeEdit')}
              </button>
              <button
                type="button"
                className="btn small danger"
                disabled={busy || s.tournaments > 0}
                onClick={() => {
                  if (!window.confirm(tr('tix.storeConfirmDelete', { name: s.name }))) return;
                  void run(async () => {
                    await api.ticketStores.remove(s.id);
                    if (editing === s.id) setEditing(null);
                    onChange(stores.filter((x) => x.id !== s.id));
                  });
                }}
              >
                {tr('tix.storeDelete')}
              </button>
            </span>
          </li>
        ))}
      </ul>
      {editing === null ? (
        <button type="button" className="btn small" onClick={() => open(null)}>
          {tr('tix.storeNew')}
        </button>
      ) : (
        <div className="tix-store-form">
          <b className="small">{tr(current ? 'tix.storeEditTitle' : 'tix.storeNew')}</b>
          <div className="tour-form-row">
            <div className="field">
              <label htmlFor="tix-store-name">{tr('tix.storeName')}</label>
              <input
                id="tix-store-name"
                className="admin-search"
                value={form.name}
                maxLength={60}
                placeholder={tr('tix.storeNamePlaceholder')}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="tix-store-domain">{tr('tix.storeDomain')}</label>
              <input
                id="tix-store-domain"
                className="admin-search"
                value={form.domain}
                maxLength={200}
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={tr('tix.storeDomainPlaceholder')}
                onChange={(e) => setForm((f) => ({ ...f, domain: e.target.value }))}
              />
            </div>
          </div>
          {current && <StoreSteps store={current} topics={topics} />}
          {current && (
            <div className="field">
              <label htmlFor="tix-store-secret">{tr('tix.storeSecret')}</label>
              <input
                id="tix-store-secret"
                className="admin-search"
                type="password"
                autoComplete="off"
                value={form.secret ?? ''}
                maxLength={200}
                placeholder={tr(current.hasSecret ? 'tix.storeSecretKeep' : 'tix.storeSecretNew')}
                onChange={(e) => setForm((f) => ({ ...f, secret: e.target.value }))}
              />
            </div>
          )}
          {error && <div className="error">{error}</div>}
          <div className="btn-row">
            {stores.length > 0 && (
              <button type="button" className="btn small" disabled={busy} onClick={() => setEditing(null)}>
                {tr('common.cancel')}
              </button>
            )}
            <button type="button" className="btn small primary" disabled={busy || form.name.trim().length < 2 || !form.domain.trim()} onClick={() => void save()}>
              {busy ? tr('common.saving') : current ? tr('common.save') : tr('tix.storeCreate')}
            </button>
          </div>
        </div>
      )}
      {error && editing === null && <div className="error">{error}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ formulário do torneio

type TicketForm = Pick<TournamentInput, 'ticketed' | 'ticketStoreId' | 'ticketProduct'>;

/**
 * Campos do ingresso no formulário do torneio: exigir ou não, a loja e o link do produto. As lojas são as de
 * quem edita; a loja que o torneio já usa (de outro organizador, quando é o admin que edita) continua na lista.
 */
export function TicketFormFields({ form, patch, initial }: { form: TicketForm; patch: (fields: Partial<TicketForm>) => void; initial?: TournamentDetail }) {
  const tr = useT();
  const [stores, setStores] = useState<TicketStore[] | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [managing, setManaging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!form.ticketed || stores) return;
    let stop = false;
    api.ticketStores.list().then(
      (r) => {
        if (stop) return;
        setStores(r.stores);
        setTopics(r.topics);
      },
      (e) => !stop && setError(errorText(e)),
    );
    return () => {
      stop = true;
    };
  }, [form.ticketed, stores]);

  const chosen = stores?.find((s) => s.id === form.ticketStoreId) ?? null;
  /** A loja do torneio que não é de quem edita: fica como opção, só com o nome. */
  const foreign = form.ticketStoreId && stores && !chosen && initial?.ticketStoreId === form.ticketStoreId ? (initial.ticket?.store ?? form.ticketStoreId) : null;

  return (
    <div className="field tix-form-fields">
      <label className="check">
        <input type="checkbox" checked={Boolean(form.ticketed)} onChange={(e) => patch({ ticketed: e.target.checked })} />
        {tr('tix.formCheck')}
      </label>
      <p className="muted small">{tr('tix.formHint')}</p>
      {form.ticketed && (
        <>
          {error && <div className="error">{error}</div>}
          <div className="tour-form-row">
            <div className="field">
              <label htmlFor="tix-form-store">{tr('tix.formStore')}</label>
              <select
                id="tix-form-store"
                className="admin-search"
                value={form.ticketStoreId ?? ''}
                disabled={!stores}
                onChange={(e) => patch({ ticketStoreId: e.target.value || null })}
              >
                <option value="">{tr(stores ? 'tix.formStoreNone' : 'common.loading')}</option>
                {foreign && <option value={form.ticketStoreId!}>{foreign}</option>}
                {stores?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field tix-form-manage">
              <button type="button" className="btn small" disabled={!stores} aria-expanded={managing} onClick={() => setManaging((m) => !m)}>
                {tr('tix.formManageStores')}
              </button>
            </div>
          </div>
          {managing && stores && (
            <TicketStores
              stores={stores}
              topics={topics}
              onClose={() => setManaging(false)}
              onChange={(next, touched) => {
                setStores(next);
                // A loja recém-cadastrada já fica escolhida; a apagada sai do torneio.
                if (touched && !form.ticketStoreId) patch({ ticketStoreId: touched.id });
                if (form.ticketStoreId && !next.some((s) => s.id === form.ticketStoreId) && !foreign) patch({ ticketStoreId: null });
              }}
            />
          )}
          {form.ticketStoreId ? (
            <div className="field">
              <label htmlFor="tix-form-product">{tr('tix.formProduct')}</label>
              <input
                id="tix-form-product"
                className="admin-search"
                value={form.ticketProduct ?? ''}
                maxLength={500}
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={tr('tix.formProductPlaceholder')}
                onChange={(e) => patch({ ticketProduct: e.target.value })}
              />
              <p className="muted small">{tr('tix.formProductHint')}</p>
              {chosen && (!chosen.hasSecret || !chosen.lastEventAt) && <p className="small tix-status warn">{tr('tix.formStoreNotReady')}</p>}
            </div>
          ) : (
            <p className="muted small">{tr('tix.formGuestsOnlyHint')}</p>
          )}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ organizador: vendidos e convidados

/** Para quem gerencia: a situação da loja, os ingressos do produto do torneio e a lista de convidados. */
export function TicketAdminPanel({ t }: { t: TournamentDetail }) {
  const tr = useT();
  const [data, setData] = useState<TicketAdmin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [emails, setEmails] = useState('');

  const load = useCallback(() => api.tournaments.tickets(t.id).then(setData, (e) => setError(errorText(e))), [t.id]);
  // Cada inscrição nova pode ter usado um ingresso: a contagem acompanha a lista de inscritos.
  useEffect(() => {
    void load();
  }, [load, t.players.length, t.ticketStoreId, t.ticketProduct]);

  /** Ação que devolve a visão atualizada; diz se deu certo. */
  const run = async (fn: () => Promise<TicketAdmin>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      setData(await fn());
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tour-late tix-admin">
      <h3>{tr('tix.adminTitle')}</h3>
      {error && <div className="error">{error}</div>}
      {!data && !error && <p className="muted small">{tr('common.loading')}</p>}
      {data && (
        <>
          {!data.store ? (
            <p className="small muted">{tr('tix.adminNoStore')}</p>
          ) : (
            <>
              {!data.store.hasSecret ? (
                <div className="error">{tr('tix.adminStoreNoSecret', { name: data.store.name })}</div>
              ) : (
                !data.store.lastEventAt && <div className="error">{tr('tix.adminStoreWaiting', { name: data.store.name })}</div>
              )}
              <p className="small">{tr('tix.adminCounts', data.counts)}</p>
              <div className="btn-row">
                {data.tickets.length > 0 && (
                  <button className="btn small" aria-expanded={listOpen} onClick={() => setListOpen((o) => !o)}>
                    {listOpen ? tr('tix.adminHide') : tr('tix.adminShow', { n: data.tickets.length })}
                  </button>
                )}
                <button className="btn small" disabled={busy} onClick={() => void run(() => api.tournaments.tickets(t.id))}>
                  {tr('tix.adminRefresh')}
                </button>
              </div>
              {data.tickets.length === 0 && <p className="small muted">{tr('tix.adminEmpty')}</p>}
              {listOpen && data.tickets.length > 0 && (
                <div className="tix-table-wrap">
                  <table className="tix-table">
                    <thead>
                      <tr>
                        <th>{tr('tix.colOrder')}</th>
                        <th>{tr('tix.colEmail')}</th>
                        <th>{tr('tix.colState')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.tickets.map((k, i) => (
                        <tr key={i} className={k.state === 'revoked' ? 'muted' : ''}>
                          <td>{k.orderName}</td>
                          <td>{k.email ?? '—'}</td>
                          <td>{tr(`tix.state.${k.state}`, { name: k.holderName ?? tr('tix.noName'), code: k.code ?? '' })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
          <h3>{tr('tix.guestsTitle')}</h3>
          <p className="small muted">{tr('tix.guestsHint')}</p>
          {data.guests.length > 0 && (
            <>
              <p className="small">
                <b>{tr('tix.guestsCount', { n: data.guests.length })}</b>
              </p>
              <ul className="tour-judge-list tix-guests">
                {data.guests.map((g) => (
                  <li key={g.email}>
                    <span>{g.email}</span>
                    <button className="btn small" disabled={busy} onClick={() => void run(() => api.tournaments.removeGuest(t.id, g.email))}>
                      {tr('tix.guestRemove')}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <form
            className="tix-guest-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (emails.trim()) void run(() => api.tournaments.addGuests(t.id, emails)).then((ok) => ok && setEmails(''));
            }}
          >
            <textarea
              className="admin-search"
              rows={2}
              value={emails}
              placeholder={tr('tix.guestsPlaceholder')}
              aria-label={tr('tix.guestsPlaceholder')}
              onChange={(e) => setEmails(e.target.value)}
            />
            <button className="btn small" type="submit" disabled={busy || !emails.includes('@')}>
              {tr('tix.guestsAdd')}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
