// As telas do app e os endereços delas. O app não tem rotas: a tela aberta é um estado do React
// (`App.tsx`), e a barra de endereço acompanha esse estado. Cada tela de navegar tem um endereço
// (o mesmo dos links e das notificações, como `/?torneio=<id>`), para o Voltar do navegador, o
// recarregar da página e o copiar o endereço levarem para a mesma tela.
//
//   /?torneio            a lista de torneios          /?torneio=<id>[&lobby=1]   um torneio
//   /?perfil=<id>        um perfil público            /?liga[=<id>]              a liga
//   /?bando[=<id|código>] os bandos                   /?desafio                  o desafio do dia
//   /?yonko=<mesa>       a entrada do Yonko com o código de uma mesa
//   /?deck=…&name=&format=   o construtor com uma lista (deeplink.ts)
//   /?sandbox=<mesa>     o Sandbox com uma mesa (game/sandboxLink.ts)
//   /?partida=<sala>     uma partida online (só a sala: o assento vem do servidor)
//   /?tela=<nome>        as outras seções (TELAS)

import type { SandboxSpec } from '@gumgum/engine';
import type { OnlineSeat, WatchTarget, YonkoSeatRef } from './api';
import { CREW_PARAM, type CrewLink, LEAGUE_PARAM, parseCrewParam, parseLeagueParam } from './crewLink';
import { type DeckLink, encodeBase64Url, parseDeckLink } from './deeplink';
import type { FriendLink } from './friendLink';
import { DAILY_PARAM } from './game/daily';
import { encodeSandbox, parseSandboxLink, SANDBOX_PARAM } from './game/sandboxLink';
import type { GameSetup } from './game/useGame';
import type { YonkoSetup } from './game/useYonkoGame';
import { PROFILE_PARAM, parseProfileParam } from './profileLink';
import type { PendingTour } from './tourPending';

export type Screen =
  /** `friendLink`: veio de um link de amigo ou de um aviso de pedido ou convite (Friends.tsx). */
  | { name: 'menu'; friendLink?: FriendLink }
  /** `link`: lista vinda de um deep link (`/?deck=`); `linkInvalid`: havia um link, mas sem lista legível. */
  /** `open`: id de um deck salvo para abrir direto no editor (vindo do seletor de deck). */
  /** `tour`: montando um deck para se inscrever num torneio (a inscrição ficou pendente; `back` leva de volta a ele). */
  | { name: 'builder'; link?: DeckLink; linkInvalid?: boolean; open?: string; yonko?: boolean; tour?: PendingTour; back?: Screen }
  | { name: 'coverage' }
  /** O catálogo de todas as cartas, só para consultar (`/?tela=cartas`). */
  | { name: 'cards' }
  | { name: 'stats' }
  /** Perfil público de um jogador (`/?perfil=<id>`); `back`: tela para onde "Voltar" leva. */
  | { name: 'profile'; id: string; back?: Screen }
  /** Liga por pontos (`/?liga=<id>`; sem id, a liga em andamento). */
  | { name: 'league'; id?: string }
  /** Bandos, os times de jogadores (`/?bando=<id ou convite>`): a lista, a página de um bando ou um convite. */
  | { name: 'crews'; link?: CrewLink; back?: Screen }
  | { name: 'admin' }
  /** A seção "Sala do Tempo" (`/?tela=time`). `area`: a área em que ela abre ao voltar de um jogo ou de uma sala. */
  | { name: 'team'; area?: 'train' | 'events' | 'express' | 'reports' }
  | { name: 'watch-list' }
  /** Tutorial "Aprender a jogar": a lista de lições e uma lição aberta. */
  | { name: 'learn' }
  | { name: 'lesson'; id: string }
  /** Sandbox de regras: o editor da mesa (`spec`: a do link ou a que voltou da mesa; `linkInvalid`: link ilegível). */
  | { name: 'sandbox'; spec?: SandboxSpec; linkInvalid?: boolean; from?: 'learn' }
  /** Desafio do dia (`/?desafio` abre direto). */
  | { name: 'daily' }
  /**
   * `tournament`: veio da página de um torneio (e volta para ela; `lobby`: para o lobby dele);
   * `home`: veio do "Ao vivo agora" do menu.
   */
  | { name: 'watch'; target: WatchTarget; tournament?: string; lobby?: boolean; home?: boolean }
  /** `lobby`: abre direto o lobby do torneio (chamado de Judge na notificação). */
  | { name: 'tournaments'; id?: string; lobby?: boolean; /** Código do convite de um torneio privado (`&acesso=`). */ invite?: string }
  /**
   * `back`: tela para onde "Voltar" leva (replay aberto da página de um torneio ou da administração).
   * `leave`: a mesa do Sandbox sai também para a tela de antes do editor ("Sair do Sandbox"), sem passar por ele.
   */
  | { name: 'game'; setup: GameSetup; key: number; back?: Screen; leave?: Screen }
  /** `sealed`: sala de Selado aberta pela tela do Selado (e volta para o deck dele). */
  | { name: 'online'; seat: OnlineSeat; tournament?: string; lobby?: boolean; sealed?: string; /** Treino aberto pela "Sala do Tempo" (e volta para ela; com `tournament`, a mesa de um torneio expresso). */ team?: boolean }
  /** Selado (Pré-release): abrir boosters, montar o deck de 40 e jogar. `pool`: abre direto esse deck. */
  | { name: 'sealed'; pool?: string; hub?: 'sealed' | 'draft' }
  /** Pod de Draft: sala de espera, escolhas e, no fim, a ida para a montagem do deck (tela do Selado). */
  | { name: 'draft'; pod: string }
  /**
   * Yonko: a entrada (`again`: volta de uma mesa local com o mesmo deck; `code`: convite para uma mesa online),
   * a mesa local contra bots e a mesa online (sala de espera e partida).
   */
  | { name: 'yonko'; again?: YonkoSetup; code?: string }
  | { name: 'yonko-online'; seat: YonkoSeatRef }
  | { name: 'yonko-game'; setup: YonkoSetup; key: number };

