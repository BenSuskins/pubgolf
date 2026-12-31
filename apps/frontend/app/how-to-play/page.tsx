import { CourseList } from "@/components/CourseList";
import { MarketingHeader } from "@/components/MarketingHeader";
import { PenaltiesList } from "@/components/PenaltiesList";
import { PlayLinks } from "@/components/PlayLinks";
import { PracticeHole } from "@/components/PracticeHole";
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
          <h1>
            How to play
            <br />
            Pub Golf
          </h1>
        </div>
        <section className="guide-split">
          <div>
            <p className="eyebrow">Scoring</p>
            <h2>Count your sips</h2>
            <p>
              Every hole has a drink and a par, which is the number of sips to
              aim for. Lowest total after nine holes wins.
            </p>
            <p>
              Two sips on a par 3 puts you one under. Three is right on par,
              shown as E. Four puts you one over.
            </p>
            <p>Have a go. Change the sips and see where you’d finish.</p>
          </div>
          <PracticeHole />
        </section>
        <section className="guide-split course-guide">
          <div>
            <p className="eyebrow">The course</p>
            <h2>Nine holes, nine drinks</h2>
            <p>
              This is the course we start you with. Your host can change any
              drink or par. Alcohol-free drinks count just the same.
            </p>
            <p>
              Where a hole has two drinks, pick track A or B at the start and
              stick with it all round.
            </p>
            <h3>One pub or nine</h3>
            <p>
              Play every hole at your local or make a night of it. Adding a pub
              route is optional.
            </p>
          </div>
          {holes.length > 0 && (
            <CourseList label="The starting course" holes={holes} />
          )}
        </section>
        <section className="guide-split">
          <div>
            <p className="eyebrow">If your host turns them on</p>
            <h2>Penalties</h2>
            <p>
              Didn’t finish your drink? A penalty replaces your sips for that
              hole.
            </p>
            <PenaltiesList penalties={penalties?.penalties ?? []} />
          </div>
          <div className="guide-wild">
            <p className="eyebrow">One card each</p>
            <h2>Wildcards</h2>
            <p>
              Draw once per round. Your card changes the rules for your next
              hole, so pick your moment.
            </p>
          </div>
        </section>
        <PlayLinks />
      </main>
    </>
  );
}
