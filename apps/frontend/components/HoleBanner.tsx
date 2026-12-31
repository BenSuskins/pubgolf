import type { Player, PubLocation, RouteHole } from "@/lib/types";
import { shortPubName, walkingDirections } from "@/lib/walking";
import { DrinkChoices } from "./DrinkChoices";

type Props = {
  hole: RouteHole;
  holes: RouteHole[];
  pub?: PubLocation;
  player?: Player;
  isPlayed: boolean;
};

/** Where the player is now: the pub, the drinks and how to get there. */
export function HoleBanner({ hole, holes, pub, player, isPlayed }: Props) {
  const directions = pub && !isPlayed ? walkingDirections(pub) : null;
  return (
    <div className="hole-banner">
      <p className="eyebrow">
        Hole {hole.hole} of {holes.length} · Par {hole.par}
      </p>
      <h2 className="font-display">
        {pub ? shortPubName(pub.name) : "Hole " + hole.hole}
      </h2>
      <DrinkChoices hole={hole} />
      <div className="hole-progress" aria-hidden="true">
        {holes.map((h) => (
          <span
            key={h.hole}
            data-played={player?.scores[h.hole - 1] != null}
            data-current={hole.hole === h.hole}
          />
        ))}
      </div>
      {directions && pub && (
        <a
          className="hole-directions"
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>
            Walk there
            <span className="sr-only"> to {pub.name} (opens in a new tab)</span>
          </span>
          <span aria-hidden="true">↗</span>
        </a>
      )}
    </div>
  );
}
