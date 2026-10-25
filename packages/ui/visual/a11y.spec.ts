import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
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
 * puede medirlo.
 *
 * Corre las dos temas en todas las rutas: el tema oscuro tiene sus propios overrides de token, y un
 * gate con agujeros es exactamente lo que dejó pasar el problema que originó este archivo.
 */

const ROUTES = readCatalogRoutes();
// `createRequire` sólo resuelve la ruta del paquete: axe-core se inyecta como texto, no se importa.
const resolveFrom = createRequire(import.meta.url);
const AXE_SOURCE = readFileSync(resolveFrom.resolve("axe-core"), "utf8");

/** `axe` existe en la página sólo mientras este spec inyecta su fuente: se tipa acá, no global. */
type WindowConAxe = Window & { axe: typeof import("axe-core") };

type Violation = { id: string; impact: string | null; help: string; nodes: string[] };

/** Corre axe dentro del `.kapi` del demo y devuelve sólo las violaciones, ya resumidas. */
const runAxe = async (page: Page): Promise<Violation[]> => {
  await page.addScriptTag({ content: AXE_SOURCE });
  return page.evaluate(async () => {
    const { axe } = window as unknown as WindowConAxe;
    const results = await axe.run(document.querySelector(".kapi") as Element, {
      resultTypes: ["violations"]
    });
    return results.violations.map((v) => ({
      id: v.id,
      impact: v.impact ?? null,
      help: v.help,
      // Dos nodos alcanzan para ubicar el problema sin volver ilegible el error.
      nodes: v.nodes.slice(0, 2).map((n) => `${n.target.join(" ")} — ${n.failureSummary ?? ""}`)
    }));
  });
};

const format = (violations: Violation[]): string =>
  violations
    .map((v) => `[${v.id}] (${v.impact}) ${v.help}\n${v.nodes.map((n) => `    ${n}`).join("\n")}`)
    .join("\n");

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
