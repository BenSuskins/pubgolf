import { useEffect, useEffectEvent, type RefObject } from "react";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
} from "motion/react";

/** How far a sheet can be stretched past its resting place, in pixels. */
const STRETCH_LIMIT = 320;
const STRETCH_RESISTANCE = 0.55;
/** Movement before a press becomes a drag, so taps on rows still land. */
const DRAG_SLOP = { touch: 3, mouse: 6 };
/** A finger that rests this long, in milliseconds, has stopped throwing the sheet. */
const REST_MS = 90;
/** Seconds of travel at the release speed used to predict where the sheet lands. */
const THROW_SECONDS = 0.35;
const MIN_HEIGHT_FOR_HALF = 480;

export const sheetSpring = {
  type: "spring",
  stiffness: 270,
  damping: 20,
} as const;

/** Resistance that grows with distance, like the edge of an iOS scroll view. */
export function stretch(distance: number): number {
  return (
    (1 - 1 / ((distance * STRETCH_RESISTANCE) / STRETCH_LIMIT + 1)) *
    STRETCH_LIMIT
  );
}

function unstretch(distance: number): number {
  const capped = Math.min(distance, STRETCH_LIMIT - 1);
  return (
    ((1 / (1 - capped / STRETCH_LIMIT) - 1) * STRETCH_LIMIT) /
    STRETCH_RESISTANCE
  );
}

/** The stop nearest to where a released sheet is heading. */
export function landing(y: number, speed: number, stops: number[]): number {
  const target = y + speed * THROW_SECONDS;
  return stops.reduce((best, stop) =>
    Math.abs(stop - target) < Math.abs(best - target) ? stop : best,
  );
}

type Point = { x: number; y: number; time: number };
type Drag = {
  start: Point;
  last: Point;
  /** Unstretched sheet offset when the press began. */
  from: number;
  /** Pixels per second, smoothed. */
  speed: number;
  slop: number;
  scroller: HTMLElement | null;
  state: "pending" | "dragging" | "scrolling";
};

function scrollerFor(target: EventTarget | null, panel: HTMLElement) {
  const area = panel.querySelector<HTMLElement>(".sheet-content");
  if (!area || !(target instanceof Node) || !area.contains(target)) return null;
  return area.scrollHeight > area.clientHeight + 1 ? area : null;
}

/** Content scrolls natively until it reaches an edge. Only then does the sheet move. */
function contentScrolls(drag: Drag, dy: number): boolean {
  const area = drag.scroller;
  if (!area || drag.from > 0) return false;
  if (dy > 0) return area.scrollTop > 0;
  return area.scrollTop + area.clientHeight < area.scrollHeight - 1;
}

/** Stops the click that a browser sends when a drag ends on a button or the backdrop. */
function swallowNextClick() {
  const stop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => document.removeEventListener("click", stop, true), 60);
}

class SheetGesture {
  private drag: Drag | null = null;

  constructor(
    private panel: HTMLElement,
    private y: MotionValue<number>,
    private isLocked: () => boolean,
    private release: (speed: number) => void,
  ) {}

  begin(target: EventTarget | null, point: Point, slop: number) {
    this.y.stop();
    const offset = this.y.get();
    this.drag = {
      start: point,
      last: point,
      from: offset < 0 ? -unstretch(-offset) : offset,
      speed: 0,
      slop,
      scroller: scrollerFor(target, this.panel),
      state: "pending",
    };
  }

  /** True while the sheet follows the finger, so the page must not scroll too. */
  move(point: Point): boolean {
    const { drag } = this;
    if (!drag) return false;
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    if (drag.state === "pending") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < drag.slop) return false;
      const sideways = Math.abs(dx) > Math.abs(dy);
      drag.state =
        sideways || contentScrolls(drag, dy) ? "scrolling" : "dragging";
      if (drag.state === "dragging") this.panel.dataset.pulling = "";
    }
    if (drag.state === "scrolling") return false;

    const elapsed = point.time - drag.last.time;
    if (elapsed > 0) {
      const speed = ((point.y - drag.last.y) / elapsed) * 1000;
      drag.speed = 0.6 * speed + 0.4 * drag.speed;
      drag.last = point;
    }
    const offset = drag.from + dy;
    if (offset < 0) this.y.set(-stretch(-offset));
    else this.y.set(this.isLocked() ? stretch(offset) : offset);
    return true;
  }

  end(time: number) {
    const { drag } = this;
    this.drag = null;
    if (!drag) return;
    delete this.panel.dataset.pulling;
    if (drag.state === "dragging") swallowNextClick();
    if (drag.state === "dragging" || this.y.get() !== 0)
      this.release(time - drag.last.time > REST_MS ? 0 : drag.speed);
  }
}

