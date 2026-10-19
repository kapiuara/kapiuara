import { defineConfig } from "vitest/config";

// Config aparte de vite.config.ts (cuyo root es ./demo) para que los tests corran desde la raíz del paquete.
export default defineConfig({
  test: { include: ["src/**/*.test.{ts,tsx}"] }
});
