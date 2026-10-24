import { defineConfig } from "vitest/config";

// Dos cosas a testear acá: el generador de `src/tokens.ts` (lógica pura sobre texto, en
// `scripts/`) y el gate de deriva, que regenera el espejo y lo compara con el del disco.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"]
  }
});
