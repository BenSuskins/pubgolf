"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { roundLabels } from "@/lib/roundLanguage";
import { getRoute } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { RouteData } from "@/lib/types";
import dynamic from "next/dynamic";

const GameMap = dynamic(() => import("@/components/GameMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full grid place-items-center" role="status">
      Loading map…
    </div>
  ),
});

const NO_ROUTE = "The host has not added a pub route yet.";

function LoadingMap() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[var(--color-text-secondary)]">Loading map...</p>
      </div>
    </div>
  );
}

function MapUnavailable({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  const isTransient = error !== NO_ROUTE;
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] p-4">
      <div className="max-w-md w-full text-center space-y-4">
        <div className="text-4xl">🗺️</div>
        <h1 className="round-title">Map unavailable</h1>
        <p className="text-[var(--color-text-secondary)]">
          {error || "Couldn't load the map. Try again."}
        </p>
        <div className="flex flex-col gap-3">
          {isTransient && (
            <button
              onClick={onRetry}
              className="inline-block px-6 py-3 btn-gradient rounded-lg"
            >
              Try Again
            </button>
          )}
          <Link
            href="/game"
            className="inline-block px-6 py-3 glass rounded-lg border border-[var(--color-border)]"
          >
            Back to Leaderboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RouteMap({
  initialRoute,
}: {
  initialRoute: RouteData | null;
}) {
  const [routeData, setRouteData] = useState(initialRoute);
  const [userLocation, setUserLocation] = useState<
    [number, number] | undefined
  >();
  const [loading, setLoading] = useState(!initialRoute);
  const [error, setError] = useState(
    initialRoute?.pubs.length === 0 ? NO_ROUTE : "",
  );
  const router = useRouter();
  const { getGameCode } = useLocalStorage();

  const fetchRouteData = useCallback(async () => {
    const gameCode = getGameCode();
    if (!gameCode) {
      router.push("/play");
      return;
    }

    try {
      const data = await getRoute(gameCode);
      setError("");
      if (data.pubs.length === 0) {
        setError(NO_ROUTE);
        return;
      }
      setRouteData(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't load the pub route. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [getGameCode, router]);

  useEffect(() => {
    if (!initialRoute) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes after the request, not during the effect
      void fetchRouteData();
    }

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([
            position.coords.longitude,
            position.coords.latitude,
          ]);
        },
        (err) => {
          console.log("Geolocation permission denied or unavailable:", err);
        },
      );
    }
  }, [fetchRouteData, initialRoute]);

  if (loading) return <LoadingMap />;

  if (error || !routeData) {
    return (
      <MapUnavailable
        error={error}
        onRetry={() => {
          setLoading(true);
          void fetchRouteData();
        }}
      />
    );
  }

  return (
    <div className="h-[calc(100dvh-5rem)] min-h-[28rem] flex flex-col bg-[var(--color-bg)]">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <Link href="/game" className="round-back">
          ← Back to Leaderboard
        </Link>
        <h1 className="round-title">{roundLabels.route}</h1>
      </header>

      <div className="min-h-0 flex-1">
        <noscript>
          <ol>
            {routeData.pubs.map((pub) => (
              <li key={pub.hole}>{pub.name}</li>
            ))}
          </ol>
        </noscript>
        <GameMap routeData={routeData} userLocation={userLocation} />
      </div>
    </div>
  );
}
