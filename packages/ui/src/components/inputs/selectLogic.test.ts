import { describe, expect, it } from "vitest";
import {
  displayLabel,
  filterOptions,
  findTypeaheadIndex,
  flattenOptions,
  indexEntries,
  initialActiveIndex,
  isGroup,
  nextActiveIndex,
  normalizeText,
  normalizeValue,
  placeMenu,
  selectedOptions,
  toggleValue,
  type KapiuaraSelectEntry
} from "./selectLogic";

const ENTRIES: KapiuaraSelectEntry[] = [
  { value: "jose", label: "José" },
  {
    label: "Carreras",
    options: [
      { value: "arq", label: "Arquitectura" },
      { value: "med", label: "Medicina", disabled: true },
      { value: "inf", label: "Ingeniería" }
    ]
  },
  { value: "otro", label: "Otro" }
];

describe("normalizeText", () => {
  it("quita acentos y pasa a minúsculas", () => {
    expect(normalizeText("JOSÉ Ñandú")).toBe("jose nandu");
    expect(normalizeText("")).toBe("");
  });
});

describe("isGroup / flattenOptions", () => {
  it("distingue grupos de opciones", () => {
    expect(isGroup(ENTRIES[1]!)).toBe(true);
    expect(isGroup(ENTRIES[0]!)).toBe(false);
  });
  it("aplana en orden visual", () => {
    expect(flattenOptions(ENTRIES).map((o) => o.value)).toEqual(["jose", "arq", "med", "inf", "otro"]);
  });
  it("lista vacía", () => {
    expect(flattenOptions([])).toEqual([]);
  });
  it("grupo vacío no aporta opciones", () => {
    expect(flattenOptions([{ label: "G", options: [] }])).toEqual([]);
  });
});

describe("filterOptions", () => {
  it("query vacía o en blanco devuelve todo", () => {
    expect(filterOptions(ENTRIES, "")).toHaveLength(3);
    expect(filterOptions(ENTRIES, "   ")).toHaveLength(3);
  });
  it("ignora acentos y mayúsculas: jose -> José", () => {
    expect(flattenOptions(filterOptions(ENTRIES, "jose")).map((o) => o.value)).toEqual(["jose"]);
    expect(flattenOptions(filterOptions(ENTRIES, "INGENIERIA")).map((o) => o.value)).toEqual(["inf"]);
  });
  it("matchea por substring", () => {
    expect(flattenOptions(filterOptions(ENTRIES, "ra")).map((o) => o.value)).toEqual(["arq"]);
  });
  it("conserva el grupo solo con las opciones que matchean y descarta grupos vacíos", () => {
    const r = filterOptions(ENTRIES, "arq");
    expect(r).toHaveLength(1);
    expect(isGroup(r[0]!) && r[0].options.map((o) => o.value)).toEqual(["arq"]);
    expect(filterOptions(ENTRIES, "zzz")).toEqual([]);
  });
  it("no muta la entrada", () => {
    filterOptions(ENTRIES, "arq");
    expect(flattenOptions(ENTRIES)).toHaveLength(5);
  });
});

describe("nextActiveIndex", () => {
  const items = [{}, { disabled: true }, {}, {}];
  it("avanza saltando deshabilitadas", () => {
    expect(nextActiveIndex(0, "next", items)).toBe(2);
  });
  it("hace wrap al final y al principio", () => {
    expect(nextActiveIndex(3, "next", items)).toBe(0);
    expect(nextActiveIndex(0, "prev", items)).toBe(3);
  });
  it("desde -1: next -> primera, prev -> última", () => {
    expect(nextActiveIndex(-1, "next", items)).toBe(0);
    expect(nextActiveIndex(-1, "prev", items)).toBe(3);
  });
  it("Home/End saltan a los bordes habilitados", () => {
    const edge = [{ disabled: true }, {}, {}, { disabled: true }];
    expect(nextActiveIndex(2, "first", edge)).toBe(1);
    expect(nextActiveIndex(1, "last", edge)).toBe(2);
  });
  it("vacío o todo deshabilitado -> -1", () => {
    expect(nextActiveIndex(-1, "next", [])).toBe(-1);
    expect(nextActiveIndex(0, "first", [{ disabled: true }])).toBe(-1);
    expect(nextActiveIndex(0, "last", [{ disabled: true }, { disabled: true }])).toBe(-1);
    expect(nextActiveIndex(0, "prev", [{ disabled: true }])).toBe(-1);
  });
  it("índice fuera de rango se trata como sin activo", () => {
    expect(nextActiveIndex(99, "next", items)).toBe(0);
  });
  it("una sola opción habilitada: se queda ahí", () => {
    expect(nextActiveIndex(0, "next", [{}])).toBe(0);
  });
});

