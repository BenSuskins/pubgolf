import { test, expect } from '../fixtures/test-fixtures';

test.describe('Full Game Flow', () => {
  test('complete game from creation to leaderboard', async ({ page, browser }) => {
    await page.goto('/play?mode=host');
    await page.locator('#create-name').fill('GameHost');
    await page.getByRole('button', { name: 'Start the round' }).click();

    await expect(page).toHaveURL('/game/invite');
    await page.getByRole('link', { name: 'Go to the round' }).click();
    await expect(page).toHaveURL('/game');

    await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible();
    const gameCode = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('gameCode='))?.split('=')[1]);
    expect(gameCode).toBeTruthy();

    const player2Context = await browser.newContext();
    const player2Page = await player2Context.newPage();

    await player2Page.goto('/play?mode=join');
    await player2Page.locator('#join-name').fill('Player2');
    await player2Page.locator('#game-code').fill(gameCode!);
    await player2Page.getByRole('button', { name: 'Join the round' }).click();

    await expect(player2Page).toHaveURL('/game');

    // Live update: the host's scoreboard shows Player2 joining without a reload
    await expect(page.locator('ol[aria-label="Leaderboard"] > li')).toHaveCount(2, { timeout: 15_000 });

    await page.getByRole('button', { name: 'Log your sips' }).click();
    // The counter starts at par, so one more sip is one over.
    await page.getByRole('button', { name: 'One more sip' }).click();
    await expect(page.getByText('1 over par')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();

    await expect(page).toHaveURL('/game');

    await player2Page.getByRole('button', { name: 'Log your sips' }).click();
    for (let i = 0; i < 3; i++) {
      await player2Page.getByRole('button', { name: 'One more sip' }).click();
    }
    await player2Page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();

    await expect(player2Page).toHaveURL('/game');

    // Live update: both scores reach the host's leaderboard without a reload
    const hostRow = page.locator('ol[aria-label="Leaderboard"] > li').first();
    await expect(hostRow).toContainText('GameHost', { timeout: 15_000 });
    await expect(hostRow).toContainText('+1');

    await player2Context.close();
  });

  test('multiple holes game progression', async ({ authenticatedPage, submitScoreViaApi }) => {
    const page = authenticatedPage;

    const gameCode = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('gameCode='))?.split('=')[1]);
    const playerId = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('playerId='))?.split('=')[1]);

    for (let hole = 1; hole <= 5; hole++) {
      await submitScoreViaApi(gameCode!, playerId!, hole, hole);
    }

    await page.goto('/game');

    await expect(page.getByText('+5', { exact: true })).toBeVisible();
  });
});
