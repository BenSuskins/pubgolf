import { beforeEach, expect, mock, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { WildcardDraw } from "./WildcardDraw";
import { WildcardSheet } from "./WildcardSheet";
import type { Player } from "@/lib/types";

const draw = mock(async () => ({ hole: 2, result: "Free Choice" }));
void mock.module("@/lib/api", () => ({
  getRandomiseOptions: async () => ({
    options: [
      { option: "Free Choice", optionSize: 1 },
      { option: "Wine", optionSize: 3 },
    ],
  }),
  spinWheel: draw,
}));
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => ({
    getGameCode: () => "par001",
    getPlayerId: () => "me",
  }),
}));

const player: Player = {
  id: "me",
  name: "Sam",
  currentHole: 2,
  rank: 1,
  holesPlayed: 1,
  totalScore: 0,
  parRelative: 0,
  scores: [0, null, null],
  penalties: [],
  randomise: null,
};

const onClose = mock();
beforeEach(() => draw.mockClear());

test("draws once for the first unplayed hole and announces the result", async () => {
  render(<WildcardDraw onClose={onClose} gameCode="PAR001" player={player} />);
  const button = screen.getByRole("button", { name: "Draw a card for hole 2" });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(await screen.findByText(/Play this card on hole 2/)).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Hole 2: Free choice");
  expect(draw).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: /draw/i })).toBeNull();
});

test("refuses to draw after a session change", () => {
  render(<WildcardDraw onClose={onClose} gameCode="ACE999" player={player} />);
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("alert")).toHaveTextContent("switched rounds");
  expect(draw).not.toHaveBeenCalled();
});

test("shows relative odds and comes back to the card", async () => {
  render(
    <WildcardSheet
      onClose={onClose}
      onDraw={() => {}}
      gameCode="PAR001"
      player={player}
    />,
  );
  fireEvent.click(await screen.findByText("See what’s in the deck"));
  const drinks = screen.getByRole("list", { name: "Drinks" });
  expect(within(drinks).getByText("75%")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(
    screen.getByRole("button", { name: "Draw a card for hole 2" }),
  ).toBeVisible();
});

test("reopens a saved card after the last hole", () => {
  render(
    <WildcardDraw
      onClose={onClose}
      gameCode="PAR001"
      player={{
        ...player,
        scores: [0, 2, 3],
        randomise: { hole: 2, result: "Beer" },
      }}
    />,
  );
  expect(screen.getByText("Beer")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Back to the round" }));
  expect(onClose).toHaveBeenCalled();
});

test("does not offer a draw after all holes are played", () => {
  render(
    <WildcardDraw
      onClose={onClose}
      gameCode="PAR001"
      player={{ ...player, scores: [1, 0, 3] }}
    />,
  );
  expect(screen.queryByRole("button")).toBeNull();
});
