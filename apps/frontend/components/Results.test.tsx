import { expect, test } from "bun:test";
import { render, screen, within } from "@testing-library/react";
import type { Player } from "@/lib/types";
import { Results } from "./Results";

const player = (name: string, rank: number, holesPlayed = 9): Player => ({
  id: name,
  name,
  rank,
  holesPlayed,
  currentHole: 9,
  totalScore: 15 + rank,
  parRelative: rank - 3,
  scores: Array(9).fill(holesPlayed ? 2 : null),
  randomise: null,
  penalties: [],
});

const show = (players: Player[]) =>
  render(<Results players={players} pars={[]} currentPlayerId="Ben" />);

test("crowns the winner and puts the top three on the podium", () => {
  show([
    player("Jess", 1),
    player("Ben", 2),
    player("Tom", 3),
    player("Cal", 4),
  ]);
  expect(
    screen.getByRole("heading", { name: "Jess wins with 16 strokes" }),
  ).toBeVisible();
  const podium = within(screen.getByRole("list", { name: "Podium" }));
  expect(podium.getAllByRole("listitem")).toHaveLength(3);
  expect(podium.queryByText("Cal")).toBeNull();
  expect(
    screen.getByRole("link", { name: "Host another round" }),
  ).toBeVisible();
});

test("leaves players who never logged a hole off the podium", () => {
  show([player("Jess", 1), player("Ben", 2, 0)]);
  expect(screen.queryByRole("list", { name: "Podium" })).toBeNull();
  expect(screen.getByRole("button", { name: /Ben/ })).toBeVisible();
});
