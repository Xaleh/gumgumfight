// Ingressos dos torneios: o painel de quem vê o torneio (comprar, "tenho um código" e os
// códigos a repassar), os campos do ingresso no formulário do torneio, o cadastro das lojas de ingressos
// (Shopify) e, para o organizador, os ingressos vendidos e a lista de convidados.
//
// O ingresso é comprado na loja do organizador. O botão "Comprar ingresso" abre o checkout dela levando a
// conta de quem compra; quando o pedido é pago, a loja avisa o site e o ingresso cai na conta. O painel
// consulta o servidor enquanto espera essa confirmação.

import { useCallback, useEffect, useState } from 'react';
import { api, type MyTicket, type PixPaymentAdmin, type TicketAdmin, type TicketStore, type TicketStoreInput, type TournamentDetail, type TournamentInput } from '../api';
import { useAuth } from '../auth';
import { useLocale, useT } from '../i18n';
import { fmtDateTime } from '../i18n/format';
import { receiptFile } from '../picture';
import { poll } from '../poll';
import { Field, Note, ToggleRow } from './TourFormParts';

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

/** Centavos → "25,50" (o valor no formulário do torneio). */
export const centsText = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

/** Valor em reais, no formato do idioma (o ingresso por Pix é sempre em reais). */
const money = (cents: number, locale: string) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' }).format(cents / 100);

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
  const [mode, setMode] = useState<'code' | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const has = Boolean(mine?.has);
  const waiting = Boolean(user && ticket?.online && mine && !mine.has && t.status !== 'finished');
  /** Comprovante do Pix esperando o organizador: a página confere de vez em quando se ele já decidiu. */
  const pixStatus = mine?.pix?.status ?? null;
  const pixPending = Boolean(user && pixStatus === 'pending' && t.status !== 'finished');
  useEffect(() => {
    if (!pixPending) return;
    return poll(() => api.tournaments.ticket(t.id).then((v) => void (v.myTicket?.pix?.status !== 'pending' && onChanged())), 15_000, { immediate: false });
  }, [pixPending, t.id, onChanged]);
  // Enquanto a conta não tem ingresso, a compra pode ser confirmada pela loja a qualquer momento.
  useEffect(() => {
    if (!waiting) return;
    return poll(() => api.tournaments.ticket(t.id).then((v) => void (v.myTicket?.has && onChanged())), 5000, { immediate: false });
  }, [waiting, t.id, onChanged]);

  // Torneio encerrado não tem mais o que comprar; o Judge (que não joga) entra sem ingresso; quem organiza o torneio por
  // Pix é quem recebe (vê a chave e os pagamentos em Organização).
  if (!ticket || !mine || t.status === 'finished' || (t.isJudge && !t.canManage && !mine.has)) return null;
  if (t.canManage && ticket.pix && !mine.pix && !mine.has) return null;

  /**
   * O painel do Pix: para quem ainda não entrou, no torneio por Pix; e para quem entrou pelo Pix aprovado (mostra a
   * aprovação e deixa trocar a chave do prêmio, mesmo que o torneio tenha deixado de ser por Pix).
   */
  const pixApproved = mine.pix?.status === 'approved' && !mine.guest && !mine.organizer;
  const pixView = Boolean(user && (has ? pixApproved : mine.pixKey));

  const submit = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setMode(null);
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
      {pixView ? (
        <PixPay t={t} mine={mine} price={ticket.pix?.price ?? null} onChanged={onChanged} />
      ) : has ? (
        <>
          <p className="tour-my-result">{tr(mine.organizer ? 'tix.confirmedOrganizer' : mine.guest ? 'tix.confirmedGuest' : 'tix.confirmed')}</p>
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
          {mine.buyUrl && !mine.guest && !mine.organizer && t.status === 'registration' && (
            <p className="small tix-more">
              <a href={mine.buyUrl} target="_blank" rel="noopener noreferrer">
                {tr('tix.buyMore')}
              </a>
            </p>
          )}
        </>
      ) : !user ? (
        <p className="muted small">{tr(ticket.pix ? 'tix.pixSignIn' : ticket.online ? 'tix.gateSignIn' : 'tix.gateGuestsOnly')}</p>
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
            <button className={['btn', mode === 'code' ? 'on' : ''].join(' ')} aria-expanded={mode === 'code'} onClick={() => setMode(mode === 'code' ? null : 'code')}>
              {tr('tix.codeToggle')}
            </button>
          </div>
          {mode === null && (
            <>
              <p className="muted small">{tr('tix.waiting')}</p>
              <p className="muted small">{tr('tix.otherEmailHint')}</p>
            </>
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

/**
 * Ingresso por Pix, para quem joga: a chave e o valor, o comprovante e a chave Pix da pessoa (para receber um prêmio).
 * Depois de mandar, a situação: esperando o organizador, recusado (com o motivo: manda outro) ou aprovado.
 */
function PixPay({ t, mine, price, onChanged }: { t: TournamentDetail; mine: MyTicket; price: number | null; onChanged: () => void }) {
  const tr = useT();
  const locale = useLocale();
  const pay = mine.pix ?? null;
  const status = pay?.status ?? null;
  const [prizeKey, setPrizeKey] = useState(pay?.prizeKey ?? '');
  const [receipt, setReceipt] = useState<{ data: string; name: string } | null>(null);
  /** Esperando ou aprovado: o formulário só abre quando a pessoa quer trocar algo. */
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = status === null || status === 'rejected' || editing;
  const needsReceipt = status === null || status === 'rejected';
  const closed = t.status === 'finished';

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      setReceipt({ data: await receiptFile(file), name: file.name });
    } catch {
      setError(tr('errors.pixReceiptInvalid'));
    }
  };
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.tournaments.sendPix(t.id, prizeKey.trim(), status === 'approved' ? null : (receipt?.data ?? null));
      setReceipt(null);
      setEditing(false);
      onChanged();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tix-pix">
      {status === 'approved' && <p className="tour-my-result">{tr('tix.pixApproved')}</p>}
      {status === 'pending' && (
        <p className="tix-status wait">{tr('tix.pixPending', { date: fmtDateTime(pay!.sentAt, locale) })}</p>
      )}
      {status === 'rejected' && <div className="error">{pay?.note ? tr('tix.pixRejectedNote', { note: pay.note }) : tr('tix.pixRejected')}</div>}
      {status !== 'approved' && !closed && (
        <>
          {status === null && <p className="small">{tr('tix.pixIntro')}</p>}
          <dl className="tix-pix-info">
            {price !== null && (
              <>
                <dt>{tr('tix.pixPrice')}</dt>
                <dd>
                  <b>{money(price, locale)}</b>
                </dd>
              </>
            )}
            {mine.pixKey && (
              <>
                <dt>{tr('tix.pixKey')}</dt>
                <dd className="tix-url">
                  <code>{mine.pixKey}</code>
                  <CopyButton text={mine.pixKey} />
                </dd>
              </>
            )}
          </dl>
        </>
      )}
      {pay && !open && (
        <p className="small">
          {tr('tix.pixMyKey')} <code>{pay.prizeKey ?? '—'}</code>{' '}
          <button type="button" className="btn small" onClick={() => setEditing(true)}>
            {tr(status === 'approved' ? 'tix.pixChangeKey' : 'tix.pixChange')}
          </button>
        </p>
      )}
      {open && !(closed && status !== 'approved') && (
        <form
          className="tix-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {status !== 'approved' && (
            <div className="field">
              <span className="field-label">{tr('tix.pixReceipt')}</span>
              <div className="btn-row">
                <label className="btn small">
                  {receipt ? tr('tix.pixReceiptChange') : tr('tix.pixReceiptChoose')}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    hidden
                    onChange={(e) => {
                      void pick(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {receipt && <span className="small muted tix-pix-file">{receipt.name}</span>}
              </div>
              <p className="muted small">{tr(needsReceipt ? 'tix.pixReceiptHint' : 'tix.pixReceiptKeepHint')}</p>
            </div>
          )}
          <div className="field">
            <label htmlFor="tix-pix-prize">{tr('tix.pixMyKeyLabel')}</label>
            <input
              id="tix-pix-prize"
              className="admin-search"
              value={prizeKey}
              maxLength={100}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder={tr('tix.pixMyKeyPlaceholder')}
              onChange={(e) => setPrizeKey(e.target.value)}
            />
            <p className="muted small">{tr('tix.pixMyKeyHint')}</p>
          </div>
          <div className="btn-row">
            {editing && (
              <button type="button" className="btn small" disabled={busy} onClick={() => setEditing(false)}>
                {tr('common.cancel')}
              </button>
            )}
            <button className="btn primary" type="submit" disabled={busy || prizeKey.trim().length < 3 || (needsReceipt && !receipt)}>
              {busy ? tr('common.saving') : tr(status === 'approved' ? 'tix.pixSaveKey' : 'tix.pixSend')}
            </button>
          </div>
        </form>
      )}
      {error && <div className="error">{error}</div>}
    </div>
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

type TicketForm = Pick<TournamentInput, 'ticketed' | 'ticketStoreId' | 'ticketProduct' | 'ticketPixKey' | 'ticketPixPrice'>;

/** Como quem joga consegue o ingresso: comprando na loja (Shopify), pagando por Pix (o organizador confere) ou só convidado. */
type TicketMode = 'store' | 'pix' | 'guests';
const modeOf = (f: TicketForm): TicketMode => (f.ticketStoreId ? 'store' : typeof f.ticketPixKey === 'string' ? 'pix' : 'guests');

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
  /** "Loja" escolhida antes de haver uma loja na lista: o seletor da loja aparece vazio. */
  const [storeMode, setStoreMode] = useState(false);
  const mode: TicketMode = storeMode && !form.ticketStoreId ? 'store' : modeOf(form);
  const pickMode = (m: TicketMode) => {
    setStoreMode(m === 'store');
    if (m === 'store') patch({ ticketPixKey: null, ticketStoreId: form.ticketStoreId ?? stores?.[0]?.id ?? null });
    else if (m === 'pix') patch({ ticketStoreId: null, ticketPixKey: form.ticketPixKey ?? '' });
    else patch({ ticketStoreId: null, ticketPixKey: null });
  };

  return (
    <ToggleRow
      id="tix-form-ticketed"
      label={tr('tix.formCheck')}
      hint={tr('tix.formHint')}
      checked={Boolean(form.ticketed)}
      // O torneio que passa a ter ingresso começa pelo Pix (o caminho sem loja).
      onChange={(on) => patch({ ticketed: on, ...(on && !form.ticketStoreId && form.ticketPixKey == null && !initial?.ticket ? { ticketPixKey: '' } : {}) })}
    >
      <div className="tix-form-fields">
          {error && <div className="error">{error}</div>}
          <Field id="tix-form-mode" label={tr('tix.formMode')}>
            <select id="tix-form-mode" className="admin-search" value={mode} onChange={(e) => pickMode(e.target.value as TicketMode)}>
              <option value="pix">{tr('tix.formModePix')}</option>
              <option value="store">{tr('tix.formModeStore')}</option>
              <option value="guests">{tr('tix.formModeGuests')}</option>
            </select>
          </Field>
          {mode === 'pix' && (
            <>
              <div className="tour-form-row">
                <Field id="tix-form-pix-key" label={tr('tix.formPixKey')}>
                  <input
                    id="tix-form-pix-key"
                    className="admin-search"
                    value={form.ticketPixKey ?? ''}
                    maxLength={100}
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={tr('tix.formPixKeyPlaceholder')}
                    onChange={(e) => patch({ ticketPixKey: e.target.value })}
                  />
                </Field>
                <Field id="tix-form-pix-price" label={tr('tix.formPixPrice')}>
                  <input
                    id="tix-form-pix-price"
                    className="admin-search"
                    value={form.ticketPixPrice ?? ''}
                    maxLength={14}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={tr('tix.formPixPricePlaceholder')}
                    onChange={(e) => patch({ ticketPixPrice: e.target.value })}
                  />
                </Field>
              </div>
              <Note>{tr('tix.formPixHint')}</Note>
            </>
          )}
          {mode === 'store' && (
            <>
              <div className="tix-store-pick">
                <Field id="tix-form-store" label={tr('tix.formStore')}>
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
                </Field>
                <button type="button" className="btn small tix-form-manage" disabled={!stores} aria-expanded={managing} onClick={() => setManaging((m) => !m)}>
                  {tr('tix.formManageStores')}
                </button>
              </div>
              {managing && stores && (
                <TicketStores
                  stores={stores}
                  topics={topics}
                  onClose={() => setManaging(false)}
                  onChange={(next, touched) => {
                    setStores(next);
                    // A loja recém-cadastrada já fica escolhida; a apagada sai do torneio.
                    if (touched && !form.ticketStoreId) patch({ ticketStoreId: touched.id, ticketPixKey: null });
                    if (form.ticketStoreId && !next.some((s) => s.id === form.ticketStoreId) && !foreign) patch({ ticketStoreId: null });
                  }}
                />
              )}
              {form.ticketStoreId ? (
                <Field
                  id="tix-form-product"
                  label={tr('tix.formProduct')}
                  hint={
                    <>
                      {tr('tix.formProductHint')}
                      {chosen && (!chosen.hasSecret || !chosen.lastEventAt) && <span className="tix-status warn tix-form-warn">{tr('tix.formStoreNotReady')}</span>}
                    </>
                  }
                >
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
                </Field>
              ) : (
                <Note>{tr('tix.formStorePick')}</Note>
              )}
            </>
          )}
          {mode === 'guests' && <Note>{tr('tix.formGuestsOnlyHint')}</Note>}
      </div>
    </ToggleRow>
  );
}

// ------------------------------------------------------------------ organizador: vendidos e convidados

const PIX_STATE = { pending: 'tix.pixStatePending', approved: 'tix.pixStateApproved', rejected: 'tix.pixStateRejected' } as const;

/**
 * Para quem gerencia, no torneio por Pix: os comprovantes a conferir (aprovar libera a inscrição; recusar pede o motivo)
 * e as chaves Pix dos jogadores, em ordem de colocação depois do fim, para pagar a premiação.
 */
function PixAdmin({ t, data, busy, run }: { t: TournamentDetail; data: TicketAdmin; busy: boolean; run: (fn: () => Promise<TicketAdmin>) => Promise<boolean> }) {
  const tr = useT();
  const locale = useLocale();
  const pays = data.pixPayments ?? [];
  const count = (st: PixPaymentAdmin['status']) => pays.filter((p) => p.status === st).length;
  const decide = (p: PixPaymentAdmin, approve: boolean) => {
    let note: string | undefined;
    if (!approve) {
      const typed = window.prompt(tr('tix.pixRejectPrompt', { name: p.name ?? tr('tix.noName') }));
      if (typed === null) return;
      note = typed.trim() || undefined;
    }
    void run(() => api.tournaments.decidePix(t.id, p.userId, approve, note));
  };
  const byUser = new Map(pays.map((p) => [p.userId, p] as const));
  /** Depois do torneio: a classificação com a chave de cada um (quem pagou por Pix). */
  const prizeRows = t.status === 'finished' ? t.standings.filter((s) => byUser.get(s.userId)?.prizeKey) : [];

  return (
    <div className="tix-pix-admin">
      {data.pix && (
        <p className="small">
          {tr('tix.pixAdminKey')} <code>{data.pix.key}</code>
          {data.pix.price !== null && <> · {tr('tix.pixAdminPrice', { price: money(data.pix.price, locale) })}</>}
        </p>
      )}
      <p className="small">{tr('tix.pixAdminCounts', { pending: count('pending'), approved: count('approved'), rejected: count('rejected') })}</p>
      {pays.length === 0 && <p className="small muted">{tr('tix.pixAdminEmpty')}</p>}
      {prizeRows.length > 0 && (
        <>
          <h3>{tr('tix.pixPrizeTitle')}</h3>
          <p className="small muted">{tr('tix.pixPrizeHint')}</p>
          <ol className="tix-pix-prizes">
            {prizeRows.map((s) => {
              const key = byUser.get(s.userId)!.prizeKey!;
              return (
                <li key={s.userId}>
                  <span className="tix-pix-rank">{s.rank}º</span>
                  <b>{s.name}</b>
                  <code>{key}</code>
                  <CopyButton text={key} />
                </li>
              );
            })}
          </ol>
        </>
      )}
      {pays.length > 0 && (
        <ul className="tix-pix-list">
          {pays.map((p) => (
            <li key={p.userId} className={`tix-pix-item ${p.status}`}>
              <div className="tix-pix-head">
                <b>{p.name ?? tr('tix.noName')}</b>
                <span className={['tix-status', p.status === 'approved' ? 'ok' : p.status === 'pending' ? 'wait' : 'warn'].join(' ')}>{tr(PIX_STATE[p.status])}</span>
                {p.registered && <span className="muted small">{tr('tix.pixRegistered')}</span>}
                <span className="muted small">{tr('tix.pixSentAt', { date: fmtDateTime(p.sentAt, locale) })}</span>
              </div>
              {p.prizeKey && (
                <div className="small tix-url">
                  {tr('tix.pixPlayerKey')} <code>{p.prizeKey}</code>
                  <CopyButton text={p.prizeKey} />
                </div>
              )}
              {p.status === 'rejected' && p.note && <p className="small muted">{tr('tix.pixRejectedWhy', { note: p.note })}</p>}
              <div className="btn-row">
                {p.receiptUrl && (
                  <a className="btn small" href={p.receiptUrl} target="_blank" rel="noopener noreferrer">
                    {tr(p.receiptPdf ? 'tix.pixReceiptPdf' : 'tix.pixReceiptOpen')}
                  </a>
                )}
                {p.status !== 'approved' && (
                  <button className="btn small primary" disabled={busy} onClick={() => decide(p, true)}>
                    {tr('tix.pixApprove')}
                  </button>
                )}
                {p.status !== 'rejected' && (p.status === 'pending' || t.status === 'registration') && (
                  <button className="btn small danger" disabled={busy} onClick={() => decide(p, false)}>
                    {tr('tix.pixReject')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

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
  }, [load, t.players.length, t.ticketStoreId, t.ticketProduct, t.ticketPixKey]);
  // Ingresso por Pix: os comprovantes chegam a qualquer momento; a lista se atualiza sozinha.
  const pixLive = Boolean(data?.pix) && t.status !== 'finished';
  useEffect(() => {
    if (!pixLive) return;
    return poll(() => api.tournaments.tickets(t.id).then(setData, () => undefined), 30_000, { immediate: false });
  }, [pixLive, t.id]);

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
          {(data.pix || (data.pixPayments?.length ?? 0) > 0) && <PixAdmin t={t} data={data} busy={busy} run={run} />}
          {data.pix ? null : !data.store ? (
            <p className="small muted">{tr('tix.adminNoStore')}</p>
          ) : (
            <>
              {!data.store.hasSecret ? (
                <div className="error">{tr('tix.adminStoreNoSecret', { name: data.store.name })}</div>
              ) : (
                !data.store.lastEventAt && <div className="error">{tr('tix.adminStoreWaiting', { name: data.store.name })}</div>
              )}
              <p className="small">{tr('tix.adminCounts', data.counts)}</p>
              {data.counts.spare > 0 && <p className="small muted">{tr('tix.adminSpareHint')}</p>}
              {data.revokedPlayers.some((p) => !p.dropped) && (
                <div className="error">
                  {tr('tix.adminRevoked', {
                    names: data.revokedPlayers
                      .filter((p) => !p.dropped)
                      .map((p) => p.name)
                      .join(', '),
                  })}
                </div>
              )}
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
