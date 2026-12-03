import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * El contenido de un panel plegado NO puede quedar en el orden de tabulación.
 *
 * Por qué vive acá y no en los tests DOM: `opacity: 0` no saca nada del orden de tabulación, y la
 * regla que sí lo saca (`visibility: hidden` en `.kapi-ctxslot__inner`) vive en `kapi.css`. jsdom no
 * aplica hojas de estilo externas, así que un test de vitest ve `visibility: visible` siempre y
 * nunca podría distinguir el panel arreglado del roto. Este es el único lugar del pipeline que corre
 * en Chromium real con los estilos puestos.
 *
 * Tampoco lo agarra `a11y.spec.ts`: axe no marca un control enfocable pero invisible, y además el
 * estado plegado no existe hasta que alguien hace clic.
 *
 * Qué se mide: no alcanza con contar los que matchean el selector de enfocables, porque un elemento
 * con `visibility: hidden` lo sigue matcheando. Hay que pedirle el foco a cada uno y ver quién lo
 * recibe de verdad.
 *
 * Un solo tema: el orden de tabulación no depende de los tokens de color, así que correrlo en claro
 * y oscuro sería pagar el doble por la misma respuesta.
 */

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])'
].join(",");

/** Cuántos controles del interior del panel reciben el foco de verdad, sobre cuántos lo pretenden. */
const countFocusable = (page: import("@playwright/test").Page, slotIndex: number) =>
  page.evaluate(
    ({ sel, slotIndex }) => {
      const slot = document.querySelectorAll(".kapi-ctxslot")[slotIndex];
      if (!slot) throw new Error(`no hay .kapi-ctxslot en el índice ${slotIndex}`);
      const inner = slot.querySelector(".kapi-ctxslot__inner");
      if (!inner) throw new Error("el slot no tiene .kapi-ctxslot__inner");
      const candidates = [...inner.querySelectorAll<HTMLElement>(sel)];
      // Soltar el foco ANTES de contar, no sólo después. Quien plegó el panel fue un clic en su
      // botón de plegar, que vive dentro de este mismo interior y queda enfocado; Chromium despega
      // el foco de un subárbol `inert`, pero recién en el próximo recálculo de estilo. Si el conteo
      // llega antes, el bucle le niega el foco a todos salvo a ese botón, que ya lo tenía: da 1 sin
      // que nada haya recibido foco. Pasó en CI y no acá, que es la firma de una carrera.
      (document.activeElement as HTMLElement | null)?.blur?.();
      let focused = 0;
      for (const el of candidates) {
        el.focus();
        if (document.activeElement === el) focused += 1;
      }
      (document.activeElement as HTMLElement | null)?.blur?.();
      return { candidates: candidates.length, focused, classes: slot.className };
    },
    { sel: FOCUSABLE, slotIndex }
  );

/** Pliega el panel con su propio botón de cabecera, que es el gesto que hace la persona. */
const collapse = async (page: import("@playwright/test").Page, slotIndex: number) => {
  await page
    .locator(".kapi-ctxslot")
    .nth(slotIndex)
    .locator(".kapi-ctxpanel__head .kapi-paneltoggle")
    .click();
};

test('plegado con collapsedMode="hidden" no deja nada enfocable', async ({ page }) => {
  await openRoute(page, { group: "estructura", section: "panel-mini" }, "light");

  // El primer slot es el panel del shell (mini, el default); el segundo, el de la tarjeta
  // `collapsedMode="hidden"`, que arranca plegado: se despliega para contar y se vuelve a plegar.
  await page.locator(".kapi-ctxslot").nth(1).locator(".kapi-ctxslot__reopen").click();
  const open = await countFocusable(page, 1);
  expect(open.candidates).toBeGreaterThan(0);
  expect(open.focused).toBe(open.candidates);

  await collapse(page, 1);
  const collapsed = await countFocusable(page, 1);
  expect(collapsed.classes).toContain("is-collapsed");
  expect(collapsed.candidates).toBe(open.candidates);
  expect(collapsed.focused).toBe(0);
});

test('plegado con collapsedMode="none" no deja nada enfocable', async ({ page }) => {
  await openRoute(page, { group: "estructura", section: "panel-derecho" }, "light");

  // El segundo slot de la ruta es el panel derecho del demo, que usa `collapsedMode="none"`.
  await collapse(page, 1);
  const collapsed = await countFocusable(page, 1);
  expect(collapsed.classes).toContain("is-gone");
  expect(collapsed.focused).toBe(0);
});

test('plegado con collapsedMode="mini" SÍ deja enfocable la tira', async ({ page }) => {
  // El contrapeso de los dos de arriba: en mini el interior ES la tira visible, así que sacarlo del
  // orden de tabulación dejaría una navegación que se ve y no se puede usar con el teclado.
  await openRoute(page, { group: "pantallas", section: "portal" }, "light");

  await collapse(page, 0);
  const collapsed = await countFocusable(page, 0);
  expect(collapsed.classes).toContain("is-mini");
  expect(collapsed.focused).toBeGreaterThan(0);
});
