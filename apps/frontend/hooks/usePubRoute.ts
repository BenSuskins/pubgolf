import { useCallback, useEffect, useRef, useState } from "react";
import { getRoute } from "@/lib/api";
import type { PubLocation } from "@/lib/types";

export function usePubRoute(gameCode: string, initial?: PubLocation[]) {
  const [pubs, setPubs] = useState(initial ?? []);
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let disposed = false;
    let pending = false;
    const isDisposed = () => disposed;

    const refresh = async () => {
      if (pending || isDisposed()) return;
      pending = true;
      try {
        const route = await getRoute(gameCode, {
          cache: "no-store",
          timeoutMs: 5000,
          retries: 1,
        });
        if (!isDisposed()) setPubs(route.pubs);
      } catch {
        // Keep the last known route, or the basic course if none was loaded.
      } finally {
        pending = false;
      }
    };

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    refreshRef.current = () => void refresh();
    if (!initial) void refresh();
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      disposed = true;
      refreshRef.current = () => {};
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [gameCode, initial]);

  const refresh = useCallback(() => refreshRef.current(), []);
  return { pubs, refresh };
}
