import { describe, expect, it } from "vitest";
import { clampFabPosition, isDragMove } from "./fabLogic";

const vp = { width: 1000, height: 600 };
const size = { width: 56, height: 56 };

describe("clampFabPosition", () => {
  it("no toca una posición válida", () => {
    expect(clampFabPosition({ x: 100, y: 100 }, size, vp)).toEqual({ x: 100, y: 100 });
  });
  it("clampa fuera por arriba/izquierda", () => {
    expect(clampFabPosition({ x: -50, y: -9 }, size, vp)).toEqual({ x: 8, y: 8 });
  });
  it("clampa fuera por abajo/derecha", () => {
    expect(clampFabPosition({ x: 5000, y: 5000 }, size, vp)).toEqual({ x: 1000 - 56 - 8, y: 600 - 56 - 8 });
  });
  it("viewport más chico que el FAB: pega al margen", () => {
    expect(clampFabPosition({ x: 300, y: 300 }, size, { width: 40, height: 40 })).toEqual({ x: 8, y: 8 });
  });
});

describe("isDragMove", () => {
  it("distingue click de arrastre", () => {
    expect(isDragMove(1, 1)).toBe(false);
    expect(isDragMove(2, 2)).toBe(true);
  });
});
