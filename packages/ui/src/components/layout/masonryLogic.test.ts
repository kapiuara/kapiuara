import { describe, expect, it } from "vitest";
import { MASONRY_ROW_UNIT, masonrySpan } from "./masonryLogic";

/*
 * Ojo con el modelo, porque la primera versión de este archivo lo tenía mal y por eso existe el
 * último test: la grilla lleva `row-gap: 0` y la separación la pone cada ítem abajo, así que el
 * alto que recibe un ítem de N filas es `N · rowUnit` a secas. Si `row-gap` no fuera cero habría
 * que sumarle `(N − 1) · gap` y el grano del empaque pasaría a ser `rowUnit + gap`.
 */

const ALTO_ASIGNADO = (span: number, rowUnit: number) => span * rowUnit;

describe("masonrySpan", () => {
  const fit = (height: number, rowUnit = 8, gap = 12) => masonrySpan({ height, rowUnit, gap });

  it("el ítem y su separación entran en las filas que pide", () => {
    // 8px de contenido + 12 de separación = 20 → 3 filas de 8 (24).
    expect(fit(8)).toBe(3);
    // Justo en el múltiplo: 20 + 12 = 32 = 4 filas.
    expect(fit(20)).toBe(4);
    // Un píxel más ya pide otra fila.
    expect(fit(21)).toBe(5);
  });

  it("sin separación, la cuenta es la división directa", () => {
    expect(fit(80, 10, 0)).toBe(8);
    expect(fit(81, 10, 0)).toBe(9);
  });

  it("redondea para arriba: un ítem nunca queda cortado", () => {
    for (let h = 1; h <= 400; h += 1) {
      const n = fit(h);
      expect(
        ALTO_ASIGNADO(n, 8),
        `un ítem de ${h}px + 12 de gap no entra en ${n} filas`
      ).toBeGreaterThanOrEqual(h + 12);
    }
  });

  it("no desperdicia: quitarle una fila siempre dejaría al ítem afuera", () => {
    // Junto con el de arriba, esto fija el span EXACTO: ni corta ni sobra.
    for (let h = 1; h <= 400; h += 1) {
      const n = fit(h);
      if (n === 1) continue;
      expect(ALTO_ASIGNADO(n - 1, 8), `un ítem de ${h}px entraba en ${n - 1} filas`).toBeLessThan(h + 12);
    }
  });

  it("una medida que no existe todavía devuelve 1, no 0 ni NaN", () => {
    // `span 0` es inválido en CSS y un NaN tira el layout entero. Antes de medir, grilla normal.
    expect(fit(0)).toBe(1);
    expect(fit(Number.NaN)).toBe(1);
    expect(fit(-50)).toBe(1);
    expect(masonrySpan({ height: 100, rowUnit: Number.NaN, gap: 12 })).toBe(1);
    expect(masonrySpan({ height: 100, rowUnit: 8, gap: Number.NaN })).toBe(1);
    expect(masonrySpan({ height: 100, rowUnit: 0, gap: 12 })).toBe(1);
    expect(masonrySpan({ height: 100, rowUnit: 8, gap: -4 })).toBe(1);
    expect(masonrySpan({ height: Number.POSITIVE_INFINITY, rowUnit: 8, gap: 12 })).toBe(1);
  });

  it("el hueco bajo un ítem nunca pasa de rowUnit − 1, que es lo que justifica el default", () => {
    // Éste es el test que atrapó el modelo equivocado: con `row-gap` distinto de cero el grano
    // habría sido rowUnit + gap (20px con estos valores), no rowUnit (8px).
    expect(MASONRY_ROW_UNIT).toBe(8);
    for (const gap of [0, 4, 12, 24]) {
      for (let h = 1; h <= 400; h += 1) {
        const n = masonrySpan({ height: h, rowUnit: MASONRY_ROW_UNIT, gap });
        const hueco = ALTO_ASIGNADO(n, MASONRY_ROW_UNIT) - (h + gap);
        expect(hueco, `hueco de ${hueco}px con alto ${h} y gap ${gap}`).toBeLessThanOrEqual(
          MASONRY_ROW_UNIT - 1
        );
        expect(hueco).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
