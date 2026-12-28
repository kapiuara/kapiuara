import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { readCatalogRoutes } from "./catalogRoutes";
import { openRoute } from "./openRoute";

/*
 * Dos criterios WCAG que ningún otro gate del pipeline mide, y que NO son lo que ya está cubierto:
 *
 * - **1.4.10 Reflow**: el contenido entra a 320px CSS sin scroll horizontal. No es lo mismo que el
 *   gate de celular, que corre a 390px: 320 es el ancho que fija el criterio, y hay layouts que
 *   aguantan 390 y se rompen 70px más abajo.
 * - **2.5.8 Target Size (Mínimo)**: los blancos interactivos miden al menos 24×24 px CSS. La regla
 *   `target-size` de axe existe pero viene DESACTIVADA por defecto, así que el gate de a11y, que
 *   corre axe con su configuración normal, nunca la ejecutó.
 *
 * Medidos antes de gatearlos: 0 fallos en 25 rutas, así que esto no arregla nada — es la red que
 * impide que algo empiece a fallar sin que nadie se entere.
 *
 * Por qué un subconjunto y no las 81 rutas: las 13 pantallas de ejemplo son lo más parecido a una
 * app de verdad (es donde el layout tiene de qué romperse) más un corte parejo del resto para que
 * ninguna familia de componentes quede sin mirar. Es la misma decisión de costo de CI que ya toma
 * `visual/mobileRoutes.ts`.
 */

const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");
const TODAS = readCatalogRoutes();

/**
 * Rutas de componente que NO dependen del muestreo de abajo. Un objetivo demasiado chico es una
 * propiedad estática del componente, no de cómo lo compone una pantalla, así que muestrear 1 de
 * cada 6 puede dejar el defecto escondido con el gate en verde — y eso pasó: los enlaces de
 * `KapiToc` medían 18px contra los 24 que pide 2.5.8, y su ruta (`fundamentos/documentacion`) nunca
 * cayó en la muestra. Lo encontró una app real, no el gate. Una ruta que ya falló entra acá.
 */
const SIEMPRE = new Set(["fundamentos/documentacion", "estructura/notificaciones"]);
const clave = (r: { group: string; section: string }) => `${r.group}/${r.section}`;

const ROUTES = TODAS.filter((r) => r.group === "pantallas").concat(
  TODAS.filter((r) => r.group !== "pantallas").filter((r, i) => i % 6 === 0 || SIEMPRE.has(clave(r)))
);

/** El ancho que fija 1.4.10, no el del gate de celular. */
const REFLOW_WIDTH = 320;

for (const route of ROUTES) {
  const nombre = `${route.group}/${route.section}`;

  test(`wcag 1.4.10 reflow · ${nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: REFLOW_WIDTH, height: 800 });
    await openRoute(page, route, "light");
    // El documento: la zona que scrollea tiene `overflow-x: auto` y absorbe el desborde por
    // dentro, así que mirar sólo un contenedor daría verde con el layout roto.
    const desborde = await page.evaluate(() => {
      const el = document.documentElement;
      return el.scrollWidth - el.clientWidth;
    });
    expect(desborde, `el documento desborda ${desborde}px a ${REFLOW_WIDTH}px`).toBeLessThanOrEqual(1);
  });

  test(`wcag 2.5.8 target size · ${nombre}`, async ({ page }) => {
    await openRoute(page, route, "light");
    await page.addScriptTag({ content: AXE });
    const violaciones = await page.evaluate(async () => {
      const { axe } = window as unknown as { axe: typeof import("axe-core") };
      const res = await axe.run(document.querySelector(".kapi") as Element, {
        runOnly: { type: "rule", values: ["target-size"] },
        rules: { "target-size": { enabled: true } },
        resultTypes: ["violations"]
      });
      return res.violations.flatMap((v) =>
        v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} — ${n.failureSummary ?? ""}`)
      );
    });
    expect(violaciones, violaciones.join("\n")).toEqual([]);
  });
}

/**
 * 2.5.8 medido por GEOMETRÍA, no por axe.
 *
 * La regla `target-size` de axe aplica las excepciones del criterio —entre ellas la de los enlaces
 * dentro de un bloque de texto— y por eso deja pasar una lista de navegación con enlaces de 18px.
 * Verificado mutando: con los enlaces de `KapiToc` a 11.5px y 2px de padding, los 18px resultantes
 * fallan el mínimo de 24 y el test de axe de esa misma ruta daba VERDE. Lo encontró una app real.
 *
 * Esto mide el alto del objetivo y nada más, acotado a las listas de navegación, donde el enlace es
 * un destino que se escanea y se clickea y la excepción de "texto corrido" no aplica.
 */
const MINIMO_OBJETIVO = 24;
const LISTAS_DE_NAVEGACION = [".kapi-toc__link"];

test(`wcag 2.5.8 objetivos de navegación (geometría)`, async ({ page }) => {
  await openRoute(page, { group: "fundamentos", section: "documentacion" }, "light");
  const chicos = await page.evaluate((sels: string[]) => {
    const malos: string[] = [];
    for (const sel of sels) {
      for (const el of document.querySelectorAll(sel)) {
        const alto = el.getBoundingClientRect().height;
        if (alto > 0 && alto < 24) {
          malos.push(`${sel} "${el.textContent?.trim().slice(0, 24)}" mide ${Math.round(alto)}px`);
        }
      }
    }
    return malos;
  }, LISTAS_DE_NAVEGACION);
  expect(chicos, `objetivos por debajo de ${MINIMO_OBJETIVO}px:\n${chicos.join("\n")}`).toEqual([]);
});
