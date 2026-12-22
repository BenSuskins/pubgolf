import type { RouteHole } from "./types";

// docs/GLOSSARY.md. Keep gameCode, randomise and drink keys intact on the wire.
export const roundLabels = {
  gameCode: "Game code",
  invite: "Invite players",
  menu: "Round menu",
  route: "Pub route",
  course: "Course",
  wildcard: "Draw wildcard",
  result: "My wildcard",
  score: "Log your sips",
};

// Never merge a legacy default with a host's own "Track A" or "Track B".
export function drinkTrackLabel(key: string, keys: string[]) {
  const label = key.replace(/^Route ([AB])$/, "Track $1");
  return keys.some(
    (other) => other.trim().toLowerCase() === label.toLowerCase(),
  )
    ? key
    : label;
}

// Group only the default badges. A host's named track always keeps its own row.
export function compactDrinkChoices(hole: RouteHole) {
  const keys = Object.keys(hole.drinks);
  const rows: { track: string; drink: string; badges: string[] }[] = [];
  for (const key of keys) {
    const track = drinkTrackLabel(key, keys);
    const drink = hole.drinks[key];
    const badge = track !== key ? track.slice(-1) : null;
    const shared =
      badge && rows.find((row) => row.badges.length && row.drink === drink);
    if (shared) shared.badges.push(badge);
    else rows.push({ track, drink, badges: badge ? [badge] : [] });
  }
  return rows;
}
