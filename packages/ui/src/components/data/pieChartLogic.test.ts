import { describe, expect, it } from "vitest";
import {
  PIE_OTHER_ID,
  formatPieShare,
  groupPieSlices,
  pieAngles,
  pieArcPath,
  piePercentages,
  pieValue,
  seriesColor
} from "./pieChartLogic";

const sum = (xs: readonly number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 1000) / 1000;

describe("pieValue", () => {
  it("lee un negativo, un NaN o un infinito como cero: una torta no tiene porciones negativas", () => {
    expect(pieValue(-5)).toBe(0);
    expect(pieValue(Number.NaN)).toBe(0);
    expect(pieValue(Number.POSITIVE_INFINITY)).toBe(0);
    expect(pieValue(12.5)).toBe(12.5);
  });
});

describe("piePercentages", () => {
  it("suma exactamente 100 aunque cada parte redondee distinto", () => {
    const pcts = piePercentages([1, 1, 1]);
    expect(sum(pcts)).toBe(100);
    // Resto mayor y, con restos iguales, gana la primera: el orden de entrada decide el empate.
    expect(pcts).toEqual([33.4, 33.3, 33.3]);
  });

  it("respeta los decimales pedidos", () => {
    expect(piePercentages([1, 2], 0)).toEqual([33, 67]);
    expect(piePercentages([1, 1, 1], 2)).toEqual([33.34, 33.33, 33.33]);
  });

  it("deja en cero una porción en cero: el resto nunca se le reparte", () => {
    const pcts = piePercentages([0, 2, 1, 0]);
    expect(pcts[0]).toBe(0);
    expect(pcts[3]).toBe(0);
    expect(sum(pcts)).toBe(100);
  });

  it("ignora negativos y no finitos, como si fueran cero", () => {
    expect(piePercentages([-10, 50, Number.NaN, 50])).toEqual([0, 50, 0, 50]);
  });

  it("devuelve todo en cero sin datos o con el total en cero, en vez de dividir por cero", () => {
    expect(piePercentages([])).toEqual([]);
    expect(piePercentages([0, 0])).toEqual([0, 0]);
  });

  it("es estable: los mismos datos dan siempre el mismo reparto", () => {
    const data = [12, 7, 7, 3, 1];
    expect(piePercentages(data)).toEqual(piePercentages([...data]));
    expect(sum(piePercentages(data))).toBe(100);
  });
});

describe("pieAngles", () => {
  it("arranca arriba y avanza en fracciones de vuelta, proporcional al valor", () => {
    expect(pieAngles([1, 3])).toEqual([
      { start: 0, end: 0.25 },
      { start: 0.25, end: 1 }
    ]);
  });

  it("una porción en cero ocupa un ángulo nulo y no corre a las demás", () => {
    expect(pieAngles([1, 0, 1])).toEqual([
      { start: 0, end: 0.5 },
      { start: 0.5, end: 0.5 },
      { start: 0.5, end: 1 }
    ]);
  });

  it("con el total en cero no hay ángulos que repartir", () => {
    expect(pieAngles([0, 0])).toEqual([
      { start: 0, end: 0 },
      { start: 0, end: 0 }
    ]);
  });
});

describe("pieArcPath", () => {
  it("dibuja una porción de torta desde el centro, en el lienzo de 0 a 100", () => {
    expect(pieArcPath(0, 0.25)).toBe("M50 50 L50 0 A50 50 0 0 1 100 50 Z");
  });

  it("marca el arco grande cuando la porción pasa de media vuelta", () => {
    expect(pieArcPath(0, 0.75)).toBe("M50 50 L50 0 A50 50 0 1 1 0 50 Z");
  });

  it("dibuja un anillo con el radio interno", () => {
    expect(pieArcPath(0, 0.25, 30)).toBe("M50 0 A50 50 0 0 1 100 50 L80 50 A30 30 0 0 0 50 20 Z");
  });

  it("una vuelta entera es un círculo, porque un arco de 360° no se puede dibujar", () => {
    expect(pieArcPath(0, 1)).toBe("M50 0 A50 50 0 1 1 50 100 A50 50 0 1 1 50 0 Z");
    expect(pieArcPath(0, 1, 30)).toBe(
      "M50 0 A50 50 0 1 1 50 100 A50 50 0 1 1 50 0 Z M50 20 A30 30 0 1 0 50 80 A30 30 0 1 0 50 20 Z"
    );
  });

  it("una porción vacía no dibuja nada", () => {
    expect(pieArcPath(0.5, 0.5)).toBe("");
  });
});

describe("groupPieSlices", () => {
  const data = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `s${i}`, label: `S${i}`, value: i + 1 }));

  it("con ocho porciones o menos, cada una toma su slot en orden", () => {
    const out = groupPieSlices(data(3), "Otros");
    expect(out.map((s) => s.slot)).toEqual([0, 1, 2]);
    expect(out.map((s) => s.label)).toEqual(["S0", "S1", "S2"]);
  });

  it("de la novena en adelante se suman en «Otros», porque la paleta no tiene slot 9", () => {
    const out = groupPieSlices(data(11), "Otros");
    expect(out).toHaveLength(9);
    expect(out.slice(0, 8).map((s) => s.slot)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(out[8]).toEqual({ id: PIE_OTHER_ID, label: "Otros", value: 9 + 10 + 11, slot: 8 });
  });

  it("sanea los valores antes de sumar", () => {
    const out = groupPieSlices([{ id: "a", label: "A", value: -3 }], "Otros");
    expect(out[0]!.value).toBe(0);
  });
});

describe("seriesColor", () => {
  it("el índice N (desde cero) es el token --kapi-series-(N+1)", () => {
    expect(seriesColor(0)).toBe("var(--kapi-series-1)");
    expect(seriesColor(7)).toBe("var(--kapi-series-8)");
  });

  it("fuera de los ocho slots es el neutro de «Otros», nunca un color inventado", () => {
    expect(seriesColor(8)).toBe("var(--kapi-muted)");
    expect(seriesColor(-1)).toBe("var(--kapi-muted)");
    expect(seriesColor(1.5)).toBe("var(--kapi-muted)");
  });
});

describe("formatPieShare", () => {
  it("escribe el porcentaje con la coma y los decimales del locale", () => {
    expect(formatPieShare(33.3, "es", 1).replace(/\s/g, " ")).toBe("33,3 %");
    expect(formatPieShare(50, "es", 1).replace(/\s/g, " ")).toBe("50,0 %");
    expect(formatPieShare(50, "en", 0)).toBe("50%");
  });
});
