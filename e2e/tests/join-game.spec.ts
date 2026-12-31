import { test, expect } from '../fixtures/test-fixtures';

test.describe('Join Game', () => {
  test('joins an existing game successfully', async ({ page, createGameViaApi }) => {
    const hostSession = await createGameViaApi('GameHost');

    await page.goto('/play?mode=join');
    await page.locator('#join-name').fill('NewPlayer');
    await page.locator('#game-code').fill(hostSession.gameCode);
    await page.getByRole('button', { name: 'Join the round' }).click();

    await expect(page).toHaveURL('/game');
    await expect(page.getByText('GameHost')).toBeVisible();
    await expect(page.getByText('NewPlayer')).toBeVisible();
  });

  test('shows error for non-existent game code', async ({ page }) => {
    await page.goto('/play?mode=join');
    await page.locator('#join-name').fill('LostPlayer');
    await page.locator('#game-code').fill('INVALID999');
    await page.getByRole('button', { name: 'Join the round' }).click();

    await expect(page.getByText(/couldn’t find that round/i)).toBeVisible();
    await expect(page).toHaveURL('/play?mode=join');
  });

  test('shows error for duplicate player name', async ({ page, createGameViaApi }) => {
    const hostSession = await createGameViaApi('DuplicateName');

    await page.goto('/play?mode=join');
    await page.locator('#join-name').fill('DuplicateName');
    await page.locator('#game-code').fill(hostSession.gameCode);
    await page.getByRole('button', { name: 'Join the round' }).click();

    await expect(page.getByText(/already a DuplicateName in this round/)).toBeVisible();
    await page.getByRole('button', { name: 'That’s me, let me back in' }).click();
    await expect(page).toHaveURL('/game');
    await expect(page.locator('ol[aria-label="Leaderboard"] > li')).toHaveCount(1);
  });

  test('changing a duplicate name clears rejoin and joins as a different player', async ({ page, createGameViaApi }) => {
    const hostSession = await createGameViaApi('OriginalPlayer');
    await page.goto('/play?mode=join');
    await page.locator('#game-code').fill(hostSession.gameCode);
    await page.locator('#join-name').fill('OriginalPlayer');
    await page.getByRole('button', { name: /Join the round/i }).click();
    await expect(page.getByRole('button', { name: /let me back in/i })).toBeVisible();
    await page.locator('#join-name').fill('DifferentPlayer');
    await expect(page.getByRole('button', { name: /let me back in/i })).toHaveCount(0);
    await expect(page.getByText(/already a /i)).toHaveCount(0);
    await page.getByRole('button', { name: /Join the round/i }).click();
    await expect(page).toHaveURL('/game');
    await expect(page.getByText('DifferentPlayer', { exact: true })).toBeVisible();
    await expect(page.getByText('OriginalPlayer', { exact: true })).toBeVisible();
  });

  test('prefills game code from URL parameter', async ({ page, createGameViaApi }) => {
    const hostSession = await createGameViaApi('UrlHost');

    await page.goto(`/?gameCode=${hostSession.gameCode}`);

    await expect(page.getByRole('heading', { name: 'Join a round' })).toBeVisible();
    const gameCodeInput = page.locator('#game-code');
    await expect(gameCodeInput).toHaveValue(hostSession.gameCode.toUpperCase());
  });

  test('auto-focuses name input when arriving with game code', async ({ page, createGameViaApi }) => {
    const hostSession = await createGameViaApi('AutoFocusHost');

    await page.goto(`/?gameCode=${hostSession.gameCode}`);

    const nameInput = page.locator('#join-name');
    await expect(nameInput).toBeFocused();

    await page.keyboard.type('QuickJoiner');
    await expect(nameInput).toHaveValue('QuickJoiner');
  });
});
