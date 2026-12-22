import { describe, test, expect, mock, beforeEach } from "bun:test";
import { render, screen, waitFor } from "@testing-library/react";
import { RulesContent } from "@/components/RulesContent";
import { renderToStaticMarkup } from "react-dom/server";
import type { RoutesResponse } from "@/lib/types";
import HowToPlayPage from "./page";

// Mock APIs with controlled promises
const mockGetPenaltyOptions = mock(() =>
  Promise.resolve({
    penalties: [
      { type: "SKIP", name: "Skip", points: 5 },
      { type: "CHUNDER", name: "Chunder", points: 10 },
    ],
  }),
);

const mockGetRoutes = mock<() => Promise<RoutesResponse>>(() =>
  Promise.resolve({
    holes: [
      { hole: 1, par: 1, drinks: { "Route A": "Beer", "Route B": "Wine" } },
    ],
  }),
);

const mockGetGameState = mock(() =>
  Promise.resolve({
    holes: [{ hole: 1, par: 4, drinks: { "Ale Trail": "Guinness" } }],
  }),
);

void mock.module("@/lib/api", () => ({
  getPenaltyOptions: mockGetPenaltyOptions,
  getServerRoundConfig: async () => undefined,
  getServerPenaltyOptions: mockGetPenaltyOptions,
  getRoutes: mockGetRoutes,
  getServerRoutes: mockGetRoutes,
  getGameState: mockGetGameState,
}));

// No stored game by default, so the page falls back to the default course.
const mockGetGameCode = mock<() => string | null>(() => null);
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => ({
    getGameCode: mockGetGameCode,
    getPlayerId: () => null,
    setGameSession: () => {},
    clearSession: () => {},
  }),
}));

void mock.module("next/navigation", () => ({
  useRouter: () => ({
    back: mock(() => {}),
  }),
}));

// The page reads the entry point off the URL rather than useSearchParams, so
// the route keeps prerendering statically for search engines.
function visit(search: string) {
  (
    window as unknown as { happyDOM: { setURL: (url: string) => void } }
  ).happyDOM.setURL(`http://localhost:3000/how-to-play${search}`);
}

