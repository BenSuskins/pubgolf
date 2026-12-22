import { capabilities } from "@/lib/capabilities";
import { redirect } from "next/navigation";
import { getSessionWithRoute } from "@/lib/serverGameSession";
import RouteBuilder from "./RouteBuilder";

export default async function RouteBuilderPage() {
  const { game, playerId, route } = await getSessionWithRoute();
  if (!capabilities(game, playerId).canEditCourse) redirect("/game");
  if (!route)
    return (
      <main className="page-container py-6">
        <h1 className="round-title">Pub route</h1>
        <a href="/game/route">Reload the route before editing</a>
      </main>
    );
  const pubs = route.pubs.map(({ name, latitude, longitude }) => ({
    name,
    latitude,
    longitude,
  }));
  return <RouteBuilder key={game.gameId} initialPubs={pubs} />;
}
