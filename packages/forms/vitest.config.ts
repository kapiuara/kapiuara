import { defineConfig } from "vitest/config";

// Dos proyectos, como en `@kapiuara/ui`: la lógica pura corre en node, sin setup, y los tests de
// componentes (`*.test.tsx`) en jsdom con los polyfills y los matchers. Levantar jsdom para la
// lógica no suma nada y es lo más caro de la corrida.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: { name: "logic", environment: "node", include: ["src/**/*.test.ts"] }
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./vitest.setup.ts"]
        }
      }
    ]
  }
});
