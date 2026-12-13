import type { RouteHole } from '@/lib/types';
import { compactDrinkChoices } from '@/lib/roundLanguage';

export function DrinkChoices({ hole }: { hole: RouteHole }) {
  return <dl className="drink-choices">
    {compactDrinkChoices(hole).map(({ track, drink, badges }) => (
      <div key={track}>
        <dt>{badges.length ? badges.map(letter => (
          <span className="track-badge" key={letter}>
            <span className="sr-only">Track </span>{letter}
          </span>
        )) : track}</dt>
        <dd>{drink}</dd>
      </div>
    ))}
  </dl>;
}
