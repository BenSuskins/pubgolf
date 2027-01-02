"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { setPubs } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { PlaceSearchResult, Pub } from "@/lib/types";
import { BackToRound } from "@/components/BackLink";
import PubSearchAutocomplete from "@/components/PubSearchAutocomplete";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

const MiniMapPreview = dynamic(() => import("@/components/MiniMapPreview"), {
  ssr: false,
});

const REQUIRED_PUB_COUNT = 9;
type RouteStop = { id: number; pub: Pub };
type Direction = "earlier" | "later";

function progress(count: number) {
  if (count === REQUIRED_PUB_COUNT)
    return "All nine stops are in. Check the order, then save.";
  return `${count} of ${REQUIRED_PUB_COUNT} added. Pick a pub for hole ${count + 1}.`;
}

function saveLabel(count: number, saving: boolean) {
  if (saving) return "Saving…";
  const missing = REQUIRED_PUB_COUNT - count;
  if (!missing) return "Save the route";
  return `${missing} more ${missing === 1 ? "pub" : "pubs"} to go`;
}

function RouteSoFar({
  stops,
  saving,
  onMove,
  onRemoveLast,
}: {
  stops: RouteStop[];
  saving: boolean;
  onMove: (index: number, direction: Direction) => void;
  onRemoveLast: () => void;
}) {
  const [announcement, setAnnouncement] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const focusMove = useRef<{ id: number; direction: Direction } | null>(null);

  useLayoutEffect(() => {
    const target = focusMove.current;
    if (!target) return;
    const row = list.current?.querySelector(`[data-stop-id="${target.id}"]`);
    const preferred = row?.querySelector<HTMLButtonElement>(
      `[data-direction="${target.direction}"]:not(:disabled)`,
    );
    const fallback = row?.querySelector<HTMLButtonElement>(
      "[data-direction]:not(:disabled)",
    );
    (preferred ?? fallback)?.focus();
    focusMove.current = null;
  }, [stops]);

  function move(index: number, direction: Direction) {
    focusMove.current = { id: stops[index].id, direction };
    onMove(index, direction);
    setAnnouncement(
      `${stops[index].pub.name} moved to hole ${index + (direction === "earlier" ? 0 : 2)}.`,
    );
  }

  return (
    <section className="stack-tight">
      <h2 className="eyebrow">Your route so far</h2>
      {stops.length > 1 && (
        <p className="text-sm">
          Move stops to change the hole order. Scores stay with their hole
          numbers.
        </p>
      )}
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <ol ref={list} className="pub-list" aria-label="Your route so far">
        {stops.map(({ id, pub }, index) => (
          <li key={id} className="route-stop" data-stop-id={id}>
            <span className="stop-number" aria-hidden="true">
              {index + 1}
            </span>
            <span>{pub.name}</span>
            <div className="route-stop-actions">
              {(["earlier", "later"] as const).map((direction) => (
                <button
                  key={direction}
                  type="button"
                  data-direction={direction}
                  disabled={
                    saving ||
                    (direction === "earlier"
                      ? index === 0
                      : index === stops.length - 1)
                  }
                  aria-label={`Move ${pub.name} ${direction} (hole ${index + 1})`}
                  onClick={() => move(index, direction)}
                >
                  <span aria-hidden="true">
                    {direction === "earlier" ? "↑" : "↓"}
                  </span>
                </button>
              ))}
              {index === stops.length - 1 && (
                <button
                  type="button"
                  data-danger
                  disabled={saving}
                  onClick={onRemoveLast}
                  aria-label={`Remove ${pub.name}`}
                >
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function RouteBuilder({ initialPubs }: { initialPubs: Pub[] }) {
  const [stops, setStops] = useState<RouteStop[]>(() =>
    initialPubs.map((pub, id) => ({ id, pub })),
  );
  const nextId = useRef(initialPubs.length);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { getGameCode, getPlayerId } = useLocalStorage();
  const pubs = useMemo(() => stops.map((stop) => stop.pub), [stops]);
  const complete = pubs.length === REQUIRED_PUB_COUNT;

  function add({ name, latitude, longitude }: PlaceSearchResult) {
    const stop = { id: nextId.current++, pub: { name, latitude, longitude } };
    setStops((current) => [...current, stop].slice(0, REQUIRED_PUB_COUNT));
  }

  function move(index: number, direction: Direction) {
    setStops((current) => {
      const destination = index + (direction === "earlier" ? -1 : 1);
      if (destination < 0 || destination >= current.length) return current;
      const next = [...current];
      [next[index], next[destination]] = [next[destination], next[index]];
      return next;
    });
  }

  const save = async () => {
    const gameCode = getGameCode();
    const playerId = getPlayerId();
    if (!gameCode || !playerId) {
      router.push("/");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await setPubs(gameCode, playerId, pubs);
      router.push("/game");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t save your route. Try again.",
      );
      setSaving(false);
    }
  };

  return (
    <main className="editor-page editor-wide">
      <BackToRound />
      <div>
        <h1 className="font-display">
          {initialPubs.length ? "Edit the pub route" : "Add your pubs"}
        </h1>
        <p role="status">{progress(pubs.length)}</p>
      </div>
      <div className="editor-columns">
        <div className="stack">
          {!complete && !saving && (
            <PubSearchAutocomplete
              onSelect={add}
              biasLatitude={pubs[0]?.latitude}
              biasLongitude={pubs[0]?.longitude}
            />
          )}
          {stops.length > 0 && (
            <RouteSoFar
              stops={stops}
              saving={saving}
              onMove={move}
              onRemoveLast={() => setStops((current) => current.slice(0, -1))}
            />
          )}
          {error && <ErrorMessage message={error} />}
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !complete}
            className="btn-main btn-gradient"
          >
            {saveLabel(pubs.length, saving)}
          </button>
        </div>
        {pubs.length > 0 && (
          <div className="route-map route-map-large">
            <MiniMapPreview pubs={pubs} />
          </div>
        )}
      </div>
    </main>
  );
}
