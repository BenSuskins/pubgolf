import { test, expect, storeSession } from '../fixtures/test-fixtures';

test('players can inspect every drink track, follow a mapped route and return to scoring', async ({
  page, createGameViaApi, joinGameViaApi,
}) => {
  const host = await createGameViaApi('Host');
  const player = await joinGameViaApi(host.gameCode, 'Guest');
  await page.goto('/play');
  await storeSession(page, player);
  await page.goto('/game');
  await page.getByRole('button', { name: 'Course', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('listitem')).toHaveCount(9);
  await expect(dialog.getByText('Tequila')).toBeVisible();
  await expect(dialog.getByText('Sambuca')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Add pub route' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Round menu' }).click();
  await expect(dialog.getByText('Host controls')).toHaveCount(0);
  await expect(dialog.getByRole('link', { name: /Round rules/ })).toHaveAttribute('href', '/game/rules');

  await page.route('**/api/v1/games/*/route', route => route.fulfill({ json: {
    pubs: Array.from({ length: 9 }, (_, index) => ({
      hole: index + 1, name: 'Pub ' + (index + 1), latitude: 51.51 + index * 0.001, longitude: -0.09,
    })),
    route: null,
  } }));
  await page.reload();
  await page.getByRole('button', { name: 'Pub route' }).click();
  await expect(dialog.getByText('Pub 9')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Edit pub route' })).toHaveCount(0);
  await dialog.getByRole('link', { name: 'Open map' }).click();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: 'Log your sips' }).click();
  await expect(dialog.getByText(/Pub 1/)).toBeVisible();
});

test('a wildcard is assigned once and the player can reopen the result', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Spin wildcard' }).click();
  await page.getByRole('button', { name: 'Spin for hole 1' }).click();
  await expect(page.getByText('Your wildcard · Hole 1')).toBeVisible({ timeout: 10000 });
  const first = await page.locator('.wildcard-result').innerText();
  await page.reload();
  await page.getByRole('button', { name: 'My wildcard' }).click();
  await expect(page.locator('.wildcard-result')).toHaveText(first, { useInnerText: true });
  await expect(page.getByRole('button', { name: /Spin for hole/ })).toHaveCount(0);
});
