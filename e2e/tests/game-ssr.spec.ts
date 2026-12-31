import { test, expect, saveTestRoute, storeSession } from '../fixtures/test-fixtures';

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
    await expect(page.getByRole('button', { name: 'Draw a card for hole 1' })).toBeVisible();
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
  await expect(page.getByRole('button', { name: 'Draw a card for hole 1' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(errors.filter((message) => /hydrat/i.test(message))).toEqual([]);
});

test('uses fresh scores when returning to the score form', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Log your sips' }).click();
  const scoreSheet = page.getByRole('dialog');
  await expect(scoreSheet.getByRole('heading', { name: 'Hole 1', exact: true })).toBeVisible();
  await scoreSheet.getByRole('button', { name: 'Log your sips' }).click();
  await expect(page).toHaveURL('/game');
  await expect(scoreSheet).toBeHidden();
  await page.getByRole('button', { name: 'Log your sips' }).click();
  await expect(scoreSheet.getByRole('heading', { name: 'Hole 2', exact: true })).toBeVisible();
});

test('hydrates the leaderboard directly from the server and live stream', async ({ authenticatedPage: page }) => {
  const reads: string[] = [];
  page.on('request', request => {
    // The home page looks up a saved round, and may still be on screen.
    if (request.method() === 'GET' && new URL(request.frame().url()).pathname === '/game' && /^\/api\/v1\/games\/[^/]+$/.test(new URL(request.url()).pathname)) {
      reads.push(request.url());
    }
  });
  const stream = page.waitForResponse(response => response.url().endsWith('/stream'));
  await page.goto('/game');
  expect((await stream).ok()).toBe(true);
  await expect(page.getByText('TestPlayer', { exact: true }).first()).toBeVisible();
  expect(reads).toEqual([]);
});

test('entry forms, host tools, rules and mapped pubs render before hydration', async ({ browser, baseURL, createGameViaApi }) => {
  const host = await createGameViaApi('Round Host');
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/play?mode=host');
    await expect(page.getByRole('heading', { name: 'Host a round' })).toBeVisible();
    await page.goto('/play?gameCode=birdie123');
    await expect(page.locator('input[value="BIRDIE123"]')).toBeVisible();
    await context.addCookies(['gameCode', 'playerId'].map(name => ({
      name, value: name === 'gameCode' ? host.gameCode : host.playerId, url: baseURL!,
    })));
    await saveTestRoute(host);
    await page.goto('/game');
    await expect(page.getByRole('heading', { name: 'Pub 1', exact: true })).toBeVisible();
    await page.goto('/game/route');
    await expect(page.getByText('Pub 9', { exact: true })).toBeVisible();
    await page.goto('/game/map');
    await expect(page.getByText('Pub 9', { exact: true })).toBeVisible();
    await page.goto('/game/rules');
    await expect(page.getByText('Tequila', { exact: true })).toBeVisible();
    await page.goto(`/game/${host.gameCode}/host`);
    await expect(page.getByText('Announce an event', { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('a guest cannot open host tools or edit the pub route directly', async ({ page, createGameViaApi, joinGameViaApi }) => {
  const host = await createGameViaApi('Host');
  const guest = await joinGameViaApi(host.gameCode, 'Guest');
  await page.goto('/play');
  await storeSession(page, guest);
  for (const path of [`/game/${host.gameCode}/host`, '/game/route', '/game/drinks']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/game$/);
    await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible();
    await expect(page.getByText('Announce an event')).toHaveCount(0);
  }
});
