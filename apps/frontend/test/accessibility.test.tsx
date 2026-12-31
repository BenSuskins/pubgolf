import { describe, test, expect, mock } from "bun:test";
import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { CreateGameForm } from "@/components/CreateGameForm";
import { JoinGameForm } from "@/components/JoinGameForm";
import { Leaderboard } from "@/components/Leaderboard";
import { WildcardDraw } from "@/components/WildcardDraw";
import { EventBanner } from "@/components/EventBanner";
import { CourseEditor } from "@/components/CourseEditor";
import { MoreSheet } from "@/components/MoreSheet";
import { Results } from "@/components/Results";
import { WriteEvent } from "@/components/WriteEvent";
import { AddRouteSheet } from "@/components/AddRouteSheet";
import type { Player, ActiveEvent } from "@/lib/types";

// Mock next/navigation
const mockPush = mock(() => {});
const mockReplace = mock(() => {});
void mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mock(() => {}),
    forward: mock(() => {}),
    refresh: mock(() => {}),
    prefetch: mock(() => {}),
  }),
  useSearchParams: () => ({
    get: () => null,
  }),
}));

// Mock useLocalStorage
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => ({
    setGameSession: mock(() => {}),
    getGameCode: () => null,
    getPlayerId: () => null,
    getPlayerName: () => null,
    clearSession: () => {},
  }),
}));

// Mock API
void mock.module("@/lib/api", () => ({
  createGame: mock(() =>
    Promise.resolve({
      gameId: "game-123",
      gameCode: "ABCD",
      playerId: "player-456",
      playerName: "Test User",
    }),
  ),
  joinGame: mock(() =>
    Promise.resolve({
      gameCode: "ABCD",
      playerId: "player-456",
      playerName: "Test User",
    }),
  ),
}));

expect.extend(toHaveNoViolations);

const players: Player[] = [
  {
    id: "1",
    name: "Player One",
    scores: [1, 2, 3, 2, 2, 2, 4, 1, 1],
    currentHole: 9,
    rank: 1,
    holesPlayed: 9,
    parRelative: 0,
    totalScore: 18,
    randomise: null,
    penalties: [],
  },
  {
    id: "2",
    name: "Player Two",
    scores: [1, 3, 2, 2, 2, 2, 4, 1, 1],
    currentHole: 9,
    rank: 1,
    holesPlayed: 9,
    parRelative: 0,
    totalScore: 18,
    randomise: null,
    penalties: [],
  },
];

describe("Accessibility Tests", () => {
  describe("Forms", () => {
    test("CreateGameForm has no accessibility violations", async () => {
      const { container } = render(<CreateGameForm />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("JoinGameForm has no accessibility violations", async () => {
      const { container } = render(<JoinGameForm />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Components", () => {
    test("Leaderboard has no accessibility violations", async () => {
      const pars = [1, 3, 2, 2, 2, 2, 4, 1, 1];

      const { container } = render(
        <Leaderboard players={players} pars={pars} hostPlayerId="1" />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("Wildcard card has no accessibility violations", async () => {
      const { container } = render(
        <WildcardDraw
          gameCode="ABCD"
          player={{
            ...players[0],
            randomise: { hole: 2, result: "Free Choice" },
          }}
          onClose={() => {}}
        />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("EventBanner has no accessibility violations", async () => {
      const event: ActiveEvent = {
        id: "event-1",
        title: "Test Event",
        description: "This is a test event",
        activatedAt: new Date().toISOString(),
      };

      const { container } = render(<EventBanner event={event} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("MoreSheet has no accessibility violations", async () => {
      const { container } = render(
        <MoreSheet
          game={{
            gameId: "1",
            gameCode: "ABCD",
            status: "ACTIVE",
            hostPlayerId: "1",
            activeEvent: null,
            holes: [],
            players,
          }}
          pubs={[]}
          penalties={[]}
          initialEvents={[]}
          actions={{
            canInvitePlayers: true,
            canEditCourse: true,
            canEndRound: true,
            canDrawWildcard: true,
            canSubmitScore: true,
            canTriggerEvent: true,
          }}
          onChange={() => {}}
          onInvite={() => {}}
          onCourse={() => {}}
          onClose={() => {}}
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    test("CourseEditor has no accessibility violations", async () => {
      const { container } = render(
        <CourseEditor
          holes={[{ hole: 1, par: 4, drinks: { Ale: "Stout", Soft: "Cola" } }]}
          onSave={async () => {}}
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    test("WriteEvent has no accessibility violations", async () => {
      const { container } = render(
        <WriteEvent
          onAnnounce={async () => {}}
          onBusy={() => {}}
          onDone={() => {}}
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    test("Results has no accessibility violations", async () => {
      const { container } = render(
        <Results players={players} pars={[1]} currentPlayerId="1" />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    test("AddRouteSheet has no accessibility violations", async () => {
      const { container } = render(
        <AddRouteSheet
          pars={[4, 3]}
          existingNames={["Ale Trail"]}
          maxNameLength={40}
          maxDrinkLength={100}
          onCreate={() => {}}
          onClose={() => {}}
        />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
