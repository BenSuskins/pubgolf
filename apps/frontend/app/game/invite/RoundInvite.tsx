"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useGameStream } from "@/hooks/useGameStream";
import type { GameState } from "@/lib/types";

const QRCode = dynamic(() => import("react-qr-code"), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ width: 160, height: 160 }} />,
});

const subscribe = () => () => {};

export function RoundInvite({ initialGame }: { initialGame: GameState }) {
  const [game, setGame] = useState(initialGame);
  const [message, setMessage] = useState("");
  const origin = useSyncExternalStore(
    subscribe,
    () => location.origin,
    () => "",
  );
  const guests = game.players.filter(
    (player) => player.id !== game.hostPlayerId,
  );
  const gameCode = game.gameCode.toUpperCase();
  const url = origin + "/play?gameCode=" + gameCode;
  const { connectionError } = useGameStream({
    gameCode,
    onGameStateUpdate: setGame,
    enabled: game.status === "ACTIVE",
  });

  async function share() {
    try {
      // Desktop browsers may not offer the share sheet.
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: "Pub Golf",
          text: "Join my round · " + gameCode,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Invite link copied");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessage(url);
    }
  }

  return (
    <main className="club-page">
      <div className="club-entry text-center">
        <h1 className="font-display text-4xl">Your round is ready</h1>
        {game.status === "ACTIVE" && (
          <>
            <div className="club-pass">
              <div className="flex justify-between items-center">
                <span className="eyebrow">Game code</span>
                <span className="club-stamp">HOST</span>
              </div>
              <strong className="font-display">{gameCode}</strong>
              <div className="border-t border-dashed pt-4 mt-3">
                <div className="mx-auto size-40">
                  {origin && (
                    <QRCode
                      value={url}
                      size={160}
                      bgColor="#f6ebd2"
                      fgColor="#113327"
                      aria-label="Scan to join this round"
                    />
                  )}
                </div>
                <p className="mt-2 text-sm">
                  Scan to join or enter the game code
                </p>
              </div>
            </div>
            <button className="club-action glass" onClick={() => void share()}>
              Share invite
            </button>
            {message && (
              <p role="status" className="break-all">
                {message}
              </p>
            )}
          </>
        )}
        <Link href="/game" className="club-action btn-gradient" replace>
          Go to leaderboard →
        </Link>
        {guests.length > 0 && (
          <section aria-label="Players who joined" aria-live="polite">
            <h2 className="eyebrow mb-3">Joined</h2>
            <ul className="flex flex-wrap justify-center gap-2">
              {guests.map((player) => (
                <li className="club-player glass" key={player.id}>
                  {player.name}
                </li>
              ))}
            </ul>
          </section>
        )}
        {connectionError && <p role="status">{connectionError}</p>}
      </div>
    </main>
  );
}
