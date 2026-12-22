"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CreateGameForm } from "@/components/CreateGameForm";
import { JoinGameForm } from "@/components/JoinGameForm";
import { ClubHero } from "./ClubHero";
import { GolfBallLogo } from "./GolfBallLogo";
import { getGameState, ApiError } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";

type Mode = "host" | "join";

function ResumeBanner() {
  const [resumeCode, setResumeCode] = useState<string | null>(null);
  const { getGameCode, getPlayerId, clearSession } = useLocalStorage();

  useEffect(() => {
    const code = getGameCode();
    const playerId = getPlayerId();
    if (!code || !playerId) return;

    let cancelled = false;
    getGameState(code)
      .then((state) => {
        if (cancelled) return;
        const stillInGame = state.players.some(
          (player) => player.id === playerId,
        );
        if (state.status === "ACTIVE" && stillInGame) {
          setResumeCode(state.gameCode);
        } else if (!stillInGame) {
          clearSession();
        }
      })
      .catch((err) => {
        if (!cancelled && err instanceof ApiError && err.status === 404) {
          clearSession();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [getGameCode, getPlayerId, clearSession]);

  if (!resumeCode) return null;

  return (
    <Link
      href="/game"
      className="block glass rounded-[14px] px-4 py-3 text-center border border-[var(--color-border-gold)] hover:bg-[var(--color-surface-hover)] transition-colors"
    >
      <span className="text-[13px] text-[var(--color-text-secondary)]">
        You&apos;re in round{" "}
      </span>
      <span className="font-display text-[15px] tracking-[0.06em] text-[var(--color-accent)]">
        {resumeCode.toUpperCase()}
      </span>
      <span className="text-[13px] text-[var(--color-text-secondary)]">
        {" "}
        — resume →
      </span>
    </Link>
  );
}

type EntryProps = {
  holeCount?: number;
  trackCount?: number;
  penaltyNames?: string[];
};

export function HomeGameEntry({
  holeCount = 9,
  trackCount,
  penaltyNames,
}: EntryProps = {}) {
  const searchParams = useSearchParams();
  const invite = searchParams.get("gameCode");
  const requested = invite ? "join" : searchParams.get("mode");
  const [selected, select] = useState<Mode | null>(null);
  const mode =
    requested === "host" || requested === "join" ? requested : selected;
  const joining = mode === "join";

  if (!mode)
    return (
      <ClubHero>
        <ResumeBanner />
        <button
          className="club-action btn-gradient"
          onClick={() => select("join")}
        >
          Join a round
        </button>
        <button className="club-action glass" onClick={() => select("host")}>
          Host a round
        </button>
        <Link className="club-help" href="/how-to-play">
          First time? Learn the rules
        </Link>
      </ClubHero>
    );

  return (
    <div className="club-entry" key={mode}>
      <div className="club-top">
        {selected && !requested ? (
          <button onClick={() => select(null)}>← Back</button>
        ) : (
          <Link href="/">← Home</Link>
        )}
        <Link href="/how-to-play">How to play</Link>
      </div>
      <ResumeBanner />
      <div className="club-heading">
        <p className="eyebrow flex items-center gap-2">
          <GolfBallLogo size={20} /> Pub Golf · {holeCount} holes
        </p>
        <h1 className="font-display">
          {joining ? "Join a round" : "Host a round"}
        </h1>
      </div>
      {joining ? (
        <>
          <p>
            {invite
              ? "Your code is ready. Add your name to join."
              : "Enter the game code from your host."}
          </p>
          <JoinGameForm key={invite} />
        </>
      ) : (
        <CreateGameForm trackCount={trackCount} penaltyNames={penaltyNames} />
      )}
      <Link
        className="club-help"
        href={joining ? "/play?mode=host" : "/play?mode=join"}
      >
        {joining ? "Host a round instead" : "Join a round instead"}
      </Link>
    </div>
  );
}