function listen(panel: HTMLElement, gesture: SheetGesture) {
  const controller = new AbortController();
  const { signal } = controller;
  const fromTouch = (event: TouchEvent): Point => ({
    x: event.touches[0].clientX,
    y: event.touches[0].clientY,
    time: event.timeStamp,
  });
  const fromMouse = (event: MouseEvent): Point => ({
    x: event.clientX,
    y: event.clientY,
    time: event.timeStamp,
  });

  panel.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length === 1)
        gesture.begin(event.target, fromTouch(event), DRAG_SLOP.touch);
    },
    { passive: true, signal },
  );
  panel.addEventListener(
    "touchmove",
    (event) => {
      if (gesture.move(fromTouch(event)) && event.cancelable)
        event.preventDefault();
    },
    { passive: false, signal },
  );
  for (const type of ["touchend", "touchcancel"] as const)
    panel.addEventListener(type, (event) => gesture.end(event.timeStamp), {
      signal,
    });

  panel.addEventListener(
    "mousedown",
    (event) => {
      const target = event.target as HTMLElement;
      // Dragging across a field selects its text.
      if (event.button !== 0 || target.closest("input, textarea")) return;
      gesture.begin(target, fromMouse(event), DRAG_SLOP.mouse);
    },
    { signal },
  );
  // The pointer can leave the sheet mid-drag, so follow it across the window.
  window.addEventListener(
    "mousemove",
    (event) => {
      if (gesture.move(fromMouse(event))) event.preventDefault();
    },
    { signal },
  );
  window.addEventListener("mouseup", (event) => gesture.end(event.timeStamp), {
    signal,
  });
  return () => controller.abort();
}

type Options = {
  panelRef: RefObject<HTMLElement | null>;
  locked: boolean;
  /** Adds a resting place that leaves about half of the page behind in view. */
  half: boolean;
  onClose: () => void;
};

/**
 * Lets a sheet be pulled from anywhere: it follows the finger, stretches upwards,
 * springs back, and closes when thrown or pulled far enough.
 */
export function useSheetDrag({ panelRef, locked, half, onClose }: Options) {
  const y = useMotionValue(0);
  const reduced = useReducedMotion();

  const isLocked = useEffectEvent(() => locked);
  const release = useEffectEvent((speed: number) => {
    const panel = panelRef.current;
    // The wrapper stays put while the panel is pulled, so it marks the resting place.
    const top = panel?.parentElement?.getBoundingClientRect().top;
    if (!panel || top === undefined) return;
    const closed = Math.max(panel.offsetHeight, window.innerHeight - top);
    const stops = [0];
    if (half && panel.offsetHeight > MIN_HEIGHT_FOR_HALF)
      stops.push(Math.round(panel.offsetHeight * 0.45));
    if (!locked) stops.push(closed);

    const target = landing(y.get(), speed, stops);
    if (target === closed) {
      if (!reduced)
        void animate(y, closed, {
          type: "tween",
          ease: "easeOut",
          duration: Math.min(
            0.24,
            Math.max(0.1, ((closed - y.get()) / Math.max(speed, 1)) * 1.6),
          ),
        });
      onClose();
    } else if (reduced) y.set(target);
    else void animate(y, target, { ...sheetSpring, velocity: speed });
  });

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const gesture = new SheetGesture(
      panel,
      y,
      () => isLocked(),
      (speed) => release(speed),
    );
    return listen(panel, gesture);
  }, [panelRef, y]);

  return y;
}
