"use client";

import { createPortal } from "react-dom";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useReducedMotion, useTransform } from "motion/react";
import { overlayVariants, slideFromBottomVariants } from "@/lib/animations";
import { useDialogDismiss } from "@/hooks/useDialogDismiss";
import { useSheetDrag } from "@/hooks/useSheetDrag";
import { BackIcon, CloseIcon } from "../icons";

const InsideSheet = createContext(false);
/** Dragging the sheet this far fades the page behind it back in. */
const FADE_DISTANCE = 700;

export interface BottomSheetProps {
  title: string;
  description?: string;
  onClose: () => void;
  /** Shows a back button, for a sheet that has gone a level deeper. */
  onBack?: () => void;
  /** Ignore dismiss gestures while the parent is saving. */
  locked?: boolean;
  /** Lets the sheet rest half open, so the page behind stays in view. */
  half?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
  footer?: ReactNode;
}

/** Going deeper swaps the content in place, so start it from the top with focus kept inside. */
function useFreshContent(
  title: string,
  panelRef: RefObject<HTMLElement | null>,
  contentRef: RefObject<HTMLElement | null>,
) {
  const shown = useRef(title);
  useEffect(() => {
    if (shown.current === title) return;
    shown.current = title;
    if (contentRef.current) contentRef.current.scrollTop = 0;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement))
      panel.focus({ preventScroll: true });
  }, [title, panelRef, contentRef]);
}

/** Mount inside AnimatePresence so dismissals can finish animating. */
export function BottomSheet({
  title,
  description,
  onClose,
  onBack,
  locked = false,
  half = false,
  initialFocusRef,
  children,
  footer,
}: BottomSheetProps) {
  const nested = useContext(InsideSheet);
  const titleId = useId();
  const reduced = useReducedMotion();
  const contentRef = useRef<HTMLDivElement>(null);
  const { containerRef, onBackdropClick } = useDialogDismiss({
    onDismiss: onClose,
    locked,
    initialFocusRef,
  });
  const y = useSheetDrag({ panelRef: containerRef, locked, half, onClose });
  const dim = useTransform(y, [0, FADE_DISTANCE], [1, 0]);
  useFreshContent(title, containerRef, contentRef);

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
    >
      <motion.div className="sheet-dim" variants={overlayVariants}>
        <motion.div style={{ opacity: dim }} />
      </motion.div>
      <motion.div
        className="sheet-rise"
        variants={reduced ? overlayVariants : slideFromBottomVariants}
      >
        <motion.div
          ref={containerRef}
          tabIndex={-1}
          className="sheet-panel"
          style={{ y }}
        >
          <div className="sheet-handle" aria-hidden="true" />
          <div className="sheet-header">
            {onBack && (
              <button
                type="button"
                className="sheet-button"
                aria-label="Back"
                onClick={onBack}
                disabled={locked}
              >
                <BackIcon />
              </button>
            )}
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p>{description}</p>}
            </div>
            <button
              type="button"
              className="sheet-button"
              aria-label="Close"
              onClick={onClose}
              disabled={locked}
            >
              <CloseIcon />
            </button>
          </div>
          <InsideSheet.Provider value={true}>
            <div className="sheet-content" ref={contentRef}>
              {children}
            </div>
          </InsideSheet.Provider>
          {footer && <div className="sheet-footer">{footer}</div>}
        </motion.div>
      </motion.div>
    </motion.div>
  );
  // A transformed parent would clip a child's fixed backdrop to the scrolling panel.
  return nested && typeof document !== "undefined"
    ? createPortal(dialog, document.body)
    : dialog;
}
