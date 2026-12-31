import { describe, test, expect, mock } from "bun:test";
import { useState } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { landing, stretch } from "@/hooks/useSheetDrag";
import { BottomSheet } from "./BottomSheet";

function renderSheet(onClose = mock(() => {}), locked = false) {
  render(
    <BottomSheet
      title="New Route"
      description="Par carries over."
      onClose={onClose}
      locked={locked}
      footer={<button type="button">CREATE ROUTE</button>}
    >
      <input aria-label="Route name" />
    </BottomSheet>,
  );
  return onClose;
}

describe("BottomSheet", () => {
  test("should render as a labelled modal dialog", () => {
    renderSheet();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      screen.getByRole("heading", { name: "New Route" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Par carries over.")).toBeInTheDocument();
  });

  test("should render its content and footer", () => {
    renderSheet();

    expect(screen.getByLabelText("Route name")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "CREATE ROUTE" }),
    ).toBeInTheDocument();
  });

  test("should close on Escape", async () => {
    const user = userEvent.setup();
    const onClose = renderSheet();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalled();
  });

  test("should close when the backdrop is clicked", async () => {
    const user = userEvent.setup();
    const onClose = renderSheet();

    await user.click(screen.getByRole("dialog"));

    expect(onClose).toHaveBeenCalled();
  });

  test("should not close when the sheet itself is clicked", async () => {
    const user = userEvent.setup();
    const onClose = renderSheet();

    await user.click(screen.getByRole("heading", { name: "New Route" }));

    expect(onClose).not.toHaveBeenCalled();
  });

  test("should ignore Escape and backdrop clicks while locked", async () => {
    const user = userEvent.setup();
    const onClose = renderSheet(
      mock(() => {}),
      true,
    );

    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("dialog"));

    expect(onClose).not.toHaveBeenCalled();
  });

  test("should move focus onto the sheet surface on open", () => {
    renderSheet();

    const surface = screen
      .getByRole("heading", {
        name: "New Route",
      })
      .closest(".sheet-panel");
    expect(surface).toHaveAttribute("tabindex", "-1");
    expect(document.activeElement).toBe(surface);
  });

  test("should not focus a text field on open", () => {
    renderSheet();

    expect(document.activeElement).not.toBe(
      screen.getByLabelText("Route name"),
    );
  });

  test("should leave focus in a field the user has tapped into", async () => {
    const user = userEvent.setup();
    // Mirrors real callers: state changes on every keystroke and `onClose` is an inline
    // closure, so the sheet re-renders with a new prop identity as the user types.
    function StatefulSheet() {
      const [value, setValue] = useState("");
      return (
        <BottomSheet title="New Route" onClose={() => {}}>
          <input
            aria-label="Route name"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </BottomSheet>
      );
    }
    render(<StatefulSheet />);

    const input = screen.getByLabelText("Route name");
    await user.type(input, "Wine Walk");

    expect(input).toHaveValue("Wine Walk");
    expect(document.activeElement).toBe(input);
  });

  test("should close from its own button", async () => {
    const user = userEvent.setup();
    const onClose = renderSheet();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });

  test("should offer a way back only when it is a level deep", async () => {
    const user = userEvent.setup();
    const onBack = mock(() => {});
    const { rerender } = render(
      <BottomSheet title="More" onClose={() => {}}>
        <p>List</p>
      </BottomSheet>,
    );
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    rerender(
      <BottomSheet title="House rules" onClose={() => {}} onBack={onBack}>
        <p>Rules</p>
      </BottomSheet>,
    );
    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(onBack).toHaveBeenCalled();
  });
});

function drag(target: Element, moves: number[], release = 200) {
  const at = (type: string, clientY: number, timeStamp: number) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientY,
    });
    Object.defineProperty(event, "timeStamp", { value: timeStamp });
    act(() => {
      target.dispatchEvent(event);
    });
  };
  at("mousedown", 100, 0);
  moves.forEach((y, index) => at("mousemove", 100 + y, (index + 1) * 16));
  at("mouseup", 100 + (moves.at(-1) ?? 0), moves.length * 16 + release);
}

describe("pulling a sheet", () => {
  const surface = () => {
    const panel = document.querySelector<HTMLElement>(".sheet-panel")!;
    Object.defineProperty(panel, "offsetHeight", { value: 600 });
    return panel;
  };

  test("still lets a press on a button through", async () => {
    const user = userEvent.setup();
    const onClick = mock(() => {});
    render(
      <BottomSheet title="More" onClose={() => {}}>
        <button onClick={onClick}>House rules</button>
      </BottomSheet>,
    );
    await user.click(screen.getByRole("button", { name: "House rules" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test("closes after a long pull from its content", () => {
    const onClose = renderSheet();
    surface();
    drag(screen.getByText("Par carries over."), [100, 300, 600]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("closes after a quick flick", () => {
    const onClose = renderSheet();
    surface();
    drag(screen.getByText("Par carries over."), [20, 60, 120], 10);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("stays open after a short pull, an upward pull or a pull while locked", () => {
    const onClose = renderSheet();
    surface();
    drag(screen.getByText("Par carries over."), [20, 40, 60]);
    drag(screen.getByText("Par carries over."), [-100, -300]);
    expect(onClose).not.toHaveBeenCalled();
    cleanup();

    const lockedClose = renderSheet(
      mock(() => {}),
      true,
    );
    surface();
    drag(screen.getByText("Par carries over."), [100, 300, 600]);
    expect(lockedClose).not.toHaveBeenCalled();
  });
});

test("the stretch slows down and never passes its limit", () => {
  expect(stretch(0)).toBe(0);
  expect(stretch(100)).toBeLessThan(55);
  expect(stretch(100_000)).toBeLessThan(320);
  expect(landing(200, 0, [0, 600])).toBe(0);
  expect(landing(200, 900, [0, 600])).toBe(600);
  expect(landing(250, 0, [0, 270, 600])).toBe(270);
});
