// Mesa local do Yonko (todos contra todos, contra três bots): da tela inicial ao primeiro turno de quem joga.

import { expect, test } from './support/fixtures';
import { openHome } from './support/app';
import { label } from './support/i18n';
import { point } from './support/motion';

/**
 * O botão que responde ao que a mesa pergunta: o botão em destaque da faixa de ação ou, quando a pergunta abre numa
 * janela (a largada, a mão inicial, uma escolha, usar um efeito, a carta da Vida), o da janela, que cobre a faixa.
 * As janelas vêm depois da faixa na página: vale o último.
 */
const ANSWER = '.yk-banner .yk-btn.primary, .yk-ask .ask-answers .yk-btn, .yk-reveal .yk-btn, .yk-modal .yk-btn.primary';

test.describe('Yonko', () => {
  test('mesa local: a preparação, um turno de quem joga e a vez dos bots @iphone', async ({ page }) => {
    // Quem joga pode ser o último da ordem: até três turnos de bot (com as animações) antes do primeiro dele.
    test.setTimeout(4 * 60_000);
    let crashed = false;
    page.on('crash', () => {
      crashed = true;
    });
    /** Fecha a janela "Cartas reveladas" (aberta pelo efeito de uma carta, a qualquer momento), se estiver aberta. */
    const dismissReveals = async () => {
      const reveals = page.locator('.yk-modal.reveals');
      if (await reveals.isVisible()) await reveals.getByRole('button', { name: label('game.revealedOk'), exact: true }).click({ timeout: 2_000 });
    };
    await openHome(page);
    await page.getByRole('button', { name: label('yonko.homeAction'), exact: true }).click();
    await page.getByRole('button', { name: label('yonko.start'), exact: true }).click();

    // A mesa: a de quem joga e a de um oponente (no desktop, as três; no celular, uma aba aberta por vez).
    await expect(page.getByRole('region', { name: label('yonko.yourTable'), exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: new RegExp(`^${label('yonko.tableOf', { name: '' })}`) }).first()).toBeVisible();

    // As opções da mesa: a escolha das animações vale na hora (a mesa leva `anim-off`). A partida corre com as
    // animações completas (a faixa de troca de turno atravessando a mesa) e o jogador as desliga no fim.
    const options = page.getByRole('dialog', { name: label('yonko.tableOptions'), exact: true });
    const animationsOff = async () => {
      // Na vez dos bots, o efeito de uma carta pode abrir a janela "Cartas reveladas" a qualquer momento, por cima da
      // mesa (ela tampa o botão das opções): fecha a janela e tenta de novo até as opções abrirem.
      await expect(async () => {
        await dismissReveals();
        await page.getByRole('button', { name: label('yonko.tableOptions'), exact: true }).click({ timeout: 2_000 });
        await expect(options).toBeVisible({ timeout: 1_000 });
      }).toPass({ timeout: 30_000 });
      await options.getByRole('button', { name: label('settings.animOff'), exact: true }).click();
      await expect(page.locator('.yk.anim-off')).toBeVisible();
      await options.getByRole('button', { name: label('yonko.close'), exact: true }).click();
      await expect(options).toBeHidden();
    };
    // A preparação (largada e mão inicial, cada uma na sua janela) e o que os bots perguntarem (bloquear, Counter):
    // sempre o botão em destaque, até "Encerrar turno" acender.
    const endTurn = page.getByRole('button', { name: label('yonko.endTurn'), exact: true });
    const answer = page.locator(ANSWER).last();
    const deadline = Date.now() + 3 * 60_000;
    while (!(await endTurn.isEnabled({ timeout: 1_000 }).catch(() => false))) {
      expect(crashed, 'a página da mesa caiu').toBe(false);
      expect(Date.now(), '"Encerrar turno" não acendeu').toBeLessThan(deadline);
      if (await answer.isEnabled({ timeout: 300 }).catch(() => false)) await answer.click({ timeout: 1_000 }).catch(() => undefined);
      await page.waitForTimeout(300);
    }

    // O turno de quem joga: a faixa diz que é a vez dele.
    await expect(page.getByText(label('yonko.yourTurn'), { exact: true })).toBeVisible();

    const table = page.getByRole('region', { name: label('yonko.yourTable'), exact: true });
    // Os DON!! ativos são marcados com um toque, como na mesa de dois (vários vão juntos para uma carta): o marcado
    // sobe, o Líder acende para recebê-lo e Esc solta a marcação.
    await table.locator('.yk-don-cards .don-card[data-drag]').first().click();
    await expect(table.locator('.yk-don-cards .don-card.picked')).toHaveCount(1);
    await expect(table.locator('.field-card .card.hl-option').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(table.locator('.yk-don-cards .don-card.picked')).toHaveCount(0);

    // Ler uma carta: o Líder escolhido e a lupa da faixa abrem a carta grande, com o nome e o texto ao lado.
    await dismissReveals();
    await table.locator('.field-card .card').first().click();
    await page.getByRole('button', { name: label('yonko.card'), exact: true }).click();
    const reading = page.getByRole('dialog', { name: label('yonko.card'), exact: true });
    const big = reading.locator('.yk-card-big .card');
    await expect(big).toBeVisible();
    await expect(reading.locator('.detail-name')).toBeVisible();
    // A carta inteira cabe na janela (a janela já saiu com a altura de uma carta pequena, cortando tudo). No celular a
    // janela entra deslizando de baixo (`sheet-up`): mede depois de ela parar, e as duas caixas no mesmo instante (medidas
    // uma depois da outra durante a subida, a carta parecia passar da janela).
    await reading.evaluate((el) =>
      Promise.all(
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
          .map((a) => a.finished.catch(() => undefined)),
      ),
    );
    const { card, sheet } = await reading.evaluate((el) => {
      const c = el.querySelector('.yk-card-big .card')!.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      return { card: { y: c.y, height: c.height }, sheet: { y: s.y, height: s.height } };
    });
    expect(card.height).toBeGreaterThan(200);
    expect(card.y + card.height).toBeLessThanOrEqual(sheet.y + sheet.height);
    await reading.getByRole('button', { name: label('yonko.close'), exact: true }).click();
    await expect(reading).toBeHidden();
    await page.keyboard.press('Escape');

    // Encerrar passa a vez para um bot.
    await endTurn.click();
    await expect(endTurn).toBeDisabled();

    // Na vez do bot a faixa de troca de turno atravessa a mesa e sai. Era nela que a página caía no WebKit de Linux
    // (ver "Queda da mesa no WebKit de Linux" em docs/plano-testes-e2e.md).
    const sweep = page.locator('.turn-banner.sweep');
    await sweep.waitFor({ state: 'visible', timeout: 30_000 });
    await sweep.waitFor({ state: 'hidden' });
    expect(crashed, 'a página da mesa caiu').toBe(false);

    await animationsOff();
  });

  test('arrastar uma carta da mão até a mesa joga a carta', async ({ page }) => {
    // Só no desktop (o arrasto com o mouse). Pode levar alguns turnos até haver uma carta que dá para jogar.
    test.setTimeout(5 * 60_000);
    await openHome(page);
    await page.getByRole('button', { name: label('yonko.homeAction'), exact: true }).click();
    await page.getByRole('button', { name: label('yonko.start'), exact: true }).click();
    const table = page.getByRole('region', { name: label('yonko.yourTable'), exact: true });
    await expect(table).toBeVisible();

    // Joga até ter, no próprio turno, uma carta da mão que dá para jogar: responde ao que a mesa perguntar (a
    // janela da carta da Vida, o botão em destaque da faixa) e encerra o turno enquanto não tem.
    const endTurn = page.getByRole('button', { name: label('yonko.endTurn'), exact: true });
    const answer = page.locator(ANSWER).last();
    const playable = page.locator('.yk-hand .hand-card:has(.hl-playable)').first();
    await expect(async () => {
      if (await endTurn.isEnabled({ timeout: 500 }).catch(() => false)) {
        if ((await playable.count()) > 0) return;
        await endTurn.click({ timeout: 1_000 });
      } else if (await answer.isEnabled({ timeout: 300 }).catch(() => false)) await answer.click({ timeout: 1_000 });
      throw new Error('ainda sem carta para jogar');
    }).toPass({ timeout: 4 * 60_000, intervals: [400] });

    // Arrasta a carta da mão até o meio da mesa de quem joga: no caminho a mesa mostra que aceita a carta.
    // A carta que dá para jogar pode ser a que acabou de ser comprada: ela ainda vem voando do deck (o lugar dela na
    // mão fica escondido até o pouso, e o toque ali cairia no leque, sem carta) e as outras se ajeitam no leque.
    // `point` espera a carta aparecer e parar; o ponto é no alto dela, que segue sob o mouse quando ela se ergue.
    const uid = await playable.getAttribute('data-hand-uid');
    const start = await point(page.locator(`.yk-hand [data-hand-uid="${uid}"] .card`), 0.5, 0.15);
    const to = (await table.boundingBox())!;
    const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(start.x + ((end.x - start.x) * i) / 12, start.y + ((end.y - start.y) * i) / 12);
    await expect(page.locator('.yk-me.drop-over')).toBeVisible();
    await page.mouse.up();
    await expect(page.locator(`.yk-hand [data-hand-uid="${uid}"]`)).toHaveCount(0);
  });
});
