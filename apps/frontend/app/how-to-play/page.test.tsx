import { expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { RoutesResponse } from "@/lib/types";
import HowToPlayPage from "./page";

const getPenalties = mock(async () => ({
  penalties: [{ type: "SKIP", name: "Skip a drink", points: 5 }],
}));
const getRoutes = mock(async (): Promise<RoutesResponse> => ({
  holes: [
    {
      hole: 1,
      par: 3,
      drinks: { "Route A": "Example drink", "Route B": "Another drink" },
    },
  ],
}));
void mock.module("@/lib/api", () => ({
  getServerRoundConfig: async () => undefined,
  getServerPenaltyOptions: getPenalties,
  getServerRoutes: getRoutes,
}));

test("renders the backend course and penalties in the initial HTML", async () => {
  const html = renderToStaticMarkup(await HowToPlayPage());
  expect(html).toContain("Skip a drink");
  expect(html).toContain("5 strokes");
  expect(html).toContain("Example drink");
  expect(html).toContain("Another drink");
  expect(html).toContain("Lowest total after nine holes wins.");
});

test("keeps the guide readable when the backend is unavailable", async () => {
  getPenalties.mockRejectedValueOnce(new Error("offline"));
  getRoutes.mockRejectedValueOnce(new Error("offline"));
  const html = renderToStaticMarkup(await HowToPlayPage());
  expect(html).toContain("Practice hole");
  expect(html).toContain("Penalties");
  expect(html).not.toContain("Example drink");
});
