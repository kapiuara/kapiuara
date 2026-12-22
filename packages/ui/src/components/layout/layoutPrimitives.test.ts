import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boxStyle, clusterProps, gapValue, gridColumns, gridProps, stackProps } from "./layoutPrimitives";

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
    expect(stackProps()).toEqual({ className: "kapi-stackx", style: {} });
  });
  it("gap, align, className y style del usuario pisa", () => {
    const r = stackProps({ gap: 16, align: "end", className: "x", style: { gap: "2px", color: "red" } });
    expect(r.className).toBe("kapi-stackx x");
    expect(r.style).toEqual({
      gap: "2px",
      "--kapi-stackx-gap": "2px",
      alignItems: "flex-end",
      color: "red"
    });
  });
  it("mirrors the gap into --kapi-stackx-gap, which the fill end marker reads (2.29.1)", () => {
    const style = (gap: Parameters<typeof stackProps>[0]) => stackProps(gap).style as Record<string, unknown>;
    expect(style({ gap: "md" })["--kapi-stackx-gap"]).toBe("var(--kapi-space-md)");
    expect(style({ gap: 6 })["--kapi-stackx-gap"]).toBe("6px");
    expect(style({ style: { gap: 10 } })["--kapi-stackx-gap"]).toBe("10px");
    expect(style({})).not.toHaveProperty("--kapi-stackx-gap");
  });
});

describe("clusterProps", () => {
  it("default: wrap, sin estilo", () => {
    expect(clusterProps()).toEqual({ className: "kapi-clusterx", style: {} });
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
  it("named mins: `xs` is the step below `sm`, and the other steps keep their width", () => {
    expect(gridColumns(undefined, "xs")).toBe("repeat(auto-fit, minmax(min(100%, 160px), 1fr))");
    expect(gridColumns(undefined, "sm")).toBe("repeat(auto-fit, minmax(min(100%, 220px), 1fr))");
    expect(gridColumns(undefined, "md")).toBe("repeat(auto-fit, minmax(min(100%, 280px), 1fr))");
    expect(gridColumns(undefined, "lg")).toBe("repeat(auto-fit, minmax(min(100%, 340px), 1fr))");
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
      className: "kapi-gridx g",
      style: { gap: "12px", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }
    });
  });
});

