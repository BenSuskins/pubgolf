import { useCallback, useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import { getGameState, submitScore } from "@/lib/api";
import type { GameState, PenaltyType } from "@/lib/types";

type ScoreCheck = (state: GameState) => boolean;

export type RefreshError = "wake" | "save" | null;

interface UseSavedScoreOptions {
  gameCode: string;
  playerId: string;
  latestGame: RefObject<GameState>;
  isCurrentSession: () => boolean;
}

function scoreCheck(
  playerId: string,
  hole: number,
  score: number,
  penalty: PenaltyType | null,
): ScoreCheck {
  return (state) => {
    const player = state.players.find((p) => p.id === playerId);
    const savedPenalty = player?.penalties.find((p) => p.hole === hole);
    return (
      player?.scores[hole - 1] === score &&
      (savedPenalty?.type ?? null) === penalty
    );
  };
}

/** The current round once it holds the saved score, or null when it does not yet. */
async function readCaughtUpGame(
  gameCode: string,
  latestGame: RefObject<GameState>,
  saved: ScoreCheck,
): Promise<GameState | null> {
  const before = latestGame.current;
  try {
    const state = await getGameState(gameCode);
    return before === latestGame.current && saved(state) ? state : null;
  } catch {
    // The score write succeeded. Only the leaderboard read can be retried.
    return null;
  }
}

/** Saves a score, then tracks whether the leaderboard has caught up with it. */
export function useSavedScore({
  gameCode,
  playerId,
  latestGame,
  isCurrentSession,
}: UseSavedScoreOptions) {
  const [refreshError, setRefreshError] = useState<RefreshError>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const pendingScore = useRef<ScoreCheck | null>(null);
  const retrying = useRef(false);

  const settle = useCallback((state: GameState) => {
    if (pendingScore.current && !pendingScore.current(state)) return;
    pendingScore.current = null;
    setRefreshError(null);
  }, []);

  async function readSavedScore(
    saved: ScoreCheck,
    onSnapshot: (state: GameState) => void,
  ) {
    const state = await readCaughtUpGame(gameCode, latestGame, saved);
    if (pendingScore.current !== saved || !isCurrentSession()) return;
    if (state) onSnapshot(state);
    else setRefreshError("save");
  }

  async function save(
    hole: number,
    score: number,
    penalty: PenaltyType | null,
    onSnapshot: (state: GameState) => void,
  ) {
    if (!isCurrentSession()) {
      throw new Error("You’ve switched rounds. Refresh before you save.");
    }
    await submitScore(gameCode, playerId, hole, score, penalty);
    toast("Hole " + hole + " saved", { position: "top-center" });

    // A stream update during the POST may belong to a different player.
    const saved = scoreCheck(playerId, hole, score, penalty);
    if (saved(latestGame.current)) return;
    pendingScore.current = saved;
    await readSavedScore(saved, onSnapshot);
  }

  async function retry(onSnapshot: (state: GameState) => void) {
    const saved = pendingScore.current;
    if (retrying.current || !saved) return;
    if (!isCurrentSession()) {
      window.location.reload();
      return;
    }
    retrying.current = true;
    setIsRetrying(true);
    try {
      await readSavedScore(saved, onSnapshot);
    } finally {
      retrying.current = false;
      setIsRetrying(false);
    }
  }

  return { refreshError, setRefreshError, isRetrying, settle, save, retry };
}
