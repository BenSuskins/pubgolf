"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Player, Penalty, PenaltyType, Randomise } from "@/lib/types";
import { PENALTY_EMOJI_MAP } from "@/lib/types";
import { hasPlayedHole, formatParRelative, strokes } from "@/lib/scoring";
import { wildcardLabel } from "@/lib/catalogCopy";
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
  /** The round is over, so show each player's strokes. */
  final?: boolean;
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

function holeActionLabel(
  hole: number,
  score: number | null,
  penalty: Penalty | undefined,
  wildcard: Randomise | null,
) {
  return [
    "Hole " + hole,
    score === null ? "not played" : "score " + score + ", edit",
    penalty && penalty.type + " penalty",
    wildcard && "Wildcard: " + wildcardLabel(wildcard.result),
  ]
    .filter(Boolean)
    .join(", ");
}

function HoleStrip({ player, pars, onScore }: HoleStripProps) {
  return (
    <div
      className="scorecard-holes"
      role="group"
      aria-label={player.name + " scorecard"}
    >
      {player.scores.map((score, holeIndex) => {
        const holeNumber = holeIndex + 1;
        const wildcard =
          player.randomise?.hole === holeNumber ? player.randomise : null;
        const penalty = player.penalties.find((p) => p.hole === holeNumber);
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
                ? holeActionLabel(holeNumber, score, penalty, wildcard)
                : undefined
            }
            onClick={onScore ? () => onScore(holeNumber) : undefined}
          >
            <span className="score-hole-number">{holeNumber}</span>
            <span
              className={`font-display score-hole-value ${
                isPlayed
                  ? scoreColor(score as number, pars[holeIndex])
                  : "text-[var(--color-text-secondary)]"
              }`}
            >
              {score ?? "–"}
            </span>
            {penalty && (
              <span
                className="text-sm leading-none"
                role="img"
                aria-label={`${penalty.type} penalty on hole ${holeNumber}`}
                title={`${penalty.type} +${penalty.points}`}
              >
                {PENALTY_EMOJI_MAP[penalty.type as PenaltyType]}
              </span>
            )}
            {wildcard && (
              <span
                title={`Wildcard: ${wildcardLabel(wildcard.result)}`}
                className="score-hole-wildcard"
              >
                <span
                  className="text-sm leading-none"
                  role="img"
                  aria-label={`Wildcard: ${wildcardLabel(wildcard.result)}`}
                >
                  ✦
                </span>
                <span className="score-hole-wildcard-label">
                  {wildcardLabel(wildcard.result)}
                </span>
              </span>
            )}
          </Cell>
        );
      })}
    </div>
  );
}

interface PlayerIdentityProps {
  player: Player;
  isLeader: boolean;
  isCurrentPlayer: boolean;
  isHost: boolean;
}

function PlayerIdentity({
  player,
  isLeader,
  isCurrentPlayer,
  isHost,
}: PlayerIdentityProps) {
  return (
    <>
      <span
        className={`w-5 font-display text-base ${
          isLeader
            ? "text-[var(--color-primary)]"
            : "text-[var(--color-text-secondary)]"
        }`}
      >
        {player.rank}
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
      <span className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2">
        <span
          className="font-semibold text-[0.9375rem] truncate max-w-full"
          title={player.name}
        >
          {player.name}
        </span>
        {(isCurrentPlayer || isHost) && (
          <span className="eyebrow min-w-0">
            {[isCurrentPlayer && "You", isHost && "Host"]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </span>
    </>
  );
}

const holesPlayed = ({ holesPlayed: count }: Player) =>
  `${count} ${count === 1 ? "hole" : "holes"}`;

interface LeaderboardRowProps extends PlayerIdentityProps {
  pars: number[];
  isExpanded: boolean;
  onToggle: () => void;
  onScore?: (hole: number) => void;
  final?: boolean;
}

function LeaderboardRow({
  player,
  pars,
  isLeader,
  isCurrentPlayer,
  isHost,
  isExpanded,
  onToggle,
  onScore,
  final,
}: LeaderboardRowProps) {
  const reduced = useReducedMotion();
  const hasPlayed = player.holesPlayed > 0;
  const { parRelative } = player;

  return (
    <motion.li
      layout={reduced ? false : "position"}
      transition={{
        layout: { duration: 0.42, delay: 0.18, ease: "easeInOut" },
      }}
      variants={staggerItemVariants}
      className="list-none"
    >
      <div
        className={`scorecard-container rounded-[14px] px-3 py-0.5 ${
          isLeader ? "surface-gold" : "glass"
        } ${isCurrentPlayer ? "ring-1 ring-[var(--color-primary)]/40" : ""}`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className="w-full min-h-11 flex items-center gap-2.5 text-left"
        >
          <PlayerIdentity
            player={player}
            isLeader={isLeader}
            isCurrentPlayer={isCurrentPlayer}
            isHost={isHost}
          />
          {hasPlayed && (
            <span className="player-progress">
              {final ? strokes(player.totalScore) : holesPlayed(player)}
            </span>
          )}
          <span
            className={`font-display text-lg ${parRelativeColor(parRelative, hasPlayed)}`}
            aria-label={`Total score ${player.totalScore}, ${
              hasPlayed ? formatParRelative(parRelative) : "no holes played"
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
}

export function Leaderboard({
  players,
  pars,
  currentPlayerId,
  hostPlayerId,
  onScore,
  final,
}: LeaderboardProps) {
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
          Nobody’s here yet. Get your mates in.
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
      {players.map((player) => (
        <LeaderboardRow
          key={player.id}
          player={player}
          pars={pars}
          isLeader={player.rank === 1 && !noHolesPlayedYet}
          isCurrentPlayer={player.id === currentPlayerId}
          isHost={player.id === hostPlayerId}
          isExpanded={expandedPlayerIds.has(player.id)}
          onToggle={() => toggleExpanded(player.id)}
          onScore={onScore}
          final={final}
        />
      ))}
    </motion.ol>
  );
}
