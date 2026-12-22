"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { drinkTrackLabel } from "@/lib/roundLanguage";
import type { RouteHole } from "@/lib/types";
import { AddRouteSheet } from "./AddRouteSheet";
import { ErrorMessage } from "./ui/ErrorMessage";

const MIN_PAR = 1;
const MAX_PAR = 10;
const MAX_TRACKS = 4;
const MAX_TRACK_NAME_LENGTH = 40;
const MAX_DRINK_LENGTH = 100;

interface CourseEditorProps {
  /** The game's current course, as served with game state. */
  holes: RouteHole[];
  /** Resolves once the course is saved; rejects with a message to display. */
  onSave: (holes: RouteHole[]) => Promise<void>;
  disabled?: boolean;
}

// Editing keeps track names in a list and drinks in a parallel matrix so a track
// can be renamed without losing its column, which a Record<name, drink> would.
interface DraftHole {
  hole: number;
  par: number;
  drinks: string[];
}

interface Draft {
  trackNames: string[];
  holes: DraftHole[];
}

function toDraft(holes: RouteHole[]): Draft {
  const trackNames = Object.keys(holes[0]?.drinks ?? {});
  return {
    trackNames,
    holes: holes.map((hole) => ({
      hole: hole.hole,
      par: hole.par,
      drinks: trackNames.map((name) => hole.drinks[name] ?? ""),
    })),
  };
}

function toRouteHoles(draft: Draft): RouteHole[] {
  return draft.holes.map((hole) => ({
    hole: hole.hole,
    par: hole.par,
    drinks: Object.fromEntries(
      draft.trackNames.map((name, index) => [
        name.trim(),
        hole.drinks[index].trim(),
      ]),
    ),
  }));
}

// Mirrors the backend's InvalidCourseFailure rules so the host sees the problem
// before a round trip.
function validate(draft: Draft): string | null {
  const names = draft.trackNames.map((name) => name.trim());
  if (names.length === 0) {
    return "Add at least one track";
  }
  if (names.some((name) => name.length === 0)) {
    return "Every track needs a name";
  }
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
    return "Track names must be unique";
  }
  for (const hole of draft.holes) {
    if (hole.par < MIN_PAR || hole.par > MAX_PAR) {
      return `Par for hole ${hole.hole} must be between ${MIN_PAR} and ${MAX_PAR}`;
    }
    if (hole.drinks.some((drink) => drink.trim().length === 0)) {
      return `Every track needs a drink for hole ${hole.hole}`;
    }
  }
  return null;
}

function PencilIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="opacity-85"
    >
      <path
        d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ParStepperProps {
  hole: number;
  par: number;
  onChange: (par: number) => void;
  disabled: boolean;
}

/**
 * Par is a stepper rather than a number field: a 34px-wide input was a fiddly tap target,
 * and every edit opened the numeric keyboard over the very list being edited. Stepping
 * also keeps par inside MIN_PAR..MAX_PAR by construction instead of at save time.
 */
