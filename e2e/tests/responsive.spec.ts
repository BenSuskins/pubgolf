import { mkdir } from 'node:fs/promises';
import { test, expect, saveTestRoute, storeSession } from '../fixtures/test-fixtures';

for (const width of [375, 768, 1024, 1440]) {
  test(`public and game layouts fit a ${width}px viewport`, async ({ page, createGameViaApi }) => {
    // Each viewport covers over a dozen pages, full-page screenshots and a WebGL map.
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const session = await createGameViaApi('Responsive Host');
    await page.goto('/play');
    await storeSession(page, session);
    await mkdir('../plans/qa', { recursive: true });

    const pages = [
      '/',
      '/play?mode=host',
      '/play?mode=join',
      '/how-to-play',
      '/game',
      '/game/rules',
      '/game?open=score',
      '/game?open=wildcard',
      '/game?open=more',
      '/game?open=route',
      '/game/drinks',
      '/game/route',
    ];
    for (const path of pages) {
      await page.goto(path);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
        .toBe(true);
      if (path === '/game') {
        await expect(
          page
            .getByRole('list', { name: 'Leaderboard', exact: true })
            .locator(':scope > li')
            .first()
        ).toHaveCSS('opacity', '1');
      }
      const name = path === '/' ? 'landing' : path.replaceAll(/[/?=]/g, '-');
      await page.screenshot({ path: `../plans/qa/${width}-${name}.png`, fullPage: true, animations: 'disabled' });
    }

    await saveTestRoute(session);
    const workerResponse = page.waitForResponse(
      (response) =>
        response.url().includes('maplibre-gl-worker') &&
        response.request().resourceType() === 'script'
    );
    await page.goto('/game/map');
    expect((await workerResponse).ok()).toBe(true);
    await expect(page.getByRole('heading', { name: 'Pub 1', exact: true })).toBeVisible();
    await expect(page.locator('.maplibregl-canvas')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Zoom in', exact: true })).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
    await page.screenshot({ path: `../plans/qa/${width}-map.png`, fullPage: true, animations: 'disabled' });

    await page.goto('/game');
    await page.getByRole('button', { name: 'Invite', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Share the invite' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}
