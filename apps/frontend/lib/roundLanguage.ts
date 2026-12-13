import type { RouteHole } from './types';

// docs/GLOSSARY.md. Keep gameCode, randomise and drink keys intact on the wire.
export const roundLabels = {
  gameCode: 'Game code',
  invite: 'Invite players',
  menu: 'Round menu',
  route: 'Pub route',
  course: 'Course',
  wildcard: 'Spin wildcard',
  result: 'My wildcard',
  score: 'Log your sips',
};

// Never merge a legacy default with a host's own "Track A" or "Track B".
export function drinkTrackLabel(key: string, keys: string[]) {
  const label = key.replace(/^Route ([AB])$/, 'Track $1');
  return keys.some(other => other.trim().toLowerCase() === label.toLowerCase()) ? key : label;
}

export function drinkChoices(hole: RouteHole) {
  const names = Object.keys(hole.drinks);
  return names.map(key => ({
    track: drinkTrackLabel(key, names),
    drink: hole.drinks[key],
  }));
}
