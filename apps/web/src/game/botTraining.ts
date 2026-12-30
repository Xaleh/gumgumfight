// Treino contra o bot no navegador: monta a partida com o nível e o estilo escolhidos. Usado pela tela inicial e pela
// janela da fila ("Jogar contra o bot" enquanto o oponente não chega). Como a partida roda aqui, sem sala no
// servidor, ela não tira o jogador da fila.

import { type BotLevel, type BotPersonality, type FormatId, type PlayerId, playMode, type PlayMode, spoilerRule } from '@gumgum/engine';
import { api, canPlay, type DeckSummary, modeLabel } from '../api';
import { t } from '../i18n';
import { buildSetup } from './setup';
import type { GameSetup } from './useGame';

const LAST_BOT_LEVEL = 'gumgum.botLevel';
const LAST_BOT_PERSONALITY = 'gumgum.botPersonality';

/** Os níveis do treino da tela inicial (o Bot do Time, nível `team`, joga na seção "Sala do Tempo"). */
export type HomeBotLevel = Exclude<BotLevel, 'team'>;

export function savedBotLevel(): HomeBotLevel {
  try {
    const v = localStorage.getItem(LAST_BOT_LEVEL);
    // O nível Time saiu daqui: o Bot do Time mora na seção "Sala do Tempo".
    return v === 'easy' || v === 'normal' ? v : 'hard';
  } catch {
    return 'hard';
  }
}

export function savedBotPersonality(): BotPersonality {
  try {
    const v = localStorage.getItem(LAST_BOT_PERSONALITY);
    return v === 'aggressive' || v === 'control' || v === 'cautious' ? v : 'balanced';
  } catch {
    return 'balanced';
  }
}

export function saveBotChoice(level: HomeBotLevel, personality: BotPersonality) {
  try {
    localStorage.setItem(LAST_BOT_LEVEL, level);
    localStorage.setItem(LAST_BOT_PERSONALITY, personality);
  } catch {
    /* sem armazenamento local */
  }
}

/** Um deck pronto sorteado entre os que valem nas regras (os do All Blue só no próprio formato). */
export function randomBotDeck(decks: DeckSummary[], mode: PlayMode, random: () => number = Math.random): string {
  const pool = decks.filter((d) => canPlay(d, mode.format, spoilerRule(mode)) && d.kind === 'builtin' && (mode.format === 'allblue' || !d.allBlue));
  if (!pool.length) throw new Error(t('menu.noBuiltinDeck', { format: modeLabel(mode) }));
  return pool[Math.floor(random() * pool.length)].id;
}

/** A partida contra o bot, pronta para a mesa. `nickname` null: "Você". */
export async function buildBotTraining(o: {
  decks: DeckSummary[];
  mine: string;
  opponent: string;
  nickname: string | null;
  mode: PlayMode;
  level: HomeBotLevel;
  personality: BotPersonality;
  seed: number;
  firstPlayer?: PlayerId;
}): Promise<GameSetup> {
  // Sem apelido: um nome que funcione nas frases do log, que são em terceira pessoa ("You kept their hand" não).
  const names: [string, string] = [o.nickname ?? t('menu.youName'), t('menu.botName')];
  const setup = await buildSetup('bot', [o.mine, o.opponent], names, o.seed, o.mode.format, o.firstPlayer);
  // O deck provável do Líder de quem joga (o que o meta joga com ele, sem as partidas da própria pessoa): o bot
  // deduz a mão do oponente por aqui. Sem rede ou sem deck provável, o bot joga com o modelo fixo.
  const leader = o.decks.find((d) => d.id === o.mine)?.leader;
  const botHandGuess = o.level !== 'easy' && leader ? ((await api.bot.handGuess(leader).catch(() => null))?.guess ?? undefined) : undefined;
  return {
    ...setup,
    spoilers: o.mode.spoilers,
    botLevel: o.level,
    ...(o.personality === 'balanced' ? {} : { botPersonality: o.personality }),
    ...(botHandGuess ? { botHandGuess } : {}),
  };
}

/** Treino aberto pela janela da fila: o deck e o formato da busca, com o último nível e estilo de bot, contra um deck sorteado. */
export async function queueTraining(deckId: string, format: FormatId): Promise<GameSetup> {
  const [decks, player] = await Promise.all([api.decks(), api.player().catch(() => null)]);
  const mode = playMode(format, false);
  return buildBotTraining({
    decks,
    mine: deckId,
    opponent: randomBotDeck(decks, mode),
    nickname: player?.name ?? null,
    mode,
    level: savedBotLevel(),
    personality: savedBotPersonality(),
    seed: Math.floor(Math.random() * 1_000_000),
  });
}
