import { expect, test } from "bun:test";
import { roundRules } from "./roundRules";

const config = {
  holes: [{ hole: 1, par: 2, drinks: { A: "Tea", B: "Coffee" } }],
  minScore: -2,
  maxScore: 7,
  penalties: [{ type: "SKIP", name: "Skip", points: 5 }],
  wildcards: [{ option: "Half score", optionSize: 3 }],
  events: [{ id: "test", title: "Test", description: "Event" }],
};

test("default and edited courses share limits but respect round settings", () => {
  const defaults = roundRules(config);
  expect(defaults.tracks).toEqual(["A", "B"]);
  const holes = [{ hole: 1, par: 3, drinks: { Custom: "Water" } }];
  const round = roundRules(config, {
    holes,
    wildcardsDisabled: true,
    penaltiesDisabled: true,
  });
  expect(round.tracks).toEqual(["Custom"]);
  expect(round.holes).toEqual(holes);
  expect(round.penalties).toEqual([]);
  expect(round.wildcards).toEqual([]);
  expect(round.events).toEqual(config.events);
  expect(round.limits).toEqual({ minScore: -2, maxScore: 7 });
  expect(defaults.penalties).toEqual(config.penalties);
  expect(defaults.wildcards).toEqual(config.wildcards);
});

test("unavailable configuration permits recovery without enabling disabled features", () => {
  expect(roundRules().penalties).toBeUndefined();
  expect(
    roundRules(undefined, { holes: [], penaltiesDisabled: true }).penalties,
  ).toEqual([]);
});
