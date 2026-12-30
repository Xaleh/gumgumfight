import { registerCardCdn } from '@gumgum/engine';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { audio, BATTLE_TRACKS, type BattleTrack } from './audio';
import { BoardLayoutEditor } from './components/BoardLayoutEditor';
import { ConnectedApps } from './components/ConnectedApps';
import { Flag } from './components/Flags';
import { InstallButton } from './components/Install';
import { useMediaQuery } from './components/table/shared';
import { ShortcutsHelp } from './components/ShortcutsHelp';
import { type BoardStyle, DEFAULT_STYLE, parseStyle } from './game/boardLayout';
import { DEFAULT_LOCALE, detectLocale, I18nProvider, isLocale, type Locale, LOCALES, type MessageKey, useT } from './i18n';
import { notificationPermission, pushSupport, syncPush, useInstallMode, wakeLockSupported } from './pwa';

export type { Locale };
/** `system` segue o tema do aparelho (prefers-color-scheme). */
export type Theme = 'system' | 'light' | 'dark';

/**
 * Animações da mesa. `full`: tudo (cartas voando, as paradas no centro da mesa para a carta jogada, o ataque
 * que acertou, a habilidade ativada e o [Trigger], a faixa animada de troca de turno). `soft`: as cartas só vão
 * de um lugar ao outro, sem as paradas no centro nem a faixa animada. `off`: a mesa muda na hora.
 */
export type Animations = 'full' | 'soft' | 'off';
export const ANIMATIONS: readonly Animations[] = ['full', 'soft', 'off'];

export type StreamerLayout = 'lateral' | 'upright';
/** Cor do playmat da mesa lateral (todos com a bússola dourada no meio). */
export type Playmat = 'navy' | 'red' | 'green' | 'white';
export const PLAYMATS: readonly Playmat[] = ['navy', 'red', 'green', 'white'];

export interface Settings {
  /** Idioma da interface. O texto das cartas sai traduzido só em pt-BR; nos demais, o original em inglês. */
  locale: Locale;
  /** Preferência do jogador por imagens (só vale se o servidor permitir). */
  images: boolean;
  /** O servidor permite imagens? (CARD_IMAGES) */
  serverImages: boolean;
  /**
   * Confirmar ações: a escolha de alvos de um efeito só vale no botão "Confirmar". Desligado, vale assim que
   * estiver completa e a etapa de Counter se comporta como com `quickCounter`.
   */
  confirmActions: boolean;
  /** Etapa de Counter: tocar/arrastar usa a carta na hora, sem confirmar. */
  quickCounter: boolean;
  /** DON!! em um toque: tocar no 3º DON!! marca os 3 primeiros (desligado, cada toque marca ou desmarca um só). */
  donQuickPick: boolean;
  /** Atalhos de teclado na mesa (Espaço encerra o turno, Q W E R T escolhem os Personagens…); ver `game/shortcuts.ts`. */
  shortcuts: boolean;
  /** Cartas voando pela mesa, destaques no centro, faixa de turno e sorteio com dados: tudo, só o essencial ou nada. */
  animations: Animations;
  /** Replay: mostra o clique/seleção do jogador (contorno, toque e legenda) antes de cada ação. */
  replayCues: boolean;
  /** Treino contra o bot: dicas do treinador do tutorial na mesa (DON!! sobrando, Counter que salva...). */
  coachTips: boolean;
  /** Tema claro, escuro ou o do sistema. */
  theme: Theme;
  /** Online: mostrar as mensagens e os emotes que o oponente manda. */
  opponentChat: boolean;
  /** Antes de cada partida (fila, sala, treino, revanche): confirmar o deck, com a opção de trocar. */
  confirmDeck: boolean;
  /** Visão do Streamer: mesa lateral (jogadores à esquerda e à direita, vista de cima) ou em pé. */
  streamerLayout: StreamerLayout;
  /** Visão do Streamer, mesa lateral: a cor do playmat. */
  streamerPlaymat: Playmat;
  /** Partida no desktop: o painel lateral (histórico e decklist) aberto; fechado, a mesa ocupa a tela toda. */
  sidePanel: boolean;
  /** Partida no desktop: a mesa padrão ou um dos três modelos da mesa em pé; ver `game/boardLayout.ts`. */
  boardStyle: BoardStyle;
  /** Volume dos efeitos sonoros (0 = mudo … 1). */
  sfxVolume: number;
  /** Volume da música de fundo (0 = mudo … 1). */
  musicVolume: number;
  /** A faixa que toca durante a partida. */
  battleTrack: BattleTrack;
  /** Tela do celular sempre acesa durante a partida (Wake Lock). */
  keepAwake: boolean;
  /**
   * Notificações no celular. Ligadas por padrão (e em quem já usava o app, ver `PLAYER_DEFAULTS`); o
   * navegador ainda pede a permissão no primeiro toque (ver `usePushSync`).
   */
  notify: boolean;
  /** Avisos de partidas online (oponente entrou, sua vez) e de torneios (check-in, rodada, oponente na sala). */
  notifyMatches: boolean;
  notifyTournaments: boolean;
  /** Alguém entrou na fila (ranqueada ou partida rápida) e procura oponente. */
  notifyQueue: boolean;
  /** Avisos dos amigos: pedido de amizade, aceite e convite para partida. */
  notifyFriends: boolean;
  /** Avisos da liga por pontos: começo, última semana, ultrapassagens e o resultado final. */
  notifyLeague: boolean;
  /** Chave pública das notificações no servidor (null = desligadas lá). */
  pushKey: string | null;
}

