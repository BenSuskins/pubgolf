import { describe, test, expect, mock } from "bun:test";
import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { CreateGameForm } from "@/components/CreateGameForm";
import { JoinGameForm } from "@/components/JoinGameForm";
import { Leaderboard } from "@/components/Leaderboard";
import { WildcardDeck } from "@/components/WildcardDraw";
import { EventBanner } from "@/components/EventBanner";
import { HostEventsTab } from "@/components/HostEventsTab";
import { HostCourseTab } from "@/components/HostCourseTab";
import { CustomEventSheet } from "@/components/CustomEventSheet";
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
      const pars = [1, 3, 2, 2, 2, 2, 4, 1, 1];

      const { container } = render(
        <Leaderboard players={players} pars={pars} hostPlayerId="1" />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("Wildcard card has no accessibility violations", async () => {
      const { container } = render(
        <WildcardDeck result={{ hole: 2, result: "Free Choice" }} />,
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

    test("HostEventsTab has no accessibility violations", async () => {
      const { container } = render(
        <HostEventsTab
          events={[
            { id: "photo-op", title: "Photo Op", description: "Group photo" },
          ]}
          activeEvent={null}
          activatingEventId={null}
          onActivate={() => {}}
          onOpenCustomEvent={() => {}}
        />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("HostCourseTab has no accessibility violations", async () => {
      const { container } = render(
        <HostCourseTab
          pubs={[
            {
              hole: 1,
              name: "Crown & Anchor",
              latitude: 51.5,
              longitude: -0.1,
            },
          ]}
          course={[
            { hole: 1, par: 4, drinks: { "Ale Trail": "Espresso Martini" } },
          ]}
          onSaveCourse={async () => {}}
        />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    test("CustomEventSheet has no accessibility violations", async () => {
      const { container } = render(
        <CustomEventSheet onTrigger={async () => {}} onClose={() => {}} />,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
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
