"use client";

import { useEffect, useState } from "react";
import { getRandomiseOptions, spinWheel, type WheelOption } from "@/lib/api";
import { ApiError } from "@/lib/apiTransport";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { Player, Randomise } from "@/lib/types";

const ENDED = "This round has ended, so Wildcard is no longer available.";
const ALL_PLAYED = "You’ve played every hole.";

type Props = {
  gameCode: string;
  player: Player;
  options?: WheelOption[];
  previous?: Randomise;
  completed?: boolean;
  onDraw?: (result: Randomise) => void;
  onBusy?: (busy: boolean) => void;
};

export function WildcardDeck({ result }: { result?: Randomise }) {
  return (
    <span className="deal" data-open={!!result}>
      <span className="deal-card">
        <span className="deal-back" aria-hidden="true">
          <span className="deal-sun">✦</span>
          <span className="font-display">
            WILD
            <br />
            CARD
          </span>
          <span>✧　✦　✧</span>
        </span>
        <span className="deal-face" aria-hidden={!result}>
          {result && (
            <>
              <span aria-hidden="true">✦</span>
              <span className="eyebrow">
                Your wildcard · Hole {result.hole}
              </span>
              <strong className="font-display">{result.result}</strong>
              <span aria-hidden="true">✦</span>
            </>
          )}
        </span>
      </span>
    </span>
  );
}

function DrawOdds({ initial }: { initial?: WheelOption[] }) {
  const [options, setOptions] = useState(initial);
  useEffect(() => {
    if (initial) return;
    let active = true;
    getRandomiseOptions()
      .then((data) => {
        if (active) setOptions(data.options);
      })
      .catch(() => {
        if (active) setOptions([]);
      });
    return () => {
      active = false;
    };
  }, [initial]);
  const total = options?.reduce((sum, item) => sum + item.optionSize, 0);
  if (!total) return <div className="draw-odds" aria-hidden="true" />;
  return (
    <details className="draw-odds">
      <summary>Cards and odds</summary>
      {options?.map((item) => (
        <div key={item.option}>
          <span>{item.option}</span>
          <span>{((100 * item.optionSize) / total).toFixed(1)}%</span>
        </div>
      ))}
    </details>
  );
}

function drawErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "Couldn’t draw a card. Try again.";
  const refused = error instanceof ApiError && error.status === 409;
  if (!refused) return error.message;
  if (error.message.includes("completed game")) return ENDED;
  if (error.message.includes("already used"))
    return "You’ve already drawn a card. Refresh to see it.";
  if (error.message.includes("No more holes")) return ALL_PLAYED;
  return error.message;
}

export function WildcardDraw({
  gameCode,
  player,
  options,
  previous,
  completed,
  onDraw,
  onBusy,
}: Props) {
  const [drawn, setDrawn] = useState<Randomise>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const { getGameCode, getPlayerId } = useLocalStorage();
  const result = drawn ?? previous ?? player.randomise;
  const hole = player.scores.findIndex((score) => score == null) + 1;
  const unavailable = player.capabilities?.canDrawWildcard === false;

  async function draw() {
    if (unavailable || busy || result || blocked || !hole || completed) return;
    if (
      getGameCode()?.toLowerCase() !== gameCode.toLowerCase() ||
      getPlayerId() !== player.id
    ) {
      setError("Round changed. Refresh before drawing.");
      return;
    }
    setBusy(true);
    onBusy?.(true);
    setError("");
    try {
      const outcome = await spinWheel(gameCode, player.id);
      setDrawn(outcome);
      onDraw?.(outcome);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setBlocked(true);
      setError(drawErrorMessage(err));
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }

  if (!result && (completed || !hole))
    return <p>{completed ? ENDED : ALL_PLAYED}</p>;
  const drawLabel = busy ? "Drawing…" : "Draw for hole " + hole;
  return (
    <div className="wild-draw">
      <p>
        {result
          ? "Your card is saved. Open My wildcard to see it again."
          : "One draw per round. Your card applies to your first unplayed hole."}
      </p>
      <button
        className="deal-button"
        onClick={() => void draw()}
        disabled={unavailable || !!result || busy || blocked}
        aria-label={result ? "Wildcard used" : "Draw for hole " + hole}
        aria-busy={busy}
      >
        <WildcardDeck result={result ?? undefined} />
        <span className={result ? "deal-saved" : "btn-gradient"}>
          {result ? "Wildcard used" : drawLabel}
        </span>
      </button>
      <p role="status" className="sr-only">
        {result && "Hole " + result.hole + " · " + result.result}
      </p>
      {error && !result && <p role="alert">{error}</p>}
      {!blocked && <DrawOdds initial={options} />}
    </div>
  );
}
