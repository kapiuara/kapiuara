import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/** En la grilla de filtros cada control ocupa su celda: un segmentado, con sus botones y no con fondo vacío. */
test("el segmentado llena su celda con los botones", async ({ page }) => {
  await openRoute(page, { group: "data", section: "tabla-tools" }, "light");
  await page.getByRole("tab", { name: "Servidor y volumen" }).click();
  // En la demo no entra en los dos renglones a la vista: está detrás de «Más filtros».
  await page
    .locator(".kapi-filterbar--grid")
    .filter({ hasText: "Agregar mesa" })
    .getByRole("button", { name: /Más filtros/ })
    .click();
  const seg = page.getByRole("radiogroup", { name: "Mesas" });
  await expect(seg).toBeVisible();
  const box = await seg.evaluate((el) => {
    const last = [...el.querySelectorAll(".kapi-seg__btn")].at(-1)!.getBoundingClientRect();
    const own = el.getBoundingClientRect();
    return { width: own.width, empty: own.right - last.right };
  });
  expect(box.width).toBeGreaterThan(200);
  // Sólo queda su relleno.
  expect(box.empty).toBeLessThan(8);
});
