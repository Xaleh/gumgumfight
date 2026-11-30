// Barra superior do site: logo, seções, contador de conectados, doação e conta (com idioma e tema no menu dela).
// No desktop as seções ficam na barra; abaixo de 1024 px elas vão para o menu ☰
// (gaveta lateral), junto com a conta e os atalhos de admin/dev.

import { createContext, type RefObject, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ROLE_LABEL, TIER_LABEL } from '../api';
import { GoogleButton, useAuth } from '../auth';
import { useT } from '../i18n';
import { squarePicture } from '../picture';
import { LocaleSeg, SettingsModal, useSettings } from '../settings';
import { Icon, type IconName } from './Icons';

export interface NavItem {
  key: string;
  label: string;
  icon: IconName;
  onClick: () => void;
  /** Seção aberta agora. */
  current?: boolean;
}

/** Fecha com Esc (gaveta e menu da conta). */
function useEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);
}

/** Etapas de aperto da barra, da mais leve à mais forte (ver `useSqueeze`). */
const SQUEEZE_STEPS = ['1', '2', '3', '4'] as const;

/**
 * Aperta a barra quando as seções não cabem ao lado do bloco da direita: esconde a palavra
 * "conectados" (1), o nome da conta (2), os ícones das seções (3) e, por fim, manda as seções
 * para o menu ☰ (4). A largura dos textos muda com o idioma e o nome da conta, então mede em vez
 * de usar um ponto de quebra fixo. Mede a cada render (o contador e o nome mudam), quando as
 * fontes terminam de carregar e quando muda o tamanho da barra, do logo ou do bloco da direita
 * (imagens que carregam depois do render, como o logo e a foto, mudam o espaço das seções sem
 * re-render).
 */
function useSqueeze(innerRef: RefObject<HTMLDivElement>, navRef: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    fit();
  });
  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    // Em um frame à parte: o próprio `fit` muda esses tamanhos (evita o aviso de loop do observer).
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    ro.observe(inner);
    for (const child of Array.from(inner.children)) {
      if (child !== navRef.current) ro.observe(child);
    }
    void document.fonts?.ready.then(fit);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  function fit() {
    const inner = innerRef.current;
    const nav = navRef.current;
    if (!inner || !nav) return;
    const fits = () => nav.scrollWidth <= nav.clientWidth;
    delete inner.dataset.squeeze;
    for (const step of SQUEEZE_STEPS) {
      if (fits()) return;
      inner.dataset.squeeze = step;
    }
  }
}

function Avatar() {
  const { user } = useAuth();
  if (user?.picture) {
    return (
      <span className="avatar">
        <img src={user.picture} alt="" referrerPolicy="no-referrer" />
      </span>
    );
  }
  return <span className="avatar">{user ? (user.name ?? user.email ?? '?').slice(0, 1).toUpperCase() : <Icon name="user" size={18} />}</span>;
}

/** Trocar a foto da conta: escolher uma imagem (recortada e reduzida aqui) ou voltar para a do Google. */
function usePictureChange() {
  const { changePicture } = useAuth();
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const onFile = (file: File) =>
    run(async () => {
      const image = await squarePicture(file).catch(() => {
        throw new Error(t('account.photoUnreadable'));
      });
      await changePicture(image);
    });
  const fileInput = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void onFile(file);
      }}
    />
  );
  return { busy, error, fileInput, pick: () => input.current?.click(), reset: () => run(() => changePicture(null)) };
}

/** Nome, perfil e login/saída da conta (no menu da conta e na gaveta). */
function AccountBlock() {
  const { ready, user, clientId, signIn } = useAuth();
  const t = useT();
  const picture = usePictureChange();
  if (!ready) return null;
  return (
    <div className="account-block">
      {user ? (
        <button
          type="button"
          className="avatar-edit"
          aria-label={t('account.changePhoto')}
          title={t('account.changePhoto')}
          disabled={picture.busy}
          onClick={picture.pick}
        >
          <Avatar />
          <span className="avatar-edit-badge">
            <Icon name="camera" size={12} stroke={2.4} />
          </span>
        </button>
      ) : (
        <Avatar />
      )}
      {user ? (
        <div className="account-who">
          <strong>
            {user.name ?? t('account.google')}
            {user.role !== 'player' && <span className={['role-tag', user.role].join(' ')}>{t(ROLE_LABEL[user.role])}</span>}
            {user.supporter && (
              <span className="supporter-tag" title={t('support.tagTitle')}>
                ❤ {TIER_LABEL[user.supporter.tier]}
              </span>
            )}
            {user.team && (
              <span className="team-tag" title={t('team.tagTitle')}>
                {t('team.tag')}
              </span>
            )}
          </strong>
          {user.email && <span className="muted small">{user.email}</span>}
          {picture.fileInput}
          <div className="account-photo">
            {picture.busy ? (
              <span className="muted small">{t('account.photoSaving')}</span>
            ) : (
              <>
                <button type="button" className="account-photo-btn" onClick={picture.pick}>
                  {t('account.changePhoto')}
                </button>
                {user.customPicture && (
                  <button type="button" className="account-photo-btn" onClick={() => void picture.reset()}>
                    {t('account.googlePhoto')}
                  </button>
                )}
              </>
            )}
          </div>
          {picture.error && (
            <span className="account-photo-error small" role="alert">
              {picture.error}
            </span>
          )}
        </div>
      ) : clientId ? (
        <div className="account-who">
          <span className="muted small">{t('account.signInHint')}</span>
          <GoogleButton clientId={clientId} onCredential={signIn} />
        </div>
      ) : (
        <div className="account-who">
          <strong>{t('account.guest')}</strong>
          <span className="muted small">{t('account.loginOff')}</span>
        </div>
      )}
    </div>
  );
}

