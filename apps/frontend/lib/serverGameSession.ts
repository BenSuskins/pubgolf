import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getServerGameState, getServerRoute, ApiError } from './api';

export async function getServerGameSession() {
  const store = await cookies();
  const gameCode = store.get('gameCode')?.value;
  const playerId = store.get('playerId')?.value;
  if (!gameCode || !playerId) redirect('/play');

  try {
    const game = await getServerGameState(gameCode);
    if (!game.players.some((player) => player.id === playerId)) redirect('/play');
    return { gameCode, playerId, game };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) redirect('/play');
    throw error;
  }
}

export async function getSessionWithRoute() {
  const code = (await cookies()).get('gameCode')?.value;
  if (!code) redirect('/play');
  const [session, route] = await Promise.all([
    getServerGameSession(),
    getServerRoute(code).catch(() => null),
  ]);
  return { ...session, route };
}
