"use client";

import type { ActiveEvent } from "@/lib/types";

interface EventBannerProps {
  event: ActiveEvent;
}

export function EventBanner({ event }: EventBannerProps) {
  return (
    <div className="surface-gold rounded-[18px] p-4 flex items-start gap-3 animate-fade-in">
      <span className="text-[15px]" role="img" aria-label="Event">
        📣
      </span>
      <div className="flex-1 min-w-0 wrap-anywhere">
        <h3 className="text-[var(--color-accent)] font-bold text-base">
          {event.title} active
        </h3>
        <p className="text-[var(--color-text-outline)] text-sm mt-1">
          {event.description}
        </p>
      </div>
    </div>
  );
}