function NavButton({ item, onDone, className }: { item: NavItem; onDone?: () => void; className: string }) {
  return (
    <button
      type="button"
      className={[className, item.current ? 'on' : ''].join(' ')}
      aria-current={item.current ? 'page' : undefined}
      onClick={() => {
        onDone?.();
        item.onClick();
      }}
    >
      <Icon name={item.icon} />
      {item.label}
    </button>
  );
}

function ThemeButton({ className, withLabel }: { className: string; withLabel?: boolean }) {
  const { resolvedTheme, update } = useSettings();
  const t = useT();
  const next = resolvedTheme === 'dark' ? 'light' : 'dark';
  const label = t(next === 'dark' ? 'topbar.themeDark' : 'topbar.themeLight');
  return (
    <button type="button" className={className} aria-label={withLabel ? undefined : label} title={label} onClick={() => update({ theme: next })}>
      <Icon name={next === 'dark' ? 'moon' : 'sun'} size={18} />
      {withLabel && label}
    </button>
  );
}

function SignOutButton({ className, onDone }: { className: string; onDone?: () => void }) {
  const { user, signOut } = useAuth();
  const t = useT();
  if (!user) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onDone?.();
        void signOut();
      }}
    >
      <Icon name="logout" size={18} />
      {t('topbar.signOut')}
    </button>
  );
}

