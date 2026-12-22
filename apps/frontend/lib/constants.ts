import { drinkTrackLabel } from "./roundLanguage";

/** Joins names into a natural "A, B, or C" phrase. */
function orList(names: string[]): string {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} or ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, or ${names[names.length - 1]}`;
}

/**
 * Use the drink tracks defined by the host for this course.
 */
export function drinkTrackRule(trackNames: string[]): string {
  const keys = trackNames
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

  const names = keys.map((key) => drinkTrackLabel(key, keys));
  if (names.length === 0) {
    return "Pick your drink track at the start. No switching mid-round.";
  }
  if (names.length === 1) {
    return `Everyone plays ${names[0]}. One drink track, no switching mid-round.`;
  }
  return `Pick ${orList(names)} at the start. No switching mid-round.`;
}

/** The rules for a course, with the track rule named after that course's tracks. */
export function buildRules(
  trackNames: string[] = [],
  wildcardsDisabled = false,
): string[] {
  return [
    "Finish your drink in as few sips as possible. Your score = your sips.",
    drinkTrackRule(trackNames),
    ...(wildcardsDisabled
      ? []
      : [
          "Use Wildcard once per round for a surprise on your next unplayed hole.",
        ]),
    "The lowest total score wins the round.",
  ];
}

/** Generic rules, used before a course has loaded. */
export const RULES = buildRules();

/** The rules page, showing the default course everyone can read about. */
export const RULES_HREF = "/how-to-play";

/** Game rules use the current course instead of the public default course. */
export const GAME_RULES_HREF = "/game/rules";
