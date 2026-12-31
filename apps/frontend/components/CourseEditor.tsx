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
import { MinusIcon, PlusIcon } from "./icons";
import { ErrorMessage } from "./ui/ErrorMessage";

interface CourseEditorProps {
  /** The round's course as it was last saved. */
  holes: RouteHole[];
  /** Resolves once the course is saved; rejects with a message to display. */
  onSave: (holes: RouteHole[]) => Promise<void>;
}

interface ParStepperProps {
  hole: number;
  par: number;
  onChange: (par: number) => void;
  disabled: boolean;
}

/**
 * Par is a stepper rather than a number field, so an edit never opens the keyboard over
 * the list, and par stays inside MIN_PAR..MAX_PAR by construction.
 */
function ParStepper({ hole, par, onChange, disabled }: ParStepperProps) {
  return (
    <div className="par-stepper" role="group" aria-label={`Hole ${hole} par`}>
      <button
        type="button"
        onClick={() => onChange(par - 1)}
        disabled={disabled || par <= MIN_PAR}
        aria-label={`Lower par for hole ${hole}`}
      >
        <MinusIcon />
      </button>
      <span className="font-display" aria-live="polite">
        {par}
      </span>
      <button
        type="button"
        onClick={() => onChange(par + 1)}
        disabled={disabled || par >= MAX_PAR}
        aria-label={`Raise par for hole ${hole}`}
      >
        <PlusIcon />
      </button>
    </div>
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
    <li>
      <span className="stop-number" aria-hidden="true">
        {hole.hole}
      </span>
      <input
        value={drink}
        onChange={(event) => onDrinkChange(event.target.value)}
        maxLength={MAX_DRINK_LENGTH}
        placeholder="Add a drink"
        disabled={disabled}
        aria-label={`Hole ${hole.hole} drink on ${trackLabel}`}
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

export function CourseEditor({ holes, onSave }: CourseEditorProps) {
  const { draft, dirty, saving, error, update, reset, save } = useCourseDraft(
    holes,
    onSave,
  );
  // Which track's drinks are on show. Par never changes with it.
  const [selected, setSelected] = useState(0);
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const trackLabel =
    drinkTrackLabel(draft.trackNames[selected] ?? "", draft.trackNames) ||
    `track ${selected + 1}`;

  const show = (index: number) => {
    setSelected(index);
    setRenaming(false);
  };

  return (
    <>
      <TrackPicker
        trackNames={draft.trackNames}
        selected={selected}
        renaming={renaming}
        disabled={saving}
        onSelect={show}
        onRename={(name) => update(renameTrack(draft, selected, name))}
        onRenaming={setRenaming}
        onRemove={() => {
          update(removeTrack(draft, selected));
          show(Math.min(selected, draft.trackNames.length - 2));
        }}
        onAdd={() => setAdding(true)}
      />
      <ul className="drink-editor">
        {draft.holes.map((hole, index) => (
          <HoleRow
            key={hole.hole}
            hole={hole}
            drink={hole.drinks[selected] ?? ""}
            trackLabel={trackLabel}
            disabled={saving}
            onDrinkChange={(drink) =>
              update(setDrink(draft, index, selected, drink))
            }
            onParChange={(par) => update(setPar(draft, index, par))}
          />
        ))}
      </ul>
      {error && <ErrorMessage message={error} />}
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving || !dirty}
        className="btn-main btn-gradient"
      >
        {saving ? "Saving…" : "Save the course"}
      </button>
      {dirty && !saving && (
        <button
          type="button"
          className="btn-text"
          onClick={() => {
            reset();
            show(0);
          }}
        >
          Undo my changes
        </button>
      )}
      <AnimatePresence>
        {adding && (
          <AddRouteSheet
            pars={draft.holes.map((hole) => hole.par)}
            existingNames={draft.trackNames}
            maxNameLength={MAX_TRACK_NAME_LENGTH}
            maxDrinkLength={MAX_DRINK_LENGTH}
            onCreate={(name, drinks) => {
              update(addTrack(draft, name, drinks));
              show(draft.trackNames.length);
              setAdding(false);
            }}
            onClose={() => setAdding(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
