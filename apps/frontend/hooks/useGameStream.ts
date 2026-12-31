"use client";

import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/types";
import { API_BASE_URL, gamePath } from "@/lib/apiLocation";

interface UseGameStreamOptions {
  gameCode: string | null;
  onGameStateUpdate: (state: GameState) => void;
  enabled?: boolean;
}

export function useGameStream({
  gameCode,
  onGameStateUpdate,
  enabled = true,
}: UseGameStreamOptions) {
  const [disconnectedGame, setDisconnectedGame] = useState<string | null>(null);
  const updateRef = useRef(onGameStateUpdate);

  useEffect(() => {
    updateRef.current = onGameStateUpdate;
  }, [onGameStateUpdate]);

  useEffect(() => {
    if (!gameCode || !enabled) return;

    let disposed = false;
    const stream = new EventSource(
      `${API_BASE_URL}${gamePath(gameCode.toLowerCase(), "/stream")}`,
    );
    stream.onopen = () => {
      if (disposed) return;
      setDisconnectedGame(null);
    };
    stream.onerror = () => {
      if (!disposed) setDisconnectedGame(gameCode);
    };
    const receiveSnapshot = (event: Event) => {
      if (disposed) return;
      try {
        const state = JSON.parse(
          (event as MessageEvent<string>).data,
        ) as GameState;
        updateRef.current(state);
      } catch (error) {
        console.error("Failed to parse game state:", error);
      }
    };
    stream.addEventListener("game-state", receiveSnapshot);

    return () => {
      disposed = true;
      stream.removeEventListener("game-state", receiveSnapshot);
      stream.close();
    };
  }, [gameCode, enabled]);

  return {
    connectionError:
      enabled && gameCode && disconnectedGame === gameCode
        ? "We’ve lost connection. These scores may be out of date."
        : null,
  };
}
