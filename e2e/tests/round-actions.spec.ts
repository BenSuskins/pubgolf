import { test, expect, saveTestRoute, storeSession } from '../fixtures/test-fixtures';

test('walking directions follow the player’s current pub without leaving the leaderboard', async ({
  page, context, createGameViaApi,
}) => {
  const host = await createGameViaApi('Directions host');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/play');
  await storeSession(page, host);
  await page.goto('/game');
  await expect(page.getByRole('link', { name: /Walk there/ })).toHaveCount(0);

  await saveTestRoute(host);
  await page.reload();
  const directions = page.getByRole('link', { name: /Walk there to Pub 1/ });
  await expect(directions).toBeInViewport();
  expect((await directions.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(directions).toHaveAttribute('href', /destination=51\.51%2C-0\.09&travelmode=walking$/);

  // Check the handoff without fetching Google Maps or using location.
  await context.route('https://www.google.com/maps/dir/**', route => route.fulfill({ body: 'Maps handoff' }));
  const [maps] = await Promise.all([page.waitForEvent('popup'), directions.click()]);
  await expect(maps.getByText('Maps handoff')).toBeVisible();
  expect(new URL(maps.url()).searchParams.get('destination')).toBe('51.51,-0.09');
  expect(new URL(maps.url()).searchParams.get('travelmode')).toBe('walking');
  await maps.close();
  await expect(page).toHaveURL('/game');

  await page.getByRole('button', { name: 'Log your sips' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();
  const next = page.getByRole('link', { name: /Walk there to Pub 2/ });
  await expect(next).toBeVisible();
  const href = await next.getAttribute('href');
  expect(Number(new URL(href!).searchParams.get('destination')?.split(',')[0])).toBeCloseTo(51.511, 7);
  await expect(directions).toHaveCount(0);
});

test('guests see added and changed pub routes without reloading the round', async ({
  page, createGameViaApi, joinGameViaApi,
}) => {
  const host = await createGameViaApi('Route host');
  const guest = await joinGameViaApi(host.gameCode, 'Route guest');
  await page.goto('/play');
  await storeSession(page, guest);
  await page.goto('/game');
  await expect(page.getByRole('heading', { name: 'Hole 1', exact: true })).toBeVisible();

  await saveTestRoute(host);
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Course', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Pub route' });
  await expect(dialog.getByRole('heading', { name: 'Hole 1 · Pub 1' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  const directions = page.getByRole('link', { name: /Walk there to Pub 1/ });
  await expect(directions).toHaveAttribute('href', /destination=51\.51%2C-0\.09/);

  await saveTestRoute(host, 'Updated pub', 51.52);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const updated = page.getByRole('link', { name: /Walk there to Updated pub 1/ });
  await expect(updated).toHaveAttribute('href', /destination=51\.52%2C-0\.09/);
  await expect(directions).toHaveCount(0);

  await page.route('**/api/v1/games/*/route', route => route.fulfill({ status: 503 }));
  const failed = page.waitForResponse(response => response.url().endsWith('/route') && response.status() === 503);
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Pub route', exact: true }).click();
  await failed;
  await expect(dialog.getByRole('heading', { name: 'Hole 1 · Updated pub 1' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(updated).toBeVisible();
});

test('players can inspect every drink track, follow a mapped route and return to scoring', async ({
  page, createGameViaApi, joinGameViaApi,
}) => {
  const host = await createGameViaApi('Host');
  const player = await joinGameViaApi(host.gameCode, 'Guest');
  await page.goto('/play');
  await storeSession(page, player);
  await page.goto('/game');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Course', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('region', { name: 'Current hole' })).toBeVisible();
  await expect(dialog.getByRole('listitem')).toHaveCount(8);
  await expect(dialog.getByText('Tequila')).toBeVisible();
  await expect(dialog.getByText('Sambuca')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Add your pubs' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await expect(dialog.getByText('Announce an event')).toHaveCount(0);
  await dialog.getByRole('button', { name: /House rules/ }).click();
  await expect(page.getByRole('dialog', { name: 'House rules' })).toBeVisible();
  await expect(dialog.getByText('Penalties')).toBeVisible();
  await expect(page).toHaveURL('/game');

  await saveTestRoute(host);
  await page.goto('/game');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Pub route', exact: true }).click();
  await expect(dialog.getByText('Pub 9')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Edit pubs' })).toHaveCount(0);
  await dialog.getByRole('link', { name: 'Open map' }).click();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('.pub-pin')).toHaveCount(9);
  await page.locator('.pub-pin').nth(4).click();
  await expect(page.getByRole('link', { name: /Walk there/ })).toHaveAttribute('href', /travelmode=walking$/);
  await expect(page.getByRole('heading', { name: 'Pub 5', exact: true })).toBeVisible();
  await expect(page.locator('.pub-pin[aria-pressed=true]')).toHaveText('5');
  await page.getByRole('link', { name: 'Pub route', exact: true }).click();
  await page.getByRole('dialog', { name: 'Pub route' }).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Log your sips' }).click();
  await expect(page.getByRole('dialog', { name: 'Hole 1 · Pub 1', exact: true })).toBeVisible();
  await expect(dialog).toHaveCount(1);
  await expect(dialog.locator('.track-badge')).toHaveText(['Track A', 'Track B']);
  await expect(dialog.locator('.score-drinks')).toContainText('Par 1');
});

test('a wildcard is assigned once and the player can reopen the result', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Wildcard', exact: true }).click();
  await page.getByRole('button', { name: 'Draw a card for hole 1' }).click();
  await expect(page.getByText(/Play this card on hole 1/)).toBeVisible({ timeout: 10000 });
  const first = await page.locator('.deal-face').innerText();
  await page.reload();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Wildcard', exact: true }).click();
  await expect(page.locator('.deal-face')).toHaveText(first, { useInnerText: true });
  await expect(page.getByRole('button', { name: /Draw a card/ })).toHaveCount(0);
});

test('More goes deeper within one sheet and comes back a step at a time', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  const sheet = page.getByRole('dialog');
  const titled = (name: string) => page.getByRole('dialog', { name, exact: true });
  await expect(titled('More').getByText('Announce an event')).toBeVisible();

  await sheet.getByRole('button', { name: /House rules/ }).click();
  await expect(titled('House rules').getByText('One sip, one stroke')).toBeVisible();
  await sheet.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(titled('More')).toBeVisible();

  await sheet.getByRole('button', { name: /Finish the round/ }).click();
  await expect(titled('Finish the round?')).toBeVisible();
  await expect(sheet).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL('/game');
});

test('opening a sheet never scrolls its backdrop to the focused control', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.evaluate(() => {
    document.addEventListener('scroll', event => {
      if (event.target instanceof Element && event.target.matches('.sheet-backdrop')) {
        document.body.dataset.backdropScrolled = 'true';
      }
    }, true);
  });
  for (const name of ['More', 'Invite', 'Log your sips']) {
    await page.getByRole('button', { name, exact: true }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await sheet.locator('.sheet-handle').hover();
    await expect(page.locator('body')).not.toHaveAttribute('data-backdrop-scrolled', 'true');
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
  }
});

test('the course leads with the current hole and keeps played scores and both tracks', async ({
  page, createGameViaApi, submitScoreViaApi,
}) => {
  const session = await createGameViaApi('Course host');
  for (const hole of [1, 2, 3, 4, 5, 8]) {
    await submitScoreViaApi(session.gameCode, session.playerId, hole, hole === 1 ? 0 : 2);
  }
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/play');
  await storeSession(page, session);
  await page.goto('/game');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Course', exact: true }).click();
  const course = page.getByRole('dialog', { name: 'Course' });
  const current = course.getByRole('region', { name: 'Current hole' });
  await expect(current.getByRole('heading', { name: 'Hole 6' })).toBeInViewport();
  await expect(current.getByText('Spirit w/ Mixer')).toHaveCount(1);
  await expect(current.locator('.track-badge')).toHaveText(['Track A', 'Track B']);
  await expect(course.getByRole('list', { name: 'Up next' }).getByRole('listitem')).toHaveCount(2);
  await expect(course.getByRole('list', { name: 'Played' }).getByText('Score 0')).toBeVisible();
  await expect(course.getByRole('listitem')).toHaveCount(8);
  await expect(course.getByRole('link', { name: 'Add your pubs' })).toBeInViewport();
});

test('reduced motion reveals the same saved wildcard without a second draw', async ({ authenticatedPage: page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/randomise');
  await expect(page.locator('.deal-card')).toHaveCSS('transition-duration', '0s');
  await page.getByRole('button', { name: 'Draw a card for hole 1' }).click();
  await expect(page.getByText(/Play this card on hole 1/)).toBeVisible();
  const outcome = await page.locator('.deal-face strong').innerText();
  await page.goto('/randomise');
  await expect(page.locator('.deal-face strong')).toHaveText(outcome, { useInnerText: true });
  await expect(page.getByRole('button', { name: /Draw a card/ })).toHaveCount(0);
});

test('every view in More only scrolls vertically on a narrow screen', async ({ authenticatedPage: page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game?open=more');
  const sheet = page.getByRole('dialog');
  const content = sheet.locator('.sheet-content');

  for (const name of [/House rules/, /Announce an event/, /Finish the round/]) {
    await sheet.getByRole('button', { name }).click();
    await expect(sheet.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
    expect(await content.evaluate(el => el.scrollTop)).toBe(0);
    await content.evaluate(el => el.scrollTo(80, el.scrollHeight));
    expect(await content.evaluate(el => el.scrollLeft)).toBe(0);
    expect(await content.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    await expect(sheet.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();
    await sheet.getByRole('button', { name: 'Back', exact: true }).click();
  }
});

test('reconnection keeps the leaderboard and refresh action within a narrow page at large text sizes', async ({
  authenticatedPage: page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/api/v1/games/*/stream', route => route.abort());
  await page.goto('/game');
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });

  const warning = page.getByRole('status').filter({ hasText: 'lost connection' });
  const refresh = page.getByRole('button', { name: 'Try again', exact: true });
  await expect(warning).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const banner = await warning.boundingBox();
  const action = await refresh.boundingBox();
  expect(banner!.x + banner!.width).toBeLessThanOrEqual(320);
  expect(action!.x + action!.width).toBeLessThanOrEqual(320);
  expect(action!.y).toBeGreaterThanOrEqual(banner!.y + banner!.height);
  await page.getByRole('button', { name: 'Invite', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(refresh).toBeFocused();
  await expect(refresh).toBeInViewport();
});

test('the floating bar fits its actions and leaves the leaderboard usable at large text sizes', async ({
  page, createGameViaApi, joinGameViaApi,
}) => {
  const host = await createGameViaApi('Morgan Green');
  await joinGameViaApi(host.gameCode, 'Alex Birch');
  await joinGameViaApi(host.gameCode, 'Taylor Green');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/play');
  await storeSession(page, host);
  await page.goto('/game');

  const dock = page.getByRole('navigation', { name: 'Round actions' });
  const more = dock.getByRole('button', { name: 'More', exact: true });
  const log = dock.getByRole('button', { name: 'Log your sips' });
  await expect(log).toBeVisible();
  expect((await more.boundingBox())!.y).toBeCloseTo((await log.boundingBox())!.y);

  await page.setViewportSize({ width: 320, height: 800 });
  await page.reload();
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const moreBox = (await more.boundingBox())!;
  const logBox = (await log.boundingBox())!;
  expect(logBox.x).toBeGreaterThanOrEqual(moreBox.x + moreBox.width);
  expect(logBox.x + logBox.width).toBeLessThanOrEqual(320);
  expect(await log.evaluate(button => button.scrollWidth <= button.clientWidth)).toBe(true);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const last = (await page.getByRole('button', { name: /Taylor Green/ }).boundingBox())!;
  expect(last.y).toBeGreaterThanOrEqual(0);
  expect(last.y + last.height).toBeLessThan((await dock.boundingBox())!.y);
  await more.focus();
  await page.keyboard.press('Tab');
  await expect(log).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Hole 1' })).toBeVisible();
});
