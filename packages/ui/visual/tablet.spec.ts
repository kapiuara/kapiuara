import { expect, test } from "@playwright/test";
import { captureContent } from "./captureContent";
import { openRoute } from "./openRoute";
import type { CatalogRoute } from "./catalogRoutes";

/*
 * La franja de tablet: el ancho que la suite no miraba.
 *
 * Por qué existe. `playwright.config.ts` fija 1280 y el gate de celular 390, así que entre esos
 * dos números la librería no se renderizaba nunca. Y no es un hueco vacío: ahí pasan las dos
 * cosas que más mueven el layout de la cáscara. El rail se vuelve barra inferior a 768px, y el
 * padding del contenido cambia a 1024.
 *
 * Qué pasa en esa franja, medido con rail y panel abiertos: el contenido queda en 550px a 900 y
 * en 674 a 1024, contra 930 a 1280. El rail se lleva 92 y el panel 258, o sea 350 fijos sobre un
 * ancho que no da. La tabla de `data/tabla` esconde 259px a 900. No está roto —cero rutas con
 * scroll horizontal de documento en las 78, medido a 768, 900 y 1024— pero es estrecho, y
 * estrecho sin que nadie lo mire es donde se rompen las cosas.
 *
 * 834x1112 es un iPad en vertical, que cae en la franja y es un tamaño que existe de verdad. A
 * ese ancho el rail sigue siendo vertical (abajo de 768 pasa a barra), así que lo que se prueba
 * es el layout de escritorio apretado, que es el caso sin cubrir.
 *
 * Por qué un puñado de rutas y no las 78: cuesta minutos de Actions, y el layout de la cáscara no
 * cambia por ruta. Se eligen las composiciones realistas, que es donde hay rail, panel, tabla y
 * contenido compitiendo por el mismo ancho. Una ruta de catálogo que muestra un componente suelto
 * no agrega señal que estas no tengan.
 */

const TABLET_VIEWPORT = { width: 834, height: 1112 } as const;

const TABLET_ROUTES: readonly CatalogRoute[] = [
  { group: "estructura", section: "shell" },
  { group: "pantallas", section: "portal" },
  { group: "pantallas", section: "personas" },
  { group: "pantallas", section: "tramite" },
  { group: "data", section: "tabla" },
  { group: "data", section: "graficos" }
];

test.use({ viewport: TABLET_VIEWPORT });

for (const route of TABLET_ROUTES) {
  const nombre = `${route.group}/${route.section}`;

  test(`tablet · ${nombre} · nada desborda en horizontal`, async ({ page }) => {
    await openRoute(page, route, "light");
    const m = await page.evaluate(() => {
      const doc = document.documentElement;
      return { sw: doc.scrollWidth, cw: doc.clientWidth };
    });
    expect(
      m.sw > m.cw + 1,
      `el documento desborda a ${TABLET_VIEWPORT.width}px: scrollWidth ${m.sw} > clientWidth ${m.cw}`
    ).toBe(false);
  });

  test(`tablet · ${nombre} · captura`, async ({ page }) => {
    await openRoute(page, route, "light");
    await captureContent(page, `tablet-${route.group}-${route.section}`);
  });
}
