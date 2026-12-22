"use client";

import { roundRules, type RoundConfig } from "@/lib/roundRules";
import { capabilities } from "@/lib/capabilities";
import { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import { AnimatePresence } from "motion/react";
import {
  getGameState,
  getPenaltyOptions,
  getRoute,
  submitScore,
  type PenaltyOption,
} from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useSessionStorage } from "@/hooks/useSessionStorage";
import { useGameStream } from "@/hooks/useGameStream";
import { Scoring } from "@/components/Scoring";
import { Leaderboard } from "@/components/Leaderboard";
import { RoundNavigation } from "@/components/RoundNavigation";
import { CelebrationScreen } from "@/components/CelebrationScreen";
import { EventNotificationOverlay } from "@/components/EventNotificationOverlay";
import { EventBanner } from "@/components/EventBanner";
import { Player, GameState, PenaltyType, PubLocation } from "@/lib/types";

type Props = {
  initialGame: GameState;
  initialPubs?: PubLocation[];
  playerId: string;
  config?: RoundConfig;
};

export default function GameScreen({
  initialGame,
  playerId,
  initialPubs,
  config,
}: Props) {
  const [game, setGame] = useState(initialGame);
  const rules = roundRules(config, game);
  const [recoveredPenalties, setRecoveredPenalties] = useState<PenaltyOption[]>(
    [],
  );
  const [retryingScore, setRetryingScore] = useState(false);
  const [refreshError, setRefreshError] = useState<"wake" | "save" | null>(
    null,
  );
  const [showCelebration, setShowCelebration] = useState(
    initialGame.status === "COMPLETED",
  );
  const [showEventNotification, setShowEventNotification] = useState(false);
  const [pubs, setPubs] = useState<PubLocation[]>(initialPubs ?? []);
  const [selected, setSelected] = useState<number | null>(null);
  const previousEventIdRef = useRef<string | null>(null);
  const latestGame = useRef(initialGame);
  const pendingScore = useRef<((state: GameState) => boolean) | null>(null);
  const retrying = useRef(false);
  const { getGameCode, getPlayerId } = useLocalStorage();
  const {
    getLastSeenEventId,
    setLastSeenEventId,
    getQueuedEventId,
    setQueuedEventId,
  } = useSessionStorage();

  const { gameCode, players, status, hostPlayerId, activeEvent, holes } = game;
  const pars = holes.map((hole) => hole.par);
  const isCompleted = status === "COMPLETED";

  useEffect(() => {
    if (config || game.penaltiesDisabled) return;
    getPenaltyOptions()
      .then(({ penalties }) => setRecoveredPenalties(penalties))
      .catch(() => {});
  }, [config, game.penaltiesDisabled]);

  const handleGameStateUpdate = useCallback(
    (state: GameState) => {
      latestGame.current = state;
      setGame(state);

      const newEventId = state.activeEvent?.id ?? null;
      const prevEventId = previousEventIdRef.current;

      if (newEventId !== prevEventId) {
        if (newEventId && state.activeEvent) {
          const lastSeenId = getLastSeenEventId();
          if (lastSeenId !== newEventId) {
            setShowEventNotification(true);
          }
        } else if (prevEventId && !newEventId) {
          toast("Event ended", { position: "top-center" });
        }
      }

      const queuedEventId = getQueuedEventId();
      if (queuedEventId && state.activeEvent?.id === queuedEventId) {
        setShowEventNotification(true);
        setQueuedEventId(null);
      }

      previousEventIdRef.current = newEventId;

      if (state.status === "COMPLETED") {
        setShowCelebration(true);
      }
      if (!pendingScore.current || pendingScore.current(state)) {
        pendingScore.current = null;
        setRefreshError(null);
      }
    },
    [getLastSeenEventId, getQueuedEventId, setQueuedEventId],
  );

  const { connectionError } = useGameStream({
    gameCode,
    onGameStateUpdate: handleGameStateUpdate,
    enabled: !isCompleted,
  });
  const warning =
    refreshError === "save"
      ? retryingScore
        ? "Score saved. Refreshing the leaderboard…"
        : "Score saved. Refresh the leaderboard before scoring again."
      : (connectionError ??
        (refreshError
          ? "Couldn’t refresh scores. Showing the last update."
          : null));

  // Each stream starts with a snapshot. A sleeping phone can silently miss updates.
  useEffect(() => {
    let pending = false;
    let disposed = false;
    const refreshIfVisible = async () => {
      if (document.visibilityState !== "visible") return;
      if (
        getGameCode()?.toLowerCase() !== gameCode.toLowerCase() ||
        getPlayerId() !== playerId
      ) {
        window.location.reload();
        return;
      }
      if (isCompleted || selected !== null || pending) return;
      pending = true;
      const before = latestGame.current;
      try {
        const state = await getGameState(gameCode);
        if (!disposed && before === latestGame.current)
          handleGameStateUpdate(state);
      } catch {
        if (!disposed && before === latestGame.current)
          setRefreshError((error) => error ?? "wake");
      } finally {
        pending = false;
      }
    };
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [
    gameCode,
    playerId,
    getGameCode,
    getPlayerId,
    handleGameStateUpdate,
    isCompleted,
    selected,
  ]);

  useEffect(() => {
    if (initialPubs) return;

    const checkPubRoute = async () => {
      try {
        const routeData = await getRoute(gameCode);
        setPubs(routeData.pubs);
      } catch {
        setPubs([]);
      }
    };

    checkPubRoute();
  }, [gameCode, initialPubs]);

  const handleEventNotificationDismiss = useCallback(() => {
    setShowEventNotification(false);
    if (activeEvent) {
      setLastSeenEventId(activeEvent.id);
    }
  }, [activeEvent, setLastSeenEventId]);

  const currentPlayer = players.find((p) => p.id === playerId);

  const referencePlayer = currentPlayer ?? players[0];
  const currentHole = referencePlayer ? referencePlayer.currentHole : 1;

  const currentCourseHole =
    capabilities(game, playerId).canSubmitScore &&
    refreshError !== "save" &&
    currentPlayer
      ? holes[currentHole - 1]
      : null;

  async function saveScore(
    hole: number,
    score: number,
    penalty: PenaltyType | null,
  ) {
    if (!isCurrentSession()) {
      throw new Error("Round changed. Refresh before saving.");
    }
    await submitScore(gameCode, playerId, hole, score, penalty);
    toast("Hole " + hole + " saved", { position: "top-center" });

    // A stream update during the POST may belong to a different player.
    const saved = (state: GameState) => {
      const player = state.players.find((p) => p.id === playerId);
      return (
        player?.scores[hole - 1] === score &&
        (player.penalties.find((p) => p.hole === hole)?.type ?? null) ===
          penalty
      );
    };
    if (saved(latestGame.current)) return;
    pendingScore.current = saved;
    await readSavedScore(saved);
  }

  async function readSavedScore(saved: (state: GameState) => boolean) {
    const before = latestGame.current;
    try {
      const state = await getGameState(gameCode);
      if (pendingScore.current !== saved || !isCurrentSession()) return;
      if (before === latestGame.current && saved(state)) {
        handleGameStateUpdate(state);
        return;
      }
    } catch {
      // The score write succeeded. Only the leaderboard read can be retried.
    }
    if (pendingScore.current === saved && isCurrentSession())
      setRefreshError("save");
  }

  function isCurrentSession() {
    return (
      getPlayerId() === playerId &&
      getGameCode()?.toLowerCase() === gameCode.toLowerCase()
    );
  }

  async function retryLeaderboard() {
    const saved = pendingScore.current;
    if (retrying.current || !saved) return;
    if (!isCurrentSession()) {
      window.location.reload();
      return;
    }
    retrying.current = true;
    setRetryingScore(true);
    try {
      await readSavedScore(saved);
    } finally {
      retrying.current = false;
      setRetryingScore(false);
    }
  }

  const getWinners = (): Player[] =>
    players.filter((player) => player.rank === 1);

  return (
    <main className="page-container round-page">
      <RoundNavigation
        events={rules.events}
        wildcards={rules.wildcards}
        game={game}
        player={currentPlayer}
        pubs={pubs}
        penalties={rules.penalties ?? recoveredPenalties}
        onChange={handleGameStateUpdate}
        onScore={currentCourseHole ? () => setSelected(currentHole) : undefined}
      >
        {warning && !isCompleted && (
          <div className="bg-[rgba(224,185,93,0.08)] border border-[var(--color-border-gold)] rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-x-3">
            <p
              role="status"
              className="text-sm text-[var(--color-accent)] min-w-0 grow basis-40"
            >
              {warning}
            </p>
            <button
              type="button"
              onClick={
                refreshError === "save"
                  ? retryLeaderboard
                  : () => window.location.reload()
              }
              aria-disabled={refreshError === "save" && retryingScore}
              className="min-h-11 px-2 text-sm text-[var(--color-accent)] underline aria-disabled:opacity-70"
            >
              {refreshError === "save" ? "Retry leaderboard" : "Refresh"}
            </button>
          </div>
        )}

        {isCompleted && (
          <div className="bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30 rounded-lg px-4 py-3 text-center">
            <p className="font-semibold text-[var(--color-accent)]">
              <span aria-hidden="true">🏆</span> Round Complete
            </p>
          </div>
        )}

        {activeEvent && !isCompleted && <EventBanner event={activeEvent} />}

        <Leaderboard
          players={players}
          pars={pars}
          onScore={currentCourseHole ? setSelected : undefined}
          currentPlayerId={playerId}
          hostPlayerId={hostPlayerId ?? undefined}
        />
      </RoundNavigation>
      {currentPlayer && currentCourseHole && (
        <Scoring
          limits={rules.limits}
          selected={selected}
          onClose={() => setSelected(null)}
          player={currentPlayer}
          holes={holes}
          pubs={pubs}
          penalties={rules.penalties ?? recoveredPenalties}
          onSave={saveScore}
        />
      )}

      <AnimatePresence>
        {showCelebration && isCompleted && (
          <CelebrationScreen
            winners={getWinners()}
            onDismiss={() => setShowCelebration(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEventNotification && activeEvent && (
          <EventNotificationOverlay
            event={activeEvent}
            onDismiss={handleEventNotificationDismiss}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
