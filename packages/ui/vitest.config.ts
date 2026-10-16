import { defineConfig } from "vitest/config";

// Filosofía (igual que ucugestionfront): se testea LÓGICA pura, no markup.
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"]
  }
});