describe("HowToPlayPage", () => {
  beforeEach(() => {
    visit("");
    mockGetPenaltyOptions.mockImplementation(() =>
      Promise.resolve({
        penalties: [
          { type: "SKIP", name: "Skip", points: 5 },
          { type: "CHUNDER", name: "Chunder", points: 10 },
        ],
      }),
    );
    mockGetRoutes.mockImplementation(() =>
      Promise.resolve({
        holes: [
          { hole: 1, par: 1, drinks: { "Route A": "Beer", "Route B": "Wine" } },
        ],
      }),
    );
    mockGetPenaltyOptions.mockClear();
    mockGetRoutes.mockClear();
    mockGetGameState.mockClear();
    mockGetGameCode.mockImplementation(() => null);
  });

  describe("loading states", () => {
    test("should show penalties skeleton while loading", () => {
      mockGetPenaltyOptions.mockImplementation(
        () => new Promise(() => {}), // Never resolves
      );
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      expect(screen.getByLabelText(/loading penalties/i)).toBeInTheDocument();
    });

    test("should show routes skeleton while loading", () => {
      mockGetRoutes.mockImplementation(
        () => new Promise(() => {}), // Never resolves
      );
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      expect(screen.getByLabelText(/loading course/i)).toBeInTheDocument();
    });

    test("should hide penalties skeleton after data loads", async () => {
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      // Wait for penalty content to appear
      await waitFor(() => {
        expect(screen.getByText("Skip")).toBeInTheDocument();
      });

      // Then verify skeleton is gone
      expect(
        screen.queryByLabelText(/loading penalties/i),
      ).not.toBeInTheDocument();
    });

    test("should hide routes skeleton after data loads", async () => {
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      // Wait for route content to appear
      await waitFor(() => {
        expect(screen.getByText("Track A")).toBeInTheDocument();
      });

      // Then verify skeleton is gone
      expect(
        screen.queryByLabelText(/loading course/i),
      ).not.toBeInTheDocument();
    });
  });

  describe("data display", () => {
    test("should render penalties after loading", async () => {
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(screen.getByText("Skip")).toBeInTheDocument();
        expect(screen.getByText("Chunder")).toBeInTheDocument();
      });
    });

    test("should render routes table after loading", async () => {
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(screen.getByText("Track A")).toBeInTheDocument();
      });
    });

    test("should render static rules immediately", () => {
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      expect(
        screen.getByText(/finish your drink in as few sips/i),
      ).toBeInTheDocument();
    });
  });

  describe("route rule", () => {
    test("should use generic wording before the course loads", () => {
      mockGetRoutes.mockImplementation(() => new Promise(() => {}));
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      expect(
        screen.getByText(
          "Pick your drink track at the start. No switching mid-round.",
        ),
      ).toBeInTheDocument();
    });

    test("should name the course's routes once loaded", async () => {
      mockGetRoutes.mockImplementation(() =>
        Promise.resolve({
          holes: [
            {
              hole: 1,
              par: 1,
              drinks: {
                "Ale Trail": "Beer",
                "Spirit Run": "Vodka",
                "Wine Walk": "Merlot",
                "Soft Stroll": "Lemonade",
              },
            },
          ],
        }),
      );
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(
          screen.getByText(
            "Pick Ale Trail, Spirit Run, Wine Walk, or Soft Stroll at the start. No switching mid-round.",
          ),
        ).toBeInTheDocument();
      });
    });

    test("should drop the choice when the course has one route", async () => {
      visit("?from=game");
      mockGetGameCode.mockImplementation(() => "ACE007");
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(
          screen.getByText(
            "Everyone plays Ale Trail. One drink track, no switching mid-round.",
          ),
        ).toBeInTheDocument();
      });
    });

    test("should keep generic wording when the course fails to load", async () => {
      mockGetRoutes.mockImplementation(() =>
        Promise.reject(new Error("Network error")),
      );
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(screen.getByText("Skip")).toBeInTheDocument();
      });
      expect(
        screen.getByText(
          "Pick your drink track at the start. No switching mid-round.",
        ),
      ).toBeInTheDocument();
    });
  });

  describe("game course", () => {
    test("should render the game's own course when opened from the game", async () => {
      visit("?from=game");
      mockGetGameCode.mockImplementation(() => "ACE007");
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(screen.getByText("Guinness")).toBeInTheDocument();
      });
      expect(mockGetGameState).toHaveBeenCalledWith("ACE007");
      expect(mockGetRoutes).not.toHaveBeenCalled();
    });

    test("should fall back to the default course when not in a game", async () => {
      visit("?from=game");
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(screen.getByText("Track A")).toBeInTheDocument();
      });
      expect(mockGetGameState).not.toHaveBeenCalled();
    });

    test("should show the default course when opened outside a game", async () => {
      mockGetGameCode.mockImplementation(() => "ACE007");
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(screen.getByText("Track A")).toBeInTheDocument();
      });
      expect(mockGetGameState).not.toHaveBeenCalled();
      expect(mockGetRoutes).toHaveBeenCalled();
    });
  });

  describe("back link", () => {
    test("should go home when opened outside a game", () => {
      mockGetGameCode.mockImplementation(() => "ACE007");
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      const back = screen.getByRole("link", { name: /back to home/i });
      expect(back).toHaveAttribute("href", "/");
      expect(
        screen.queryByText(/back to leaderboard/i),
      ).not.toBeInTheDocument();
    });

    test("should go back to the scoreboard when opened from the game", async () => {
      visit("?from=game");
      mockGetGameCode.mockImplementation(() => "ACE007");
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      await waitFor(() => {
        expect(
          screen.getByRole("link", { name: /back to leaderboard/i }),
        ).toBeInTheDocument();
      });
      expect(screen.queryByText(/back to home/i)).not.toBeInTheDocument();
    });
  });

  describe("error handling", () => {
    test("should handle penalty API failure gracefully", async () => {
      mockGetPenaltyOptions.mockImplementation(() =>
        Promise.reject(new Error("Network error")),
      );
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      // Routes still load independently - wait for them
      await waitFor(() => {
        expect(screen.getByText("Track A")).toBeInTheDocument();
      });

      // Verify penalty skeleton is gone (error was handled)
      expect(
        screen.queryByLabelText(/loading penalties/i),
      ).not.toBeInTheDocument();
    });

    test("should handle routes API failure gracefully", async () => {
      mockGetRoutes.mockImplementation(() =>
        Promise.reject(new Error("Network error")),
      );
      render(
        <RulesContent fromGame={window.location.search === "?from=game"} />,
      );

      // Penalties still load independently - wait for them
      await waitFor(() => {
        expect(screen.getByText("Skip")).toBeInTheDocument();
      });

      // Verify routes skeleton is gone (error was handled)
      expect(
        screen.queryByLabelText(/loading course/i),
      ).not.toBeInTheDocument();
    });
  });
});

describe("public guide", () => {
  test("renders the backend course and penalties in the initial HTML", async () => {
    mockGetPenaltyOptions.mockImplementation(() =>
      Promise.resolve({
        penalties: [{ type: "SKIP", name: "Skip a drink", points: 5 }],
      }),
    );
    mockGetRoutes.mockImplementation(() =>
      Promise.resolve({
        holes: [
          {
            hole: 1,
            par: 3,
            drinks: { "Route A": "Example drink", "Route B": "Another drink" },
          },
        ],
      }),
    );
    const html = renderToStaticMarkup(await HowToPlayPage());
    expect(html).toContain("Skip a drink");
    expect(html).toContain("Example drink");
    expect(html).toContain("Track A");
    expect(html).toContain("The lowest total after nine holes wins.");
    expect(html).toContain(
      "Pick Track A or Track B at the start. No switching mid-round.",
    );
    expect(html).toContain("surface-danger");
  });

  test("keeps the guide readable when the backend is unavailable", async () => {
    mockGetPenaltyOptions.mockImplementation(() =>
      Promise.reject(new Error("offline")),
    );
    mockGetRoutes.mockImplementation(() =>
      Promise.reject(new Error("offline")),
    );
    const html = renderToStaticMarkup(await HowToPlayPage());
    expect(html).toContain("Scoring example");
    expect(html).not.toContain("unavailable");
    expect(html).not.toContain("Example drink");
  });
});
