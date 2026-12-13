import { describe, expect, it } from "vitest";
import {
  isRailSeparator,
  railClasses,
  railItemClasses,
  railOverflowCounts,
  railOverflowState,
  railVisibleByWidths,
  railShowsTooltip,
  splitRailEntries,
  splitRailOverflow,
  type KapiRailItem
} from "./railLogic";

describe("railLogic", () => {
  it("detecta separadores", () => {
    expect(isRailSeparator({ separator: true })).toBe(true);
    expect(isRailSeparator({ id: "a", label: "A", icon: null })).toBe(false);
  });
  it("clases del rail por variante", () => {
    expect(railClasses()).toBe("kapi-rail");
    expect(railClasses({ variant: "labeled" })).toBe("kapi-rail");
    expect(railClasses({ variant: "compact" })).toBe("kapi-rail kapi-rail--compact");
  });
  it("clases del ítem", () => {
    expect(railItemClasses()).toBe("kapi-rail__item");
    expect(railItemClasses({ active: true, link: true })).toBe(
      "kapi-rail__item kapi-rail__item--on kapi-rail__item--link"
    );
  });
  it("tooltip sólo en compact", () => {
    expect(railShowsTooltip()).toBe(false);
    expect(railShowsTooltip("labeled")).toBe(false);
    expect(railShowsTooltip("compact")).toBe(true);
  });
  it("splitRailEntries reparte por `pinned` y conserva el orden de cada zona", () => {
    const home = { id: "home", label: "Inicio", icon: null, pinned: "start" as const };
    const a = { id: "a", label: "A", icon: null };
    const sep = { separator: true as const };
    const b = { id: "b", label: "B", icon: null };
    const cfg = { id: "cfg", label: "Config", icon: null, pinned: "end" as const };
    const help = { id: "help", label: "Ayuda", icon: null, pinned: "end" as const };
    expect(splitRailEntries([a, cfg, home, sep, b, help])).toEqual({
      start: [home],
      scroll: [a, sep, b],
      end: [cfg, help]
    });
    expect(splitRailEntries([a, b])).toEqual({ start: [], scroll: [a, b], end: [] });
  });
});

describe("railOverflowCounts", () => {
  // Piso táctil de 44px y separación de 2px: lo que mide el CSS de la barra inferior.
  const fit = (available: number, count = 9) =>
    railOverflowCounts({ available, itemWidth: 44, gap: 2, count });

  it("las cuentas medidas en 375, 390 y 430px de ancho", () => {
    expect(fit(220)).toEqual({ visible: 3, hidden: 6 });
    expect(fit(235)).toEqual({ visible: 4, hidden: 5 });
    expect(fit(275)).toEqual({ visible: 5, hidden: 4 });
  });
  it("si entran todos no hay «Más» y no se esconde nada", () => {
    // 5 ítems: 5 × 44 + 4 × 2 = 228.
    expect(fit(228, 5)).toEqual({ visible: 5, hidden: 0 });
    expect(fit(900, 5)).toEqual({ visible: 5, hidden: 0 });
  });
  it("un px menos y el «Más» se queda con un slot", () => {
    expect(fit(227, 5)).toEqual({ visible: 3, hidden: 2 });
  });
  it("siempre queda al menos un ítem a la vista", () => {
    expect(fit(10)).toEqual({ visible: 1, hidden: 8 });
    expect(fit(46)).toEqual({ visible: 1, hidden: 8 });
  });
  it("sin ítems no hay nada que esconder", () => {
    expect(fit(100, 0)).toEqual({ visible: 0, hidden: 0 });
  });
  it("una medida inválida (sin layout) no esconde nada", () => {
    expect(fit(0)).toEqual({ visible: 9, hidden: 0 });
    expect(fit(Number.NaN)).toEqual({ visible: 9, hidden: 0 });
    expect(railOverflowCounts({ available: 235, itemWidth: Number.NaN, gap: 2, count: 9 })).toEqual({
      visible: 9,
      hidden: 0
    });
    expect(railOverflowCounts({ available: 235, itemWidth: 0, gap: 2, count: 9 })).toEqual({
      visible: 9,
      hidden: 0
    });
  });
  it("con `max` muestra a lo sumo `max` ítems y un «Más», aunque entren más (390px con 8 ítems → 4 + «Más»)", () => {
    // 358px de zona: entran los 8 por ancho, pero 9 pestañas de 40px cortan cada etiqueta.
    expect(railOverflowCounts({ available: 358, itemWidth: 44, gap: 2, count: 8, max: 4 })).toEqual({
      visible: 4,
      hidden: 4
    });
  });
  it("con `max` no esconde un solo ítem: `max + 1` ítems van todos a la vista (5 pestañas)", () => {
    expect(railOverflowCounts({ available: 358, itemWidth: 44, gap: 2, count: 5, max: 4 })).toEqual({
      visible: 5,
      hidden: 0
    });
  });
  it("con `max` el ancho sigue mandando cuando entran menos", () => {
    expect(railOverflowCounts({ available: 180, itemWidth: 44, gap: 2, count: 8, max: 4 })).toEqual({
      visible: 2,
      hidden: 6
    });
  });
  it("con `max` el tope vale también sin medida (no es esconder a ciegas: es la regla)", () => {
    expect(railOverflowCounts({ available: 0, itemWidth: 44, gap: 2, count: 8, max: 4 })).toEqual({
      visible: 4,
      hidden: 4
    });
  });
  it("descuenta lo que ya ocupan los divisores", () => {
    // 235 - 11 = 224 → floor(226 / 46) = 4 slots → 3 ítems + «Más».
    expect(railOverflowCounts({ available: 235, itemWidth: 44, gap: 2, count: 9, reserved: 11 })).toEqual({
      visible: 3,
      hidden: 6
    });
  });
});

