import { describe, expect, it } from "vitest";
import {
  DIRECT_LABEL_MAX_BARS,
  barHeight,
  barScale,
  barTickLabel,
  barCategoryOrder,
  barDivergingExtent,
  barDivergingPosition,
  barDivergingScale,
  barDivergingSegments,
  barDivergingSize,
  barDivergingSplit,
  barSeriesTotals,
  barStackTotals,
  barValueLabelPredicate
} from "./barChartLogic";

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

describe("barValueLabelPredicate", () => {
  it("escribe todas cuando son pocas: seis números se leen de un vistazo", () => {
    const pocas = barValueLabelPredicate([1, 2, 3, 4, 5, 6]);
    expect([0, 1, 2, 3, 4, 5].every(pocas)).toBe(true);
  });

  it("pasando el techo escribe SÓLO la más alta, que es la que cuenta la historia", () => {
    // Siete barras: una etiqueta al lado de cada marca es ruido y no se lee.
    const muchas = barValueLabelPredicate([10, 90, 20, 30, 40, 50, 60]);
    expect(muchas(1)).toBe(true);
    expect([0, 2, 3, 4, 5, 6].some(muchas)).toBe(false);
  });

  it("con empate gana la primera, así no depende del orden de recorrido", () => {
    const empate = barValueLabelPredicate([5, 90, 90, 1, 2, 3, 4]);
    expect(empate(1)).toBe(true);
    expect(empate(2)).toBe(false);
  });

  it("`all` y `none` mandan sobre el conteo", () => {
    const muchas = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(muchas.every((_, i) => barValueLabelPredicate(muchas, "all")(i))).toBe(true);
    expect(muchas.some((_, i) => barValueLabelPredicate(muchas, "none")(i))).toBe(false);
  });

  it("`max` escribe sólo la más alta aunque sean pocas", () => {
    const max = barValueLabelPredicate([1, 2, 3], "max");
    expect(max(2)).toBe(true);
    expect(max(0)).toBe(false);
  });

  it("con algún valor finito elige entre ésos, aunque el resto sea NaN", () => {
    const rotas = [Number.NaN, Number.NaN, Number.NaN, 0, 0, 0, 0];
    expect(rotas.some((_, i) => barValueLabelPredicate(rotas)(i))).toBe(true);
  });

  it("sin ningún valor finito no escribe ninguna, en vez de elegir un NaN", () => {
    const todas = Array.from({ length: 7 }, () => Number.NaN);
    expect(todas.some((_, i) => barValueLabelPredicate(todas)(i))).toBe(false);
  });

  it("el techo es seis y está exportado para que el componente no lo repita", () => {
    expect(DIRECT_LABEL_MAX_BARS).toBe(6);
  });
});

describe("barStackTotals", () => {
  it("suma por categoría: apilado el eje llega a la suma, no al valor suelto", () => {
    // Si el techo fuera 30 (el mayor suelto), la pila de 40 se saldría del plot.
    expect(
      barStackTotals(
        [
          [10, 5],
          [30, 15]
        ],
        2
      )
    ).toEqual([40, 20]);
  });

  it("completa con cero la serie corta, en vez de desalinear las categorías", () => {
    expect(barStackTotals([[10], [5, 7]], 2)).toEqual([15, 7]);
  });

  it("no deja que un negativo reste de la pila: acá el piso es cero", () => {
    expect(barStackTotals([[10], [-50]], 1)).toEqual([10]);
  });

  it("ignora los no finitos en vez de propagar NaN al eje", () => {
    expect(barStackTotals([[Number.NaN, 5]], 2)).toEqual([0, 5]);
  });

  it("sin categorías no inventa totales", () => {
    expect(barStackTotals([[1, 2]], 0)).toEqual([]);
  });
});

describe("barCategoryOrder", () => {
  it("de mayor a menor compara por el TOTAL de la categoría, no por una serie", () => {
    // Categoría 0 suma 15, la 1 suma 40, la 2 suma 20.
    expect(
      barCategoryOrder(
        [
          [10, 30, 5],
          [5, 10, 15]
        ],
        3,
        "desc"
      )
    ).toEqual([1, 2, 0]);
  });

  it("de menor a mayor es el mismo criterio al revés", () => {
    expect(
      barCategoryOrder(
        [
          [10, 30, 5],
          [5, 10, 15]
        ],
        3,
        "asc"
      )
    ).toEqual([0, 2, 1]);
  });

  it("por defecto no toca el orden: un eje de meses reordenado pierde la información", () => {
    expect(barCategoryOrder([[3, 1, 2]], 3)).toEqual([0, 1, 2]);
  });

  it("con totales iguales gana el que venía primero, así el orden es estable", () => {
    expect(barCategoryOrder([[5, 5, 5]], 3, "desc")).toEqual([0, 1, 2]);
  });

  it("sin categorías no inventa índices", () => {
    expect(barCategoryOrder([[1]], 0, "desc")).toEqual([]);
  });
});

