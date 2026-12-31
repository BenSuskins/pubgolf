import { test, expect } from '../fixtures/test-fixtures';

test.describe('Submit Score', () => {
  test('includes penalty options in the initial HTML', async ({ authenticatedPage }) => {
    const response = await authenticatedPage.request.get('/submit-score');
    const html = await response.text();

    expect(html).toContain('Skip a drink<b>');
    expect(html).toContain('Tactical chunder<b>');
  });

  test('submits a score successfully', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/game');
    await page.getByRole('button', { name: /^Hole 3, not played/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'One more sip' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('button', { name: /^Hole 3, score 3/ })).toBeVisible();
    await expect(page).toHaveURL('/game');
  });

  test('enforces score limits with buttons', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/submit-score');

    const minusButton = page.getByRole('button', { name: 'One fewer sip' });
    const plusButton = page.getByRole('button', { name: 'One more sip' });

    await expect(minusButton).toBeEnabled();

    // Hole 1 is a par 1, and the counter starts there.
    for (let i = 0; i < 11; i++) {
      await minusButton.click();
    }

    await expect(minusButton).toBeDisabled();

    for (let i = 0; i < 20; i++) {
      await plusButton.click();
    }

    await expect(plusButton).toBeDisabled();
  });

  test('redirects to home if no session', async ({ page }) => {
    await page.goto('/submit-score');

    await expect(page).toHaveURL('/');
  });

  test('the old score address opens the sheet, which closes to the round', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/submit-score');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

    await expect(page).toHaveURL('/game');
  });

  test('penalty selection disables score buttons and shows penalty score', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/submit-score');

    const minusButton = page.getByRole('button', { name: 'One fewer sip' });
    const plusButton = page.getByRole('button', { name: 'One more sip' });

    await expect(minusButton).toBeEnabled();
    await expect(plusButton).toBeEnabled();

    const penaltyButtons = page.getByRole('button').filter({ hasText: /\d+ strokes/ });
    const firstPenalty = penaltyButtons.first();
    await firstPenalty.click();

    await expect(minusButton).toBeDisabled();
    await expect(plusButton).toBeDisabled();

    await firstPenalty.click();

    await expect(minusButton).toBeEnabled();
    await expect(plusButton).toBeEnabled();
  });
});

test('renders the first unplayed hole in the initial HTML', async ({ page, baseURL, createGameViaApi, submitScoreViaApi }) => {
  const session = await createGameViaApi('Server rendering');
  await submitScoreViaApi(session.gameCode, session.playerId, 1, 0);
  await submitScoreViaApi(session.gameCode, session.playerId, 2, 3);
  await page.context().addCookies([
    { name: 'gameCode', value: session.gameCode, url: baseURL! },
    { name: 'playerId', value: session.playerId, url: baseURL! },
  ]);
  const response = await page.request.get('/submit-score');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain('>Hole 3</h2>');
  await page.goto('/submit-score');
  await expect(page.getByRole('dialog', { name: 'Hole 3' })).toBeVisible();
});

test('the grab handle springs back on a small pull and dismisses without saving on a long pull', async ({ authenticatedPage: page }) => {
  await page.goto('/game');
  const dock = page.getByRole('button', { name: /log your sips/i });
  await dock.click();
  const dialog = page.getByRole('dialog');
  const handle = dialog.locator('.sheet-handle');
  await handle.hover();
  const { x, y, width, height } = (await handle.boundingBox())!;
  const start = y + height / 2;
  const pull = async (distance: number) => {
    await page.mouse.move(x + width / 2, start);
    await page.mouse.down();
    await page.mouse.move(x + width / 2, start + distance, { steps: 6 });
    await expect.poll(async () => (await handle.boundingBox())?.y).toBeCloseTo(y + distance, 0);
    await page.mouse.up();
  };

  await pull(24);
  await expect.poll(async () => (await handle.boundingBox())?.y).toBeCloseTo(y, 0);
  await pull(165);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Hole 1, not played' })).toBeVisible();
});

test('recovers the leaderboard without reloading or resubmitting a saved score', async ({ authenticatedPage: page }) => {
  let scoreWrites = 0;
  let snapshotReads = 0;
  let documentNavigations = 0;
  await page.route('**/api/v1/games/*/stream', route => route.abort());
  await page.route('**/api/v1/games/*/scores', async route => {
    scoreWrites++;
    await route.continue();
  });
  await page.route(/\/api\/v1\/games\/[^/?]+$/, async route => {
    if (route.request().method() === 'GET' && scoreWrites > 0 && ++snapshotReads === 1) {
      await route.fulfill({ status: 503, json: { message: 'Unavailable' } });
    } else {
      await route.continue();
    }
  });
  await page.goto('/game');
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentNavigations++;
  });

  await page.getByRole('button', { name: 'Log your sips' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();
  await expect(page.getByText('Your score is saved, but the leaderboard hasn’t caught up yet.')).toBeVisible();
  await expect(page.getByText('TestPlayer').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log your sips' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText(/Your score is saved/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Log your sips' }).click();
  await expect(page.getByRole('dialog', { name: /Hole 2/i })).toBeVisible();
  expect(scoreWrites).toBe(1);
  expect(snapshotReads).toBe(2);
  expect(documentNavigations).toBe(0);
});

test('a sheet follows a finger from anywhere, stretches, and closes on a flick', async ({ browser, baseURL, createGameViaApi }) => {
  const session = await createGameViaApi('Touch player');
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  try {
    await context.addCookies([
      { name: 'gameCode', value: session.gameCode, url: baseURL! },
      { name: 'playerId', value: session.playerId, url: baseURL! },
    ]);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 120, y }] });
    const panel = page.locator('.sheet-panel');
    const top = async () => (await panel.boundingBox())!.y;
    const pull = async (distance: number, release = true) => {
      // Start on the drinks, well below the handle.
      const from = (await page.getByRole('dialog').locator('.score-drinks').boundingBox())!.y + 20;
      await touch('touchStart', from);
      for (let step = 1; step <= 8; step++) await touch('touchMove', from + (distance * step) / 8);
      if (release) await touch('touchEnd');
    };

    await page.goto('/game');
    await page.getByRole('button', { name: 'Log your sips' }).tap();
    await expect(panel).toBeVisible();
    await expect.poll(async () => (await panel.boundingBox())!.y + (await panel.boundingBox())!.height).toBeCloseTo(844, 0);
    const rest = await top();

    // Pulled up past its limit, the sheet gives a little and springs back.
    await pull(-150, false);
    const stretched = await top();
    expect(stretched).toBeLessThan(rest);
    expect(stretched).toBeGreaterThan(rest - 140);
    await touch('touchEnd');
    await expect.poll(top).toBeCloseTo(rest, 0);

    await pull(170);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hole 1, not played' })).toBeVisible();
  } finally {
    await context.close();
  }
});
