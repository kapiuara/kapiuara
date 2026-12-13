import { afterEach, describe, expect, it, vi } from "vitest";
import { placePopover } from "../overlays/popoverLogic";
import {
  isBoundedColumn,
  applyRangeSelection,
  selectOnlyWithin,
  rowSelectLabel,
  buildCsv,
  csvCell,
  csvFileName,
  csvHeaderOf,
  filterRows,
  filterColumnOptions,
  filterSearchColumns,
  isFilterActive,
  filterTerms,
  normalizeFilterText,
  rowMatchesFilter,
  CHECKBOX_COL_WIDTH,
  rangeBetween,
  setSidePins,
  COLUMNS_PANEL_ESTIMATE,
  COLUMNS_PANEL_PLACEMENT,
  columnsPanelMaxHeight,
  columnsPanelPosition,
  compareSortValues,
  computePagination,
  computeStickyOffsets,
  lastStickyIndex,
  clampColumnWidth,
  computeVisibleRange,
  nextScrollWindow,
  effectiveColumnWidth,
  resizeColumn,
  toggleColumnVisibility,
  visibleColumnsOf,
  pinColumns,
  stickyKeysOf,
  setColumnPin,
  computeStickyRightOffsets,
  firstRightStickyIndex,
  tableWrapClass,
  headerMenuActions,
  EXPANDER_COL_WIDTH,
  nextSortState,
  flipSortDirection,
  sortFromSelect,
  selectionState,
  sortRows,
  sortRowsByColumn,
  paginateRows,
  toggleAllIds,
  toggleId
} from "./tableLogic";

describe("computeStickyOffsets", () => {
  it("acumula el ancho de las sticky; las demás son undefined", () => {
    const cols = [
      { sticky: true, width: 100 },
      { width: 80 },
      { sticky: true, width: 120 },
      { sticky: true }
    ];
    expect(computeStickyOffsets(cols, 0)).toEqual([0, undefined, 100, 220]);
  });
  it("arranca en 46 con checkbox", () => {
    expect(
      computeStickyOffsets(
        [
          { sticky: true, width: 90 },
          { sticky: true, width: 90 }
        ],
        CHECKBOX_COL_WIDTH
      )
    ).toEqual([46, 136]);
  });
  it("sticky sin width usa 170", () => {
    expect(computeStickyOffsets([{ sticky: true }, { sticky: true }])).toEqual([0, 170]);
  });
  it("las fijas a la derecha no cuentan para la izquierda", () => {
    expect(
      computeStickyOffsets([
        { sticky: "left", width: 100 },
        { sticky: "right", width: 80 },
        { sticky: true, width: 50 }
      ])
    ).toEqual([0, undefined, 100]);
  });
});

describe("computeStickyRightOffsets", () => {
  it("acumula desde el borde derecho, arrancando en el ancho de Acciones", () => {
    expect(
      computeStickyRightOffsets(
        [
          { width: 90 },
          { sticky: "right", width: 100 },
          { sticky: true, width: 60 },
          { sticky: "right", width: 80 }
        ],
        56
      )
    ).toEqual([undefined, 136, undefined, 56]);
  });
  it("sin Acciones arranca en 0 y sin width usa 170", () => {
    expect(computeStickyRightOffsets([{ sticky: "right" }, { sticky: "right" }])).toEqual([170, 0]);
  });
});

describe("computeStickyOffsets con expansor", () => {
  it("arranca después del checkbox y del expansor", () => {
    expect(
      computeStickyOffsets([{ sticky: true, width: 90 }], CHECKBOX_COL_WIDTH + EXPANDER_COL_WIDTH)
    ).toEqual([90]);
  });
});

describe("lastStickyIndex", () => {
  it("devuelve -1 cuando no hay columnas sticky", () => {
    expect(lastStickyIndex([{}, { sticky: false }, {}])).toBe(-1);
  });
  it("devuelve el índice de la última sticky (fijas contiguas)", () => {
    expect(lastStickyIndex([{ sticky: true }, { sticky: true }, {}, {}])).toBe(1);
  });
  it("toma la última aunque haya una no-sticky en el medio", () => {
    expect(lastStickyIndex([{ sticky: true }, {}, { sticky: true }, {}])).toBe(2);
  });
  it("solo mira las fijas a la izquierda", () => {
    expect(lastStickyIndex([{ sticky: "left" }, {}, { sticky: "right" }])).toBe(0);
  });
});

describe("firstRightStickyIndex", () => {
  it("la primera fija a la derecha dibuja la sombra; -1 si no hay", () => {
    expect(firstRightStickyIndex([{ sticky: true }, {}, { sticky: "right" }, { sticky: "right" }])).toBe(2);
    expect(firstRightStickyIndex([{ sticky: true }, {}])).toBe(-1);
  });
});

