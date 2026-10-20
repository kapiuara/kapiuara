import { defineConfig } from "vitest/config";

// Dos niveles: LÓGICA pura (`*Logic.test.ts`, el grueso) y tests DOM (`*.test.tsx`) con
// testing-library + axe para lo que la lógica no cubre: foco, ARIA, teclado, portales.
// vitest.setup.ts carga polyfills de jsdom (dialog, matchMedia, ResizeObserver…) y matchers.
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
    setupFiles: ["./vitest.setup.ts"]
  }
});
