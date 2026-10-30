import { expect, test } from "@playwright/test";
import { format, runAxe } from "./axeInPage";
import { MOBILE_ROUTES, MOBILE_VIEWPORT } from "./mobileRoutes";
import { openRoute } from "./openRoute";

/*
 * Gate de ancho de celular: el único lugar del pipeline que mira la librería en un teléfono.
 *
 * Por qué existe. `playwright.config.ts` fija `viewport: { width: 1280, height: 800 }` y ningún
 * otro spec lo cambia, así que las capturas y el gate de contraste corrían SIEMPRE a 1280. Los
 * tests DOM no tapan el hueco: usan `setMediaMatches`, pero jsdom no aplica CSS, así que pueden
 * probar una rama de JavaScript que mira `matchMedia` y nunca un layout. O sea que la librería
 * tenía 232 pruebas en verde y ninguna la había renderizado jamás en un celular — y el primer
 * defecto que se buscó a mano estaba ahí (ver `RAIL` abajo).
 *
 * Qué mide, y por qué son TRES cosas distintas y no una:
 *
 * 1. `DOCUMENTO`: que la página no scrollee en horizontal. Es el bug responsive clásico (un ancho
 *    fijo que estira el documento) y es la aserción más barata y sin ruido que hay.
 * 2. `RAIL`: que la barra inferior no desborde su propia caja. Hace falta aparte porque la 1 NO
 *    alcanza: la zona que scrollea del rail tiene `overflow-x: auto`, así que absorbe el
 *    desborde por dentro y el documento queda en 375/375. Medido con el bug puesto, la aserción
 *    de documento pasaba en verde mientras 6 de 9 ítems estaban cortados.
 * 3. `axe` + captura: lo que cambia de layout puede cambiar el contraste y el orden del foco, y
 *    una etiqueta cortada a la mitad sólo se ve en un píxel.
 *
 * Por qué un subconjunto y no las 216 rutas: cuesta minutos de Actions. Se eligen las
 * composiciones realistas —las pantallas de ejemplo, que es donde lo responsive importa— más la
 * cáscara, que es la única ruta donde entran el rail y el panel. Una ruta de catálogo que muestra
 * un componente suelto no agrega señal de layout que estas 14 no tengan.
 *
 * Por qué la captura es de PÁGINA COMPLETA y no de `main.kapi-content` como `catalog.spec.ts`:
 * justamente porque en celular lo que importa es la barra inferior, y `main` la excluye (el rail
 * es hermano de `main`, no hijo). Ese era el otro agujero conocido.
 */

test.use({ viewport: MOBILE_VIEWPORT });

/** Lo que desborda, medido en la página: caja por caja, con sus números para el mensaje de error. */
const medirDesborde = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const doc = document.documentElement;
    const caja = (el: Element | null) =>
      el ? { sw: el.scrollWidth, cw: el.clientWidth, desborda: el.scrollWidth > el.clientWidth + 1 } : null;
    const scroll = document.querySelector(".kapi-rail__scroll");
    const items = [...document.querySelectorAll(".kapi-rail__scroll .kapi-rail__item")];
    const zona = scroll?.getBoundingClientRect();
    return {
      documento: {
        sw: doc.scrollWidth,
        cw: doc.clientWidth,
        desborda: doc.scrollWidth > doc.clientWidth + 1
      },
      rail: caja(scroll),
      // Un ítem "entero" entra completo en la zona visible. Con el desborde puesto, 3 de 9.
      items: items.length,
      enteros: zona
        ? items.filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left >= zona.left - 0.5 && r.right <= zona.right + 0.5;
          }).length
        : 0
    };
  });

for (const route of MOBILE_ROUTES) {
  const nombre = `${route.group}/${route.section}`;

  test(`celular · ${nombre} · nada desborda en horizontal`, async ({ page }) => {
    await openRoute(page, route, "light");
    const m = await medirDesborde(page);

    // 1. DOCUMENTO: a 390px de ancho, la página no se scrollea de costado.
    expect(
      m.documento.desborda,
      `el documento desborda: scrollWidth ${m.documento.sw} > clientWidth ${m.documento.cw}`
    ).toBe(false);

    // 2. RAIL: la barra inferior entra en su caja, sin mandar ítems a un scroll que nadie ve.
    if (m.rail) {
      expect(
        m.rail.desborda,
        `la barra inferior desborda: scrollWidth ${m.rail.sw} > clientWidth ${m.rail.cw}; ` +
          `${m.enteros} de ${m.items} ítems se ven enteros`
      ).toBe(false);
    }
  });

  test(`celular · ${nombre} · a11y`, async ({ page }) => {
    await openRoute(page, route, "light");
    const violations = await runAxe(page);
    expect(violations, format(violations)).toEqual([]);
  });

  test(`celular · ${nombre} · captura`, async ({ page }) => {
    await openRoute(page, route, "light");
    // Página completa: la barra inferior es hermana de `main`, así que una captura de
    // `main.kapi-content` la dejaría afuera, que es el agujero que este gate viene a tapar.
    await expect(page).toHaveScreenshot(`mobile-${route.group}-${route.section}.png`);
  });
}
