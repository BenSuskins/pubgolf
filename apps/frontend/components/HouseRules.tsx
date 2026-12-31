import type { ReactNode } from "react";
import type { PenaltyOption } from "@/lib/api";
import { drinkTrackRule } from "@/lib/constants";
import type { GameState } from "@/lib/types";
import { PenaltiesList } from "./PenaltiesList";

const OFF = "Off for this round.";

function Rule({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

/** What this round is playing by, whichever options its host picked. */
export function HouseRules({
  game,
  penalties,
}: {
  game: Pick<GameState, "holes" | "penaltiesDisabled" | "wildcardsDisabled">;
  penalties: PenaltyOption[];
}) {
  return (
    <>
      <section className="current-stop">
        <p className="eyebrow">Scoring</p>
        <h3 className="font-display">One sip, one stroke</h3>
        <p>Two sips on a par 3 puts you one under. Lowest total wins.</p>
      </section>
      <section className="rules-notes">
        <Rule title="Drinks">
          <p>{drinkTrackRule(Object.keys(game.holes[0]?.drinks ?? {}))}</p>
        </Rule>
        <Rule title="Wildcard">
          <p>
            {game.wildcardsDisabled
              ? OFF
              : "Draw one card per round. It applies to your next hole."}
          </p>
        </Rule>
        <Rule title="Penalties">
          {game.penaltiesDisabled ? (
            <p>{OFF}</p>
          ) : (
            <>
              <p>
                Didn’t finish? Your penalty replaces your sips for that hole.
              </p>
              <PenaltiesList penalties={penalties} />
            </>
          )}
        </Rule>
        <Rule title="Playing without alcohol">
          <p>Swap in any drink you like. The sips count just the same.</p>
        </Rule>
      </section>
    </>
  );
}
