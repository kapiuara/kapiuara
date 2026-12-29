import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/**
 * El título de `KapiPageHeader` arranca en el mismo lugar con un texto corto o uno largo, y en ancho las
 * acciones también: si dependen del texto, el mismo botón salta entre pantallas. Va acá porque jsdom no aplica layout.
 */
const TITLES = [
  "Actas",
  "Solicitudes de equivalencias pendientes de aprobación por la secretaría académica ".repeat(2)
];

for (const width of [1280, 768, 390]) {
  test(`las acciones del header no se mueven con el título a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openRoute(page, { group: "estructura", section: "header-colapsable" }, "light");
    const spots: { top: number; end: number; titleTop: number; actionsBottom: number }[] = [];
    for (const title of TITLES) {
      await page
        .locator(".kapi-pageheader__title")
        .first()
        .evaluate((h, t) => (h.textContent = t), title);
      await page.waitForTimeout(150);
      spots.push(
        await page
          .locator(".kapi-pageheader")
          .first()
          .evaluate((header) => {
            const box = header.getBoundingClientRect();
            const actions = header.querySelector(".kapi-pageheader__actions");
            const h1 = header.querySelector(".kapi-pageheader__title");
            if (!actions || !h1) throw new Error("la ruta dejó de tener título y acciones: revisar el demo");
            const a = actions.getBoundingClientRect();
            return {
              top: Math.round(a.top - box.top),
              end: Math.round(box.right - a.right),
              titleTop: Math.round(h1.getBoundingClientRect().top - box.top),
              actionsBottom: Math.round(a.bottom - box.top)
            };
          })
      );
    }
    const [short, long] = spots;
    // En el teléfono van debajo del título: bajan con sus renglones, pero siguen al final de la fila.
    expect(long?.end).toBe(short?.end);
    if (width === 390) expect(short?.top).toBeGreaterThan(short?.titleTop ?? Infinity);
    else expect(long?.top).toBe(short?.top);
    expect(long?.titleTop).toBe(short?.titleTop);
  });
}
