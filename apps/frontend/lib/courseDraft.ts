import type { RouteHole } from "./types";

export const MIN_PAR = 1;
export const MAX_PAR = 10;
export const MAX_TRACKS = 4;
export const MAX_TRACK_NAME_LENGTH = 40;
export const MAX_DRINK_LENGTH = 100;

// Editing keeps track names in a list and drinks in a parallel matrix so a track
// can be renamed without losing its column, which a Record<name, drink> would.
export interface DraftHole {
  hole: number;
  par: number;
  drinks: string[];
}

export interface Draft {
  trackNames: string[];
  holes: DraftHole[];
}

export function toDraft(holes: RouteHole[]): Draft {
  const trackNames = Object.keys(holes[0]?.drinks ?? {});
  return {
    trackNames,
    holes: holes.map((hole) => ({
      hole: hole.hole,
      par: hole.par,
      drinks: trackNames.map((name) => hole.drinks[name] ?? ""),
    })),
  };
}

export function toRouteHoles(draft: Draft): RouteHole[] {
  return draft.holes.map((hole) => ({
    hole: hole.hole,
    par: hole.par,
    drinks: Object.fromEntries(
      draft.trackNames.map((name, index) => [
        name.trim(),
        hole.drinks[index].trim(),
      ]),
    ),
  }));
}

// Mirrors the backend's InvalidCourseFailure rules so the host sees the problem
// before a round trip.
export function courseProblem(draft: Draft): string | null {
  const names = draft.trackNames.map((name) => name.trim());
  if (names.length === 0) {
    return "Add at least one track";
  }
  if (names.some((name) => name.length === 0)) {
    return "Every track needs a name";
  }
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
    return "Track names must be unique";
  }
  for (const hole of draft.holes) {
    if (hole.par < MIN_PAR || hole.par > MAX_PAR) {
      return `Par for hole ${hole.hole} must be between ${MIN_PAR} and ${MAX_PAR}`;
    }
    if (hole.drinks.some((drink) => drink.trim().length === 0)) {
      return `Every track needs a drink for hole ${hole.hole}`;
    }
  }
  return null;
}

export function renameTrack(draft: Draft, index: number, name: string): Draft {
  return {
    ...draft,
    trackNames: draft.trackNames.map((existing, i) =>
      i === index ? name : existing,
    ),
  };
}

export function addTrack(draft: Draft, name: string, drinks: string[]): Draft {
  return {
    trackNames: [...draft.trackNames, name],
    holes: draft.holes.map((hole, index) => ({
      ...hole,
      drinks: [...hole.drinks, drinks[index] ?? ""],
    })),
  };
}

export function removeTrack(draft: Draft, index: number): Draft {
  return {
    trackNames: draft.trackNames.filter((_, i) => i !== index),
    holes: draft.holes.map((hole) => ({
      ...hole,
      drinks: hole.drinks.filter((_, i) => i !== index),
    })),
  };
}

function changeHole(
  draft: Draft,
  index: number,
  change: (hole: DraftHole) => DraftHole,
): Draft {
  return {
    ...draft,
    holes: draft.holes.map((hole, i) => (i === index ? change(hole) : hole)),
  };
}

export function setPar(draft: Draft, holeIndex: number, par: number): Draft {
  const clamped = Math.min(MAX_PAR, Math.max(MIN_PAR, par));
  return changeHole(draft, holeIndex, (hole) => ({ ...hole, par: clamped }));
}

export function setDrink(
  draft: Draft,
  holeIndex: number,
  trackIndex: number,
  drink: string,
): Draft {
  return changeHole(draft, holeIndex, (hole) => ({
    ...hole,
    drinks: hole.drinks.map((existing, i) =>
      i === trackIndex ? drink : existing,
    ),
  }));
}
