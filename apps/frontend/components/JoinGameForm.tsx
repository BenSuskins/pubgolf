"use client";

import { useState, useEffect, useRef, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { roundLabels } from "@/lib/roundLanguage";
import { joinGame } from "@/lib/api";
import { ApiError } from "@/lib/apiTransport";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Input } from "./ui/Input";
import { ErrorMessage } from "./ui/ErrorMessage";

function entryProblem(name: string, gameCode: string): string | null {
  if (name.trim().length < 2) {
    return "Your name needs at least 2 letters.";
  }
  if (!gameCode.trim()) return "Pop in the game code from your host.";
  return null;
}

const emptyFeedback = { message: "", offerRejoin: false };

function joinFailure(error: unknown, name: string, rejoining: boolean) {
  const nameTaken =
    error instanceof ApiError && error.reason === "duplicate-name";
  if (nameTaken && !rejoining)
    return {
      message: `There’s already a ${name} in this round. If that’s you, jump back in. If not, add an initial to your name.`,
      offerRejoin: true,
    };
  return {
    message:
      error instanceof Error
        ? error.message
        : "We couldn’t get you in. Try again.",
    offerRejoin: false,
  };
}

/** An invite link fills in the code, so the player only has a name to type. */
function useFocusWhenInvited(
  nameInputRef: RefObject<HTMLInputElement | null>,
  invited: boolean,
) {
  useEffect(() => {
    if (!invited) return;
    // Let the entry transition finish before opening a mobile keyboard.
    const timer = setTimeout(() => nameInputRef.current?.focus(), 250);
    return () => clearTimeout(timer);
  }, [nameInputRef, invited]);
}

export function JoinGameForm({ invitedTo }: { invitedTo?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [gameCode, setGameCode] = useState(invitedTo?.toUpperCase() ?? "");
  const [feedback, setFeedback] = useState(emptyFeedback);
  const [loading, setLoading] = useState(false);
  const { setGameSession } = useLocalStorage();
  const nameInputRef = useRef<HTMLInputElement>(null);

  useFocusWhenInvited(nameInputRef, !!invitedTo);

  const join = async (rejoin: boolean) => {
    setFeedback(emptyFeedback);

    const problem = entryProblem(name, gameCode);
    if (problem) {
      setFeedback({ message: problem, offerRejoin: false });
      return;
    }

    setLoading(true);
    try {
      const response = await joinGame(
        gameCode.trim().toUpperCase(),
        name.trim(),
        rejoin,
      );
      setGameSession(response.gameCode, response.playerId);
      router.push("/game");
      router.refresh();
    } catch (err) {
      setFeedback(joinFailure(err, name.trim(), rejoin));
    } finally {
      setLoading(false);
    }
  };

  const clearEntryFeedback = () => {
    setFeedback(emptyFeedback);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void join(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      onChange={clearEntryFeedback}
      className="stack"
    >
      <Input
        id="game-code"
        label={roundLabels.gameCode}
        type="text"
        value={gameCode}
        onChange={(e) => setGameCode(e.target.value.toUpperCase())}
        placeholder="e.g. PAR780"
        autoComplete="off"
        disabled={loading}
        className="font-display"
        fullWidth
      />
      <Input
        ref={nameInputRef}
        id="join-name"
        label="Your name"
        autoComplete="nickname"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Big Dave"
        disabled={loading}
        fullWidth
      />
      {feedback.message && <ErrorMessage message={feedback.message} />}
      {feedback.offerRejoin && (
        <button
          type="button"
          onClick={() => void join(true)}
          disabled={loading}
          className="btn-main btn-gradient"
        >
          That’s me, let me back in
        </button>
      )}
      <button
        type="submit"
        disabled={loading}
        className={feedback.offerRejoin ? "btn-quiet" : "btn-main btn-gradient"}
      >
        {loading ? "Joining…" : "Join the round"}
      </button>
    </form>
  );
}
