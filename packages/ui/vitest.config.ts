import { defineConfig } from "vitest/config";

// Dos niveles: LÓGICA pura (`*Logic.test.ts`, el grueso) y tests DOM (`*.test.tsx`) con
// testing-library + axe para lo que la lógica no cubre: foco, ARIA, teclado, portales.
// vitest.setup.ts carga polyfills de jsdom (dialog, matchMedia, ResizeObserver…) y matchers.
export default defineConfig({
  test: {
    environment: "jsdom",
    // visual/: solo los *.test.ts (los *.spec.ts son de Playwright).
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs", "visual/**/*.test.ts"],
    setupFiles: ["./vitest.setup.ts"]
  }
});
