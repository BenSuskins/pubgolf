"use client";

import { useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { roundLabels } from "@/lib/roundLanguage";

const QR_SIZE = 158;
const QRCode = dynamic(() => import("react-qr-code"), { ssr: false });

const subscribe = () => () => {};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyWithSelection(text);
  }
}

/** For browsers that refuse the clipboard API, such as on an insecure page. */
function copyWithSelection(text: string): boolean {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  document.body.appendChild(textArea);
  const previousFocus = document.activeElement;
  try {
    textArea.select();
    return document.execCommand("copy");
  } catch {
    // Both clipboard methods may be unavailable in embedded browsers.
    return false;
  } finally {
    textArea.remove();
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus({ preventScroll: true });
    }
  }
}

/** Opens the phone's share sheet. Browsers without one get the link copied. */
async function shareLink(code: string, link: string) {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "Pub Golf",
        text: `Join my round of Pub Golf. The code is ${code}.`,
        url: link,
      });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError")
        return "cancelled";
    }
  }
  return (await copyText(link)) ? "copied" : "failed";
}

/** The code, the QR code and the share button, wherever players are invited. */
export function InviteTicket({ gameCode }: { gameCode: string }) {
  const [outcome, setOutcome] = useState("");
  const code = gameCode.toUpperCase();
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );
  const link = `${origin}/play?gameCode=${code}`;

  return (
    <>
      <div className="invite-ticket">
        <p className="eyebrow">{roundLabels.gameCode}</p>
        <strong className="font-display">{code}</strong>
        <div className="invite-code" style={{ minHeight: QR_SIZE }}>
          {origin && (
            <QRCode
              value={link}
              size={QR_SIZE}
              bgColor="#f6ebd2"
              fgColor="#113327"
              aria-label="QR code to join the round"
            />
          )}
        </div>
        <p>Scan to join, or type in the code</p>
      </div>
      <button
        type="button"
        className="btn-main btn-gradient"
        onClick={() => void shareLink(code, link).then(setOutcome)}
      >
        Share the invite
      </button>
      <p role="status" className="empty:hidden text-center text-sm">
        {outcome === "copied" && "Invite link copied. Paste it to your mates."}
        {outcome === "failed" &&
          "We couldn’t copy the link. It’s here instead."}
      </p>
      {outcome === "failed" && (
        <label className="block text-sm font-semibold">
          Invite link
          <textarea
            readOnly
            rows={2}
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-1 block w-full resize-none rounded-xl border border-[var(--color-border-outline)] bg-[var(--color-bg)] p-3 text-base font-normal"
          />
        </label>
      )}
    </>
  );
}
