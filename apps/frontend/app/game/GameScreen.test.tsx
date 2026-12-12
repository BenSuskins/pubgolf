import { expect, mock, test } from 'bun:test';
import { act, render, screen } from '@testing-library/react';
import type { GameState } from '@/lib/types';

const getGameState = mock(async (): Promise<GameState> => { throw new Error('offline'); });
let publish: (state: GameState) => void;
mock.module('next/link', () => ({
  default: ({ href, children }: React.PropsWithChildren<{ href: string }>) => <a href={href}>{children}</a>,
}));
// Keep the foreground session independent of other suites' storage mocks.
const session = { getGameCode: () => 'abc123', getPlayerId: () => 'a' };
mock.module('@/hooks/useLocalStorage', () => ({ useLocalStorage: () => session }));
mock.module('@/lib/api', () => ({ getGameState, submitScore: mock(), getRoute: async () => ({ pubs: [] }) }));
mock.module('@/hooks/useGameStream', () => ({
  useGameStream: ({ onGameStateUpdate }: { onGameStateUpdate: typeof publish }) => {
    publish = onGameStateUpdate;
    return { connectionError: null };
  },
}));
const { default: GameScreen } = await import('./GameScreen');

async function openLeaderboard() {
  getGameState.mockClear();
  const game: GameState = {
    gameId: '1', gameCode: 'ABC123', status: 'ACTIVE', hostPlayerId: 'a',
    activeEvent: null, holes: [], players: [{
      id: 'a', name: 'Alice', rank: 1, currentHole: 2, holesPlayed: 1, scores: [0],
      totalScore: 0, parRelative: -3, randomise: null, penalties: [],
    }],
  };
  await act(async () => { render(<GameScreen initialGame={game} playerId="a" />); });
  return game;
}

test('keeps the server leaderboard visible when a wake-up refresh fails', async () => {
  await openLeaderboard();
  expect(getGameState).not.toHaveBeenCalled();
  await act(async () => {
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(getGameState).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/Showing the last update/)).toBeVisible();
  expect(screen.getByText('Alice')).toBeVisible();
});

test('a late wake-up response cannot replace newer live standings', async () => {
  const game = await openLeaderboard();
  const refresh = Promise.withResolvers<GameState>();
  getGameState.mockReturnValueOnce(refresh.promise);
  await act(async () => {
    window.dispatchEvent(new Event('focus'));
    publish({ ...game, players: [{ ...game.players[0], currentHole: 3 }] });
    refresh.resolve(game);
  });
  expect(getGameState).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/Hole 3 of 9/)).toBeVisible();
});
