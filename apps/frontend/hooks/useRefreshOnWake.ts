import { useEffect, type RefObject } from "react";
import { getGameState } from "@/lib/api";
import type { GameState } from "@/lib/types";

interface UseRefreshOnWakeOptions {
  gameCode: string;
  latestGame: RefObject<GameState>;
  isCurrentSession: () => boolean;
  /** While true the round is left alone - e.g. a score is being entered. */
  paused: boolean;
  onSnapshot: (state: GameState) => void;
  onFailure: () => void;
}

/** Each stream starts with a snapshot. A sleeping phone can silently miss updates. */
export function useRefreshOnWake({
  gameCode,
  latestGame,
  isCurrentSession,
  paused,
  onSnapshot,
  onFailure,
}: UseRefreshOnWakeOptions) {
  useEffect(() => {
    let pending = false;
    let disposed = false;

    const refresh = async () => {
      pending = true;
      const before = latestGame.current;
      const isStale = () => disposed || before !== latestGame.current;
      try {
        const state = await getGameState(gameCode);
        if (!isStale()) onSnapshot(state);
      } catch {
        if (!isStale()) onFailure();
      } finally {
        pending = false;
      }
    };

    const refreshIfVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (!isCurrentSession()) {
        window.location.reload();
        return;
      }
      if (!paused && !pending) void refresh();
    };

    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [gameCode, latestGame, isCurrentSession, paused, onSnapshot, onFailure]);
}
