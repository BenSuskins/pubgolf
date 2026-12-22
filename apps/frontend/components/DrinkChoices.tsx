import type { RouteHole } from "@/lib/types";
import { compactDrinkChoices } from "@/lib/roundLanguage";

export function DrinkChoices({ hole }: { hole: RouteHole }) {
  const choices = compactDrinkChoices(hole);
  if (choices.length === 1 && choices[0].badges.length === 1) {
    return <p className="drink-choices">{choices[0].drink}</p>;
  }
  return (
    <dl className="drink-choices">
      {choices.map(({ track, drink, badges }) => (
        <div key={track}>
          <dt>
            {badges.length
              ? badges.map((letter) => (
                  <span className="track-badge" key={letter}>
                    <span className="sr-only">Track </span>
                    {letter}
                  </span>
                ))
              : track}
          </dt>
          <dd>{drink}</dd>
        </div>
      ))}
    </dl>
  );
}