type Editable = Exclude<keyof Settings, 'serverImages' | 'pushKey'>;
const EDITABLE: Editable[] = [
  'locale',
  'images',
  'confirmActions',
  'quickCounter',
  'donQuickPick',
  'shortcuts',
  'animations',
  'replayCues',
  'coachTips',
  'theme',
  'opponentChat',
  'confirmDeck',
  'streamerLayout',
  'streamerPlaymat',
  'sidePanel',
  'boardStyle',
  'sfxVolume',
  'musicVolume',
  'battleTrack',
  'keepAwake',
  'notify',
  'notifyMatches',
  'notifyTournaments',
  'notifyQueue',
  'notifyFriends',
  'notifyLeague',
];

interface Ctx extends Settings {
  showImages: boolean;
  /** Tema em uso depois de resolver `system`. */
  resolvedTheme: 'light' | 'dark';
  update: (patch: Partial<Pick<Settings, Editable>>) => void;
}

const KEY = 'gumgum.settings';
const DEFAULTS: Settings = {
  locale: DEFAULT_LOCALE,
  images: true,
  serverImages: false,
  confirmActions: true,
  quickCounter: false,
  donQuickPick: true,
  shortcuts: true,
  animations: 'full',
  replayCues: true,
  coachTips: true,
  theme: 'system',
  opponentChat: true,
  confirmDeck: true,
  streamerLayout: 'lateral',
  streamerPlaymat: 'navy',
  sidePanel: true,
  boardStyle: DEFAULT_STYLE,
  sfxVolume: 0.2,
  musicVolume: 0.2,
  battleTrack: 'adventure',
  keepAwake: true,
  notify: true,
  notifyMatches: true,
  notifyTournaments: true,
  notifyQueue: true,
  notifyFriends: true,
  notifyLeague: true,
  pushKey: null,
};

/** Volume salvo: número entre 0 e 1 (qualquer outra coisa volta ao padrão). */
function volume(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
}

const DARK_QUERY = '(prefers-color-scheme: dark)';
/** Cor da barra do navegador/PWA em cada tema (igual ao `--bg` escuro e ao azul-marinho da marca). */
const THEME_COLOR = { light: '#12304b', dark: '#0b1726' } as const;

/**
 * Idioma salvo. Versões antigas guardavam `lang: 'pt' | 'en'` (só do texto das cartas): vira
 * `locale`. Sem nada salvo, o idioma do navegador.
 */
function savedLocale(saved: Partial<Settings> & { lang?: unknown }): Locale {
  if (isLocale(saved.locale)) return saved.locale;
  if (saved.lang === 'pt') return 'pt-BR';
  if (saved.lang === 'en') return 'en';
  return detectLocale();
}

/** Animações salvas. Versões antigas guardavam só ligado/desligado (`true` / `false`). */
function savedAnimations(v: unknown): Animations {
  return v === false || v === 'off' ? 'off' : v === 'soft' ? 'soft' : 'full';
}

/** Grava as escolhas da pessoa neste navegador (só as editáveis). */
function save(next: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(EDITABLE.map((k) => [k, next[k]]))));
  } catch {
    /* armazenamento indisponível: vale só nesta sessão */
  }
}

/**
 * Padrões de dezembro de 2026, valendo para todos: quem abre o app pela primeira vez já começa assim, e quem já
 * tinha escolhas salvas recebe estes valores uma vez por navegador (depois disso vale o que a pessoa mudar nas
 * configurações). Ficam de fora o idioma, os volumes, a Visão do Streamer e o painel lateral; o layout da mesa
 * volta à clássica.
 * A marca substitui a antiga `gumgum.notifyDefaults`, que só ligava as notificações. O `index.html` lê a mesma
 * marca para não pintar o tema antigo antes deste ajuste.
 */
