'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { AnimatePresence } from 'motion/react';
import { getGameState, getPenaltyOptions, getRoute, submitScore, type PenaltyOption } from '@/lib/api';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useSessionStorage } from '@/hooks/useSessionStorage';
import { useGameStream } from '@/hooks/useGameStream';
import { Scoring } from '@/components/Scoring';
import { Leaderboard } from '@/components/Leaderboard';
import { RoundNavigation } from '@/components/RoundNavigation';
import { CelebrationScreen } from '@/components/CelebrationScreen';
import { EventNotificationOverlay } from '@/components/EventNotificationOverlay';
import { EventBanner } from '@/components/EventBanner';
import { Player, GameState, PenaltyType, PubLocation } from '@/lib/types';

export default function GameScreen({ initialGame, playerId, penalties: serverPenalties }: { penalties?: PenaltyOption[]; initialGame: GameState; playerId: string }) {
  const [game, setGame] = useState(initialGame);
  const [recoveredPenalties, setRecoveredPenalties] = useState<PenaltyOption[]>([]);
  const [refreshError, setRefreshError] = useState<'wake' | 'save' | null>(null);
  const [showCelebration, setShowCelebration] = useState(initialGame.status === 'COMPLETED');
  const [showEventNotification, setShowEventNotification] = useState(false);
  const [pubs, setPubs] = useState<PubLocation[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const previousEventIdRef = useRef<string | null>(null);
  const latestGame = useRef(initialGame);
  const { getGameCode, getPlayerId } = useLocalStorage();
  const { getLastSeenEventId, setLastSeenEventId, getQueuedEventId, setQueuedEventId } =
    useSessionStorage();

  const { gameCode, players, status, hostPlayerId, activeEvent, holes } = game;
  const pars = holes.map((hole) => hole.par);
  const isCompleted = status === 'COMPLETED';

  useEffect(() => {
    if (serverPenalties !== undefined) return;
    getPenaltyOptions().then(({ penalties }) => setRecoveredPenalties(penalties)).catch(() => {});
  }, [serverPenalties]);

  const handleGameStateUpdate = useCallback(
    (state: GameState) => {
      latestGame.current = state;
      setGame(state);

      const newEventId = state.activeEvent?.id ?? null;
      const prevEventId = previousEventIdRef.current;

      if (newEventId !== prevEventId) {
        if (newEventId && state.activeEvent) {
          const lastSeenId = getLastSeenEventId();
          if (lastSeenId !== newEventId) {
            setShowEventNotification(true);
          }
        } else if (prevEventId && !newEventId) {
          toast('Event ended', { position: 'top-center' });
        }
      }

      const queuedEventId = getQueuedEventId();
      if (queuedEventId && state.activeEvent?.id === queuedEventId) {
        setShowEventNotification(true);
        setQueuedEventId(null);
      }

      previousEventIdRef.current = newEventId;

      if (state.status === 'COMPLETED') {
        setShowCelebration(true);
      }
      setRefreshError(null);
    },
    [getLastSeenEventId, getQueuedEventId, setQueuedEventId]
  );

  const { connectionError } = useGameStream({
    gameCode,
    onGameStateUpdate: handleGameStateUpdate,
    enabled: !isCompleted,
  });
  const warning = refreshError === 'save'
    ? 'Score saved. Refresh the leaderboard before scoring again.'
    : connectionError ?? (refreshError ? 'Couldn’t refresh scores. Showing the last update.' : null);

  // Each stream starts with a snapshot. A sleeping phone can silently miss updates.
  useEffect(() => {
    let pending = false;
    let disposed = false;
    const refreshIfVisible = async () => {
      if (document.visibilityState !== 'visible') return;
      if (getGameCode()?.toLowerCase() !== gameCode.toLowerCase() || getPlayerId() !== playerId) {
        window.location.reload();
        return;
      }
      if (isCompleted || selected !== null || pending) return;
      pending = true;
      const before = latestGame.current;
      try {
        const state = await getGameState(gameCode);
        if (!disposed && before === latestGame.current) handleGameStateUpdate(state);
      } catch {
        if (!disposed && before === latestGame.current) setRefreshError(error => error ?? 'wake');
      } finally {
        pending = false;
      }
    };
    document.addEventListener('visibilitychange', refreshIfVisible);
    window.addEventListener('focus', refreshIfVisible);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', refreshIfVisible);
      window.removeEventListener('focus', refreshIfVisible);
    };
  }, [gameCode, playerId, getGameCode, getPlayerId, handleGameStateUpdate, isCompleted, selected]);

  useEffect(() => {
    if (!gameCode) return;

    const checkPubRoute = async () => {
      try {
        const routeData = await getRoute(gameCode);
        setPubs(routeData.pubs);
      } catch {
        setPubs([]);
      }
    };

    checkPubRoute();
  }, [gameCode]);

  const handleEventNotificationDismiss = useCallback(() => {
    setShowEventNotification(false);
    if (activeEvent) {
      setLastSeenEventId(activeEvent.id);
    }
  }, [activeEvent, setLastSeenEventId]);

  const currentPlayer = players.find((p) => p.id === playerId);

  const referencePlayer = currentPlayer ?? players[0];
  const currentHole = referencePlayer ? referencePlayer.currentHole : 1;

  const currentCourseHole = !isCompleted && refreshError !== 'save' && currentPlayer ? holes[currentHole - 1] : null;

  async function saveScore(hole: number, score: number, penalty: PenaltyType | null) {
    if (getPlayerId() !== playerId || getGameCode()?.toLowerCase() !== gameCode.toLowerCase()) {
      throw new Error('Round changed. Refresh before saving.');
    }
    await submitScore(gameCode, playerId, hole, score, penalty);
    toast('Hole ' + hole + ' saved', { position: 'top-center' });

    // A stream update during the POST may belong to a different player.
    const saved = (state: GameState) => {
      const player = state.players.find(p => p.id === playerId);
      return player?.scores[hole - 1] === score &&
        (player.penalties.find(p => p.hole === hole)?.type ?? null) === penalty;
    };
    if (saved(latestGame.current)) return;

    try {
      const state = await getGameState(gameCode);
      if (saved(latestGame.current)) return;
      if (saved(state)) handleGameStateUpdate(state);
      else setRefreshError('save');
    } catch {
      // The POST succeeded. Never ask the player to submit it twice.
      if (!saved(latestGame.current)) setRefreshError('save');
    }
  }

  const getWinners = (): Player[] => players.filter((player) => player.rank === 1);

  return (
    <main className="page-container round-page" style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}>
      <RoundNavigation game={game} player={currentPlayer} pubs={pubs}
        penalties={serverPenalties ?? recoveredPenalties} onChange={handleGameStateUpdate}
        onScore={currentCourseHole ? () => setSelected(currentHole) : undefined}>
        {warning && !isCompleted && (
          <div className="bg-[rgba(224,185,93,0.08)] border border-[var(--color-border-gold)] rounded-xl px-4 py-2 flex items-center justify-between gap-3">
            <p className="text-sm text-[var(--color-accent)]">{warning}</p>
            <button
              onClick={() => window.location.reload()}
              className="text-xs text-[var(--color-accent)] underline shrink-0"
            >
              Refresh
            </button>
          </div>
        )}

        {isCompleted && (
          <div className="bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30 rounded-lg px-4 py-3 text-center">
            <p className="font-semibold text-[var(--color-accent)]">
              <span aria-hidden="true">🏆</span> Round Complete
            </p>
          </div>
        )}

        {activeEvent && !isCompleted && <EventBanner event={activeEvent} />}

        <Leaderboard
          players={players}
          pars={pars}
          onScore={currentCourseHole ? setSelected : undefined}
          currentPlayerId={playerId}
          hostPlayerId={hostPlayerId ?? undefined}
        />
      </RoundNavigation>
      {currentPlayer && currentCourseHole && (
        <Scoring selected={selected} onClose={() => setSelected(null)} player={currentPlayer}
          holes={holes} pubs={pubs} penalties={serverPenalties ?? recoveredPenalties}
          onSave={saveScore} />
      )}

      <AnimatePresence>
        {showCelebration && isCompleted && (
          <CelebrationScreen winners={getWinners()} onDismiss={() => setShowCelebration(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEventNotification && activeEvent && (
          <EventNotificationOverlay
            event={activeEvent}
            onDismiss={handleEventNotificationDismiss}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
