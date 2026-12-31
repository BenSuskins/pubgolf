import type { Player } from "./types";

// The backend returns null for holes that have not been played; 0 is a real score.
export function hasPlayedHole(score: number | null): boolean {
  return score !== null;
}

export function formatParRelative(parRelative: number): string {
  if (parRelative === 0) return "E";
  return parRelative > 0 ? `+${parRelative}` : `−${Math.abs(parRelative)}`;
}

export function parDifference(difference: number): string {
  if (difference === 0) return "Right on par";
  return Math.abs(difference) + (difference < 0 ? " under par" : " over par");
}

export const strokes = (count: number) =>
  `${count} ${count === 1 ? "stroke" : "strokes"}`;

/** Joins names into a natural "A, B and C" phrase. */
export function nameList(names: string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The headline for a finished round, from the players who logged a hole. */
export function resultSummary(
  players: Pick<Player, "name" | "rank" | "totalScore">[],
): string {
  if (!players.length) return "Nobody logged a hole this time";
  const best = Math.min(...players.map((player) => player.rank));
  const winners = players.filter((player) => player.rank === best);
  const names = nameList(winners.map((winner) => winner.name));
  const total = strokes(winners[0].totalScore);
  return winners.length === 1
    ? `${names} wins with ${total}`
    : `${names} tie on ${total}`;
}
