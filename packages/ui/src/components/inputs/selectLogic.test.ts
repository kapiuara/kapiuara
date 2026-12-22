import { describe, expect, it } from "vitest";
import {
  toOptionList,
  withSelectedOptions,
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
  resolveVirtualMenu,
  SELECT_AUTO_VIRTUAL_THRESHOLD,
  selectedOptions,
  toggleValue,
  type KapiSelectEntry
} from "./selectLogic";

const ENTRIES: KapiSelectEntry[] = [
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
  it("con valores repetidos en las opciones gana la primera (como `find`)", () => {
    const first = { value: "x", label: "Primera" };
    expect(selectedOptions([first, { value: "x", label: "Segunda" }], ["x"])).toEqual([first]);
  });
  it("no recorre las opciones por cada valor: una sola pasada para armar el índice", () => {
    let reads = 0;
    const options = Array.from({ length: 500 }, (_, i) => ({
      get value() {
        reads += 1;
        return `o${i}`;
      },
      label: `Opción ${i}`
    }));
    const value = options.slice(250).map((_, i) => `o${250 + i}`);
    expect(selectedOptions(options, value)).toHaveLength(250);
    // Antes: un `find` por valor (≈ 250 × 375 lecturas). Ahora: una lectura por opción.
    expect(reads).toBeLessThanOrEqual(options.length * 2);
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

describe("initialActiveIndex con muchas seleccionadas", () => {
  it("no busca cada opción en la lista de valores: arma el conjunto una vez", () => {
    const options = Array.from({ length: 400 }, (_, i) => ({ value: `o${i}`, label: `Opción ${i}` }));
    const selected = ["o399", "o398"];
    let scans = 0;
    const counted = new Proxy(selected, {
      get: (target, key, receiver) => {
        if (key === "includes" || key === "indexOf") scans += 1;
        return Reflect.get(target, key, receiver) as unknown;
      }
    });
    expect(initialActiveIndex(options, counted)).toBe(398);
    expect(scans).toBe(0);
  });
});

describe("resolveVirtualMenu", () => {
  const big = SELECT_AUTO_VIRTUAL_THRESHOLD + 1;
  it("sin la prop, virtualiza sólo por encima del umbral", () => {
    expect(resolveVirtualMenu({ virtual: undefined, count: big })).toBe(true);
    expect(resolveVirtualMenu({ virtual: undefined, count: SELECT_AUTO_VIRTUAL_THRESHOLD })).toBe(false);
    expect(resolveVirtualMenu({ virtual: undefined, count: 0 })).toBe(false);
  });
  it("la prop explícita gana siempre", () => {
    expect(resolveVirtualMenu({ virtual: true, count: 3 })).toBe(true);
    expect(resolveVirtualMenu({ virtual: false, count: 50_000 })).toBe(false);
    expect(resolveVirtualMenu({ virtual: true, count: 3, contentSized: true, customRows: true })).toBe(true);
  });
  it("no se activa solo si el menú toma el ancho de sus opciones o las filas son de `renderOption`", () => {
    expect(resolveVirtualMenu({ virtual: undefined, count: big, contentSized: true })).toBe(false);
    expect(resolveVirtualMenu({ virtual: undefined, count: big, customRows: true })).toBe(false);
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

describe("withSelectedOptions", () => {
  const ana = { value: "42", label: "Ana Pérez" };
  const bruno = { value: "1", label: "Bruno Díaz" };

  it("fills the values without a known option from the supplied ones, in value order", () => {
    expect(withSelectedOptions([bruno], ["42", "1"], [ana])).toEqual([ana, bruno]);
    expect(withSelectedOptions([], "42", [ana])).toEqual([ana]);
  });

  it("a known option wins over the supplied one for the same value", () => {
    const fresh = { value: "42", label: "Ana Pérez Ríos" };
    expect(withSelectedOptions([fresh], "42", [ana])).toEqual([fresh]);
  });

  it("returns the same list when nothing is missing or nothing was supplied", () => {
    const known = [bruno];
    expect(withSelectedOptions(known, "1", [ana])).toBe(known);
    expect(withSelectedOptions(known, ["1", "42"], [])).toBe(known);
    expect(withSelectedOptions(known, ["1", "9"], [ana])).toBe(known);
  });

  it("ignores supplied options that are not part of the value", () => {
    expect(withSelectedOptions([], null, [ana])).toEqual([]);
    expect(withSelectedOptions([], "1", [ana])).toEqual([]);
  });
});

describe("toOptionList", () => {
  it("accepts one option, a list, or nothing", () => {
    const ana = { value: "42", label: "Ana Pérez" };
    expect(toOptionList(ana)).toEqual([ana]);
    expect(toOptionList([ana])).toEqual([ana]);
    expect(toOptionList(null)).toEqual([]);
    expect(toOptionList(undefined)).toEqual([]);
  });
});
