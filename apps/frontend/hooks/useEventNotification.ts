import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useSessionStorage } from "@/hooks/useSessionStorage";
import type { GameState } from "@/lib/types";

/** Decides when a snapshot should announce the round's active event. */
export function useEventNotification() {
  const [isShown, setShown] = useState(false);
  const previousEventId = useRef<string | null>(null);
  const {
    getLastSeenEventId,
    setLastSeenEventId,
    getQueuedEventId,
    setQueuedEventId,
  } = useSessionStorage();

  const announce = useCallback(
    ({ activeEvent }: GameState) => {
      const eventId = activeEvent?.id ?? null;
      if (eventId !== previousEventId.current) {
        if (!eventId) toast("Event ended", { position: "top-center" });
        else if (getLastSeenEventId() !== eventId) setShown(true);
      }

      const queuedEventId = getQueuedEventId();
      if (queuedEventId && eventId === queuedEventId) {
        setShown(true);
        setQueuedEventId(null);
      }

      previousEventId.current = eventId;
    },
    [getLastSeenEventId, getQueuedEventId, setQueuedEventId],
  );

  const dismiss = useCallback(
    (seenEventId?: string) => {
      setShown(false);
      if (seenEventId) setLastSeenEventId(seenEventId);
    },
    [setLastSeenEventId],
  );

  return { isShown, announce, dismiss };
}
