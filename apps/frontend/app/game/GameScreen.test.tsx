import { expect, mock, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { GameState, PubLocation, RouteData } from "@/lib/types";

const getGameState = mock(async (): Promise<GameState> => {
  throw new Error("offline");
});
const getPenaltyOptions = mock(async () => ({
  penalties: [
    { type: "SKIP", points: 5, name: "Skip a drink" },
    { type: "CHUNDER", points: 10, name: "Tactical chunder" },
  ],
}));
const submitScore = mock(async () => {});
const getRoute = mock(async (): Promise<RouteData> => ({
  pubs: [],
  route: null,
}));
let publish: (state: GameState) => void;
void mock.module("next/link", () => ({
  default: ({ href, children }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href}>{children}</a>
  ),
}));
// Keep the foreground session independent of other suites' storage mocks.
const session = { getGameCode: () => "abc123", getPlayerId: () => "a" };
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => session,
}));
void mock.module("@/lib/api", () => ({
  getGameState,
  getPenaltyOptions,
  submitScore,
  getAvailableEvents: mock(),
  activateEvent: mock(),
  activateCustomEvent: mock(),
  endEvent: mock(),
  completeGame: mock(),
  setHoles: mock(),
  getRandomiseOptions: mock(),
  spinWheel: mock(),
  getRoute,
}));
void mock.module("@/hooks/useGameStream", () => ({
  useGameStream: ({
    onGameStateUpdate,
  }: {
    onGameStateUpdate: typeof publish;
  }) => {
    publish = onGameStateUpdate;
    return { connectionError: null };
  },
}));
void mock.module("@/components/MiniMapPreview", () => ({
  default: () => null,
}));
const { default: GameScreen } = await import("./GameScreen");

async function openLeaderboard(
  serverFailed = false,
  initialPubs?: PubLocation[],
) {
  getPenaltyOptions.mockClear();
  submitScore.mockClear();
  getGameState.mockClear();
  getRoute.mockReset();
  getRoute.mockResolvedValue({ pubs: [], route: null });
  const game: GameState = {
    gameId: "1",
    gameCode: "ABC123",
    status: "ACTIVE",
    hostPlayerId: "a",
    activeEvent: null,
    holes: Array.from({ length: 9 }, (_, i) => ({
      hole: i + 1,
      par: 3,
      drinks: {},
    })),
    players: [
      {
        id: "a",
        name: "Alice",
        rank: 1,
        currentHole: 2,
        holesPlayed: 1,
        scores: [0, null, null],
        totalScore: 0,
        parRelative: -3,
        randomise: null,
        penalties: [],
      },
    ],
  };
  await act(async () => {
    render(
      <GameScreen
        initialGame={game}
        initialPubs={initialPubs}
        playerId="a"
        config={
          serverFailed
            ? undefined
            : {
                holes: game.holes,
                penalties: [],
                events: [],
                wildcards: [],
                minScore: -10,
                maxScore: 10,
              }
        }
      />,
    );
  });
  return game;
}

test("links to the displayed pub only while its hole is unplayed", async () => {
  const game = await openLeaderboard(false, [
    { hole: 2, name: "Second pub", latitude: 51.51, longitude: -0.04 },
    { hole: 3, name: "Third pub", latitude: 51.52, longitude: -0.03 },
  ]);
  const directions = screen.getByRole("link", {
    name: /Walk there to Second pub/,
  });
  expect(directions).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&destination=51.51%2C-0.04&travelmode=walking",
  );
  expect(directions).toHaveAttribute("target", "_blank");
  await act(async () =>
    publish({
      ...game,
      players: [{ ...game.players[0], scores: [0, 3, null] }],
    }),
  );
  expect(screen.queryByRole("link", { name: /Walk there/ })).toBeNull();
  await act(async () => publish({ ...game, status: "COMPLETED" }));
  expect(screen.queryByRole("link", { name: /Walk there/ })).toBeNull();
});