describe("computePagination", () => {
  it("página del medio: from/to", () => {
    const p = computePagination({ page: 2, pageSize: 10, total: 45 });
    expect(p).toMatchObject({ page: 2, totalPages: 5, from: 11, to: 20, canPrev: true, canNext: true });
  });
  it("página mayor al total se acota a la última", () => {
    const p = computePagination({ page: 99, pageSize: 10, total: 45 });
    expect(p.page).toBe(5);
    expect(p.from).toBe(41);
    expect(p.canNext).toBe(false);
  });
  it("página menor a 1 se acota a la primera", () => {
    expect(computePagination({ page: 0, pageSize: 10, total: 45 }).page).toBe(1);
  });
  it("total 0: sin rango y sin navegación", () => {
    expect(computePagination({ page: 1, pageSize: 10, total: 0 })).toEqual({
      totalPages: 1,
      from: 0,
      to: 0,
      canPrev: false,
      canNext: false,
      page: 1
    });
  });
  it("última página parcial", () => {
    const p = computePagination({ page: 5, pageSize: 10, total: 45 });
    expect(p.from).toBe(41);
    expect(p.to).toBe(45);
  });
  it("pageSize < 1 se protege", () => {
    const p = computePagination({ page: 1, pageSize: 0, total: 3 });
    expect(p.totalPages).toBe(3);
    expect(p.to).toBe(1);
  });
  it("canPrev false en la primera, canNext false en la última", () => {
    expect(computePagination({ page: 1, pageSize: 10, total: 45 })).toMatchObject({
      canPrev: false,
      canNext: true
    });
    expect(computePagination({ page: 5, pageSize: 10, total: 45 })).toMatchObject({
      canPrev: true,
      canNext: false
    });
  });
});

describe("computeVisibleRange", () => {
  const base = { total: 1000, rowHeight: 46, viewHeight: 460 };
  it("arriba de todo: sin padTop, buffer abajo", () => {
    const r = computeVisibleRange({ ...base, scrollTop: 0 });
    expect(r.start).toBe(0);
    expect(r.end).toBe(10 + 12);
    expect(r.padTop).toBe(0);
    expect(r.padBottom).toBe((1000 - 22) * 46);
  });
  it("a mitad: arranca buffer filas antes", () => {
    const r = computeVisibleRange({ ...base, scrollTop: 46 * 100 });
    expect(r.start).toBe(94);
    expect(r.end).toBe(94 + 22);
    expect(r.padTop).toBe(94 * 46);
  });
  it("padTop + filas + padBottom conserva el alto total", () => {
    const r = computeVisibleRange({ ...base, scrollTop: 12345 });
    expect(r.padTop + (r.end - r.start) * 46 + r.padBottom).toBe(1000 * 46);
  });
  it("al final topea en total", () => {
    const r = computeVisibleRange({ ...base, scrollTop: 46 * 5000 });
    expect(r.end).toBe(1000);
    expect(r.padBottom).toBe(0);
    expect(r.start).toBeLessThanOrEqual(1000);
  });
  it("sin filas o rowHeight inválido no rompe", () => {
    expect(computeVisibleRange({ ...base, total: 0, scrollTop: 0 })).toEqual({
      start: 0,
      end: 0,
      padTop: 0,
      padBottom: 0
    });
    expect(computeVisibleRange({ ...base, rowHeight: 0, scrollTop: 0 }).end).toBe(1000);
  });
});

describe("compareSortValues", () => {
  it("ordena textos según `locale` (sv: ä va después de z; de: junto a la a)", () => {
    expect(compareSortValues("ä", "z", "asc", "sv")).toBeGreaterThan(0);
    expect(compareSortValues("ä", "z", "asc", "de")).toBeLessThan(0);
    expect(sortRows(["ä", "z", "a"], (v) => v, "asc", "sv")).toEqual(["a", "z", "ä"]);
  });
  it("un `locale` mal formado no rompe el orden: cae al del runtime", () => {
    expect(() => compareSortValues("a", "b", "asc", "en_US")).not.toThrow();
    expect(compareSortValues("a", "b", "asc", "en_US")).toBeLessThan(0);
    expect(sortRows(["b", "a"], (v) => v, "asc", "")).toEqual(["a", "b"]);
  });

  it("números numéricamente", () => {
    expect(compareSortValues(2, 10)).toBeLessThan(0);
    expect(compareSortValues(2, 10, "desc")).toBeGreaterThan(0);
  });
  it("texto natural e insensible a mayúsculas/acentos", () => {
    expect(compareSortValues("a2", "a10")).toBeLessThan(0);
    expect(compareSortValues("árbol", "Arbol")).toBe(0);
  });
  it("fechas y booleanos", () => {
    expect(compareSortValues(new Date(2020, 0, 1), new Date(2021, 0, 1))).toBeLessThan(0);
    expect(compareSortValues(false, true)).toBeLessThan(0);
  });
  it("vacíos siempre al final, también en desc", () => {
    expect(compareSortValues(null, 1)).toBeGreaterThan(0);
    expect(compareSortValues(null, 1, "desc")).toBeGreaterThan(0);
    expect(compareSortValues(undefined, NaN)).toBe(0);
    expect(compareSortValues(1, undefined, "desc")).toBeLessThan(0);
  });
});

describe("sortRows", () => {
  const rows = [
    { id: 1, n: 3, t: "b" },
    { id: 2, n: null, t: "a" },
    { id: 3, n: 1, t: "b" },
    { id: 4, n: 3, t: "c" }
  ];
  it("asc con vacíos al final y sin mutar", () => {
    const copy = [...rows];
    expect(sortRows(rows, (r) => r.n, "asc").map((r) => r.id)).toEqual([3, 1, 4, 2]);
    expect(rows).toEqual(copy);
  });
  it("desc mantiene vacíos al final", () => {
    expect(sortRows(rows, (r) => r.n, "desc").map((r) => r.id)).toEqual([1, 4, 3, 2]);
  });
  it("es estable en empates", () => {
    expect(sortRows(rows, (r) => r.t, "asc").map((r) => r.id)).toEqual([2, 1, 3, 4]);
    expect(sortRows(rows, (r) => r.t, "desc").map((r) => r.id)).toEqual([4, 1, 3, 2]);
  });
});

