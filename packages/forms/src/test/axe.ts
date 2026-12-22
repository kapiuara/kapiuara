// axe-core para los tests de componentes, con el matcher `toHaveNoViolations`. Igual que en
// `@kapiuara/ui`: axe directo, sin una librería intermedia.
import axeCore, { type AxeResults, type RunOptions } from "axe-core";
import { expect } from "vitest";

/*
 * En jsdom no hay layout ni colores computados: el contraste no se puede medir, y un fragmento de
 * componente no vive dentro de un landmark. El contraste se mira en el navegador.
 */
const JSDOM_DISABLED_RULES: RunOptions["rules"] = {
  "color-contrast": { enabled: false },
  region: { enabled: false }
};

/** Corre axe sobre `node` (por defecto, `document.body`). */
export const axe = (node: Element = document.body, options: RunOptions = {}): Promise<AxeResults> =>
  axeCore.run(node, { ...options, rules: { ...JSDOM_DISABLED_RULES, ...options.rules } });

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
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    toHaveNoViolations(): R;
  }
}
