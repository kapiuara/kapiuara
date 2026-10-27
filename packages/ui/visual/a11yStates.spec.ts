import { expect, test } from "@playwright/test";
import { format, runAxe } from "./axeInPage";
import { openRoute, type Theme } from "./openRoute";

/*
 * Accesibilidad y píxeles de los estados que NO existen al abrir una ruta.
 *
 * `a11y.spec.ts` entra a cada ruta por hash y no toca nada, y `catalog.spec.ts` fotografía la
 * primera pantalla: los dos juntos dejan sin cubrir todo lo que aparece recién después de un clic.
 * La franja de «seleccionar todo el dataset» es el primer caso: su fondo (`--kapi-primary-soft`) y
 * su tinta son una combinación nueva, y el contraste sólo se puede medir en Chromium de verdad.
 *
 * Cada caso de acá cuesta dos corridas (claro y oscuro), así que la lista se mantiene corta: entra
 * un estado cuando su apariencia o su contraste no los puede ver ningún otro gate.
 */

const THEMES: readonly Theme[] = ["light", "dark"];

for (const theme of THEMES) {
  test(`a11y + franja de dataset · ${theme}`, async ({ page }) => {
    await openRoute(page, { group: "data", section: "tabla-seleccion" }, theme);

    // La segunda tarjeta es la de paginación + dataset; su checkbox de cabecera abre la oferta.
    const card = page.locator(".kapi-card", { hasText: "Seleccionar todo el dataset" });
    await card.getByRole("checkbox", { name: "Seleccionar todo" }).check();

    const strip = card.locator(".kapi-table__dataset");
    await expect(strip).toContainText("de esta página");
    await expect(strip).toHaveScreenshot(`${theme}-dataset-oferta.png`);

    const violations = await runAxe(page);
    expect(violations, format(violations)).toEqual([]);
  });
}
