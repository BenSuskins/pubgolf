import { useMemo, useState } from "react";
import {
  courseProblem,
  type Draft,
  toDraft,
  toRouteHoles,
} from "@/lib/courseDraft";
import type { RouteHole } from "@/lib/types";

/**
 * Holds a host's unsaved course changes. The draft deliberately survives incoming
 * game-state updates so an edit in progress is never wiped; reset pulls the latest
 * saved course back in.
 */
export function useCourseDraft(
  holes: RouteHole[],
  onSave: (holes: RouteHole[]) => Promise<void>,
) {
  const initial = useMemo(() => toDraft(holes), [holes]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const update = (next: Draft) => {
    setDraft(next);
    setSaved(false);
    setError("");
  };

  const save = async () => {
    const problem = courseProblem(draft);
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSave(toRouteHoles(draft));
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't save the course. Try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return {
    draft,
    dirty: JSON.stringify(draft) !== JSON.stringify(initial),
    saving,
    saved,
    error,
    update,
    reset: () => update(initial),
    save,
  };
}
