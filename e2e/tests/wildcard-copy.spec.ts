import { test, expect } from '../fixtures/test-fixtures';

test('explains when the round ends before a player draws', async ({ authenticatedPage: page, completeGameViaApi }) => {
  const session = await page.evaluate(() => ({
    code: document.cookie.split('; ').find((entry) => entry.startsWith('gameCode='))?.split('=')[1]!,
    playerId: document.cookie.split('; ').find((entry) => entry.startsWith('playerId='))?.split('=')[1]!,
  }));
  await page.goto('/randomise');
  await expect(page.getByRole('button', { name: 'Draw for hole 1' })).toBeVisible();
  await completeGameViaApi(session.code, session.playerId);
  await page.getByRole('button', { name: 'Draw for hole 1' }).click();
  await expect(page.getByText('This round has ended, so Wildcard is no longer available.')).toBeVisible();
});
