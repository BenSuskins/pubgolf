import type { PenaltyOption, WheelOption } from "./api";
import type { GameEvent, GameState, RouteHole } from "./types";

export type ScoreLimits = { minScore: number; maxScore: number };
export type RoundConfig = ScoreLimits & {
  holes: RouteHole[];
  penalties: PenaltyOption[];
  wildcards: WheelOption[];
  events: GameEvent[];
};

export const defaultLimits = { minScore: -10, maxScore: 10 };

// Resolve against the latest snapshot. Never overwrite a custom course with defaults.
export function roundRules(
  config?: RoundConfig,
  game?: Pick<GameState, "holes" | "penaltiesDisabled" | "wildcardsDisabled">,
) {
  const holes = game?.holes ?? config?.holes ?? [];
  return {
    holes,
    tracks: Object.keys(holes[0]?.drinks ?? {}),
    limits: config
      ? { minScore: config.minScore, maxScore: config.maxScore }
      : defaultLimits,
    penalties: game?.penaltiesDisabled ? [] : config?.penalties,
    wildcards: game?.wildcardsDisabled ? [] : config?.wildcards,
    events: config?.events,
  };
}
