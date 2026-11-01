import { describe, expect, it } from "vitest";
import { areaPath, lineEndpoint, linePath, linePoints, svgY } from "./lineChartLogic";

describe("linePoints", () => {
  it("reparte los puntos de borde a borde", () => {
    const p = linePoints([0, 50, 100], 100);
    expect(p.map((q) => q.x)).toEqual([0, 50, 100]);
    expect(p.map((q) => q.y)).toEqual([0, 50, 100]);
  });

  it("manda un punto solo al medio: una línea de un punto es un punto, no un arranque", () => {
    expect(linePoints([42], 100)).toEqual([{ x: 50, y: 42, value: 42 }]);
  });

  it("completa con cero donde la serie es más corta que las categorías", () => {
    const p = linePoints([10], 100, 3);
    expect(p).toHaveLength(3);
    expect(p[1]!.value).toBe(0);
    expect(p[2]!.y).toBe(0);
  });

  it("recorta igual que las barras: nada se sale de la caja", () => {
    expect(linePoints([200, -50], 100).map((q) => q.y)).toEqual([100, 0]);
  });

  it("sin valores no inventa puntos", () => {
    expect(linePoints([], 100)).toEqual([]);
    expect(linePoints([1, 2], 100, 0)).toEqual([]);
  });
});

describe("svgY", () => {
  it("da vuelta el eje una sola vez: el cero del lector es el 100 del SVG", () => {
    expect(svgY(0)).toBe(100);
    expect(svgY(100)).toBe(0);
    expect(svgY(25)).toBe(75);
  });
});

describe("linePath", () => {
  it("arranca con M y sigue con L, en coordenadas de SVG", () => {
    expect(linePath(linePoints([0, 100], 100))).toBe("M0 100 L100 0");
  });

  it("sin puntos no devuelve un `d` roto, devuelve vacío", () => {
    expect(linePath([])).toBe("");
  });
});

describe("areaPath", () => {
  it("cierra contra la base, que es de donde se lee la magnitud", () => {
    const d = areaPath(linePoints([50, 100], 100));
    expect(d.startsWith("M0 50 L100 0")).toBe(true);
    expect(d.endsWith("L100 100 L0 100 Z")).toBe(true);
  });

  it("no dibuja un área de un punto: sería una raya sin superficie", () => {
    expect(areaPath(linePoints([42], 100))).toBe("");
    expect(areaPath([])).toBe("");
  });
});

describe("lineEndpoint", () => {
  it("es el último punto: ahí aterriza el ojo y ahí va el nombre de la serie", () => {
    expect(lineEndpoint(linePoints([1, 2, 3], 3))?.value).toBe(3);
  });

  it("sin puntos no hay dónde poner la etiqueta", () => {
    expect(lineEndpoint([])).toBeNull();
  });
});