/** Partida online (o toque na notificação): só a sala; o assento vem de `api.online.active()`. */
export const ROOM_PARAM = 'partida';
export const TOURNAMENT_PARAM = 'torneio';
/**
 * O código do link de convite de um torneio privado (`/?torneio=<id>&acesso=<código>`). Não é `convite`: esse já é
 * o convite de um amigo para a sala privada (friendLink.ts), que o App lê e tira do endereço.
 */
export const TOURNAMENT_INVITE_PARAM = 'acesso';
export const SCREEN_PARAM = 'tela';

/** As seções sem parâmetro próprio: `/?tela=<nome>`. */
const TELAS = {
  learn: 'aprender',
  stats: 'estatisticas',
  'watch-list': 'assistir',
  builder: 'decks',
  sandbox: 'sandbox',
  sealed: 'selado',
  draft: 'draft',
  yonko: 'yonko',
  admin: 'admin',
  team: 'time',
  coverage: 'cobertura',
  cards: 'cartas',
} as const;

const YONKO_CODE = /^[A-Z0-9]{6}$/;

/** A parte `?…` do endereço da tela ('' = a home). */
export function screenSearch(s: Screen): string {
  const p = new URLSearchParams();
  const tela = (name: keyof typeof TELAS) => p.set(SCREEN_PARAM, TELAS[name]);
  switch (s.name) {
    case 'tournaments':
      p.set(TOURNAMENT_PARAM, s.id ?? '');
      if (s.id && s.lobby) p.set('lobby', '1');
      if (s.id && s.invite) p.set(TOURNAMENT_INVITE_PARAM, s.invite);
      break;
    case 'profile':
      p.set(PROFILE_PARAM, s.id);
      break;
    case 'league':
      p.set(LEAGUE_PARAM, s.id ?? '');
      break;
    case 'crews':
      p.set(CREW_PARAM, s.link?.id ?? s.link?.code ?? '');
      break;
    case 'daily':
      p.set(DAILY_PARAM, '');
      break;
    case 'yonko':
      if (s.code && YONKO_CODE.test(s.code)) p.set('yonko', s.code);
      else tela('yonko');
      break;
    case 'builder':
      if (s.link) {
        p.set('deck', encodeBase64Url(s.link.text));
        if (s.link.name) p.set('name', s.link.name);
        if (s.link.format) p.set('format', s.link.format);
      } else tela('builder');
      break;
    case 'sandbox':
      if (s.spec) p.set(SANDBOX_PARAM, encodeSandbox(s.spec));
      else tela('sandbox');
      break;
    case 'sealed':
      tela(s.hub === 'draft' ? 'draft' : 'sealed');
      break;
    case 'draft':
      tela('draft');
      break;
    case 'lesson':
      tela('learn');
      break;
    case 'online':
      p.set(ROOM_PARAM, s.seat.roomId);
      break;
    case 'learn':
    case 'stats':
    case 'watch-list':
    case 'admin':
    case 'team':
    case 'coverage':
    case 'cards':
      tela(s.name);
      break;
    // A home e as mesas (partida contra o bot, replay, assistir, Yonko): o endereço da home.
    default:
      break;
  }
  // `?desafio` e `?torneio` sem valor ficam sem o `=`.
  const q = p.toString().replace(/=(?=&|$)/g, '');
  return q ? `?${q}` : '';
}

