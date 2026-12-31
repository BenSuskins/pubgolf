"use client";

import { useState } from "react";
import { spinWheel } from "@/lib/api";
import { ApiError } from "@/lib/apiTransport";
import { wildcardLabel } from "@/lib/catalogCopy";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { Player, Randomise } from "@/lib/types";
import { SparkIcon } from "./icons";

const ENDED = "This round has finished, so you can’t draw a card now.";
const ALL_PLAYED =
  "You’ve played every hole, so there’s nothing left to draw for.";

type Props = {
  gameCode: string;
  player: Player;
  previous?: Randomise;
  onDraw?: (result: Randomise) => void;
  onBusy?: (busy: boolean) => void;
  onClose: () => void;
};

function WildcardDeck({ result }: { result?: Randomise }) {
  return (
    <span className="deal" data-open={!!result}>
      <span className="deal-card">
        <span className="deal-back" aria-hidden="true">
          <SparkIcon />
          <span className="font-display">
            WILD
            <br />
            CARD
          </span>
        </span>
        <span className="deal-face" aria-hidden={!result}>
          {result && (
            <>
              <span>Hole {result.hole}</span>
              <strong className="font-display">
                {wildcardLabel(result.result)}
              </strong>
              <SparkIcon size={30} />
            </>
          )}
        </span>
      </span>
    </span>
  );
}

function drawErrorMessage(error: unknown): string {
  if (!(error instanceof Error))
    return "We couldn’t draw your card. Try again.";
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
  previous,
  onDraw,
  onBusy,
  onClose,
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
    if (unavailable || busy || result || blocked || !hole) return;
    if (
      getGameCode()?.toLowerCase() !== gameCode.toLowerCase() ||
      getPlayerId() !== player.id
    ) {
      setError("You’ve switched rounds. Refresh before you draw.");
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

  if (!result && !hole) return <p>{ALL_PLAYED}</p>;
  return (
    <div className="wild-draw stack" aria-busy={busy}>
      <WildcardDeck result={result ?? undefined} />
      <p>
        {result
          ? `Play this card on hole ${result.hole}. It’s saved here if you need another look.`
          : "You get one card per round. It changes the rules for your next hole, so pick your moment."}
      </p>
      <p role="status" className="sr-only">
        {result && `Hole ${result.hole}: ${wildcardLabel(result.result)}`}
      </p>
      {error && !result && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {result ? (
        <button
          type="button"
          className="btn-main btn-gradient"
          onClick={onClose}
        >
          Back to the round
        </button>
      ) : (
        <button
          type="button"
          className="btn-main btn-gradient"
          onClick={() => void draw()}
          disabled={unavailable || busy || blocked}
        >
          {busy ? "Drawing…" : "Draw a card for hole " + hole}
        </button>
      )}
    </div>
  );
}
