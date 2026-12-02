import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * Cada valor de `KapiAnchor underline` subraya cuando dice que subraya.
 *
 * Vive acá y no en los tests DOM porque jsdom no aplica hojas de estilo: un test de vitest ve la
 * clase correcta y nunca el `text-decoration` que resulta. Y el defecto era justamente ese: la clase
 * estaba bien y el estilo no (`hover` no escribía clase, y `hover`/`never` dependían de que la base le
 * ganara al subrayado que el navegador le pone a todo `<a>`). Lo reportó el Digesto: los tres valores
 * se veían igual. Un solo tema: el subrayado no depende de los tokens de color.
 */

const decoration = (page: import("@playwright/test").Page, underline: string) =>
  page.locator(`a[data-underline="${underline}"]`).evaluate((el) => getComputedStyle(el).textDecorationLine);

test("KapiAnchor: hover subraya sólo al pasar, always siempre, never nunca", async ({ page }) => {
  await openRoute(page, { group: "fundamentos", section: "texto" }, "light");
  // Sin el mouse encima.
  await page.mouse.move(0, 0);
  expect(await decoration(page, "hover")).toBe("none");
  expect(await decoration(page, "always")).toBe("underline");
  expect(await decoration(page, "never")).toBe("none");

  for (const [underline, expected] of [
    ["hover", "underline"],
    ["always", "underline"],
    ["never", "none"]
  ] as const) {
    await page.locator(`a[data-underline="${underline}"]`).hover();
    expect(await decoration(page, underline), `underline="${underline}" con el mouse encima`).toBe(expected);
  }
});
