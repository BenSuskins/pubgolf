import { test, expect, storeSession } from '../fixtures/test-fixtures';

test.describe('Complete Game', () => {
  test.describe('Host tools', () => {
    test('only the host can finish the round', async ({ page, createGameViaApi, joinGameViaApi }) => {
      const host = await createGameViaApi('HostPlayer');
      const guest = await joinGameViaApi(host.gameCode, 'RegularPlayer');
      await page.goto('/');
      const finish = page.getByRole('button', { name: /Finish the round/ });

      await storeSession(page, host);
      await page.goto('/game?open=more');
      await expect(finish).toBeVisible();

      await storeSession(page, guest);
      await page.goto('/game?open=more');
      await expect(page.getByRole('dialog', { name: 'More' })).toBeVisible();
      await expect(finish).toHaveCount(0);
    });

    test('the host confirms before the round is finished', async ({ page, createGameViaApi }) => {
      const host = await createGameViaApi('HostPlayer');
      await page.goto('/');
      await storeSession(page, host);
      await page.goto('/game?open=more');
      const finish = page.getByRole('button', { name: /Finish the round/ });

      await finish.click();
      const confirm = page.getByRole('dialog', { name: 'Finish the round?' });
      await expect(confirm.getByText(/you can’t undo it/)).toBeVisible();
      await confirm.getByRole('button', { name: 'Keep playing' }).click();
      await expect(page.getByRole('dialog', { name: 'More' })).toBeVisible();

      await finish.click();
      await confirm.getByRole('button', { name: 'Finish the round' }).click();
      await expect(page.getByText('That’s your round')).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  });

  test.describe('Results', () => {
    for (const { title, scores, heading } of [
      { title: 'names a single winner', scores: [1, 5], heading: 'Alice wins with 1 stroke' },
      { title: 'shares the win when players tie', scores: [3, 3], heading: 'Alice and Bob tie on 3 strokes' },
    ]) {
      test(title, async ({ page, createGameViaApi, joinGameViaApi, submitScoreViaApi, completeGameViaApi }) => {
        const host = await createGameViaApi('Alice');
        const guest = await joinGameViaApi(host.gameCode, 'Bob');
        await submitScoreViaApi(host.gameCode, host.playerId, 1, scores[0]);
        await submitScoreViaApi(host.gameCode, guest.playerId, 1, scores[1]);
        await completeGameViaApi(host.gameCode, host.playerId);

        await page.goto('/');
        await storeSession(page, host);
        await page.goto('/game');

        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        await expect(page.getByRole('list', { name: 'Podium' }).getByRole('listitem')).toHaveCount(2);
      });
    }

    test('a finished round has no actions left, even from an old link', async ({ page, createGameViaApi, completeGameViaApi }) => {
      const host = await createGameViaApi('TestHost');
      await completeGameViaApi(host.gameCode, host.playerId);
      await page.goto('/');
      await storeSession(page, host);

      for (const path of ['/game', '/submit-score', '/randomise', `/game/${host.gameCode}/host`]) {
        await page.goto(path);
        await expect(page.getByText('That’s your round')).toBeVisible();
        await expect(page.getByText('TestHost')).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByRole('navigation', { name: 'Round actions' })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /Invite|Log your sips|Finish/ })).toHaveCount(0);
      }
      await page.getByRole('link', { name: 'Host another round' }).click();
      await expect(page).toHaveURL('/play?mode=host');
    });
  });

  test.describe('Blocked Actions', () => {
    test('joining completed game shows error', async ({ page, createGameViaApi, completeGameViaApi }) => {
      const hostSession = await createGameViaApi('TestHost');
      await completeGameViaApi(hostSession.gameCode, hostSession.playerId);

      await page.goto('/play?mode=join');
      await page.locator('#join-name').fill('LateJoiner');
      await page.locator('#game-code').fill(hostSession.gameCode);
      await page.getByRole('button', { name: 'Join the round' }).click();

      await expect(page.getByText('This round has finished.')).toBeVisible();
    });
  });

  test.describe('Host Indicator', () => {
    test('the host is marked on leaderboard', async ({ page, createGameViaApi, joinGameViaApi }) => {
      const hostSession = await createGameViaApi('HostPlayer');
      const guest = await joinGameViaApi(hostSession.gameCode, 'RegularPlayer');

      await page.goto('/play');
      await storeSession(page, guest);

      await page.goto('/game');

      const leaderboard = page.getByRole('list', { name: 'Leaderboard' });
      await expect(leaderboard.getByRole('button', { name: /HostPlayer Host/ })).toBeVisible();
      await expect(leaderboard.getByRole('button', { name: /RegularPlayer You/ })).toBeVisible();
    });
  });
});
