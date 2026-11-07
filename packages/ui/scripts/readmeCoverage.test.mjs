import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createProgramFromConfig, extractPropsDoc } from "./propsDoc.mjs";

/*
 * Un componente público que no está en el README no existe para quien lo busca.
 *
 * Medido antes de escribir este gate: 30 de 126 componentes no se nombraban en ninguna parte del
 * README. No eran sólo primitivas de layout: faltaban `KapiPopover`, `KapiStat`, `KapiTimeline`,
 * `KapiScrollArea`, `KapiEmpty` y `KapiLoading`, que son componentes de pleno derecho. Estaban en
 * la referencia de props generada del demo, sí, pero ahí se llega sabiendo el nombre; el README es
 * donde alguien se entera de que existen.
 *
 * El «Inventario de componentes» del README es a mano a propósito: se escribe una vez por
 * componente y este gate lo mantiene honesto, igual que `changelogCoverage.test.mjs` con el
 * CHANGELOG. Generarlo en el build no serviría: el README es un archivo estático que la gente lee
 * en GitHub y en npm, no una página del demo.
 */

const PKG = join(import.meta.dirname, "..");
const SRC = join(PKG, "src") + "/";

describe("cobertura del README", () => {
  it("nombra todos los componentes públicos", { timeout: 60_000 }, () => {
    const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
    const { components } = extractPropsDoc(program, join(SRC, "index.ts"), { root: SRC });
    expect(components.length).toBeGreaterThan(0);

    const readme = readFileSync(join(PKG, "README.md"), "utf8");
    // Con backticks y límite de palabra: `KapiCard` no se da por nombrado porque exista
    // `KapiCardHeader`.
    const ausentes = components
      .map((c) => c.name)
      .filter((name) => !new RegExp(`\`${name}\\b`).test(readme));

    expect(ausentes, "agregalos al «Inventario de componentes» del README").toEqual([]);
  });
});
