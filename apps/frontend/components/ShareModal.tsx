"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import { BottomSheet } from "./ui/BottomSheet";
import { roundLabels } from "@/lib/roundLanguage";
import { Button } from "./ui/Button";

const QRCode = dynamic(() => import("react-qr-code"), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ width: 180, height: 180 }} />,
});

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

interface ShareModalProps {
  gameCode: string;
  onClose: () => void;
}

export function ShareModal({ gameCode, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const getShareLink = () => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/play?gameCode=${gameCode.toUpperCase()}`;
    }
    return "";
  };

  const handleCopy = async () => {
    const link = getShareLink();
    const isCopied = await copyText(link);
    setCopied(isCopied);
    setManualLink(isCopied ? "" : link);
    if (isCopied) setTimeout(() => setCopied(false), 2000);
  };

  const doneButton = (
    <Button
      ref={closeButtonRef}
      onClick={onClose}
      variant="secondary"
      ariaLabel="Close share modal"
      className="w-full font-bold"
    >
      Done
    </Button>
  );

  return (
    <BottomSheet
      title={roundLabels.invite}
      description="Scan to join this round, or send the invite link."
      onClose={onClose}
      initialFocusRef={closeButtonRef}
      footer={manualLink ? doneButton : undefined}
    >
      <span className="sr-only" role="status">
        {manualLink
          ? "Couldn’t copy automatically. The invite link is available below."
          : ""}
      </span>
      <div className="space-y-5">
        <div className="invite-ticket">
          <div className="font-display mb-4 text-lg">PUB GOLF</div>
          <QRCode
            size={manualLink ? 132 : 180}
            value={getShareLink()}
            style={{ height: "auto", maxWidth: "100%" }}
            bgColor="#f4ead9"
            fgColor="#14271c"
          />
          <p className="eyebrow pt-4 mt-5 border-t border-dashed">
            {roundLabels.gameCode}
          </p>
          <p className="font-display text-3xl tracking-[0.08em]">
            {gameCode.toUpperCase()}
          </p>
        </div>

        <div className="space-y-3">
          <Button
            onClick={() => void handleCopy()}
            ariaLabel={
              copied
                ? "Link copied to clipboard"
                : "Copy invite link to clipboard"
            }
            size="lg"
            className="w-full"
          >
            {copied ? "Link copied" : "Copy invite link"}
          </Button>
          {manualLink && (
            <div className="space-y-2">
              <p className="text-sm">
                Couldn’t copy automatically. Select the link to copy it.
              </p>
              <label className="block text-sm font-semibold">
                Invite link
                <textarea
                  readOnly
                  rows={2}
                  value={manualLink}
                  onFocus={(event) => event.currentTarget.select()}
                  className="mt-1 block w-full resize-none rounded-md border border-current bg-transparent p-2 text-base font-normal"
                />
              </label>
            </div>
          )}
          {!manualLink && doneButton}
        </div>
      </div>
    </BottomSheet>
  );
}
