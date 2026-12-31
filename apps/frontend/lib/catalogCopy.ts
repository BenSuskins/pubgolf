import type { GameEvent } from "./types";

// The backend catalog is part of the public API and is saved with old rounds, so its
// wording is translated here rather than changed. See docs/BRAND-VOICE.md.
const presetEvents: Record<string, Pick<GameEvent, "title" | "description">> = {
  "photo-op": {
    title: "Photo op",
    description: "Everyone gets in a group photo here.",
  },
  "speed-round": {
    title: "Speed round",
    description: "Finish your drink within 2 minutes.",
  },
  halftime: { title: "Halftime", description: "Take a 5-minute break." },
  "last-orders": {
    title: "Last orders",
    description: "Final call before the next pub.",
  },
  "club-swap": {
    title: "Club swap",
    description: "Drink with your other hand. Caught out? Add 1 stroke.",
  },
  "stranger-danger": {
    title: "Stranger danger",
    description: "Get a stranger to buy you a drink. Take off 2 strokes.",
  },
};

/** A preset event in the app's own words. A host's own event keeps theirs. */
export function eventCopy<Event extends GameEvent>(event: Event): Event {
  return { ...event, ...presetEvents[event.id] };
}

const wildcardLabels: Record<string, string> = {
  "Double Drink": "Double drink",
  "Half Score": "Half score",
  "Double Score": "Double score",
  "Free Choice": "Free choice",
};

/** Cards that change the score or the round, rather than swapping the drink. */
export const isTwist = (outcome: string) => outcome in wildcardLabels;
export const wildcardLabel = (outcome: string) =>
  wildcardLabels[outcome] ?? outcome;
