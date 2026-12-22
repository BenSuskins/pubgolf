import { beforeEach, expect, mock, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { WildcardDraw } from "./WildcardDraw";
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

beforeEach(() => draw.mockClear());

test("draws once for the first unplayed hole and announces the result", async () => {
  render(<WildcardDraw gameCode="PAR001" player={player} />);
  const button = screen.getByRole("button", { name: "Draw for hole 2" });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(await screen.findByText("Your wildcard · Hole 2")).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Hole 2 · Free Choice");
  expect(draw).toHaveBeenCalledTimes(1);
  expect(button).toBeDisabled();
});

test("shows relative odds and rejects a session change", async () => {
  render(<WildcardDraw gameCode="ACE999" player={player} />);
  fireEvent.click(await screen.findByText("Cards and odds"));
  expect(await screen.findByText("25.0%")).toBeVisible();
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("alert")).toHaveTextContent("Round changed");
  expect(draw).not.toHaveBeenCalled();
});

test("reopens a saved card after the last hole", async () => {
  render(
    <WildcardDraw
      gameCode="PAR001"
      player={{
        ...player,
        scores: [0, 2, 3],
        randomise: { hole: 2, result: "Beer" },
      }}
    />,
  );
  await screen.findByText("Cards and odds");
  expect(screen.getByText("Beer")).toBeVisible();
  expect(screen.getByRole("button")).toBeDisabled();
});

test("does not offer a draw after all holes are played", () => {
  render(
    <WildcardDraw
      gameCode="PAR001"
      player={{ ...player, scores: [1, 0, 3] }}
    />,
  );
  expect(screen.queryByRole("button")).toBeNull();
});