/**
 * A tela que o endereço pede (null = nenhuma: a home, ou algo que o App resolve à parte, como
 * `?partida=` e os links de amigo). Não muda o `url`.
 */
export function screenFromUrl(url: URL): Screen | null {
  const q = url.searchParams;
  if (q.has(TOURNAMENT_PARAM)) {
    const id = q.get(TOURNAMENT_PARAM)!.trim();
    const invite = q.get(TOURNAMENT_INVITE_PARAM)?.trim().slice(0, 64);
    return id ? { name: 'tournaments', id, ...(q.get('lobby') === '1' ? { lobby: true } : {}), ...(invite ? { invite } : {}) } : { name: 'tournaments' };
  }
  const yonko = q.get('yonko')?.trim();
  if (yonko) return { name: 'yonko', code: yonko.slice(0, 6).toUpperCase() };
  if (q.has(DAILY_PARAM)) return { name: 'daily' };
  if (q.has(PROFILE_PARAM)) {
    const id = parseProfileParam(q);
    return id ? { name: 'profile', id } : null;
  }
  const league = parseLeagueParam(q);
  if (league) return { name: 'league', ...league };
  const crew = parseCrewParam(q);
  if (crew) return { name: 'crews', ...(crew.id || crew.code ? { link: crew } : {}) };
  if (q.has('deck')) {
    const { link, invalid } = parseDeckLink(q);
    return { name: 'builder', ...(link ? { link } : {}), ...(invalid ? { linkInvalid: true } : {}) };
  }
  if (q.has(SANDBOX_PARAM)) {
    const { spec, invalid } = parseSandboxLink(q);
    return { name: 'sandbox', ...(spec ? { spec } : {}), ...(invalid ? { linkInvalid: true } : {}) };
  }
  switch (q.get(SCREEN_PARAM)) {
    case TELAS.learn:
      return { name: 'learn' };
    case TELAS.stats:
      return { name: 'stats' };
    case TELAS['watch-list']:
      return { name: 'watch-list' };
    case TELAS.builder:
      return { name: 'builder' };
    case TELAS.sandbox:
      return { name: 'sandbox' };
    case TELAS.sealed:
      return { name: 'sealed', hub: 'sealed' };
    case TELAS.draft:
      return { name: 'sealed', hub: 'draft' };
    case TELAS.yonko:
      return { name: 'yonko' };
    case TELAS.admin:
      return { name: 'admin' };
    case TELAS.team:
      return { name: 'team' };
    case TELAS.coverage:
      return { name: 'coverage' };
    case TELAS.cards:
      return { name: 'cards' };
    default:
      return null;
  }
}

/**
 * Mesas: uma partida, um replay, uma transmissão. A entrada delas no histórico não é revisitada
 * (voltar para uma partida que já acabou a recomeçaria); sair delas troca a entrada em vez de empilhar.
 */
export function isTable(s: Screen): boolean {
  return s.name === 'game' || s.name === 'online' || s.name === 'watch' || s.name === 'yonko-game' || s.name === 'yonko-online';
}

/** Mesas em que se joga: o Voltar do navegador não tira o jogador da partida (sai-se pelos botões da mesa). */
export function holdsBack(s: Screen): boolean {
  return (s.name === 'game' && s.setup.mode !== 'replay') || s.name === 'online' || s.name === 'yonko-game' || s.name === 'yonko-online';
}

/**
 * A mesma tela de navegar (mesmo nome e mesmo endereço): voltar para ela é o Voltar do histórico.
 * O editor do Sandbox é uma tela só, com qualquer mesa: a volta da partida ("Editar a mesa") traz a mesa jogada,
 * que tem outro endereço, e ainda assim é a volta para o editor (e não mais uma entrada dele no histórico).
 */
export function sameScreen(a: Screen, b: Screen): boolean {
  if (a.name === 'sandbox' && b.name === 'sandbox') return true;
  return a.name === b.name && !isTable(a) && screenSearch(a) === screenSearch(b);
}
