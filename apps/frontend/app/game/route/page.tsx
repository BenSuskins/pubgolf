'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { setPubs, getGameState, getRoute } from '@/lib/api';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { PlaceSearchResult, Pub } from '@/lib/types';
import PubSearchAutocomplete from '@/components/PubSearchAutocomplete';
import PubSlotList from '@/components/PubSlotList';
import MiniMapPreview from '@/components/MiniMapPreview';
import { ErrorMessage } from '@/components/ui/ErrorMessage';

const REQUIRED_PUB_COUNT = 9;

export default function RouteBuilderPage() {
  const [selectedPubs, setSelectedPubs] = useState<Pub[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [editingExisting, setEditingExisting] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { getGameCode, getPlayerId } = useLocalStorage();

  useEffect(() => {
    const gameCode = getGameCode();
    const playerId = getPlayerId();
    if (!gameCode || !playerId) {
      router.push('/play');
      return;
    }

    let cancelled = false;
    const checkAccess = async () => {
      try {
        const state = await getGameState(gameCode);
        // Only the host can save a route; bounce everyone else up front
        // instead of letting them build nine pubs and fail at save time.
        if (state.hostPlayerId !== playerId) {
          router.push('/game');
          return;
        }
        try {
          const routeData = await getRoute(gameCode);
          if (!cancelled && routeData.pubs.length > 0) {
            setSelectedPubs(
              routeData.pubs.map(({ name, latitude, longitude }) => ({ name, latitude, longitude }))
            );
            setEditingExisting(true);
          }
        } catch {
          // No existing route to prefill - start fresh.
        }
      } catch {
        router.push('/game');
        return;
      } finally {
        if (!cancelled) setCheckingAccess(false);
      }
    };
    checkAccess();
    return () => {
      cancelled = true;
    };
  }, [getGameCode, getPlayerId, router]);

  const handlePubSelect = (place: PlaceSearchResult) => {
    if (selectedPubs.length < REQUIRED_PUB_COUNT) {
      setSelectedPubs([
        ...selectedPubs,
        { name: place.name, latitude: place.latitude, longitude: place.longitude },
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
      router.push('/play');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await setPubs(gameCode, playerId, selectedPubs);
      router.push('/game');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the pub route. Try again.");
      setSaving(false);
    }
  };

  if (checkingAccess) {
    return (
      <main className="min-h-full flex items-center justify-center">
        <p
          className="text-[var(--color-text-secondary)] animate-pulse"
          role="status"
          aria-live="polite"
        >
          Loading pub route...
        </p>
      </main>
    );
  }

  return (
    <main className="page-container min-h-full flex flex-col py-6">
      <div className="space-y-4 flex-1 flex flex-col">
        <div>
          <Link
            href="/game"
            className="round-back"
          >
            ← Skip for now
          </Link>
          <div className="current-stop mt-3">
            <p className="eyebrow">{selectedPubs.length} of {REQUIRED_PUB_COUNT} pubs</p>
            <h1 className="font-display">{editingExisting ? 'Edit pub route' : 'Add pub route'}</h1>
            <p className="text-sm text-[var(--color-text-outline)]">
              {selectedPubs.length === REQUIRED_PUB_COUNT
                ? 'Check the order before saving.'
                : 'Choose a pub for hole ' + (selectedPubs.length + 1) + '.'}
            </p>
          </div>
        </div>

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
              onClick={handleSaveRoute}
              disabled={saving || selectedPubs.length !== REQUIRED_PUB_COUNT}
              className="w-full py-[18px] px-4 btn-gradient rounded-2xl text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
            >
              {saving
                ? 'Saving…'
                : selectedPubs.length === REQUIRED_PUB_COUNT
                  ? 'Save pub route'
                  : `Save pub route (${selectedPubs.length}/${REQUIRED_PUB_COUNT})`}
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
