"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { drinkTrackLabel } from "@/lib/roundLanguage";
import {
  addTrack,
  type DraftHole,
  MAX_DRINK_LENGTH,
  MAX_PAR,
  MAX_TRACK_NAME_LENGTH,
  MIN_PAR,
  removeTrack,
  renameTrack,
  setDrink,
  setPar,
} from "@/lib/courseDraft";
import { useCourseDraft } from "@/hooks/useCourseDraft";
import type { RouteHole } from "@/lib/types";
import { AddRouteSheet } from "./AddRouteSheet";
import { TrackPicker } from "./TrackPicker";
import { ErrorMessage } from "./ui/ErrorMessage";

interface CourseEditorProps {
  /** The game's current course, as served with game state. */
  holes: RouteHole[];
  /** Resolves once the course is saved; rejects with a message to display. */
  onSave: (holes: RouteHole[]) => Promise<void>;
  disabled?: boolean;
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

function EditorHeading() {
  return (
    <>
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
    </>
  );
}

interface HoleRowProps {
  hole: DraftHole;
  drink: string;
  trackLabel: string;
  disabled: boolean;
  onDrinkChange: (drink: string) => void;
  onParChange: (par: number) => void;
}

function HoleRow({
  hole,
  drink,
  trackLabel,
  disabled,
  onDrinkChange,
  onParChange,
}: HoleRowProps) {
  return (
    <li className="grid grid-cols-[16px_1fr_88px] items-center gap-x-2.5 border-b border-[var(--color-border-subtle)]/60 py-1.5 last:border-b-0">
      <span
        className="font-display text-xs text-[var(--color-primary)]"
        aria-hidden="true"
      >
        {hole.hole}
      </span>
      <input
        value={drink}
        onChange={(e) => onDrinkChange(e.target.value)}
        maxLength={MAX_DRINK_LENGTH}
        placeholder="Drink"
        disabled={disabled}
        aria-label={`Hole ${hole.hole} drink on ${trackLabel}`}
        className="min-w-0 border-none bg-transparent py-1 text-xs text-[var(--color-text-secondary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:text-[var(--color-text)] disabled:opacity-60"
      />
      <ParStepper
        hole={hole.hole}
        par={hole.par}
        onChange={onParChange}
        disabled={disabled}
      />
    </li>
  );
}

interface SaveControlsProps {
  dirty: boolean;
  saving: boolean;
  saved: boolean;
  disabled: boolean;
  onSave: () => void;
  onReset: () => void;
}

function SaveControls({
  dirty,
  saving,
  saved,
  disabled,
  onSave,
  onReset,
}: SaveControlsProps) {
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onSave}
        disabled={disabled || saving || !dirty}
        className="btn-gradient w-full rounded-[14px] py-4 text-base disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
      >
        {saving ? "SAVING..." : "SAVE COURSE"}
      </button>
      {dirty && !saving && (
        <button
          type="button"
          onClick={onReset}
          disabled={disabled}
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
  );
}

export function CourseEditor({
  holes,
  onSave,
  disabled = false,
}: CourseEditorProps) {
  const { draft, dirty, saving, saved, error, update, reset, save } =
    useCourseDraft(holes, onSave);
  // Which track's drink column the table is showing. Par never changes with it.
  const [selectedTrack, setSelectedTrack] = useState(0);
  const [renamingTrack, setRenamingTrack] = useState<number | null>(null);
  const [addTrackOpen, setAddTrackOpen] = useState(false);

  const busy = saving || disabled;
  const selectedTrackName = drinkTrackLabel(
    draft.trackNames[selectedTrack] ?? "",
    draft.trackNames,
  );

  // Tap a track to view it, tap the selected one again to rename it.
  const selectTrack = (index: number) => {
    setSelectedTrack(index);
    setRenamingTrack(index === selectedTrack ? index : null);
  };

  const createTrack = (name: string, drinks: string[]) => {
    update(addTrack(draft, name, drinks));
    setSelectedTrack(draft.trackNames.length);
    setAddTrackOpen(false);
  };

  const removeSelectedTrack = (index: number) => {
    update(removeTrack(draft, index));
    setRenamingTrack(null);
    // Keep pointing at the same track where possible, and never past the new end.
    const lastIndex = draft.trackNames.length - 2;
    setSelectedTrack((current) =>
      Math.min(current > index ? current - 1 : current, lastIndex),
    );
  };

  const resetEditor = () => {
    reset();
    setSelectedTrack(0);
    setRenamingTrack(null);
  };

  return (
    <>
      <div className="glass flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl p-3.5">
        <EditorHeading />

        <TrackPicker
          trackNames={draft.trackNames}
          selected={selectedTrack}
          renaming={renamingTrack}
          disabled={busy}
          onSelect={selectTrack}
          onRename={(index, name) => update(renameTrack(draft, index, name))}
          onRenameEnd={() => setRenamingTrack(null)}
          onRemove={removeSelectedTrack}
          onAdd={() => setAddTrackOpen(true)}
        />

        <div className="grid grid-cols-[16px_1fr_88px] gap-x-2.5 border-b border-[var(--color-border)] pb-1.5 text-xs uppercase tracking-[0.05em] text-[var(--color-text-secondary)]">
          <span />
          <span className="text-[var(--color-accent)]">
            {selectedTrackName} — drink names
          </span>
          <span className="text-center text-[var(--color-accent)]">Par</span>
        </div>

        <ul className="flex-1 overflow-y-auto">
          {draft.holes.map((hole, holeIndex) => (
            <HoleRow
              key={hole.hole}
              hole={hole}
              drink={hole.drinks[selectedTrack] ?? ""}
              trackLabel={selectedTrackName || `track ${selectedTrack + 1}`}
              disabled={busy}
              onDrinkChange={(drink) =>
                update(setDrink(draft, holeIndex, selectedTrack, drink))
              }
              onParChange={(par) => update(setPar(draft, holeIndex, par))}
            />
          ))}
        </ul>
      </div>

      {error && <ErrorMessage message={error} variant="inline" />}

      <SaveControls
        dirty={dirty}
        saving={saving}
        saved={saved}
        disabled={disabled}
        onSave={() => void save()}
        onReset={resetEditor}
      />

      <AnimatePresence>
        {addTrackOpen && (
          <AddRouteSheet
            pars={draft.holes.map((hole) => hole.par)}
            existingNames={draft.trackNames}
            maxNameLength={MAX_TRACK_NAME_LENGTH}
            maxDrinkLength={MAX_DRINK_LENGTH}
            onCreate={createTrack}
            onClose={() => setAddTrackOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
