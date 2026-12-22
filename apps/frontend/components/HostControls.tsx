"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { useHostActions } from "@/hooks/useHostActions";
import { HostEventsTab } from "@/components/HostEventsTab";
import { HostCourseTab } from "@/components/HostCourseTab";
import { CustomEventSheet } from "@/components/CustomEventSheet";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type {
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

function HostHeader({
  gameCode,
  tab,
  onTabChange,
  endRound,
}: {
  gameCode: string;
  tab: HostTab;
  onTabChange: (tab: HostTab) => void;
  endRound: ReactNode;
}) {
  return (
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
          onChange={onTabChange}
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
  );
}

function EndRoundButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-3.5 py-2.5 surface-danger rounded-[10px] text-[var(--color-error)] font-bold text-[12.5px] shrink-0 hover:bg-[var(--color-danger-border)]/40 transition-colors"
    >
      End Round
    </button>
  );
}

function ActivateEventModal({
  title,
  onConfirm,
  onCancel,
}: {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmModal
      title={`Activate "${title}"?`}
      message="This event will be announced to all players in the round."
      confirmText="Activate"
      cancelText="Cancel"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

function EndRoundModal({
  completing,
  onConfirm,
  onCancel,
}: {
  completing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmModal
      title="End Round?"
      message="This will permanently end the round. No more scores can be submitted and no one else can join."
      confirmText="End Round"
      cancelText="Cancel"
      onConfirm={onConfirm}
      onCancel={onCancel}
      loading={completing}
    />
  );
}

function ActiveEventCard({
  event,
  ending,
  onEnd,
}: {
  event: ActiveEvent;
  ending: boolean;
  onEnd: () => void;
}) {
  return (
    <div className="surface-gold rounded-[14px] px-3.5 py-3 flex items-center gap-2.5">
      <span className="text-base" role="img" aria-label="Active Event">
        📣
      </span>
      <div className="flex-1 min-w-0">
        <p className="eyebrow text-[10px] text-[var(--color-text-muted)]">
          Active Event
        </p>
        <h3 className="text-[var(--color-accent)] font-bold text-sm mt-0.5 wrap-anywhere">
          {event.title}
        </h3>
        {event.description && (
          <p className="text-sm text-[var(--color-text-outline)] mt-1 wrap-anywhere">
            {event.description}
          </p>
        )}
      </div>
      <button
        onClick={onEnd}
        disabled={ending}
        className="min-h-[40px] px-3.5 surface-danger rounded-[9px] text-[var(--color-error)] font-bold text-[12.5px] whitespace-nowrap shrink-0 disabled:opacity-50 hover:bg-[var(--color-danger-border)]/40 transition-colors"
      >
        {ending ? "Ending..." : "End Event"}
      </button>
    </div>
  );
}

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
  const [confirmEvent, setConfirmEvent] = useState<GameEvent | null>(null);
  const [customEventSheetOpen, setCustomEventSheetOpen] = useState(false);
  const [showEndGameModal, setShowEndGameModal] = useState(false);
  // Events is what a host needs mid-round; course setup is a one-time job before it.
  const [standaloneTab, setTab] = useState<HostTab>("events");
  const tab = embeddedTab ?? standaloneTab;
  const host = useHostActions({ actions, gameCode, onChange, onComplete });

  const closeConfirm = () => setConfirmEvent(null);
  const closeEndGameModal = () => setShowEndGameModal(false);
  const endRound = actions.canEndRound && (
    <EndRoundButton onClick={() => setShowEndGameModal(true)} />
  );

  return (
    <>
      {!embeddedTab && (
        <HostHeader
          gameCode={gameCode}
          tab={tab}
          onTabChange={setTab}
          endRound={endRound}
        />
      )}

      {/* The active event is game-wide state, so it renders the same on both tabs. */}
      {activeEvent && (
        <ActiveEventCard
          event={activeEvent}
          ending={host.endingEvent}
          onEnd={() => void host.endActiveEvent()}
        />
      )}

      {host.error && <ErrorMessage message={host.error} variant="inline" />}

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
            activatingEventId={host.activatingEventId}
            onActivate={setConfirmEvent}
            onOpenCustomEvent={() => setCustomEventSheetOpen(true)}
          />
        )}
        {/* Keep an opened editor mounted so changing sections preserves unsaved edits. */}
        {(courseOpened || (!embeddedTab && tab === "course")) && (
          <HostCourseTab
            hidden={tab !== "course"}
            pubs={pubs}
            course={course}
            onSaveCourse={host.saveCourse}
          />
        )}
      </div>
      {embeddedTab && <div className="menu-end">{endRound}</div>}

      <AnimatePresence>
        {customEventSheetOpen && (
          <CustomEventSheet
            onTrigger={host.activateCustom}
            onClose={() => setCustomEventSheetOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmEvent && (
          <ActivateEventModal
            key="event"
            title={confirmEvent.title}
            onConfirm={() => void host.activate(confirmEvent, closeConfirm)}
            onCancel={closeConfirm}
          />
        )}

        {showEndGameModal && (
          <EndRoundModal
            key="end"
            completing={host.completing}
            onConfirm={() => void host.complete(closeEndGameModal)}
            onCancel={closeEndGameModal}
          />
        )}
      </AnimatePresence>
    </>
  );
}
