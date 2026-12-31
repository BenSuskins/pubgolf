import type { PubLocation, RouteHole } from "@/lib/types";
import { DrinkChoices } from "./DrinkChoices";

type Props = {
  label: string;
  holes: RouteHole[];
  pubs?: PubLocation[];
  scores?: (number | null)[];
};

/** Holes in playing order, each with its pub, drinks and par. */
export function CourseList({ label, holes, pubs, scores }: Props) {
  return (
    <ol className="course-list" aria-label={label}>
      {holes.map((hole) => {
        const pub = pubs?.find((p) => p.hole === hole.hole)?.name;
        const score = scores?.[hole.hole - 1];
        return (
          <li key={hole.hole} value={hole.hole}>
            <span className="stop-number">
              <span className="sr-only">Hole </span>
              {hole.hole}
            </span>
            <div className="min-w-0">
              {pub && <strong>{pub}</strong>}
              <DrinkChoices hole={hole} />
            </div>
            <div className="stop-par">
              Par {hole.par}
              {score != null && <span>Score {score}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
