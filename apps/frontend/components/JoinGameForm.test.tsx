import { describe, test, expect, mock, beforeEach } from "bun:test";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JoinGameForm } from "./JoinGameForm";
import { ApiError } from "@/lib/apiTransport";

// Mock next/navigation
const mockPush = mock(() => {});
const mockSearchParams = new URLSearchParams();
void mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mock(() => {}),
    back: mock(() => {}),
    forward: mock(() => {}),
    refresh: mock(() => {}),
    prefetch: mock(() => {}),
  }),
  useSearchParams: () => mockSearchParams,
}));

// Mock useLocalStorage
const mockSetGameSession = mock(() => {});
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => ({
    setGameSession: mockSetGameSession,
    getGameCode: () => null,
    getPlayerId: () => null,
    clearSession: () => {},
  }),
}));

// Mock API
const mockJoinGame = mock(() =>
  Promise.resolve({
    gameId: "game-123",
    gameCode: "WXYZ",
    playerId: "player-789",
    playerName: "Test Player",
  }),
);
void mock.module("@/lib/api", () => ({
  joinGame: mockJoinGame,
}));

describe("JoinGameForm", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockSetGameSession.mockClear();
    mockJoinGame.mockClear();
    mockJoinGame.mockResolvedValue({
      gameId: "game-123",
      gameCode: "WXYZ",
      playerId: "player-789",
      playerName: "Test Player",
    });
    // Clear search params
    mockSearchParams.delete("gameCode");
  });

  describe("rendering", () => {
    test("should render name input and game code input", () => {
      render(<JoinGameForm />);

      expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/game code/i)).toBeInTheDocument();
    });

    test("should render submit button", () => {
      render(<JoinGameForm />);

      expect(
        screen.getByRole("button", { name: /join the round/i }),
      ).toBeInTheDocument();
    });

    test("should have proper placeholder texts", () => {
      render(<JoinGameForm />);

      expect(screen.getByPlaceholderText(/big dave/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/par780/i)).toBeInTheDocument();
    });
  });

  describe("input handling", () => {
    test("should convert game code to uppercase on input", async () => {
      const user = userEvent.setup();
      render(<JoinGameForm />);

      const gameCodeInput = screen.getByLabelText(/game code/i);
      await user.type(gameCodeInput, "abcd");

      expect(gameCodeInput).toHaveValue("ABCD");
    });
  });

  describe("validation", () => {
    test("should show error when name is less than 2 characters", async () => {
      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "A");
      await user.type(screen.getByLabelText(/game code/i), "ABCD");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      expect(
        screen.getByText(/enter a name with at least 2 characters/i),
      ).toBeInTheDocument();
    });

    test("should show error when game code is empty", async () => {
      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test User");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      expect(
        screen.getByText(/enter the game code to join the round/i),
      ).toBeInTheDocument();
    });

    test("should not show errors initially", () => {
      render(<JoinGameForm />);

      expect(
        screen.queryByText(/enter a name with at least 2 characters/i),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(/enter the game code to join the round/i),
      ).not.toBeInTheDocument();
    });
  });

  describe("form submission", () => {
    test("should call joinGame API with uppercase game code and trimmed name", async () => {
      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "  Test Player  ");
      await user.type(screen.getByLabelText(/game code/i), "wxyz");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      await waitFor(() => {
        expect(mockJoinGame).toHaveBeenCalledWith("WXYZ", "Test Player", false);
      });
    });

    test("should call setGameSession with response data", async () => {
      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      await waitFor(() => {
        expect(mockSetGameSession).toHaveBeenCalledWith("WXYZ", "player-789");
      });
    });

    test("should navigate to /game on success", async () => {
      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/game");
      });
    });
  });

  describe("loading state", () => {
    test("should show loading text while submitting", async () => {
      mockJoinGame.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100)),
      );

      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      expect(
        screen.getByRole("button", { name: /joining/i }),
      ).toBeInTheDocument();
    });

    test("should disable inputs while loading", async () => {
      mockJoinGame.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100)),
      );

      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      expect(screen.getByLabelText(/your name/i)).toBeDisabled();
      expect(screen.getByLabelText(/game code/i)).toBeDisabled();
    });
  });

  describe("error handling", () => {
    test("offers to rejoin a duplicate name independent of the displayed message", async () => {
      mockJoinGame.mockRejectedValueOnce(
        new ApiError(400, "Please reclaim this player.", "duplicate-name"),
      );
      const user = userEvent.setup();
      render(<JoinGameForm />);
      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      await user.click(
        await screen.findByRole("button", { name: /rejoin as test player/i }),
      );
      expect(mockJoinGame).toHaveBeenLastCalledWith(
        "WXYZ",
        "Test Player",
        true,
      );
    });

    test.each([
      {
        field: /your name/i,
        value: "Another Player",
        name: "Another Player",
        code: "WXYZ",
      },
      { field: /game code/i, value: "ABCD", name: "Test Player", code: "ABCD" },
    ])(
      "requires a fresh join after changing $field",
      async ({ field, value, name, code }) => {
        mockJoinGame.mockRejectedValueOnce(
          new ApiError(400, "This name is already taken.", "duplicate-name"),
        );
        const user = userEvent.setup();
        render(<JoinGameForm />);
        await user.type(screen.getByLabelText(/your name/i), "Test Player");
        await user.type(screen.getByLabelText(/game code/i), "WXYZ");
        await user.click(
          screen.getByRole("button", { name: /join the round/i }),
        );
        expect(
          await screen.findByRole("button", { name: /rejoin as test player/i }),
        ).toBeInTheDocument();

        await user.clear(screen.getByLabelText(field));
        await user.type(screen.getByLabelText(field), value);
        expect(
          screen.queryByRole("button", { name: /rejoin as/i }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByText("This name is already taken."),
        ).not.toBeInTheDocument();

        await user.click(
          screen.getByRole("button", { name: /join the round/i }),
        );
        expect(mockJoinGame).toHaveBeenLastCalledWith(code, name, false);
      },
    );

    test("does not offer rejoin for an unrelated error with similar copy", async () => {
      mockJoinGame.mockRejectedValueOnce(
        new ApiError(409, "This action is already taken"),
      );
      const user = userEvent.setup();
      render(<JoinGameForm />);
      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      expect(
        await screen.findByText("This action is already taken"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /rejoin as/i }),
      ).not.toBeInTheDocument();
    });

    test("should display error message when API fails", async () => {
      mockJoinGame.mockRejectedValue(new Error("Game not found"));

      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "INVALID");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      await waitFor(() => {
        expect(screen.getByText(/game not found/i)).toBeInTheDocument();
      });
    });

    test("should handle generic error (non-Error object)", async () => {
      mockJoinGame.mockRejectedValue("Something went wrong");

      const user = userEvent.setup();
      render(<JoinGameForm />);

      await user.type(screen.getByLabelText(/your name/i), "Test Player");
      await user.type(screen.getByLabelText(/game code/i), "WXYZ");
      await user.click(screen.getByRole("button", { name: /join the round/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/couldn't join the round/i),
        ).toBeInTheDocument();
      });
    });
  });

  describe("auto-focus behavior", () => {
    test("should pre-fill game code when in URL", () => {
      mockSearchParams.set("gameCode", "ABC123");

      render(<JoinGameForm />);

      const gameCodeInput = screen.getByLabelText(/game code/i);
      expect(gameCodeInput).toHaveValue("ABC123");
    });

    test("should have ref attached to name input for auto-focus", () => {
      mockSearchParams.set("gameCode", "ABC123");

      render(<JoinGameForm />);

      const nameInput = screen.getByLabelText(/your name/i);
      expect(nameInput).toBeInTheDocument();
      expect(nameInput).toHaveAttribute("id", "join-name");
    });
  });
});
