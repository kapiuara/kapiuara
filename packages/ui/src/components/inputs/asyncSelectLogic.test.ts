import { describe, expect, it } from "vitest";
import {
  CREATE_VALUE,
  createLoadSequencer,
  isCreateRow,
  menuItems,
  mergeKnownOptions,
  selectedFromKnown,
  showCreateOption,
  withCreated
} from "./asyncSelectLogic";
import type { KapiSelectEntry, KapiSelectOption } from "./selectLogic";

const ENTRIES: KapiSelectEntry[] = [
  { value: "jose", label: "José" },
  { label: "Sedes", options: [{ value: "slt", label: "Salto" }] }
];

describe("showCreateOption", () => {
  it("query vacía o solo espacios: no ofrece crear", () => {
    expect(showCreateOption(ENTRIES, "")).toBe(false);
    expect(showCreateOption(ENTRIES, "   ")).toBe(false);
  });

  it("coincidencia exacta sin acentos ni mayúsculas (también dentro de grupos): no ofrece crear", () => {
    expect(showCreateOption(ENTRIES, "jose")).toBe(false);
    expect(showCreateOption(ENTRIES, "  SALTO ")).toBe(false);
  });

  it("coincidencia parcial o ninguna: ofrece crear", () => {
    expect(showCreateOption(ENTRIES, "jos")).toBe(true);
    expect(showCreateOption(ENTRIES, "Paysandú")).toBe(true);
    expect(showCreateOption([], "x")).toBe(true);
  });
});

describe("mergeKnownOptions", () => {
  it("agrega opciones (aplanando grupos) sin perder las conocidas", () => {
    const start = new Map<string, KapiSelectOption>([["a", { value: "a", label: "Alfa" }]]);
    const next = mergeKnownOptions(start, ENTRIES);
    expect([...next.keys()]).toEqual(["a", "jose", "slt"]);
    expect(next.get("slt")?.label).toBe("Salto");
    expect(start.size).toBe(1);
  });

  it("la versión nueva de una opción reemplaza a la anterior", () => {
    const start = new Map<string, KapiSelectOption>([["jose", { value: "jose", label: "Jose viejo" }]]);
    expect(mergeKnownOptions(start, ENTRIES).get("jose")?.label).toBe("José");
  });

  it("sin cambios devuelve el mismo Map (no fuerza un render)", () => {
    const start = mergeKnownOptions(new Map(), ENTRIES);
    expect(mergeKnownOptions(start, ENTRIES)).toBe(start);
    expect(mergeKnownOptions(start, [{ value: "jose", label: "José" }])).toBe(start);
    expect(mergeKnownOptions(start, [])).toBe(start);
  });
});

describe("selectedFromKnown", () => {
  const known = mergeKnownOptions(new Map(), ENTRIES);

  it("resuelve en el orden del valor y descarta los desconocidos", () => {
    expect(selectedFromKnown(known, ["slt", "nope", "jose"]).map((o) => o.label)).toEqual(["Salto", "José"]);
  });

  it("valor simple y vacío", () => {
    expect(selectedFromKnown(known, "jose").map((o) => o.value)).toEqual(["jose"]);
    expect(selectedFromKnown(known, null)).toEqual([]);
    expect(selectedFromKnown(known, undefined)).toEqual([]);
  });
});

describe("withCreated", () => {
  it("simple: el valor pasa a ser el creado", () => {
    expect(withCreated("a", "nuevo", false)).toBe("nuevo");
    expect(withCreated(null, "nuevo", false)).toBe("nuevo");
  });

  it("múltiple: lo agrega al final y nunca lo quita si ya estaba", () => {
    expect(withCreated(["a"], "nuevo", true)).toEqual(["a", "nuevo"]);
    expect(withCreated(["nuevo", "a"], "nuevo", true)).toEqual(["nuevo", "a"]);
    expect(withCreated(null, "nuevo", true)).toEqual(["nuevo"]);
  });

  it("múltiple: si ya estaba devuelve una copia, no el arreglo de entrada (puede ser `as const`)", () => {
    const value = ["nuevo", "a"] as const;
    const next = withCreated(value, "nuevo", true);
    expect(next).toEqual(["nuevo", "a"]);
    expect(next).not.toBe(value);
  });
});

describe("createLoadSequencer", () => {
  it("cada start aborta el pedido anterior y lo vuelve viejo", () => {
    const seq = createLoadSequencer();
    const first = seq.start();
    expect(first.isCurrent()).toBe(true);
    const second = seq.start();
    expect(first.signal.aborted).toBe(true);
    expect(first.isCurrent()).toBe(false);
    expect(second.signal.aborted).toBe(false);
    expect(second.isCurrent()).toBe(true);
  });

  it("cancel aborta el pedido en curso sin empezar otro", () => {
    const seq = createLoadSequencer();
    const req = seq.start();
    seq.cancel();
    expect(req.signal.aborted).toBe(true);
    expect(req.isCurrent()).toBe(false);
    expect(() => seq.cancel()).not.toThrow();
  });
});

describe("menuItems", () => {
  it("aplana y agrega la fila Crear al final cuando corresponde", () => {
    const items = menuItems(ENTRIES, "Paysandú", true, "Crear “Paysandú”");
    expect(items.map((o) => o.label)).toEqual(["José", "Salto", "Crear “Paysandú”"]);
    expect(items.at(-1)?.value).toBe(CREATE_VALUE);
    expect(isCreateRow(items.at(-1)!)).toBe(true);
    expect(isCreateRow(items[0]!)).toBe(false);
  });

  it("sin permiso de crear, con coincidencia exacta o query vacía: solo las opciones", () => {
    expect(menuItems(ENTRIES, "Paysandú", false, "x")).toHaveLength(2);
    expect(menuItems(ENTRIES, "salto", true, "x")).toHaveLength(2);
    expect(menuItems(ENTRIES, " ", true, "x")).toHaveLength(2);
  });

  it("sin opciones y con query: la única fila es Crear", () => {
    expect(menuItems([], "nuevo", true, "Crear “nuevo”").map((o) => o.value)).toEqual([CREATE_VALUE]);
  });
});
