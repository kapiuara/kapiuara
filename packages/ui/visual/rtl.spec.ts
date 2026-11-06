import { expect, test, type Page } from "@playwright/test";
import { captureContent } from "./captureContent";
import type { CatalogRoute } from "./catalogRoutes";
import { openRoute } from "./openRoute";

/*
 * RTL en píxeles: las mismas rutas del catálogo con `dir="rtl"` en la raíz `.kapi`.
 *
 * El catálogo fija el LTR (que no cambia: las propiedades lógicas valen lo mismo que left/right).
 * Acá se mira que el espejo exista: cáscara, campos, tabla con fijas, navegación y diálogos. El
 * `dir` se pone después de cargar y se esperan cuatro frames, así los indicadores deslizantes y las
 * sombras de la tabla se re-miden con la dirección nueva: el resize se atiende en el frame siguiente
 * (`onViewportChange`, un recálculo por frame compartido) y el render que mueve el indicador recién
 * se pinta en el otro. Con dos frames la foto salía a mitad de camino (2 píxeles en `data/graficos`).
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

const setRtl = async (page: Page) => {
  await page.evaluate(async () => {
    document.querySelector(".kapi")?.setAttribute("dir", "rtl");
    window.dispatchEvent(new Event("resize"));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
};

for (const route of ROUTES) {
  test(`rtl · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light");
    await setRtl(page);
    await captureContent(page, `rtl-${route.group}-${route.section}`);
  });
}

test("rtl · cáscara (rail + panel + contenido)", async ({ page }) => {
  await openRoute(page, { group: "estructura", section: "shell" }, "light");
  await setRtl(page);
  await expect(page).toHaveScreenshot("rtl-shell.png");
});
