import { describe, test, expect, mock } from "bun:test";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddRouteSheet } from "./AddRouteSheet";

const pars = [4, 3, 2];

function renderSheet(
  overrides: Partial<Parameters<typeof AddRouteSheet>[0]> = {},
) {
  const props = {
    pars,
    existingNames: ["Ale Trail"],
    maxNameLength: 40,
    maxDrinkLength: 100,
    onCreate: mock(() => {}),
    onClose: mock(() => {}),
    ...overrides,
  };
  render(<AddRouteSheet {...props} />);
  return props;
}

describe("AddRouteSheet", () => {
  test("should say that pars stay the same", () => {
    renderSheet();

    expect(screen.getByText(/pars stay the same/i)).toBeInTheDocument();
  });

  test("should show par per hole as read-only text, not an input", () => {
    renderSheet();

    expect(screen.getByText("Par 4").tagName.toLowerCase()).toBe("span");
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  test("should create the track with a drink per hole", async () => {
    const user = userEvent.setup();
    const { onCreate } = renderSheet();

    await user.type(screen.getByLabelText("Track name"), "Wine Walk");
    await user.type(
      screen.getByLabelText("New track drink for hole 1"),
      "Merlot",
    );
    await user.type(
      screen.getByLabelText("New track drink for hole 2"),
      "Rioja",
    );
    await user.click(screen.getByRole("button", { name: "Add this track" }));

    expect(onCreate).toHaveBeenCalledWith("Wine Walk", ["Merlot", "Rioja", ""]);
  });

  test("should require a name", async () => {
    const user = userEvent.setup();
    const { onCreate } = renderSheet();

    await user.click(screen.getByRole("button", { name: "Add this track" }));

    expect(screen.getByText("Give your track a name.")).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  test("should reject a name an existing track already uses", async () => {
    const user = userEvent.setup();
    const { onCreate } = renderSheet();

    await user.type(screen.getByLabelText("Track name"), "ale trail");
    await user.click(screen.getByRole("button", { name: "Add this track" }));

    expect(
      screen.getByText("You already have a track with that name."),
    ).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  test("should dismiss without creating on close", async () => {
    const user = userEvent.setup();
    const { onCreate, onClose } = renderSheet();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
    expect(onCreate).not.toHaveBeenCalled();
  });
});
