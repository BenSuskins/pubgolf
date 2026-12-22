"use client";

import { roundRules, type RoundConfig } from "@/lib/roundRules";
import { capabilities } from "@/lib/capabilities";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { getRoute } from "@/lib/api";
import { useLiveRound } from "@/hooks/useLiveRound";
import { usePenaltyOptions } from "@/hooks/usePenaltyOptions";
import { Scoring } from "@/components/Scoring";
import { Leaderboard } from "@/components/Leaderboard";
import { RoundNavigation } from "@/components/RoundNavigation";
import { CelebrationScreen } from "@/components/CelebrationScreen";
import { EventNotificationOverlay } from "@/components/EventNotificationOverlay";
import { EventBanner } from "@/components/EventBanner";
import type { GameState, PubLocation } from "@/lib/types";

type Props = {
  initialGame: GameState;
  initialPubs?: PubLocation[];
  playerId: string;
  config?: RoundConfig;
};

function usePubs(gameCode: string, initial?: PubLocation[]): PubLocation[] {
  const [pubs, setPubs] = useState(initial ?? []);

  useEffect(() => {
    if (initial) return;
    getRoute(gameCode)
      .then((route) => setPubs(route.pubs))
      .catch(() => setPubs([]));
  }, [gameCode, initial]);

  return pubs;
}

function RoundWarning({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  /** Reads the leaderboard again. Without it, the button reloads the page. */
  onRetry?: () => void;
}) {
  return (
    <div className="bg-[rgba(224,185,93,0.08)] border border-[var(--color-border-gold)] rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-x-3">
      <p
        role="status"
        className="text-sm text-[var(--color-accent)] min-w-0 grow basis-40"
      >
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry ?? (() => window.location.reload())}
        aria-disabled={!!onRetry && retrying}
        className="min-h-11 px-2 text-sm text-[var(--color-accent)] underline aria-disabled:opacity-70"
      >
        {onRetry ? "Retry leaderboard" : "Refresh"}
      </button>
    </div>
  );
}

export default function GameScreen({
  initialGame,
  playerId,
  initialPubs,
  config,
}: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const round = useLiveRound(initialGame, playerId, selected !== null);
  const { game, isCompleted, update } = round;
  const { players, hostPlayerId, activeEvent, holes } = game;
  const { isShown: showEvent, dismiss } = round.eventNotification;
  const activeEventId = activeEvent?.id;
  // Stable, because the overlay restarts its timer when this changes.
  const dismissEvent = useCallback(
    () => dismiss(activeEventId),
    [activeEventId, dismiss],
  );
  const rules = roundRules(config, game);
  const penalties = usePenaltyOptions(rules.penalties ?? null);
  const pubs = usePubs(game.gameCode, initialPubs);

  const currentPlayer = players.find((p) => p.id === playerId);
  const canScore =
    !!currentPlayer &&
    !round.needsScoreRefresh &&
    capabilities(game, playerId).canSubmitScore &&
    holes.at(currentPlayer.currentHole - 1) !== undefined;

  return (
    <main className="page-container round-page">
      <RoundNavigation
        events={rules.events}
        wildcards={rules.wildcards}
        game={game}
        player={currentPlayer}
        pubs={pubs}
        penalties={penalties}
        onChange={update}
        onScore={
          canScore ? () => setSelected(currentPlayer.currentHole) : undefined
        }
      >
        {round.warning && !isCompleted && (
          <RoundWarning
            message={round.warning}
            retrying={round.isRetrying}
            onRetry={
              round.needsScoreRefresh ? () => void round.retry() : undefined
            }
          />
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
          pars={holes.map((hole) => hole.par)}
          onScore={canScore ? setSelected : undefined}
          currentPlayerId={playerId}
          hostPlayerId={hostPlayerId ?? undefined}
        />
      </RoundNavigation>
      {canScore && (
        <Scoring
          limits={rules.limits}
          selected={selected}
          onClose={() => setSelected(null)}
          player={currentPlayer}
          holes={holes}
          pubs={pubs}
          penalties={penalties}
          onSave={round.saveScore}
        />
      )}

      <AnimatePresence>
        {round.showCelebration && isCompleted && (
          <CelebrationScreen
            winners={players.filter((player) => player.rank === 1)}
            onDismiss={round.dismissCelebration}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEvent && activeEvent && (
          <EventNotificationOverlay
            event={activeEvent}
            onDismiss={dismissEvent}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
