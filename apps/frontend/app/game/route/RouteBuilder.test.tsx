import { afterEach, describe, expect, mock, test } from "bun:test";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Pub } from "@/lib/types";

const push = mock(() => {});
const refresh = mock(() => {});
void mock.module("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));
void mock.module("next/dynamic", () => ({ default: () => () => null }));
void mock.module("@/components/MiniMapPreview", () => ({
  default: () => null,
}));

import RouteBuilder from "./RouteBuilder";

const pubs: Pub[] = Array.from({ length: 9 }, (_, index) => ({
  name: `Pub ${index + 1}`,
  latitude: 51 + index / 100,
  longitude: 0,
}));
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  document.cookie = "gameCode=; Path=/; Max-Age=0";
  document.cookie = "playerId=; Path=/; Max-Age=0";
  push.mockClear();
  refresh.mockClear();
});

function names() {
  return within(screen.getByRole("list", { name: "Your route so far" }))
    .getAllByRole("listitem")
    .map((row) => row.children[1].textContent);
}

describe("route stop order", () => {
  test("moves stops, keeps keyboard focus on the moved stop, and saves the new order", async () => {
    const requests: RequestInit[] = [];
    const fetchMock = async (
      _url: RequestInfo | URL,
      options?: RequestInit,
    ) => {
      requests.push(options ?? {});
      return new Response(null, { status: 204 });
    };
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    document.cookie = "gameCode=PAR780; Path=/";
    document.cookie = "playerId=host; Path=/";
    const user = userEvent.setup();
    render(<RouteBuilder initialPubs={pubs} />);

    await user.click(
      screen.getByRole("button", { name: "Move Pub 2 earlier (hole 2)" }),
    );
    expect(names().slice(0, 3)).toEqual(["Pub 2", "Pub 1", "Pub 3"]);
    expect(
      screen.getByRole("button", { name: "Move Pub 2 later (hole 1)" }),
    ).toHaveFocus();
    expect(screen.getByText("Pub 2 moved to hole 1.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save the route" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(JSON.parse(String(requests[0].body)).pubs).toEqual([
      pubs[1],
      pubs[0],
      ...pubs.slice(2),
    ]);
  });

  test("boundary controls are disabled and a stop can be moved to the end before removal", async () => {
    const user = userEvent.setup();
    render(<RouteBuilder initialPubs={pubs.slice(0, 3)} />);
    expect(
      screen.getByRole("button", { name: "Move Pub 1 earlier (hole 1)" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Move Pub 3 later (hole 3)" }),
    ).toBeDisabled();
    await user.click(
      screen.getByRole("button", { name: "Move Pub 2 later (hole 2)" }),
    );
    await user.click(screen.getByRole("button", { name: "Remove Pub 2" }));
    expect(names()).toEqual(["Pub 1", "Pub 3"]);
  });
});
