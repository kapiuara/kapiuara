import { defineConfig, devices } from "@playwright/test";

// Regresión visual del catálogo del demo (ver "Flujo de trabajo" en CLAUDE.md).
// Corre SOLO dentro de la imagen fijada mcr.microsoft.com/playwright:v1.63.0-noble
// (`pnpm test:visual` vía visual/run.sh): las fuentes y el rasterizado de otro SO no
// coinciden con las baselines.
const PORT = 4174;

export default defineConfig({
  testDir: "visual",
  // Los *.test.ts de visual/ son de vitest (p. ej. catalogRoutes.test.ts).
  testMatch: "*.spec.ts",
  // Sin sufijo de plataforma: las baselines solo existen para la imagen Linux fijada.
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      maxDiffPixels: 0,
      threshold: 0.005
    }
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: "es-AR",
    timezoneId: "UTC",
    colorScheme: "light",
    reducedMotion: "reduce",
    trace: "retain-on-failure"
  },
  projects: [{ name: "chromium" }],
  // Contra el demo compilado (no el dev server): build + vite preview con puerto estricto.
  webServer: {
    command: `pnpm build:demo && pnpm exec vite preview --config vite.demo.config.ts --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000
  }
});
