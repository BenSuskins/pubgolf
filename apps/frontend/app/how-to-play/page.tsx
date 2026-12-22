import { MarketingHeader } from "@/components/MarketingHeader";
import { RoutesTable } from "@/components/RoutesTable";
import { PlayLinks } from "@/components/PlayLinks";
import { PracticeHole } from "@/components/PracticeHole";
import { PenaltiesList } from "@/components/RulesDetails";
import { drinkTrackRule } from "@/lib/constants";
import { BackButton } from "./BackButton";
import {
  getServerRoundConfig,
  getServerPenaltyOptions,
  getServerRoutes,
} from "@/lib/api";

export default async function HowToPlayPage() {
  const config = await getServerRoundConfig();
  const [course, penalties] = config
    ? [config, config]
    : await Promise.all([
        getServerRoutes().catch(() => null),
        getServerPenaltyOptions().catch(() => null),
      ]);
  const holes = course?.holes ?? [];
  return (
    <>
      <MarketingHeader />
      <main className="field-guide">
        <div className="guide-hero">
          <BackButton fromGame={false} />
          <h1>
            How to Play
            <br />
            Pub Golf
          </h1>
        </div>
        <section className="guide-split">
          <div>
            <p className="eyebrow">Scoring example</p>
            <h2>Count your sips</h2>
            <p>
              Each hole has a drink and a target number of sips called par. The
              lowest total after nine holes wins.
            </p>
            <p>
              Two sips on a par 3 puts you one under. Three is even par (E).
              Four puts you one over. A zero still counts as a played hole.
            </p>
            <p>Try the + and − buttons to see where you’d finish.</p>
          </div>
          <PracticeHole />
        </section>
        <section className="guide-split course-guide">
          <div>
            <p className="eyebrow">Nine holes</p>
            <h2>The Course</h2>
            <p>
              {drinkTrackRule(holes[0] ? Object.keys(holes[0].drinks) : [])}
            </p>
            <p>
              Your host can change the drinks and pars. Check Course in your
              round for the final list.
            </p>
            <h3>How many pubs do you need?</h3>
            <p>
              You can play several holes at one venue. A pub route is optional,
              and alcohol-free drinks work too.
            </p>
          </div>
          {holes.length > 0 && (
            <div className="guide-table">
              <RoutesTable holes={holes} />
            </div>
          )}
        </section>
        <section className="guide-split">
          <div>
            <p className="eyebrow">Optional rules</p>
            <h2>Penalties</h2>
            <p>
              If your host enables penalties, choose one when logging your sips.
              Its score replaces your sip count for that hole.
            </p>
            <PenaltiesList penalties={penalties?.penalties ?? []} />
          </div>
          <div className="guide-wild">
            <p className="eyebrow">One card per player</p>
            <h2>Wildcards</h2>
            <p>
              If wildcards are on, draw once per round. The card applies to your
              first unplayed hole. Open My wildcard to check it again.
            </p>
          </div>
        </section>
        <PlayLinks />
      </main>
    </>
  );
}
