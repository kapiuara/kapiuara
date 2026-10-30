import { describe, expect, it } from "vitest";
import { formatCount, formatDataValue } from "./numberFormatLogic";

describe("formatCount", () => {
  // El español agrupa desde cinco cifras (CLDR `minimumGroupingDigits: 2`, igual que la RAE), así
  // que cuatro cifras van sin punto. Esto se fija acá porque es justo lo contrario de lo que
  // parece: dibujar el número crudo acierta con 4760 y falla con 14760.
  it("no agrupa cuatro cifras y sí desde cinco", () => {
    expect(formatCount(999)).toBe("999");
    expect(formatCount(4760)).toBe("4760");
    expect(formatCount(9999)).toBe("9999");
    expect(formatCount(10000)).toBe("10.000");
    expect(formatCount(14760)).toBe("14.760");
    expect(formatCount(1000000)).toBe("1.000.000");
  });

  it("deja los números cortos como están", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(9)).toBe("9");
  });

  it("respeta el locale: el inglés sí agrupa cuatro cifras", () => {
    expect(formatCount(4760, "en")).toBe("4,760");
    expect(formatCount(14760, "en")).toBe("14,760");
  });

  it("redondea: un contador no muestra decimales", () => {
    expect(formatCount(1234.6)).toBe("1235");
    expect(formatCount(99999.5)).toBe("100.000");
  });

  it("conserva el signo de un negativo", () => {
    expect(formatCount(-1500)).toBe("-1500");
    expect(formatCount(-15000)).toBe("-15.000");
  });

  it("devuelve vacío ante NaN o infinito, nunca la palabra NaN", () => {
    expect(formatCount(Number.NaN)).toBe("");
    expect(formatCount(Number.POSITIVE_INFINITY)).toBe("");
  });
});

describe("formatDataValue", () => {
  it("muestra el número completo, que es para lo que existe la celda de una tabla", () => {
    // `barTickLabel` abreviaría esto a «1,2 k»; acá el punto es leer el valor exacto.
    expect(formatDataValue(1240)).toBe("1240");
    expect(formatDataValue(1_240_000)).toBe("1.240.000");
  });

  it("agrupa como el español: desde cinco cifras, no desde cuatro", () => {
    expect(formatDataValue(4760)).toBe("4760");
    expect(formatDataValue(14_760)).toBe("14.760");
  });

  it("conserva decimales en vez de redondearlos como un contador", () => {
    expect(formatDataValue(2.5)).toBe("2,5");
  });

  it("no filtra NaN ni infinitos a la UI", () => {
    expect(formatDataValue(Number.NaN)).toBe("");
    expect(formatDataValue(Number.POSITIVE_INFINITY)).toBe("");
  });
});
