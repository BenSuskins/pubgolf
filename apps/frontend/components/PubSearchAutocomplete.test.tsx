import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, mock, test } from "bun:test";
import type { PlaceSearchResult } from "@/lib/types";

const pending: {
  query: string;
  resolve: (results: PlaceSearchResult[]) => void;
  reject: (error: Error) => void;
}[] = [];

void mock.module("@/lib/api", () => ({
  searchPlaces: (query: string) =>
    new Promise<PlaceSearchResult[]>((resolve, reject) =>
      pending.push({ query, resolve, reject }),
    ),
}));

import PubSearchAutocomplete from "./PubSearchAutocomplete";

test("editing a search hides old results and ignores out-of-order responses", async () => {
  pending.length = 0;
  const onSelect = mock(() => {});
  render(<PubSearchAutocomplete onSelect={onSelect} />);
  const input = screen.getByRole("searchbox", { name: "Find a pub" });
  const submit = () =>
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

  fireEvent.change(input, { target: { value: "Rose" } });
  submit();
  fireEvent.change(input, { target: { value: "Crown" } });
  submit();
  expect(pending.map((request) => request.query)).toEqual(["Rose", "Crown"]);

  await act(async () =>
    pending[1].resolve([{ name: "Crown, London", latitude: 1, longitude: 2 }]),
  );
  expect(
    screen.getByRole("button", { name: "Add Crown, London" }),
  ).toBeInTheDocument();
  await act(async () =>
    pending[0].resolve([{ name: "Rose, London", latitude: 3, longitude: 4 }]),
  );
  expect(screen.queryByRole("button", { name: "Add Rose, London" })).toBeNull();
  fireEvent.change(input, { target: { value: "Crownbridge" } });
  expect(
    screen.queryByRole("button", { name: "Add Crown, London" }),
  ).toBeNull();
  expect(onSelect).not.toHaveBeenCalled();
});

test("a failed old search cannot replace the current results", async () => {
  pending.length = 0;
  render(<PubSearchAutocomplete onSelect={() => {}} />);
  const input = screen.getByRole("searchbox", { name: "Find a pub" });
  fireEvent.change(input, { target: { value: "Rose" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.change(input, { target: { value: "Crown" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await act(async () =>
    pending[1].resolve([{ name: "Crown", latitude: 1, longitude: 2 }]),
  );
  await act(async () => pending[0].reject(new Error("Old request failed")));
  expect(screen.getByRole("button", { name: "Add Crown" })).toBeInTheDocument();
  expect(screen.queryByText(/couldn’t search/)).toBeNull();
});
