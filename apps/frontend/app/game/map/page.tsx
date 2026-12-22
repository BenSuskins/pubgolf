import { getSessionWithRoute } from "@/lib/serverGameSession";
import RouteMap from "./RouteMap";

export default async function MapPage() {
  const { game, route } = await getSessionWithRoute();
  return <RouteMap key={game.gameId} initialRoute={route} />;
}
