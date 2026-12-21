// Monta a configuração de uma partida (treino contra o bot ou replay) a partir dos decks
// e, no replay, do roteiro gravado. Usado pelo menu, pelo arquivo de replay baixado e
// pelos replays gravados no servidor (auditoria dos torneios e das ranqueadas).

import { type Action, type CardData, type CardEngineText, type DeckList, type PlayerId, REPLAY_VERSION, replayConfig, upgradeReplayActions } from '@gumgum/engine';
import { api, type PlayFormat } from '../api';
import { t } from '../i18n';
import type { GameMode, GameSetup, ReplayFile } from './useGame';

export async function buildSetup(
  mode: GameMode,
  deckIds: [string, string],
  names: [string, string],
  seed: number,
  format: PlayFormat,
  firstPlayer?: PlayerId,
  script?: Action[],
  /** Replay com as listas exatas da partida (e, online, a seed de 128 bits). */
  online?: { decks: [DeckList, DeckList]; seed128?: number[]; firstChooser?: PlayerId },
  /** Sem `firstPlayer`: o vencedor do sorteio escolhe se joga primeiro. */
  chooseFirst = firstPlayer === undefined,
  /** Versão do replay (as anteriores à atual ganham as respostas implícitas e, até a 8, a preparação antiga). */
  replayVersion?: number,
  /** Replay com as listas: as definições das cartas já em mãos (o replay embutido); sem elas, a base inteira. */
  known?: CardData[],
): Promise<GameSetup> {
  let a: { deck: DeckList; cards: CardData[] };
  let b: typeof a;
  if (online) {
    const all = known ?? (await api.cards());
    const used = new Set(online.decks.flatMap((d) => [d.leader, ...d.cards.map((c) => c.id)]));
    const pool = all.filter((c) => used.has(c.id));
    a = { deck: online.decks[0], cards: pool };
    b = { deck: online.decks[1], cards: [] };
  } else {
    const decks = Promise.all(deckIds.map((id) => api.deck(id)));
    [a, b] =
      mode === 'replay'
        ? await decks.catch((e: unknown) => {
            const why = e instanceof Error ? e.message : String(e);
            throw new Error(t('replay.decksFailed', { why }));
          })
        : await decks;
  }
  const cards = new Map<string, CardData>();
  for (const c of [...a.cards, ...b.cards]) cards.set(c.id, c);
  const setup: GameSetup = {
    mode,
    deckIds,
    format,
    script,
    config: {
      seed,
      ...(online?.seed128 ? { seed128: online.seed128 } : {}),
      firstPlayer,
      ...(chooseFirst && firstPlayer === undefined ? { chooseFirst: true } : {}),
      // Torneio: quem escolheu sem sorteio (o cabeça de chave mais alto).
      ...(online?.firstChooser !== undefined ? { firstChooser: online.firstChooser } : {}),
      cards: [...cards.values()],
      players: [
        { name: names[0], deck: a.deck, isBot: false },
        { name: names[1], deck: b.deck, isBot: mode !== 'replay' },
      ],
    },
  };
  if (script && replayVersion !== undefined && replayVersion < REPLAY_VERSION) {
    setup.config = replayConfig(setup.config, replayVersion);
    setup.script = upgradeReplayActions(setup.config, script);
  }
  return setup;
}

/** Partida em modo replay a partir do conteúdo de um arquivo de replay (ou do replay gravado no servidor). */
export function setupFromReplayText(text: string): Promise<GameSetup> {
  let r: ReplayFile;
  try {
    r = JSON.parse(text) as ReplayFile;
  } catch {
    throw new Error(t('replay.notJson'));
  }
  return setupFromReplay(r);
}

/** `cards`: as definições das cartas já em mãos (o replay embutido as recebe junto). */
export async function setupFromReplay(r: ReplayFile, cards?: CardData[]): Promise<GameSetup> {
  if (r?.format !== 'gumgumfight-replay' || !Array.isArray(r.actions)) throw new Error(t('replay.notReplay'));
  if ((r.version ?? 1) > REPLAY_VERSION) {
    throw new Error(t('replay.newerVersion'));
  }
  // Com as listas no arquivo (partidas online e replays baixados desde o card 73), os decks não precisam existir.
  const lists = r.decks ? { decks: r.decks, seed128: r.seed128, ...(r.firstChooser !== undefined ? { firstChooser: r.firstChooser } : {}) } : undefined;
  // Com a escolha do vencedor, o primeiro jogador sai da própria ação gravada.
  const first = r.chooseFirst ? undefined : r.firstPlayer;
  const names: [string, string] = r.names ?? [t('replay.player1'), t('replay.player2')];
  // Com os textos para o motor da partida (replays online gravados com eles), as cartas jogam como jogaram.
  const known = r.engineTexts && lists ? pinEngineTexts(cards ?? (await api.cards()), r.engineTexts) : cards;
  const setup = await buildSetup('replay', r.deckIds, names, r.seed, 'standard', first, r.actions, lists, Boolean(r.chooseFirst), r.version ?? 1, known);
  return Array.isArray(r.crews) ? { ...setup, crews: r.crews.slice(0, 2) } : setup;
}

/** As cartas com os textos para o motor fixados na partida: a que não tinha texto fixado joga sem nenhum (como no servidor). */
function pinEngineTexts(cards: CardData[], pinned: Record<string, CardEngineText>): CardData[] {
  return cards.map(({ engineText: _now, ...c }) => (pinned[c.id] ? { ...c, engineText: pinned[c.id] } : c));
}