function ParStepper({ hole, par, onChange, disabled }: ParStepperProps) {
  const buttonClasses =
    "flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg)] text-sm leading-none text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] disabled:opacity-40";

  return (
    <div
      className="flex items-center gap-1"
      role="group"
      aria-label={`Hole ${hole} par`}
    >
      <button
        type="button"
        onClick={() => onChange(par - 1)}
        disabled={disabled || par <= MIN_PAR}
        aria-label={`Decrease hole ${hole} par`}
        className={buttonClasses}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span
        className="w-4 text-center text-xs font-bold text-[var(--color-accent)]"
        aria-live="polite"
      >
        {par}
      </span>
      <button
        type="button"
        onClick={() => onChange(par + 1)}
        disabled={disabled || par >= MAX_PAR}
        aria-label={`Increase hole ${hole} par`}
        className={buttonClasses}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}

export function CourseEditor({
  holes,
  onSave,
  disabled = false,
}: CourseEditorProps) {
  const initial = useMemo(() => toDraft(holes), [holes]);
  // The draft deliberately survives incoming game-state updates so an edit in
  // progress is never wiped; Reset pulls the latest saved course back in.
  const [draft, setDraft] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  // Which track's drink column the table is showing. Par never changes with it.
  const [selectedTrack, setSelectedTrack] = useState(0);
  const [renamingTrack, setRenamingTrack] = useState<number | null>(null);
  const [addTrackOpen, setAddTrackOpen] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const busy = saving || disabled;
  const selectedTrackName = drinkTrackLabel(
    draft.trackNames[selectedTrack] ?? "",
    draft.trackNames,
  );

  const update = (next: Draft) => {
    setDraft(next);
    setSaved(false);
    setError("");
  };

  const renameTrack = (index: number, name: string) => {
    update({
      ...draft,
      trackNames: draft.trackNames.map((existing, i) =>
        i === index ? name : existing,
      ),
    });
  };

  const addTrack = (name: string, drinks: string[]) => {
    update({
      trackNames: [...draft.trackNames, name],
      holes: draft.holes.map((hole, index) => ({
        ...hole,
        drinks: [...hole.drinks, drinks[index] ?? ""],
      })),
    });
    setSelectedTrack(draft.trackNames.length);
    setAddTrackOpen(false);
  };

  const removeTrack = (index: number) => {
    update({
      trackNames: draft.trackNames.filter((_, i) => i !== index),
      holes: draft.holes.map((hole) => ({
        ...hole,
        drinks: hole.drinks.filter((_, i) => i !== index),
      })),
    });
    setRenamingTrack(null);
    // Keep pointing at the same track where possible, and never past the new end.
    const lastIndex = draft.trackNames.length - 2;
    setSelectedTrack((current) =>
      Math.min(current > index ? current - 1 : current, lastIndex),
    );
  };

  const setPar = (holeIndex: number, par: number) => {
    const clamped = Math.min(MAX_PAR, Math.max(MIN_PAR, par));
    update({
      ...draft,
      holes: draft.holes.map((hole, i) =>
        i === holeIndex ? { ...hole, par: clamped } : hole,
      ),
    });
  };

  const setDrink = (holeIndex: number, trackIndex: number, drink: string) => {
    update({
      ...draft,
      holes: draft.holes.map((hole, i) =>
        i === holeIndex
          ? {
              ...hole,
              drinks: hole.drinks.map((existing, j) =>
                j === trackIndex ? drink : existing,
              ),
            }
          : hole,
      ),
    });
  };

  // Tap a track to view it, tap the selected one again to rename it.
  const handleChipClick = (index: number) => {
    if (index === selectedTrack) {
      setRenamingTrack(index);
    } else {
      setSelectedTrack(index);
      setRenamingTrack(null);
    }
  };

  const handleSave = async () => {
    const validationError = validate(draft);
    if (validationError) {
      setError(validationError);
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

  return (
    <>
      <div className="glass flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h2 className="eyebrow text-[var(--color-text-muted)]">
            Drinks &amp; Pars
          </h2>
          <span className="text-xs text-[var(--color-text-muted)]">
            Par is shared across tracks
          </span>
        </div>
        <p className="mt-0.5 mb-2.5 text-xs text-[var(--color-text-secondary)]">
          Tap a drink track to view it. Tap again to rename it.
        </p>

        <div className="track-picker mb-2.5 flex gap-1.5 overflow-x-auto border-b border-[var(--color-border)] pb-2.5">
          {draft.trackNames.map((name, index) => {
            const label = drinkTrackLabel(name, draft.trackNames);
            const isSelected = index === selectedTrack;

            if (isSelected && renamingTrack === index) {
              return (
                <input
                  key={index}
                  autoFocus
                  value={label}
                  onChange={(e) => renameTrack(index, e.target.value)}
                  onBlur={() => setRenamingTrack(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === "Escape")
                      setRenamingTrack(null);
                  }}
                  maxLength={MAX_TRACK_NAME_LENGTH}
                  disabled={busy}
                  aria-label={`Track ${index + 1} name`}
                  className="w-[9.5rem] flex-shrink-0 rounded-lg border border-[var(--color-border-gold)] bg-[var(--color-bg)] px-2.5 py-[5px] text-xs font-bold text-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              );
            }

            return (
              <span
                key={index}
                className={`flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border text-xs font-bold ${
                  isSelected
                    ? "border-[var(--color-border-gold)] bg-[var(--color-chip-active)] pl-2.5 pr-2 text-[var(--color-accent)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-bg)] px-2.5 text-[var(--color-text-secondary)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleChipClick(index)}
                  disabled={busy}
                  aria-pressed={isSelected}
                  title={isSelected ? `Rename ${label}` : `View ${label}`}
                  className="flex items-center gap-1.5 py-[5px] disabled:opacity-60"
                >
                  {label || `Track ${index + 1}`}
                  {isSelected && <PencilIcon />}
                </button>
                {isSelected && draft.trackNames.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTrack(index)}
                    disabled={busy}
                    aria-label={`Remove ${label || `track ${index + 1}`}`}
                    className="py-[5px] text-[var(--color-text-muted)] hover:text-[var(--color-error)] disabled:opacity-60"
                  >
                    ✕
                  </button>
                )}
              </span>
            );
          })}

          {draft.trackNames.length < MAX_TRACKS && (
            <button
              type="button"
              onClick={() => setAddTrackOpen(true)}
              disabled={busy}
              className="flex-shrink-0 whitespace-nowrap rounded-lg border border-dashed border-[var(--color-border-outline)] bg-[var(--color-bg)] px-2.5 py-[5px] text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] disabled:opacity-60"
            >
              + Drink track
            </button>
          )}
        </div>

        <div className="grid grid-cols-[16px_1fr_88px] gap-x-2.5 border-b border-[var(--color-border)] pb-1.5 text-xs uppercase tracking-[0.05em] text-[var(--color-text-secondary)]">
          <span />
          <span className="text-[var(--color-accent)]">
            {selectedTrackName} — drink names
          </span>
          <span className="text-center text-[var(--color-accent)]">Par</span>
        </div>

        <ul className="flex-1 overflow-y-auto">
          {draft.holes.map((hole, holeIndex) => (
            <li
              key={hole.hole}
              className="grid grid-cols-[16px_1fr_88px] items-center gap-x-2.5 border-b border-[var(--color-border-subtle)]/60 py-1.5 last:border-b-0"
            >
              <span
                className="font-display text-xs text-[var(--color-primary)]"
                aria-hidden="true"
              >
                {hole.hole}
              </span>
              <input
                value={hole.drinks[selectedTrack] ?? ""}
                onChange={(e) =>
                  setDrink(holeIndex, selectedTrack, e.target.value)
                }
                maxLength={MAX_DRINK_LENGTH}
                placeholder="Drink"
                disabled={busy}
                aria-label={`Hole ${hole.hole} drink on ${selectedTrackName || `track ${selectedTrack + 1}`}`}
                className="min-w-0 border-none bg-transparent py-1 text-xs text-[var(--color-text-secondary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:text-[var(--color-text)] disabled:opacity-60"
              />
              <ParStepper
                hole={hole.hole}
                par={hole.par}
                onChange={(par) => setPar(holeIndex, par)}
                disabled={busy}
              />
            </li>
          ))}
        </ul>
      </div>

      {error && <ErrorMessage message={error} variant="inline" />}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={disabled || saving || !dirty}
          className="btn-gradient w-full rounded-[14px] py-4 text-base disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {saving ? "SAVING..." : "SAVE COURSE"}
        </button>
        {dirty && !saving && (
          <button
            type="button"
            onClick={() => {
              update(initial);
              setSelectedTrack(0);
              setRenamingTrack(null);
            }}
            disabled={busy}
            className="self-center text-[12.5px] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
          >
            Reset
          </button>
        )}
        {saved && !dirty && (
          <p
            className="self-center text-[12.5px] text-[var(--color-accent)]"
            role="status"
          >
            Saved — all players updated
          </p>
        )}
      </div>

      <AnimatePresence>
        {addTrackOpen && (
          <AddRouteSheet
            pars={draft.holes.map((hole) => hole.par)}
            existingNames={draft.trackNames}
            maxNameLength={MAX_TRACK_NAME_LENGTH}
            maxDrinkLength={MAX_DRINK_LENGTH}
            onCreate={addTrack}
            onClose={() => setAddTrackOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
