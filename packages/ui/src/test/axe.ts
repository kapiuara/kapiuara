// Runner de axe-core para tests DOM, con un matcher propio `toHaveNoViolations`
// (vitest-axe no se mantiene; axe-core directo es una dependencia menos).
import axeCore, { type AxeResults, type RunOptions } from "axe-core";
import { expect } from "vitest";

/*
 * Reglas que en jsdom dan falsos positivos/negativos porque no hay layout ni estilos
 * computados reales: contraste (sin colores resueltos) y región (los fragmentos de
 * componente no viven dentro de landmarks).
 */
const JSDOM_DISABLED_RULES: RunOptions["rules"] = {
  "color-contrast": { enabled: false },
  region: { enabled: false }
};

/** Corre axe sobre `node` (default: `document.body`). */
export const axe = (node: Element = document.body, options: RunOptions = {}): Promise<AxeResults> =>
  axeCore.run(node, {
    ...options,
    rules: { ...JSDOM_DISABLED_RULES, ...options.rules }
  });

const formatViolations = (results: AxeResults): string =>
  results.violations
    .map(
      (v) =>
        `- [${v.id}] ${v.help}\n${v.nodes.map((n) => `    ${n.html}\n      ${n.failureSummary ?? ""}`).join("\n")}`
    )
    .join("\n");

expect.extend({
  toHaveNoViolations(results: AxeResults) {
    const pass = results.violations.length === 0;
    return {
      pass,
      message: () =>
        pass
          ? "Se esperaban violaciones de axe y no hubo ninguna"
          : `axe encontró ${results.violations.length} violación(es):\n${formatViolations(results)}`
    };
  }
});

declare module "vitest" {
  // vitest 5 tipa los matchers propios en `Matchers<R, T>` (misma firma que la suya;
  // `T` no se usa pero la redeclaración exige parámetros idénticos).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    toHaveNoViolations(): R;
  }
}
