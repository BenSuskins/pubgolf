"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { roundLabels } from "@/lib/roundLanguage";
import { joinGame } from "@/lib/api";
import { ApiError } from "@/lib/apiTransport";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { ErrorMessage } from "./ui/ErrorMessage";

export function JoinGameForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [gameCode, setGameCode] = useState(
    () => searchParams.get("gameCode")?.toUpperCase() ?? "",
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [offerRejoin, setOfferRejoin] = useState(false);
  const { setGameSession } = useLocalStorage();
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const codeFromUrl = searchParams.get("gameCode");
    if (codeFromUrl) {
      // Let the entry transition finish before opening a mobile keyboard.
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const join = async (rejoin: boolean) => {
    setError("");
    setOfferRejoin(false);

    if (name.trim().length < 2) {
      setError("Enter a name with at least 2 characters.");
      return;
    }

    if (!gameCode.trim()) {
      setError("Enter the game code to join the round.");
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
      const message =
        err instanceof Error
          ? err.message
          : "Couldn't join the round. Try again.";
      setError(message);
      // A duplicate name usually means the same person on a new device or after
      // cleared storage; offer to reclaim the player instead of dead-ending.
      if (
        !rejoin &&
        err instanceof ApiError &&
        err.reason === "duplicate-name"
      ) {
        setOfferRejoin(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await join(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
      {error && <ErrorMessage message={error} variant="inline" />}
      {offerRejoin && (
        <Button
          type="button"
          onClick={() => join(true)}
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
