// Lista de decks em dia entre abas: criar, editar, renomear, favoritar ou apagar um deck numa aba
// avisa as outras (BroadcastChannel), e cada tela que mostra a lista busca de novo. Aba escondida
// guarda o aviso e busca quando volta a aparecer, para não pedir a lista a cada salvamento do construtor.
// Mudanças de outro aparelho não chegam por aqui: para elas, o seletor tem o botão de atualizar.

import { useEffect, useRef } from 'react';

const CHANNEL = 'gumgum.decks';
/** Esta aba: o aviso que ela mesma mandou não faz buscar de novo (a tela dela já está em dia). */
const TAB = Math.random().toString(36).slice(2);

/** Avisa as outras abas (e as outras telas desta) que a lista de decks mudou. */
export function announceDeckChange() {
  try {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage(TAB);
    ch.close();
  } catch {
    /* navegador sem BroadcastChannel */
  }
}

/** Chama `reload` quando outra aba muda os decks (com esta escondida, só quando ela voltar a aparecer). */
export function useDeckSync(reload: () => void, enabled = true) {
  const latest = useRef(reload);
  latest.current = reload;
  useEffect(() => {
    if (!enabled) return;
    let stale = false;
    let ch: BroadcastChannel | null = null;
    const run = () => {
      stale = false;
      latest.current();
    };
    try {
      ch = new BroadcastChannel(CHANNEL);
      ch.onmessage = (e: MessageEvent) => {
        if (e.data === TAB) return;
        if (document.visibilityState === 'visible') run();
        else stale = true;
      };
    } catch {
      return;
    }
    const onVisible = () => {
      if (stale && document.visibilityState === 'visible') run();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      ch?.close();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled]);
}
