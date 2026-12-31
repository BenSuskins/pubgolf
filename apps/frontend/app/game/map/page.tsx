import { getSessionWithRoute } from "@/lib/serverGameSession";
import RouteMap from "./RouteMap";

export default async function MapPage() {
  const { game, playerId, route } = await getSessionWithRoute();
  return (
    <RouteMap
      key={game.gameId}
      game={game}
      playerId={playerId}
      initialRoute={route}
    />
  );
}
