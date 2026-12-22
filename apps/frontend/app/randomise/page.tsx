import { getServerRoundConfig } from "@/lib/api";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerGameSession } from "@/lib/serverGameSession";
import { WildcardDraw } from "@/components/WildcardDraw";

export default async function RandomisePage() {
  const [{ game, playerId }, config] = await Promise.all([
    getServerGameSession(),
    getServerRoundConfig(),
  ]);
  const player = game.players.find((candidate) => candidate.id === playerId);
  if (!player || game.wildcardsDisabled) redirect("/game");
  return (
    <main className="club-page">
      <div className="club-entry">
        <Link href="/game" className="round-back">
          ← Back to Leaderboard
        </Link>
        <h1 className="round-title text-center">Wildcard</h1>
        <WildcardDraw
          options={config?.wildcards}
          player={player}
          gameCode={game.gameCode}
          completed={game.status === "COMPLETED"}
        />
      </div>
    </main>
  );
}
