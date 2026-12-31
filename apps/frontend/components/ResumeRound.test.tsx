import { beforeEach, expect, mock, test } from "bun:test";
import { act, render, screen } from "@testing-library/react";
import { ApiError } from "@/lib/apiTransport";

const player = { id: "me", currentHole: 4 };
const getGameState = mock();
const getRoute = mock();
void mock.module("@/lib/api", () => ({ ApiError, getGameState, getRoute }));
const clearSession = mock();
const session = {
  getGameCode: () => "ABC123",
  getPlayerId: () => "me",
  clearSession,
};
void mock.module("@/hooks/useLocalStorage", () => ({
  useLocalStorage: () => session,
}));
const { ResumeRound } = await import("./ResumeRound");

const show = () => act(async () => void render(<ResumeRound />));

beforeEach(() => {
  clearSession.mockClear();
  getRoute.mockReset();
  getRoute.mockResolvedValue({ pubs: [{ hole: 4, name: "The Lamb" }] });
  getGameState.mockReset();
  getGameState.mockResolvedValue({ status: "ACTIVE", players: [player] });
});

test("offers the way back to a live round", async () => {
  await show();
  const link = screen.getByRole("link", { name: /Pick up where you left off/ });
  expect(link).toHaveAttribute("href", "/game");
  expect(link).toHaveTextContent("Hole 4 at The Lamb · 1 player");
});

test("still offers the round when the route cannot load", async () => {
  getRoute.mockRejectedValue(new Error("offline"));
  await show();
  expect(screen.getByRole("link")).toHaveTextContent("Hole 4 · 1 player");
});

test("stays quiet about a finished round without forgetting it", async () => {
  getGameState.mockResolvedValue({ status: "COMPLETED", players: [player] });
  await show();
  expect(screen.queryByRole("link")).toBeNull();
  expect(clearSession).not.toHaveBeenCalled();
});

test("forgets a round the player is no longer in", async () => {
  getGameState.mockResolvedValue({ status: "ACTIVE", players: [] });
  await show();
  expect(clearSession).toHaveBeenCalled();
});

test("forgets a deleted round but keeps the session through a bad signal", async () => {
  getGameState.mockRejectedValueOnce(new Error("offline"));
  await show();
  expect(clearSession).not.toHaveBeenCalled();
  getGameState.mockRejectedValueOnce(new ApiError(404, "gone"));
  await show();
  expect(clearSession).toHaveBeenCalled();
});
