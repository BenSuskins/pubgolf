'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { AnimatePresence } from 'motion/react';
import { getGameState, getRoute, submitScore, type PenaltyOption } from '@/lib/api';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useSessionStorage } from '@/hooks/useSessionStorage';
import { useGameStream } from '@/hooks/useGameStream';
import { ScoreDock, Scoring } from '@/components/Scoring';
import { Leaderboard } from '@/components/Leaderboard';
import { ShareModal } from '@/components/ShareModal';
import { CelebrationScreen } from '@/components/CelebrationScreen';
import { EventNotificationOverlay } from '@/components/EventNotificationOverlay';
import { EventBanner } from '@/components/EventBanner';
import { Player, GameState, PubLocation } from '@/lib/types';
import { GAME_RULES_HREF } from '@/lib/constants';

export default function GameScreen({ initialGame, playerId, penalties = [] }: { penalties?: PenaltyOption[]; initialGame: GameState; playerId: string }) {
  const [game, setGame] = useState(initialGame);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(initialGame.status === 'COMPLETED');
  const [showEventNotification, setShowEventNotification] = useState(false);
  const [pubs, setPubs] = useState<PubLocation[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const previousEventIdRef = useRef<string | null>(null);
  const gameStateRevisionRef = useRef(0);
  const { getGameCode, getPlayerId } = useLocalStorage();
  const { getLastSeenEventId, setLastSeenEventId, getQueuedEventId, setQueuedEventId } =
    useSessionStorage();

  const { gameCode, players, status, hostPlayerId, activeEvent, holes } = game;
  const pars = holes.map((hole) => hole.par);
  const isCompleted = status === 'COMPLETED';

  const handleGameStateUpdate = useCallback(
    (state: GameState) => {
      gameStateRevisionRef.current += 1;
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
          toast('Event ended');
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
      setRefreshFailed(false);
    },
    [getLastSeenEventId, getQueuedEventId, setQueuedEventId]
  );

  const { connectionError } = useGameStream({
    gameCode,
    onGameStateUpdate: handleGameStateUpdate,
    enabled: !isCompleted,
  });
  const warning = connectionError ?? (refreshFailed ? 'Couldn’t refresh scores. Showing the last update.' : null);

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
      if (isCompleted || pending) return;
      pending = true;
      const revision = gameStateRevisionRef.current;
      try {
        const state = await getGameState(gameCode);
        if (!disposed && revision === gameStateRevisionRef.current) handleGameStateUpdate(state);
      } catch {
        if (!disposed && revision === gameStateRevisionRef.current) setRefreshFailed(true);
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
  }, [gameCode, playerId, getGameCode, getPlayerId, handleGameStateUpdate, isCompleted]);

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
  const hasUsedWildcard = currentPlayer?.randomise != null;
  const isHost = playerId === hostPlayerId;

  const holeCount = pars.length || 9;
  const referencePlayer = currentPlayer ?? players[0];
  const currentHole = referencePlayer ? referencePlayer.currentHole : 1;

  const currentCourseHole = !isCompleted && currentPlayer ? holes[currentHole - 1] : null;

  const getWinners = (): Player[] => players.filter((player) => player.rank === 1);

  return (
    <main className="page-container py-5 md:py-8" style={currentCourseHole ? { marginBottom: 'calc(96px + env(safe-area-inset-bottom))' } : undefined}>
      <div className="space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-[var(--color-text-muted)]">
              {gameCode.toUpperCase()} · Hole {currentHole} of {holeCount}
            </p>
            <h1 className="font-display text-[22px] text-[var(--color-text)]">Leaderboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={GAME_RULES_HREF}
              className="flex items-center gap-1.5 h-11 px-3.5 rounded-[10px] bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] transition-colors shrink-0"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 3h9l6 6v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"
                  stroke="var(--color-primary)"
                  strokeWidth="1.6"
                />
                <path d="M15 3v6h6" stroke="var(--color-primary)" strokeWidth="1.6" />
              </svg>
              <span className="text-[var(--color-primary)] text-xs font-bold">Rules</span>
            </Link>
            {!isCompleted && (
              <button
                onClick={() => setShowShareModal(true)}
                className="flex items-center gap-1.5 h-11 px-3.5 rounded-[10px] bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] transition-colors shrink-0"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect
                    x="4"
                    y="4"
                    width="16"
                    height="16"
                    rx="2"
                    stroke="var(--color-primary)"
                    strokeWidth="1.6"
                  />
                  <path d="M8 8h3v3H8zM13 8h3v3h-3zM8 13h3v3H8z" fill="var(--color-primary)" />
                </svg>
                <span className="text-[var(--color-primary)] text-xs font-bold">Invite</span>
              </button>
            )}
          </div>
        </header>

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

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)]">
          <section className="min-w-0">
            <Leaderboard
              players={players}
              pars={pars}
              onScore={currentCourseHole ? setSelected : undefined}
              currentPlayerId={playerId}
              hostPlayerId={hostPlayerId ?? undefined}
            />
          </section>

          <nav
            aria-label="Round actions"
            className="space-y-3 lg:sticky lg:top-6 lg:glass lg:rounded-2xl lg:p-4"
          >
            {!isCompleted && (
              <>
                {currentPlayer && currentCourseHole && (
                  <>
                    <ScoreDock hole={currentCourseHole} onOpen={() => setSelected(currentHole)} />
                    <Scoring selected={selected} onClose={() => setSelected(null)} player={currentPlayer}
                      holes={holes} pubs={pubs} penalties={penalties}
                      onSave={async (hole, score, penalty) => {
                        if (getPlayerId() !== playerId || getGameCode()?.toLowerCase() !== gameCode.toLowerCase()) {
                          throw new Error('Round changed. Refresh before saving.');
                        }
                        const revision = gameStateRevisionRef.current;
                        await submitScore(gameCode, playerId, hole, score, penalty);
                        toast('Hole ' + hole + ' saved');
                        if (revision === gameStateRevisionRef.current) {
                          getGameState(gameCode).then(state => {
                            if (revision === gameStateRevisionRef.current) handleGameStateUpdate(state);
                          }).catch(() => {
                            if (revision === gameStateRevisionRef.current) setRefreshFailed(true);
                          });
                        }
                      }} />
                  </>
                )}
                <div className={`grid gap-2.5 ${isHost ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {hasUsedWildcard ? (
                    <div
                      role="status"
                      aria-label="Wildcard already used this round"
                      className="min-w-0 py-3 px-2 glass text-center font-semibold text-[13.5px] rounded-[14px] text-[var(--color-text-faint)] cursor-not-allowed opacity-60"
                    >
                      Wildcard Used
                    </div>
                  ) : (
                    <Link
                      prefetch={false}
                      href="/randomise"
                      aria-label="Go to wildcard page"
                      className="min-w-0 py-3 px-2 glass text-center font-semibold text-[13.5px] rounded-[14px] hover:bg-[var(--color-surface-hover)] transition-colors flex items-center justify-center gap-1.5"
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          stroke="var(--color-primary)"
                          strokeWidth="1.6"
                        />
                        <path
                          d="M12 3v18M3 12h18"
                          stroke="var(--color-primary)"
                          strokeWidth="1.6"
                        />
                      </svg>
                      Wildcard
                    </Link>
                  )}
                  {isHost && (
                    <Link
                      href={`/game/${gameCode.toLowerCase()}/host`}
                      className="min-w-0 py-3 px-2 text-center font-bold text-[13.5px] rounded-[14px] bg-[var(--color-surface-inset)] border border-[var(--color-border-gold)] text-[var(--color-accent)] hover:bg-[var(--color-surface-hover)] transition-colors"
                    >
                      Host Panel
                    </Link>
                  )}
                </div>
              </>
            )}
            {pubs.length > 0 && (
              <Link
                href="/game/map"
                className="block py-3 px-4 glass text-center font-semibold text-[13.5px] rounded-[14px] hover:bg-[var(--color-surface-hover)] transition-colors text-[var(--color-text-secondary)]"
              >
                See Route
              </Link>
            )}
          </nav>
        </div>
      </div>

      <AnimatePresence>
        {showShareModal && (
          <ShareModal gameCode={gameCode} onClose={() => setShowShareModal(false)} />
        )}
      </AnimatePresence>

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
