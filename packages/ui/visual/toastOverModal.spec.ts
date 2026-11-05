import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * Un toast disparado desde un modal abierto tiene que verse ENCIMA del modal y su acción tiene que
 * poder clickearse.
 *
 * Por qué vive acá y no en los tests DOM: `showModal()` pone el `<dialog>` en la top layer (le gana
 * a cualquier `z-index`) y deja `inert` todo lo de afuera, aunque se pinte encima. jsdom no tiene
 * top layer ni `inert` real; solo Chromium puede decir quién recibe el clic en ese punto.
 *
 * Un solo tema: el apilado no depende de los tokens de color.
 */
test("toast desde un modal · encima y clickeable", async ({ page }) => {
  await openRoute(page, { group: "overlays", section: "toasts-alertas" }, "light");
  await page.getByRole("button", { name: "toast desde un modal" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar trámite" });
  await dialog.getByRole("button", { name: "Guardar" }).click();

  const undo = page.getByRole("button", { name: "Deshacer" });
  await expect(undo).toBeVisible();
  // Quién está en el centro del botón: el propio botón, no el modal ni su fondo.
  const onTop = await undo.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
  });
  expect(onTop).toBe(true);

  // Clic real (sin `force`): falla si el botón quedó `inert` o tapado.
  await undo.click();
  await expect(page.getByText("Cambio deshecho")).toBeVisible();
  // El modal sigue abierto y la pila vuelve a la raíz al cerrarlo.
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator(".kapi-toasts").locator("xpath=ancestor::dialog")).toHaveCount(0);
});
