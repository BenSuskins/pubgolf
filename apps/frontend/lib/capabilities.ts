import type { GameState, PlayerCapabilities } from "./types";

// Older snapshots can still arrive during a rolling backend deployment.
export function capabilities(
  game: GameState,
  playerId?: string,
): PlayerCapabilities {
  const player = game.players.find((candidate) => candidate.id === playerId);
  if (player?.capabilities) return player.capabilities;
  const active = !!player && game.status === "ACTIVE";
  const host = active && player.id === game.hostPlayerId;
  return {
    canSubmitScore: active,
    canDrawWildcard:
      active &&
      !game.wildcardsDisabled &&
      !player.randomise &&
      player.scores.some((score) => score == null),
    canInvitePlayers: active,
    canEditCourse: host,
    canTriggerEvent: host && !game.activeEvent,
    canEndRound: host,
  };
}
