"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, getGameState, getRoute } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { shortPubName } from "@/lib/walking";
import { ChevronIcon } from "./icons";

/** Where a saved player is up to, or null when their round is over or gone. */
async function findRound(code: string, playerId: string) {
  const state = await getGameState(code);
  const player = state.players.find((candidate) => candidate.id === playerId);
  if (!player) return "left" as const;
  if (state.status !== "ACTIVE") return null;
  const pubs = await getRoute(code)
    .then((route) => route.pubs)
    .catch(() => []);
  const pub = pubs.find((candidate) => candidate.hole === player.currentHole);
  const place = `Hole ${player.currentHole}${pub ? " at " + shortPubName(pub.name) : ""}`;
  const count = state.players.length;
  return `${place} · ${count} ${count === 1 ? "player" : "players"}`;
}

/** Takes a player who closed the app straight back to their round. */
export function ResumeRound() {
  const [summary, setSummary] = useState<string | null>(null);
  const { getGameCode, getPlayerId, clearSession } = useLocalStorage();

  useEffect(() => {
    const code = getGameCode();
    const playerId = getPlayerId();
    if (!code || !playerId) return;

    let cancelled = false;
    findRound(code, playerId)
      .then((found) => {
        if (cancelled) return;
        if (found === "left") clearSession();
        else setSummary(found);
      })
      .catch((err) => {
        if (!cancelled && err instanceof ApiError && err.status === 404)
          clearSession();
      });
    return () => {
      cancelled = true;
    };
  }, [getGameCode, getPlayerId, clearSession]);

  if (!summary) return null;
  return (
    <Link href="/game" className="resume-round">
      <span className="menu-text">
        <strong>Pick up where you left off</strong>
        <span>{summary}</span>
      </span>
      <ChevronIcon />
    </Link>
  );
}
