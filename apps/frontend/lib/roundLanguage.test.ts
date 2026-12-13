import { expect, test } from 'bun:test';
import { drinkChoices } from './roundLanguage';

test('labels default tracks without renaming saved drink keys or merging identical drinks', () => {
  const drinks = { 'Route A': 'Lime', 'Route B': 'Lime', 'Soft drinks': 'Soda' };
  expect(drinkChoices({ hole: 1, par: 2, drinks })).toEqual([
    { track: 'Track A', drink: 'Lime' },
    { track: 'Track B', drink: 'Lime' },
    { track: 'Soft drinks', drink: 'Soda' },
  ]);
  expect(Object.keys(drinks)).toEqual(['Route A', 'Route B', 'Soft drinks']);
});

test('a host-defined track cannot shadow a default', () => {
  const drinks = { 'Route A': 'Lime', 'Track A': 'Soda' };
  expect(drinkChoices({ hole: 1, par: 2, drinks }).map(choice => choice.track))
    .toEqual(['Route A', 'Track A']);
});
