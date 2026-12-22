"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  activateEvent,
  activateCustomEvent,
  endEvent,
  completeGame,
  setHoles,
} from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { HostEventsTab } from "@/components/HostEventsTab";
import { HostCourseTab } from "@/components/HostCourseTab";
import { CustomEventSheet } from "@/components/CustomEventSheet";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  GameEvent,
  GameState,
  ActiveEvent,
  RouteHole,
  PubLocation,
  PlayerCapabilities,
} from "@/lib/types";

type HostTab = "events" | "course";

const TAB_PANEL_ID = "host-panel-tabpanel";

type Props = {
  actions: PlayerCapabilities;
  gameCode: string;
  events: GameEvent[];
  activeEvent: ActiveEvent | null;
  course: RouteHole[];
  pubs: PubLocation[];
  onChange: (state: GameState) => void;
  onComplete: (state: GameState) => void;
  embeddedTab?: HostTab;
  courseOpened?: boolean;
  loadingEvents?: boolean;
};

export function HostControls({
  actions,
  gameCode,
  events,
  activeEvent,
  course,
  pubs,
  onChange,
  onComplete,
  embeddedTab,
  courseOpened,
  loadingEvents,
}: Props) {
  const { getPlayerId } = useLocalStorage();
  const [error, setError] = useState("");
  const [activatingEventId, setActivatingEventId] = useState<string | null>(
    null,
  );
  const [endingEvent, setEndingEvent] = useState(false);
  const [confirmEvent, setConfirmEvent] = useState<GameEvent | null>(null);
  const [customEventSheetOpen, setCustomEventSheetOpen] = useState(false);
  const [showEndGameModal, setShowEndGameModal] = useState(false);
  const [completing, setCompleting] = useState(false);
  // Events is what a host needs mid-round; course setup is a one-time job before it.
  const [standaloneTab, setTab] = useState<HostTab>("events");
  const tab = embeddedTab ?? standaloneTab;
  const handleActivateEvent = async (event: GameEvent) => {
    const playerId = getPlayerId();
    if (!playerId || !gameCode || !actions.canTriggerEvent) return;

    setError("");
    setActivatingEventId(event.id);
    setConfirmEvent(null);
    try {
      const state = await activateEvent(gameCode, event.id, playerId);
      onChange(state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't start the event. Try again.",
      );
    } finally {
      setActivatingEventId(null);
    }
  };

  const handleActivateCustomEvent = async (
    title: string,
    description: string,
  ) => {
    const playerId = getPlayerId();
    if (!playerId || !gameCode) return;

    setError("");
    const state = await activateCustomEvent(
      gameCode,
      title,
      description,
      playerId,
    );
    onChange(state);
  };

  const handleEndEvent = async () => {
    const playerId = getPlayerId();
    if (!playerId || !gameCode) return;

    setError("");
    setEndingEvent(true);
    try {
      const state = await endEvent(gameCode, playerId);
      onChange(state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't end the event. Try again.",
      );
    } finally {
      setEndingEvent(false);
    }
  };

  const handleSaveCourse = async (updated: RouteHole[]) => {
    const playerId = getPlayerId();
    if (!playerId || !gameCode) return;

    const state = await setHoles(gameCode, playerId, updated);
    onChange(state);
  };

  const handleCompleteGame = async () => {
    const playerId = getPlayerId();
    if (!playerId || !gameCode) return;

    setError("");
    setCompleting(true);
    try {
      const state = await completeGame(gameCode, playerId);
      setShowEndGameModal(false);
      onComplete(state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't end the round. Try again.",
      );
    } finally {
      setCompleting(false);
    }
  };

  const endRound = actions.canEndRound && (
    <button
      onClick={() => setShowEndGameModal(true)}
      className="px-3.5 py-2.5 surface-danger rounded-[10px] text-[var(--color-error)] font-bold text-[12.5px] shrink-0 hover:bg-[var(--color-danger-border)]/40 transition-colors"
    >
      End Round
    </button>
  );

  return (
    <>
      {!embeddedTab && (
        <>
          <header className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2 3 7v6c0 5 4 8 9 9 5-1 9-4 9-9V7l-9-5Z"
                    stroke="var(--color-accent)"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="eyebrow text-[var(--color-accent)]">
                  Host Mode
                </span>
              </div>
              <h1 className="font-display text-2xl text-[var(--color-text)]">
                {gameCode.toUpperCase()}
              </h1>
            </div>
            {endRound}
          </header>

          <div className="w-full md:max-w-md">
            <SegmentedControl<HostTab>
              size="sm"
              ariaLabel="Host panel section"
              value={tab}
              onChange={setTab}
              options={[
                {
                  value: "events",
                  label: "Events",
                  badge: "1",
                  controls: TAB_PANEL_ID,
                },
                {
                  value: "course",
                  label: "Course",
                  badge: "2",
                  controls: TAB_PANEL_ID,
                },
              ]}
            />
          </div>
        </>
      )}

      {/* The active event is game-wide state, so it renders the same on both tabs. */}
      {activeEvent && (
        <div className="surface-gold rounded-[14px] px-3.5 py-3 flex items-center gap-2.5">
          <span className="text-base" role="img" aria-label="Active Event">
            📣
          </span>
          <div className="flex-1 min-w-0">
            <p className="eyebrow text-[10px] text-[var(--color-text-muted)]">
              Active Event
            </p>
            <h3 className="text-[var(--color-accent)] font-bold text-sm mt-0.5 wrap-anywhere">
              {activeEvent.title}
            </h3>
            {activeEvent.description && (
              <p className="text-sm text-[var(--color-text-outline)] mt-1 wrap-anywhere">
                {activeEvent.description}
              </p>
            )}
          </div>
          <button
            onClick={handleEndEvent}
            disabled={endingEvent}
            className="min-h-[40px] px-3.5 surface-danger rounded-[9px] text-[var(--color-error)] font-bold text-[12.5px] whitespace-nowrap shrink-0 disabled:opacity-50 hover:bg-[var(--color-danger-border)]/40 transition-colors"
          >
            {endingEvent ? "Ending..." : "End Event"}
          </button>
        </div>
      )}

      {error && <ErrorMessage message={error} variant="inline" />}

      <div
        id={TAB_PANEL_ID}
        className={embeddedTab ? "menu-tools" : "flex min-h-0 flex-1 flex-col"}
      >
        {tab === "events" && (
          <HostEventsTab
            canTrigger={actions.canTriggerEvent}
            compact={!!embeddedTab}
            loading={loadingEvents}
            events={events}
            activeEvent={activeEvent}
            activatingEventId={activatingEventId}
            onActivate={setConfirmEvent}
            onOpenCustomEvent={() => setCustomEventSheetOpen(true)}
          />
        )}
        {/* Keep an opened editor mounted so changing sections preserves unsaved edits. */}
        {(courseOpened || (!embeddedTab && tab === "course")) && (
          <div className="min-w-0" hidden={tab !== "course"}>
            <HostCourseTab
              pubs={pubs}
              course={course}
              onSaveCourse={handleSaveCourse}
            />
          </div>
        )}
      </div>
      {embeddedTab && <div className="menu-end">{endRound}</div>}

      <AnimatePresence>
        {customEventSheetOpen && (
          <CustomEventSheet
            onTrigger={handleActivateCustomEvent}
            onClose={() => setCustomEventSheetOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmEvent && (
          <ConfirmModal
            key="event"
            title={`Activate "${confirmEvent.title}"?`}
            message="This event will be announced to all players in the round."
            confirmText="Activate"
            cancelText="Cancel"
            onConfirm={() => handleActivateEvent(confirmEvent)}
            onCancel={() => setConfirmEvent(null)}
            loading={activatingEventId === confirmEvent.id}
          />
        )}

        {showEndGameModal && (
          <ConfirmModal
            key="end"
            title="End Round?"
            message="This will permanently end the round. No more scores can be submitted and no one else can join."
            confirmText="End Round"
            cancelText="Cancel"
            onConfirm={handleCompleteGame}
            onCancel={() => setShowEndGameModal(false)}
            loading={completing}
          />
        )}
      </AnimatePresence>
    </>
  );
}
