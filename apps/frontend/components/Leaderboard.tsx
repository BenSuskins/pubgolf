"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Player, PENALTY_EMOJI_MAP, PenaltyType } from "@/lib/types";
import { hasPlayedHole, formatParRelative } from "@/lib/scoring";
import {
  staggerContainerVariants,
  staggerItemVariants,
} from "@/lib/animations";

interface LeaderboardProps {
  players: Player[];
  pars: number[];
  currentPlayerId?: string;
  hostPlayerId?: string;
  onScore?: (hole: number) => void;
}

function parRelativeColor(parRelative: number, hasPlayed: boolean): string {
  if (!hasPlayed) return "text-[var(--color-text-faint)]";
  if (parRelative > 0) return "text-[var(--color-error)]";
  if (parRelative < 0) return "text-[var(--color-success)]";
  return "text-[var(--color-accent)]";
}

function scoreColor(score: number, par: number | undefined): string {
  if (par === undefined) return "text-[var(--color-text)]";
  if (score < par) return "text-[var(--color-success)]";
  if (score > par) return "text-[var(--color-error)]";
  return "text-[var(--color-text)]";
}

interface HoleStripProps {
  onScore?: (hole: number) => void;
  player: Player;
  pars: number[];
}

function HoleStrip({ player, pars, onScore }: HoleStripProps) {
  return (
    <div className="flex gap-1 mt-0.5 pt-2 pb-2 border-t border-[var(--color-border-gold)]/40">
      {player.scores.map((score, holeIndex) => {
        const holeNumber = holeIndex + 1;
        const wildcard =
          player.randomise?.hole === holeNumber ? player.randomise : null;
        const penalty = player.penalties?.find((p) => p.hole === holeNumber);
        const isPlayed = hasPlayedHole(score);

        const Cell = onScore ? "button" : "div";
        return (
          <Cell
            key={holeNumber}
            className="score-hole"
            aria-current={
              onScore && player.currentHole === holeNumber ? true : undefined
            }
            aria-label={
              onScore
                ? "Hole " +
                  holeNumber +
                  (isPlayed ? ", score " + score + ", edit" : ", not played")
                : undefined
            }
            onClick={onScore ? () => onScore(holeNumber) : undefined}
          >
            <div className="text-[0.6875rem] text-[var(--color-text-secondary)]">
              {holeNumber}
            </div>
            <div
              className={`font-display text-sm ${
                isPlayed
                  ? scoreColor(score as number, pars[holeIndex])
                  : "text-[var(--color-text-faint)]"
              }`}
            >
              {score ?? "–"}
            </div>
            {penalty && (
              <div
                className="text-sm leading-none mt-0.5"
                role="img"
                aria-label={`${penalty.type} penalty on hole ${holeNumber}`}
                title={`${penalty.type} +${penalty.points}`}
              >
                {PENALTY_EMOJI_MAP[penalty.type as PenaltyType]}
              </div>
            )}
            {wildcard && (
              <div title={`Wildcard: ${wildcard.result}`}>
                <div
                  className="text-sm leading-none mt-0.5"
                  role="img"
                  aria-label={`Wildcard: ${wildcard.result}`}
                >
                  🎲
                </div>
                <div className="text-[8px] text-[var(--color-accent)] leading-tight mt-0.5">
                  {wildcard.result}
                </div>
              </div>
            )}
          </Cell>
        );
      })}
    </div>
  );
}

