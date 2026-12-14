import { test, expect } from '../fixtures/test-fixtures';

test.describe('Create Game', () => {
  test('creates a new game successfully', async ({ page }) => {
    await page.goto('/play');

    await page.getByRole('button', { name: 'Host a Round' }).click();
    await page.locator('#create-name').fill('Alice');
    await page.getByRole('button', { name: 'Tee Off' }).click();

    await expect(page).toHaveURL('/game/invite');
    await page.getByRole('link', { name: /Go to leaderboard/ }).click();
    await expect(page).toHaveURL('/game');
    await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible();
    await expect(page.getByText(/Hole 1 of 9/)).toBeVisible();
    await page.getByRole('button', { name: 'Round menu' }).click();
    await expect(page.getByText(/Game code · [A-Z]+[0-9]{3}/)).toBeVisible();
    await expect(page.getByRole('list', { name: 'Leaderboard' }).getByText('Alice')).toBeVisible();
  });

  test('shows validation error for short name', async ({ page }) => {
    await page.goto('/play');

    await page.getByRole('button', { name: 'Host a Round' }).click();
    await page.locator('#create-name').fill('A');
    await page.getByRole('button', { name: 'Tee Off' }).click();

    await expect(page.getByText('Enter a name with at least 2 characters.')).toBeVisible();
    await expect(page).toHaveURL('/play');
  });

  test('route map is set up from the host panel', async ({ page }) => {
    await page.goto('/play');

    await page.getByRole('button', { name: 'Host a Round' }).click();
    await page.locator('#create-name').fill('RouteHost');
    await page.getByRole('button', { name: 'Tee Off' }).click();

    await expect(page).toHaveURL('/game/invite');
    await page.getByRole('link', { name: /Go to leaderboard/ }).click();
    await expect(page).toHaveURL('/game');
    await expect(page.getByRole('switch', { name: 'Add route map' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Round menu' }).click();
    await page.getByRole('button', { name: 'Host mode' }).click();
    // Route setup lives on the panel's Course tab; Events is the landing tab.
    await page.getByRole('dialog').getByRole('button', { name: 'Course', exact: true }).click();
    await page.getByRole('link', { name: 'Set up →' }).click();

    await expect(page).toHaveURL('/game/route');
    await expect(page.getByRole('heading', { name: 'Add pub route' })).toBeVisible();

    await page.getByRole('link', { name: 'Skip for now' }).click();
    await expect(page).toHaveURL('/game');
  });

  test('stores session in cookies after creation', async ({ page }) => {
    await page.goto('/play');

    await page.getByRole('button', { name: 'Host a Round' }).click();
    await page.locator('#create-name').fill('StorageTest');
    await page.getByRole('button', { name: 'Tee Off' }).click();

    await expect(page).toHaveURL('/game/invite');
    await page.getByRole('link', { name: /Go to leaderboard/ }).click();
    await expect(page).toHaveURL('/game');

    const gameCode = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('gameCode='))?.split('=')[1]);
    const playerId = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('playerId='))?.split('=')[1]);

    expect(gameCode).toMatch(/^[A-Z]+\d{3}$/);
    expect(playerId).toMatch(/^[a-f0-9-]{36}$/i);
  });
});

test('invite shows live arrivals and round settings survive joining', async ({ page, joinGameViaApi }) => {
  await page.goto('/play?mode=host');
  await page.getByLabel('Your Name').fill('Sam');
  for (const name of ['Drink track B', 'Penalties', 'Wildcards']) {
    const control = page.getByRole('switch', { name });
    await expect(control).toBeChecked();
    await control.uncheck();
  }
  await page.getByRole('button', { name: /Tee off/ }).click();
  await expect(page.getByRole('heading', { name: 'Your round is ready' })).toBeVisible();
  await expect(page.getByLabel('Scan to join this round')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Players who joined' })).toHaveCount(0);
  await expect(page.getByText(/1 player in the round/i)).toHaveCount(0);
  const code = await page.locator('.club-pass strong').innerText();
  await joinGameViaApi(code, 'Aria');
  await expect(page.getByText('Aria')).toBeVisible();
  await page.getByRole('link', { name: /Go to leaderboard/ }).click();
  await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible();
  await expect(page.getByRole('button', { name: /wildcard/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Log your sips' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Tequila')).toBeVisible();
  await expect(sheet.locator('.track-badge')).toHaveCount(0);
  await expect(sheet.getByText('Sambuca')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /Skip|Chunder/ })).toHaveCount(0);
  await page.goto('/randomise');
  await expect(page).toHaveURL('/game');
});
