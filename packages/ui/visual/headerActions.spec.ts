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

/* `min(240px, 100%)` counted as nothing when the row was measured and as 240px when it was drawn. */
test("a field with a named width inside the actions does not go past the edge", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  await openRoute(page, { group: "overlays", section: "toasts-alertas" }, "light");
  const over = await page.evaluate(() => {
    const root = document.querySelector('.kapi[data-slot="shell"]')!;
    return ["width", "min-width"].map((property) => {
      const header = document.createElement("header");
      header.className = "kapi-pageheader kapi-pageheader--cq";
      header.style.cssText = "position:fixed;inset:0 0 auto";
      header.innerHTML =
        '<div class="kapi-pageheader__main"><h1 class="kapi-pageheader__title">Aula 12</h1></div>' +
        '<div class="kapi-pageheader__actions"><div class="kapi-field"><input class="kapi-input" size="5"></div></div>';
      const field = header.querySelector<HTMLElement>(".kapi-field")!;
      field.style.setProperty(property, "min(240px, var(--kapi-field-avail, 100%))");
      root.append(header);
      const box = field.getBoundingClientRect();
      const result = {
        width: box.width,
        over: Math.max(0, box.right - header.getBoundingClientRect().right)
      };
      header.remove();
      return result;
    });
  });
  expect(over).toEqual([
    { width: 240, over: 0 },
    { width: 240, over: 0 }
  ]);
});
