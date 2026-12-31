"use client";

import { useState, useEffect, useRef, type RefObject } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { roundLabels } from "@/lib/roundLanguage";
import { joinGame } from "@/lib/api";
import { ApiError } from "@/lib/apiTransport";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { ErrorMessage } from "./ui/ErrorMessage";

function entryProblem(name: string, gameCode: string): string | null {
  if (name.trim().length < 2) {
    return "Enter a name with at least 2 characters.";
  }
  if (!gameCode.trim()) return "Enter the game code to join the round.";
  return null;
}

const emptyFeedback = { message: "", offerRejoin: false };

function joinFailure(error: unknown, rejoining: boolean) {
  return {
    message:
      error instanceof Error
        ? error.message
        : "Couldn't join the round. Try again.",
    offerRejoin:
      !rejoining &&
      error instanceof ApiError &&
      error.reason === "duplicate-name",
  };
}

/** An invite link fills in the code, so the player only has a name to type. */
function useFocusWhenInvited(
  nameInputRef: RefObject<HTMLInputElement | null>,
  searchParams: { get: (name: string) => string | null },
) {
  useEffect(() => {
    const codeFromUrl = searchParams.get("gameCode");
    if (codeFromUrl) {
      // Let the entry transition finish before opening a mobile keyboard.
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [nameInputRef, searchParams]);
}

export function JoinGameForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [gameCode, setGameCode] = useState(
    () => searchParams.get("gameCode")?.toUpperCase() ?? "",
  );
  const [feedback, setFeedback] = useState(emptyFeedback);
  const [loading, setLoading] = useState(false);
  const { setGameSession } = useLocalStorage();
  const nameInputRef = useRef<HTMLInputElement>(null);

  useFocusWhenInvited(nameInputRef, searchParams);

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
      setFeedback(joinFailure(err, rejoin));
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
      className="space-y-4"
    >
      <Input
        id="game-code"
        label={roundLabels.gameCode}
        type="text"
        value={gameCode}
        onChange={(e) => setGameCode(e.target.value.toUpperCase())}
        placeholder="e.g. PAR780"
        disabled={loading}
        className="font-display text-lg tracking-[0.06em] text-[var(--color-accent)]"
        fullWidth
      />
      <Input
        ref={nameInputRef}
        id="join-name"
        label="Your Name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Big Dave"
        disabled={loading}
        fullWidth
      />
      {feedback.message && (
        <ErrorMessage message={feedback.message} variant="inline" />
      )}
      {feedback.offerRejoin && (
        <Button
          type="button"
          onClick={() => void join(true)}
          disabled={loading}
          variant="secondary"
          className="w-full"
        >
          That&apos;s me — rejoin as {name.trim()}
        </Button>
      )}
      <Button
        type="submit"
        disabled={loading}
        loading={loading}
        size="lg"
        className="w-full text-xl"
      >
        {loading ? "Joining..." : "Join the round →"}
      </Button>
    </form>
  );
}
