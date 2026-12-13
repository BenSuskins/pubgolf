import { test, expect } from '../fixtures/test-fixtures';

test.describe('Create Game', () => {
  test('creates a new game successfully', async ({ page }) => {
    await page.goto('/play');

    await page.getByRole('button', { name: 'Host a Round' }).click();
    await page.locator('#create-name').fill('Alice');
    await page.getByRole('button', { name: 'Tee Off' }).click();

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

    await expect(page).toHaveURL('/game');

    const gameCode = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('gameCode='))?.split('=')[1]);
    const playerId = await page.evaluate(() => document.cookie.split('; ').find((entry) => entry.startsWith('playerId='))?.split('=')[1]);

    expect(gameCode).toMatch(/^[A-Z]+\d{3}$/);
    expect(playerId).toMatch(/^[a-f0-9-]{36}$/i);
  });
});