export function Leaderboard({
  players,
  pars,
  currentPlayerId,
  hostPlayerId,
  onScore,
}: LeaderboardProps) {
  const reduced = useReducedMotion();
  const [expandedPlayerIds, setExpandedPlayerIds] = useState<Set<string>>(
    new Set(),
  );
  const [autoExpandedPlayerId, setAutoExpandedPlayerId] = useState<
    string | null
  >(null);

  if (currentPlayerId && autoExpandedPlayerId !== currentPlayerId) {
    setAutoExpandedPlayerId(currentPlayerId);
    if (expandedPlayerIds.size === 0) {
      setExpandedPlayerIds(new Set([currentPlayerId]));
    }
  }

  if (players.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-2xl mb-2" aria-hidden="true">
          🍻
        </p>
        <p className="text-[var(--color-text-secondary)]">
          No players yet. Rally your crew!
        </p>
      </div>
    );
  }

  const noHolesPlayedYet = players.every((player) => player.holesPlayed === 0);

  const toggleExpanded = (playerId: string) => {
    setExpandedPlayerIds((previous) => {
      const next = new Set(previous);
      if (next.has(playerId)) {
        next.delete(playerId);
      } else {
        next.add(playerId);
      }
      return next;
    });
  };

  return (
    <motion.ol
      variants={staggerContainerVariants}
      initial="initial"
      animate="animate"
      className="space-y-1.5 list-none p-0 m-0"
      aria-label="Leaderboard"
    >
      {players.map((player) => {
        const rank = player.rank;
        const isLeader = rank === 1 && !noHolesPlayedYet;
        const isCurrentPlayer = player.id === currentPlayerId;
        const isHost = player.id === hostPlayerId;
        const isExpanded = expandedPlayerIds.has(player.id);
        const hasPlayed = player.holesPlayed > 0;
        const parRelative = player.parRelative;

        return (
          <motion.li
            key={player.id}
            layout={reduced ? false : "position"}
            transition={{
              layout: { duration: 0.42, delay: 0.18, ease: "easeInOut" },
            }}
            variants={staggerItemVariants}
            className="list-none"
          >
            <div
              className={`rounded-[14px] px-3 py-0.5 ${
                isLeader ? "surface-gold" : "glass"
              } ${isCurrentPlayer ? "ring-1 ring-[var(--color-primary)]/40" : ""}`}
            >
              <button
                type="button"
                onClick={() => toggleExpanded(player.id)}
                aria-expanded={isExpanded}
                className="w-full min-h-11 flex items-center gap-2.5 text-left"
              >
                <span
                  className={`w-5 font-display text-base ${
                    isLeader
                      ? "text-[var(--color-primary)]"
                      : "text-[var(--color-text-secondary)]"
                  }`}
                >
                  {rank}
                </span>
                <span
                  className={`w-[30px] h-[30px] rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 ${
                    isLeader
                      ? "bg-[var(--color-primary)] text-[var(--color-ink)]"
                      : "bg-[var(--color-border-subtle)] text-[var(--color-text)]"
                  }`}
                  aria-hidden="true"
                >
                  {player.name.charAt(0).toUpperCase()}
                </span>
                <span className="flex-1 min-w-0 flex items-center gap-2">
                  <span
                    className="font-semibold text-[0.9375rem] truncate"
                    title={player.name}
                  >
                    {player.name}
                  </span>
                  {isCurrentPlayer && (
                    <span className="eyebrow text-[var(--color-accent)]">
                      You
                    </span>
                  )}
                  {isHost && (
                    <span
                      className="text-sm shrink-0"
                      role="img"
                      aria-label="Round host"
                      title="Host"
                    >
                      👑
                    </span>
                  )}
                </span>
                <span
                  className={`font-display text-lg ${parRelativeColor(parRelative, hasPlayed)}`}
                  aria-label={`Total score ${player.totalScore}, ${
                    hasPlayed
                      ? formatParRelative(parRelative)
                      : "no holes played"
                  }`}
                >
                  {hasPlayed ? formatParRelative(parRelative) : "–"}
                </span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={`ml-1 shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="var(--color-text-secondary)"
                    strokeWidth="2"
                  />
                </svg>
              </button>
              {isExpanded && (
                <HoleStrip
                  onScore={isCurrentPlayer ? onScore : undefined}
                  player={player}
                  pars={pars}
                />
              )}
            </div>
          </motion.li>
        );
      })}
    </motion.ol>
  );
}
