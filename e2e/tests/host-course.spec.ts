import { test, expect, storeSession } from '../fixtures/test-fixtures';
import type { GameSession } from '../fixtures/test-fixtures';
import type { Page } from '@playwright/test';

/** The par stepper's current value, scoped inside the stepper's own group. */
function parValue(page: Page, hole: number, par: number) {
  return page
    .getByRole('group', { name: `Hole ${hole} par` })
    .getByText(String(par), { exact: true });
}

async function openEditor(page: Page, session: GameSession) {
  await page.goto('/');
  await storeSession(page, session);
  await page.goto('/game/drinks');
  await expect(page.getByRole('heading', { name: 'Edit drinks and pars' })).toBeVisible();
}

async function saveCourse(page: Page) {
  await page.getByRole('button', { name: 'Save the course' }).click();
  await expect(page.getByText('Course saved. Everyone can see it.')).toBeVisible();
  await expect(page).toHaveURL('/game');
}

test.describe('Host Course Editing', () => {
  test('host edits drinks and pars and players see the new course', async ({
    page,
    createGameViaApi,
  }) => {
    const hostSession = await createGameViaApi('CourseHost');

    await openEditor(page, hostSession);

    // Seeded from the default course until the host edits it.
    const firstDrink = page.getByLabel('Hole 1 drink on Track A');
    await expect(firstDrink).toHaveValue('Tequila');

    await firstDrink.fill('Espresso Martini');
    // Par steps up rather than being typed: hole 1 starts at par 1.
    const stepUp = page.getByRole('button', { name: 'Raise par for hole 1' });
    await stepUp.click();
    await stepUp.click();
    await stepUp.click();
    await expect(parValue(page, 1, 4)).toBeVisible();
    await saveCourse(page);

    // Opened from the game, the rules page reads that game's course rather
    // than the global default.
    await page.goto('/how-to-play?from=game');
    await expect(page.getByText('Espresso Martini')).toBeVisible();

    // Opened from the home page it is the generic rules, so the default course
    // shows even though this browser is still in a game.
    await page.goto('/');
    await page.getByRole('link', { name: 'How to play' }).click();
    await expect(page.getByRole('heading', { name: 'Nine holes, nine drinks' })).toBeVisible();
    await expect(page.getByText('Tequila')).toBeVisible();
    await expect(page.getByText('Espresso Martini')).toHaveCount(0);

    // Scoring uses the host's drinks and par.
    await page.goto('/submit-score');
    const sheet = page.getByRole('dialog', { name: 'Hole 1' });
    await expect(sheet.getByText('Espresso Martini', { exact: true })).toBeVisible();
    await expect(sheet.getByText('Par 4')).toBeVisible();
  });

  test('switching drink track swaps the drinks but not the shared par', async ({
    page,
    createGameViaApi,
  }) => {
    const hostSession = await createGameViaApi('ChipHost');

    await openEditor(page, hostSession);

    await expect(page.getByLabel('Hole 1 drink on Track A')).toHaveValue('Tequila');
    await expect(parValue(page, 1, 1)).toBeVisible();

    await page.getByRole('button', { name: 'Track B', exact: true }).click();

    await expect(page.getByLabel('Hole 1 drink on Track B')).toHaveValue('Sambuca');
    await expect(page.getByLabel('Hole 1 drink on Track A')).toHaveCount(0);
    // Par is game-level state, so it is the same whichever track is shown.
    await expect(parValue(page, 1, 1)).toBeVisible();
  });

  test('host can rename a drink track', async ({
    page,
    createGameViaApi,
  }) => {
    const hostSession = await createGameViaApi('RenameHost');

    await openEditor(page, hostSession);

    // Track A is selected on arrival.
    await page.getByRole('button', { name: 'Rename track' }).click();
    await page.getByLabel('Track 1 name').fill('Ale Trail');
    await saveCourse(page);

    await page.goto('/how-to-play?from=game');
    await expect(page.getByText('Ale Trail', { exact: true }).first()).toBeVisible();
  });

  test('host adds a drink track from the sheet with par carried over', async ({
    page,
    createGameViaApi,
  }) => {
    const hostSession = await createGameViaApi('AddRouteHost');

    await openEditor(page, hostSession);

    await page.getByRole('button', { name: 'Add a track' }).click();
    await expect(page.getByRole('heading', { name: 'Add a drink track' })).toBeVisible();

    await page.getByLabel('Track name').fill('Wine Walk');
    for (let hole = 1; hole <= 9; hole++) {
      await page.getByLabel(`New track drink for hole ${hole}`).fill(`Wine ${hole}`);
    }
    await page.getByRole('button', { name: 'Add this track' }).click();

    // The new track is selected straight away, then persisted with the course.
    await expect(page.getByLabel('Hole 1 drink on Wine Walk')).toHaveValue('Wine 1');
    await saveCourse(page);

    await page.goto('/how-to-play?from=game');
    await expect(page.getByText('Wine Walk', { exact: true }).first()).toBeVisible();

    await page.goto('/game');
    await expect(page.getByText('Wine 1', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Course', exact: true }).click();
    const course = page.getByRole('dialog');
    await expect(course.getByText('Wine Walk', { exact: true })).toHaveCount(9);
    await expect(course.getByText('Wine 9', { exact: true })).toBeVisible();
    await expect(course.locator('.track-badge').filter({ hasText: 'Track A' })).toHaveCount(9);
    await expect(course.locator('.track-badge').filter({ hasText: 'Track B' })).toHaveCount(9);
  });

  test('blank drink is rejected before saving', async ({ page, createGameViaApi }) => {
    const hostSession = await createGameViaApi('ValidationHost');

    await openEditor(page, hostSession);

    await page.getByLabel('Hole 2 drink on Track A').fill('');
    await page.getByRole('button', { name: 'Save the course' }).click();

    await expect(page.getByText('Every track needs a drink for hole 2')).toBeVisible();
  });
});