export function TopBar({
  nav,
  more = [],
  extra,
  online,
  onHome,
  support,
  name,
  alert = 0,
}: {
  /** Seções principais (na barra no desktop; na gaveta no celular). */
  nav: NavItem[];
  /** As outras seções: no menu da conta e, na gaveta, na lista principal logo depois das da barra. */
  more?: NavItem[];
  /** Configurações e atalhos de admin/dev (no menu da conta e na gaveta). */
  extra: NavItem[];
  /** Pessoas conectadas agora (null = ainda sem número). */
  online: number | null;
  onHome: () => void;
  /** Botão de doação à direita (só no desktop; no celular ele fica na gaveta, entre os `extra`). */
  support?: { label: string; title: string; onClick: () => void };
  /** Nome mostrado sem login (o apelido deste navegador). */
  name?: string | null;
  /** Avisos dentro do menu da conta (ex.: pedidos de amizade): um número sobre o avatar e o ☰. */
  alert?: number;
}) {
  const { user, clientId } = useAuth();
  const t = useT();
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useSqueeze(innerRef, navRef);
  useEscape(account, () => setAccount(false));

  // Menu da conta: fecha ao clicar fora.
  useEffect(() => {
    if (!account) return;
    const onDown = (e: PointerEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccount(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [account]);

  const onlineLabel = online === null ? t('topbar.counting') : t('topbar.online', { n: online });

  return (
    <header className="topbar">
      <div className="home-wrap topbar-inner" ref={innerRef}>
        <button type="button" className="topbar-logo" onClick={onHome} aria-label={t('topbar.home')}>
          <picture>
            <source media="(max-width: 480px)" srcSet="/brand/header-mark.svg" />
            <img src="/brand/header-logo-dark-bg.svg" alt="" />
          </picture>
        </button>

        <nav className="topbar-nav" ref={navRef} aria-label={t('topbar.nav')}>
          {nav.map((item) => (
            <NavButton key={item.key} item={item} className="topbar-link" />
          ))}
        </nav>

        <div className="topbar-right">
          <div className="live-pill" role="status" aria-label={onlineLabel} title={onlineLabel}>
            <span className={['live-dot', online === null ? 'off' : ''].join(' ')} />
            <span>{online ?? '–'}</span>
            <span className="live-pill-label">{t('topbar.onlineWord', { n: online ?? 0 })}</span>
          </div>
          {support && (
            <button type="button" className="support-pill desktop-only" title={support.title} onClick={support.onClick}>
              {support.label}
            </button>
          )}
          <div className="account-wrap desktop-only" ref={accountRef}>
            <button
              type="button"
              className="account-btn"
              aria-haspopup="true"
              aria-expanded={account}
              onClick={() => setAccount((v) => !v)}
            >
              <Avatar />
              <span className="account-btn-name">{user ? (user.name?.split(' ')[0] ?? t('topbar.account')) : (name ?? (clientId ? t('topbar.signIn') : t('topbar.account')))}</span>
              {alert > 0 && <span className="topbar-alert" aria-hidden="true">{alert}</span>}
              <Icon name="chevron" size={16} />
            </button>
            {account && (
              <div className="account-pop">
                <AccountBlock />
                {more.length > 0 && (
                  <div className="nav-list">
                    {more.map((item) => (
                      <NavButton key={item.key} item={item} className="nav-item" onDone={() => setAccount(false)} />
                    ))}
                  </div>
                )}
                <div className="nav-list">
                  {extra.map((item) => (
                    <NavButton key={item.key} item={item} className="nav-item" onDone={() => setAccount(false)} />
                  ))}
                  <SignOutButton className="nav-item" onDone={() => setAccount(false)} />
                </div>
                <div className="account-prefs">
                  <LocaleSeg flagWidth={24} />
                  <ThemeButton className="pill-btn" withLabel />
                </div>
              </div>
            )}
          </div>
          <button type="button" className="icon-btn menu-toggle" aria-label={t('topbar.openMenu')} aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <Icon name="menu" size={22} stroke={2.2} />
            {alert > 0 && <span className="topbar-alert" aria-hidden="true">{alert}</span>}
          </button>
        </div>
      </div>

      {drawer && <NavDrawer nav={[...nav, ...more]} extra={extra} onClose={() => setDrawer(false)} />}
    </header>
  );
}

/** A gaveta ☰: conta, seções, configurações e atalhos, idioma, tema e sair. Esc e o fundo fecham. */
function NavDrawer({ nav, extra, onClose }: { nav: NavItem[]; extra: NavItem[]; onClose: () => void }) {
  const t = useT();
  useEscape(true, onClose);
  // Gaveta aberta: a página atrás não rola.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return createPortal(
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <nav className="drawer" aria-label={t('topbar.menu')}>
        <div className="drawer-head">
          <img src="/brand/header-mark.svg" alt="" />
          <span>{t('topbar.menu')}</span>
          <button type="button" className="icon-btn" aria-label={t('topbar.closeMenu')} autoFocus onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <AccountBlock />
        <div className="nav-list">
          {nav.map((item) => (
            <NavButton key={item.key} item={item} className="nav-item" onDone={onClose} />
          ))}
        </div>
        {extra.length > 0 && (
          <div className="nav-list">
            {extra.map((item) => (
              <NavButton key={item.key} item={item} className="nav-item" onDone={onClose} />
            ))}
          </div>
        )}
        <div className="drawer-locale">
          <LocaleSeg flagWidth={28} />
        </div>
        <div className="drawer-foot">
          <ThemeButton className="pill-btn" withLabel />
          <SignOutButton className="pill-btn" onDone={onClose} />
        </div>
      </nav>
    </>,
    document.body,
  );
}

/**
 * Seções e atalhos que a gaveta ☰ das outras páginas mostra (o App monta, com a tela aberta marcada).
 * As configurações não entram aqui: o próprio `PageMenu` abre a janela delas.
 */
export const PageNavContext = createContext<{ nav: NavItem[]; extra: NavItem[] } | null>(null);

/**
 * O ☰ no cabeçalho das páginas fora da tela inicial: a mesma gaveta da barra do topo (seções, conta,
 * configurações, idioma e tema), para não precisar voltar ao menu só para mexer nas configurações.
 * `confirmLeave`: a página tem trabalho não salvo (pergunta antes de trocar de seção).
 */
export function PageMenu({ confirmLeave }: { confirmLeave?: () => boolean }) {
  const ctx = useContext(PageNavContext);
  const t = useT();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  if (!ctx) return null;
  const guard = (item: NavItem): NavItem => ({ ...item, onClick: () => (!confirmLeave || confirmLeave()) && item.onClick() });
  const extra: NavItem[] = [{ key: 'settings', label: t('menu.navSettings'), icon: 'sliders', onClick: () => setSettings(true) }, ...ctx.extra.map(guard)];
  return (
    <>
      <button type="button" className="icon-btn page-menu" aria-label={t('topbar.openMenu')} title={t('topbar.openMenu')} aria-expanded={open} onClick={() => setOpen(true)}>
        <Icon name="menu" size={22} stroke={2.2} />
      </button>
      {open && <NavDrawer nav={ctx.nav.map(guard)} extra={extra} onClose={() => setOpen(false)} />}
      {settings && <SettingsModal onClose={() => setSettings(false)} />}
    </>
  );
}
