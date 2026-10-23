import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Dos niveles: LÓGICA pura (`*Logic.test.ts`, el grueso) y tests DOM (`*.test.tsx`) con
// testing-library + axe para lo que la lógica no cubre: foco, ARIA, teclado, portales.
// vitest.setup.ts carga polyfills de jsdom (dialog, matchMedia, ResizeObserver…) y matchers.
export default defineConfig({
  // visual/catalogRoutes.test.ts importa el catálogo del demo, que usa "@kapiuara/ui": se resuelve al
  // código fuente (como en vite.demo.config.ts), así no depende de que dist/ esté compilado.
  resolve: { alias: { "@kapiuara/ui": fileURLToPath(new URL("./src/index.ts", import.meta.url)) } },
  test: {
    environment: "jsdom",
    // visual/: solo los *.test.ts (los *.spec.ts son de Playwright). demo/: flujos de las pantallas de ejemplo.
    include: [
      "src/**/*.test.{ts,tsx}",
      "scripts/**/*.test.mjs",
      "visual/**/*.test.ts",
      "demo/**/*.test.{ts,tsx}"
    ],
    setupFiles: ["./vitest.setup.ts"]
  }
});
