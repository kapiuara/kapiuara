import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiCluster } from "./KapiCluster";
import { KapiGrid } from "./KapiGrid";
import { KapiStack } from "./KapiStack";

const CSS = readFileSync(join(import.meta.dirname, "layout-primitives.css"), "utf8");
const SPLIT = readFileSync(join(import.meta.dirname, "KapiSplit.css"), "utf8");
const regla = (selector: string): string => {
  const i = CSS.indexOf(`${selector} {`);
  expect(i, selector).toBeGreaterThan(-1);
  return CSS.slice(i, CSS.indexOf("}", i));
};

describe("2.0: el espacio lo decide el contexto", () => {
  it("las variables de contexto no se heredan: una pila anidada más abajo no se entera", () => {
    for (const v of ["--kapi-stack-gap", "--kapi-cluster-gap", "--kapi-gridx-gap"]) {
      expect(CSS).toMatch(new RegExp(`@property ${v} \\{\\s*syntax: "\\*";\\s*inherits: false;`));
    }
  });

  it("defaults sin contexto: pila 12px, fila 8px, grilla 16px, columnas de KapiSplit 24px", () => {
    // Exact declarations: a bare substring would also match inside `--kapi-stackx-gap: var(…)`.
    const pila = regla("  .kapi-stackx");
    expect(pila).toMatch(/(?:^|\s)--kapi-stackx-gap: var\(--kapi-stack-gap, var\(--kapi-space-6\)\);/);
    expect(pila).toMatch(/(?:^|\s)gap: var\(--kapi-stackx-gap\);/);
    expect(regla("  .kapi-clusterx")).toContain("gap: var(--kapi-cluster-gap, var(--kapi-space-4));");
    expect(regla("  .kapi-gridx")).toContain("gap: var(--kapi-gridx-gap, var(--kapi-space-8));");
    expect(SPLIT).toContain("gap: var(--kapi-split-gap, var(--kapi-space-12));");
  });

  it("contextos: columna de la página 20px (16px en un teléfono), formulario 16px, diálogo y pila anidada 8px", () => {
    expect(regla("  .kapi-frame__column > .kapi-stackx")).toContain(
      "--kapi-stack-gap: var(--kapi-space-10);"
    );
    expect(CSS).toMatch(
      /@media \(max-width: 575px\) \{\s*\.kapi-frame__column > \.kapi-stackx \{\s*--kapi-stack-gap: var\(--kapi-space-8\);/
    );
    expect(CSS).toMatch(
      /:is\(form, fieldset\) > \.kapi-stackx \{\s*--kapi-stack-gap: var\(--kapi-space-8\);/
    );
    expect(CSS).toMatch(
      /:where\(\.kapi-stackx\) > \.kapi-stackx,\s*:is\(\.kapi-modal__body, \.kapi-offc__body\) > \.kapi-stackx \{\s*--kapi-stack-gap: var\(--kapi-space-4\);/
    );
  });

  it("density gana sobre el contexto: compact y relaxed con nombre", () => {
    expect(regla("  .kapi-stackx.kapi-stackx--compact")).toContain("gap: var(--kapi-space-3);");
    expect(regla("  .kapi-stackx.kapi-stackx--relaxed")).toContain("gap: var(--kapi-space-10);");
    expect(regla("  .kapi-clusterx.kapi-clusterx--compact")).toContain("gap: var(--kapi-space-2);");
    expect(regla("  .kapi-gridx.kapi-gridx--relaxed")).toContain("--kapi-gridx-gap: var(--kapi-space-10);");
  });

  it("density llega como clase; sin density ni gap no hay estilo de gap inline", () => {
    renderKapi(
      <>
        <KapiStack data-testid="s" density="compact" />
        <KapiCluster data-testid="c" density="relaxed" />
        <KapiGrid data-testid="g" density="compact" />
        <KapiGrid data-testid="gc" density="relaxed" columns={12} />
        <KapiStack data-testid="n" />
      </>
    );
    expect(screen.getByTestId("s")).toHaveClass("kapi-stackx", "kapi-stackx--compact");
    expect(screen.getByTestId("c")).toHaveClass("kapi-clusterx", "kapi-clusterx--relaxed");
    expect(screen.getByTestId("g")).toHaveClass("kapi-gridx", "kapi-gridx--compact");
    expect(screen.getByTestId("gc")).toHaveClass("kapi-gridx--span", "kapi-gridx--relaxed");
    expect(screen.getByTestId("n").style.gap).toBe("");
  });

  it("el gap numérico sigue andando (en desuso) y gana sobre el contexto", () => {
    renderKapi(<KapiStack data-testid="s" gap={10} density="relaxed" />);
    expect(screen.getByTestId("s").style.gap).toBe("10px");
  });
});

describe("2.2: density none, dos renglones de un mismo dato", () => {
  it("pega la pila, la fila y la grilla", () => {
    // The stack goes through `--kapi-stackx-gap` (2.29.1): the end marker of `fill` reads it.
    expect(regla("  .kapi-stackx.kapi-stackx--none")).toContain("--kapi-stackx-gap: 0px;");
    expect(regla("  .kapi-clusterx.kapi-clusterx--none")).toContain("gap: 0;");
    expect(regla("  .kapi-gridx.kapi-gridx--none")).toContain("--kapi-gridx-gap: 0px;");
  });

  it("llega como clase", () => {
    renderKapi(<KapiStack data-testid="s" density="none" />);
    expect(screen.getByTestId("s")).toHaveClass("kapi-stackx--none");
    expect(screen.getByTestId("s").style.gap).toBe("");
  });
});
