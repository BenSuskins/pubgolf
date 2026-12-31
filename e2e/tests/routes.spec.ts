import { test, expect } from '../fixtures/test-fixtures';

test('How to play lists every hole of the default course', async ({ page }) => {
  await page.goto('/how-to-play');
  const course = page.getByRole('list', { name: 'The starting course' });
  await expect(course.getByRole('listitem')).toHaveCount(9);
  await expect(course.getByText(/^Par \d+$/)).toHaveCount(9);
  for (const drink of ['Tequila', 'Sambuca', 'VK', 'Smirnoff Ice']) {
    await expect(course.getByText(drink, { exact: true })).toBeVisible();
  }
  await expect(course.locator('.track-badge').filter({ hasText: 'Track A' })).toHaveCount(9);
});

test('the guide leads home, and a round’s own rules lead back to the round', async ({ authenticatedPage: page }) => {
  await page.goto('/how-to-play');
  await page.getByRole('link', { name: 'Pub Golf home' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/how-to-play?from=game');
  await expect(page.getByRole('link', { name: 'Back to the round' })).toBeVisible();
});
