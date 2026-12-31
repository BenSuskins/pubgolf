"use client";

import { useState } from "react";
import { BottomSheet } from "./ui/BottomSheet";
import { ErrorMessage } from "./ui/ErrorMessage";
import { Input } from "./ui/Input";

interface AddRouteSheetProps {
  /** The round's shared par, one per hole. Shown but never editable here. */
  pars: number[];
  /** Existing track names, for the uniqueness check. */
  existingNames: string[];
  maxNameLength: number;
  maxDrinkLength: number;
  /** Adds the track to the unsaved course. */
  onCreate: (name: string, drinks: string[]) => void;
  onClose: () => void;
}

/** Adds a drink track without leaving the course being edited. */
export function AddRouteSheet({
  pars,
  existingNames,
  maxNameLength,
  maxDrinkLength,
  onCreate,
  onClose,
}: AddRouteSheetProps) {
  const [name, setName] = useState("");
  const [drinks, setDrinks] = useState<string[]>(() => pars.map(() => ""));
  const [error, setError] = useState("");

  const create = () => {
    const trimmed = name.trim();
    const taken = existingNames.some(
      (existing) => existing.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (!trimmed) setError("Give your track a name.");
    else if (taken) setError("You already have a track with that name.");
    else onCreate(trimmed, drinks);
  };

  return (
    <BottomSheet
      title="Add a drink track"
      description="Pars stay the same. Only the drinks change."
      onClose={onClose}
      footer={
        <>
          {error && <ErrorMessage message={error} />}
          <button
            type="button"
            onClick={create}
            className="btn-main btn-gradient"
          >
            Add this track
          </button>
        </>
      }
    >
      <div className="stack" onChange={() => setError("")}>
        <Input
          label="Track name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={maxNameLength}
          placeholder="e.g. Alcohol-free"
          fullWidth
        />
        <section className="stack-tight">
          <h3 className="eyebrow">Drinks</h3>
          <ul className="drink-editor">
            {pars.map((par, index) => (
              <li key={index}>
                <span className="stop-number" aria-hidden="true">
                  {index + 1}
                </span>
                <input
                  value={drinks[index]}
                  onChange={(event) =>
                    setDrinks(
                      drinks.map((drink, i) =>
                        i === index ? event.target.value : drink,
                      ),
                    )
                  }
                  maxLength={maxDrinkLength}
                  placeholder="Add a drink"
                  aria-label={`New track drink for hole ${index + 1}`}
                />
                <span className="stop-par">Par {par}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </BottomSheet>
  );
}
