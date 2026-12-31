import { beforeEach, expect, mock, test } from "bun:test";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { GameState } from "@/lib/types";

const game: GameState = {
  gameId: "1",
  gameCode: "ABC123",
  status: "ACTIVE",
  hostPlayerId: "a",
  activeEvent: null,
  holes: [{ hole: 1, par: 3, drinks: { Ale: "Stout" } }],
  players: ["Alice", "Bea"].map((name, index) => ({
    id: "ab"[index],
    name,
    rank: 1,
    currentHole: 1,
    holesPlayed: index,
    scores: [index || null],
    totalScore: index,
    parRelative: 0,
    randomise: null,
    penalties: [],
  })),
};
const activateEvent = mock(async () => game);
const completeGame = mock(async () => ({ ...game, status: "COMPLETED" }));
void mock.module("@/lib/api", () => ({
  activateEvent,
  completeGame,
  activateCustomEvent: mock(),
  endEvent: mock(),
  getAvailableEvents: mock(),
}));
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => ({ getPlayerId: () => "a" }),
}));
const { MoreSheet } = await import("./MoreSheet");

const onClose = mock();
const onChange = mock();
const onCourse = mock();
const onWildcard = mock();

function open(isHost = true, activeEvent: GameState["activeEvent"] = null) {
  render(
    <MoreSheet
      game={{ ...game, activeEvent }}
      pubs={[]}
      penalties={[]}
      initialEvents={[{ id: "photo-op", title: "Photo Op", description: "" }]}
      actions={{
        canInvitePlayers: true,
        canEditCourse: isHost,
        canEndRound: isHost,
        canTriggerEvent: isHost,
        canDrawWildcard: true,
        canSubmitScore: true,
      }}
      onChange={onChange}
      onInvite={mock()}
      onCourse={onCourse}
      onWildcard={onWildcard}
      onClose={onClose}
    />,
  );
}

const press = (name: RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

beforeEach(() => {
  for (const spy of [onClose, onChange, activateEvent, completeGame])
    spy.mockClear();
});

test("leads to the course and the wildcard", async () => {
  open(false);
  await press(/^Course$/);
  expect(onCourse).toHaveBeenCalled();
  await press(/^Wildcard$/);
  expect(onWildcard).toHaveBeenCalled();
});

test("keeps the host tools from everyone else", () => {
  open(false);
  expect(screen.getByRole("button", { name: /House rules/ })).toBeVisible();
  expect(
    screen.getByRole("button", { name: /Invite your mates/ }),
  ).toBeVisible();
  expect(screen.queryByText("Host tools")).toBeNull();
  expect(screen.queryByRole("button", { name: /Finish the round/ })).toBeNull();
});

test("confirms an event before announcing it, and goes back a step at a time", async () => {
  open();
  await press(/Announce an event/);
  await press(/Photo op/);
  expect(
    screen.getByRole("dialog", { name: "Announce Photo op?" }),
  ).toBeVisible();
  await press(/^Back$/);
  expect(
    screen.getByRole("dialog", { name: "Announce an event" }),
  ).toBeVisible();
  await press(/^Back$/);
  expect(screen.getByRole("dialog", { name: "More" })).toBeVisible();
  expect(activateEvent).not.toHaveBeenCalled();

  await press(/Announce an event/);
  await press(/Photo op/);
  await press(/Announce it/);
  expect(activateEvent).toHaveBeenCalledWith("ABC123", "photo-op", "a");
  expect(onClose).toHaveBeenCalled();
});

test("does not start a second event over a live one", async () => {
  open(true, {
    id: "photo-op",
    title: "Photo Op",
    description: "",
    activatedAt: "2026-01-01T00:00:00Z",
  });
  await press(/Announce an event/);
  expect(screen.getByRole("button", { name: /Photo op/ })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Write your own" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "End it" })).toBeEnabled();
});

test("warns about unfinished players before the round is finished", async () => {
  open();
  await press(/Finish the round/);
  expect(
    screen.getByText("Alice hasn’t logged all nine holes yet."),
  ).toBeVisible();
  expect(completeGame).not.toHaveBeenCalled();
  await press(/^Finish the round$/);
  expect(completeGame).toHaveBeenCalledWith("ABC123", "a");
  expect(onClose).toHaveBeenCalled();
  expect(onChange).toHaveBeenCalled();
});

test("shows a failure and lets the host try again", async () => {
  completeGame.mockRejectedValueOnce(new Error("No signal"));
  open();
  await press(/Finish the round/);
  await press(/^Finish the round$/);
  expect(screen.getByRole("alert")).toHaveTextContent("No signal");
  expect(
    screen.getByRole("button", { name: "Finish the round" }),
  ).toBeEnabled();
  expect(onClose).not.toHaveBeenCalled();
});
