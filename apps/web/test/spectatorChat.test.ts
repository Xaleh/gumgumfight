import { describe, expect, it } from 'vitest';
import type { SpectatorMessage } from '../src/api';
import { mergeSpectatorChat, SPECTATOR_CHAT_KEEP } from '../src/game/useOnlineGame';

const msg = (id: number, text = `m${id}`): SpectatorMessage => ({ id, userId: 'u', name: 'Nami', crew: null, text, at: id });

describe('mergeSpectatorChat', () => {
  it('cada mensagem entra uma vez só, na ordem em que foi escrita', () => {
    const list = mergeSpectatorChat([], [msg(1), msg(2)]);
    // Ao reconectar a sala manda a conversa de novo, com o que saiu no meio-tempo.
    expect(mergeSpectatorChat(list, [msg(1), msg(2), msg(3)]).map((m) => m.id)).toEqual([1, 2, 3]);
    // A própria mensagem chega antes pela resposta do envio; uma mais antiga, depois, entra no lugar dela.
    expect(mergeSpectatorChat([msg(1), msg(5)], [msg(3)]).map((m) => m.id)).toEqual([1, 3, 5]);
  });

  it('sem novidade, devolve a mesma lista (nada é redesenhado)', () => {
    const list = [msg(1), msg(2)];
    expect(mergeSpectatorChat(list, [msg(2)])).toBe(list);
    expect(mergeSpectatorChat(list, [])).toBe(list);
  });

  it('guarda só as mensagens mais recentes', () => {
    const many = Array.from({ length: SPECTATOR_CHAT_KEEP + 10 }, (_, i) => msg(i + 1));
    const list = mergeSpectatorChat([], many);
    expect(list).toHaveLength(SPECTATOR_CHAT_KEEP);
    expect(list[0].id).toBe(11);
  });
});
