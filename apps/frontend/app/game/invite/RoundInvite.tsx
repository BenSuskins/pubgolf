"use client";

import { useState } from "react";
import Link from "next/link";
import { useGameStream } from "@/hooks/useGameStream";
import { InviteTicket } from "@/components/InviteTicket";
import { PlayerChips } from "@/components/PlayerChips";
import { MapIcon } from "@/components/icons";
import { MenuItem, MenuList } from "@/components/ui/MenuList";
import type { GameState } from "@/lib/types";

function arrivals(count: number) {
  return count === 1 ? "1 mate is in" : count + " mates are in";
}

export function RoundInvite({ initialGame }: { initialGame: GameState }) {
  const [game, setGame] = useState(initialGame);
  const guests = game.players.filter(
    (player) => player.id !== game.hostPlayerId,
  );
  const active = game.status === "ACTIVE";
  const { connectionError } = useGameStream({
    gameCode: game.gameCode,
    onGameStateUpdate: setGame,
    enabled: active,
  });

  return (
    <main className="club-page">
      <div className="club-entry">
        <div className="pt-6 text-center">
          <h1 className="font-display text-4xl">Your round is ready</h1>
          {active && <p className="mt-1 text-lg">Get your mates in.</p>}
        </div>
        {active && <InviteTicket gameCode={game.gameCode} />}
        {guests.length > 0 && (
          <PlayerChips title={arrivals(guests.length)} players={guests} />
        )}
        {active && (
          <MenuList>
            <MenuItem
              icon={<MapIcon />}
              title="Add your pubs"
              detail="Optional. Puts all nine stops on a map."
              href="/game/route"
            />
          </MenuList>
        )}
        <Link href="/game" className="btn-quiet" replace>
          Go to the round
        </Link>
        {connectionError && (
          <p role="status" className="notice">
            We’ve lost connection, so new players may not show yet.
          </p>
        )}
      </div>
    </main>
  );
}
