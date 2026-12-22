// jest-axe ships no types, and its community types need Jest's globals.
declare module "jest-axe" {
  import type { AxeResults } from "axe-core";

  export function axe(html: Element | string): Promise<AxeResults>;
  export const toHaveNoViolations: Record<
    string,
    (results: unknown) => { pass: boolean; message: () => string }
  >;
}
