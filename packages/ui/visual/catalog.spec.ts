import { expect, test } from "@playwright/test";
import { readCatalogRoutes, type CatalogRoute } from "./catalogRoutes";
import { openRoute } from "./openRoute";

const ROUTES = readCatalogRoutes();

/** Subconjunto representativo en oscuro (la cáscara va aparte, a viewport completo). */
const DARK_ROUTES: CatalogRoute[] = [
  { group: "inputs", section: "campos" },
  { group: "data", section: "tabla" },
  // Los gráficos van sí o sí: su paleta oscura son pasos elegidos a mano, no los claros
  // invertidos, así que el claro no dice nada sobre ella.
  { group: "data", section: "graficos" },
  { group: "data", section: "graficos-lineas" },
  { group: "data", section: "graficos-mapa" },
  { group: "data", section: "graficos-partes" },
  { group: "overlays", section: "dialogos" },
  { group: "overlays", section: "toasts-alertas" }
];

for (const route of ROUTES) {
  test(`light · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light");
    await expect(page.locator("main.kapi-content")).toHaveScreenshot(
      `light-${route.group}-${route.section}.png`
    );
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`${theme} · cáscara (rail + panel + contenido)`, async ({ page }) => {
    await openRoute(page, { group: "estructura", section: "shell" }, theme);
    await expect(page).toHaveScreenshot(`${theme}-shell.png`);
  });
}

for (const route of DARK_ROUTES) {
  test(`dark · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "dark");
    await expect(page.locator("main.kapi-content")).toHaveScreenshot(
      `dark-${route.group}-${route.section}.png`
    );
  });
}
