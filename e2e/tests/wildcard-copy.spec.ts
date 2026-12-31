import { test, expect } from '../fixtures/test-fixtures';

test('explains when the round ends before a player draws', async ({ authenticatedPage: page, completeGameViaApi }) => {
  const session = await page.evaluate(() => ({
    code: document.cookie.split('; ').find((entry) => entry.startsWith('gameCode='))?.split('=')[1]!,
    playerId: document.cookie.split('; ').find((entry) => entry.startsWith('playerId='))?.split('=')[1]!,
  }));
  // Without live updates, the player finds out from the draw itself.
  await page.route('**/api/v1/games/*/stream', route => route.abort());
  await page.goto('/randomise');
  await expect(page.getByRole('button', { name: 'Draw a card for hole 1' })).toBeVisible();
  await completeGameViaApi(session.code, session.playerId);
  await page.getByRole('button', { name: 'Draw a card for hole 1' }).click();
  await expect(page.getByText('This round has finished, so you can’t draw a card now.')).toBeVisible();
});
