"use client";

import { createPortal } from "react-dom";
import {
  createContext,
  useContext,
  useId,
  useRef,
  type PointerEvent,
  type RefObject,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { overlayVariants, slideFromBottomVariants } from "@/lib/animations";
import { useDialogDismiss } from "@/hooks/useDialogDismiss";

const InsideSheet = createContext(false);

export interface BottomSheetProps {
  title: string;
  description?: string;
  onClose: () => void;
  /** Ignore dismiss gestures while the parent is saving. */
  locked?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerAction?: React.ReactNode;
}

type Pull = {
  id: number;
  start: number;
  y: number;
  time: number;
  speed: number;
};

/** Lets the sheet follow a finger on its handle, and closes it on a long or quick pull. */
function usePullToDismiss(
  containerRef: RefObject<HTMLElement | null>,
  locked: boolean,
  onClose: () => void,
) {
  const pull = useRef<Pull | null>(null);

  function start(event: PointerEvent<HTMLDivElement>) {
    const panel = containerRef.current;
    if (
      !panel ||
      locked ||
      !event.isPrimary ||
      event.button !== 0 ||
      pull.current
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // A second grab can interrupt the return animation at its current position.
    const offset =
      parseFloat(getComputedStyle(panel).translate.split(" ")[1]) || 0;
    panel.dataset.pulling = "";
    panel.style.translate = `0 ${offset}px`;
    pull.current = {
      id: event.pointerId,
      start: event.clientY - offset,
      y: event.clientY,
      time: event.timeStamp,
      speed: 0,
    };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const drag = pull.current;
    const panel = containerRef.current;
    if (!panel || !drag || drag.id !== event.pointerId || locked) return;
    const elapsed = event.timeStamp - drag.time;
    if (elapsed > 0) drag.speed = (event.clientY - drag.y) / elapsed;
    drag.time = event.timeStamp;
    drag.y = event.clientY;
    // Keep finger tracking independent of Motion's entrance and exit transforms.
    panel.style.translate = `0 ${Math.max(0, drag.y - drag.start)}px`;
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const drag = pull.current;
    const panel = containerRef.current;
    if (!panel || !drag || drag.id !== event.pointerId) return;
    pull.current = null;
    delete panel.dataset.pulling;
    const distance = drag.y - drag.start;
    const flick =
      distance >= 32 && event.timeStamp - drag.time < 80 && drag.speed > 0.65;
    const threshold = Math.max(56, Math.min(144, panel.offsetHeight * 0.3));
    if (
      event.type === "pointerup" &&
      !locked &&
      (distance >= threshold || flick)
    ) {
      onClose();
    } else {
      panel.style.translate = "0 0";
    }
  }

  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  };
}

/** Mount inside AnimatePresence so dismissals can finish animating. */
export function BottomSheet({
  title,
  description,
  onClose,
  locked = false,
  initialFocusRef,
  children,
  footer,
  headerAction,
}: BottomSheetProps) {
  const nested = useContext(InsideSheet);
  const titleId = useId();
  const reduced = useReducedMotion();
  const { containerRef, onBackdropClick } = useDialogDismiss({
    onDismiss: onClose,
    locked,
    initialFocusRef,
  });
  const handle = usePullToDismiss(containerRef, locked, onClose);

  const heading = (
    <h2 id={titleId} className="round-title">
      {title}
    </h2>
  );
  const dialog = (
    <motion.div
      className="sheet-backdrop"
      onClick={onBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      initial="initial"
      animate="animate"
      exit="exit"
      variants={overlayVariants}
    >
      <motion.div
        ref={containerRef}
        tabIndex={-1}
        variants={reduced ? overlayVariants : slideFromBottomVariants}
        className="sheet-panel"
      >
        <div
          className="sheet-handle"
          aria-hidden="true"
          data-locked={locked}
          {...handle}
        />
        {headerAction ? (
          <div className="flex items-center justify-between gap-2">
            {heading}
            {headerAction}
          </div>
        ) : (
          heading
        )}
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-outline)]">
            {description}
          </p>
        )}
        <InsideSheet.Provider value={true}>
          <div className="sheet-content">{children}</div>
        </InsideSheet.Provider>
        {footer && <div className="mt-[18px] flex gap-2.5">{footer}</div>}
      </motion.div>
    </motion.div>
  );
  // A transformed parent would clip a child's fixed backdrop to the scrolling panel.
  return nested && typeof document !== "undefined"
    ? createPortal(dialog, document.body)
    : dialog;
}
