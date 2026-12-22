import type { TestingLibraryMatchers } from "@testing-library/jest-dom/matchers";

declare module "bun:test" {
  // The test setup adds the jest-dom matchers, and suites that check
  // accessibility add the jest-axe one.
  interface Matchers<T> extends TestingLibraryMatchers<unknown, T> {
    toHaveNoViolations: () => void;
  }
}
