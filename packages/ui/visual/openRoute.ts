import { expect, type Page } from "@playwright/test";
import { READY_TEXT, type CatalogRoute } from "./catalogRoutes";

export type Theme = "light" | "dark";

/** Reloj fijo: fechas y cuentas regresivas del demo salen iguales en cada corrida. */
export const FIXED_NOW = new Date("2026-01-15T12:00:00Z");

/**
 * Abre una ruta del catálogo en un estado determinista: tema y movimiento reducido vía las claves
 * de localStorage de useKapiThemeState (`kapi:theme`, `kapi:motion`), reloj fijo y fuentes cargadas.
 * Lo comparten la regresión visual y el gate de accesibilidad, que necesitan el mismo estado.
 */
export const openRoute = async (page: Page, { group, section }: CatalogRoute, theme: Theme) => {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.addInitScript((t) => {
    localStorage.setItem("kapi:theme", t);
    localStorage.setItem("kapi:motion", "reduced");
  }, theme);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.goto(`/#/${group}/${section}`);
  await expect(page.locator(".kapi")).toHaveAttribute("data-theme", theme);
  await page.locator("main.kapi-content").waitFor();
  const ready = READY_TEXT[`${group}/${section}`];
  if (ready) await page.locator("main.kapi-content").getByText(ready).first().waitFor();
  // Fuentes listas y dos frames: los indicadores deslizantes se re-miden solos al cargar la fuente.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
};
