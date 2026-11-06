import { expect, test } from "@playwright/test";
import { captureContent } from "./captureContent";
import type { CatalogRoute } from "./catalogRoutes";
import { openRoute } from "./openRoute";

/*
 * RTL en píxeles: las mismas rutas del catálogo con `dir="rtl"` en la raíz `.kapi`.
 *
 * El catálogo fija el LTR (que no cambia: las propiedades lógicas valen lo mismo que left/right).
 * Acá se mira que el espejo exista: cáscara, campos, tabla con fijas, navegación y diálogos.
 *
 * El demo se abre con `?dir=rtl`: la cáscara recibe `dir` desde el primer render, igual que una app
 * RTL de verdad, y cada componente se mide una sola vez con la dirección final. Antes el `dir` se
 * ponía a mano después de cargar, con un `resize` sintético para forzar la re-medición: el cambio en
 * caliente dejaba residuos de rasterizado de Chromium (2 a 9 píxeles de antialiasing junto al texto,
 * con el DOM idéntico) que aparecían o no según el orden de los frames, y la foto fallaba de forma
 * intermitente.
 */
const ROUTES: CatalogRoute[] = [
  { group: "inputs", section: "campos" },
  { group: "inputs", section: "grupo" },
  { group: "data", section: "tabla" },
  { group: "data", section: "paginacion" },
  { group: "estructura", section: "tabs-breadcrumb" },
  { group: "overlays", section: "dialogos" },
  { group: "overlays", section: "toasts-alertas" },
  // T17b: gráficos (barras y mapa se espejan; líneas queda LTR), calendario de eventos, término anotado.
  { group: "data", section: "graficos" },
  { group: "data", section: "graficos-lineas" },
  { group: "data", section: "graficos-mapa" },
  { group: "data", section: "graficos-partes" },
  { group: "data", section: "calendario-eventos" },
  { group: "display", section: "termino-anotado" }
];

for (const route of ROUTES) {
  test(`rtl · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light", { dir: "rtl" });
    await captureContent(page, `rtl-${route.group}-${route.section}`);
  });
}

test("rtl · cáscara (rail + panel + contenido)", async ({ page }) => {
  await openRoute(page, { group: "estructura", section: "shell" }, "light", { dir: "rtl" });
  await expect(page).toHaveScreenshot("rtl-shell.png");
});
