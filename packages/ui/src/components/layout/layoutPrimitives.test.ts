import { describe, expect, it } from "vitest";
import { clusterProps, gapValue, gridColumns, gridProps, stackProps } from "./layoutPrimitives";

describe("gapValue", () => {
  it("número -> px, string pasa, undefined queda", () => {
    expect(gapValue(8)).toBe("8px");
    expect(gapValue(0)).toBe("0px");
    expect(gapValue("1rem")).toBe("1rem");
    expect(gapValue(undefined)).toBeUndefined();
  });
});

describe("stackProps", () => {
  it("default: sólo clase", () => {
    expect(stackProps()).toEqual({ className: "kapiuara-stackx", style: {} });
  });
  it("gap, align, className y style del usuario pisa", () => {
    const r = stackProps({ gap: 16, align: "end", className: "x", style: { gap: "2px", color: "red" } });
    expect(r.className).toBe("kapiuara-stackx x");
    expect(r.style).toEqual({ gap: "2px", alignItems: "flex-end", color: "red" });
  });
});

describe("clusterProps", () => {
  it("default: wrap, sin estilo", () => {
    expect(clusterProps()).toEqual({ className: "kapiuara-clusterx", style: {} });
  });
  it("justify between, align baseline, nowrap", () => {
    expect(clusterProps({ justify: "between", align: "baseline", wrap: false, gap: "1rem" }).style).toEqual({
      gap: "1rem",
      justifyContent: "space-between",
      alignItems: "baseline",
      flexWrap: "nowrap"
    });
  });
});

describe("gridColumns", () => {
  it("min -> auto-fit", () => {
    expect(gridColumns(undefined, 220)).toBe("repeat(auto-fit, minmax(min(100%, 220px), 1fr))");
    expect(gridColumns(undefined, "12rem")).toBe("repeat(auto-fit, minmax(min(100%, 12rem), 1fr))");
  });
  it("cols fijo y gana sobre min", () => {
    expect(gridColumns(3)).toBe("repeat(3, minmax(0, 1fr))");
    expect(gridColumns(3, 220)).toBe("repeat(3, minmax(0, 1fr))");
  });
  it("cols inválido cae a min; sin nada -> undefined", () => {
    expect(gridColumns(0, 100)).toBe("repeat(auto-fit, minmax(min(100%, 100px), 1fr))");
    expect(gridColumns(Number.NaN)).toBeUndefined();
    expect(gridColumns()).toBeUndefined();
  });
});

describe("gridProps", () => {
  it("compone clase, gap y columnas", () => {
    expect(gridProps({ gap: 12, cols: 2, className: "g" })).toEqual({
      className: "kapiuara-gridx g",
      style: { gap: "12px", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }
    });
  });
});

describe("gridProps responsive (container queries)", () => {
  it("con cols: pasa las columnas por variables CSS en vez de gridTemplateColumns", () => {
    expect(gridProps({ cols: 4, responsive: true })).toEqual({
      className: "kapiuara-gridx kapiuara-gridx--cols",
      style: { "--kapiuara-grid-cols": 4, "--kapiuara-grid-cols-md": 2 }
    });
  });
  it("cols menor a 2: la variante media no supera cols", () => {
    expect(gridProps({ cols: 1, responsive: true }).style).toEqual({
      "--kapiuara-grid-cols": 1,
      "--kapiuara-grid-cols-md": 1
    });
  });
  it("sin cols: igual que sin responsive (auto-fit ya es fluido)", () => {
    expect(gridProps({ min: 200, responsive: true })).toEqual(gridProps({ min: 200 }));
  });
  it("sin responsive no cambia nada", () => {
    expect(gridProps({ cols: 3 }).style).toEqual({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" });
  });
});
