import Link from "next/link";
import type { Player } from "@/lib/types";
import { resultSummary, strokes } from "@/lib/scoring";
import { Leaderboard } from "./Leaderboard";
import { RoundHeader } from "./RoundNavigation";

type Props = {
  players: Player[];
  pars: number[];
  currentPlayerId: string;
  hostPlayerId?: string;
};

/** Second, first, third: the order that people stand on a podium. */
const PODIUM_ORDER = [1, 0, 2];

function Podium({ players }: { players: Player[] }) {
  return (
    <ol className="podium" aria-label="Podium">
      {PODIUM_ORDER.map((index) => players.at(index))
        .filter((player) => player !== undefined)
        .map((player) => (
          <li key={player.id} data-rank={player.rank}>
            <strong>{player.name}</strong>
            <span>{strokes(player.totalScore)}</span>
            <span className="podium-step font-display">
              <span className="sr-only">Place </span>
              {player.rank}
            </span>
          </li>
        ))}
    </ol>
  );
}

export function Results({
  players,
  pars,
  currentPlayerId,
  hostPlayerId,
}: Props) {
  const played = players.filter((player) => player.holesPlayed > 0);
  return (
    <>
      <div className="results-hero">
        <RoundHeader />
        <p className="eyebrow">That’s your round</p>
        <h1 className="font-display">{resultSummary(played)}</h1>
        {played.length > 1 && <Podium players={played.slice(0, 3)} />}
      </div>
      <section className="stack results-scores">
        <h2 className="font-display">Final scores</h2>
        <Leaderboard
          players={players}
          pars={pars}
          currentPlayerId={currentPlayerId}
          hostPlayerId={hostPlayerId}
          final
        />
        <Link href="/play?mode=host" className="btn-main btn-gradient">
          Host another round
        </Link>
      </section>
    </>
  );
}