describe("sortRowsByColumn", () => {
  type P = { id: number; name: string; age: number | null; born: string };
  const people: P[] = [
    { id: 1, name: "bruno", age: 30, born: "2001" },
    { id: 2, name: "Ana", age: null, born: "1990" },
    { id: 3, name: "carla", age: 25, born: "1999" }
  ];
  const cols = [
    { key: "name", sortable: true },
    { key: "age", sortable: true },
    { key: "born", sortable: true, sortValue: (p: P) => -Number(p.born) },
    { key: "id" }
  ];
  it("ordena por el valor de la celda de la columna (texto natural, vacíos al final)", () => {
    expect(sortRowsByColumn(people, cols, { key: "name", direction: "asc" }).map((p) => p.id)).toEqual([
      2, 1, 3
    ]);
    expect(sortRowsByColumn(people, cols, { key: "age", direction: "desc" }).map((p) => p.id)).toEqual([
      1, 3, 2
    ]);
  });
  it("usa sortValue cuando la columna lo trae", () => {
    expect(sortRowsByColumn(people, cols, { key: "born", direction: "asc" }).map((p) => p.id)).toEqual([
      1, 3, 2
    ]);
  });
  it("sin orden, columna inexistente o no ordenable: las filas tal cual (misma referencia)", () => {
    expect(sortRowsByColumn(people, cols, null)).toBe(people);
    expect(sortRowsByColumn(people, cols, undefined)).toBe(people);
    expect(sortRowsByColumn(people, cols, { key: "nope", direction: "asc" })).toBe(people);
    expect(sortRowsByColumn(people, cols, { key: "id", direction: "asc" })).toBe(people);
  });
});

describe("paginateRows", () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  it("devuelve la página pedida (páginas desde 1)", () => {
    expect(paginateRows(items, 1, 3)).toEqual([1, 2, 3]);
    expect(paginateRows(items, 3, 3)).toEqual([7]);
  });
  it("acota la página al rango válido, igual que computePagination", () => {
    expect(paginateRows(items, 9, 3)).toEqual([7]);
    expect(paginateRows(items, 0, 3)).toEqual([1, 2, 3]);
    expect(paginateRows([], 2, 3)).toEqual([]);
  });
  it("un pageSize menor a 1 cuenta como 1", () => {
    expect(paginateRows(items, 2, 0)).toEqual([2]);
  });
});

describe("sortFromSelect / flipSortDirection (el «Ordenar por» del modo tarjeta)", () => {
  it("elegir una columna nueva ordena ascendente; la vacía quita el orden", () => {
    expect(sortFromSelect(null, "name")).toEqual({ key: "name", direction: "asc" });
    expect(sortFromSelect({ key: "age", direction: "desc" }, "name")).toEqual({
      key: "name",
      direction: "asc"
    });
    expect(sortFromSelect({ key: "age", direction: "desc" }, "")).toBeNull();
  });
  it("volver a elegir la misma columna conserva la dirección", () => {
    expect(sortFromSelect({ key: "age", direction: "desc" }, "age")).toEqual({
      key: "age",
      direction: "desc"
    });
  });
  it("el botón de dirección la invierte, y sin orden no hace nada", () => {
    expect(flipSortDirection({ key: "age", direction: "asc" })).toEqual({ key: "age", direction: "desc" });
    expect(flipSortDirection({ key: "age", direction: "desc" })).toEqual({ key: "age", direction: "asc" });
    expect(flipSortDirection(null)).toBeNull();
  });
});

describe("nextSortState", () => {
  it("cicla asc → desc → ninguno", () => {
    const a = nextSortState(null, "x");
    expect(a).toEqual({ key: "x", direction: "asc" });
    const d = nextSortState(a, "x");
    expect(d).toEqual({ key: "x", direction: "desc" });
    expect(nextSortState(d, "x")).toBeNull();
  });
  it("otra columna reinicia en asc", () => {
    expect(nextSortState({ key: "x", direction: "desc" }, "y")).toEqual({ key: "y", direction: "asc" });
  });
});

describe("selección", () => {
  const ids = [1, 2, 3];
  it("selectionState: none / some / all", () => {
    expect(selectionState(ids, new Set())).toBe("none");
    expect(selectionState(ids, new Set([2]))).toBe("some");
    expect(selectionState(ids, new Set([1, 2, 3, 99]))).toBe("all");
    expect(selectionState([], new Set([1]))).toBe("none");
  });
  it("toggleId no muta", () => {
    const s = new Set([1]);
    expect([...toggleId(s, 2)]).toEqual([1, 2]);
    expect([...toggleId(s, 1)]).toEqual([]);
    expect([...s]).toEqual([1]);
  });
  it("toggleAllIds: parcial suma todas; completo las quita; conserva ajenas", () => {
    expect([...toggleAllIds(new Set([2]), ids)].sort()).toEqual([1, 2, 3]);
    expect([...toggleAllIds(new Set([1, 2, 3, 99]), ids)]).toEqual([99]);
    expect([...toggleAllIds(new Set<number>(), ids)].sort()).toEqual([1, 2, 3]);
  });
  it("selectOnlyWithin: reemplaza lo de adentro y conserva los ids ajenos", () => {
    const next = selectOnlyWithin(new Set([1, 99]), ids, [2, 3]);
    expect([...next].sort((x, y) => x - y)).toEqual([2, 3, 99]);
  });
  it("selectOnlyWithin: nextIds vacío limpia sólo lo de adentro y no muta", () => {
    const s = new Set([1, 2, 99]);
    expect([...selectOnlyWithin(s, ids, [])]).toEqual([99]);
    expect([...s]).toEqual([1, 2, 99]);
  });
});

