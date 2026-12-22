import { expect, test } from "bun:test";
import { render, screen } from "@testing-library/react";
import { DrinkChoices } from "./DrinkChoices";

test("hides a lone default badge and keeps two badges when the same drink is shared", () => {
  const hole = { hole: 1, par: 2, drinks: { "Route A": "Wine" } };
  const { container, rerender } = render(<DrinkChoices hole={hole} />);
  expect(container.textContent).toBe("Wine");
  rerender(
    <DrinkChoices
      hole={{ ...hole, drinks: { "Route A": "Wine", "Route B": "Wine" } }}
    />,
  );
  expect(container.querySelectorAll(".track-badge")).toHaveLength(2);
  expect(screen.getAllByText("Wine")).toHaveLength(1);
});
