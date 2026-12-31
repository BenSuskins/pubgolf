import { test, expect, storeSession } from '../fixtures/test-fixtures';
import type { GameSession } from '../fixtures/test-fixtures';
import type { Page } from '@playwright/test';

async function openEvents(page: Page, session: GameSession) {
  await page.goto('/');
  await storeSession(page, session);
  await page.goto('/game?open=more');
  await page.getByRole('button', { name: /Announce an event/ }).click();
  await expect(page.getByRole('dialog', { name: 'Announce an event' })).toBeVisible();
}

test.describe('Host tools', () => {
  test('the old host page opens More on the round', async ({ page, createGameViaApi }) => {
    const host = await createGameViaApi('BookmarkHost');
    await page.goto('/');
    await storeSession(page, host);
    await page.goto(`/game/${host.gameCode}/host`);

    await expect(page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Announce an event' })).toBeVisible();
    // A reload must not bring the sheet back.
    await expect(page).toHaveURL('/game');
  });

  test('announces an event in the host’s own words and ends it', async ({ page, createGameViaApi }) => {
    await openEvents(page, await createGameViaApi('CustomEventHost'));

    await page.getByRole('button', { name: 'Write your own' }).click();
    await page.getByLabel('What’s it called?').fill('Karaoke break');
    await page.getByLabel('What should everyone do?').fill('Sing something');
    await page.getByRole('button', { name: 'Announce it' }).click();

    await expect(page.getByLabel('What’s it called?')).toHaveCount(0);
    const banner = page.getByRole('region', { name: 'Live event' });
    await expect(banner.getByRole('heading', { name: 'Karaoke break is on' })).toBeVisible();
    await page.getByRole('button', { name: 'Got it' }).click();
    await banner.getByRole('button', { name: 'End it' }).click();
    await expect(banner).toHaveCount(0);
  });

  test('a preset is previewed first, and only one event runs at a time', async ({ page, createGameViaApi }) => {
    await openEvents(page, await createGameViaApi('PresetHost'));
    const photo = page.getByRole('button', { name: /Photo op/ });

    await photo.click();
    const confirm = page.getByRole('dialog', { name: 'Announce Photo op?' });
    await confirm.getByRole('button', { name: 'Not now' }).click();
    await expect(photo).toBeEnabled();
    await expect(page.getByRole('region', { name: 'Live event' })).toHaveCount(0);

    await photo.click();
    await confirm.getByRole('button', { name: 'Announce it' }).click();
    await page.getByRole('button', { name: 'Got it' }).click();
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('button', { name: /Announce an event/ }).click();
    await expect(photo).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Write your own' })).toBeDisabled();
  });

  test('leads to the route and drink editors through the course', async ({ page, createGameViaApi }) => {
    const host = await createGameViaApi('EditorHost');
    await page.goto('/');
    await storeSession(page, host);
    const openCourse = async () => {
      await page.goto('/game?open=more');
      await page.getByRole('button', { name: 'Course', exact: true }).click();
    };
    await openCourse();
    await page.getByRole('link', { name: 'Add your pubs' }).click();
    await expect(page).toHaveURL('/game/route');
    await openCourse();
    await page.getByRole('link', { name: 'Edit drinks' }).click();
    await expect(page).toHaveURL('/game/drinks');
  });
});
