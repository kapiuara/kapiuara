import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_BREAKPOINTS,
  KAPI_BREAKPOINTS,
  activeBreakpoint,
  colStyle,
  gridSpanStyle,
  normalizeColumns,
  resolveBreakpoints,
  toBreakpointMap
} from "./gridSpanLogic";

describe("toBreakpointMap", () => {
  it("un valor suelto vale desde el primer breakpoint (xs)", () => {
    expect(toBreakpointMap(6)).toEqual({ xs: 6 });
  });
  it("un objeto pasa tal cual", () => {
    expect(toBreakpointMap({ xs: 6, md: 4 })).toEqual({ xs: 6, md: 4 });
  });
  it("undefined -> vacío", () => {
    expect(toBreakpointMap(undefined)).toEqual({});
  });
});

describe("resolveBreakpoints", () => {
  it("sin overrides devuelve los defaults tipo Bootstrap", () => {
    expect(resolveBreakpoints()).toEqual({ xs: 0, sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400 });
    expect(resolveBreakpoints()).toEqual(DEFAULT_BREAKPOINTS);
  });
  it("pisa sólo los que se pasan", () => {
    expect(resolveBreakpoints({ md: 600 }).md).toBe(600);
    expect(resolveBreakpoints({ md: 600 }).lg).toBe(992);
  });
  it("xs es siempre 0", () => {
    expect(resolveBreakpoints({ xs: 300 }).xs).toBe(0);
  });
  it("ignora valores inválidos (NaN, negativos)", () => {
    expect(resolveBreakpoints({ md: Number.NaN, lg: -5 })).toEqual(DEFAULT_BREAKPOINTS);
  });
  it("mantiene el orden creciente: un breakpoint no puede quedar bajo el anterior", () => {
    const r = resolveBreakpoints({ lg: 500 });
    expect(r.lg).toBe(768);
    for (let i = 1; i < KAPI_BREAKPOINTS.length; i += 1) {
      expect(r[KAPI_BREAKPOINTS[i]!]).toBeGreaterThanOrEqual(r[KAPI_BREAKPOINTS[i - 1]!]);
    }
  });
});

describe("activeBreakpoint", () => {
  it("el mayor cuyo umbral entra en el ancho (min-width)", () => {
    const bps = resolveBreakpoints();
    expect(activeBreakpoint(0, bps)).toBe("xs");
    expect(activeBreakpoint(575, bps)).toBe("xs");
    expect(activeBreakpoint(576, bps)).toBe("sm");
    expect(activeBreakpoint(767, bps)).toBe("sm");
    expect(activeBreakpoint(768, bps)).toBe("md");
    expect(activeBreakpoint(5000, bps)).toBe("xxl");
  });
  it("respeta umbrales propios", () => {
    expect(activeBreakpoint(650, resolveBreakpoints({ md: 600 }))).toBe("md");
  });
});

describe("normalizeColumns", () => {
  it("entero >= 1", () => {
    expect(normalizeColumns(12)).toBe(12);
    expect(normalizeColumns(6.9)).toBe(6);
  });
  it("inválido -> undefined", () => {
    expect(normalizeColumns(0)).toBeUndefined();
    expect(normalizeColumns(-3)).toBeUndefined();
    expect(normalizeColumns(Number.NaN)).toBeUndefined();
    expect(normalizeColumns(undefined)).toBeUndefined();
  });
});

describe("gridSpanStyle", () => {
  it("escribe el conteo de pistas y el gap como custom properties, nunca gridTemplateColumns ni gap", () => {
    const s = gridSpanStyle(12, 8);
    expect(s).toEqual({ "--kapi-grid-tracks": 12, "--kapi-grid-gap": "8px" });
    expect(s).not.toHaveProperty("gridTemplateColumns");
    expect(s).not.toHaveProperty("gap");
  });
  it("sin gap no escribe el gap (gana el default del CSS)", () => {
    expect(gridSpanStyle(12, undefined)).toEqual({ "--kapi-grid-tracks": 12 });
  });
  it("gap con string pasa tal cual", () => {
    expect(gridSpanStyle(12, "1rem")["--kapi-grid-gap"]).toBe("1rem");
  });
  it("por eje: `--kapi-grid-gap` es el de las columnas (con él se calculan los `offset`) y las filas van aparte", () => {
    expect(gridSpanStyle(12, "md", 6, 16)).toEqual({
      "--kapi-grid-tracks": 12,
      "--kapi-grid-gap": "16px",
      "--kapi-grid-row-gap": "6px"
    });
    expect(gridSpanStyle(12, "md", "xs")).toMatchObject({
      "--kapi-grid-gap": "var(--kapi-space-md)",
      "--kapi-grid-row-gap": "var(--kapi-space-xs)"
    });
    expect(gridSpanStyle(12, undefined, undefined, 16)["--kapi-grid-row-gap"]).toBe(
      "var(--kapi-grid-gap-ctx)"
    );
  });
});

