import { afterEach, beforeEach, mock } from "bun:test";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom";
import React from "react";

// Mock Motion to avoid animation complexity in tests.
// Components are cached per tag: returning a fresh component type on every property
// access would give React a new element type each render, remounting the subtree and
// dropping focus mid-keystroke inside modals and sheets.
const motionComponents = new Map<
  string,
  ReturnType<typeof createMotionComponent>
>();

const MOTION_PROPS = new Set([
  "variants",
  "initial",
  "animate",
  "exit",
  "transition",
  // Holds motion values here, which React cannot render as CSS.
  "style",
]);

/** Just enough of a motion value to read back where a gesture left it. */
function motionValue(initial: number) {
  let current = initial;
  return {
    get: () => current,
    set: (next: number) => {
      current = next;
    },
    stop: () => {},
  };
}

// Forwards everything except the animation props to the native HTML element.
function createMotionComponent(tag: string) {
  const MotionComponent = React.forwardRef<unknown, Record<string, unknown>>(
    (props, ref) =>
      React.createElement(tag, {
        ...Object.fromEntries(
          Object.entries(props).filter(([name]) => !MOTION_PROPS.has(name)),
        ),
        ref,
      }),
  );
  MotionComponent.displayName = `motion.${tag}`;
  return MotionComponent;
}

void mock.module("motion/react", () => ({
  motion: new Proxy(
    {},
    {
      get: (_, prop) => {
        const tag = prop as string;
        const component =
          motionComponents.get(tag) ?? createMotionComponent(tag);
        motionComponents.set(tag, component);
        return component;
      },
    },
  ),
  useReducedMotion: () => false,
  useMotionValue: (initial: number) =>
    React.useState(() => motionValue(initial))[0],
  useTransform: () => 1,
  animate: (value: ReturnType<typeof motionValue>, target: number) =>
    value.set(target),
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
}));

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Clear localStorage before each test
beforeEach(() => {
  window.localStorage.clear();
});

// Mock window.matchMedia (not fully implemented in happy-dom)
Object.defineProperty(window, "matchMedia", {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Mock navigator.clipboard (not fully implemented in happy-dom)
Object.defineProperty(navigator, "clipboard", {
  value: {
    writeText: async () => {},
    readText: async () => "",
  },
  writable: true,
  configurable: true,
});
