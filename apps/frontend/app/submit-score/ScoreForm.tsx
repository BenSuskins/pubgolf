"use client";

import { defaultLimits, type ScoreLimits } from "@/lib/roundRules";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { PenaltyOption } from "@/lib/api";
import { submitScore, getRoute } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { usePenaltyOptions } from "@/hooks/usePenaltyOptions";
import type {
  GameState,
  Player,
  PenaltyType,
  PubLocation,
  RouteHole,
} from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { Counter } from "@/components/ui/Counter";
import { DrinkChoices } from "@/components/DrinkChoices";
import { HoleChips } from "@/components/HoleChips";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

type Props = {
  limits?: ScoreLimits;
  initialPubs?: PubLocation[];
  initialPenalties: PenaltyOption[] | null;
  initialGame: GameState;
  initialPlayer: Player;
};

function usePubs(initial?: PubLocation[]): PubLocation[] {
  const [pubs, setPubs] = useState(initial ?? []);
  const { getGameCode } = useLocalStorage();

  useEffect(() => {
    const gameCode = getGameCode();
    if (!initial && gameCode)
      getRoute(gameCode)
        .then((route) => setPubs(route.pubs))
        .catch(() => {});
  }, [getGameCode, initial]);

  return pubs;
}

/** Sends the score, then returns to the leaderboard. Without a round, it goes to the entry page. */
function useScoreSubmission() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { getGameCode, getPlayerId } = useLocalStorage();

  useEffect(() => {
    if (!getGameCode() || !getPlayerId()) router.push("/play");
  }, [getGameCode, getPlayerId, router]);

  const submit = async (
    hole: number,
    score: number,
    penaltyType: PenaltyType | null,
  ) => {
    setError("");
    const gameCode = getGameCode();
    const playerId = getPlayerId();
    if (!gameCode || !playerId) {
      router.push("/play");
      return;
    }

    setSubmitting(true);
    try {
      await submitScore(gameCode, playerId, hole, score, penaltyType);

      // Redirect immediately - SSE will update the scoreboard
      router.push("/game");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't log your score. Try again.",
      );
      setSubmitting(false);
    }
  };

  return { error, submitting, submit };
}

function HoleHeader({
  number,
  course,
  par,
  pubName,
}: {
  number: number;
  course?: RouteHole;
  par?: number;
  pubName?: string;
}) {
  return (
    <div>
      <Link href="/game" className="round-back">
        ← Back to Leaderboard
      </Link>
      <div className="current-stop mt-3">
        <p className="eyebrow">
          {par !== undefined ? `Par ${par} · ` : ""}how many did it take?
        </p>
        <h1 className="font-display">
          HOLE {number}
          {pubName ? ` · ${pubName}` : ""}
        </h1>
        {course && <DrinkChoices hole={course} />}
      </div>
    </div>
  );
}

function ParReadout({ score, par }: { score: number; par: number }) {
  if (score === par) {
    return <p className="text-sm text-[var(--color-accent)]">On par</p>;
  }
  if (score < par) {
    return (
      <p className="text-sm text-[var(--color-success)] font-medium">
        {par - score} under par
      </p>
    );
  }
  return (
    <p className="text-sm text-[var(--color-error)] font-medium">
      {score - par} over par
    </p>
  );
}

type ActionButtonProps = {
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
};

function ParButton({
  par,
  selected,
  disabled,
  onClick,
}: ActionButtonProps & { par: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Set score to par (${par} ${par === 1 ? "stroke" : "strokes"})`}
      disabled={disabled}
      className={`rounded-[14px] py-3.5 px-2 text-center transition-all ${
        selected
          ? "bg-[rgba(201,162,75,0.1)] border-[1.5px] border-[var(--color-accent)]"
          : "glass hover:bg-[var(--color-surface-hover)]"
      } disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <span className="font-display text-xl text-[var(--color-accent)] block">
        {par}
      </span>
      <span className="text-xs text-[var(--color-text-secondary)] block mt-1">
        Par
      </span>
    </button>
  );
}

function PenaltyButton({
  option,
  selected,
  disabled,
  onClick,
}: ActionButtonProps & { option: PenaltyOption }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      disabled={disabled}
      className={`rounded-[14px] py-3.5 px-2 text-center transition-all ${
        selected
          ? "surface-danger ring-1 ring-[var(--color-error)]"
          : "glass hover:bg-[var(--color-surface-hover)] border-[var(--color-danger-border-strong)]"
      }`}
    >
      <span className="font-display text-xl text-[var(--color-error)] block">
        +{option.points}
      </span>
      <span className="text-xs text-[var(--color-text-secondary)] block mt-1">
        {option.name}
      </span>
    </button>
  );
}

