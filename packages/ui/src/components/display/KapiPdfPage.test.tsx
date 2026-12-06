import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPdfPage } from "./KapiPdfPage";

const CSS = readFileSync(join(import.meta.dirname, "KapiPdfPage.css"), "utf8");

describe("KapiPdfPage", () => {
  it("entrega el canvas y la capa de texto a pdf.js por sus refs", async () => {
    const canvas = createRef<HTMLCanvasElement>();
    const capa = createRef<HTMLDivElement>();
    const { container } = renderKapi(
      <KapiPdfPage data-testid="p" canvasRef={canvas} textLayerRef={capa} canvasLabel="Página 1 de 3" />
    );
    expect(canvas.current?.tagName).toBe("CANVAS");
    expect(canvas.current).toHaveClass("kapi-pdfpage__canvas");
    expect(canvas.current).toHaveAttribute("aria-label", "Página 1 de 3");
    expect(capa.current).toHaveClass("kapi-pdfpage__text");
    expect(screen.getByTestId("p")).toHaveClass("kapi-pdfpage");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("hidden oculta la página mientras no hay documento", () => {
    renderKapi(<KapiPdfPage data-testid="p" hidden />);
    expect(screen.getByTestId("p")).toHaveAttribute("hidden");
  });

  it("la capa de texto sigue el contrato de pdf.js: texto transparente y escala por variable", () => {
    expect(CSS).toMatch(/\.kapi-pdfpage__text :is\(span, br\) \{[^}]*color: transparent;/);
    expect(CSS).toMatch(
      /--text-scale-factor: calc\(var\(--total-scale-factor, 1\) \* var\(--min-font-size\)\);/
    );
    expect(CSS).toMatch(/--scale-round-x: 1px;/);
    expect(CSS).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});
