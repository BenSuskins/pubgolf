import { beforeEach, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ApiError } from "@/lib/apiTransport";

const read = mock(async () => ({ players: [{ id: "guest" }] }));
const session = new Map<string, string>();

void mock.module("next/headers", () => ({
  cookies: async () => ({
    get: (key: string) => ({ value: session.get(key) }),
  }),
}));
void mock.module("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("redirect " + url);
  },
  useRouter: () => ({}),
}));
void mock.module("@/lib/api", () => ({
  ApiError,
  getServerGameState: read,
  getServerRoute: mock(),
  getServerPenaltyOptions: async () => ({ penalties: [] }),
  getServerRoundConfig: async () => undefined,
  getGameState: mock(),
  getPenaltyOptions: mock(),
  getRoutes: mock(),
}));

const { default: GameRulesPage } = await import("./page");
const { getServerGameSession } = await import("@/lib/serverGameSession");

beforeEach(() => {
  session.set("gameCode", "PAR123");
  session.set("playerId", "guest");
});

for (const failure of [
  new Error("Request timed out"),
  new ApiError(503, "Service unavailable"),
]) {
  test("renders basic scoring rules for " + failure.message, async () => {
    read.mockRejectedValueOnce(failure);
    const html = renderToStaticMarkup(await GameRulesPage());
    expect(html).toContain("one stroke for each sip");
    expect(html).toContain("Reload round details");
    expect(html).not.toContain(failure.message);
    expect(html).not.toMatch(/Wildcard|Penalty|unavailable|role="alert"/i);
  });
}

test("session redirects still apply to the rules page", async () => {
  read.mockRejectedValueOnce(new ApiError(404, "Not found"));
  await expect(GameRulesPage()).rejects.toThrow("redirect /play");
  session.set("playerId", "unknown");
  await expect(GameRulesPage()).rejects.toThrow("redirect /play");
  session.clear();
  await expect(GameRulesPage()).rejects.toThrow("redirect /play");
});

test("screens requiring a full round still propagate failures", async () => {
  read.mockRejectedValueOnce(new Error("offline"));
  await expect(getServerGameSession()).rejects.toThrow("offline");
});
