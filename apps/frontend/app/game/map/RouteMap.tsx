"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BackLink } from "@/components/BackLink";
import { DrinkChoices } from "@/components/DrinkChoices";
import { MessagePage } from "@/components/MessagePage";
import { getRoute } from "@/lib/api";
import type { GameState, PubLocation, RouteData } from "@/lib/types";
import { shortPubName, walkingDirections } from "@/lib/walking";

const GameMap = dynamic(() => import("@/components/GameMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center" role="status">
      Loading the map…
    </div>
  ),
});

type Props = {
  game: GameState;
  playerId: string;
  initialRoute: RouteData | null;
};

function useUserLocation() {
  const [location, setLocation] = useState<[number, number]>();
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setLocation([coords.longitude, coords.latitude]),
      // The map works without it, and the player chose not to share it.
      () => {},
    );
  }, []);
  return location;
}

function PubCard({
  pub,
  game,
  isCurrent,
}: {
  pub: PubLocation;
  game: GameState;
  isCurrent: boolean;
}) {
  const hole = game.holes.find((candidate) => candidate.hole === pub.hole);
  const directions = walkingDirections(pub);
  return (
    <section className="map-card" aria-label="Selected pub" aria-live="polite">
      <p className="eyebrow">
        {isCurrent && "You’re here · "}Hole {pub.hole}
        {hole && " · Par " + hole.par}
      </p>
      <h1 className="font-display">{shortPubName(pub.name)}</h1>
      {hole && <DrinkChoices hole={hole} />}
      {directions && (
        <a
          className="btn-main btn-gradient"
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
        >
          Walk there
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </section>
  );
}

export default function RouteMap({ game, playerId, initialRoute }: Props) {
  const [route, setRoute] = useState(initialRoute);
  const [loading, setLoading] = useState(false);
  const userLocation = useUserLocation();
  const player = game.players.find((candidate) => candidate.id === playerId);
  const currentHole =
    game.status === "ACTIVE" ? player?.currentHole : undefined;
  const [selected, setSelected] = useState(currentHole ?? 1);

  const retry = useCallback(async () => {
    setLoading(true);
    try {
      setRoute(await getRoute(game.gameCode));
    } catch {
      setRoute(null);
    } finally {
      setLoading(false);
    }
  }, [game.gameCode]);

  if (!route)
    return (
      <MessagePage
        title="The map won’t load"
        detail="Check your signal and try again. Your scores are safe."
      >
        <button
          type="button"
          className="btn-main btn-gradient"
          disabled={loading}
          onClick={() => void retry()}
        >
          {loading ? "Loading…" : "Try again"}
        </button>
        <BackLink href="/game" label="Back to the round" />
      </MessagePage>
    );
  if (!route.pubs.length)
    return (
      <MessagePage
        title="No pubs yet"
        detail="Your host hasn’t added a pub route to this round."
      >
        <BackLink href="/game" label="Back to the round" />
      </MessagePage>
    );

  const pub = route.pubs.find((p) => p.hole === selected) ?? route.pubs[0];
  return (
    <main className="map-page">
      <GameMap
        routeData={route}
        userLocation={userLocation}
        selectedHole={pub.hole}
        playedHoles={player?.scores.flatMap((score, index) =>
          score == null ? [] : [index + 1],
        )}
        onSelect={setSelected}
      />
      <BackLink href="/game?open=route" label="Pub route" />
      <noscript>
        <ol>
          {route.pubs.map((stop) => (
            <li key={stop.hole}>{stop.name}</li>
          ))}
        </ol>
      </noscript>
      <PubCard pub={pub} game={game} isCurrent={pub.hole === currentHole} />
    </main>
  );
}
