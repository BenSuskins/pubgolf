import type { Player } from "@/lib/types";

export function PlayerChips({
  title,
  players,
}: {
  title: string;
  players: Player[];
}) {
  return (
    <section className="stack-tight" aria-label={title}>
      <h3 className="eyebrow" aria-live="polite">
        {title}
      </h3>
      <ul className="player-chips">
        {players.map((player) => (
          <li key={player.id}>{player.name}</li>
        ))}
      </ul>
    </section>
  );
}