describe("visibilidad de columnas", () => {
  const cols = [{ key: "a" }, { key: "b" }, { key: "c" }];
  it("oculta sólo las marcadas en false", () => {
    expect(visibleColumnsOf(cols, { b: false, c: true }).map((c) => c.key)).toEqual(["a", "c"]);
    expect(visibleColumnsOf(cols, undefined)).toHaveLength(3);
  });
  it("toggle alterna y no muta", () => {
    const v = { a: true };
    expect(toggleColumnVisibility(v, "a")).toEqual({ a: false });
    expect(toggleColumnVisibility({ a: false }, "a")).toEqual({ a: true });
    expect(toggleColumnVisibility(undefined, "b")).toEqual({ b: false });
    expect(v).toEqual({ a: true });
  });
  it("una columna oculta no suma a los offsets sticky", () => {
    const sticky = [
      { key: "a", sticky: true, width: 100 },
      { key: "b", sticky: true, width: 50 },
      { key: "c", sticky: true, width: 70 }
    ];
    const vis = visibleColumnsOf(sticky, { b: false });
    expect(computeStickyOffsets(vis, 0)).toEqual([0, 100]);
  });
});

describe("redimensionado de columnas", () => {
  it("clampColumnWidth respeta el mínimo y redondea", () => {
    expect(clampColumnWidth(20, 60)).toBe(60);
    expect(clampColumnWidth(100.6, 60)).toBe(101);
    expect(clampColumnWidth(10)).toBe(60);
  });
  it("effectiveColumnWidth prefiere el override", () => {
    expect(effectiveColumnWidth({ key: "a", width: 100 }, { a: 140 })).toBe(140);
    expect(effectiveColumnWidth({ key: "a", width: 100 }, {})).toBe(100);
    expect(effectiveColumnWidth({ key: "a" }, undefined)).toBeUndefined();
  });
  it("resizeColumn suma el delta, acota en el mínimo y no muta", () => {
    const w = { b: 90 };
    expect(resizeColumn(w, "a", 100, 30, 60)).toEqual({ b: 90, a: 130 });
    expect(resizeColumn(w, "a", 100, -80, 60)).toEqual({ b: 90, a: 60 });
    expect(w).toEqual({ b: 90 });
  });
  it("los offsets sticky usan el ancho redimensionado", () => {
    const cols = [
      { key: "a", sticky: true, width: 100 },
      { key: "b", sticky: true, width: 80 }
    ];
    const eff = cols.map((c) => ({ ...c, width: effectiveColumnWidth(c, { a: 150 }) }));
    expect(computeStickyOffsets(eff, 0)).toEqual([0, 150]);
  });
});

describe("rangeBetween", () => {
  const ids = ["a", "b", "c", "d", "e"];
  it("rango hacia adelante (inclusivo)", () => {
    expect(rangeBetween(ids, "b", "d")).toEqual(["b", "c", "d"]);
  });
  it("rango hacia atrás da el mismo tramo", () => {
    expect(rangeBetween(ids, "d", "b")).toEqual(["b", "c", "d"]);
  });
  it("ancla igual al destino devuelve un solo id", () => {
    expect(rangeBetween(ids, "c", "c")).toEqual(["c"]);
  });
  it("devuelve [] si falta alguno de los ids", () => {
    expect(rangeBetween(ids, "x", "c")).toEqual([]);
    expect(rangeBetween(ids, "c", "x")).toEqual([]);
  });
});

describe("applyRangeSelection", () => {
  it("suma el tramo conservando lo de afuera y sin mutar", () => {
    const sel = new Set(["a", "z"]);
    const next = applyRangeSelection(sel, ["b", "c"], true);
    expect([...next].sort()).toEqual(["a", "b", "c", "z"]);
    expect([...sel].sort()).toEqual(["a", "z"]);
  });
  it("quita el tramo conservando lo de afuera", () => {
    const next = applyRangeSelection(new Set(["a", "b", "c", "z"]), ["b", "c"], false);
    expect([...next].sort()).toEqual(["a", "z"]);
  });
});

describe("nextScrollWindow", () => {
  const opts = { total: 1000, rowHeight: 46 };
  const prev = { scrollTop: 46 * 100, viewHeight: 460 };
  it("mismo rango visible: devuelve prev (misma referencia, el setState se saltea)", () => {
    expect(nextScrollWindow(prev, { scrollTop: 46 * 100 + 5, viewHeight: 460 }, opts)).toBe(prev);
    expect(nextScrollWindow(prev, { scrollTop: 46 * 100 + 45, viewHeight: 460 }, opts)).toBe(prev);
  });
  it("cambia la primera fila: devuelve next", () => {
    const next = { scrollTop: 46 * 101, viewHeight: 460 };
    expect(nextScrollWindow(prev, next, opts)).toBe(next);
  });
  it("cambia el alto visible y entra otra fila: devuelve next", () => {
    const next = { scrollTop: 46 * 100, viewHeight: 470 };
    expect(nextScrollWindow(prev, next, opts)).toBe(next);
  });
  it("cambia el alto visible sin cambiar el rango: devuelve prev", () => {
    expect(nextScrollWindow(prev, { scrollTop: 46 * 100, viewHeight: 450 }, opts)).toBe(prev);
  });
  it("sin filas no hay rango que cambie: devuelve prev", () => {
    expect(nextScrollWindow(prev, { scrollTop: 0, viewHeight: 900 }, { total: 0, rowHeight: 46 })).toBe(prev);
  });
  it("respeta el buffer recibido", () => {
    const next = { scrollTop: 46 * 101, viewHeight: 460 };
    expect(nextScrollWindow(prev, next, { ...opts, buffer: 0 })).toBe(next);
  });
});

