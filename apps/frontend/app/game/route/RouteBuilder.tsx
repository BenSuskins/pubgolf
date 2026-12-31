"use client";

import { useState } from "react";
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
  pubs,
  onRemoveLast,
}: {
  pubs: Pub[];
  onRemoveLast: () => void;
}) {
  return (
    <section className="stack-tight">
      <h2 className="eyebrow">Your route so far</h2>
      <ol className="pub-list" aria-label="Your route so far">
        {pubs.map((pub, index) => (
          <li key={index}>
            <span className="stop-number" aria-hidden="true">
              {index + 1}
            </span>
            <span>{pub.name}</span>
            {/* Removing from the middle would move every later hole. */}
            {index === pubs.length - 1 && (
              <button
                type="button"
                data-danger
                onClick={onRemoveLast}
                aria-label={`Remove ${pub.name}`}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function RouteBuilder({ initialPubs }: { initialPubs: Pub[] }) {
  const [pubs, setSelectedPubs] = useState<Pub[]>(initialPubs);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { getGameCode, getPlayerId } = useLocalStorage();
  const complete = pubs.length === REQUIRED_PUB_COUNT;

  const add = ({ name, latitude, longitude }: PlaceSearchResult) =>
    setSelectedPubs((current) =>
      [...current, { name, latitude, longitude }].slice(0, REQUIRED_PUB_COUNT),
    );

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
          {!complete && (
            <PubSearchAutocomplete
              onSelect={add}
              biasLatitude={pubs[0]?.latitude}
              biasLongitude={pubs[0]?.longitude}
            />
          )}
          {pubs.length > 0 && (
            <RouteSoFar
              pubs={pubs}
              onRemoveLast={() => setSelectedPubs(pubs.slice(0, -1))}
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