const PLAYER_DEFAULTS = 'gumgum.playerDefaults';
const PLAYER_DEFAULTS_VERSION = '2026-12';
const PLAYER_DEFAULTS_PATCH = {
  theme: 'system',
  images: true,
  confirmActions: true,
  quickCounter: false,
  donQuickPick: true,
  shortcuts: true,
  animations: 'full',
  replayCues: true,
  coachTips: true,
  boardStyle: DEFAULT_STYLE,
  confirmDeck: true,
  opponentChat: true,
  keepAwake: true,
  notify: true,
  notifyMatches: true,
  notifyTournaments: true,
  notifyQueue: true,
  notifyFriends: true,
  notifyLeague: true,
} satisfies Partial<Settings>;

function withPlayerDefaults(s: Settings): Settings {
  try {
    if (localStorage.getItem(PLAYER_DEFAULTS) === PLAYER_DEFAULTS_VERSION) return s;
    const next: Settings = { ...s, ...PLAYER_DEFAULTS_PATCH };
    if (localStorage.getItem(KEY)) save(next);
    localStorage.setItem(PLAYER_DEFAULTS, PLAYER_DEFAULTS_VERSION);
    return next;
  } catch {
    return s;
  }
}

function load(): Settings {
  return withPlayerDefaults(loadSaved());
}

function loadSaved(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS, locale: detectLocale() };
    const saved = JSON.parse(raw) as Partial<Settings>;
    const theme: Theme = saved.theme === 'light' || saved.theme === 'dark' ? saved.theme : 'system';
    return {
      ...DEFAULTS,
      ...saved,
      locale: savedLocale(saved),
      theme,
      animations: savedAnimations(saved.animations),
      streamerLayout: saved.streamerLayout === 'upright' ? 'upright' : 'lateral',
      streamerPlaymat: PLAYMATS.includes(saved.streamerPlaymat as Playmat) ? (saved.streamerPlaymat as Playmat) : 'navy',
      sidePanel: saved.sidePanel !== false,
      confirmActions: saved.confirmActions !== false,
      shortcuts: saved.shortcuts !== false,
      // `boardLayout`: os blocos da mesa montada peça a peça, de antes dos modelos prontos (só para converter).
      boardStyle: parseStyle(saved.boardStyle, (saved as { boardLayout?: unknown }).boardLayout),
      serverImages: false,
      pushKey: null,
      sfxVolume: volume(saved.sfxVolume, DEFAULTS.sfxVolume),
      musicVolume: volume(saved.musicVolume, DEFAULTS.musicVolume),
      battleTrack: BATTLE_TRACKS.includes(saved.battleTrack as BattleTrack) ? (saved.battleTrack as BattleTrack) : DEFAULTS.battleTrack,
    };
  } catch {
    return { ...DEFAULTS, locale: detectLocale() };
  }
}

/** Idioma que o app vai usar no primeiro render (para `main.tsx` carregar o dicionário antes). */
export function initialLocale(): Locale {
  return load().locale;
}

function systemDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches;
}

export function resolveTheme(theme: Theme): 'light' | 'dark' {
  return theme === 'system' ? (systemDark() ? 'dark' : 'light') : theme;
}

/**
 * Aplica o tema no `<html>` (`data-theme`, lido pelo CSS) e na cor da barra do navegador.
 * O `index.html` faz o mesmo antes do React carregar, para não piscar o tema claro.
 */
function applyTheme(resolved: 'light' | 'dark') {
  const root = document.documentElement;
  if (root.dataset.theme !== resolved) root.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);
}

const SettingsContext = createContext<Ctx | null>(null);

