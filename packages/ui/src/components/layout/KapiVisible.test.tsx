import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRef } from "react";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { DEFAULT_BREAKPOINTS } from "./gridSpanLogic";
import { KapiVisible } from "./KapiVisible";

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiVisible.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

describe("KapiVisible", () => {
  it("dibuja un div con las clases de from y below; atributos, className y ref van al envoltorio", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiVisible from="sm" below="lg" className="extra" data-testid="v" ref={ref}>
        Buscar
      </KapiVisible>
    );
    const v = screen.getByTestId("v");
    expect(v.tagName).toBe("DIV");
    expect(v).toHaveClass("kapi-visible", "kapi-visible--from-sm", "kapi-visible--below-lg", "extra");
    expect(v).toHaveTextContent("Buscar");
    expect(ref.current).toBe(v);
  });

  it("sin from ni below sólo lleva la clase base; as='span' cambia el elemento", () => {
    renderKapi(
      <KapiVisible as="span" data-testid="v">
        x
      </KapiVisible>
    );
    const v = screen.getByTestId("v");
    expect(v.tagName).toBe("SPAN");
    expect(v.className).toBe("kapi-visible");
  });

  it("el CSS usa los umbrales de DEFAULT_BREAKPOINTS: from oculta por debajo, below desde el umbral", () => {
    expect(css).toMatch(/\.kapi \.kapi-visible\s*\{\s*display:\s*contents/);
    for (const bp of ["sm", "md", "lg", "xl", "xxl"] as const) {
      const px = DEFAULT_BREAKPOINTS[bp];
      expect(css).toMatch(
        new RegExp(
          `@media \\(max-width: ${px - 1}\\.98px\\)\\s*\\{\\s*\\.kapi \\.kapi-visible--from-${bp}\\s*\\{\\s*display:\\s*none`
        )
      );
      expect(css).toMatch(
        new RegExp(
          `@media \\(min-width: ${px}px\\)\\s*\\{\\s*\\.kapi \\.kapi-visible--below-${bp}\\s*\\{\\s*display:\\s*none`
        )
      );
    }
  });
});
