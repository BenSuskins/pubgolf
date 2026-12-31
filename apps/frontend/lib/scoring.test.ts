import { describe, test, expect } from "bun:test";
import { formatParRelative, hasPlayedHole, resultSummary } from "./scoring";

describe("hasPlayedHole", () => {
  test("should treat null as not played", () => {
    expect(hasPlayedHole(null)).toBe(false);
  });

  test("should treat 0 as a real played score", () => {
    expect(hasPlayedHole(0)).toBe(true);
  });

  test("should treat any other score as played", () => {
    expect(hasPlayedHole(3)).toBe(true);
    expect(hasPlayedHole(-2)).toBe(true);
  });
});

describe("formatParRelative", () => {
  test("should format level par as E", () => {
    expect(formatParRelative(0)).toBe("E");
  });

  test("should format over and under par with signs", () => {
    expect(formatParRelative(3)).toBe("+3");
    expect(formatParRelative(-2)).toBe("−2");
  });
});

describe("resultSummary", () => {
  const player = (name: string, rank: number, totalScore: number) => ({
    name,
    rank,
    totalScore,
  });

  test("names the winner and their strokes", () => {
    expect(resultSummary([player("Jess", 1, 16), player("Ben", 2, 18)])).toBe(
      "Jess wins with 16 strokes",
    );
    expect(resultSummary([player("Jess", 1, 1)])).toBe(
      "Jess wins with 1 stroke",
    );
  });

  test("shares the win when players tie", () => {
    expect(
      resultSummary([
        player("Jess", 1, 16),
        player("Ben", 1, 16),
        player("Tom", 1, 16),
      ]),
    ).toBe("Jess, Ben and Tom tie on 16 strokes");
  });

  test("copes with a round nobody played", () => {
    expect(resultSummary([])).toBe("Nobody logged a hole this time");
  });
});
