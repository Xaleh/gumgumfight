// Sandbox de regras: "Mesa de um replay". Um replay de verdade (Luffy x Kid jogado pelo bot simples dos dois
// lados, com as cartas que o servidor serve) entra pelo arquivo, a pessoa escolhe o turno e a mesa do começo
// daquele turno vai para o editor, de onde dá para jogar.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Action, applyAction, actingPlayer, type CardData, chooseSimpleBotAction, createGame, type DeckList, REPLAY_VERSION, replayTurnStarts } from '@gumgum/engine';
import { expect, test } from './support/fixtures';
import { label } from './support/i18n';
import { ROOT } from './support/paths';

const deck = (id: string) => JSON.parse(readFileSync(join(ROOT, 'data/decks', `${id}.json`), 'utf8')) as DeckList;

test('escolhe um turno de um replay e a mesa daquele turno vai para o editor', async ({ page, request }) => {
  const cards = (await (await request.get('/api/cards')).json()) as CardData[];
  const decks: [DeckList, DeckList] = [deck('st01-luffy'), deck('st02-kid')];
  const names: [string, string] = ['Ana', 'Bia'];
  const config = {
    seed: 11,
    firstPlayer: 0 as const,
    cards,
    players: [
      { name: names[0], deck: decks[0] },
      { name: names[1], deck: decks[1] },
    ],
  };
  const initial = createGame(config);
  const actions: Action[] = [];
  let s = initial;
  while (s.phase !== 'gameover' && s.turn <= 4 && actions.length < 2000) {
    const a = chooseSimpleBotAction(s, actingPlayer(s)!);
    actions.push(a);
    s = applyAction(s, a);
  }
  const turn3 = replayTurnStarts(initial, actions).find((t) => t.turn === 3)!;
  const replay = { format: 'gumgumfight-replay', version: REPLAY_VERSION, seed: 11, firstPlayer: 0, names, deckIds: decks.map((d) => d.id), decks, actions };

  await page.goto('/?sandbox=' + Buffer.from(JSON.stringify({ turn: 1, active: 0, sides: [{ leader: { id: 'ST01-001' } }, { leader: { id: 'ST02-001' } }] })).toString('base64url'));
  await page.getByRole('button', { name: label('sandbox.fromReplay'), exact: true }).click();
  const dialog = page.getByRole('dialog', { name: label('sandbox.replayTitle') });
  await dialog.locator('input[type=file]').setInputFiles({ name: 'replay.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replay)) });

  const turns = dialog.getByRole('list', { name: label('sandbox.replayTurns') });
  await expect(turns.getByRole('button')).toHaveCount(5);
  await turns.getByRole('button', { name: new RegExp(`^${label('sandbox.replayTurn', { n: 3 })}\\b`) }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('status')).toContainText(label('sandbox.replayLoaded', { n: 3, a: 'Ana', b: 'Bia' }));
  await expect(page.getByRole('group', { name: label('sandbox.turn') }).locator('.sandbox-stepper-value')).toHaveText('3');
  // A mão de cada lado e a Vida exata, como estavam no replay.
  const sides = page.locator('.sandbox-side');
  for (const [i, p] of [1, 0].entries()) {
    const ps = turn3.state.players[p];
    const zone = (name: string) => sides.nth(i).locator('.sandbox-zone').filter({ has: page.getByRole('heading', { name: new RegExp(`^${name}`) }) });
    await expect(zone(label('sandbox.hand')).locator('.sandbox-mini')).toHaveCount(ps.hand.length);
    await expect(zone(label('board.area.life')).locator('.sandbox-mini')).toHaveCount(ps.life.length);
    // O deck inteiro vem no topo do deck, recolhido até a pessoa pedir.
    const deck = zone(label('sandbox.deckTop'));
    await expect(deck.getByRole('heading')).toContainText(`(${ps.deck.length})`);
    await expect(deck.locator('.sandbox-mini')).toHaveCount(0);
    await deck.getByRole('button', { name: label('sandbox.showCards'), exact: true }).click();
    await expect(deck.locator('.sandbox-mini')).toHaveCount(ps.deck.length);
  }

  await page.getByRole('button', { name: label('sandbox.play'), exact: true }).click();
  await expect(page.locator('.side.bottom .leader-zone .card')).toBeVisible();
});
