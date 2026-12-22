"use client";

import { useState } from "react";
import {
  activateCustomEvent,
  activateEvent,
  completeGame,
  endEvent,
  setHoles,
} from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type {
  GameEvent,
  GameState,
  PlayerCapabilities,
  RouteHole,
} from "@/lib/types";

interface UseHostActionsOptions {
  actions: PlayerCapabilities;
  gameCode: string;
  onChange: (state: GameState) => void;
  onComplete: (state: GameState) => void;
}

type HostRequest = (playerId: string) => Promise<GameState>;

interface TrackedRequest {
  request: HostRequest;
  /** Shown when the failure carries no message of its own. */
  fallback: string;
  onPending: (pending: boolean) => void;
  onSuccess: (state: GameState) => void;
}

/** Sends requests as the current player, and does nothing once they have left the round. */
function useHostRequests(gameCode: string) {
  const { getPlayerId } = useLocalStorage();
  const [error, setError] = useState("");

  const currentPlayer = () => (gameCode ? getPlayerId() : null);

  const sendTracked = async ({
    request,
    fallback,
    onPending,
    onSuccess,
  }: TrackedRequest) => {
    const playerId = currentPlayer();
    if (!playerId) return;

    setError("");
    onPending(true);
    try {
      onSuccess(await request(playerId));
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      onPending(false);
    }
  };

  return { error, clearError: () => setError(""), currentPlayer, sendTracked };
}

type HostRequests = ReturnType<typeof useHostRequests>;

function useTrackedActions({
  actions,
  gameCode,
  requests: { error, sendTracked },
  onChange,
  onComplete,
}: UseHostActionsOptions & { requests: HostRequests }) {
  const [activatingEventId, setActivatingEventId] = useState<string | null>(
    null,
  );
  const [endingEvent, setEndingEvent] = useState(false);
  const [completing, setCompleting] = useState(false);

  const activate = async (event: GameEvent, onStarted: () => void) => {
    if (!actions.canTriggerEvent) return;
    await sendTracked({
      request: (playerId) => activateEvent(gameCode, event.id, playerId),
      fallback: "Couldn't start the event. Try again.",
      onPending: (pending) => {
        setActivatingEventId(pending ? event.id : null);
        if (pending) onStarted();
      },
      onSuccess: onChange,
    });
  };

  const endActiveEvent = () =>
    sendTracked({
      request: (playerId) => endEvent(gameCode, playerId),
      fallback: "Couldn't end the event. Try again.",
      onPending: setEndingEvent,
      onSuccess: onChange,
    });

  const complete = (onEnded: () => void) =>
    sendTracked({
      request: (playerId) => completeGame(gameCode, playerId),
      fallback: "Couldn't end the round. Try again.",
      onPending: setCompleting,
      onSuccess: (state) => {
        onEnded();
        onComplete(state);
      },
    });

  return {
    error,
    activatingEventId,
    endingEvent,
    completing,
    activate,
    endActiveEvent,
    complete,
  };
}

/** The changes a host can make to a round, with their progress and last error. */
export function useHostActions(options: UseHostActionsOptions) {
  const { gameCode, onChange } = options;
  const requests = useHostRequests(gameCode);
  const { clearError, currentPlayer } = requests;
  const tracked = useTrackedActions({ ...options, requests });

  // These two reject on failure, because their forms show the message themselves.
  const activateCustom = async (title: string, description: string) => {
    const playerId = currentPlayer();
    if (!playerId) return;
    clearError();
    onChange(await activateCustomEvent(gameCode, title, description, playerId));
  };

  const saveCourse = async (holes: RouteHole[]) => {
    const playerId = currentPlayer();
    if (playerId) onChange(await setHoles(gameCode, playerId, holes));
  };

  return { ...tracked, activateCustom, saveCourse };
}
