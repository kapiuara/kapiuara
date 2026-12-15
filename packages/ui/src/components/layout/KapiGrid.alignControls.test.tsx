import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { KapiGrid } from "./KapiGrid";
import { KapiInput } from "../inputs/KapiInput";

/*
 * Una etiqueta que corta en dos renglones baja su control y lo desalinea de los vecinos de la misma
 * fila, porque cada celda de la grilla es independiente. `alignControls` reserva la misma altura de
 * etiqueta para todos los campos de la grilla. jsdom no aplica CSS: acá se prueba la clase que
 * escribe el componente y la regla que la usa, como en el resto de las primitivas de layout.
 */
const here = dirname(fileURLToPath(import.meta.url));

const campos = (
  <>
    <KapiInput label="ID de título" />
    <KapiInput label="Plazo de vencimiento de los certificados en días" />
  </>
);

describe("KapiGrid · alignControls", () => {
  it("no escribe nada sin pedirlo: la grilla de siempre no cambia", () => {
    const { container } = renderKapi(<KapiGrid min="sm">{campos}</KapiGrid>);
    expect(container.querySelector(".kapi-gridx")).not.toHaveClass("kapi-gridx--align-controls");
  });

  it("marca la grilla fluida (`min`) y la de columnas fijas (`cols`)", () => {
    const { container } = renderKapi(
      <>
        <KapiGrid min="sm" alignControls>
          {campos}
        </KapiGrid>
        <KapiGrid cols={2} alignControls>
          {campos}
        </KapiGrid>
      </>
    );
    expect(container.querySelectorAll(".kapi-gridx--align-controls")).toHaveLength(2);
  });

  it("marca también la grilla de `columns` + KapiCol, que es otro camino de render", () => {
    const { container } = renderKapi(
      <KapiGrid columns={12} alignControls>
        {campos}
      </KapiGrid>
    );
    const grid = container.querySelector(".kapi-gridx");
    expect(grid).toHaveClass("kapi-gridx--span", "kapi-gridx--align-controls");
  });

  it("la regla reserva renglones de la PROPIA etiqueta, y cuántos se puede cambiar", () => {
    const css = readFileSync(join(here, "layout-primitives.css"), "utf8");
    const rule = parseRules(css).find((r) => r.selector.includes("kapi-gridx--align-controls"));
    expect(rule?.selector).toContain(".kapi-field > label");
    const alto = rule?.props.get("min-block-size")?.value ?? "";
    // `1lh` y no un alto escrito a mano: si cambia la tipografía de la etiqueta, la reserva la sigue.
    expect(alto).toContain("1lh");
    expect(alto).toContain("--kapi-grid-label-lines");
    expect(alto).toContain("2");
  });
});
