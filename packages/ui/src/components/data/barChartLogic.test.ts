import { describe, expect, it } from "vitest";
import { barHeight, barScale, barTickLabel } from "./barChartLogic";

describe("barScale", () => {
  it("redondea el techo hacia arriba en vez de usar el máximo crudo", () => {
    // 47 con 4 pasos pide ~11,75 por paso; el paso redondo que lo cubre es 20, así que el techo
    // es 60. Un eje que termina en 47 pone una etiqueta que nadie eligió.
    const { max, ticks } = barScale([12, 47, 30]);
    expect(max).toBe(60);
    expect(ticks).toEqual([0, 20, 40, 60]);
  });

  it("siempre arranca en cero, porque una barra que no arranca en cero miente", () => {
    expect(barScale([100, 102, 104]).ticks[0]).toBe(0);
  });

  it("respeta la cantidad de pasos pedida", () => {
    expect(barScale([10], 2).ticks.length).toBeLessThanOrEqual(3);
    expect(barScale([10], 5).ticks.length).toBeLessThanOrEqual(6);
  });

  it("dibuja un eje incluso sin datos o con todo en cero", () => {
    expect(barScale([])).toEqual({ max: 1, ticks: [0, 1] });
    expect(barScale([0, 0])).toEqual({ max: 1, ticks: [0, 1] });
  });

  it("no acumula error de punto flotante en los pasos decimales", () => {
    // Sumar 0,1 diez veces no cae en 1: los pasos se calculan por índice.
    const { ticks } = barScale([0.5], 5);
    for (const tick of ticks) expect(tick).toBe(Number(tick.toPrecision(12)));
    expect(ticks).toContain(0);
  });

  it("ignora NaN e infinitos en vez de propagarlos al eje", () => {
    const { max } = barScale([10, Number.NaN, Number.POSITIVE_INFINITY]);
    expect(Number.isFinite(max)).toBe(true);
    expect(max).toBeGreaterThanOrEqual(10);
  });

  it("no le da dirección propia a los negativos: el piso es cero", () => {
    expect(barScale([-50, 10]).ticks[0]).toBe(0);
  });

  it("no se cuelga con valores en los extremos del rango de los doubles", () => {
    // Con MAX_VALUE el techo redondeado desborda a Infinity y el `for` de los pasos no terminaba
    // nunca: colgaba la pestaña. Con MIN_VALUE el paso cae a 0 y pasa lo mismo.
    for (const extremo of [Number.MAX_VALUE, Number.MIN_VALUE, 1e308]) {
      const { max, ticks } = barScale([extremo]);
      expect(Number.isFinite(max)).toBe(true);
      expect(ticks.length).toBeGreaterThan(0);
      expect(ticks.length).toBeLessThan(100);
    }
  });
});

describe("barHeight", () => {
  it("es el porcentaje del techo", () => {
    expect(barHeight(30, 60)).toBe(50);
    expect(barHeight(60, 60)).toBe(100);
    expect(barHeight(0, 60)).toBe(0);
  });

  it("recorta: ninguna barra se sale de su caja", () => {
    expect(barHeight(120, 60)).toBe(100);
    expect(barHeight(-20, 60)).toBe(0);
  });

  it("no divide por cero", () => {
    expect(barHeight(10, 0)).toBe(0);
    expect(barHeight(10, -5)).toBe(0);
  });

  it("trata un valor no finito como cero en vez de romper el alto", () => {
    expect(barHeight(Number.NaN, 60)).toBe(0);
  });
});

describe("barTickLabel", () => {
  it("deja los números chicos como están", () => {
    expect(barTickLabel(0)).toBe("0");
    expect(barTickLabel(60)).toBe("60");
  });

  it("abrevia miles y millones, que si no empujan el plot de costado", () => {
    expect(barTickLabel(1000)).toBe("1 k");
    expect(barTickLabel(1200)).toBe("1,2 k");
    expect(barTickLabel(3_400_000)).toBe("3,4 M");
  });

  it("escribe la coma decimal, como el resto de la UI", () => {
    expect(barTickLabel(2.5)).toBe("2,5");
  });
});
