import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiList } from "./KapiList";

const CSS = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiList.css"), "utf8");

describe("KapiList (DOM)", () => {
  it("es un <ul> sin viñetas; sin divided no lleva líneas", () => {
    renderKapi(
      <KapiList aria-label="Materias">
        <li>Álgebra</li>
        <li>Física</li>
      </KapiList>
    );
    const list = screen.getByRole("list", { name: "Materias" });
    expect(list.tagName).toBe("UL");
    expect(list.className).toBe("kapi-list");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it('divided separa las filas; as="ol" dibuja una lista ordenada', () => {
    renderKapi(
      <KapiList as="ol" divided className="mia" aria-label="Pasos">
        <li>Uno</li>
      </KapiList>
    );
    const list = screen.getByRole("list", { name: "Pasos" });
    expect(list.tagName).toBe("OL");
    expect(list.classList.contains("kapi-list--divided")).toBe(true);
    expect(list.classList.contains("mia")).toBe(true);
  });

  it("sin violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiList divided aria-label="Materias">
        <li>Álgebra</li>
      </KapiList>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiList (CSS)", () => {
  it("saca viñetas y relleno, y divided traza la línea con el token de borde", () => {
    expect(CSS).toMatch(/\.kapi-list\s*\{[^}]*list-style:\s*none/);
    expect(CSS).toMatch(
      /\.kapi-list--divided > li \+ li\s*\{[^}]*border-top:\s*1px solid var\(--kapi-border\)/
    );
    expect(CSS).toMatch(/\.kapi-list--divided > li\s*\{[^}]*padding-block:\s*var\(--kapi-space-/);
  });

  it("marker pone viñeta o número con su sangría; por defecto ninguno", () => {
    const { rerender } = renderKapi(
      <KapiList data-testid="l">
        <li>a</li>
      </KapiList>
    );
    expect(screen.getByTestId("l").className).toBe("kapi-list");
    rerender(
      <KapiList data-testid="l" marker="disc">
        <li>a</li>
      </KapiList>
    );
    expect(screen.getByTestId("l")).toHaveClass("kapi-list--disc");
    expect(CSS).toMatch(/\.kapi-list\.kapi-list--disc\s*\{[^}]*list-style:\s*disc/);
  });
});

describe("KapiList density", () => {
  it("relaxed da filas de 12px arriba y abajo; sólo con divided", () => {
    renderKapi(
      <>
        <KapiList divided density="relaxed" aria-label="Personas">
          <li>Ana</li>
        </KapiList>
        <KapiList density="relaxed" aria-label="Sin líneas">
          <li>Beto</li>
        </KapiList>
      </>
    );
    expect(screen.getByRole("list", { name: "Personas" })).toHaveClass(
      "kapi-list--divided",
      "kapi-list--relaxed"
    );
    expect(screen.getByRole("list", { name: "Sin líneas" })).not.toHaveClass("kapi-list--relaxed");
    const css = readFileSync(join(import.meta.dirname, "KapiList.css"), "utf8");
    expect(css).toMatch(
      /\.kapi-list--divided\.kapi-list--relaxed > li \{\s*padding-block: var\(--kapi-space-6\);/
    );
  });
});
