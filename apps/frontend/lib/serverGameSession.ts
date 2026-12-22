import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getServerGameState, getServerRoute, ApiError } from "./api";

export async function readGameSession() {
  const store = await cookies();
  const gameCode = store.get("gameCode")?.value;
  const playerId = store.get("playerId")?.value;
  if (!gameCode || !playerId) redirect("/play");

  // Catch only the API read. Redirects for missing or invalid sessions must propagate.
  let game;
  try {
    game = await getServerGameState(gameCode);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) redirect("/play");
      if (error.status < 500 && error.status !== 408 && error.status !== 429)
        throw error;
    }
    return { game: null, error };
  }
  if (!game.players.some((player) => player.id === playerId)) redirect("/play");
  return { gameCode, playerId, game };
}

export async function getServerGameSession() {
  const session = await readGameSession();
  if (!session.game) throw session.error;
  return session;
}

export async function getSessionWithRoute() {
  const code = (await cookies()).get("gameCode")?.value;
  if (!code) redirect("/play");
  const [session, route] = await Promise.all([
    getServerGameSession(),
    getServerRoute(code).catch(() => null),
  ]);
  return { ...session, route };
}
