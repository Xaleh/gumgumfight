// Espera um elemento acabar de entrar na tela antes de medir a posição dele ou de mirar nele com o mouse.

import type { Locator } from '@playwright/test';

/**
 * Espera acabarem as animações e as transições em andamento no elemento e em quem está em volta dele (o balão que
 * entra com `pop-in` leva junto a alça e os botões de dentro). As que não acabam nunca (o botão que pulsa) não contam.
 *
 * Sem isto, a espera do Playwright ("o elemento parou") não basta: ele dá o elemento por parado quando a caixa é a
 * mesma em dois quadros seguidos, e no Chromium uma animação de `transform` passa os primeiros quadros pendente, no
 * tempo 0, à espera do compositor. O elemento recém-chegado passa por parado no ponto de partida da animação, e a
 * posição lida ali não é a de onde ele fica.
 */
export async function settled(target: Locator) {
  await target.evaluate(async (el) => {
    const running = () => {
      const list: Animation[] = [];
      for (let node: Element | null = el; node; node = node.parentElement) {
        for (const animation of node.getAnimations()) {
          const end = Number(animation.effect?.getComputedTiming().endTime ?? Infinity);
          if (animation.playState === 'running' && Number.isFinite(end)) list.push(animation);
        }
      }
      return list;
    };
    // De novo depois de cada leva: uma animação pode começar quando a outra acaba.
    for (let list = running(); list.length; list = running()) {
      // Uma animação cancelada (o elemento saiu da tela) rejeita o `finished`: também acabou.
      await Promise.all(list.map((animation) => animation.finished.catch(() => undefined)));
    }
  });
}
