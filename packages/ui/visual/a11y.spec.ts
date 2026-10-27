import { expect, test } from "@playwright/test";
import { format, runAxe } from "./axeInPage";
import { readCatalogRoutes } from "./catalogRoutes";
import { openRoute, type Theme } from "./openRoute";

/*
 * Gate de accesibilidad del catálogo, con `color-contrast` ACTIVADA.
 *
 * Por qué vive acá y no en los tests DOM: `src/test/axe.ts` desactiva esa regla a propósito, porque
 * jsdom no resuelve colores computados y daría falsos positivos y negativos. Esa decisión es
 * correcta, pero deja el contraste sin verificar en ningún lado — la regresión visual sólo compara
 * píxeles contra una baseline, o sea prueba "no cambió", nunca "está bien". Este spec es el único
 * lugar del pipeline que corre en Chromium real con los estilos aplicados, así que es el único que
 * puede medirlo. Un estado que sólo existe después de una interacción no lo alcanza este spec (abre
 * cada ruta por hash y no toca nada): ésos van en `a11yStates.spec.ts`, con el mismo `runAxe`.
 *
 * Corre las dos temas en todas las rutas: el tema oscuro tiene sus propios overrides de token, y un
 * gate con agujeros es exactamente lo que dejó pasar el problema que originó este archivo.
 */

const ROUTES = readCatalogRoutes();

const THEMES: readonly Theme[] = ["light", "dark"];

for (const theme of THEMES) {
  for (const route of ROUTES) {
    test(`a11y · ${theme} · ${route.group}/${route.section}`, async ({ page }) => {
      await openRoute(page, route, theme);
      const violations = await runAxe(page);
      expect(violations, format(violations)).toEqual([]);
    });
  }
}
