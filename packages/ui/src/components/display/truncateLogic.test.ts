import { describe, expect, it } from "vitest";
import { isTruncated } from "./truncateLogic";

describe("isTruncated", () => {
  it("es true sólo cuando el contenido no entra", () => {
    expect(isTruncated(300, 120)).toBe(true);
    expect(isTruncated(120, 120)).toBe(false);
    expect(isTruncated(80, 120)).toBe(false);
  });

  // `scrollWidth` y `clientWidth` llegan redondeados, así que un píxel de diferencia puede ser sólo
  // redondeo: sin la tolerancia el tooltip aparecería sobre textos que se leen completos.
  it("un píxel de diferencia no cuenta como truncado", () => {
    expect(isTruncated(121, 120)).toBe(false);
    expect(isTruncated(122, 120)).toBe(true);
  });

  it("un contenedor de ancho cero no inventa truncado con contenido vacío", () => {
    expect(isTruncated(0, 0)).toBe(false);
  });
});
