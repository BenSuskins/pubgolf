import { useCallback, useRef, useState } from "react";
import { useEventNotification } from "@/hooks/useEventNotification";
import { useGameStream } from "@/hooks/useGameStream";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useRefreshOnWake } from "@/hooks/useRefreshOnWake";
import { useSavedScore, type RefreshError } from "@/hooks/useSavedScore";
import type { GameState, PenaltyType } from "@/lib/types";

function roundWarning(
  refreshError: RefreshError,
  isRetrying: boolean,
  connectionError: string | null,
): string | null {
  if (refreshError === "save") {
    return isRetrying
      ? "Score saved. Refreshing the leaderboard…"
      : "Score saved. Refresh the leaderboard before scoring again.";
  }
  if (connectionError) return connectionError;
  return refreshError
    ? "Couldn’t refresh scores. Showing the last update."
    : null;
}

/** Another tab may have joined a different round since this one opened. */
function useSessionCheck(gameCode: string, playerId: string) {
  const { getGameCode, getPlayerId } = useLocalStorage();
  return useCallback(
    () =>
      getPlayerId() === playerId &&
      getGameCode()?.toLowerCase() === gameCode.toLowerCase(),
    [gameCode, playerId, getGameCode, getPlayerId],
  );
}

/** The round as this player sees it, kept current by the stream, wake-ups and saves. */
export function useLiveRound(
  initialGame: GameState,
  playerId: string,
  isScoring: boolean,
) {
  const [game, setGame] = useState(initialGame);
  const latestGame = useRef(initialGame);
  const { gameCode } = game;
  const isCompleted = game.status === "COMPLETED";
  const [showCelebration, setShowCelebration] = useState(isCompleted);
  const eventNotification = useEventNotification();
  const { announce } = eventNotification;

  const isCurrentSession = useSessionCheck(gameCode, playerId);
  const { refreshError, setRefreshError, isRetrying, settle, save, retry } =
    useSavedScore({ gameCode, playerId, latestGame, isCurrentSession });

  const update = useCallback(
    (state: GameState) => {
      latestGame.current = state;
      setGame(state);
      announce(state);
      if (state.status === "COMPLETED") setShowCelebration(true);
      settle(state);
    },
    [announce, settle],
  );

  const { connectionError } = useGameStream({
    gameCode,
    onGameStateUpdate: update,
    enabled: !isCompleted,
  });

  const reportMissedRefresh = useCallback(
    () => setRefreshError((error) => error ?? "wake"),
    [setRefreshError],
  );
  useRefreshOnWake({
    gameCode,
    latestGame,
    isCurrentSession,
    paused: isCompleted || isScoring,
    onSnapshot: update,
    onFailure: reportMissedRefresh,
  });

  return {
    game,
    isCompleted,
    update,
    warning: roundWarning(refreshError, isRetrying, connectionError),
    needsScoreRefresh: refreshError === "save",
    isRetrying,
    retry: () => retry(update),
    saveScore: (hole: number, score: number, penalty: PenaltyType | null) =>
      save(hole, score, penalty, update),
    showCelebration,
    dismissCelebration: () => setShowCelebration(false),
    eventNotification,
  };
}
