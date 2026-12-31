import { test, expect, saveTestRoute, storeSession } from '../fixtures/test-fixtures';

test('walking directions follow the player’s current pub without leaving the leaderboard', async ({
  page, context, createGameViaApi,
}) => {
  const host = await createGameViaApi('Directions host');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/play');
  await storeSession(page, host);
  await page.goto('/game');
  await expect(page.getByRole('link', { name: /Walking directions/ })).toHaveCount(0);

  await saveTestRoute(host);
  await page.reload();
  const directions = page.getByRole('link', { name: /Walking directions to Pub 1/ });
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
  await page.getByRole('button', { name: 'Log it' }).click();
  const next = page.getByRole('link', { name: /Walking directions to Pub 2/ });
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
  await page.getByRole('button', { name: 'Course', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Pub route' });
  await expect(dialog.getByRole('heading', { name: 'Hole 1 · Pub 1' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  const directions = page.getByRole('link', { name: /Walking directions to Pub 1/ });
  await expect(directions).toHaveAttribute('href', /destination=51\.51%2C-0\.09/);

  await saveTestRoute(host, 'Updated pub', 51.52);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const updated = page.getByRole('link', { name: /Walking directions to Updated pub 1/ });
  await expect(updated).toHaveAttribute('href', /destination=51\.52%2C-0\.09/);
  await expect(directions).toHaveCount(0);

  await page.route('**/api/v1/games/*/route', route => route.fulfill({ status: 503 }));
  const failed = page.waitForResponse(response => response.url().endsWith('/route') && response.status() === 503);
  await page.getByRole('button', { name: 'Pub route', exact: true }).click();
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
  await page.getByRole('button', { name: 'Course', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('listitem')).toHaveCount(9);
  await expect(dialog.getByText('Tequila')).toBeVisible();
  await expect(dialog.getByText('Sambuca')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Add pub route' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Round menu' }).click();
  await expect(dialog.getByRole('button', { name: /Events|Course|End Round/ })).toHaveCount(0);
  await expect(dialog.getByRole('heading', { name: 'Round rules' })).toBeVisible();
  await expect(dialog.getByText('Penalties')).toBeVisible();
  await expect(page).toHaveURL('/game');

  await saveTestRoute(host);
  await page.reload();
  await page.getByRole('button', { name: 'Pub route' }).click();
  await expect(dialog.getByText('Pub 9')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Edit pub route' })).toHaveCount(0);
  await dialog.getByRole('link', { name: 'Open map' }).click();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('.pub-pin')).toHaveCount(9);
  await page.locator('.pub-pin').nth(4).click();
  await expect(page.getByRole('link', { name: /Walking directions/ })).toHaveAttribute('href', /directionsmode=walking/);
  await page.goBack();
  await page.getByRole('button', { name: 'Log your sips' }).click();
  await expect(dialog.getByText(/Pub 1/)).toBeVisible();
  await expect(dialog.locator('.track-badge')).toHaveText(['Track A', 'Track B']);
  await expect(dialog.locator('.score-drinks')).toContainText('Par 1');
});

test('a wildcard is assigned once and the player can reopen the result', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Draw wildcard' }).click();
  await page.getByRole('button', { name: 'Draw for hole 1' }).click();
  await expect(page.getByText('Your wildcard · Hole 1')).toBeVisible({ timeout: 10000 });
  const first = await page.locator('.deal-face').innerText();
  await page.reload();
  await page.getByRole('button', { name: 'My wildcard' }).click();
  await expect(page.locator('.deal-face')).toHaveText(first, { useInnerText: true });
  await expect(page.getByRole('button', { name: /Draw for hole/ })).toHaveCount(0);
});

test('the menu stays in place between rules, host mode and confirmations', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Round menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Round menu' });
  await expect(menu.getByText('Scoring', { exact: true })).toBeVisible();
  await expect(menu.getByRole('button', { name: /Invite players|Pub route/ })).toHaveCount(0);
  await menu.getByRole('button', { name: 'Events' }).click();
  await menu.getByRole('button', { name: 'End Round' }).click();
  const confirm = page.getByRole('dialog', { name: 'End Round?' });
  await expect(confirm).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(confirm).toHaveCount(0);
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Rules' }).click();
  await expect(menu.getByText('Scoring', { exact: true })).toBeVisible();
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
  for (const name of ['Course', 'Invite players', 'Log your sips']) {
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
  await page.getByRole('button', { name: 'Course', exact: true }).click();
  const course = page.getByRole('dialog', { name: 'Course' });
  const current = course.getByRole('list', { name: 'Current hole' });
  await expect(current.getByRole('heading', { name: 'Hole 6' })).toBeInViewport();
  await expect(current.getByText('Spirit w/ Mixer')).toHaveCount(1);
  await expect(current.locator('.track-badge')).toHaveText(['Track A', 'Track B']);
  await expect(course.getByRole('list', { name: 'Up next' }).getByRole('listitem')).toHaveCount(2);
  await expect(course.getByRole('list', { name: 'Played' }).getByText('Score 0')).toBeVisible();
  await expect(course.getByRole('listitem')).toHaveCount(9);
  await expect(course.getByRole('link', { name: 'Add pub route' })).toBeInViewport();
});

test('reduced motion reveals the same saved wildcard without a second draw', async ({ authenticatedPage: page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/randomise');
  await expect(page.locator('.deal-card')).toHaveCSS('transition-duration', '0s');
  await page.getByRole('button', { name: 'Draw for hole 1' }).click();
  await expect(page.getByText('Your wildcard · Hole 1')).toBeVisible();
  const outcome = await page.locator('.deal-face strong').innerText();
  await page.reload();
  await expect(page.locator('.deal-face strong')).toHaveText(outcome);
  await expect(page.getByRole('button', { name: 'Wildcard used' })).toBeDisabled();
});

test('narrow round menu stays vertical and preserves course edits across sections', async ({ authenticatedPage: page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game');
  await page.getByRole('button', { name: 'Round menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Round menu' });
  const panel = menu.locator('.menu-section');
  const tabs = menu.getByRole('group', { name: 'Round sections' });
  await expect(tabs.getByRole('button')).toHaveCount(3);
  const top = await tabs.evaluate(el => el.getBoundingClientRect().top);
  const drink = menu.getByLabel('Hole 1 drink on Track A');

  for (const section of ['Rules', 'Course', 'Events']) {
    await tabs.getByRole('button', { name: section }).click();
    await expect(panel).toHaveAccessibleName(section);
    await expect.poll(() => panel.evaluate(el => el.scrollTop)).toBe(0);
    if (section === 'Course') await drink.fill('Ginger ale');
    if (section === 'Events') await expect(menu.getByText('Photo Op!')).toBeVisible();
    expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    await panel.evaluate(el => el.scrollTo(80, el.scrollHeight));
    expect(await panel.evaluate(el => el.scrollLeft)).toBe(0);
    expect(await tabs.evaluate(el => el.getBoundingClientRect().top)).toBe(top);
    if (section === 'Rules') await expect(menu.getByText('Smirnoff Ice')).toBeInViewport();
  }
  await tabs.getByRole('button', { name: 'Course' }).click();
  await expect(drink).toHaveValue('Ginger ale');
  await menu.getByRole('button', { name: 'Close' }).click();
  await expect(menu).toHaveCount(0);
});

test('host previews a round event and can cancel without activating it', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Round menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Round menu' });
  await menu.getByRole('button', { name: 'Events' }).click();
  const photo = menu.getByRole('button', { name: /Photo Op!/ });
  await photo.click();
  const confirm = page.getByRole('dialog', { name: /Activate "Photo Op!"/ });
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirm).toHaveCount(0);
  await expect(photo).toBeEnabled();
  await menu.getByRole('button', { name: 'Custom event' }).click();
  await expect(page.getByLabel('Event name')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Event name')).toHaveCount(0);
  await expect(menu).toBeVisible();
});

test('reconnection keeps the leaderboard and refresh action within a narrow page at large text sizes', async ({
  authenticatedPage: page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/api/v1/games/*/stream', route => route.abort());
  await page.goto('/game');
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });

  const warning = page.getByRole('status').filter({ hasText: 'Reconnecting' });
  const refresh = page.getByRole('button', { name: 'Refresh', exact: true });
  await expect(warning).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const banner = await warning.boundingBox();
  const action = await refresh.boundingBox();
  expect(banner!.x + banner!.width).toBeLessThanOrEqual(320);
  expect(action!.x + action!.width).toBeLessThanOrEqual(320);
  expect(action!.y).toBeGreaterThanOrEqual(banner!.y + banner!.height);
  await page.getByRole('button', { name: 'Round menu' }).focus();
  await page.keyboard.press('Tab');
  await expect(refresh).toBeFocused();
  await expect(refresh).toBeInViewport();
});

test('the fixed score dock keeps full action labels and leaves the leaderboard usable at large text sizes', async ({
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
  const course = dock.getByRole('button', { name: 'Course', exact: true });
  const wildcard = dock.getByRole('button', { name: 'Draw wildcard' });
  const log = dock.getByRole('button', { name: 'Log your sips' });
  await expect(log).toBeVisible();
  expect((await course.boundingBox())!.y).toBeCloseTo((await log.boundingBox())!.y);

  await page.setViewportSize({ width: 320, height: 800 });
  await page.reload();
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect.poll(async () => {
    const wildcardBox = (await wildcard.boundingBox())!;
    const logBox = (await log.boundingBox())!;
    return logBox.y - (wildcardBox.y + wildcardBox.height);
  }).toBeGreaterThanOrEqual(0);
  const courseBox = (await course.boundingBox())!;
  const wildcardBox = (await wildcard.boundingBox())!;
  expect((await log.boundingBox())!.width).toBeGreaterThan(courseBox.width + wildcardBox.width);
  expect(await wildcard.evaluate(button => {
    const text = button.lastChild!;
    const word = document.createRange();
    word.setStart(text, 5);
    word.setEnd(text, 13);
    return word.getClientRects().length;
  })).toBe(1);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const last = (await page.getByRole('button', { name: /Taylor Green/ }).boundingBox())!;
  expect(last.y).toBeGreaterThanOrEqual(0);
  expect(last.y + last.height).toBeLessThan((await dock.boundingBox())!.y);
  await course.focus();
  await page.keyboard.press('Tab');
  await expect(wildcard).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(log).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Log it' })).toBeVisible();
});