describe("csvCell", () => {
  it("vacíos (null/undefined) → cadena vacía", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
  it("números, booleanos y textos simples salen tal cual", () => {
    expect(csvCell(12.5)).toBe("12.5");
    expect(csvCell(-3)).toBe("-3");
    expect(csvCell(true)).toBe("true");
    expect(csvCell("Ana")).toBe("Ana");
  });
  it("fechas en ISO", () => {
    expect(csvCell(new Date(Date.UTC(2026, 9, 18, 12)))).toBe("2026-10-18T12:00:00.000Z");
  });
  it("comillas, separador y saltos de línea van entre comillas (comillas duplicadas)", () => {
    expect(csvCell('Dijo "hola"')).toBe('"Dijo ""hola"""');
    expect(csvCell("Pérez, Ana")).toBe('"Pérez, Ana"');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell("a\r\nb")).toBe('"a\r\nb"');
  });
  it("el separador custom decide qué se cita", () => {
    expect(csvCell("a;b", ";")).toBe('"a;b"');
    expect(csvCell("a,b", ";")).toBe("a,b");
  });
  it("neutraliza fórmulas (= + - @ tab) en textos con un apóstrofo", () => {
    expect(csvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(csvCell("+54 11")).toBe("'+54 11");
    expect(csvCell("-x")).toBe("'-x");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("\tx")).toBe("'\tx");
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
  });
  it("textos que son números (negativos o con signo) no se tocan", () => {
    expect(csvCell("-12.5")).toBe("-12.5");
    expect(csvCell("+3")).toBe("+3");
  });
});

describe("buildCsv", () => {
  it("header + filas separadas por CRLF", () => {
    expect(
      buildCsv(
        ["Legajo", "Nombre"],
        [
          ["A1", "Pérez, Ana"],
          ["A2", null]
        ]
      )
    ).toBe('Legajo,Nombre\r\nA1,"Pérez, Ana"\r\nA2,');
  });
  it("sin filas devuelve sólo el header", () => {
    expect(buildCsv(["a", "b"], [])).toBe("a,b");
  });
  it("respeta el separador", () => {
    expect(buildCsv(["a", "b"], [[1, "x;y"]], ";")).toBe('a;b\r\n1;"x;y"');
  });
});

describe("csvHeaderOf", () => {
  it("label de texto, si no la key", () => {
    expect(csvHeaderOf({ key: "nombre", label: "Nombre" })).toBe("Nombre");
    expect(csvHeaderOf({ key: "nombre", label: 42 })).toBe("42");
    expect(csvHeaderOf({ key: "nombre", label: { type: "span" } })).toBe("nombre");
  });
});

describe("csvFileName", () => {
  it("agrega .csv si falta y usa el default", () => {
    expect(csvFileName(undefined)).toBe("tabla.csv");
    expect(csvFileName("alumnos")).toBe("alumnos.csv");
    expect(csvFileName("alumnos.CSV")).toBe("alumnos.CSV");
  });
});

describe("normalizeFilterText", () => {
  it("minúsculas, sin acentos y sin espacios en los bordes", () => {
    expect(normalizeFilterText("  ÁNGEL Pérez Ñandú ")).toBe("angel perez nandu");
  });
});

describe("filterTerms", () => {
  it("separa por espacios y normaliza; vacío → []", () => {
    expect(filterTerms("  Ana   MEDICINA ")).toEqual(["ana", "medicina"]);
    expect(filterTerms("   ")).toEqual([]);
  });
});

describe("rowMatchesFilter", () => {
  const values = ["A1001", "Ana Pérez", "Medicina", 2024, null, new Date(Date.UTC(2026, 0, 2))];
  it("sin términos todo coincide", () => {
    expect(rowMatchesFilter(values, [])).toBe(true);
  });
  it("cada término tiene que aparecer en alguna columna (Y entre términos)", () => {
    expect(rowMatchesFilter(values, filterTerms("ana medicina"))).toBe(true);
    expect(rowMatchesFilter(values, filterTerms("ana derecho"))).toBe(false);
  });
  it("ignora mayúsculas y acentos en ambos lados", () => {
    expect(rowMatchesFilter(values, filterTerms("PEREZ"))).toBe(true);
    expect(rowMatchesFilter(["Pérez"], filterTerms("pérez"))).toBe(true);
  });
  it("busca dentro del texto y en números", () => {
    expect(rowMatchesFilter(values, filterTerms("1001"))).toBe(true);
    expect(rowMatchesFilter(values, filterTerms("202"))).toBe(true);
  });
  it("un término no puede repartirse entre dos columnas", () => {
    expect(rowMatchesFilter(["Ana", "Pérez"], filterTerms("anaperez"))).toBe(false);
  });
  it("vacíos no coinciden con nada", () => {
    expect(rowMatchesFilter([null, undefined], filterTerms("null"))).toBe(false);
  });
});

