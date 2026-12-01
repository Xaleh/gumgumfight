// Login com conta Google (Google Identity Services), por redirecionamento: o botão leva a página
// ao Google, que volta com um formulário para o servidor (POST /api/auth/google/redirect). O
// servidor confere o ID token, abre a sessão em cookie httpOnly e redireciona de volta à página.
// Sem popup: o popup ficava em branco em navegadores de dentro de apps (WhatsApp, Instagram) e em
// alguns celulares.

import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { api, type AppConfig, errorMessage, ownerToken, setCurrentSpoilerSet, type User } from './api';
import { useLocale } from './i18n';

interface GsiButtonOptions {
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  locale?: string;
  width?: number;
}

interface Gsi {
  accounts: {
    id: {
      initialize(
        o:
          | { client_id: string; ux_mode: 'redirect'; login_uri: string; nonce: string; auto_select?: boolean }
          | { client_id: string; ux_mode: 'popup'; callback: (r: { credential: string }) => void; auto_select?: boolean },
      ): void;
      renderButton(el: HTMLElement, o: GsiButtonOptions): void;
      disableAutoSelect(): void;
    };
  };
}

declare global {
  interface Window {
    google?: Gsi;
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let gsiPromise: Promise<Gsi> | null = null;

/** Carrega o script do Google uma vez só (e só quando o login está ligado no servidor). */
function loadGsi(): Promise<Gsi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  return (gsiPromise ??= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GSI_SRC;
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error('Google indisponível')));
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error('Não foi possível carregar o login do Google.'));
    };
    document.head.appendChild(s);
  }));
}

/** Rota do servidor que recebe o formulário do Google (cadastrada no Google Cloud como URI de redirecionamento). */
const LOGIN_PATH = '/api/auth/google/redirect';
const LOGIN_COOKIE = 'gg_login';
const LOGIN_RESULT_COOKIE = 'gg_login_result';

/** `nonce` deste carregamento da página: vai no ID token e no cookie, e o servidor confere que batem. */
const loginNonce = (() => {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
})();

const base64url = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/**
 * Grava o cookie que o servidor lê quando o Google volta: o `nonce`, a página atual (para voltar a
 * ela) e o código do navegador (os decks feitos aqui passam para a conta). SameSite=None porque
 * o formulário chega vindo do domínio do Google; o caminho limita o cookie às rotas do login.
 */
function armLogin() {
  const value = base64url(JSON.stringify({ n: loginNonce, next: location.pathname + location.search + location.hash, o: ownerToken() }));
  // SameSite=None exige Secure, que vale em HTTPS e em http://localhost (contexto seguro).
  document.cookie = `${LOGIN_COOKIE}=${value}; Path=/api/auth/google; Max-Age=3600; ${window.isSecureContext ? 'SameSite=None; Secure' : 'SameSite=Lax'}`;
}

