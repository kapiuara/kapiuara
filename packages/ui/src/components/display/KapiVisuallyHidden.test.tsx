import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiVisuallyHidden } from "./KapiVisuallyHidden";

describe("KapiVisuallyHidden", () => {
  /*
   * Lo importante es que NO se esconda del árbol de accesibilidad: con `display:none` o
   * `visibility:hidden` el texto deja de existir para el lector, que es justo lo contrario.
   */
  it("sigue siendo legible para un lector de pantalla", () => {
    const { getByText } = renderKapi(<KapiVisuallyHidden>Cargando</KapiVisuallyHidden>);
    const el = getByText("Cargando");
    expect(el).toHaveClass("kapi-sr-only");
    expect(el).not.toHaveAttribute("aria-hidden");
    expect(el).toBeVisible();
  });

  it("conserva la clase que le pasen", () => {
    const { getByText } = renderKapi(<KapiVisuallyHidden className="propia">Unidad</KapiVisuallyHidden>);
    expect(getByText("Unidad")).toHaveClass("kapi-sr-only", "propia");
  });

  it("pasa el resto de los atributos", () => {
    const { getByText } = renderKapi(<KapiVisuallyHidden id="x">Hola</KapiVisuallyHidden>);
    expect(getByText("Hola")).toHaveAttribute("id", "x");
  });
});