describe("filterRows", () => {
  const rows = [
    { id: 1, n: "Ana", c: "Medicina" },
    { id: 2, n: "Bruno", c: "Derecho" },
    { id: 3, n: "Ána", c: "Derecho" }
  ];
  const values = (r: (typeof rows)[number]) => [r.n, r.c];
  it("sin texto devuelve las mismas filas (misma referencia)", () => {
    expect(filterRows(rows, values, "  ")).toBe(rows);
  });
  it("filtra conservando el orden", () => {
    expect(filterRows(rows, values, "ana").map((r) => r.id)).toEqual([1, 3]);
    expect(filterRows(rows, values, "ana derecho").map((r) => r.id)).toEqual([3]);
    expect(filterRows(rows, values, "zzz")).toEqual([]);
  });
});

describe("filterSearchColumns", () => {
  const cols = [
    { key: "legajo" },
    { key: "nombre" },
    { key: "foto", filterable: false },
    { key: "estado", filterable: true }
  ];
  it("sin columna (Todas): todas las que no se excluyen con filterable: false", () => {
    expect(filterSearchColumns(cols, null).map((c) => c.key)).toEqual(["legajo", "nombre", "estado"]);
  });
  it("con una columna filtrable: sólo esa", () => {
    expect(filterSearchColumns(cols, "nombre").map((c) => c.key)).toEqual(["nombre"]);
  });
  it("columna inexistente, oculta o no filtrable: vuelve a Todas", () => {
    expect(filterSearchColumns(cols, "foto").map((c) => c.key)).toEqual(["legajo", "nombre", "estado"]);
    expect(filterSearchColumns(cols, "zzz").map((c) => c.key)).toEqual(["legajo", "nombre", "estado"]);
  });
});

describe("isFilterActive", () => {
  it("activo sólo con texto que tenga algún término", () => {
    expect(isFilterActive({ text: "", column: null })).toBe(false);
    expect(isFilterActive({ text: "   ", column: "nombre" })).toBe(false);
    expect(isFilterActive({ text: "ana", column: null })).toBe(true);
  });
});

describe("filterColumnOptions", () => {
  it("opciones del selector: columnas filtrables con su título (label de texto o key)", () => {
    expect(
      filterColumnOptions([
        { key: "legajo", label: "Legajo" },
        { key: "foto", label: "Foto", filterable: false },
        { key: "estado", label: { type: "span" } }
      ])
    ).toEqual([
      { value: "legajo", label: "Legajo" },
      { value: "estado", label: "estado" }
    ]);
  });
});

describe("rowSelectLabel", () => {
  const texts = { selectRow: "Seleccionar fila", selectRowNamed: "Seleccionar" };
  const cols = [{ key: "name" }, { key: "city" }];

  it("usa rowLabel si se pasa", () => {
    expect(rowSelectLabel({ name: "Ana" }, cols, 1, texts, (r) => `persona ${r.name}`)).toBe(
      "Seleccionar persona Ana"
    );
  });
  it("default: el valor primitivo de la primera columna visible", () => {
    expect(rowSelectLabel({ name: "Ana", city: "Salto" }, cols, 1, texts)).toBe("Seleccionar Ana");
    expect(rowSelectLabel({ name: 42 }, cols, 1, texts)).toBe("Seleccionar 42");
  });
  it("si no es primitivo, vacío o no hay columnas: 'Seleccionar fila N'", () => {
    expect(rowSelectLabel({ name: { a: 1 } }, cols, 3, texts)).toBe("Seleccionar fila 3");
    expect(rowSelectLabel({ name: "  " }, cols, 2, texts)).toBe("Seleccionar fila 2");
    expect(rowSelectLabel({ name: "Ana" }, [], 1, texts)).toBe("Seleccionar fila 1");
    expect(rowSelectLabel({ name: "Ana" }, cols, 5, texts, () => "")).toBe("Seleccionar fila 5");
  });
});

describe("columnas fijadas", () => {
  const cols = [
    { key: "a" },
    { key: "b", sticky: true },
    { key: "c" },
    { key: "d", sticky: "right" as const },
    { key: "e" }
  ];

  it("las fijadas iniciales salen de sticky, por lado", () => {
    expect(stickyKeysOf(cols)).toEqual({ left: ["b"], right: ["d"] });
  });

  it("orden: izquierda · libres · derecha, cada grupo en el orden de las columnas", () => {
    expect(pinColumns(cols, { left: ["c", "a"], right: ["e", "b"] })).toEqual([
      { key: "a", sticky: true },
      { key: "c", sticky: true },
      { key: "d", sticky: false },
      { key: "b", sticky: "right" },
      { key: "e", sticky: "right" }
    ]);
  });

  it("sin fijadas no reordena y suelta las sticky", () => {
    expect(pinColumns(cols, { left: [], right: [] }).map((c) => [c.key, Boolean(c.sticky)])).toEqual([
      ["a", false],
      ["b", false],
      ["c", false],
      ["d", false],
      ["e", false]
    ]);
  });

  it("conserva la misma columna (identidad) si su lado no cambia", () => {
    const out = pinColumns(cols, { left: ["b"], right: ["d"] });
    expect(out[0]).toBe(cols[1]);
    expect(out[4]).toBe(cols[3]);
  });

  it("una clave en los dos lados queda a la izquierda", () => {
    expect(pinColumns(cols, { left: ["a"], right: ["a"] })[0]).toEqual({ key: "a", sticky: true });
  });

  it("setColumnPin fija, cambia de lado y suelta, sin mutar", () => {
    const pinned = { left: ["b"], right: ["d"] };
    expect(setColumnPin(pinned, "c", "left")).toEqual({ left: ["b", "c"], right: ["d"] });
    expect(setColumnPin(pinned, "b", "right")).toEqual({ left: [], right: ["d", "b"] });
    expect(setColumnPin(pinned, "d", "left")).toEqual({ left: ["b", "d"], right: [] });
    expect(setColumnPin(pinned, "d", null)).toEqual({ left: ["b"], right: [] });
    expect(pinned).toEqual({ left: ["b"], right: ["d"] });
  });

  it("los offsets de las fijadas quedan contiguos desde cada borde", () => {
    const ordered = pinColumns(
      [
        { key: "a", width: 100 },
        { key: "b", width: 80 },
        { key: "c", width: 120 }
      ],
      { left: ["c"], right: ["a"] }
    );
    expect(ordered.map((c) => c.key)).toEqual(["c", "b", "a"]);
    expect(computeStickyOffsets(ordered)).toEqual([0, undefined, undefined]);
    expect(computeStickyRightOffsets(ordered, 40)).toEqual([undefined, undefined, 40]);
  });
});

