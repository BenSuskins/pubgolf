import { test as base, Page } from '@playwright/test';

const API_URL = process.env.BACKEND_URL ?? 'http://localhost:8080';

export interface GameSession {
  gameCode: string;
  gameId: string;
  playerId: string;
  playerName: string;
}

export async function storeSession(page: Page, session: Pick<GameSession, 'gameCode' | 'playerId'>) {
  await page.evaluate((stored) => {
    document.cookie = `gameCode=${encodeURIComponent(stored.gameCode)}; Path=/; SameSite=Lax`;
    document.cookie = `playerId=${encodeURIComponent(stored.playerId)}; Path=/; SameSite=Lax`;
  }, session);
}

interface GameState {
  gameId: string;
  gameCode: string;
  status: 'ACTIVE' | 'COMPLETED';
  hostPlayerId: string | null;
  players: Array<{
    id: string;
    name: string;
    scores: number[];
    totalScore: number;
  }>;
}

interface TestFixtures {
  createGameViaApi: (hostName: string) => Promise<GameSession>;
  joinGameViaApi: (gameCode: string, playerName: string) => Promise<GameSession>;
  submitScoreViaApi: (gameCode: string, playerId: string, hole: number, score: number) => Promise<void>;
  completeGameViaApi: (gameCode: string, playerId: string) => Promise<GameState>;
  authenticatedPage: Page;
}

export const test = base.extend<TestFixtures>({
  createGameViaApi: async ({}, use) => {
    const createGame = async (hostName: string): Promise<GameSession> => {
      const response = await fetch(`${API_URL}/api/v1/games`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ host: hostName }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create game: ${response.status}`);
      }

      const data = await response.json();
      return {
        gameCode: data.gameCode,
        gameId: data.gameId,
        playerId: data.playerId,
        playerName: data.playerName,
      };
    };

    await use(createGame);
  },

  joinGameViaApi: async ({}, use) => {
    const joinGame = async (gameCode: string, playerName: string): Promise<GameSession> => {
      const response = await fetch(`${API_URL}/api/v1/games/${gameCode}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName }),
      });

      if (!response.ok) {
        throw new Error(`Failed to join game: ${response.status}`);
      }

      const data = await response.json();
      return {
        gameCode: data.gameCode,
        gameId: data.gameId,
        playerId: data.playerId,
        playerName: data.playerName,
      };
    };

    await use(joinGame);
  },

  submitScoreViaApi: async ({}, use) => {
    const submitScore = async (
      gameCode: string,
      playerId: string,
      hole: number,
      score: number
    ): Promise<void> => {
      const response = await fetch(
        `${API_URL}/api/v1/games/${gameCode}/scores`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'PubGolf-Player-Id': playerId },
          body: JSON.stringify({ hole, score }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to submit score: ${response.status}`);
      }
    };

    await use(submitScore);
  },

  completeGameViaApi: async ({}, use) => {
    const completeGame = async (
      gameCode: string,
      playerId: string
    ): Promise<GameState> => {
      const response = await fetch(
        `${API_URL}/api/v1/games/${gameCode}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'PubGolf-Player-Id': playerId },
          body: JSON.stringify({ status: 'COMPLETED' }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to complete game: ${response.status}`);
      }

      return response.json();
    };

    await use(completeGame);
  },

  authenticatedPage: async ({ page, createGameViaApi }, use) => {
    const session = await createGameViaApi('TestPlayer');

    await page.goto('/');
    await storeSession(page, session);

    await use(page);
  },
});

export { expect } from '@playwright/test';

export async function saveTestRoute({ gameCode, playerId }: GameSession, prefix = "Pub", latitude = 51.51) {
  const pubs = Array.from({ length: 9 }, (_, index) => ({
    name: prefix + ' ' + (index + 1), latitude: latitude + index * 0.001, longitude: -0.09,
  }));
  const response = await fetch(`${API_URL}/api/v1/games/${gameCode}/pubs`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'PubGolf-Player-Id': playerId },
    body: JSON.stringify({ pubs }),
  });
  if (!response.ok) throw new Error(`Failed to set pubs: ${response.status}`);
}
