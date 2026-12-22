import { describe, expect, it } from "vitest";
import { SEQ_STEPS, heatLegendRanges, heatMax, heatRowStats, heatStep } from "./heatmapLogic";

describe("heatStep", () => {
  it("parte el rango en tramos iguales, 1-based", () => {
    // Con 5 pasos y máximo 100: 20 cae en el 1, 21 en el 2, 100 en el 5.
    expect(heatStep(20, 100)).toBe(1);
    expect(heatStep(21, 100)).toBe(2);
    expect(heatStep(100, 100)).toBe(5);
  });

  it("manda el borde al tramo de arriba, así el máximo no se queda solo", () => {
    expect(heatStep(40, 100)).toBe(2);
    expect(heatStep(41, 100)).toBe(3);
  });

  it("un cero real es el paso 1, no 'sin dato'", () => {
    expect(heatStep(0, 100)).toBe(1);
  });

  it("devuelve 0 para 'sin dato', que el componente dibuja distinto de un cero", () => {
    expect(heatStep(Number.NaN, 100)).toBe(0);
    expect(heatStep(10, 0)).toBe(0);
    expect(heatStep(10, -5)).toBe(0);
  });

  it("recorta un valor que se pasa del máximo en vez de inventar un paso", () => {
    expect(heatStep(500, 100)).toBe(SEQ_STEPS);
  });

  it("respeta otra cantidad de pasos", () => {
    expect(heatStep(100, 100, 3)).toBe(3);
    expect(heatStep(34, 100, 3)).toBe(2);
  });
});

describe("heatMax", () => {
  it("es el mayor de toda la grilla", () => {
    expect(
      heatMax([
        [1, 9],
        [4, 7]
      ])
    ).toBe(9);
  });

  it("ignora los no finitos en vez de propagarlos", () => {
    expect(
      heatMax([
        [Number.NaN, 3],
        [Number.POSITIVE_INFINITY, 1]
      ])
    ).toBe(3);
  });

  it("una grilla vacía o en cero da 0", () => {
    expect(heatMax([])).toBe(0);
    expect(heatMax([[0, 0]])).toBe(0);
  });
});

describe("heatLegendRanges", () => {
  it("da un rango por paso, de menor a mayor y sin huecos", () => {
    const r = heatLegendRanges(100, 4);
    expect(r).toEqual([
      [0, 25],
      [25, 50],
      [50, 75],
      [75, 100]
    ]);
  });

  it("sin máximo no hay leyenda que dibujar", () => {
    expect(heatLegendRanges(0)).toEqual([]);
  });
});

describe("heatRowStats", () => {
  it("adds and averages the values of a row", () => {
    expect(heatRowStats([10, 50, 90], 3)).toEqual({ total: 150, count: 3, average: 50 });
  });

  it("does not count a missing or non finite cell as a zero", () => {
    expect(heatRowStats([10, Number.NaN], 3)).toEqual({ total: 10, count: 1, average: 10 });
    // A real zero is data: it counts.
    expect(heatRowStats([0, 20], 2)).toEqual({ total: 20, count: 2, average: 10 });
  });

  it("gives an empty row no average, and ignores cells past the columns", () => {
    expect(heatRowStats(undefined, 3)).toEqual({ total: 0, count: 0, average: null });
    expect(heatRowStats([1, 2, 3], 2)).toEqual({ total: 3, count: 2, average: 1.5 });
  });
});