test("keeps directions hidden for unmapped or unusable coordinates", async () => {
  const game = await openLeaderboard(false, [
    { hole: 1, name: "First pub", latitude: 51.51, longitude: -0.04 },
    { hole: 2, name: "Invalid pub", latitude: 91, longitude: -0.03 },
  ]);
  expect(screen.getByRole("heading", { name: "Invalid pub" })).toBeVisible();
  expect(screen.queryByRole("link", { name: /Walk there/ })).toBeNull();
  await act(async () =>
    publish({ ...game, players: [{ ...game.players[0], currentHole: 3 }] }),
  );
  expect(screen.getByRole("heading", { name: "Hole 3" })).toBeVisible();
  expect(screen.queryByRole("link", { name: /Walk there/ })).toBeNull();
});

test("refreshes a mapped route on focus and coalesces wake events", async () => {
  await openLeaderboard(false, [
    { hole: 2, name: "Old pub", latitude: 51.51, longitude: -0.04 },
  ]);
  expect(getRoute).not.toHaveBeenCalled();
  const pending = Promise.withResolvers<RouteData>();
  getRoute.mockReturnValueOnce(pending.promise);
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(getRoute).toHaveBeenCalledTimes(1);
  await act(async () =>
    pending.resolve({
      pubs: [{ hole: 2, name: "New pub", latitude: 51.52, longitude: -0.04 }],
      route: null,
    }),
  );
  expect(screen.getByRole("heading", { name: "New pub" })).toBeVisible();
  expect(
    screen.getByRole("link", { name: /Walk there to New pub/ }),
  ).toHaveAttribute(
    "href",
    expect.stringContaining("destination=51.52%2C-0.04"),
  );
});

test("refreshes the course when opened and preserves the route if refresh fails", async () => {
  await openLeaderboard(false, []);
  getRoute.mockResolvedValueOnce({
    pubs: [{ hole: 2, name: "New pub", latitude: 51.52, longitude: -0.04 }],
    route: null,
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Course" })),
  );
  expect(screen.getByRole("dialog", { name: "Pub route" })).toBeVisible();
  expect(
    screen.getByRole("heading", { name: /Hole 2 · New pub/ }),
  ).toBeVisible();
  getRoute.mockRejectedValueOnce(new Error("offline"));
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(
    screen.getByRole("heading", { name: /Hole 2 · New pub/ }),
  ).toBeVisible();
  getRoute.mockResolvedValueOnce({ pubs: [], route: null });
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(screen.getByRole("dialog", { name: "Course" })).toBeVisible();
  expect(screen.queryByRole("link", { name: /Walk there/ })).toBeNull();
});

test("keeps the server leaderboard visible when a wake-up refresh fails", async () => {
  await openLeaderboard();
  expect(getGameState).not.toHaveBeenCalled();
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(getGameState).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/These are from the last update/)).toBeVisible();
  expect(screen.getByText("Alice")).toBeVisible();
});

test("a late wake-up response cannot replace newer live standings", async () => {
  const game = await openLeaderboard();
  const refresh = Promise.withResolvers<GameState>();
  getGameState.mockReturnValueOnce(refresh.promise);
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    publish({ ...game, players: [{ ...game.players[0], currentHole: 3 }] });
    refresh.resolve(game);
  });
  expect(getGameState).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/Hole 3 of 9/)).toBeVisible();
});

/** The sheet's own button shares its name with the bar's, which sits behind it. */
async function saveSips() {
  await act(async () => {
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Log your sips",
      }),
    );
  });
}