describe("railVisibleByWidths (etiquetas enteras en una línea)", () => {
  // Ancho natural de cada ítem (etiqueta sin cortar + relleno), el del «Más» y 2px de separación.
  const base = { gap: 2, moreWidth: 44 };

  it("si las etiquetas no entran enteras, muestra MENOS ítems en vez de partirlas", () => {
    // 4 ítems de 60px + «Más» = 4·60 + 44 + 4·2 = 292 > 228: no entran. 3 + «Más» = 230 > 228. 2 + «Más» = 168.
    expect(railVisibleByWidths({ ...base, available: 228, widths: [60, 60, 60, 60, 60, 60], max: 4 })).toBe(
      2
    );
  });
  it("con anchos de piso táctil se comporta como el conteo por ancho de siempre", () => {
    expect(railVisibleByWidths({ ...base, available: 235, widths: Array(9).fill(44), max: 9 })).toBe(4);
  });
  it("si entran todos (y no pasan el tope) no hay «Más»", () => {
    expect(railVisibleByWidths({ ...base, available: 300, widths: [60, 60, 60, 60], max: 4 })).toBe(4);
  });
  it("cuenta el ancho del activo cuando sube al último lugar", () => {
    // Sin activo entran 2 cortos + «Más» (40+40+44+4 = 128). Con el activo largo (90) en el 2º lugar no:
    // 40 + 90 + 44 + 4 = 178 > 128, y ni el activo solo entra entero (136): queda él, con puntos suspensivos.
    const widths = [40, 40, 40, 40, 90];
    expect(railVisibleByWidths({ ...base, available: 128, widths, max: 4 })).toBe(2);
    expect(railVisibleByWidths({ ...base, available: 128, widths, max: 4, activeIndex: 4 })).toBe(1);
  });
  it("si ni un ítem entra entero, deja uno (el CSS lo corta con puntos suspensivos)", () => {
    expect(railVisibleByWidths({ ...base, available: 100, widths: [120, 120, 120], max: 4 })).toBe(1);
  });
  it("sin medida no esconde por ancho, pero el tope vale", () => {
    expect(railVisibleByWidths({ ...base, available: 0, widths: Array(8).fill(60), max: 4 })).toBe(4);
  });
});

describe("splitRailOverflow", () => {
  const item = (id: string, extra: Partial<KapiRailItem> = {}): KapiRailItem => ({
    id,
    label: id.toUpperCase(),
    icon: null,
    ...extra
  });
  const a = item("a");
  const b = item("b");
  const c = item("c");
  const d = item("d");
  const sep = { separator: true as const };

  it("sin ítems escondidos devuelve las mismas entradas", () => {
    const entries = [a, sep, b];
    expect(splitRailOverflow(entries, 2)).toEqual({ shown: entries, hidden: [] });
    expect(splitRailOverflow(entries, 5).shown).toBe(entries);
  });
  it("manda al menú los ítems que pasan el corte, en orden", () => {
    expect(splitRailOverflow([a, b, c, d], 2)).toEqual({ shown: [a, b], hidden: [c, d] });
  });
  it("conserva los divisores entre ítems visibles y descarta los que quedan colgando o escondidos", () => {
    expect(splitRailOverflow([a, sep, b, sep, c, d], 2)).toEqual({ shown: [a, sep, b], hidden: [c, d] });
    expect(splitRailOverflow([a, b, sep, c, sep, d], 3)).toEqual({ shown: [a, b, sep, c], hidden: [d] });
  });
  it("los divisores no cuentan como ítems", () => {
    expect(splitRailOverflow([sep, a, sep, b], 1).shown).toEqual([sep, a]);
  });
  it("si el activo quedó después del corte, toma el último lugar visible y el desplazado va al menú", () => {
    const e = item("e");
    expect(splitRailOverflow([a, b, c, d, e], 2, "e")).toEqual({ shown: [a, e], hidden: [b, c, d] });
    expect(splitRailOverflow([a, sep, b, c, d], 2, "d")).toEqual({ shown: [a, d], hidden: [b, c] });
  });
  it("un activo que ya está a la vista no mueve nada", () => {
    expect(splitRailOverflow([a, b, c, d], 2, "b")).toEqual({ shown: [a, b], hidden: [c, d] });
  });
  it("con un corte de cero esconde todo", () => {
    expect(splitRailOverflow([a, b], 0)).toEqual({ shown: [], hidden: [a, b] });
  });
});

describe("railOverflowState", () => {
  const plain = { id: "a", label: "A", icon: null };
  const noisy = { id: "n", label: "N", icon: null, badge: 3 };
  it("devuelve el ítem activo sólo si quedó escondido (su etiqueta nombra al «Más»)", () => {
    // Es el ítem y no un booleano a propósito: la etiqueta hace falta para el nombre accesible.
    expect(railOverflowState([plain, noisy], "n").current).toBe(noisy);
    expect(railOverflowState([plain, noisy], "x").current).toBeUndefined();
    expect(railOverflowState([plain, noisy], undefined).current).toBeUndefined();
    expect(railOverflowState([], "a").current).toBeUndefined();
  });
  it("pide atención sólo si algún escondido tiene un aviso que se dibuja", () => {
    expect(railOverflowState([plain, noisy], undefined).notice).toBe(noisy);
    expect(railOverflowState([plain], undefined).notice).toBeUndefined();
    // Un 0 no dibuja nada: no hay nada que atender.
    expect(railOverflowState([{ ...plain, badge: 0 }], undefined).notice).toBeUndefined();
    expect(railOverflowState([{ ...plain, badge: "dot" as const }], undefined).notice).toBeDefined();
  });
});
