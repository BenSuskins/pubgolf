import { describe, test, expect } from "bun:test";
import { drinkTrackRule } from "./constants";

describe("drinkTrackRule", () => {
  test("should fall back to generic wording for no tracks", () => {
    expect(drinkTrackRule([])).toBe(
      "Pick your drink track at the start and stick with it all round.",
    );
  });

  test("should ignore blank track names", () => {
    expect(drinkTrackRule(["  ", ""])).toBe(
      "Pick your drink track at the start and stick with it all round.",
    );
  });

  test("should drop the choice for a single track", () => {
    expect(drinkTrackRule(["Ale Trail"])).toBe(
      "Everyone plays the same drinks.",
    );
  });

  test('should join two tracks with "or"', () => {
    expect(drinkTrackRule(["Route A", "Route B"])).toBe(
      "Pick Track A or Track B at the start and stick with it all round.",
    );
  });

  test("should comma-join three tracks", () => {
    expect(drinkTrackRule(["Route A", "Route B", "Route C"])).toBe(
      "Pick Track A, Track B, or Route C at the start and stick with it all round.",
    );
  });

  test("should comma-join four custom-named tracks", () => {
    expect(
      drinkTrackRule(["Ale Trail", "Spirit Run", "Wine Walk", "Soft Stroll"]),
    ).toBe(
      "Pick Ale Trail, Spirit Run, Wine Walk, or Soft Stroll at the start and stick with it all round.",
    );
  });

  test("should trim surrounding whitespace from names", () => {
    expect(drinkTrackRule([" Route A ", "Route B"])).toBe(
      "Pick Track A or Track B at the start and stick with it all round.",
    );
  });
});
