"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setPubs } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { PlaceSearchResult, Pub } from "@/lib/types";
import PubSearchAutocomplete from "@/components/PubSearchAutocomplete";
import PubSlotList from "@/components/PubSlotList";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import dynamic from "next/dynamic";

const MiniMapPreview = dynamic(() => import("@/components/MiniMapPreview"), {
  ssr: false,
  loading: () => (
    <div
      className="h-64 lg:h-[32rem] rounded-2xl grid place-items-center"
      role="status"
    >
      Loading map…
    </div>
  ),
});

const REQUIRED_PUB_COUNT = 9;

function RouteHeader({ title, pubCount }: { title: string; pubCount: number }) {
  return (
    <div>
      <Link href="/game" className="round-back">
        ← Skip for now
      </Link>
      <div className="current-stop mt-3">
        <p className="eyebrow">
          {pubCount} of {REQUIRED_PUB_COUNT} pubs
        </p>
        <h1 className="font-display">{title}</h1>
        <p className="text-sm text-[var(--color-text-outline)]">
          {pubCount === REQUIRED_PUB_COUNT
            ? "Check the order before saving."
            : "Choose a pub for hole " + (pubCount + 1) + "."}
        </p>
      </div>
    </div>
  );
}

export default function RouteBuilder({ initialPubs }: { initialPubs: Pub[] }) {
  const [selectedPubs, setSelectedPubs] = useState<Pub[]>(initialPubs);
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const editingExisting = initialPubs.length > 0;
  const [error, setError] = useState("");
  const router = useRouter();
  const { getGameCode, getPlayerId } = useLocalStorage();

  const handlePubSelect = (place: PlaceSearchResult) => {
    if (selectedPubs.length < REQUIRED_PUB_COUNT) {
      setSelectedPubs([
        ...selectedPubs,
        {
          name: place.name,
          latitude: place.latitude,
          longitude: place.longitude,
        },
      ]);
    }
  };

  const handlePubRemove = (index: number) => {
    setSelectedPubs(selectedPubs.filter((_, i) => i !== index));
  };

  const handleSaveRoute = async () => {
    const gameCode = getGameCode();
    const playerId = getPlayerId();
    if (!gameCode || !playerId) {
      router.push("/play");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await setPubs(gameCode, playerId, selectedPubs);
      router.push("/game");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't save the pub route. Try again.",
      );
      setSaving(false);
    }
  };

  const isComplete = selectedPubs.length === REQUIRED_PUB_COUNT;
  const saveLabel = isComplete
    ? "Save pub route"
    : `Save pub route (${selectedPubs.length}/${REQUIRED_PUB_COUNT})`;

  return (
    <main className="page-container min-h-full flex flex-col py-6">
      <div className="space-y-4 flex-1 flex flex-col">
        <RouteHeader
          title={editingExisting ? "Edit pub route" : "Add pub route"}
          pubCount={selectedPubs.length}
        />

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <PubSearchAutocomplete
              value={searchQuery}
              onChange={setSearchQuery}
              onSelect={handlePubSelect}
              biasLatitude={selectedPubs[0]?.latitude}
              biasLongitude={selectedPubs[0]?.longitude}
            />

            {selectedPubs.length > 0 && (
              <PubSlotList pubs={selectedPubs} onRemove={handlePubRemove} />
            )}

            {error && <ErrorMessage message={error} variant="inline" />}

            <div className="flex-1" />

            <button
              type="button"
              onClick={() => void handleSaveRoute()}
              disabled={saving || !isComplete}
              className="w-full py-[18px] px-4 btn-gradient rounded-2xl text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
            >
              {saving ? "Saving…" : saveLabel}
            </button>
          </div>
          <div className="min-w-0 lg:sticky lg:top-6">
            {selectedPubs.length > 0 ? (
              <MiniMapPreview pubs={selectedPubs} />
            ) : (
              <div className="hidden lg:flex glass min-h-80 items-center justify-center rounded-2xl p-8 text-center text-[var(--color-text-secondary)]">
                Add your first pub to preview the pub route.
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
