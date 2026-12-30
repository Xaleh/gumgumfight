// O que acontece com a busca por oponente quando o jogador abre outra tela. A fila acompanha quem só navega
// e lê; onde se joga ou se edita algo, a partida que chega tiraria o jogador do meio (e o trabalho se perderia),
// então abrir essas telas pede para sair da fila.

/**
 * - `keep`: a fila continua (a busca fica minimizada na tela).
 * - `ask`: pergunta antes ("Sair da fila e abrir").
 * - `leave`: sai da fila sem perguntar (o jogador já entrou numa partida ou sala, e o servidor tirou o bilhete).
 */
export type QueuePolicy = 'keep' | 'ask' | 'leave';

/** Telas de navegar e ler: a home, estatísticas, perfis, as lições (a lista), torneios, a liga, os bandos, as cartas e partidas para assistir. */
const KEEP = new Set(['menu', 'stats', 'profile', 'learn', 'tournaments', 'watch-list', 'watch', 'league', 'crews', 'cards']);

/** Telas de uma partida ou sala do servidor. */
const LEAVE = new Set(['online', 'yonko-online']);

/**
 * `mode`: o que a tela `game` mostra (`setup.mode`). Um replay e o treino contra o bot acompanham a fila: o treino
 * roda no navegador e é o passatempo da espera, então a partida que chega pode interrompê-lo. O Sandbox, não.
 */
export function queuePolicy(screen: string, mode?: string): QueuePolicy {
  if (KEEP.has(screen) || (screen === 'game' && (mode === 'replay' || mode === 'bot'))) return 'keep';
  return LEAVE.has(screen) ? 'leave' : 'ask';
}

/**
 * Telas de mesa (assistir, replay e treino contra o bot): as bordas são todas da partida, e uma pílula solta encostaria nos controles.
 * Nelas a busca minimizada é uma etiqueta no canto da própria mesa, junto das outras (`QueueChip`).
 */
export const queueChipInTable = (screen: string) => screen === 'watch' || screen === 'game';