describe("gridProps responsive (columnas con mínimo)", () => {
  it("con cols: pasa las columnas por variables CSS en vez de gridTemplateColumns", () => {
    expect(gridProps({ cols: 4, responsive: true })).toEqual({
      className: "kapi-gridx kapi-gridx--cols",
      style: { "--kapi-grid-cols": 4 }
    });
  });
  it("el gap va por la variable que usa el cálculo de columnas", () => {
    expect(gridProps({ cols: 1, responsive: true, gap: 8 }).style).toEqual({
      "--kapi-grid-cols": 1,
      "--kapi-grid-gap": "8px"
    });
  });
  it("sin cols: igual que sin responsive (auto-fit ya es fluido)", () => {
    expect(gridProps({ min: 200, responsive: true })).toEqual(gridProps({ min: 200 }));
  });
  it("sin responsive no cambia nada", () => {
    expect(gridProps({ cols: 3 }).style).toEqual({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" });
  });
});

describe("stackProps: fill", () => {
  it("sin `fill` no agrega nada", () => {
    expect(stackProps({}).className).toBe("kapi-stackx");
  });

  it("con `fill` agrega la clase que ocupa el alto disponible", () => {
    expect(stackProps({ fill: true }).className).toBe("kapi-stackx kapi-stackx--fill");
  });

  it("`fill` convive con la clase del consumidor", () => {
    expect(stackProps({ fill: true, className: "mia" }).className).toBe("kapi-stackx kapi-stackx--fill mia");
  });

  it("`fill: false` es lo mismo que no pasarlo", () => {
    expect(stackProps({ fill: false }).className).toBe("kapi-stackx");
  });
});

describe("boxStyle", () => {
  it("no escribe nada sin props", () => {
    expect(boxStyle({})).toEqual({});
  });
  it("pad cubre los cuatro lados y padX/padY lo pisan por eje, sin usar el atajo `padding`", () => {
    expect(boxStyle({ pad: 8 })).toEqual({
      paddingTop: "8px",
      paddingBottom: "8px",
      paddingLeft: "8px",
      paddingRight: "8px"
    });
    expect(boxStyle({ pad: 8, padX: "2rem" })).toMatchObject({
      paddingTop: "8px",
      paddingLeft: "2rem",
      paddingRight: "2rem"
    });
    expect(boxStyle({ padY: 4 })).toEqual({ paddingTop: "4px", paddingBottom: "4px" });
  });
  it("el style del consumidor gana", () => {
    expect(boxStyle({ pad: 8, style: { paddingTop: 1 } }).paddingTop).toBe(1);
  });
});

describe("espacios con nombre (xs … xl)", () => {
  it("gap y pad con nombre se resuelven a su token, en las cuatro primitivas", () => {
    expect(stackProps({ gap: "md" }).style.gap).toBe("var(--kapi-space-md)");
    expect(clusterProps({ gap: "xs" }).style.gap).toBe("var(--kapi-space-xs)");
    expect(gridProps({ gap: "xl" }).style.gap).toBe("var(--kapi-space-xl)");
    expect(
      (gridProps({ gap: "lg", cols: 3, responsive: true }).style as Record<string, unknown>)[
        "--kapi-grid-gap"
      ]
    ).toBe("var(--kapi-space-lg)");
    expect(boxStyle({ pad: "sm", padX: "lg" })).toEqual({
      paddingTop: "var(--kapi-space-sm)",
      paddingBottom: "var(--kapi-space-sm)",
      paddingLeft: "var(--kapi-space-lg)",
      paddingRight: "var(--kapi-space-lg)"
    });
  });

  it("los numéricos y los largos CSS siguen igual", () => {
    expect(stackProps({ gap: 6 }).style.gap).toBe("6px");
    expect(stackProps({ gap: "var(--kapi-space-4)" }).style.gap).toBe("var(--kapi-space-4)");
  });
});

describe("gridColumns con min con nombre", () => {
  it("sm, md y lg son 220, 280 y 340px; un número o un largo siguen andando", () => {
    expect(gridColumns(undefined, "sm")).toBe("repeat(auto-fit, minmax(min(100%, 220px), 1fr))");
    expect(gridColumns(undefined, "md")).toBe("repeat(auto-fit, minmax(min(100%, 280px), 1fr))");
    expect(gridColumns(undefined, "lg")).toBe("repeat(auto-fit, minmax(min(100%, 340px), 1fr))");
    expect(gridColumns(undefined, 240)).toBe("repeat(auto-fit, minmax(min(100%, 240px), 1fr))");
    expect(gridColumns(undefined, "18rem")).toBe("repeat(auto-fit, minmax(min(100%, 18rem), 1fr))");
  });
});

describe("gap por eje (rowGap / columnGap)", () => {
  it("sin las props nuevas el estilo es el de siempre: un solo `gap`, sin longhands", () => {
    expect(clusterProps({ gap: "md" }).style).toEqual({ gap: "var(--kapi-space-md)" });
    expect(gridProps({ gap: 8 }).style).toEqual({ gap: "8px" });
    expect(clusterProps({}).style).toEqual({});
    expect(gridProps({}).style).toEqual({});
  });

  it("cada prop pisa a `gap` sólo en su eje", () => {
    expect(clusterProps({ gap: "md", rowGap: "xs" }).style).toEqual({
      rowGap: "var(--kapi-space-xs)",
      columnGap: "var(--kapi-space-md)"
    });
    expect(gridProps({ gap: "md", columnGap: 4 }).style).toEqual({
      rowGap: "var(--kapi-space-md)",
      columnGap: "4px"
    });
  });

  it("un eje sin valor propio ni `gap` no se escribe: gana el contexto, no el otro eje", () => {
    expect(clusterProps({ rowGap: 6 }).style).toEqual({ rowGap: "6px" });
    expect(gridProps({ columnGap: 16 }).style).toEqual({ columnGap: "16px" });
    expect(gridProps({ rowGap: 6, columnGap: 16 }).style).toEqual({ rowGap: "6px", columnGap: "16px" });
  });

  it("nunca mezcla el atajo `gap` con las longhands (React avisa al re-renderizar)", () => {
    expect(clusterProps({ gap: 8, rowGap: 2 }).style).not.toHaveProperty("gap");
    expect(gridProps({ gap: 8, rowGap: 2 }).style).not.toHaveProperty("gap");
  });

  it("grilla responsive: las columnas van en `--kapi-grid-gap` y las filas en su variable", () => {
    const base = { cols: 3, responsive: true };
    expect(gridProps({ ...base, gap: 8 }).style).toEqual({ "--kapi-grid-cols": 3, "--kapi-grid-gap": "8px" });
    expect(gridProps({ ...base, rowGap: 6, columnGap: 16 }).style).toEqual({
      "--kapi-grid-cols": 3,
      "--kapi-grid-gap": "16px",
      "--kapi-grid-row-gap": "6px"
    });
    // Sólo `columnGap`: las filas vuelven al contexto, no siguen a las columnas.
    expect(gridProps({ ...base, columnGap: 16 }).style).toMatchObject({
      "--kapi-grid-row-gap": "var(--kapi-grid-gap-ctx)"
    });
  });

  it("un `gap` de dos valores sigue valiendo: las filas no lo toman en una longhand", () => {
    for (const sheet of ["gridSpan.css", "layout-primitives.css"]) {
      const css = readFileSync(join(import.meta.dirname, sheet), "utf8");
      expect(css, sheet).toContain("gap: var(--kapi-grid-row-gap,) var(--kapi-grid-gap);");
      expect(css, sheet).not.toMatch(/row-gap:\s*var\(--kapi-grid/);
    }
  });
});
