"use client";

import { MAX_TRACK_NAME_LENGTH, MAX_TRACKS } from "@/lib/courseDraft";
import { drinkTrackLabel } from "@/lib/roundLanguage";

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

interface TrackNameInputProps {
  label: string;
  number: number;
  disabled: boolean;
  onRename: (name: string) => void;
  onRenameEnd: () => void;
}

function TrackNameInput({
  label,
  number,
  disabled,
  onRename,
  onRenameEnd,
}: TrackNameInputProps) {
  return (
    <input
      autoFocus
      value={label}
      onChange={(e) => onRename(e.target.value)}
      onBlur={onRenameEnd}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") onRenameEnd();
      }}
      maxLength={MAX_TRACK_NAME_LENGTH}
      disabled={disabled}
      aria-label={`Track ${number} name`}
      className="w-[9.5rem] flex-shrink-0 rounded-lg border border-[var(--color-border-gold)] bg-[var(--color-bg)] px-2.5 py-[5px] text-xs font-bold text-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
    />
  );
}

interface TrackChipProps {
  label: string;
  number: number;
  isSelected: boolean;
  canRemove: boolean;
  disabled: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

function TrackChip({
  label,
  number,
  isSelected,
  canRemove,
  disabled,
  onSelect,
  onRemove,
}: TrackChipProps) {
  return (
    <span
      className={`flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border text-xs font-bold ${
        isSelected
          ? "border-[var(--color-border-gold)] bg-[var(--color-chip-active)] pl-2.5 pr-2 text-[var(--color-accent)]"
          : "border-[var(--color-border-subtle)] bg-[var(--color-bg)] px-2.5 text-[var(--color-text-secondary)]"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        aria-pressed={isSelected}
        title={isSelected ? `Rename ${label}` : `View ${label}`}
        className="flex items-center gap-1.5 py-[5px] disabled:opacity-60"
      >
        {label || `Track ${number}`}
        {isSelected && <PencilIcon />}
      </button>
      {isSelected && canRemove && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${label || `track ${number}`}`}
          className="py-[5px] text-[var(--color-text-muted)] hover:text-[var(--color-error)] disabled:opacity-60"
        >
          ✕
        </button>
      )}
    </span>
  );
}

interface TrackPickerProps {
  trackNames: string[];
  selected: number;
  /** The track whose name is being edited, if any. */
  renaming: number | null;
  disabled: boolean;
  onSelect: (index: number) => void;
  onRename: (index: number, name: string) => void;
  onRenameEnd: () => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
}

export function TrackPicker({
  trackNames,
  selected,
  renaming,
  disabled,
  onSelect,
  onRename,
  onRenameEnd,
  onRemove,
  onAdd,
}: TrackPickerProps) {
  return (
    <div className="track-picker mb-2.5 flex gap-1.5 overflow-x-auto border-b border-[var(--color-border)] pb-2.5">
      {trackNames.map((name, index) => {
        const shared = {
          label: drinkTrackLabel(name, trackNames),
          number: index + 1,
          disabled,
        };
        const isSelected = index === selected;

        return isSelected && renaming === index ? (
          <TrackNameInput
            key={index}
            {...shared}
            onRename={(next) => onRename(index, next)}
            onRenameEnd={onRenameEnd}
          />
        ) : (
          <TrackChip
            key={index}
            {...shared}
            isSelected={isSelected}
            canRemove={trackNames.length > 1}
            onSelect={() => onSelect(index)}
            onRemove={() => onRemove(index)}
          />
        );
      })}

      {trackNames.length < MAX_TRACKS && (
        <button
          type="button"
          onClick={onAdd}
          disabled={disabled}
          className="flex-shrink-0 whitespace-nowrap rounded-lg border border-dashed border-[var(--color-border-outline)] bg-[var(--color-bg)] px-2.5 py-[5px] text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] disabled:opacity-60"
        >
          + Drink track
        </button>
      )}
    </div>
  );
}
