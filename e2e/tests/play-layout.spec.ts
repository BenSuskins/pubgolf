import { test, expect, storeSession } from '../fixtures/test-fixtures';

test('entry, scoring, and wildcard controls remain usable at narrow and zoomed widths', async ({ page, createGameViaApi }) => {
  const session = await createGameViaApi('Long Player Name');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/play');
  await storeSession(page, session);

  for (const path of ['/play?mode=host', '/play?mode=join', '/game', '/submit-score', '/randomise', '/game/drinks']) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }

  await page.goto('/submit-score');
  const increment = page.getByRole('button', { name: 'One more sip' });
  await increment.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('group', { name: 'Sips' })).toContainText('2');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => { document.body.style.zoom = '2'; });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Log your sips' })).toBeVisible();
});

test('homepage guidance is visible and play stays out of the search index', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'How to play', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The basics' })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://pubgolf.me');
  await page.goto('/play?mode=join');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('practice hole updates scores and rankings on both public pages', async ({ page }) => {
  for (const path of ['/', '/how-to-play']) {
    await page.goto(path);
    const example = page.getByRole('figure', { name: 'Example pub golf leaderboard' });
    await expect(example.getByRole('listitem').first()).toContainText('You');
    await example.getByRole('button', { name: 'One more sip' }).click();
    await expect(example.getByRole('status')).toContainText('Right on par');
    await example.getByRole('button', { name: 'One more sip' }).click();
    await expect(example.getByRole('listitem').first()).toContainText('Sam');
    await expect(example.getByRole('status')).toContainText('1 over par');
  }
});