describe("colStyle", () => {
  it("el caso Bootstrap xs=6 md=4 lg=3 xl=2", () => {
    expect(colStyle({ span: { xs: 6, md: 4, lg: 3, xl: 2 } })).toEqual({
      "--kapi-col-span-xs": 6,
      "--kapi-col-span-md": 4,
      "--kapi-col-span-lg": 3,
      "--kapi-col-span-xl": 2
    });
  });
  it("un span suelto va a xs", () => {
    expect(colStyle({ span: 6 })).toEqual({ "--kapi-col-span-xs": 6 });
  });
  it("offset y order", () => {
    expect(colStyle({ offset: { md: 2 }, order: { xs: 2, lg: 1 } })).toEqual({
      "--kapi-col-offset-md": 2,
      "--kapi-col-order-xs": 2,
      "--kapi-col-order-lg": 1
    });
  });
  it("offset 0 se escribe: sirve para cancelar un offset de un breakpoint menor", () => {
    expect(colStyle({ offset: { xs: 2, lg: 0 } })).toEqual({
      "--kapi-col-offset-xs": 2,
      "--kapi-col-offset-lg": 0
    });
  });
  it("order first/last", () => {
    expect(colStyle({ order: "first" })["--kapi-col-order-xs"]).toBe(-1);
    expect(colStyle({ order: { md: "last" } })["--kapi-col-order-md"]).toBe(
      "calc(var(--kapi-grid-tracks) + 1)"
    );
  });
  it("descarta valores inválidos: span < 1, offset < 0, NaN", () => {
    expect(colStyle({ span: { xs: 0, md: Number.NaN, lg: -1 }, offset: { md: -2 } })).toEqual({});
  });
  it("trunca decimales", () => {
    expect(colStyle({ span: 4.7 })).toEqual({ "--kapi-col-span-xs": 4 });
  });
  it("sin props -> vacío (no escribe estilo inline)", () => {
    expect(colStyle({})).toEqual({});
  });
  it("nunca escribe gridColumn ni order inline", () => {
    const s = colStyle({ span: { md: 4 }, offset: 1, order: 2 });
    expect(Object.keys(s).every((k) => k.startsWith("--kapi-col-"))).toBe(true);
  });
});

describe("gridSpan.css", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "gridSpan.css"), "utf8");

  it("los @container repiten los umbrales de DEFAULT_BREAKPOINTS (CSS no lee variables en la condición)", () => {
    const thresholds = [...css.matchAll(/@container kapi-span \(min-width: (\d+)px\)/g)].map((m) =>
      Number(m[1])
    );
    const expected = KAPI_BREAKPOINTS.filter((bp) => bp !== "xs").map((bp) => DEFAULT_BREAKPOINTS[bp]);
    expect(thresholds).toEqual(expected);
  });

  it("hay una regla data-kapi-bp por breakpoint distinto de xs", () => {
    const bps = [...css.matchAll(/\[data-kapi-bp="(\w+)"\]/g)].map((m) => m[1]);
    expect(bps).toEqual(KAPI_BREAKPOINTS.filter((bp) => bp !== "xs"));
  });

  const blocks = (re: RegExp) =>
    [...css.matchAll(re)].map((m) => ({ min: Number(m[1]), selector: m[2]!.trim(), body: norm(m[3]!) }));
  const norm = (b: string) => b.replace(/\s+/g, " ").trim();
  const containerRules = () =>
    blocks(/@container kapi-span \(min-width: (\d+)px\) \{\s*([^{]+)\{([^}]*)\}\s*\}/g);
  const mediaRules = () => blocks(/@media \(min-width: (\d+)px\) \{\s*([^{]+)\{([^}]*)\}\s*\}/g);

  it("modo contenedor: las cinco reglas siguen con su selector de siempre (no se tocó)", () => {
    const rules = containerRules();
    expect(rules).toHaveLength(5);
    for (const r of rules) {
      expect(r.selector).toBe(".kapi-gridx--span:not([data-kapi-bp]) > .kapi-col");
    }
  });

  it("modo viewport: los @media repiten los umbrales de DEFAULT_BREAKPOINTS", () => {
    const expected = KAPI_BREAKPOINTS.filter((bp) => bp !== "xs").map((bp) => DEFAULT_BREAKPOINTS[bp]);
    expect(mediaRules().map((r) => r.min)).toEqual(expected);
  });

  it("modo viewport: cada @media asigna lo mismo que su @container (no pueden derivar)", () => {
    const media = mediaRules();
    const container = containerRules();
    expect(media.length).toBe(container.length);
    media.forEach((m, i) => {
      expect(m.min).toBe(container[i]!.min);
      expect(m.body).toBe(container[i]!.body);
      expect(m.selector).toBe(".kapi-gridx--span.kapi-gridx--viewport:not([data-kapi-bp]) > .kapi-col");
    });
  });

  it("modo viewport: una regla base lo devuelve a xs, así el @container no se filtra", () => {
    expect(css).toMatch(
      /\.kapi-gridx--span\.kapi-gridx--viewport:not\(\[data-kapi-bp\]\) > \.kapi-col \{\s*--_s: var\(--_s-xs\);\s*--_o: var\(--_o-xs\);\s*--_r: var\(--_r-xs\);\s*\}/
    );
  });

  it("el CSS nunca escribe una custom property de entrada con valor propio: sólo las resetea", () => {
    expect(css).not.toMatch(/--kapi-col-(span|offset|order)-\w+:\s*(?!initial)\d/);
  });
});
