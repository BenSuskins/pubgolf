"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import { useDialogDismiss } from "@/hooks/useDialogDismiss";
import { overlayVariants } from "@/lib/animations";
import { eventCopy } from "@/lib/catalogCopy";
import type { ActiveEvent } from "@/lib/types";
import { AnnounceIcon } from "./icons";

interface EventNotificationOverlayProps {
  event: ActiveEvent;
  onDismiss: () => void;
}

/** Takes over the screen until the player has seen what the host announced. */
export function EventNotificationOverlay({
  event,
  onDismiss,
}: EventNotificationOverlayProps) {
  const button = useRef<HTMLButtonElement>(null);
  const { containerRef } = useDialogDismiss({
    onDismiss,
    initialFocusRef: button,
  });
  const { title, description } = eventCopy(event);

  return (
    <motion.div
      ref={containerRef}
      className="event-alert"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="event-title"
      aria-describedby="event-detail"
      tabIndex={-1}
      initial="initial"
      animate="animate"
      exit="exit"
      variants={overlayVariants}
    >
      <span className="event-alert-icon">
        <AnnounceIcon size={52} />
      </span>
      <p className="eyebrow">From your host</p>
      <h2 id="event-title" className="font-display">
        {title}
      </h2>
      <p id="event-detail">{description}</p>
      <button
        ref={button}
        type="button"
        className="btn-main btn-gradient"
        onClick={onDismiss}
      >
        Got it
      </button>
    </motion.div>
  );
}
