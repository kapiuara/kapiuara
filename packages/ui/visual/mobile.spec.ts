import { expect, test } from "@playwright/test";
import { format, runAxe } from "./axeInPage";
import { captureContent } from "./captureContent";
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

/*
 * `hasTouch` y no sólo el ancho. Hasta acá este gate pisaba únicamente el `viewport` sobre el
 * `devices["Desktop Chrome"]` de `playwright.config.ts`, así que el contexto seguía declarando
 * puntero fino y **`src/styles/touch.css` NUNCA se aplicaba**: sus ~40 selectores viven enteros
 * dentro de `@media (pointer: coarse)`. O sea que el sistema de objetivos táctiles de 44px
 * (`--kapi-tap`, WCAG 2.5.5) —el que existe justamente para el celular— no lo renderizó jamás el
 * único gate que mira la librería en un celular.
 *
 * Medido en `data/paginacion` a 390px: `.kapi-tablefoot__btn` da 28x28 sin `hasTouch` y 44x44 con
 * él. Y `pantallas/acta` pasa de 1659 a 1749 px de alto, porque los controles crecen.
 *
 * Peor que el hueco de píxeles: `target-size` de axe (la regla que el comentario de abajo celebra
 * que venga activa) estaba midiendo los tamaños de ESCRITORIO. Pasaba en verde sin probar nada
 * de lo que dice probar.
 *
 * Alcanza con `hasTouch`: `isMobile` no cambia ni el `innerWidth` ni el alto del contenido
 * (medido), y sí arrastra el viewport meta y el scroll de celular, que es más superficie por
 * ninguna señal extra.
 */
test.use({ viewport: MOBILE_VIEWPORT, hasTouch: true });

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
    // Dónde arranca el contenido de cada `KapiAppFrame` fijo, medido desde el borde del marco:
    // el borde de la caja de `__content` más su relleno de inicio. Con el defecto de un portal real
    // daba 256 (240 del panel + 16 de relleno) contra un panel que en celular no está acoplado.
    const marcos = [...document.querySelectorAll<HTMLElement>(".kapi-frame--fijo")].map((marco) => {
      const contenido = marco.querySelector<HTMLElement>(":scope > .kapi-frame__body > .kapi-frame__content");
      if (!contenido) return Number.NaN;
      const relleno = parseFloat(getComputedStyle(contenido).paddingInlineStart) || 0;
      return contenido.getBoundingClientRect().left + relleno - marco.getBoundingClientRect().left;
    });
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
      cortados,
      marcos
    };
  });

/** Relleno máximo aceptable al inicio del contenido de un marco fijo en celular (el default es 16px). */
const MARGEN_MAXIMO = 40;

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

    // 3. MARCO FIJO: el contenido arranca en su relleno, no corrido el ancho de un panel que en
    //    celular no está acoplado. `marco-app` DEBE tener uno, o esta aserción no probaría nada.
    if (nombre === "estructura/marco-app") {
      expect(m.marcos.length, "no se encontró ningún `.kapi-frame--fijo` en la ruta").toBeGreaterThan(0);
    }
    for (const inicio of m.marcos) {
      expect(
        inicio,
        `el contenido de un KapiAppFrame fijo arranca a ${inicio}px del borde: reserva el ancho del panel`
      ).toBeLessThanOrEqual(MARGEN_MAXIMO);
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
    //
    // Y de a pantallas, porque el contenido scrollea dentro de `main` y la foto se cortaba en el
    // alto del viewport: medido sobre estas 14 rutas, 9 escondían contenido y `pantallas/docente`
    // escondía 2072 de 2840 px (73%). Un gate de celular que sólo mira la primera pantalla deja
    // sin mirar justo donde el layout angosto se rompe. Ver `captureContent`.
    await captureContent(page, `mobile-${route.group}-${route.section}`, { target: "page" });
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

/*
 * La contracara, en escritorio: el panel acoplado SÍ reserva su ancho. Sin esto, "arreglar" el
 * celular sacando la reserva en todos los anchos dejaría el gate de arriba en verde y el panel
 * tapando el contenido a 1280.
 */
test("escritorio · estructura/marco-app · el marco fijo corre el contenido el ancho del panel", async ({
  page
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openRoute(page, { group: "estructura", section: "marco-app" }, "light");
  const m = await medirDesborde(page);
  expect(m.marcos.length, "no se encontró ningún `.kapi-frame--fijo` en la ruta").toBeGreaterThan(0);
  // `panelWidth={240}` en el demo, más el relleno.
  for (const inicio of m.marcos) expect(inicio).toBeGreaterThanOrEqual(240);
});
