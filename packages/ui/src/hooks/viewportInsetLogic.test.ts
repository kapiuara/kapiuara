import { describe, expect, it } from "vitest";
import { bottomBarInset, insetViewport, parseInset } from "./viewportInsetLogic";

const vp = { width: 390, height: 780 };

describe("bottomBarInset", () => {
  it("una barra a lo ancho pegada al pie ocupa su alto", () => {
    expect(bottomBarInset({ top: 710, bottom: 780, left: 0, width: 390 }, vp)).toBe(70);
  });
  it("un rail vertical a la izquierda (escritorio) no descuenta nada", () => {
    expect(bottomBarInset({ top: 0, bottom: 780, left: 0, width: 92 }, vp)).toBe(0);
  });
  it("una barra que no llega al pie, o que está oculta, no descuenta nada", () => {
    expect(bottomBarInset({ top: 600, bottom: 670, left: 0, width: 390 }, vp)).toBe(0);
    expect(bottomBarInset({ top: 0, bottom: 0, left: 0, width: 0 }, vp)).toBe(0);
  });
});

describe("parseInset", () => {
  it("lee px y tolera vacío o basura", () => {
    expect(parseInset(" 70px")).toBe(70);
    expect(parseInset("")).toBe(0);
    expect(parseInset("auto")).toBe(0);
    expect(parseInset("-4px")).toBe(0);
  });
});

describe("insetViewport", () => {
  it("resta el borde inferior al alto", () => {
    expect(insetViewport(vp, 70)).toEqual({ width: 390, height: 710 });
    expect(insetViewport(vp, 0)).toEqual(vp);
  });
});
