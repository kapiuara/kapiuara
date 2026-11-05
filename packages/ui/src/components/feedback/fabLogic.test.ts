import { describe, expect, it } from "vitest";
import { clampFabPosition, isDragMove, fabPanelPlacement, resolveFabCorner } from "./fabLogic";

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

describe("fabPanelPlacement", () => {
  const vp = { width: 1000, height: 800 };
  it("abre hacia el lado con más lugar según dónde está el botón", () => {
    expect(fabPanelPlacement({ left: 900, top: 700, width: 56, height: 56 }, vp)).toBe("up-end");
    expect(fabPanelPlacement({ left: 20, top: 700, width: 56, height: 56 }, vp)).toBe("up-start");
    expect(fabPanelPlacement({ left: 900, top: 20, width: 56, height: 56 }, vp)).toBe("down-end");
    expect(fabPanelPlacement({ left: 20, top: 20, width: 56, height: 56 }, vp)).toBe("down-start");
  });
});

describe("resolveFabCorner", () => {
  it("LTR: los físicos y los lógicos coinciden (end = derecha)", () => {
    expect(resolveFabCorner("br", "ltr")).toEqual({ physical: "br", logical: "be", frame: "ltr" });
    expect(resolveFabCorner("tl", "ltr")).toEqual({ physical: "tl", logical: "ts", frame: "ltr" });
    expect(resolveFabCorner("bottom-end", "ltr")).toEqual({ physical: "br", logical: "be", frame: "ltr" });
    expect(resolveFabCorner("top-start", "ltr")).toEqual({ physical: "tl", logical: "ts", frame: "ltr" });
  });
  it("RTL: un lógico cambia de lado y se espeja; un físico conserva su lado en un marco LTR", () => {
    expect(resolveFabCorner("bottom-end", "rtl")).toEqual({ physical: "bl", logical: "be", frame: "rtl" });
    expect(resolveFabCorner("top-start", "rtl")).toEqual({ physical: "tr", logical: "ts", frame: "rtl" });
    expect(resolveFabCorner("br", "rtl")).toEqual({ physical: "br", logical: "be", frame: "ltr" });
    expect(resolveFabCorner("tl", "rtl")).toEqual({ physical: "tl", logical: "ts", frame: "ltr" });
  });
});
