import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

/*
 * Correr axe-core dentro de la página, con `color-contrast` ACTIVADA. Lo comparten los dos gates de
 * accesibilidad: el que recorre el catálogo (`a11y.spec.ts`) y el de los estados que sólo existen
 * después de una interacción (`a11yStates.spec.ts`).
 */

// `createRequire` sólo resuelve la ruta del paquete: axe-core se inyecta como texto, no se importa.
const resolveFrom = createRequire(import.meta.url);
const AXE_SOURCE = readFileSync(resolveFrom.resolve("axe-core"), "utf8");

/** `axe` existe en la página sólo mientras estos specs inyectan su fuente: se tipa acá, no global. */
type WindowConAxe = Window & { axe: typeof import("axe-core") };

export type Violation = { id: string; impact: string | null; help: string; nodes: string[] };

/** Corre axe dentro del `.kapi` del demo y devuelve sólo las violaciones, ya resumidas. */
export const runAxe = async (page: Page): Promise<Violation[]> => {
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

export const format = (violations: Violation[]): string =>
  violations
    .map((v) => `[${v.id}] (${v.impact}) ${v.help}\n${v.nodes.map((n) => `    ${n}`).join("\n")}`)
    .join("\n");