async function clickButton(name: RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

test("waits for the saved score before opening the next hole", async () => {
  const game = await openLeaderboard();
  expect(getPenaltyOptions).not.toHaveBeenCalled();
  const refresh = Promise.withResolvers<GameState>();
  getGameState.mockReturnValueOnce(refresh.promise);
  await clickButton(/log your sips/i);
  await saveSips();
  expect(screen.getByRole("dialog")).toBeVisible();
  expect(submitScore).toHaveBeenCalledTimes(1);
  await act(async () => {
    refresh.resolve({
      ...game,
      players: [{ ...game.players[0], currentHole: 3, scores: [0, 3, null] }],
    });
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  await clickButton(/log your sips/i);
  expect(screen.getByRole("dialog", { name: /Hole 3/ })).toBeVisible();
});

test("recovers penalty choices when server options were unavailable", async () => {
  await openLeaderboard(true);
  await clickButton(/log your sips/i);
  expect(getPenaltyOptions).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole("button", { name: /Tactical chunder/ }),
  ).toBeVisible();
  await clickButton(/Skip a drink/);
  await saveSips();
  expect(submitScore).toHaveBeenCalledWith("ABC123", "a", 2, 5, "SKIP");
});

test("a failed post-save refresh blocks stale edits until live standings recover", async () => {
  const game = await openLeaderboard();
  await clickButton(/log your sips/i);
  await saveSips();
  expect(screen.getByText(/score is saved, but/)).toBeVisible();
  expect(screen.queryByRole("button", { name: /log your sips/i })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Hole 2,/ })).toBeNull();
  await act(async () => {
    publish({
      ...game,
      players: [{ ...game.players[0], currentHole: 3, scores: [0, 3, null] }],
    });
  });
  await clickButton(/log your sips/i);
  expect(screen.getByRole("dialog", { name: /Hole 3/ })).toBeVisible();
  expect(submitScore).toHaveBeenCalledTimes(1);
});

test("retries a delayed leaderboard in place without writing the score again", async () => {
  const game = await openLeaderboard();
  getGameState.mockResolvedValueOnce(game);
  await clickButton(/log your sips/i);
  await saveSips();

  const retry = Promise.withResolvers<GameState>();
  getGameState.mockReturnValueOnce(retry.promise);
  await clickButton(/^try again$/i);
  await clickButton(/^try again$/i);
  expect(screen.getByText(/Updating the leaderboard/)).toBeVisible();
  expect(screen.getByText("Alice")).toBeVisible();
  expect(getGameState).toHaveBeenCalledTimes(2);
  await act(async () => {
    retry.reject(new Error("offline"));
  });
  expect(screen.getByText(/score is saved, but/)).toBeVisible();
  expect(screen.queryByRole("button", { name: /log your sips/i })).toBeNull();

  getGameState.mockResolvedValueOnce({
    ...game,
    players: [{ ...game.players[0], currentHole: 3, scores: [0, 3, null] }],
  });
  await clickButton(/^try again$/i);
  await clickButton(/log your sips/i);
  expect(screen.getByRole("dialog", { name: /Hole 3/ })).toBeVisible();
  expect(submitScore).toHaveBeenCalledTimes(1);
});

test("a live score confirmation wins over a stale retry; unrelated updates do not unlock scoring", async () => {
  const game = await openLeaderboard();
  await clickButton(/log your sips/i);
  await saveSips();
  await act(async () => {
    publish({ ...game, players: [{ ...game.players[0], rank: 2 }] });
  });
  expect(screen.queryByRole("button", { name: /log your sips/i })).toBeNull();

  const retry = Promise.withResolvers<GameState>();
  getGameState.mockReturnValueOnce(retry.promise);
  await clickButton(/^try again$/i);
  await act(async () => {
    publish({
      ...game,
      players: [{ ...game.players[0], currentHole: 3, scores: [0, 3, null] }],
    });
    retry.resolve(game);
  });
  expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
  await clickButton(/log your sips/i);
  expect(screen.getByRole("dialog", { name: /Hole 3/ })).toBeVisible();
  expect(submitScore).toHaveBeenCalledTimes(1);
});

test("live capabilities override the legacy host and status checks", async () => {
  const game = await openLeaderboard();
  expect(screen.getByRole("button", { name: "Log your sips" })).toBeVisible();
  const capabilities = {
    canInvitePlayers: false,
    canEditCourse: false,
    canEndRound: false,
    canDrawWildcard: false,
    canSubmitScore: false,
    canTriggerEvent: false,
  };
  await act(async () => {
    publish({ ...game, players: [{ ...game.players[0], capabilities }] });
  });
  expect(
    screen.queryByRole("button", {
      name: /Invite|Wildcard|Log your sips/,
    }),
  ).toBeNull();
  await clickButton(/^More$/);
  expect(screen.queryByRole("button", { name: /event/i })).toBeNull();
});
