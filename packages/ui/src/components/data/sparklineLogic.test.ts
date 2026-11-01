import { describe, expect, it } from "vitest";
import { sparklineLabel, sparklineMax, sparklineTrend } from "./sparklineLogic";

const PARTS = {
  trend: "Tendencia",
  up: "sube",
  down: "baja",
  flat: "estable",
  from: "de",
  to: "a"
};
const fmt = (v: number) => String(v);

describe("sparklineTrend", () => {
  it("compara el primero con el último, no el máximo", () => {
    expect(sparklineTrend([1, 99, 2])).toBe("up");
    expect(sparklineTrend([5, 99, 1])).toBe("down");
  });

  it("sin dos datos no hay tendencia que contar", () => {
    expect(sparklineTrend([])).toBe("flat");
    expect(sparklineTrend([7])).toBe("flat");
  });

  it("ignora los no finitos en vez de dejarlos decidir", () => {
    expect(sparklineTrend([Number.NaN, 1, 5])).toBe("up");
  });

  it("iguales es estable, no sube", () => {
    expect(sparklineTrend([4, 9, 4])).toBe("flat");
  });
});

describe("sparklineMax", () => {
  it("es el máximo, sin redondear: un sparkline no tiene ticks que alinear", () => {
    // Redondear a 60 achataría la forma, que es lo único que un sparkline dice.
    expect(sparklineMax([12, 47, 30])).toBe(47);
  });

  it("sin datos o en cero sigue dando un eje con el que dividir", () => {
    expect(sparklineMax([])).toBe(1);
    expect(sparklineMax([0, 0])).toBe(1);
  });
});

describe("sparklineLabel", () => {
  it("arma la frase con dirección y extremos", () => {
    expect(sparklineLabel([820, 1380], PARTS, fmt)).toBe("Tendencia: sube, de 820 a 1380");
  });

  it("con un solo dato no inventa dirección", () => {
    expect(sparklineLabel([42], PARTS, fmt)).toBe("Tendencia: 42");
  });

  it("sin datos deja el rótulo solo, nunca vacío: un gráfico sin nombre no se anuncia", () => {
    expect(sparklineLabel([], PARTS, fmt)).toBe("Tendencia");
  });

  it("usa el formateador que le den, así el número se lee como en el resto de la UI", () => {
    const miles = (v: number) => (v >= 1000 ? `${v / 1000} mil` : String(v));
    expect(sparklineLabel([1000, 2000], PARTS, miles)).toContain("1 mil");
  });
});
