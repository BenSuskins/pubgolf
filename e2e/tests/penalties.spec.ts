import { test, expect } from '../fixtures/test-fixtures';

test.describe('Penalties', () => {
  test('displays penalty selection buttons on the score sheet', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/submit-score');

    await expect(page.getByRole('button', { name: /Skip a drink/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Tactical chunder/ })).toBeVisible();
  });

  test('submits a score with SKIP penalty', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/game');
    await page.getByRole('button', { name: /^Hole 3,/ }).click();
    await page.getByRole('button', { name: /Skip a drink/ }).click();

    await expect(page.getByRole('group', { name: 'Sips' }).getByText('5')).toBeVisible();

    await page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /penalty$/ })).toBeVisible();
  });

  test('submits a score with CHUNDER penalty', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/game');
    await page.getByRole('button', { name: /^Hole 5,/ }).click();
    await page.getByRole('button', { name: /Tactical chunder/ }).click();

    await expect(page.getByRole('group', { name: 'Sips' }).getByText('10')).toBeVisible();

    await page.getByRole('dialog').getByRole('button', { name: 'Log your sips' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /penalty$/ })).toBeVisible();
  });

  test('disables sips input when penalty is selected', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/submit-score');

    await page.getByRole('button', { name: /Skip a drink/ }).click();

    await expect(page.getByRole('button', { name: 'One more sip' })).toBeDisabled();
  });

  test('re-enables sips input when penalty is deselected', async ({ authenticatedPage }) => {
    const page = authenticatedPage;

    await page.goto('/submit-score');

    const skipButton = page.getByRole('button', { name: /Skip a drink/ });
    await skipButton.click();
    await expect(page.getByRole('button', { name: 'One more sip' })).toBeDisabled();

    await skipButton.click();
    await expect(page.getByRole('button', { name: 'One more sip' })).not.toBeDisabled();
  });
});