describe("tableWrapClass", () => {
  it("difumina el borde derecho cuando hay más contenido y nada fijo en ese borde", () => {
    expect(tableWrapClass({ cortaDerecha: true, cortaIzquierda: false, rightEdge: false })).toBe(
      "kapi-tablewrap is-corta-derecha is-shaded-end"
    );
  });

  it("con algo fijo a la derecha (Acciones o una columna) no difumina: la sombra marca el borde", () => {
    expect(tableWrapClass({ cortaDerecha: true, cortaIzquierda: false, rightEdge: true })).toBe(
      "kapi-tablewrap is-shaded-end"
    );
  });

  it("scrolleada desde la izquierda prende la sombra de las fijas a la izquierda", () => {
    expect(tableWrapClass({ cortaDerecha: false, cortaIzquierda: true, rightEdge: true })).toBe(
      "kapi-tablewrap is-shaded-start"
    );
  });

  it("sin contenido oculto no agrega nada", () => {
    expect(tableWrapClass({ cortaDerecha: false, cortaIzquierda: false, rightEdge: false })).toBe(
      "kapi-tablewrap"
    );
  });
});

describe("headerMenuActions", () => {
  const base = {
    sort: null,
    pinned: { left: [], right: [] },
    canPin: false,
    canHide: false,
    visibleCount: 3
  };

  it("columna ordenable: ascendente y descendente; quitar orden solo si ordena por ella", () => {
    expect(headerMenuActions({ key: "a", sortable: true }, base)).toEqual([["sort-asc", "sort-desc"]]);
    expect(
      headerMenuActions({ key: "a", sortable: true }, { ...base, sort: { key: "a", direction: "asc" } })
    ).toEqual([["sort-asc", "sort-desc", "sort-clear"]]);
    expect(
      headerMenuActions({ key: "a", sortable: true }, { ...base, sort: { key: "b", direction: "asc" } })
    ).toEqual([["sort-asc", "sort-desc"]]);
  });

  it("con fijado: ofrece los lados donde no está y desfijar si está fijada", () => {
    expect(headerMenuActions({ key: "a" }, { ...base, canPin: true })).toEqual([["pin-left", "pin-right"]]);
    expect(
      headerMenuActions({ key: "a" }, { ...base, canPin: true, pinned: { left: ["a"], right: [] } })
    ).toEqual([["pin-right", "unpin"]]);
    expect(
      headerMenuActions({ key: "a" }, { ...base, canPin: true, pinned: { left: [], right: ["a"] } })
    ).toEqual([["pin-left", "unpin"]]);
  });

  it("ocultar: solo con columnToggle, columna ocultable y si no es la última visible", () => {
    expect(headerMenuActions({ key: "a" }, { ...base, canHide: true })).toEqual([["hide"]]);
    expect(headerMenuActions({ key: "a", hideable: false }, { ...base, canHide: true })).toEqual([]);
    expect(headerMenuActions({ key: "a" }, { ...base, canHide: true, visibleCount: 1 })).toEqual([]);
  });

  it("grupos en orden ordenar · fijar · ocultar, sin grupos vacíos", () => {
    expect(headerMenuActions({ key: "a", sortable: true }, { ...base, canPin: true, canHide: true })).toEqual(
      [["sort-asc", "sort-desc"], ["pin-left", "pin-right"], ["hide"]]
    );
    expect(headerMenuActions({ key: "a" }, base)).toEqual([]);
  });
});

describe("setSidePins", () => {
  const pinned = { left: ["exp", "nom"], right: ["est"] };
  it("conserva el orden de las que quedan y suma las nuevas al final", () => {
    expect(setSidePins(pinned, "left", ["nom", "cre", "exp"])).toEqual({
      left: ["exp", "nom", "cre"],
      right: ["est"]
    });
  });
  it("quita las desmarcadas", () => {
    expect(setSidePins(pinned, "left", ["nom"])).toEqual({ left: ["nom"], right: ["est"] });
  });
  it("una columna marcada en un lado sale del otro", () => {
    expect(setSidePins(pinned, "right", ["est", "exp"])).toEqual({ left: ["nom"], right: ["est", "exp"] });
  });
});

/** Lo que hace el panel "Columnas" de la barra: lado con el motor (`usePlacement`) y alto en ese lado. */
const columnsPanelPlace = (button: { top: number; bottom: number }, viewportHeight: number) => {
  const { side } = placePopover(
    {
      top: button.top,
      bottom: button.bottom,
      left: 0,
      right: 0,
      width: 0,
      height: button.bottom - button.top
    },
    COLUMNS_PANEL_ESTIMATE,
    { width: 1280, height: viewportHeight },
    COLUMNS_PANEL_PLACEMENT
  );
  return { up: side === "top", maxHeight: columnsPanelMaxHeight(side, button, viewportHeight) };
};

