import { expect, test } from "@playwright/test";
import { MOBILE_VIEWPORT } from "./mobileRoutes";
import { openRoute } from "./openRoute";

/*
 * El aviso de que la tabla sigue hacia la derecha, medido en un navegador de verdad.
 *
 * Por qué no alcanza un test DOM: jsdom no hace layout, así que `scrollWidth`, `clientWidth` y
 * `getBoundingClientRect()` son todos cero y la condición que esto prueba no existe ahí.
 *
 * Qué pin: que el desvanecido aparezca cuando queda tabla fuera de cuadro Y QUE SE APAGUE al
 * llegar al final. Lo segundo es lo que de verdad hace falta fijar, porque falla en silencio: la
 * primera versión medía el tope como `scrollWidth - clientWidth`, que parece obvio y está mal.
 * `clientWidth` descuenta la barra de scroll vertical y el tope de `scrollLeft` no, así que daba
 * 795 contra un máximo real de 785 y la condición quedaba SIEMPRE verdadera. El aviso no se
 * apagaba nunca: prometía contenido que no existe, que es exactamente lo que vino a evitar.
 */

test.use({ viewport: MOBILE_VIEWPORT, hasTouch: true });

const wrap = ".kapi-tablewrap";

test("tabla · el desvanecido del borde derecho aparece y se apaga al llegar al final", async ({ page }) => {
  await openRoute(page, { group: "pantallas", section: "portal" }, "light");
  const tabla = page.locator(wrap).first();
  await tabla.waitFor();

  const estado = () =>
    tabla.evaluate((el) => ({
      corta: el.classList.contains("is-corta-derecha"),
      oculto: Math.round(el.scrollWidth - el.getBoundingClientRect().width - el.scrollLeft)
    }));

  const inicio = await estado();
  expect(
    inicio.oculto,
    "la tabla de `pantallas/portal` tiene que desbordar a 390px para que este test pruebe algo"
  ).toBeGreaterThan(0);
  expect(inicio.corta, `quedan ${inicio.oculto}px de tabla fuera de cuadro y no hay aviso`).toBe(true);

  await tabla.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
    el.dispatchEvent(new Event("scroll", { bubbles: true }));
  });
  await page.waitForTimeout(100);

  const final = await estado();
  expect(final.oculto, "el scroll no llegó al final").toBeLessThanOrEqual(1);
  expect(
    final.corta,
    "la tabla está scrolleada hasta el final y el aviso sigue prendido: promete contenido que no existe"
  ).toBe(false);
});
