import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KAPI_FLOW_NODE_SIZE, KapiFlowEdgeLabel, KapiFlowFrame, KapiFlowNode } from "./KapiFlow";

const CSS = readFileSync(join(import.meta.dirname, "KapiFlow.css"), "utf8");

describe("KapiFlowFrame", () => {
  it("es el marco con su alto; surface cambia el fondo", () => {
    const { rerender } = renderKapi(<KapiFlowFrame data-testid="f" />);
    expect(screen.getByTestId("f")).toHaveClass("kapi-flow");
    expect(screen.getByTestId("f").style.getPropertyValue("--kapi-flow-h")).toBe("");
    rerender(<KapiFlowFrame data-testid="f" height={460} surface="surface" />);
    expect(screen.getByTestId("f")).toHaveClass("kapi-flow--surface");
    expect(screen.getByTestId("f").style.getPropertyValue("--kapi-flow-h")).toBe("460px");
  });

  it("viste a React Flow por sus variables y clases públicas, sólo con tokens", () => {
    expect(CSS).toMatch(/--xy-background-color: var\(--kapi-flow-bg\)/);
    expect(CSS).toMatch(
      /\.kapi-flow \.react-flow__edge-path \{[^}]*stroke: var\(--kapi-flow-edge-color, var\(--kapi-muted\)\)/
    );
    expect(CSS).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});

describe("KapiFlowNode", () => {
  it("dibuja título, subtítulo, ícono y aside; tono, franja, borde, elegido y apagado por clase", async () => {
    const { container } = renderKapi(
      <KapiFlowNode
        data-testid="n"
        title="Firmada"
        subtitle="12/03/2026"
        icon={<svg />}
        aside="x2"
        tone="success"
        stripe="start"
        outline="warning"
        selected
        dim="soft"
        width={176}
      />
    );
    const nodo = screen.getByTestId("n");
    expect(nodo).toHaveClass(
      "kapi-flownode",
      "kapi-flownode--success",
      "kapi-flownode--stripe-start",
      "kapi-flownode--outline-warning",
      "kapi-flownode--selected",
      "kapi-flownode--dim-soft"
    );
    expect(nodo.style.getPropertyValue("--kapi-flownode-w")).toBe("176px");
    expect(screen.getByText("Firmada")).toHaveClass("kapi-flownode__title");
    expect(screen.getByText("12/03/2026")).toHaveClass("kapi-flownode__sub");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("por defecto: franja arriba, sin tono ni estado", () => {
    renderKapi(<KapiFlowNode data-testid="n" title="Borrador" />);
    expect(screen.getByTestId("n").className).toBe("kapi-flownode kapi-flownode--stripe-top");
  });
});

describe("KapiFlowEdgeLabel", () => {
  it("la capa de etiquetas de React Flow va sobre los nodos quietos", () => {
    expect(CSS).toMatch(/\.kapi-flow \.react-flow__edgelabel-renderer \{\s*z-index: 1;/);
  });

  it("se centra en la coordenada de la arista sin estilos de la app, con el borde del tono", () => {
    renderKapi(
      <KapiFlowEdgeLabel x={120} y={40} offsetY={-10} tone="primary" dim>
        Firmar
      </KapiFlowEdgeLabel>
    );
    const etiqueta = screen.getByText("Firmar");
    expect(etiqueta).toHaveClass(
      "nodrag",
      "nopan",
      "kapi-flowlabel",
      "kapi-flow-edge--primary",
      "kapi-flowlabel--dim"
    );
    expect(etiqueta.style.transform).toBe("translate(-50%, -50%) translate(120px, 30px)");
  });
});

describe("apagado sin perder contraste", () => {
  // El gate a11y de Chromium midió 4.39:1 en el título y 2.94:1 en el subtítulo de un nodo
  // `dim="soft"`: la opacidad bajaba el texto. Se apaga el dibujo (franja, borde, ícono) y no la
  // opacidad; el contraste real se mide en Chromium, acá se fija que no vuelva una opacidad.
  const regla = (selector: string): string =>
    new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{[^}]*\\}`).exec(CSS)?.[0] ?? "";

  it("dim soft y strong no tocan la opacidad del nodo ni de la etiqueta", () => {
    for (const bloque of CSS.match(/[^}]*(?:--dim-soft|--dim-strong|flowlabel--dim)[^{]*\{[^}]*\}/g) ?? []) {
      expect(bloque).not.toMatch(/opacity/);
    }
    expect(regla(".kapi .kapi-flownode--dim-soft,\n.kapi .kapi-flownode--dim-strong")).toMatch(
      /--kapi-flownode-stripe: color-mix/
    );
    expect(regla(".kapi .kapi-flownode--dim-strong .kapi-flownode__title")).toMatch(
      /color: var\(--kapi-muted\)/
    );
  });

  it("la franja lee la variable del apagado", () => {
    expect(CSS).toMatch(
      /border-top: 4px var\(--kapi-flownode-border-style, solid\)\s+var\(--kapi-flownode-stripe,/
    );
  });
});

describe("KapiFlowNode size", () => {
  it("un tamaño con nombre pone los píxeles de KAPI_FLOW_NODE_SIZE; width/height ganan", () => {
    renderKapi(
      <>
        <KapiFlowNode data-testid="md" size="md" title="Borrador" />
        <KapiFlowNode data-testid="ancho" size="md" width={200} title="Otro" />
        <KapiFlowNode data-testid="libre" title="Libre" />
      </>
    );
    const md = screen.getByTestId("md");
    expect(md.style.getPropertyValue("--kapi-flownode-w")).toBe(`${KAPI_FLOW_NODE_SIZE.md.width}px`);
    expect(md.style.getPropertyValue("--kapi-flownode-h")).toBe("66px");
    expect(screen.getByTestId("ancho").style.getPropertyValue("--kapi-flownode-w")).toBe("200px");
    expect(screen.getByTestId("libre").style.getPropertyValue("--kapi-flownode-w")).toBe("");
  });
});
