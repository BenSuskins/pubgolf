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
    return "Pick your drink track at the start and stick with it all round.";
  }
  if (names.length === 1) {
    return "Everyone plays the same drinks.";
  }
  return `Pick ${orList(names)} at the start and stick with it all round.`;
}

export const PROBLEM_HREF = "https://github.com/BenSuskins/pubgolf/issues";
