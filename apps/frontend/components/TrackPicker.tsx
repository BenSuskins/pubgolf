"use client";

import { MAX_TRACK_NAME_LENGTH, MAX_TRACKS } from "@/lib/courseDraft";
import { drinkTrackLabel } from "@/lib/roundLanguage";

interface TrackPickerProps {
  trackNames: string[];
  selected: number;
  /** Whether the selected track's name is being edited. */
  renaming: boolean;
  disabled: boolean;
  onSelect: (index: number) => void;
  onRename: (name: string) => void;
  onRenaming: (renaming: boolean) => void;
  onRemove: () => void;
  onAdd: () => void;
}

/** Switches between drink tracks, with the actions for the one on show. */
export function TrackPicker({
  trackNames,
  selected,
  renaming,
  disabled,
  onSelect,
  onRename,
  onRenaming,
  onRemove,
  onAdd,
}: TrackPickerProps) {
  const label = drinkTrackLabel(trackNames[selected], trackNames);
  return (
    <div className="stack-tight">
      <div role="group" aria-label="Drink tracks" className="track-tabs">
        {trackNames.map((name, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={index === selected}
            disabled={disabled}
            onClick={() => onSelect(index)}
          >
            {drinkTrackLabel(name, trackNames) || `Track ${index + 1}`}
          </button>
        ))}
      </div>
      {renaming && (
        <input
          autoFocus
          className="track-name"
          value={label}
          onChange={(event) => onRename(event.target.value)}
          onBlur={() => onRenaming(false)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === "Escape")
              onRenaming(false);
          }}
          maxLength={MAX_TRACK_NAME_LENGTH}
          disabled={disabled}
          aria-label={`Track ${selected + 1} name`}
        />
      )}
      <div className="track-actions">
        {!renaming && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRenaming(true)}
          >
            Rename track
          </button>
        )}
        {trackNames.length > 1 && (
          <button
            type="button"
            data-danger
            disabled={disabled}
            // Leaving the name field must not move this button before the press lands.
            onMouseDown={(event) => event.preventDefault()}
            onClick={onRemove}
          >
            Remove track
          </button>
        )}
        {trackNames.length < MAX_TRACKS && (
          <button type="button" disabled={disabled} onClick={onAdd}>
            Add a track
          </button>
        )}
      </div>
    </div>
  );
}
