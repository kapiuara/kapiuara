import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * `KapiOffcanvas fullWidthBelow={false}` deja que `width` mande también en el celular.
 *
 * Vive acá porque el corte es un `@media` y jsdom no aplica CSS: el test DOM sólo puede ver el
 * atributo `data-full-width`, no el ancho que resulta. A 390px el panel del demo pide `width="80%"`,
 * así que mide el 80 % del `<dialog>` (312px) y no los 370px del ancho completo menos márgenes.
 */
test("KapiOffcanvas fullWidthBelow={false}: a 390px el panel respeta width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openRoute(page, { group: "overlays", section: "dialogos" }, "light");
  // La tarjeta vive en la pestaña «Offcanvas avanzado» del demo. A 390px no entra en la fila: está en
  // el menú «Más» de las pestañas (el default desde la 2.28).
  const tab = page.getByRole("tab", { name: "Offcanvas avanzado", includeHidden: true });
  if ((await tab.getAttribute("inert")) === null) await tab.click();
  else {
    await page.getByRole("main").getByRole("button", { name: "Más" }).click();
    await page.getByRole("menuitem", { name: "Offcanvas avanzado" }).click();
  }
  await page.getByRole("button", { name: "Abrir menú al 80 %" }).click();
  const dialog = page.getByRole("dialog", { name: "Menú" });
  await expect(dialog).toBeVisible();
  const ancho = await dialog
    .locator(".kapi-offc__panel")
    .evaluate((el) => Math.round(el.getBoundingClientRect().width));
  expect(ancho).toBe(312);
});