describe("normalizeValue / toggleValue", () => {
  it("normaliza según el modo", () => {
    expect(normalizeValue(undefined, true)).toEqual([]);
    expect(normalizeValue("a", true)).toEqual(["a"]);
    expect(normalizeValue(["a", "b"], false)).toBe("a");
    expect(normalizeValue([], false)).toBeNull();
    expect(normalizeValue(undefined, false)).toBeNull();
  });
  it("simple: devuelve la opción elegida", () => {
    expect(toggleValue(null, "a", false)).toBe("a");
    expect(toggleValue("b", "a", false)).toBe("a");
  });
  it("múltiple: agrega y quita", () => {
    expect(toggleValue([], "a", true)).toEqual(["a"]);
    expect(toggleValue(["a"], "b", true)).toEqual(["a", "b"]);
    expect(toggleValue(["a", "b"], "a", true)).toEqual(["b"]);
    expect(toggleValue(null, "a", true)).toEqual(["a"]);
  });
  it("no muta el array original", () => {
    const orig = ["a"];
    toggleValue(orig, "b", true);
    expect(orig).toEqual(["a"]);
  });
});

describe("selectedOptions / displayLabel", () => {
  it("simple, múltiple y valores desconocidos", () => {
    expect(selectedOptions(ENTRIES, "arq").map((o) => o.label)).toEqual(["Arquitectura"]);
    expect(selectedOptions(ENTRIES, ["inf", "jose", "nope"]).map((o) => o.value)).toEqual(["inf", "jose"]);
    expect(selectedOptions(ENTRIES, null)).toEqual([]);
    expect(selectedOptions(ENTRIES, undefined)).toEqual([]);
  });
  it("displayLabel usa el placeholder si no hay selección", () => {
    expect(displayLabel([], "Seleccionar…")).toBe("Seleccionar…");
    expect(displayLabel([{ label: "A" }, { label: "B" }], "x")).toBe("A, B");
  });
});

describe("initialActiveIndex", () => {
  const flat = flattenOptions(ENTRIES);
  it("prefiere la seleccionada habilitada", () => {
    expect(initialActiveIndex(flat, ["inf"])).toBe(3);
  });
  it("ignora seleccionadas deshabilitadas y cae a la primera habilitada", () => {
    expect(initialActiveIndex(flat, ["med"])).toBe(0);
  });
  it("bordes pedidos", () => {
    expect(initialActiveIndex(flat, ["inf"], "first")).toBe(0);
    expect(initialActiveIndex(flat, [], "last")).toBe(4);
    expect(initialActiveIndex([], [])).toBe(-1);
  });
});

describe("findTypeaheadIndex", () => {
  const flat = flattenOptions(ENTRIES);
  it("encuentra por prefijo sin acentos", () => {
    expect(findTypeaheadIndex(flat, "j", -1)).toBe(0);
    expect(findTypeaheadIndex(flat, "ing", 0)).toBe(3);
  });
  it("salta deshabilitadas", () => {
    expect(findTypeaheadIndex(flat, "med", -1)).toBe(-1);
  });
  it("una letra cicla desde la siguiente", () => {
    const items = [
      { value: "1", label: "Ana" },
      { value: "2", label: "Axel" }
    ];
    expect(findTypeaheadIndex(items, "a", 0)).toBe(1);
    expect(findTypeaheadIndex(items, "a", 1)).toBe(0);
  });
  it("buffer vacío o lista vacía -> -1", () => {
    expect(findTypeaheadIndex(flat, "", 0)).toBe(-1);
    expect(findTypeaheadIndex([], "a", 0)).toBe(-1);
  });
});

describe("indexEntries", () => {
  it("numera las opciones como la lista aplanada", () => {
    const rows = indexEntries(ENTRIES);
    expect(rows.map((r) => r.kind)).toEqual(["option", "group", "option"]);
    const group = rows[1]!;
    expect(group.kind === "group" && group.items.map((i) => i.index)).toEqual([1, 2, 3]);
    const last = rows[2]!;
    expect(last.kind === "option" && last.item.index).toBe(4);
  });
});

describe("placeMenu", () => {
  const rect = { top: 100, bottom: 140, left: 20, width: 200 };
  it("abre hacia abajo si entra", () => {
    expect(placeMenu(rect, 150, 800)).toEqual({ top: 146, left: 20, width: 200, placement: "bottom" });
  });
  it("se da vuelta si no entra abajo y arriba hay más lugar", () => {
    const r = { top: 600, bottom: 640, left: 0, width: 100 };
    expect(placeMenu(r, 200, 700)).toMatchObject({ top: 394, placement: "top" });
  });
  it("se queda abajo si arriba tampoco hay más lugar", () => {
    expect(placeMenu({ top: 10, bottom: 50, left: 0, width: 100 }, 400, 200).placement).toBe("bottom");
  });
  it("ancho inválido -> 0", () => {
    expect(placeMenu({ ...rect, width: Number.NaN }, 0, 800).width).toBe(0);
  });
});
