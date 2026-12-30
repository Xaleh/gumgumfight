import { type Dispatch, memo, type SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { api, isAdmin, isDev, isTeam, seesHands } from './api';
import { audio } from './audio';
import { useAuth } from './auth';
import { Admin } from './components/Admin';
import { type NavItem, PageNavContext } from './components/AppShell';
import { CardGallery } from './components/CardGallery';
import { Coverage } from './components/Coverage';
import { Crews } from './components/Crews';
import { DeckBuilder } from './components/DeckBuilder';
import { GameScreen, OnlineGameScreen, WatchGameScreen } from './components/GameScreen';
import { League } from './components/League';
import { Learn } from './components/Learn';
import { DailyChallenge } from './components/DailyChallenge';
import { Lesson } from './components/Lesson';
import { Draft } from './components/Draft';
import { Menu } from './components/Menu';
import { useQueue } from './components/OnlineMenu';
import { PushIntroBanner, pushIntroSeen } from './components/PushIntroBanner';
import { QueueDock, QueueLeaveConfirm, QueueProvider, QueueStopped, type QueueView } from './components/QueueDock';
import { Sandbox } from './components/Sandbox';
import { Sealed } from './components/Sealed';
import { OAuthConsent } from './components/OAuthConsent';
import { PublicProfile } from './components/PublicProfile';
import { ReplayEmbed } from './components/ReplayEmbed';
import { Stats } from './components/Stats';
import { TimeRoom } from './components/TimeRoom';
import { Tournaments } from './components/Tournaments';
import { Yonko } from './components/Yonko';
import { YonkoOnline } from './components/YonkoOnline';
import { LocalYonkoTable } from './components/YonkoTable';
import { Watch } from './components/Watch';
import { friendLinkFrom } from './friendLink';
import { isReplayPath } from './embed';
import { parseCrewParam, parseLeagueParam } from './crewLink';
import { queuePolicy } from './queueScreens';
import { holdsBack, isTable, ROOM_PARAM, sameScreen, type Screen, screenFromUrl, screenSearch, TOURNAMENT_PARAM } from './screenRoute';
import { syncTutorialProgress } from './game/tutorial/progress';
import { openedFromPush, usePushSync, useWakeLock } from './pwa';
import { canTurnScreen, turnScreen } from './screenTurn';
import { useSettings } from './settings';
import { useT } from './i18n';

/** Partida online aberta nesta aba: ao recarregar a página, volta direto para ela. */
const OPEN_MATCH = 'gumgum.openMatch';

function savedScreen(): Screen {
  try {
    const s = JSON.parse(sessionStorage.getItem(OPEN_MATCH) ?? 'null') as Screen | null;
    const tournament = s && 'tournament' in s && typeof s.tournament === 'string' ? s.tournament : undefined;
    const lobby = s && tournament && 'lobby' in s && s.lobby === true ? { lobby: true } : {};
    if (s?.name === 'online' && typeof s.seat?.roomId === 'string' && typeof s.seat.token === 'string') {
      return { name: 'online', seat: { roomId: s.seat.roomId, token: s.seat.token }, tournament, ...lobby, ...('team' in s && s.team === true ? { team: true } : {}) };
    }
    if (s?.name === 'yonko-online' && typeof s.seat?.id === 'string' && typeof s.seat.token === 'string') {
      return { name: 'yonko-online', seat: { id: s.seat.id, code: String(s.seat.code ?? ''), token: s.seat.token } };
    }
    if (s?.name === 'watch' && typeof s.target?.roomId === 'string') {
      return { name: 'watch', target: { roomId: s.target.roomId, hands: Boolean(s.target.hands), ...(s.target.judge ? { judge: true } : {}) }, tournament, ...lobby };
    }
  } catch {
    /* sem armazenamento */
  }
  return { name: 'menu' };
}

/**
 * A tela ao abrir a página: a do endereço (link, notificação, recarregar), senão a partida online
 * que estava aberta nesta aba. Os links de amigo abrem a home com o pedido (`friendLinkFrom`).
 */
function initialScreen(): Screen {
  const url = new URL(location.href);
  const friendLink = friendLinkFrom(url);
  if (friendLink) return { name: 'menu', friendLink };
  return screenFromUrl(url) ?? savedScreen();
}

/** O endereço da tela (o caminho fica; a busca é a da tela). */
const screenHref = (s: Screen) => `${location.pathname}${screenSearch(s)}`;

/** Marca das entradas do histórico deste app: a posição delas na pilha. */
const navIndex = (state: unknown): number | null => {
  const i = (state as { gg?: unknown } | null)?.gg;
  return typeof i === 'number' && Number.isInteger(i) && i >= 0 ? i : null;
};

/** Tela de consentimento do OAuth dos apps parceiros (o servidor responde o index.html neste caminho). */
const OAUTH_PATH = '/oauth/authorize';

export function App() {
  const [oauthQuery] = useState(() => (location.pathname === OAUTH_PATH ? location.search.replace(/^\?/, '') : null));
  const [replayPage] = useState(() => isReplayPath(location.pathname));
  if (oauthQuery !== null) return <OAuthConsent query={oauthQuery} />;
  // Replay embutido em apps parceiros (`/replay/<id>?t=`): só a mesa, em modo replay.
  if (replayPage) return <ReplayEmbed />;
  return <MainApp />;
}

/** Partida encontrada com o jogador em outra tela (ou outra aba): um toque e, no celular, uma vibração. */
function announceMatch() {
  audio.play('turn');
  try {
    navigator.vibrate?.([120, 60, 120]);
  } catch {
    /* aparelho sem vibração */
  }
}

/**
 * A raiz do app: a tela aberta e a busca por oponente, que acompanha o jogador pelas telas de navegar
 * (`queueScreens.ts`). Abrir, com a fila aberta, uma tela onde se joga ou se edita algo pede confirmação.
 */
function MainApp() {
  const [screen, setScreenNow] = useState<Screen>(initialScreen);
  const [queueError, setQueueError] = useState<unknown>(null);
  const [queueView, setQueueView] = useState<QueueView>('wait');
  /** Tela pedida com a fila aberta e que tira o jogador dela: espera o "Sair da fila e abrir". */
  const [pending, setPending] = useState<Screen | null>(null);
  const { queue, enqueue, cancel } = useQueue((seat) => {
    announceMatch();
    setPending(null);
    setScreenNow({ name: 'online', seat });
  }, setQueueError);

  // `setScreen` não muda entre renders (as telas não redesenham a cada consulta à fila): lê o estado por refs.
  const live = useRef({ screen, queued: Boolean(queue), cancel });
  live.current = { screen, queued: Boolean(queue), cancel };
  const setScreen = useCallback<Dispatch<SetStateAction<Screen>>>((action) => {
    const { screen: from, queued, cancel: leaveQueue } = live.current;
    const next = typeof action === 'function' ? action(from) : action;
    if (next === from) return;
    if (queued) {
      const policy = queuePolicy(next.name, next.name === 'game' ? next.setup.mode : undefined);
      if (policy === 'ask') return setPending(next);
      if (policy === 'leave') leaveQueue();
    }
    setScreenNow(next);
  }, []);
  // A busca acabou (partida, cancelamento ou recusa) com a pergunta aberta: não há mais do que sair.
  useEffect(() => {
    if (!queue) setPending(null);
  }, [queue]);

  /**
   * Histórico do navegador: cada tela de navegar ganha uma entrada (com o endereço dela), e o Voltar do
   * navegador volta de tela em vez de sair do site. As telas guardadas aqui valem só nesta página; uma
   * entrada de antes de recarregar volta pelo endereço (`screenFromUrl`).
   * - Ir para a tela da entrada anterior (o "Voltar" da própria tela) é o Voltar do histórico.
   * - Sair de uma mesa troca a entrada dela (não se volta para uma partida que acabou).
   * - "Sair do Sandbox" na mesa volta duas entradas: a da mesa e a do editor que a abriu.
   * - Numa mesa em que se joga, o Voltar do navegador não faz nada: sai-se pelos botões da mesa.
   */
  const nav = useRef({ idx: 0, entries: [] as (Screen | undefined)[], synced: null as Screen | null, fromPop: false, ignorePops: 0 });
  useEffect(() => {
    const n = nav.current;
    if (n.synced === null) {
      n.idx = navIndex(history.state) ?? 0;
      n.entries[n.idx] = screen;
      n.synced = screen;
      history.replaceState({ gg: n.idx }, '', screenHref(screen));
      return;
    }
    if (n.synced === screen) return;
    const from = n.synced;
    n.synced = screen;
    if (n.fromPop) {
      n.fromPop = false;
      n.entries[n.idx] = screen;
      history.replaceState({ gg: n.idx }, '', screenHref(screen));
      return;
    }
    const prev = n.entries[n.idx - 1];
    // A tela de antes da que abriu a mesa (o menu ou o Aprender, com o editor do Sandbox no meio).
    const leave = from.name === 'game' && from.leave ? n.entries[n.idx - 2] : undefined;
    if (n.idx > 0 && prev && sameScreen(prev, screen)) {
      n.idx -= 1;
      n.entries[n.idx] = screen;
      n.ignorePops += 1;
      history.back();
    } else if (leave && sameScreen(leave, screen)) {
      n.idx -= 2;
      n.entries[n.idx] = screen;
      n.ignorePops += 1;
      history.go(-2);
    } else if (isTable(from) || (from.name === 'league' && screen.name === 'league')) {
      n.entries[n.idx] = screen;
      history.replaceState({ gg: n.idx }, '', screenHref(screen));
    } else {
      n.idx += 1;
      n.entries.length = n.idx;
      n.entries[n.idx] = screen;
      history.pushState({ gg: n.idx }, '', screenHref(screen));
    }
  }, [screen]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const n = nav.current;
      const to = navIndex(e.state);
      if (n.ignorePops > 0) {
        n.ignorePops -= 1;
        if (to !== null) n.idx = to;
        return;
      }
      const { screen: current, queued } = live.current;
      /** Fica onde estava: devolve o histórico para a entrada da tela aberta. */
      const stay = () => {
        if (to === null || to === n.idx) return history.replaceState({ gg: n.idx }, '', screenHref(current));
        n.ignorePops += 1;
        history.go(n.idx - to);
      };
      if (holdsBack(current)) return stay();
      const known = to === null ? undefined : n.entries[to];
      // Uma mesa que ficou para trás (ou à frente) no histórico: não abre de novo; a entrada vira a tela aberta.
      if (known && isTable(known)) {
        n.idx = to!;
        n.entries[n.idx] = current;
        return history.replaceState({ gg: n.idx }, '', screenHref(current));
      }
      // A home volta sem o pedido do link de amigo (ele já foi atendido).
      const found = known ?? screenFromUrl(new URL(location.href));
      const target: Screen = found && found.name !== 'menu' ? found : { name: 'menu' };
      if (to !== null && sameScreen(target, current)) {
        n.idx = to;
        n.entries[to] = current;
        return;
      }
      // Com a fila aberta, a tela que pede para sair dela pergunta antes; a resposta abre a tela como um clique.
      if (queued && queuePolicy(target.name, target.name === 'game' ? target.setup.mode : undefined) === 'ask') {
        stay();
        return setPending(target);
      }
      n.idx = to ?? n.idx;
      n.fromPop = true;
      setScreen(target);
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  return (
    <QueueProvider
      value={{
        queue,
        view: queueView,
        setView: setQueueView,
        enqueue: async (...args) => {
          setQueueError(null);
          // Toda busca nova abre na janela.
          setQueueView('wait');
          await enqueue(...args);
        },
        cancel,
        error: queueError,
        clearError: () => setQueueError(null),
      }}
    >
      <Pages screen={screen} setScreen={setScreen} />
      {queue && (
        <QueueDock
          queue={queue}
          screen={screen.name}
          onCancel={cancel}
          onTrain={screen.name === 'game' && screen.setup.mode === 'bot' ? undefined : (setup) => setScreen({ name: 'game', setup, key: Date.now() })}
        />
      )}
      {/* Na tela inicial o erro aparece junto dos modos (`Menu`). */}
      {!queue && queueError !== null && screen.name !== 'menu' && (
        <QueueStopped reason={queueError instanceof Error ? queueError.message : String(queueError)} onClose={() => setQueueError(null)} />
      )}
      {queue && pending && (
        <QueueLeaveConfirm
          onStay={() => setPending(null)}
          onLeave={() => {
            cancel();
            setScreenNow(pending);
            setPending(null);
          }}
        />
      )}
    </QueueProvider>
  );
}

/** As telas. `memo`: a fila consulta o servidor a cada 1,5 s, e isso não deve redesenhar a tela aberta. */
const Pages = memo(function Pages({ screen, setScreen }: { screen: Screen; setScreen: Dispatch<SetStateAction<Screen>> }) {
  useEffect(() => {
    try {
      if (screen.name === 'online' || screen.name === 'watch' || screen.name === 'yonko-online') sessionStorage.setItem(OPEN_MATCH, JSON.stringify(screen));
      else sessionStorage.removeItem(OPEN_MATCH);
    } catch {
      /* sem armazenamento */
    }
  }, [screen]);
  // Música do menu em toda tela fora da mesa (a mesa troca para a música da partida ao abrir).
  const inMatch =
    screen.name === 'game' || screen.name === 'online' || screen.name === 'watch' || screen.name === 'lesson' || screen.name === 'daily' || screen.name === 'yonko-game' || screen.name === 'yonko-online';
  useEffect(() => {
    if (!inMatch) audio.music('menu');
  }, [inMatch]);
  const settings = useSettings();
  const t = useT();
  const user = useAuth().user;
  const role = user?.role;
  // Progresso do tutorial: junta navegador e servidor ao abrir e quando a conta muda.
  useEffect(() => {
    void syncTutorialProgress();
  }, [user?.id]);
  // Na mesa (jogando, assistindo ou vendo um replay), a tela do celular não apaga.
  useWakeLock(inMatch && settings.keepAwake);
  usePushSync({
    serverKey: settings.pushKey,
    enabled: settings.notify,
    prefs: { locale: settings.locale, matches: settings.notifyMatches, tournaments: settings.notifyTournaments, queue: settings.notifyQueue, friends: settings.notifyFriends, league: settings.notifyLeague },
    userId: user?.id ?? null,
    // O pedido de permissão do navegador não aparece no meio de uma partida.
    canAsk: !inMatch,
    onRevoked: () => settings.update({ notify: false }),
  });
  /** Primeira vez que a pessoa chega por uma notificação: a faixa que leva à escolha dos avisos (fora das mesas). */
  const [pushIntro, setPushIntro] = useState(() => openedFromPush(location.href) && !pushIntroSeen());

  // Toque numa notificação: abre a partida online (se ainda estiver aberta) ou a página do
  // torneio. Com o app fechado, o endereço chega na URL; com ele aberto, numa mensagem do service worker.
  useEffect(() => {
    const open = (href: string) => {
      const url = new URL(href, location.origin);
      const room = url.searchParams.get(ROOM_PARAM);
      const tournament = url.searchParams.get(TOURNAMENT_PARAM);
      if (room) {
        api.online
          .active()
          .then((rooms) => {
            const r = rooms.find((x) => x.roomId === room);
            if (r) setScreen((s) => (s.name === 'online' && s.seat.roomId === r.roomId ? s : { name: 'online', seat: { roomId: r.roomId, token: r.token } }));
          })
          .catch(() => undefined);
      } else if (tournament) setScreen({ name: 'tournaments', id: tournament, lobby: url.searchParams.get('lobby') === '1' });
      // Amigos: link para adicionar, aviso de pedido e convite para a sala (ou a mesa do Yonko) de um amigo
      // (no meio de uma partida online ou de uma mesa do Yonko, fica nela).
      const friendLink = friendLinkFrom(url);
      if (friendLink) setScreen((s) => (s.name === 'online' || s.name === 'yonko-online' ? s : { name: 'menu', friendLink }));
      // Avisos da liga (`/?liga=<id>`) e o convite para um bando (`/?bando=CÓDIGO`); no meio de uma partida, fica nela.
      const league = parseLeagueParam(url.searchParams);
      if (league) setScreen((s) => (s.name === 'online' || s.name === 'yonko-online' ? s : { name: 'league', ...league }));
      const crew = parseCrewParam(url.searchParams);
      if (crew) setScreen((s) => (s.name === 'online' || s.name === 'yonko-online' ? s : { name: 'crews', link: crew }));
    };
    // As outras telas do endereço já abriram (`initialScreen`); a partida precisa do assento, que vem do servidor.
    if (new URL(location.href).searchParams.has(ROOM_PARAM)) open(location.href);
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type !== 'gumgum:open' || typeof e.data.url !== 'string') return;
      open(e.data.url);
      if (openedFromPush(e.data.url) && !pushIntroSeen()) setPushIntro(true);
    };
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage);
  }, []);
  const dev = isDev(role);
  const shown = useRef(screen);
  shown.current = screen;
  /**
   * Entrar numa seção a partir do menu (`dir` 1) e voltar dela (−1): a tela vira como página (screenTurn.ts).
   * Só com as animações completas; com as suaves e as desligadas a tela troca na hora, como as outras.
   */
  const flip = (dir: 1 | -1, next: Screen) => {
    if (settings.animations !== 'full' || !canTurnScreen()) return setScreen(next);
    // Com a fila aberta, abrir certas telas só pergunta antes (a tela não troca): aí não há o que virar.
    const from = shown.current;
    turnScreen(dir, () => setScreen(next), () => shown.current !== from);
  };
  /** O ☰ das páginas (PageMenu): as seções da barra do topo, com a tela aberta marcada. */
  const pageNav: { nav: NavItem[]; extra: NavItem[] } = {
    nav: [
      { key: 'play', label: t('menu.navPlay'), icon: 'swords', onClick: () => flip(-1, { name: 'menu' }) },
      { key: 'builder', label: t('menu.navMyDecks'), icon: 'deck', current: screen.name === 'builder', onClick: () => setScreen({ name: 'builder' }) },
      { key: 'cards', label: t('cards.nav'), icon: 'cards', current: screen.name === 'cards', onClick: () => setScreen({ name: 'cards' }) },
      { key: 'watch', label: t('menu.navWatch'), icon: 'eye', current: screen.name === 'watch-list', onClick: () => setScreen({ name: 'watch-list' }) },
      { key: 'stats', label: t('menu.navStats'), icon: 'chart', current: screen.name === 'stats', onClick: () => setScreen({ name: 'stats' }) },
      { key: 'learn', label: t('menu.navLearn'), icon: 'learn', current: screen.name === 'learn', onClick: () => setScreen({ name: 'learn' }) },
      { key: 'daily', label: t('daily.nav'), icon: 'star', onClick: () => setScreen({ name: 'daily' }) },
      { key: 'tournaments', label: t('menu.navTournaments'), icon: 'crown', current: screen.name === 'tournaments', onClick: () => setScreen({ name: 'tournaments' }) },
      { key: 'league', label: t('league.nav'), icon: 'trophy', current: screen.name === 'league', onClick: () => setScreen({ name: 'league' }) },
      { key: 'crews', label: t('crew.nav'), icon: 'flag', current: screen.name === 'crews', onClick: () => setScreen({ name: 'crews' }) },
      // A folha de amigos mora na tela inicial: abre lá.
      { key: 'friends', label: t('friends.nav'), icon: 'user', onClick: () => setScreen({ name: 'menu', friendLink: { open: true, at: Date.now() } }) },
    ],
    extra: [
      { key: 'sandbox', label: t('sandbox.nav'), icon: 'grid', current: screen.name === 'sandbox', onClick: () => screen.name !== 'sandbox' && setScreen({ name: 'sandbox' }) },
      ...(isAdmin(role) ? [{ key: 'admin', label: t('menu.navAdmin'), icon: 'shield' as const, onClick: () => setScreen({ name: 'admin' }) }] : []),
      ...(isTeam(user) ? [{ key: 'teambot', label: t('menu.navTeamBot'), icon: 'hourglass' as const, current: screen.name === 'team', onClick: () => setScreen({ name: 'team' }) }] : []),
      ...(dev ? [{ key: 'coverage', label: t('menu.navCoverage'), icon: 'check' as const, onClick: () => setScreen({ name: 'coverage' }) }] : []),
    ],
  };
  const view = () => {
    if (screen.name === 'builder') {
      return (
        <DeckBuilder
          onExit={() => (screen.back ? setScreen(screen.back) : flip(-1, { name: 'menu' }))}
          link={screen.link}
          linkInvalid={screen.linkInvalid}
          openId={screen.open}
          startYonko={screen.yonko}
          tour={screen.tour}
        />
      );
    }
    if (screen.name === 'cards') return <CardGallery onExit={() => flip(-1, { name: 'menu' })} />;
    if (screen.name === 'daily') return <DailyChallenge onExit={() => setScreen({ name: 'menu' })} />;
    if (screen.name === 'learn') {
      return (
        <Learn
          onExit={() => flip(-1, { name: 'menu' })}
          onLesson={(id) => setScreen({ name: 'lesson', id })}
          onSandbox={() => setScreen({ name: 'sandbox', from: 'learn' })}
        />
      );
    }
    if (screen.name === 'sandbox') {
      const back: Screen = screen.from === 'learn' ? { name: 'learn' } : { name: 'menu' };
      return (
        <Sandbox
          initial={screen.spec}
          linkInvalid={screen.linkInvalid}
          onExit={() => setScreen(back)}
          onPlay={(setup, spec) => setScreen({ name: 'game', setup, key: Date.now(), back: { name: 'sandbox', spec, from: screen.from }, leave: back })}
        />
      );
    }
    if (screen.name === 'lesson') {
      return (
        <Lesson
          key={screen.id}
          id={screen.id}
          onHub={() => setScreen({ name: 'learn' })}
          onLesson={(id) => setScreen({ name: 'lesson', id })}
          onBuildDecks={() => setScreen({ name: 'builder' })}
        />
      );
    }
    if (screen.name === 'coverage' && dev) return <Coverage onExit={() => setScreen({ name: 'menu' })} />;
    if (screen.name === 'stats') {
      return (
        <Stats
          onExit={() => flip(-1, { name: 'menu' })}
          onOpenDeck={(link) => setScreen({ name: 'builder', link })}
          onProfile={(id) => setScreen({ name: 'profile', id, back: { name: 'stats' } })}
        />
      );
    }
    if (screen.name === 'profile') {
      return (
        <PublicProfile
          key={screen.id}
          id={screen.id}
          onExit={() => setScreen(screen.back ?? { name: 'menu' })}
          onReplay={(setup) => setScreen({ name: 'game', setup, key: Date.now(), back: screen })}
          onOpenDeck={(link) => setScreen({ name: 'builder', link, back: screen })}
          onCrew={(id) => setScreen({ name: 'crews', link: { id }, back: screen })}
          onLeague={(id) => setScreen({ name: 'league', id })}
        />
      );
    }
    if (screen.name === 'league') {
      return (
        <League
          initialId={screen.id}
          onSelect={(id) => setScreen({ name: 'league', id })}
          onExit={() => flip(-1, { name: 'menu' })}
          onCrew={(id) => setScreen({ name: 'crews', link: { id }, back: screen })}
          onCrews={() => setScreen({ name: 'crews', back: screen })}
          onProfile={(id) => setScreen({ name: 'profile', id, back: screen })}
          onTournament={(id) => setScreen({ name: 'tournaments', id })}
        />
      );
    }
    if (screen.name === 'crews') {
      return (
        <Crews
          link={screen.link}
          onOpen={(link) => setScreen({ name: 'crews', ...(link ? { link } : {}), ...(screen.back ? { back: screen.back } : {}) })}
          onExit={() => (screen.back ? setScreen(screen.back) : flip(-1, { name: 'menu' }))}
          onProfile={(id) => setScreen({ name: 'profile', id, back: screen })}
          onLeague={(id) => setScreen({ name: 'league', ...(id ? { id } : {}) })}
        />
      );
    }
    if (screen.name === 'admin' && isAdmin(role)) {
      return (
        <Admin
          onExit={() => setScreen({ name: 'menu' })}
          onReplay={(setup) => setScreen({ name: 'game', setup, key: Date.now(), back: { name: 'admin' } })}
        />
      );
    }
    if (screen.name === 'team' && isTeam(user)) {
      return (
        <TimeRoom
          dev={dev}
          initialArea={screen.area}
          onExit={() => setScreen({ name: 'menu' })}
          onStart={(setup) => setScreen({ name: 'game', setup, key: Date.now(), back: { name: 'team', area: 'train' } })}
          onOnline={(seat) => setScreen({ name: 'online', seat, team: true })}
          onTournament={(id) => setScreen({ name: 'tournaments', id })}
          onExpressPlay={(seat, tournament) => setScreen({ name: 'online', seat, tournament, team: true })}
          onReplay={(setup) => setScreen({ name: 'game', setup, key: Date.now(), back: { name: 'team', area: 'reports' } })}
          onBuildDecks={(id) => setScreen({ name: 'builder', ...(id ? { open: id } : {}), back: { name: 'team', area: 'train' } })}
        />
      );
    }
    if (screen.name === 'tournaments') {
      return (
        <Tournaments
          key={screen.lobby ? `lobby:${screen.id}` : 'tournaments'}
          initialId={screen.id}
          initialLobby={screen.lobby}
          initialInvite={screen.invite}
          onOpen={(id) => setScreen({ name: 'tournaments', ...(id ? { id } : {}) })}
          onExit={() => flip(-1, { name: 'menu' })}
          onPlay={(seat, tournament, lobby) => setScreen({ name: 'online', seat, tournament, ...(lobby ? { lobby } : {}) })}
          onWatch={(target, tournament, lobby) => setScreen({ name: 'watch', target, tournament, ...(lobby ? { lobby } : {}) })}
          onReplay={(setup, tournament) => setScreen({ name: 'game', setup, key: Date.now(), back: { name: 'tournaments', id: tournament } })}
          onLeague={(id) => setScreen({ name: 'league', id })}
          onBuildDeck={(tour, open) => setScreen({ name: 'builder', tour, ...(open ? { open } : {}), back: { name: 'tournaments', id: tour.id } })}
          onChamberBack={isTeam(user) ? (express) => setScreen({ name: 'team', area: express ? 'express' : 'events' }) : undefined}
        />
      );
    }
    if (screen.name === 'watch-list') {
      return <Watch onExit={() => setScreen({ name: 'menu' })} onWatch={(target) => setScreen({ name: 'watch', target })} />;
    }
    if (screen.name === 'watch') {
      return (
        <WatchGameScreen
          key={screen.target.roomId}
          target={screen.target}
          canHands={seesHands(role)}
          exitTo={screen.tournament ? 'tournament' : screen.home ? 'menu' : 'back'}
          onExit={() =>
            setScreen(
              screen.tournament ? { name: 'tournaments', id: screen.tournament, lobby: screen.lobby } : screen.home ? { name: 'menu' } : { name: 'watch-list' },
            )
          }
          onSwitch={(target) => setScreen({ ...screen, target })}
        />
      );
    }
    if (screen.name === 'online') {
      return (
        <OnlineGameScreen
          key={screen.seat.roomId}
          seat={screen.seat}
          onExit={() =>
            setScreen(
              // A mesa de um torneio expresso aberta pela seção volta para a área dele (a rodada seguinte já saiu).
              screen.tournament && screen.team
                ? { name: 'team', area: 'express' }
                : screen.tournament
                  ? { name: 'tournaments', id: screen.tournament, lobby: screen.lobby }
                  : screen.sealed
                    ? { name: 'sealed', pool: screen.sealed }
                    : screen.team
                      ? { name: 'team', area: 'train' }
                      : { name: 'menu' },
            )
          }
          onSwitch={(seat) => setScreen({ ...screen, seat })}
        />
      );
    }
    if (screen.name === 'sealed') {
      return (
        <Sealed
          key={screen.pool ?? `hub-${screen.hub ?? 'sealed'}`}
          openId={screen.pool}
          hub={screen.hub}
          onExit={() => setScreen({ name: 'menu' })}
          onStart={(setup, pool) => setScreen({ name: 'game', setup, key: Date.now(), back: { name: 'sealed', pool } })}
          onOnline={(seat, pool) => setScreen({ name: 'online', seat, sealed: pool })}
          onDraft={(pod) => setScreen({ name: 'draft', pod })}
        />
      );
    }
    if (screen.name === 'draft') {
      return <Draft key={screen.pod} podId={screen.pod} onExit={() => setScreen({ name: 'sealed', hub: 'draft' })} onBuild={(pool) => setScreen({ name: 'sealed', pool })} />;
    }
    if (screen.name === 'yonko') {
      return (
        <Yonko
          again={screen.again}
          code={screen.code}
          onOnline={(seat) => setScreen({ name: 'yonko-online', seat })}
          onExit={() => setScreen({ name: 'menu' })}
          onBuildDecks={() => setScreen({ name: 'builder', yonko: true, back: { name: 'yonko' } })}
          onStart={(setup) => setScreen({ name: 'yonko-game', setup, key: Date.now() })}
        />
      );
    }
    if (screen.name === 'yonko-online') {
      return (
        <YonkoOnline
          key={screen.seat.id}
          seat={screen.seat}
          onExit={() => setScreen({ name: 'yonko' })}
          onBuildDecks={() => setScreen({ name: 'builder', yonko: true, back: { name: 'yonko-online', seat: screen.seat } })}
        />
      );
    }
    if (screen.name === 'yonko-game') {
      const { setup } = screen;
      return <LocalYonkoTable key={screen.key} setup={setup} onExit={() => setScreen({ name: 'yonko' })} onRematch={() => setScreen({ name: 'yonko', again: setup })} />;
    }
    if (screen.name === 'game') {
      const { setup } = screen;
      return (
        <GameScreen
          key={screen.key}
          setup={setup}
          onExit={() => setScreen(screen.back ?? { name: 'menu' })}
          onLeave={screen.leave && (() => setScreen(screen.leave!))}
          onRematch={
            setup.mode === 'replay'
              ? undefined
              : (next) =>
                  setScreen({
                    name: 'game',
                    key: Date.now(),
                    setup: next ?? { ...setup, notice: undefined, config: { ...setup.config, seed: Math.floor(Math.random() * 1_000_000) } },
                    // A partida de novo sai para os mesmos lugares (no Sandbox, "Editar a mesa" e "Sair do Sandbox").
                    ...(screen.back ? { back: screen.back } : {}),
                    ...(screen.leave ? { leave: screen.leave } : {}),
                  })
          }
        />
      );
    }
    return (
      <Menu
        onStart={(setup) => setScreen({ name: 'game', setup, key: Date.now() })}
        onBuildDecks={(id) => flip(1, { name: 'builder', ...(id ? { open: id } : {}) })}
        onLearn={() => flip(1, { name: 'learn' })}
        onSandbox={() => setScreen({ name: 'sandbox' })}
        onDaily={() => setScreen({ name: 'daily' })}
        onCoverage={dev ? () => setScreen({ name: 'coverage' }) : undefined}
        onStats={() => flip(1, { name: 'stats' })}
        onCards={() => flip(1, { name: 'cards' })}
        onOnline={(seat) => setScreen({ name: 'online', seat })}
        onWatch={() => setScreen({ name: 'watch-list' })}
        onWatchRoom={(target) => setScreen({ name: 'watch', target, home: true })}
        onTournaments={(id) => flip(1, { name: 'tournaments', id })}
        onLeague={(id) => flip(1, { name: 'league', ...(id ? { id } : {}) })}
        onCrews={() => flip(1, { name: 'crews' })}
        onTournamentMatch={(seat, tournament) => setScreen({ name: 'online', seat, tournament })}
        onAdmin={isAdmin(role) ? () => setScreen({ name: 'admin' }) : undefined}
        onTeamBot={isTeam(user) ? () => setScreen({ name: 'team' }) : undefined}
        onSealed={() => setScreen({ name: 'sealed', hub: 'sealed' })}
        onDraft={() => setScreen({ name: 'sealed', hub: 'draft' })}
        onYonko={(code) => setScreen({ name: 'yonko', ...(code ? { code } : {}) })}
        onYonkoOnline={(seat) => setScreen({ name: 'yonko-online', seat })}
        dev={dev}
        friendLink={screen.name === 'menu' ? screen.friendLink : undefined}
      />
    );
  };
  return (
    <PageNavContext.Provider value={pageNav}>
      {view()}
      {pushIntro && !inMatch && <PushIntroBanner onClose={() => setPushIntro(false)} />}
    </PageNavContext.Provider>
  );
});
