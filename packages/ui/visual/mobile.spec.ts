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
 * tenía TODA su suite visual en verde y ninguna de esas pruebas la había renderizado jamás en un
 * celular — y el primer defecto que se buscó a mano estaba ahí (ver `RAIL` abajo).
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
 *    una etiqueta cortada a la mitad sólo se ve en un píxel. Correr axe acá tiene además un
 *    premio: `target-size` (WCAG 2.5.8, 24×24) viene activa por defecto en axe-core, así que el
 *    área táctil se verifica sola — y a 1280px esa regla no prueba nada, porque nada está
 *    apretado. Ya encontró un defecto que sólo existía en celular: `heading-order` en
 *    `pantallas/digesto`, donde los `h2` de los filtros se ocultan al colapsarse el panel y el
 *    árbol quedaba H1 → H3.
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

/**
 * Lo que desborda, medido en la página.
 *
 * Para el rail se mide **ítem por ítem**, no `scrollWidth` de la zona, y la diferencia importa:
 * los ítems son celdas flex de ancho fraccionario, y `scrollWidth` es un entero que redondea su
 * suma para arriba. Medido a 600px con todo entrando bien, 9 ítems de 49.89px dan `scrollWidth`
 * 468 contra `clientWidth` 465 — tres píxeles de desborde que no existen. Una tolerancia fija
 * tapa eso hasta que deja de taparlo.
 *
 * El hecho que de verdad importa es el que ve el usuario: **ningún ítem queda cortado**. Eso es
 * geometría de cajas, inmune al redondeo, y es exactamente lo que estaba roto (3 enteros de 9).
 */
const medirDesborde = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const doc = document.documentElement;
    const scroll = document.querySelector(".kapi-rail__scroll");
    const items = [...document.querySelectorAll(".kapi-rail__scroll .kapi-rail__item")];
    const zona = scroll?.getBoundingClientRect();
    const cortados = zona
      ? items
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < zona.left - 0.5 || r.right > zona.right + 0.5;
          })
          .map((el) => (el.textContent || "").trim().slice(0, 20))
      : [];
    return {
      documento: {
        sw: doc.scrollWidth,
        cw: doc.clientWidth,
        // El documento sí se mide con `scrollWidth`: no es una fila de celdas flex, y un
        // desborde de página real da decenas o cientos de píxeles, no uno.
        desborda: doc.scrollWidth > doc.clientWidth + 1
      },
      hayRail: !!scroll,
      items: items.length,
      cortados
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

    // 2. RAIL: ningún ítem de la barra inferior queda cortado contra el borde de su zona.
    if (m.hayRail) {
      expect(
        m.cortados,
        `${m.cortados.length} de ${m.items} ítems de la barra inferior quedan cortados: ` +
          `${m.cortados.join(" · ")}. En celular el desborde va a un «Más», no a un scroll ` +
          `horizontal que no tiene affordance.`
      ).toEqual([]);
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

/*
 * Barrido de anchos sobre UNA ruta. El bug del rail no vivía en 390px: vivía en todo el rango por
 * debajo del breakpoint de 768px, y la cantidad de ítems que entran cambia con cada ancho. Medir
 * un solo ancho deja pasar el caso de al lado.
 *
 * Va sobre la cáscara y sin captura ni axe a propósito: la aserción de desborde es un `goto` más
 * un `evaluate`, así que seis anchos cuestan una fracción de lo que costaría repetir el gate
 * entero. 390 ya lo cubre el bloque de arriba.
 */
const ANCHOS = [320, 360, 375, 430, 600, 767];

for (const width of ANCHOS) {
  test(`celular · ${width}px · ningún ítem de la barra inferior queda cortado`, async ({ page }) => {
    await page.setViewportSize({ width, height: MOBILE_VIEWPORT.height });
    await openRoute(page, { group: "estructura", section: "shell" }, "light");
    const m = await medirDesborde(page);

    expect(
      m.documento.desborda,
      `a ${width}px el documento desborda: scrollWidth ${m.documento.sw} > clientWidth ${m.documento.cw}`
    ).toBe(false);

    expect(
      m.cortados,
      `a ${width}px quedan ${m.cortados.length} de ${m.items} ítems cortados: ${m.cortados.join(" · ")}`
    ).toEqual([]);

    // 767px es el último ancho con barra inferior: arriba de 768 el rail vuelve a ser vertical y
    // este gate no probaría nada. Si el breakpoint se mueve, esto lo delata.
    expect(m.hayRail, "no se encontró la zona del rail: ¿cambió el breakpoint o la clase?").toBe(true);
  });
}
