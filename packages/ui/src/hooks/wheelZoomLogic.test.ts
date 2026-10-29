import { describe, expect, it } from "vitest";
import { nextWheelZoom } from "./wheelZoomLogic";

const range = { min: 50, max: 300, step: 25 };

describe("nextWheelZoom", () => {
  it("acerca con deltaY negativo y aleja con positivo, un paso", () => {
    expect(nextWheelZoom(100, -1, range)).toBe(125);
    expect(nextWheelZoom(100, 1, range)).toBe(75);
  });

  it("usa el signo, no la magnitud", () => {
    expect(nextWheelZoom(100, -400, range)).toBe(125);
    expect(nextWheelZoom(100, 0.01, range)).toBe(75);
  });

  it("deltaY 0 o NaN no hace nada", () => {
    expect(nextWheelZoom(100, 0, range)).toBe(100);
    expect(nextWheelZoom(100, Number.NaN, range)).toBe(100);
  });

  it("se queda en los extremos", () => {
    expect(nextWheelZoom(300, -1, range)).toBe(300);
    expect(nextWheelZoom(50, 1, range)).toBe(50);
  });

  it("pega a la grilla anclada en min", () => {
    expect(nextWheelZoom(110, -1, range)).toBe(125);
    expect(nextWheelZoom(110, 1, range)).toBe(100);
  });

  it("si max no cae en la grilla, acerca hasta max y no lo pasa", () => {
    const r = { min: 0, max: 100, step: 30 };
    expect(nextWheelZoom(90, -1, r)).toBe(100);
    expect(nextWheelZoom(100, -1, r)).toBe(100);
    expect(nextWheelZoom(100, 1, r)).toBe(90);
  });

  it("tolera el error de coma flotante", () => {
    const r = { min: 0, max: 1, step: 0.1 };
    expect(nextWheelZoom(0.3, -1, r)).toBeCloseTo(0.4, 9);
    expect(nextWheelZoom(0.3, 1, r)).toBeCloseTo(0.2, 9);
  });

  it("acota primero un value fuera de rango", () => {
    expect(nextWheelZoom(1000, 1, range)).toBe(275);
    expect(nextWheelZoom(1000, -1, range)).toBe(300);
    expect(nextWheelZoom(-5, -1, range)).toBe(75);
    expect(nextWheelZoom(Number.POSITIVE_INFINITY, 1, range)).toBe(275);
    expect(nextWheelZoom(Number.NaN, -1, range)).toBe(75);
  });

  it("devuelve value sin tocar con step o rango inválidos", () => {
    expect(nextWheelZoom(100, -1, { ...range, step: 0 })).toBe(100);
    expect(nextWheelZoom(100, -1, { ...range, step: -25 })).toBe(100);
    expect(nextWheelZoom(100, -1, { min: 300, max: 50, step: 25 })).toBe(100);
    expect(nextWheelZoom(100, -1, { ...range, max: Number.NaN })).toBe(100);
    expect(nextWheelZoom(100, -1, { ...range, step: Number.POSITIVE_INFINITY })).toBe(100);
  });
});
