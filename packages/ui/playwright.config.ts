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
  // Workers: `KAPI_VISUAL_WORKERS` acota cuántos corren en paralelo, SIN cambiar nada de lo que
  // hace el CI, donde el default de Playwright (la mitad de los cores) sigue mandando.
  //
  // Para qué: localmente la corrida falla cada tanto con `page.goto` expirando a los 30s, en
  // tandas del tamaño de la cantidad de workers (con 2 workers, pares de tests consecutivos) y
  // repartidas por toda la corrida, no agrupadas al final. O sea que TODO se atasca unos segundos
  // y los tests que estaban corriendo en ese momento se caen juntos. Bajar los workers lo hace
  // menos probable pero NO lo elimina: se vio fallar con 8, con 4 y con 2.
  //
  // La causa no está confirmada. El server de preview es uno solo y el bundle del demo pasa los
  // 500 kB, así que el sospechoso es la entrega del bundle dentro del contenedor, pero no se
  // midió. Lo que sí está descartado es que sea un test frágil: fallan tests distintos en cada
  // corrida y ninguno falla por diferencia de píxeles.
  //
  // No se arregla con `retries` a propósito: un reintento también taparía una baseline que
  // oscila, que es justo lo que `maxDiffPixels: 0` existe para no tapar.
  ...(process.env.KAPI_VISUAL_WORKERS ? { workers: Number(process.env.KAPI_VISUAL_WORKERS) } : {}),
  forbidOnly: !!process.env.CI,
  retries: 0,
  // 60s y no los 30 de fábrica: desde `captureContent` un test no es UNA captura sino todas las
  // pantallas de su ruta (hasta 4 en `data/graficos`), cada una con el reintento propio de
  // `toHaveScreenshot`, que vuelve a capturar hasta que dos salidas consecutivas coinciden. Con
  // el presupuesto viejo la cola de la corrida se caía entera: 7 de los últimos 8 tests, todos
  // en `page.goto`, que es donde se acaba el reloj porque es la primera acción del test.
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      // `maxDiffPixels: 0` se queda en cero a propósito: UN pixel distinto rompe la corrida. Lo
      // que se afloja es cuánto puede diferir CADA pixel, no cuántos pueden estar mal.
      //
      // `threshold` es el delta YIQ de pixelmatch, que compara contra `35215 * threshold^2`. Con
      // 0.005 el techo era 0.88, y el antialiasing del propio rasterizador llega a 3.2 en los
      // bordes redondeados: `light-pantallas-acta.png` oscilaba sola entre dos renders que
      // difieren 1 o 2 unidades sobre 255 en 9 pixeles de la esquina de una tarjeta, y a veces
      // pasaba y a veces no sin que cambiara una línea de código.
      //
      // 0.02 pone el techo en 14.09: 4,4x por encima de ese ruido y muy por debajo de un cambio
      // real. Medido sobre el control que se quitó de `portal`: 1728 pixeles con delta mediano
      // 3458 y máximo 16442, de los cuales 1575 siguen detectados con este umbral. El ruido y la
      // señal están separados por tres órdenes de magnitud; esto corta en el medio.
      maxDiffPixels: 0,
      threshold: 0.02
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
