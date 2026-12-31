import { capabilities } from "@/lib/capabilities";
import { redirect } from "next/navigation";
import { getSessionWithRoute } from "@/lib/serverGameSession";
import { BackToRound } from "@/components/BackLink";
import RouteBuilder from "./RouteBuilder";

export default async function RouteBuilderPage() {
  const { game, playerId, route } = await getSessionWithRoute();
  if (!capabilities(game, playerId).canEditCourse) redirect("/game");
  if (!route)
    return (
      <main className="editor-page">
        <BackToRound />
        <div>
          <h1 className="font-display">Edit the pub route</h1>
          <p>We couldn’t load your pubs, so there’s nothing to edit yet.</p>
        </div>
        <a className="btn-main btn-gradient" href="/game/route">
          Try again
        </a>
      </main>
    );
  const pubs = route.pubs.map(({ name, latitude, longitude }) => ({
    name,
    latitude,
    longitude,
  }));
  return <RouteBuilder key={game.gameId} initialPubs={pubs} />;
}
