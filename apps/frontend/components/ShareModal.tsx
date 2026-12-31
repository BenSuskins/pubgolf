"use client";

import { roundLabels } from "@/lib/roundLanguage";
import type { Player } from "@/lib/types";
import { InviteTicket } from "./InviteTicket";
import { PlayerChips } from "./PlayerChips";
import { BottomSheet } from "./ui/BottomSheet";

interface ShareModalProps {
  gameCode: string;
  players: Player[];
  onClose: () => void;
}

export function ShareModal({ gameCode, players, onClose }: ShareModalProps) {
  const count = players.length === 1 ? "1 player" : players.length + " players";
  return (
    <BottomSheet title={roundLabels.invite} onClose={onClose}>
      <div className="stack">
        <InviteTicket gameCode={gameCode} />
        <PlayerChips title={count + " in this round"} players={players} />
      </div>
    </BottomSheet>
  );
}
