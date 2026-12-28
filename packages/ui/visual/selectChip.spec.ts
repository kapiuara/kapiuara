import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/** jsdom no aplica layout: el ancho del chip de `KapiSelect` con búsqueda sólo se puede medir acá. */
test("el chip de selección mide su valor y no cambia al abrirlo ni al buscar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openRoute(page, { group: "overlays", section: "popovers" }, "light");
  const chip = page.locator(".kapisel--chip", { hasText: "Filas:" });
  const width = async () => (await chip.boundingBox())?.width ?? 0;
  const closed = await width();
  // «Filas: 25» con lugar para escribir; con el ancho propio de un `<input>` pasaba de 230.
  expect(closed).toBeGreaterThan(120);
  expect(closed).toBeLessThan(180);
  await chip.getByRole("combobox").click();
  await expect(page.getByRole("listbox")).toBeVisible();
  expect(await width()).toBe(closed);
  await page.keyboard.type("un texto que no entra en el chip");
  await expect(page.getByRole("status").filter({ hasText: "Sin opciones" })).toBeVisible();
  expect(await width()).toBe(closed);
});
