import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAGE_FRACTION,
  DEFAULT_SCROLL_EDGE_TOLERANCE,
  maxScroll,
  pageSize,
  pageTarget,
  revealTarget,
  sameScrollEdges,
  scrollEdges,
  type ScrollMetrics
} from "./scrollEdgesLogic";

const m = (position: number, clientSize = 200, scrollSize = 1000): ScrollMetrics => ({
  position,
  clientSize,
  scrollSize
});

describe("maxScroll", () => {
  it("es scrollSize - clientSize y nunca negativo", () => {
    expect(maxScroll(m(0))).toBe(800);
    expect(maxScroll({ clientSize: 300, scrollSize: 200 })).toBe(0);
  });
});

describe("scrollEdges", () => {
  it("sin desborde: ninguno", () => {
    expect(scrollEdges(m(0, 200, 200))).toEqual({ start: false, end: false });
    expect(scrollEdges(m(0, 300, 200))).toEqual({ start: false, end: false });
  });
  it("sin dimensiones (sin layout): ninguno", () => {
    expect(scrollEdges(m(0, 0, 0))).toEqual({ start: false, end: false });
  });
  it("desborde de a lo sumo la tolerancia cuenta como sin desborde", () => {
    expect(scrollEdges(m(0, 200, 201))).toEqual({ start: false, end: false });
    expect(scrollEdges(m(0, 200, 202))).toEqual({ start: false, end: true });
  });
  it("exacto al inicio: sólo `end`", () => {
    expect(scrollEdges(m(0))).toEqual({ start: false, end: true });
  });
  it("exacto al final: sólo `start`", () => {
    expect(scrollEdges(m(800))).toEqual({ start: true, end: false });
  });
  it("en el medio: ambos", () => {
    expect(scrollEdges(m(300))).toEqual({ start: true, end: true });
  });
  it("posiciones fraccionarias cerca del final no dejan un `end` fantasma", () => {
    expect(scrollEdges(m(799.5))).toEqual({ start: true, end: false });
    expect(scrollEdges(m(799.2))).toEqual({ start: true, end: false });
    expect(scrollEdges(m(798.4))).toEqual({ start: true, end: true });
  });
  it("posiciones fraccionarias cerca del inicio no dejan un `start` fantasma", () => {
    expect(scrollEdges(m(0.4))).toEqual({ start: false, end: true });
    expect(scrollEdges(m(1.4))).toEqual({ start: true, end: true });
  });
  it("límites exactos de la tolerancia (inclusivos hacia 'no hay más')", () => {
    const tol = DEFAULT_SCROLL_EDGE_TOLERANCE;
    expect(scrollEdges(m(tol)).start).toBe(false);
    expect(scrollEdges(m(tol + 0.01)).start).toBe(true);
    expect(scrollEdges(m(800 - tol)).end).toBe(false);
    expect(scrollEdges(m(800 - tol - 0.01)).end).toBe(true);
  });
  it("tolerancia configurable", () => {
    expect(scrollEdges(m(5), 10)).toEqual({ start: false, end: true });
    expect(scrollEdges(m(5), 0)).toEqual({ start: true, end: true });
  });
  it("rebote elástico (fuera de rango) cuenta como en el borde", () => {
    expect(scrollEdges(m(-30))).toEqual({ start: false, end: true });
    expect(scrollEdges(m(830))).toEqual({ start: true, end: false });
  });
  it("es independiente del eje: sólo mira números", () => {
    // Mismo resultado para alto que para ancho (el hook elige qué propiedades leer).
    expect(scrollEdges({ position: 120, clientSize: 400, scrollSize: 900 })).toEqual({
      start: true,
      end: true
    });
  });
});

describe("sameScrollEdges", () => {
  it("compara estructuralmente", () => {
    expect(sameScrollEdges({ start: true, end: false }, { start: true, end: false })).toBe(true);
    expect(sameScrollEdges({ start: true, end: false }, { start: false, end: false })).toBe(false);
    expect(sameScrollEdges({ start: false, end: true }, { start: false, end: false })).toBe(false);
  });
});

describe("pageSize", () => {
  it("avanza una fracción de la zona visible, con solape", () => {
    expect(pageSize(200)).toBe(Math.round(200 * DEFAULT_PAGE_FRACTION));
    expect(pageSize(200)).toBe(170);
    expect(pageSize(200, 1)).toBe(200);
    expect(pageSize(200, 0.5)).toBe(100);
  });
  it("nunca menos de 1px (zona sin medida)", () => {
    expect(pageSize(0)).toBe(1);
  });
});

describe("pageTarget", () => {
  it("avanza y retrocede un page", () => {
    expect(pageTarget(m(300), 1)).toBe(470);
    expect(pageTarget(m(300), -1)).toBe(130);
  });
  it("se acota al inicio y al final", () => {
    expect(pageTarget(m(50), -1)).toBe(0);
    expect(pageTarget(m(750), 1)).toBe(800);
    expect(pageTarget(m(800), 1)).toBe(800);
    expect(pageTarget(m(0), -1)).toBe(0);
  });
  it("sin desborde no se mueve", () => {
    expect(pageTarget(m(0, 200, 200), 1)).toBe(0);
  });
  it("respeta la fracción", () => {
    expect(pageTarget(m(0), 1, 0.5)).toBe(100);
  });
});

describe("revealTarget", () => {
  it("ítem ya visible: no mueve", () => {
    expect(revealTarget(m(300), { start: 20, end: 100 })).toBe(300);
  });
  it("ítem cortado por atrás: lo alinea al inicio (con margen)", () => {
    expect(revealTarget(m(300), { start: -40, end: 40 })).toBe(260);
    expect(revealTarget(m(300), { start: -40, end: 40 }, 10)).toBe(250);
  });
  it("ítem cortado por adelante: lo alinea al final (con margen)", () => {
    expect(revealTarget(m(300), { start: 150, end: 240 })).toBe(340);
    expect(revealTarget(m(300), { start: 150, end: 240 }, 10)).toBe(350);
  });
  it("el margen también empuja a un ítem que toca el borde", () => {
    expect(revealTarget(m(300), { start: 0, end: 50 }, 8)).toBe(292);
  });
  it("ítem más grande que la zona visible: alinea su inicio", () => {
    expect(revealTarget(m(300), { start: 50, end: 450 })).toBe(350);
    expect(revealTarget(m(300), { start: -50, end: 450 })).toBe(250);
  });
  it("se acota a [0, max]", () => {
    expect(revealTarget(m(10), { start: -100, end: -20 })).toBe(0);
    expect(revealTarget(m(790), { start: 150, end: 400 })).toBe(800);
  });
});