describe("panel Columnas: lado con el motor y alto", () => {
  it("abre abajo si entra cómodo y recorta el alto al lugar", () => {
    expect(columnsPanelPlace({ top: 100, bottom: 140 }, 800)).toEqual({ up: false, maxHeight: 560 });
    expect(columnsPanelPlace({ top: 300, bottom: 340 }, 800)).toEqual({ up: false, maxHeight: 444 });
  });
  it("con poco lugar abajo abre hacia arriba (botón al pie, como en el celular)", () => {
    expect(columnsPanelPlace({ top: 560, bottom: 604 }, 780)).toEqual({ up: true, maxHeight: 544 });
  });
  it("nunca baja de 220px", () => {
    expect(columnsPanelPlace({ top: 150, bottom: 190 }, 400)).toEqual({ up: false, maxHeight: 220 });
  });
  it("pin T14: igual a la regla de siempre en una grilla de botones y ventanas", () => {
    // Regla previa, escrita a mano como oráculo: abajo si quedan 360px cómodos; si no, al lado más amplio.
    const before = (button: { top: number; bottom: number }, vh: number) => {
      const below = vh - button.bottom - 16;
      const above = button.top - 16;
      const up = below < 360 && above > below;
      return { up, maxHeight: Math.max(220, Math.min(up ? above : below, 560)) };
    };
    for (const vh of [300, 400, 600, 780, 800, 1080])
      for (let top = -40; top <= vh + 40; top += 7)
        for (const h of [28, 36, 44.5]) {
          const button = { top, bottom: top + h };
          expect(columnsPanelPlace(button, vh)).toEqual(before(button, vh));
        }
    // Los bordes exactos de la regla: 360 cómodos abajo y empate de lugar.
    expect(columnsPanelPlace({ top: 400, bottom: 424 }, 800)).toEqual(before({ top: 400, bottom: 424 }, 800));
    expect(columnsPanelPlace({ top: 400, bottom: 425 }, 800)).toEqual(before({ top: 400, bottom: 425 }, 800));
    expect(columnsPanelPlace({ top: 300, bottom: 300 }, 600)).toEqual(before({ top: 300, bottom: 300 }, 600));
  });
});

describe("compareSortValues: un comparador por locale", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ordenar no arma un comparador por comparación (reusa un Intl.Collator por locale)", () => {
    const collator = vi.spyOn(Intl, "Collator");
    const localeCompare = vi.spyOn(String.prototype, "localeCompare");
    const rows = Array.from({ length: 200 }, (_, i) => ({ name: `Persona ${(i * 37) % 200}` }));
    const sorted = sortRows(rows, (r) => r.name, "asc", "es-AR");
    sortRows(rows, (r) => r.name, "desc", "es-AR");
    expect(localeCompare).not.toHaveBeenCalled();
    expect(collator.mock.calls.length).toBeLessThanOrEqual(1);
    // Mismo resultado que antes: numérico ("Persona 2" antes que "Persona 10") y sin distinguir acentos.
    expect(sorted.slice(0, 3).map((r) => r.name)).toEqual(["Persona 0", "Persona 1", "Persona 2"]);
    expect(compareSortValues("árbol", "Arbol", "asc", "es")).toBe(0);
  });
});

describe("isBoundedColumn", () => {
  it("una columna fija con ancho tiene caja cerrada (el texto debe partirse, no pisar a la vecina)", () => {
    expect(isBoundedColumn({ key: "persona", sticky: true, width: 250 }, {})).toBe(true);
  });
  it("un ancho redimensionado también cierra la caja", () => {
    expect(isBoundedColumn({ key: "persona" }, { persona: 180 })).toBe(true);
  });
  it("una columna común, o fija sin ancho, crece con su contenido", () => {
    expect(isBoundedColumn({ key: "persona", width: 250 }, {})).toBe(false);
    expect(isBoundedColumn({ key: "persona", sticky: true }, {})).toBe(false);
  });
});

/*
 * 2.24.0: el panel "Columnas" se portalea a la raíz `.kapi` con `position: fixed`. Absoluto dentro de
 * la barra lo recortaba cualquier ancestro con `overflow` (una tarjeta, un split con lista lateral):
 * abierto hacia arriba quedaba una franja blanca. El motor elige el lado; el panel se ata al borde del
 * botón (no a un tamaño estimado), así un panel más bajo o más ancho que el estimado no se despega.
 */
describe("columnsPanelPosition", () => {
  const button = { top: 400, bottom: 436, left: 900, right: 1000 };
  const viewport = { width: 1366, height: 650 };
  it("abajo: arranca en el pie del botón, alineado a su borde final", () => {
    expect(columnsPanelPosition("bottom", button, viewport, false)).toEqual({
      top: 436,
      bottom: "auto",
      left: "auto",
      right: 366
    });
  });
  it("arriba: termina en el borde de arriba del botón (no en un alto estimado)", () => {
    expect(columnsPanelPosition("top", button, viewport, false)).toEqual({
      top: "auto",
      bottom: 250,
      left: "auto",
      right: 366
    });
  });
  it("en RTL el borde final es el izquierdo", () => {
    expect(columnsPanelPosition("bottom", button, viewport, true)).toMatchObject({
      left: 900,
      right: "auto"
    });
  });
});