/** `locale`: idioma desta página, no lugar do salvo (o `lang=` do replay embutido); só é gravado se a pessoa mudar algo. */
export function SettingsProvider({ children, locale }: { children: ReactNode; locale?: Locale }) {
  const [settings, setSettings] = useState<Settings>(() => (locale ? { ...load(), locale } : load()));

  // O servidor pode ainda estar subindo: tenta algumas vezes.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const load = (attempt: number) =>
      api
        .config()
        .then((c) => {
          if (cancelled) return;
          registerCardCdn(c.cardCdn);
          setSettings((s) => ({ ...s, serverImages: c.cardImages, pushKey: c.pushKey ?? null }));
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

  // Áudio: destrava no primeiro gesto do usuário e segue os volumes escolhidos.
  useEffect(() => audio.install(), []);
  useEffect(() => audio.setVolumes({ sfx: settings.sfxVolume, music: settings.musicVolume }), [settings.sfxVolume, settings.musicVolume]);

  // Tema: aplica na hora e, em "Automático", acompanha a troca do sistema.
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() => resolveTheme(settings.theme));
  useEffect(() => {
    const sync = () => {
      const resolved = resolveTheme(settings.theme);
      setResolvedTheme(resolved);
      applyTheme(resolved);
    };
    sync();
    if (settings.theme !== 'system' || typeof matchMedia !== 'function') return;
    const query = matchMedia(DARK_QUERY);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [settings.theme]);

  const update: Ctx['update'] = (patch) =>
    setSettings((s) => {
      const next = { ...s, ...patch };
      save(next);
      return next;
    });

  return (
    <SettingsContext.Provider
      value={{ ...settings, showImages: settings.serverImages && settings.images, resolvedTheme, update }}
    >
      <I18nProvider locale={settings.locale}>{children}</I18nProvider>
    </SettingsContext.Provider>
  );
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings fora do SettingsProvider');
  return ctx;
}

const THEMES: { id: Theme; label: MessageKey; short?: MessageKey; title: MessageKey }[] = [
  { id: 'system', label: 'settings.themeSystem', short: 'settings.themeSystemShort', title: 'settings.themeSystemTitle' },
  { id: 'light', label: 'settings.themeLight', title: 'settings.themeLightTitle' },
  { id: 'dark', label: 'settings.themeDark', title: 'settings.themeDarkTitle' },
];

/** Seletor de idioma: só as bandeiras, com o nome do idioma no `title`/`aria-label`. */
export function LocaleSeg({ onChange, flagWidth = 26 }: { onChange?: (locale: Locale) => void; flagWidth?: number }) {
  const s = useSettings();
  const t = useT();
  return (
    <div className="seg small locale-seg" role="group" aria-label={t('settings.language')}>
      {LOCALES.map((l) => (
        <button
          key={l.code}
          type="button"
          className={s.locale === l.code ? 'on' : ''}
          aria-pressed={s.locale === l.code}
          aria-label={l.name}
          title={l.name}
          lang={l.code}
          onClick={() => {
            s.update({ locale: l.code });
            onChange?.(l.code);
          }}
        >
          <Flag locale={l.code} width={flagWidth} />
        </button>
      ))}
    </div>
  );
}

function ThemeSeg({ compact }: { compact?: boolean }) {
  const s = useSettings();
  const t = useT();
  return (
    <div className="seg small" role="group" aria-label={t('settings.theme')}>
      {THEMES.map((th) => (
        <button key={th.id} className={s.theme === th.id ? 'on' : ''} onClick={() => s.update({ theme: th.id })} title={t(th.title)}>
          {t(compact && th.short ? th.short : th.label)}
        </button>
      ))}
    </div>
  );
}

const ANIMATION_LABEL: Record<Animations, MessageKey> = { full: 'settings.animFull', soft: 'settings.animSoft', off: 'settings.animOff' };
const ANIMATION_TITLE: Record<Animations, MessageKey> = { full: 'settings.animFullTitle', soft: 'settings.animSoftTitle', off: 'settings.animOffTitle' };

/** Animações: completas, suaves ou desligadas. */
export function AnimationsSeg() {
  const s = useSettings();
  const t = useT();
  return (
    <div className="seg small" role="group" aria-label={t('settings.animations')}>
      {ANIMATIONS.map((a) => (
        <button key={a} type="button" className={s.animations === a ? 'on' : ''} aria-pressed={s.animations === a} onClick={() => s.update({ animations: a })} title={t(ANIMATION_TITLE[a])}>
          {t(ANIMATION_LABEL[a])}
        </button>
      ))}
    </div>
  );
}

/** Interruptor liga/desliga de uma opção. */
export function Switch({ on, disabled, label, onChange }: { on: boolean; disabled?: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={['switch', on ? 'on' : ''].join(' ')}
      disabled={disabled}
      onClick={() => onChange(!on)}
    />
  );
}

/**
 * Volume de um canal: botão de mudo (🔊/🔇) e barra de 0 a 100. O botão guarda o último volume
 * para o som voltar como estava; com tudo em zero, volta ao padrão.
 */
export function VolumeControl({ kind }: { kind: 'sfxVolume' | 'musicVolume' }) {
  const s = useSettings();
  const t = useT();
  const label = t(kind === 'sfxVolume' ? 'settings.sfxLabel' : 'settings.musicLabel');
  const value = s[kind];
  const before = useRef(value);
  if (value > 0) before.current = value;
  const toggle = () => s.update({ [kind]: value > 0 ? 0 : before.current > 0 ? before.current : DEFAULTS[kind] });
  return (
    <div className="volume">
      <button
        type="button"
        className="volume-mute"
        onClick={toggle}
        aria-label={t(value > 0 ? 'settings.muteLabel' : 'settings.unmuteLabel', { what: label })}
        title={t(value > 0 ? 'settings.mute' : 'settings.unmute')}
      >
        {value === 0 ? '🔇' : value < 0.5 ? '🔉' : '🔊'}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        aria-label={label}
        onChange={(e) => s.update({ [kind]: Number(e.target.value) / 100 })}
        onPointerUp={() => kind === 'sfxVolume' && audio.play('play')}
      />
    </div>
  );
}

const TRACK_LABEL: Record<BattleTrack, MessageKey> = { adventure: 'settings.trackAdventure', storm: 'settings.trackStorm', lofi: 'settings.trackLofi' };
const TRACK_TITLE: Record<BattleTrack, MessageKey> = {
  adventure: 'settings.trackAdventureTitle',
  storm: 'settings.trackStormTitle',
  lofi: 'settings.trackLofiTitle',
};

/**
 * Música da partida: uma das três faixas. Quem escolhe ouve a faixa na hora, mesmo fora da mesa (prévia);
 * ao fechar as Configurações a música do lugar volta. Na partida, a mesa já troca para a faixa escolhida.
 */
export function BattleTrackSeg() {
  const s = useSettings();
  const t = useT();
  useEffect(() => () => audio.preview(null), []);
  const pick = (track: BattleTrack) => {
    s.update({ battleTrack: track });
    audio.preview(`battle-${track}`);
  };
  return (
    <div className="seg small" role="group" aria-label={t('settings.battleTrack')}>
      {BATTLE_TRACKS.map((track) => (
        <button key={track} type="button" className={s.battleTrack === track ? 'on' : ''} aria-pressed={s.battleTrack === track} onClick={() => pick(track)} title={t(TRACK_TITLE[track])}>
          {t(TRACK_LABEL[track])}
        </button>
      ))}
    </div>
  );
}

/** "Ver atalhos": abre a lista dos atalhos de teclado por cima de onde estiver (Configurações ou o menu da partida). */
function ShortcutsButton({ className }: { className: string }) {
  const s = useSettings();
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {t('settings.shortcutsShow')}
      </button>
      {open && <ShortcutsHelp enabled={s.shortcuts} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Uma opção do modal: título e explicação à esquerda, controle à direita. */
function OptionRow({
  id,
  title,
  hint,
  disabled,
  spotlight,
  children,
}: {
  id?: string;
  title: string;
  hint?: string;
  disabled?: boolean;
  /** Em destaque (a opção que a janela abriu para mostrar). */
  spotlight?: boolean;
  children?: ReactNode;
}) {
  return (
    <div id={id} className={['option-row', disabled ? 'disabled' : '', spotlight ? 'focused' : ''].join(' ')}>
      <div className="option-text">
        <div className="option-title">{title}</div>
        {hint && <div className="option-hint">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

/**
 * Apelido do jogador: o nome do perfil deste navegador (`/api/players/me`), que aparece para o oponente nas
 * partidas online, contra o bot e no ranking. Salva no servidor; quem ouvir `gumgum:nickname` atualiza na hora.
 */
export const NICKNAME_EVENT = 'gumgum:nickname';

export function NicknameField({ compact }: { compact?: boolean }) {
  const t = useT();
  const [saved, setSaved] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    api
      .player()
      .then((p) => {
        if (!cancelled && p) {
          setSaved(p.name);
          setName(p.name);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  const trimmed = name.trim().replace(/\s+/g, ' ');
  const dirty = trimmed !== (saved ?? '');
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const p = await api.rename(trimmed);
      setSaved(p.name);
      setName(p.name);
      window.dispatchEvent(new CustomEvent(NICKNAME_EVENT, { detail: p.name }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className={['nickname', compact ? 'compact' : ''].join(' ')}
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty && trimmed.length >= 2) void save();
      }}
    >
      <input
        value={name}
        maxLength={24}
        placeholder={saved ?? t('settings.nickname')}
        aria-label={t('settings.nickname')}
        autoComplete="nickname"
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit" className="btn small primary" disabled={!dirty || busy || trimmed.length < 2}>
        {busy ? t('common.saving') : t('common.save')}
      </button>
      {error && <span className="warn small">{error}</span>}
    </form>
  );
}

/** O aparelho tem mouse ou trackpad (um PC): onde os atalhos de teclado fazem sentido. */
function finePointer(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(any-pointer: fine)').matches;
}

/** Controles compactos de idioma, tema, imagens, Counter e animações (menu da partida). */
export function SettingsControls() {
  const s = useSettings();
  const t = useT();
  return (
    <div className="settings">
      <div className="setting nickname-setting">
        <label className="sheet-label">{t('settings.nickname')}</label>
        <NicknameField compact />
      </div>
      <div className="setting">
        <LocaleSeg flagWidth={22} />
      </div>
      <div className="setting">
        <ThemeSeg compact />
      </div>
      <div className="setting animations-setting" title={t('settings.animationsHint')}>
        <label className="sheet-label">{t('settings.animations')}</label>
        <AnimationsSeg />
      </div>
      <label className={['check', s.serverImages ? '' : 'disabled'].join(' ')} title={s.serverImages ? '' : t('settings.imagesOffTitle')}>
        <input
          type="checkbox"
          checked={s.showImages}
          disabled={!s.serverImages}
          onChange={(e) => s.update({ images: e.target.checked })}
        />
        {t('settings.images')}
      </label>
      <label className="check" title={t('settings.confirmActionsHint')}>
        <input type="checkbox" checked={s.confirmActions} onChange={(e) => s.update({ confirmActions: e.target.checked })} />
        {t('settings.confirmActions')}
      </label>
      {/* Sem "Confirmar ações", o Counter já sai no toque: a opção fica marcada e travada. */}
      <label className={['check', s.confirmActions ? '' : 'disabled'].join(' ')} title={t('settings.quickCounterTitle')}>
        <input
          type="checkbox"
          checked={s.quickCounter || !s.confirmActions}
          disabled={!s.confirmActions}
          onChange={(e) => s.update({ quickCounter: e.target.checked })}
        />
        {t('settings.quickCounter')}
      </label>
      <label className="check" title={t('settings.donQuickPickHint')}>
        <input type="checkbox" checked={s.donQuickPick} onChange={(e) => s.update({ donQuickPick: e.target.checked })} />
        {t('settings.donQuickPick')}
      </label>
      {/* Só onde há mouse (PC): no celular não há teclado para os atalhos. */}
      {finePointer() && (
        <span className="shortcuts-setting">
          <label className="check" title={t('settings.shortcutsHint')}>
            <input type="checkbox" checked={s.shortcuts} onChange={(e) => s.update({ shortcuts: e.target.checked })} />
            {t('settings.shortcuts')}
          </label>
          <ShortcutsButton className="shortcuts-link" />
        </span>
      )}
      <label className="check" title={t('settings.replayCuesTitle')}>
        <input type="checkbox" checked={s.replayCues} onChange={(e) => s.update({ replayCues: e.target.checked })} />
        {t('settings.replayCues')}
      </label>
      <label className="check" title={t('settings.coachTipsHint')}>
        <input type="checkbox" checked={s.coachTips} onChange={(e) => s.update({ coachTips: e.target.checked })} />
        {t('settings.coachTips')}
      </label>
      <label className="check" title={t('settings.opponentChatTitle')}>
        <input type="checkbox" checked={s.opponentChat} onChange={(e) => s.update({ opponentChat: e.target.checked })} />
        {t('settings.opponentChat')}
      </label>
      {wakeLockSupported() && (
        <label className="check" title={t('settings.keepAwakeHint')}>
          <input type="checkbox" checked={s.keepAwake} onChange={(e) => s.update({ keepAwake: e.target.checked })} />
          {t('settings.keepAwake')}
        </label>
      )}
      <div className="setting volume-setting">
        <label className="sheet-label">{t('settings.sfx')}</label>
        <VolumeControl kind="sfxVolume" />
      </div>
      <div className="setting volume-setting">
        <label className="sheet-label">{t('settings.music')}</label>
        <VolumeControl kind="musicVolume" />
      </div>
      <div className="setting track-setting" title={t('settings.battleTrackHint')}>
        <label className="sheet-label">{t('settings.battleTrack')}</label>
        <BattleTrackSeg />
      </div>
    </div>
  );
}

/**
 * Notificações: ligadas por padrão, mas só valem com a permissão do navegador. Sem ela, o interruptor
 * aparece desligado; ligar pede a permissão (precisa ser num toque) e inscreve este navegador;
 * desligar cancela a inscrição (ver `usePushSync`). `spotlight`: a janela abriu para mostrar os avisos.
 */
const NOTIFICATIONS_ROW = 'settings-notifications';

function NotificationRows({ spotlight }: { spotlight?: boolean }) {
  const s = useSettings();
  const t = useT();
  const [problem, setProblem] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const support = pushSupport();
  const blocked = support === 'ok' && notificationPermission() === 'denied';
  const unavailable = !s.pushKey || support !== 'ok' || blocked;
  const hint: MessageKey = !s.pushKey
    ? 'settings.notificationsOff'
    : support === 'ios-install'
      ? 'settings.notificationsIos'
      : support === 'unsupported'
        ? 'settings.notificationsUnsupported'
        : blocked
          ? 'settings.notificationsDenied'
          : (problem ?? 'settings.notificationsHint');
  const turnOn = async () => {
    setBusy(true);
    setProblem(null);
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setProblem('settings.notificationsDenied');
      await syncPush(s.pushKey!, { locale: s.locale, matches: s.notifyMatches, tournaments: s.notifyTournaments, queue: s.notifyQueue, friends: s.notifyFriends, league: s.notifyLeague });
      s.update({ notify: true });
    } catch {
      setProblem('settings.notificationsError');
    } finally {
      setBusy(false);
    }
  };
  const on = s.notify && !unavailable && notificationPermission() === 'granted';
  return (
    <>
      <OptionRow id={NOTIFICATIONS_ROW} title={t('settings.notifications')} hint={t(hint)} disabled={unavailable} spotlight={spotlight}>
        <Switch
          on={on}
          disabled={unavailable || busy}
          label={t('settings.notifications')}
          onChange={(next) => (next ? void turnOn() : s.update({ notify: false }))}
        />
      </OptionRow>
      {on && (
        <>
          <OptionRow title={t('settings.notifyMatches')} hint={t('settings.notifyMatchesHint')}>
            <Switch on={s.notifyMatches} label={t('settings.notifyMatches')} onChange={(v) => s.update({ notifyMatches: v })} />
          </OptionRow>
          <OptionRow title={t('settings.notifyQueue')} hint={t('settings.notifyQueueHint')}>
            <Switch on={s.notifyQueue} label={t('settings.notifyQueue')} onChange={(v) => s.update({ notifyQueue: v })} />
          </OptionRow>
          <OptionRow title={t('settings.notifyTournaments')} hint={t('settings.notifyTournamentsHint')}>
            <Switch on={s.notifyTournaments} label={t('settings.notifyTournaments')} onChange={(v) => s.update({ notifyTournaments: v })} />
          </OptionRow>
          <OptionRow title={t('settings.notifyFriends')} hint={t('settings.notifyFriendsHint')}>
            <Switch on={s.notifyFriends} label={t('settings.notifyFriends')} onChange={(v) => s.update({ notifyFriends: v })} />
          </OptionRow>
          <OptionRow title={t('settings.notifyLeague')} hint={t('settings.notifyLeagueHint')}>
            <Switch on={s.notifyLeague} label={t('settings.notifyLeague')} onChange={(v) => s.update({ notifyLeague: v })} />
          </OptionRow>
        </>
      )}
    </>
  );
}

/** Instalar na tela de início: botão (Chrome/Android), instruções (iPhone ou menu do navegador) ou "já instalado". */
function InstallRow() {
  const t = useT();
  const mode = useInstallMode();
  const hint: Record<typeof mode, MessageKey> = {
    prompt: 'settings.installHint',
    ios: 'settings.installIos',
    menu: 'settings.installMenu',
    installed: 'settings.installed',
  };
  return (
    <OptionRow title={t('settings.install')} hint={t(hint[mode])}>
      {mode === 'prompt' && <InstallButton />}
    </OptionRow>
  );
}

/**
 * Modal de configurações (aberto no menu): cada opção de jogo com uma explicação e um interruptor
 * ou seletor. As escolhas ficam guardadas neste navegador (`localStorage`).
 */
export function SettingsModal({ onClose, focus }: { onClose: () => void; focus?: 'notifications' }) {
  const s = useSettings();
  const t = useT();
  // Aberta para mostrar os avisos (faixa da primeira notificação): rola até eles.
  useEffect(() => {
    if (focus === 'notifications') document.getElementById(NOTIFICATIONS_ROW)?.scrollIntoView({ block: 'start' });
  }, [focus]);
  /** Layout da mesa: a tela de personalização por cima das configurações (Esc fecha só ela). */
  const [layoutOpen, setLayoutOpen] = useState(false);
  /**
   * O layout da mesa só vale no desktop (a mesma largura em que a partida o usa, ver `layoutChoice` em
   * `Table`): no celular a opção fica desabilitada e a tela de personalização não abre.
   */
  const layoutAvailable = useMediaQuery('(min-width: 1000px)');
  const layoutShown = layoutOpen && layoutAvailable;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !layoutShown && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, layoutShown]);
  // A tela estreitou com a personalização aberta: ela fecha (não volta sozinha se a tela alargar de novo).
  useEffect(() => {
    if (!layoutAvailable) setLayoutOpen(false);
  }, [layoutAvailable]);
  if (layoutShown) return <BoardLayoutEditor onClose={() => setLayoutOpen(false)} />;
  return (
    <div className="modal-backdrop sheet-backdrop page-sheet centered" onClick={onClose}>
      <div className="sheet settings-sheet" role="dialog" aria-label={t('settings.dialog')} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>{t('settings.title')}</h3>
          <button className="zoom-close static" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          <div className="option-list">
            <OptionRow title={t('settings.nickname')} hint={t('settings.nicknameHint')}>
              <NicknameField />
            </OptionRow>
            <OptionRow title={t('settings.language')} hint={t('settings.languageHint')}>
              <LocaleSeg />
            </OptionRow>
            <OptionRow title={t('settings.theme')} hint={t('settings.themeHint')}>
              <ThemeSeg />
            </OptionRow>
            <OptionRow title={t('settings.images')} hint={s.serverImages ? t('settings.imagesHint') : t('settings.imagesOff')} disabled={!s.serverImages}>
              <Switch on={s.showImages} disabled={!s.serverImages} label={t('settings.images')} onChange={(on) => s.update({ images: on })} />
            </OptionRow>
            <OptionRow title={t('settings.confirmActions')} hint={t('settings.confirmActionsHint')}>
              <Switch on={s.confirmActions} label={t('settings.confirmActions')} onChange={(on) => s.update({ confirmActions: on })} />
            </OptionRow>
            {/* Sem "Confirmar ações", o Counter já sai no toque: a opção fica ligada e travada. */}
            <OptionRow title={t('settings.quickCounter')} hint={t('settings.quickCounterHint')} disabled={!s.confirmActions}>
              <Switch
                on={s.quickCounter || !s.confirmActions}
                disabled={!s.confirmActions}
                label={t('settings.quickCounter')}
                onChange={(on) => s.update({ quickCounter: on })}
              />
            </OptionRow>
            <OptionRow title={t('settings.donQuickPick')} hint={t('settings.donQuickPickHint')}>
              <Switch on={s.donQuickPick} label={t('settings.donQuickPick')} onChange={(on) => s.update({ donQuickPick: on })} />
            </OptionRow>
            <OptionRow title={t('settings.shortcuts')} hint={t('settings.shortcutsHint')}>
              <div className="option-controls">
                <ShortcutsButton className="btn small" />
                <Switch on={s.shortcuts} label={t('settings.shortcuts')} onChange={(on) => s.update({ shortcuts: on })} />
              </div>
            </OptionRow>
            <OptionRow title={t('settings.animations')} hint={t('settings.animationsHint')}>
              <AnimationsSeg />
            </OptionRow>
            <OptionRow title={t('settings.replayCues')} hint={t('settings.replayCuesHint')}>
              <Switch on={s.replayCues} label={t('settings.replayCues')} onChange={(on) => s.update({ replayCues: on })} />
            </OptionRow>
            <OptionRow title={t('settings.coachTips')} hint={t('settings.coachTipsHint')}>
              <Switch on={s.coachTips} label={t('settings.coachTips')} onChange={(on) => s.update({ coachTips: on })} />
            </OptionRow>
            <OptionRow
              title={t('settings.boardLayout')}
              hint={t(layoutAvailable ? 'settings.boardLayoutHint' : 'settings.boardLayoutMobile')}
              disabled={!layoutAvailable}
            >
              <button type="button" className="btn small" disabled={!layoutAvailable} onClick={() => setLayoutOpen(true)}>
                {t('settings.boardLayoutBtn')}
              </button>
            </OptionRow>
            <OptionRow title={t('settings.confirmDeck')} hint={t('settings.confirmDeckHint')}>
              <Switch on={s.confirmDeck} label={t('settings.confirmDeck')} onChange={(on) => s.update({ confirmDeck: on })} />
            </OptionRow>
            <OptionRow title={t('settings.opponentChat')} hint={t('settings.opponentChatHint')}>
              <Switch on={s.opponentChat} label={t('settings.opponentChat')} onChange={(on) => s.update({ opponentChat: on })} />
            </OptionRow>
            <OptionRow title={t('settings.sfx')} hint={t('settings.sfxHint')}>
              <VolumeControl kind="sfxVolume" />
            </OptionRow>
            <OptionRow title={t('settings.music')} hint={t('settings.musicHint')}>
              <VolumeControl kind="musicVolume" />
            </OptionRow>
            <OptionRow title={t('settings.battleTrack')} hint={t('settings.battleTrackHint')}>
              <BattleTrackSeg />
            </OptionRow>
            <OptionRow
              title={t('settings.keepAwake')}
              hint={t(wakeLockSupported() ? 'settings.keepAwakeHint' : 'settings.keepAwakeUnsupported')}
              disabled={!wakeLockSupported()}
            >
              <Switch
                on={s.keepAwake && wakeLockSupported()}
                disabled={!wakeLockSupported()}
                label={t('settings.keepAwake')}
                onChange={(on) => s.update({ keepAwake: on })}
              />
            </OptionRow>
            <NotificationRows spotlight={focus === 'notifications'} />
            <InstallRow />
            <OptionRow title={t('settings.apps')} hint={t('settings.appsHint')} />
            <ConnectedApps />
          </div>
          <p className="muted small">{t('settings.footer')}</p>
        </div>
      </div>
    </div>
  );
}

/** Texto da carta no idioma escolhido: traduzido em pt-BR; original em inglês nos demais. */
export function cardText(
  card: { text: string; trigger?: string; i18n?: { pt?: { text: string; trigger?: string; source: string } } },
  locale: Locale,
) {
  const pt = locale === 'pt-BR' ? card.i18n?.pt : undefined;
  return {
    text: pt?.text ?? card.text,
    trigger: pt ? pt.trigger : card.trigger,
    source: pt?.source ?? 'original',
  };
}
