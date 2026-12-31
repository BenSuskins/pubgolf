import { expect, test } from "bun:test";
import { eventCopy, isTwist, wildcardLabel } from "./catalogCopy";

test("puts a preset event in the app's words and keeps its other fields", () => {
  expect(
    eventCopy({ id: "photo-op", title: "Photo Op", description: "Old copy" }),
  ).toEqual({
    id: "photo-op",
    title: "Photo op",
    description: "Everyone gets in a group photo here.",
  });
});

test("leaves the host's own event alone", () => {
  const own = { id: "custom-1", title: "Karaoke", description: "Sing up" };
  expect(eventCopy(own)).toEqual(own);
});

test("tells twists from drink swaps", () => {
  expect(isTwist("Double Drink")).toBe(true);
  expect(isTwist("Tequila")).toBe(false);
  expect(wildcardLabel("Free Choice")).toBe("Free choice");
  expect(wildcardLabel("Tequila")).toBe("Tequila");
});
