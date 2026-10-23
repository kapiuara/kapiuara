import { expect, test, type Page } from "@playwright/test";
import { READY_TEXT, readCatalogRoutes, type CatalogRoute } from "./catalogRoutes";

type Theme = "light" | "dark";

const ROUTES = readCatalogRoutes();

/** Subconjunto representativo en oscuro (la cáscara va aparte, a viewport completo). */
const DARK_ROUTES: CatalogRoute[] = [
  { group: "inputs", section: "campos" },
  { group: "data", section: "tabla" },
  { group: "overlays", section: "dialogos" },
  { group: "feedback", section: "toasts-alertas" }
];

/** Reloj fijo: fechas y cuentas regresivas del demo salen iguales en cada corrida. */
const FIXED_NOW = new Date("2026-01-15T12:00:00Z");

/**
 * Abre una ruta del catálogo en un estado determinista: tema y movimiento reducido vía las claves
 * de localStorage de useKapiuaraThemeState (`kapiuara:theme`, `kapiuara:motion`), reloj fijo y fuentes cargadas.
 */
const openRoute = async (page: Page, { group, section }: CatalogRoute, theme: Theme) => {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.addInitScript((t) => {
    localStorage.setItem("kapiuara:theme", t);
    localStorage.setItem("kapiuara:motion", "reduced");
  }, theme);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.goto(`/#/${group}/${section}`);
  await expect(page.locator(".kapiuara-suave")).toHaveAttribute("data-theme", theme);
  await page.locator("main.kapiuara-content").waitFor();
  const ready = READY_TEXT[`${group}/${section}`];
  if (ready) await page.locator("main.kapiuara-content").getByText(ready).first().waitFor();
  // Fuentes listas y dos frames: los indicadores deslizantes se re-miden solos al cargar la fuente.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
};

for (const route of ROUTES) {
  test(`light · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light");
    await expect(page.locator("main.kapiuara-content")).toHaveScreenshot(
      `light-${route.group}-${route.section}.png`
    );
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`${theme} · cáscara (rail + panel + contenido)`, async ({ page }) => {
    await openRoute(page, { group: "layout", section: "shell" }, theme);
    await expect(page).toHaveScreenshot(`${theme}-shell.png`);
  });
}

for (const route of DARK_ROUTES) {
  test(`dark · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "dark");
    await expect(page.locator("main.kapiuara-content")).toHaveScreenshot(
      `dark-${route.group}-${route.section}.png`
    );
  });
}
