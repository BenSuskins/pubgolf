"use client";

import { defaultLimits, type ScoreLimits } from "@/lib/roundRules";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import type { Player, RouteHole, PenaltyType, PubLocation } from "@/lib/types";
import type { PenaltyOption } from "@/lib/api";
import { BottomSheet } from "./ui/BottomSheet";
import { DrinkChoices } from "./DrinkChoices";
import { Counter } from "./ui/Counter";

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
    <AnimatePresence>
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

function parDifference(difference: number): string {
  if (difference === 0) return "On par";
  return Math.abs(difference) + (difference < 0 ? " under par" : " over par");
}

type ScorePresetsProps = {
  par: number;
  parSelected: boolean;
  penalties: PenaltyOption[];
  penalty: PenaltyType | null;
  disabled: boolean;
  onPar: () => void;
  onPenalty: (penalty: PenaltyType | null) => void;
};

function ScorePresets({
  par,
  parSelected,
  penalties,
  penalty,
  disabled,
  onPar,
  onPenalty,
}: ScorePresetsProps) {
  return (
    <div className="score-presets">
      <button disabled={disabled} aria-pressed={parSelected} onClick={onPar}>
        Par <b>{par}</b>
      </button>
      {penalties.map((p) => (
        <button
          key={p.type}
          disabled={disabled}
          aria-label={p.name + ", " + p.points + " strokes"}
          aria-pressed={penalty === p.type}
          onClick={() =>
            onPenalty(p.type === penalty ? null : (p.type as PenaltyType))
          }
        >
          {p.type === "SKIP" ? "Skip" : "Chunder"} <b>{p.points}</b>
        </button>
      ))}
    </div>
  );
}

function ScoreActions({
  saving,
  saveLabel,
  onCancel,
  onSave,
}: {
  saving: boolean;
  saveLabel: string;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="flex gap-4 mt-5">
      <button
        className="px-3 text-sm text-[var(--color-text-secondary)]"
        disabled={saving}
        onClick={onCancel}
      >
        Cancel
      </button>
      <button
        className="btn-gradient flex-1 rounded-2xl py-4 text-lg"
        disabled={saving}
        onClick={onSave}
      >
        {saving ? "Saving…" : saveLabel}
      </button>
    </div>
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
  const [score, setScore] = useState(savedPenalty ? 0 : (previous ?? 0));
  const [penalty, setPenalty] = useState<PenaltyType | null>(
    savedPenalty?.type ?? null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pub = pubs.find((p) => p.hole === hole)?.name.split(",")[0];
  const selected =
    penalties.find((p) => p.type === penalty) ??
    (penalty ? savedPenalty : null);
  const saveLabel = previous == null ? "Log it" : "Update score";
  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      await onSave(hole, selected?.points ?? score, penalty);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t save. Try again.",
      );
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      title={["Hole " + hole, pub].filter(Boolean).join(" · ")}
      locked={saving}
      onClose={onClose}
    >
      <div className="score-drinks">
        <DrinkChoices hole={course} />
        <span className="stop-par">Par {course.par}</span>
      </div>
      <div className="score-entry">
        <div className="eyebrow text-[var(--color-text-secondary)] mb-3">
          {penalty ? "Penalty score" : "Sips taken"}
        </div>
        <Counter
          value={selected?.points ?? score}
          onChange={setScore}
          min={limits.minScore}
          max={limits.maxScore}
          disabled={saving || !!penalty}
          ariaLabel="Sips counter"
          centerControls
        />
        <p
          className="mt-3 text-sm text-[var(--color-accent)]"
          aria-live="polite"
        >
          {penalty
            ? "Replaces your sip count"
            : parDifference(score - course.par)}
        </p>
      </div>
      <ScorePresets
        par={course.par}
        parSelected={!penalty && score === course.par}
        penalties={penalties}
        penalty={penalty}
        disabled={saving}
        onPar={() => {
          setPenalty(null);
          setScore(course.par);
        }}
        onPenalty={setPenalty}
      />
      {error && (
        <p role="alert" className="mt-4 text-sm text-[var(--color-error)]">
          {error}
        </p>
      )}
      <ScoreActions
        saving={saving}
        saveLabel={saveLabel}
        onCancel={onClose}
        onSave={() => void save()}
      />
    </BottomSheet>
  );
}
