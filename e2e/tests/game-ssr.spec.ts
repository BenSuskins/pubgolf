import { test, expect } from '../fixtures/test-fixtures';

test('renders the leaderboard and wildcard without browser JavaScript', async ({ browser, baseURL, createGameViaApi }) => {
  const session = await createGameViaApi('Server Player');
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    await context.addCookies([
      { name: 'gameCode', value: session.gameCode, url: baseURL! },
      { name: 'playerId', value: session.playerId, url: baseURL! },
    ]);
    const page = await context.newPage();
    await page.goto('/game');
    await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible();
    await expect(page.getByText('Server Player')).toBeVisible();
    await page.goto('/randomise');
    await expect(page.getByRole('heading', { name: 'Wildcard' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Draw for hole 1' })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('hydrates the server-rendered wildcard without mismatched markup', async ({ authenticatedPage: page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/randomise');
  await expect(page.getByRole('button', { name: 'Draw for hole 1' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(errors.filter((message) => /hydrat/i.test(message))).toEqual([]);
});

test('uses fresh scores when returning to the score form', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Log your sips' }).click();
  const scoreSheet = page.getByRole('dialog');
  await expect(scoreSheet.getByRole('heading', { name: 'Hole 1', exact: true })).toBeVisible();
  await scoreSheet.getByRole('button', { name: 'Log it' }).click();
  await expect(page).toHaveURL('/game');
  await expect(scoreSheet).toBeHidden();
  await page.getByRole('button', { name: 'Log your sips' }).click();
  await expect(scoreSheet.getByRole('heading', { name: 'Hole 2', exact: true })).toBeVisible();
});

test('hydrates the leaderboard directly from the server and live stream', async ({ authenticatedPage: page }) => {
  const reads: string[] = [];
  page.on('request', request => {
    if (request.method() === 'GET' && /^\/api\/v1\/games\/[^/]+$/.test(new URL(request.url()).pathname)) {
      reads.push(request.url());
    }
  });
  const stream = page.waitForResponse(response => response.url().endsWith('/stream'));
  await page.goto('/game');
  expect((await stream).ok()).toBe(true);
  await expect(page.getByText('TestPlayer', { exact: true }).first()).toBeVisible();
  expect(reads).toEqual([]);
});
