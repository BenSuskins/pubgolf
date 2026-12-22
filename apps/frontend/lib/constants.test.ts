import { describe, test, expect } from "bun:test";
import { RULES, buildRules, drinkTrackRule } from "./constants";

describe("RULES", () => {
  test("should export an array of 4 rules", () => {
    expect(RULES).toHaveLength(4);
  });

  test("should all be non-empty strings", () => {
    RULES.forEach((rule) => {
      expect(typeof rule).toBe("string");
      expect(rule.length).toBeGreaterThan(0);
    });
  });

  test("should use generic track wording when no tracks are known", () => {
    expect(RULES[1]).toBe(
      "Pick your drink track at the start. No switching mid-round.",
    );
  });
});

describe("drinkTrackRule", () => {
  test("should fall back to generic wording for no tracks", () => {
    expect(drinkTrackRule([])).toBe(
      "Pick your drink track at the start. No switching mid-round.",
    );
  });

  test("should ignore blank track names", () => {
    expect(drinkTrackRule(["  ", ""])).toBe(
      "Pick your drink track at the start. No switching mid-round.",
    );
  });

  test("should drop the choice for a single track", () => {
    expect(drinkTrackRule(["Ale Trail"])).toBe(
      "Everyone plays Ale Trail. One drink track, no switching mid-round.",
    );
  });

  test('should join two tracks with "or"', () => {
    expect(drinkTrackRule(["Route A", "Route B"])).toBe(
      "Pick Track A or Track B at the start. No switching mid-round.",
    );
  });

  test("should comma-join three tracks", () => {
    expect(drinkTrackRule(["Route A", "Route B", "Route C"])).toBe(
      "Pick Track A, Track B, or Route C at the start. No switching mid-round.",
    );
  });

  test("should comma-join four custom-named tracks", () => {
    expect(
      drinkTrackRule(["Ale Trail", "Spirit Run", "Wine Walk", "Soft Stroll"]),
    ).toBe(
      "Pick Ale Trail, Spirit Run, Wine Walk, or Soft Stroll at the start. No switching mid-round.",
    );
  });

  test("should trim surrounding whitespace from names", () => {
    expect(drinkTrackRule([" Route A ", "Route B"])).toBe(
      "Pick Track A or Track B at the start. No switching mid-round.",
    );
  });
});

describe("buildRules", () => {
  test("should always return 4 rules", () => {
    expect(buildRules(["Route A", "Route B"])).toHaveLength(4);
    expect(buildRules(["Only Route"])).toHaveLength(4);
  });

  test("should place the track rule second", () => {
    expect(buildRules(["Ale Trail", "Spirit Run"])[1]).toBe(
      drinkTrackRule(["Ale Trail", "Spirit Run"]),
    );
  });

  test("should keep the other rules unchanged", () => {
    const rules = buildRules(["Ale Trail", "Spirit Run"]);

    expect(rules[0]).toBe(RULES[0]);
    expect(rules[2]).toBe(RULES[2]);
    expect(rules[3]).toBe(RULES[3]);
  });
});