describe("barDivergingSplit", () => {
  const LIKERT = ["md", "d", "n", "a", "ma"];

  it("splits an odd scale by position: halves to each side and the middle one neutral", () => {
    expect(barDivergingSplit(LIKERT, true)).toEqual({ negative: [0, 1], neutral: [2], positive: [3, 4] });
  });

  it("an even scale has no neutral", () => {
    expect(barDivergingSplit(["d", "pd", "pa", "a"], true)).toEqual({
      negative: [0, 1],
      neutral: [],
      positive: [2, 3]
    });
  });

  it("named neutral series leave the rest split in halves, in order", () => {
    expect(barDivergingSplit(["d", "pd", "pa", "a", "ns"], { neutral: ["ns"] })).toEqual({
      negative: [0, 1],
      neutral: [4],
      positive: [2, 3]
    });
    // An odd rest gives the extra series to the positive side.
    expect(barDivergingSplit(LIKERT, { neutral: [] })).toEqual({
      negative: [0, 1],
      neutral: [],
      positive: [2, 3, 4]
    });
  });

  it("an object without `neutral` reads like `true`", () => {
    expect(barDivergingSplit(LIKERT, {})).toEqual(barDivergingSplit(LIKERT, true));
  });
});

describe("barDivergingSegments", () => {
  const SPLIT = { negative: [0, 1], neutral: [2], positive: [3, 4] };

  it("lays out a Likert row from the center: negatives to the start, positives to the end, neutral half and half", () => {
    expect(barDivergingSegments([10, 20, 20, 30, 20], SPLIT)).toEqual([
      { series: 0, start: -40, size: 10 },
      { series: 1, start: -30, size: 20 },
      { series: 2, start: -10, size: 20 },
      { series: 3, start: 10, size: 30 },
      { series: 4, start: 40, size: 20 }
    ]);
  });

  it("without a neutral both sides touch the center", () => {
    expect(
      barDivergingSegments([5, 15, 25, 10], { negative: [0, 1], neutral: [], positive: [2, 3] })
    ).toEqual([
      { series: 0, start: -20, size: 5 },
      { series: 1, start: -15, size: 15 },
      { series: 2, start: 0, size: 25 },
      { series: 3, start: 25, size: 10 }
    ]);
  });

  it("reads a missing, negative or non finite value as zero, like the rest of the chart", () => {
    expect(barDivergingSegments([-5, NaN, 10], { negative: [0], neutral: [1], positive: [2, 3] })).toEqual([
      { series: 0, start: 0, size: 0 },
      { series: 1, start: 0, size: 0 },
      { series: 2, start: 0, size: 10 },
      { series: 3, start: 10, size: 0 }
    ]);
  });
});

describe("barDivergingScale", () => {
  const SPLIT = { negative: [0, 1], neutral: [2], positive: [3, 4] };
  // Series by series, two categories: [10, 20, 20, 30, 20] and [0, 10, 0, 50, 10].
  const ROWS = [
    [10, 0],
    [20, 10],
    [20, 0],
    [30, 50],
    [20, 10]
  ];

  it("takes the largest extent of each side over ALL categories", () => {
    expect(barDivergingExtent(ROWS, 2, SPLIT)).toEqual({ negative: 40, positive: 60 });
  });

  it("rounds each side to the same step, so one scale serves every row", () => {
    expect(barDivergingScale({ negative: 40, positive: 60 }, 4)).toEqual({
      negativeMax: 40,
      positiveMax: 60,
      ticks: [-40, -20, 0, 20, 40, 60],
      center: 40
    });
    // 45 does not land on the step of 20: the start side rounds up to it.
    expect(barDivergingScale({ negative: 45, positive: 55 }, 4)).toMatchObject({
      negativeMax: 60,
      positiveMax: 60,
      center: 50
    });
  });

  it("still draws an axis without data, and never a negative zero", () => {
    const scale = barDivergingScale({ negative: 0, positive: 0 });
    expect(scale).toEqual({ negativeMax: 0, positiveMax: 1, ticks: [0, 1], center: 0 });
    expect(Object.is(scale.ticks[0], 0)).toBe(true);
  });

  it("places a distance from the center as a percentage of the whole axis", () => {
    const scale = barDivergingScale({ negative: 40, positive: 60 }, 4);
    expect(barDivergingPosition(-40, scale)).toBe(0);
    expect(barDivergingPosition(0, scale)).toBe(40);
    expect(barDivergingPosition(60, scale)).toBe(100);
    expect(barDivergingSize(30, scale)).toBe(30);
    // Clamped, like `barHeight`.
    expect(barDivergingPosition(-999, scale)).toBe(0);
    expect(barDivergingSize(999, scale)).toBe(100);
  });
});

describe("barSeriesTotals", () => {
  it("adds each series over its categories, ignoring what is not a positive finite number", () => {
    expect(
      barSeriesTotals([
        [128, 97, 80],
        [10, -5, Number.NaN, 20]
      ])
    ).toEqual([305, 30]);
    expect(barSeriesTotals([])).toEqual([]);
  });
});
