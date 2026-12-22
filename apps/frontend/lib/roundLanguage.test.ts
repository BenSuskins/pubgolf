import { expect, test } from "bun:test";
import { compactDrinkChoices } from "./roundLanguage";

test("labels default tracks with shared drinks without renaming saved keys", () => {
  const drinks = {
    "Route A": "Lime",
    "Route B": "Lime",
    "Soft drinks": "Soda",
  };
  expect(compactDrinkChoices({ hole: 1, par: 2, drinks })).toEqual([
    { track: "Track A", drink: "Lime", badges: ["A", "B"] },
    { track: "Soft drinks", drink: "Soda", badges: [] },
  ]);
  expect(Object.keys(drinks)).toEqual(["Route A", "Route B", "Soft drinks"]);
});

test("a host-defined track cannot shadow a default", () => {
  const drinks = { "Route A": "Lime", "Track A": "Soda" };
  expect(
    compactDrinkChoices({ hole: 1, par: 2, drinks }).map(
      (choice) => choice.track,
    ),
  ).toEqual(["Route A", "Track A"]);
});
