"use client";

import { capabilities } from "@/lib/capabilities";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HostControls } from "@/components/HostControls";
import { useGameStream } from "@/hooks/useGameStream";
import type { GameEvent, GameState, PubLocation } from "@/lib/types";

type Props = {
  playerId: string;
  initialGame: GameState;
  events: GameEvent[];
  pubs: PubLocation[];
};

export default function HostPanel({
  playerId,
  initialGame,
  events,
  pubs,
}: Props) {
  const router = useRouter();
  const [game, setGame] = useState(initialGame);
  const { activeEvent, gameCode, holes: course } = game;
  useGameStream({
    gameCode,
    onGameStateUpdate: setGame,
    enabled: game.status === "ACTIVE",
  });

  if (!capabilities(game, playerId).canEditCourse)
    return <Link href="/game">Back to Leaderboard</Link>;

  return (
    <main className="page-container flex min-h-full flex-col gap-5 py-6">
      <div>
        <Link href="/game" className="round-back">
          ← Back to Leaderboard
        </Link>
      </div>

      <HostControls
        actions={capabilities(game, playerId)}
        gameCode={gameCode}
        events={events}
        activeEvent={activeEvent}
        course={course}
        pubs={pubs}
        onChange={setGame}
        onComplete={() => router.push("/game")}
      />
    </main>
  );
}
