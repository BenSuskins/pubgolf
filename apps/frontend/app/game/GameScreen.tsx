"use client";

import { useCallback, useState } from "react";
import { AnimatePresence } from "motion/react";
import { capabilities } from "@/lib/capabilities";
import { roundRules, type RoundConfig } from "@/lib/roundRules";
import { useHostActions } from "@/hooks/useHostActions";
import { useLiveRound } from "@/hooks/useLiveRound";
import { usePenaltyOptions } from "@/hooks/usePenaltyOptions";
import { usePubRoute } from "@/hooks/usePubRoute";
import { EventBanner } from "@/components/EventBanner";
import { EventNotificationOverlay } from "@/components/EventNotificationOverlay";
import { Leaderboard } from "@/components/Leaderboard";
import { Results } from "@/components/Results";
import { RoundNavigation, type RoundSheet } from "@/components/RoundNavigation";
import { Scoring } from "@/components/Scoring";
import type { ActiveEvent, GameState, PubLocation } from "@/lib/types";

type Props = {
  initialGame: GameState;
  initialPubs?: PubLocation[];
  playerId: string;
  config?: RoundConfig;
  /** The sheet that a link asked for, such as ?open=route. */
  open?: RoundSheet | "score";
};

type LiveRound = ReturnType<typeof useLiveRound>;

function RoundWarning({ round }: { round: LiveRound }) {
  if (!round.warning) return null;
  // Without a saved score to wait for, only a reload can reconnect.
  const retry = round.needsScoreRefresh
    ? () => void round.retry()
    : () => window.location.reload();
  return (
    <div className="round-warning">
      <p role="status">{round.warning}</p>
      <button
        type="button"
        onClick={retry}
        aria-disabled={round.needsScoreRefresh && round.isRetrying}
      >
        Try again
      </button>
    </div>
  );
}

function LiveEvent({
  event,
  round,
  playerId,
}: {
  event: ActiveEvent;
  round: LiveRound;
  playerId: string;
}) {
  const actions = capabilities(round.game, playerId);
  const host = useHostActions({
    actions,
    gameCode: round.game.gameCode,
    onChange: round.update,
    onComplete: round.update,
  });
  return (
    <EventBanner
      event={event}
      onEnd={
        actions.canEditCourse ? () => void host.endActiveEvent() : undefined
      }
      ending={host.endingEvent}
      error={host.error}
    />
  );
}

function EventAlert({ round }: { round: LiveRound }) {
  const { activeEvent } = round.game;
  const { isShown, dismiss } = round.eventNotification;
  const activeEventId = activeEvent?.id;
  const dismissEvent = useCallback(
    () => dismiss(activeEventId),
    [activeEventId, dismiss],
  );
  return (
    <AnimatePresence>
      {isShown && activeEvent && (
        <EventNotificationOverlay
          event={activeEvent}
          onDismiss={dismissEvent}
        />
      )}
    </AnimatePresence>
  );
}

export default function GameScreen({
  initialGame,
  playerId,
  initialPubs,
  config,
  open,
}: Props) {
  const [selected, setSelected] = useState<number | null>(() =>
    open === "score"
      ? (initialGame.players.find((p) => p.id === playerId)?.currentHole ??
        null)
      : null,
  );
  const round = useLiveRound(initialGame, playerId, selected !== null);
  const { game, update } = round;
  const { players, hostPlayerId, activeEvent, holes } = game;
  const rules = roundRules(config, game);
  const penalties = usePenaltyOptions(rules.penalties ?? null);
  const { pubs, refresh: refreshRoute } = usePubRoute(
    game.gameCode,
    initialPubs,
  );
  const pars = holes.map((hole) => hole.par);

  if (round.isCompleted)
    return (
      <main className="results-page">
        <Results
          players={players}
          pars={pars}
          currentPlayerId={playerId}
          hostPlayerId={hostPlayerId ?? undefined}
        />
      </main>
    );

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
        initialSheet={open === "score" ? undefined : open}
        onCourseOpened={refreshRoute}
        penalties={penalties}
        onChange={update}
        onScore={
          canScore ? () => setSelected(currentPlayer.currentHole) : undefined
        }
        notices={
          <>
            <RoundWarning round={round} />
            {activeEvent && (
              <LiveEvent
                event={activeEvent}
                round={round}
                playerId={playerId}
              />
            )}
          </>
        }
      >
        <Leaderboard
          players={players}
          pars={pars}
          onScore={canScore ? setSelected : undefined}
          currentPlayerId={playerId}
          hostPlayerId={hostPlayerId ?? undefined}
        />
        {canScore && players.every((player) => player.holesPlayed === 0) && (
          <p className="round-hint">
            Finish your first drink, then log your sips.
          </p>
        )}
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

      <EventAlert round={round} />
    </main>
  );
}
