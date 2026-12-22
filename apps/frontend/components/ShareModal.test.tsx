import { describe, test, expect, mock, beforeEach } from "bun:test";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ShareModal } from "./ShareModal";

// Mock react-qr-code
void mock.module("react-qr-code", () => ({
  default: ({ value }: { value: string }) => (
    <div data-testid="qr-code" data-value={value}>
      QR Code Mock
    </div>
  ),
}));

describe("ShareModal", () => {
  const mockOnClose = mock(() => {});

  beforeEach(() => {
    mockOnClose.mockClear();
    // Reset clipboard mock
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: mock(() => Promise.resolve()),
        readText: mock(() => Promise.resolve("")),
      },
      writable: true,
    });
  });

  describe("rendering", () => {
    test("should render modal with title", () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      expect(screen.getByText("Invite players")).toBeInTheDocument();
    });

    test("should display game code in uppercase", () => {
      render(<ShareModal gameCode="abcd" onClose={mockOnClose} />);

      expect(screen.getByText("ABCD")).toBeInTheDocument();
    });

    test("should render QR code component", async () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      expect(await screen.findByTestId("qr-code")).toBeInTheDocument();
    });

    test('should render "Copy Invite Link" and "Done" buttons', () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      expect(screen.getByText("Copy invite link")).toBeInTheDocument();
      expect(screen.getByText("Done")).toBeInTheDocument();
    });

    test('should display "Game code" label', () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      expect(screen.getByText("Game code")).toBeInTheDocument();
    });
  });

  describe("accessibility", () => {
    test("should have correct ARIA attributes", () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute("aria-modal", "true");
      expect(dialog).toHaveAccessibleName("Invite players");
    });

    test("should have accessible labels on buttons", () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      expect(
        screen.getByRole("button", { name: /copy invite link/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /close share modal/i }),
      ).toBeInTheDocument();
    });
  });

  describe("keyboard navigation", () => {
    test("should close modal on Escape key", () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      fireEvent.keyDown(document, { key: "Escape" });

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("copy functionality", () => {
    test.each([false, true])(
      "shows a selectable link when legacy copy also fails (throws: %s)",
      async (throws) => {
        const originalExecCommand = Object.getOwnPropertyDescriptor(
          document,
          "execCommand",
        );
        Object.defineProperty(document, "execCommand", {
          configurable: true,
          value: mock(() => {
            if (throws) throw new Error("Legacy copy unavailable");
            return false;
          }),
        });
        try {
          const user = userEvent.setup();
          // userEvent installs a clipboard stub, so make the managed API fail after setup.
          navigator.clipboard.writeText = mock(() =>
            Promise.reject(new Error("Clipboard unavailable")),
          );
          render(<ShareModal gameCode="demo" onClose={mockOnClose} />);
          const copy = screen.getByRole("button", {
            name: /copy invite link/i,
          });
          await user.click(copy);
          const link = await screen.findByRole("textbox", {
            name: "Invite link",
          });
          expect(link).toHaveValue(
            `${window.location.origin}/play?gameCode=DEMO`,
          );
          expect(link).toHaveAttribute("readonly");
          expect(screen.getByRole("status")).toHaveTextContent(
            "Couldn’t copy automatically",
          );
          expect(screen.getAllByRole("textbox")).toHaveLength(1);
          expect(copy).toHaveFocus();
          await user.tab();
          expect(link).toHaveFocus();
          expect((link as HTMLTextAreaElement).selectionEnd).toBe(
            (link as HTMLTextAreaElement).value.length,
          );
        } finally {
          if (originalExecCommand)
            Object.defineProperty(document, "execCommand", originalExecCommand);
          else Reflect.deleteProperty(document, "execCommand");
        }
      },
    );

    test('should show "Copied!" text after successful copy', async () => {
      const user = userEvent.setup();
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      await user.click(screen.getByText("Copy invite link"));

      await waitFor(() => {
        expect(screen.getByText("Link copied")).toBeInTheDocument();
      });
    });
  });

  describe("close functionality", () => {
    test("should call onClose when Done button clicked", async () => {
      const user = userEvent.setup();
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      await user.click(screen.getByText("Done"));

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    test("should call onClose when clicking backdrop", () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      // Click on the backdrop (the outer div)
      const dialog = screen.getByRole("dialog");
      fireEvent.click(dialog);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    test("should not close when clicking modal content", () => {
      render(<ShareModal gameCode="ABCD" onClose={mockOnClose} />);

      // Click on the modal title (inside the modal)
      fireEvent.click(screen.getByText("Invite players"));

      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe("share link generation", () => {
    test("should generate share link with game code", async () => {
      render(<ShareModal gameCode="WXYZ" onClose={mockOnClose} />);

      const qrCode = await screen.findByTestId("qr-code");
      expect(qrCode.getAttribute("data-value")).toBe(
        `${window.location.origin}/play?gameCode=WXYZ`,
      );
    });
  });
});
