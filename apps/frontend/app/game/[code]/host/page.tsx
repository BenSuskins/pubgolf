'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { getGameState, getAvailableEvents, getRoute } from '@/lib/api';
import { HostControls } from '@/components/HostControls';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useGameStream } from '@/hooks/useGameStream';
import { GameEvent, GameState, ActiveEvent, RouteHole, PubLocation } from '@/lib/types';

export default function HostPanelPage() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [activeEvent, setActiveEvent] = useState<ActiveEvent | null>(null);
  const [gameStatus, setGameStatus] = useState<'ACTIVE' | 'COMPLETED'>('ACTIVE');
  const [loading, setLoading] = useState(true);
  // A failed load leaves nothing to show; a failed action just annotates the panel.
  const [loadError, setLoadError] = useState('');
  const [pubs, setPubs] = useState<PubLocation[]>([]);
  const [course, setCourse] = useState<RouteHole[]>([]);
  const router = useRouter();
  const params = useParams();
  const gameCode = (params.code as string) ?? '';
  const { getPlayerId, setGameSession, getGameCode: getStoredGameCode } = useLocalStorage();

  const handleGameStateUpdate = useCallback((state: GameState) => {
    setActiveEvent(state.activeEvent);
    setGameStatus(state.status);
    setCourse(state.holes);
  }, []);

  useGameStream({
    gameCode,
    onGameStateUpdate: handleGameStateUpdate,
    enabled: !loading && gameStatus !== 'COMPLETED',
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!gameCode) {
        router.push('/play');
        return;
      }

      try {
        const [state, eventsResponse] = await Promise.all([
          getGameState(gameCode),
          getAvailableEvents(gameCode),
        ]);

        setActiveEvent(state.activeEvent);
        setGameStatus(state.status);
        setCourse(state.holes);
        setEvents(eventsResponse.events);

        const playerId = getPlayerId();
        if (state.hostPlayerId !== playerId) {
          router.push(`/game`);
          return;
        }

        if (state.status === 'COMPLETED') {
          router.push(`/game`);
          return;
        }

        const storedCode = getStoredGameCode();
        if (playerId && (!storedCode || storedCode.toLowerCase() !== gameCode.toLowerCase())) {
          setGameSession(gameCode, playerId);
        }

        try {
          const routeData = await getRoute(gameCode);
          setPubs(routeData.pubs);
        } catch {
          setPubs([]);
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Couldn't load the host panel. Try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [gameCode, router, getPlayerId, getStoredGameCode, setGameSession]);

  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <p className="text-[var(--color-text-secondary)] animate-pulse">Loading host panel...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4">
        <ErrorMessage
          message={loadError}
          variant="card"
          action={{ label: 'Back to Leaderboard', onClick: () => router.push('/game') }}
        />
      </div>
    );
  }

  return (
    <main className="page-container flex min-h-full flex-col gap-5 py-6">
      <div>
        <Link
          href="/game"
          className="text-[13px] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] transition-colors"
        >
          ← Back to Leaderboard
        </Link>
      </div>

      <HostControls gameCode={gameCode} events={events} activeEvent={activeEvent}
        course={course} pubs={pubs} onChange={handleGameStateUpdate}
        onComplete={() => router.push('/game')} />
    </main>
  );
}
