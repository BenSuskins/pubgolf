"use client";

import type { ActiveEvent, GameEvent } from "@/lib/types";
import { EventCard } from "./EventCard";
import { EmptyState } from "./ui/EmptyState";

interface HostEventsTabProps {
  canTrigger?: boolean;
  compact?: boolean;
  loading?: boolean;
  events: GameEvent[];
  activeEvent: ActiveEvent | null;
  activatingEventId: string | null;
  onActivate: (event: GameEvent) => void;
  onOpenCustomEvent: () => void;
}

/** The list shown inside the round menu, where space is tight. */
function CompactEvents({
  loading,
  events,
  activeEvent,
  activatingEventId,
  onActivate,
  onOpenCustomEvent,
  eventLive,
}: Omit<HostEventsTabProps, "canTrigger" | "compact"> & {
  eventLive: boolean;
}) {
  return (
    <section className="event-picker">
      <div>
        <h3 className="eyebrow">Round events</h3>
        <button type="button" disabled={eventLive} onClick={onOpenCustomEvent}>
          + Custom event
        </button>
      </div>
      <p>
        {eventLive
          ? "End the current event to start another."
          : "Choose an event to announce to everyone."}
      </p>
      {loading && <p role="status">Loading events…</p>}
      <ul>
        {events.map((event) => (
          <li key={event.id}>
            <button
              type="button"
              disabled={eventLive || !!activatingEventId}
              onClick={() => onActivate(event)}
            >
              <span>
                <strong>{event.title}</strong>
                {event.description}
              </span>
              {activeEvent?.id === event.id ? (
                <b>Live</b>
              ) : (
                <span aria-hidden="true">›</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * What a host lands on when opening the panel mid-game: trigger a preset or a one-off
 * event without navigating past course setup.
 */
export function HostEventsTab({
  canTrigger,
  compact,
  loading,
  events,
  activeEvent,
  activatingEventId,
  onActivate,
  onOpenCustomEvent,
}: HostEventsTabProps) {
  // The backend rejects a second activation rather than replacing the live event, so
  // the host has to end the current one first.
  const eventLive = canTrigger === false || activeEvent !== null;

  if (compact)
    return (
      <CompactEvents
        loading={loading}
        events={events}
        activeEvent={activeEvent}
        activatingEventId={activatingEventId}
        onActivate={onActivate}
        onOpenCustomEvent={onOpenCustomEvent}
        eventLive={eventLive}
      />
    );

  return (
    <div className="flex flex-col gap-[18px]">
      <section>
        <h2 className="eyebrow mb-2 text-[11.5px] text-[var(--color-text-muted)]">
          Trigger an Event
        </h2>
        {events.length === 0 ? (
          <EmptyState
            icon="📝"
            description="No events are available for this round yet"
          />
        ) : (
          <div className="host-grid grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isActive={activeEvent?.id === event.id}
                isOtherEventActive={eventLive && activeEvent?.id !== event.id}
                onActivate={() => onActivate(event)}
                isLoading={activatingEventId === event.id}
              />
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={onOpenCustomEvent}
        disabled={eventLive}
        title={eventLive ? "End the current event first" : undefined}
        className="flex w-full md:max-w-sm items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--color-border-gold)] py-3.5 text-[13px] font-bold text-[var(--color-accent)] hover:bg-[var(--color-surface-inset)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
        Custom Event
      </button>
    </div>
  );
}
