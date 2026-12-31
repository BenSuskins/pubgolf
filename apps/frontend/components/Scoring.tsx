"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import type { PenaltyOption } from "@/lib/api";
import { defaultLimits, type ScoreLimits } from "@/lib/roundRules";
import { parDifference } from "@/lib/scoring";
import type { Player, RouteHole, PenaltyType, PubLocation } from "@/lib/types";
import { shortPubName } from "@/lib/walking";
import { BottomSheet } from "./ui/BottomSheet";
import { ErrorMessage } from "./ui/ErrorMessage";
import { DrinkChoices } from "./DrinkChoices";
import { MinusIcon, PlusIcon } from "./icons";

type Props = {
  player: Player;
  limits?: ScoreLimits;
  holes: RouteHole[];
  pubs: PubLocation[];
  penalties: PenaltyOption[];
  onSave: (
    hole: number,
    score: number,
    penalty: PenaltyType | null,
  ) => Promise<void>;
};

export function Scoring({
  selected,
  onClose,
  ...props
}: Props & { selected: number | null; onClose: () => void }) {
  return (
    <AnimatePresence initial={false}>
      {selected !== null && (
        <ScoreSheet
          key={selected}
          {...props}
          hole={selected}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}

function SipCounter({
  value,
  limits,
  disabled,
  onChange,
}: {
  value: number;
  limits: ScoreLimits;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="sip-counter" role="group" aria-label="Sips">
      <button
        type="button"
        aria-label="One fewer sip"
        disabled={disabled || value <= limits.minScore}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </button>
      <output className="font-display">{value}</output>
      <button
        type="button"
        aria-label="One more sip"
        disabled={disabled || value >= limits.maxScore}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </button>
    </div>
  );
}

function Penalties({
  options,
  selected,
  disabled,
  onSelect,
}: {
  options: PenaltyOption[];
  selected: PenaltyType | null;
  disabled: boolean;
  onSelect: (penalty: PenaltyType | null) => void;
}) {
  if (!options.length) return null;
  return (
    <section className="stack-tight">
      <h3 className="eyebrow">Didn’t finish it?</h3>
      <div className="button-pair">
        {options.map((option) => (
          <button
            key={option.type}
            type="button"
            className="btn-quiet penalty"
            disabled={disabled}
            aria-pressed={selected === option.type}
            onClick={() =>
              onSelect(
                option.type === selected ? null : (option.type as PenaltyType),
              )
            }
          >
            {option.name}
            <b>{option.points} strokes</b>
          </button>
        ))}
      </div>
    </section>
  );
}

function ScoreSheet({
  limits = defaultLimits,
  hole,
  holes,
  pubs,
  player,
  penalties,
  onSave,
  onClose,
}: Props & { hole: number; onClose: () => void }) {
  const course = holes[hole - 1];
  const previous = player.scores[hole - 1];
  const savedPenalty = player.penalties.find((p) => p.hole === hole);
  const [score, setScore] = useState(
    savedPenalty ? course.par : (previous ?? course.par),
  );
  const [penalty, setPenalty] = useState<PenaltyType | null>(
    savedPenalty?.type ?? null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pub = pubs.find((p) => p.hole === hole)?.name;
  const selected =
    penalties.find((p) => p.type === penalty) ??
    (penalty ? savedPenalty : null);
  const saveLabel = previous == null ? "Log your sips" : "Update your score";

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave(hole, selected?.points ?? score, penalty);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t save that. Try again.",
      );
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      title={["Hole " + hole, pub && shortPubName(pub)]
        .filter(Boolean)
        .join(" · ")}
      locked={saving}
      onClose={onClose}
    >
      <div className="stack">
        <div className="score-drinks">
          <DrinkChoices hole={course} />
          <span className="stop-par">Par {course.par}</span>
        </div>
        <div className="score-entry">
          <p>{penalty ? "Your penalty score" : "How many sips did it take?"}</p>
          <SipCounter
            value={selected?.points ?? score}
            limits={limits}
            disabled={saving || !!penalty}
            onChange={setScore}
          />
          <p className="score-result" aria-live="polite">
            {penalty
              ? "This replaces your sips"
              : parDifference(score - course.par)}
          </p>
        </div>
        <Penalties
          options={penalties}
          selected={penalty}
          disabled={saving}
          onSelect={setPenalty}
        />
        {error && <ErrorMessage message={error} />}
        <button
          type="button"
          className="btn-main btn-gradient"
          disabled={saving}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : saveLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