type QuickActionsProps = {
  par: number | undefined;
  score: number;
  penaltyType: PenaltyType | null;
  penaltyOptions: PenaltyOption[];
  submitting: boolean;
  onPar: (par: number) => void;
  onTogglePenalty: (type: PenaltyType) => void;
};

function QuickActions({
  par,
  score,
  penaltyType,
  penaltyOptions,
  submitting,
  onPar,
  onTogglePenalty,
}: QuickActionsProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="eyebrow block mb-2.5 text-[var(--color-text-muted)]">
        Quick Actions
      </legend>
      {penaltyOptions.length === 0 && par === undefined ? (
        <div className="py-2">
          <EmptyState icon="✅" description="No quick actions available" />
        </div>
      ) : (
        <div className="grid grid-cols-2 min-[360px]:grid-cols-3 gap-2.5">
          {par !== undefined && (
            <ParButton
              par={par}
              selected={score === par && !penaltyType}
              disabled={submitting || !!penaltyType}
              onClick={() => onPar(par)}
            />
          )}
          {penaltyOptions.map((option) => (
            <PenaltyButton
              key={option.type}
              option={option}
              selected={penaltyType === option.type}
              disabled={submitting}
              onClick={() => onTogglePenalty(option.type as PenaltyType)}
            />
          ))}
        </div>
      )}
    </fieldset>
  );
}

export default function ScoreForm({
  limits = defaultLimits,
  initialPubs,
  initialPenalties,
  initialGame,
  initialPlayer,
}: Props) {
  const [hole, setHole] = useState(() => initialPlayer.currentHole);
  const [score, setScore] = useState(
    () => initialPlayer.scores[initialPlayer.currentHole - 1] ?? 0,
  );
  const [penaltyType, setPenaltyType] = useState<PenaltyType | null>(null);
  const [pars] = useState<number[]>(() =>
    initialGame.holes.map((hole) => hole.par),
  );
  const [playerScores] = useState<(number | null)[]>(initialPlayer.scores);
  const { error, submitting, submit } = useScoreSubmission();
  const penaltyOptions = usePenaltyOptions(initialPenalties);
  const pubs = usePubs(initialPubs);

  const selectedPenalty = penaltyOptions.find((p) => p.type === penaltyType);
  const displayedScore = selectedPenalty?.points ?? score;
  const handleHoleSelect = (selectedHole: number) => {
    setHole(selectedHole);
    setScore(playerScores[selectedHole - 1] ?? 0);
    setPenaltyType(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit(hole, displayedScore, penaltyType);
  };

  const togglePenalty = (type: PenaltyType) => {
    setPenaltyType(penaltyType === type ? null : type);
  };

  const currentPar = pars.at(hole - 1);
  return (
    <main className="min-h-full flex flex-col p-5 md:p-8 max-w-5xl mx-auto w-full">
      <div className="space-y-5 flex-1">
        <HoleHeader
          number={hole}
          course={initialGame.holes.at(hole - 1)}
          par={currentPar}
          pubName={pubs.find((pub) => pub.hole === hole)?.name.split(",")[0]}
        />

        <HoleChips
          selectedHole={hole}
          scores={playerScores}
          pars={pars}
          onSelect={handleHoleSelect}
          disabled={submitting}
        />

        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-5 md:grid-cols-2"
        >
          <Card padding="lg" className="flex flex-col items-center">
            <Counter
              label={penaltyType ? "Penalty score" : "Sips taken"}
              value={displayedScore}
              onChange={setScore}
              min={limits.minScore}
              max={limits.maxScore}
              disabled={submitting || !!penaltyType}
              ariaLabel="Sips counter"
              centerControls
            />
            <div className="mt-4 text-center" aria-live="polite">
              {currentPar !== undefined && !penaltyType && score !== 0 && (
                <ParReadout score={score} par={currentPar} />
              )}
            </div>
          </Card>

          <QuickActions
            par={currentPar}
            score={score}
            penaltyType={penaltyType}
            penaltyOptions={penaltyOptions}
            submitting={submitting}
            onPar={setScore}
            onTogglePenalty={togglePenalty}
          />

          {error && (
            <div className="md:col-span-2">
              <ErrorMessage message={error} variant="inline" />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full md:col-span-2 md:max-w-md md:justify-self-end py-[19px] px-4 btn-gradient rounded-2xl text-[19px] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
          >
            {submitting ? "Saving…" : "Log it"}
          </button>
        </form>
      </div>
    </main>
  );
}