/** Resultado do login por redirecionamento que o servidor deixou num cookie (lido uma vez e apagado). */
function takeLoginResult(): { decks: number } | { errorCode?: string; error?: string } | null {
  const raw = document.cookie
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${LOGIN_RESULT_COOKIE}=`));
  if (!raw) return null;
  document.cookie = `${LOGIN_RESULT_COOKIE}=; Path=/; Max-Age=0`;
  try {
    return JSON.parse(decodeURIComponent(raw.slice(LOGIN_RESULT_COOKIE.length + 1)));
  } catch {
    return null;
  }
}

const decksNotice = (decks: number) =>
  decks ? `${decks === 1 ? '1 deck deste navegador foi' : `${decks} decks deste navegador foram`} para a sua conta.` : null;

interface AuthCtx {
  /** Já sabemos se há sessão? */
  ready: boolean;
  user: User | null;
  /** Client ID do Google; null = login desligado no servidor. */
  clientId: string | null;
  /** Configuração pública do servidor (apoio ligado, acesso só para apoiadores…). */
  config: AppConfig | null;
  /** Aviso depois do login (ex.: decks trazidos do navegador). */
  notice: string | null;
  error: string | null;
  /** Login pelo popup do Google (só na mesa, para não sair da partida): troca o ID token pela sessão. */
  signIn: (credential: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Relê a sessão no servidor (ex.: depois de mudar o próprio perfil). */
  refresh: () => Promise<void>;
  /** Troca a foto da conta (data URL) ou, com null, volta para a do Google. Lança o erro do servidor. */
  changePicture: (image: string | null) => Promise<void>;
  /** Troca a logo do playmat de quem transmite (data URL) ou, com null, volta para a padrão. Lança o erro do servidor. */
  changePlaymatLogo: (image: string | null) => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Volta do Google: o servidor já abriu a sessão (ou recusou) e deixou o resultado num cookie.
  useEffect(() => {
    const result = takeLoginResult();
    if (!result) return;
    if ('decks' in result) setNotice(decksNotice(result.decks));
    else setError(errorMessage(result, 'Login inválido.'));
  }, []);

  // O servidor pode ainda estar subindo: tenta algumas vezes.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const load = (attempt: number) =>
      Promise.all([api.config(), api.me()])
        .then(([config, me]) => {
          if (cancelled) return;
          setClientId(config.googleClientId);
          setConfig(config);
          setCurrentSpoilerSet(config.spoilerSet);
          setUser(me.user);
          setReady(true);
        })
        .catch(() => {
          if (!cancelled && attempt < 15) timer = setTimeout(() => load(attempt + 1), 2000);
        });
    load(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const signIn = async (credential: string) => {
    try {
      const r = await api.googleLogin(credential);
      setUser(r.user);
      setError(null);
      setNotice(decksNotice(r.claimedDecks));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const refresh = async () => {
    const me = await api.me();
    setUser(me.user);
  };

  const changePicture = async (image: string | null) => {
    const r = image ? await api.setPicture(image) : await api.removePicture();
    setUser(r.user);
  };

  const changePlaymatLogo = async (image: string | null) => {
    const r = image ? await api.setPlaymatLogo(image) : await api.removePlaymatLogo();
    setUser(r.user);
  };

  const signOut = async () => {
    await api.logout().catch(() => undefined);
    window.google?.accounts.id.disableAutoSelect();
    setUser(null);
    setNotice(null);
  };

  return (
    <AuthContext.Provider value={{ ready, user, clientId, config, notice, error, signIn, signOut, refresh, changePicture, changePlaymatLogo }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}

/**
 * Botão oficial "Fazer login com o Google": leva a página ao Google e volta já com a sessão.
 * `popup`: abre o Google numa janela e a página fica onde está (na mesa, para não perder a
 * partida); em navegadores de dentro de apps essa janela pode ficar em branco.
 */
export function GoogleButton({ clientId, popup = false }: { clientId: string; popup?: boolean }) {
  const locale = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const { signIn } = useAuth();
  const handler = useRef(signIn);
  handler.current = signIn;

  // O clique cai dentro do iframe do Google, então o cookie do login é regravado antes: ao mostrar
  // o botão, ao passar o mouse ou tocar nele (a janela perde o foco para o iframe) e ao trocar de tela.
  useEffect(() => {
    if (popup) return;
    armLogin();
    const el = box.current;
    const onBlur = () => {
      if (el && document.activeElement && el.contains(document.activeElement)) armLogin();
    };
    el?.addEventListener('mouseenter', armLogin);
    window.addEventListener('blur', onBlur);
    window.addEventListener('popstate', armLogin);
    const timer = setInterval(armLogin, 15_000);
    return () => {
      el?.removeEventListener('mouseenter', armLogin);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('popstate', armLogin);
      clearInterval(timer);
    };
  }, [popup]);

  useEffect(() => {
    let cancelled = false;
    loadGsi()
      .then((gsi) => {
        if (cancelled || !box.current) return;
        // A configuração do Google vale para a página toda: cada botão refaz a sua ao aparecer.
        if (popup) {
          gsi.accounts.id.initialize({ client_id: clientId, ux_mode: 'popup', callback: (r) => void handler.current(r.credential) });
        } else {
          armLogin();
          gsi.accounts.id.initialize({ client_id: clientId, ux_mode: 'redirect', login_uri: location.origin + LOGIN_PATH, nonce: loginNonce });
        }
        gsi.accounts.id.renderButton(box.current, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          locale,
          width: Math.min(320, box.current.clientWidth || 320),
        });
      })
      .catch((e) => !cancelled && setFailed(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, [clientId, locale, popup]);

  return failed ? <div className="muted small">{failed}</div> : <div ref={box} className="google-btn" />;
}
