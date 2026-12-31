"use client";

import { eventCopy } from "@/lib/catalogCopy";
import type { ActiveEvent } from "@/lib/types";
import { AnnounceIcon } from "./icons";

interface EventBannerProps {
  event: ActiveEvent;
  /** Only the host can end an event. */
  onEnd?: () => void;
  ending?: boolean;
  error?: string;
}

export function EventBanner({ event, onEnd, ending, error }: EventBannerProps) {
  const { title, description } = eventCopy(event);
  return (
    <section className="event-banner" aria-label="Live event">
      <AnnounceIcon size={26} />
      <div>
        <h2>{title} is on</h2>
        {description && <p>{description}</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      {onEnd && (
        <button type="button" disabled={ending} onClick={onEnd}>
          {ending ? "Ending…" : "End it"}
        </button>
      )}
    </section>
  );
}
