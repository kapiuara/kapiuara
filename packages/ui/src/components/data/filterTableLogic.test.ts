import { describe, expect, it } from "vitest";
import {
  applyFilterTableQuery,
  countChosenFilters,
  filterTableOptions,
  setQueryFilter
} from "./filterTableLogic";

type Row = { id: number; name: string; room?: string | null; tags?: string[]; ok?: boolean };
const ROWS: Row[] = [
  { id: 1, name: "Rossi, Ana", room: "Aula 10", tags: ["noche"], ok: true },
  { id: 2, name: "Pérez, Ana", room: "Aula 2", tags: ["día", "noche"] },
  { id: 3, name: "Díaz, Luis", room: " ", tags: [] }
];
const columns = [{ key: "name" }, { key: "ok" }];
const room = { id: "room", label: "Aula" };
const tags = { id: "turno", label: "Turno", value: (r: Row) => r.tags };
const ids = (rows: readonly Row[]) => rows.map((r) => r.id);
const q = (search = "", filters = {}) => ({ search, filters });

describe("applyFilterTableQuery", () => {
  it("returns the same reference with nothing to filter", () => {
    expect(applyFilterTableQuery(ROWS, q("  ", { other: "x" }), { columns, filters: [room] })).toBe(ROWS);
  });
  it("finds the words in any order, without accents", () => {
    expect(ids(applyFilterTableQuery(ROWS, q("ana perez"), { columns }))).toEqual([2]);
  });
  it("searches the extra text, not booleans nor `filterable: false`", () => {
    expect(ids(applyFilterTableQuery(ROWS, q("true"), { columns }))).toEqual([]);
    expect(
      ids(applyFilterTableQuery(ROWS, q("ana"), { columns: [{ key: "name", filterable: false }] }))
    ).toEqual([]);
    expect(ids(applyFilterTableQuery(ROWS, q("aula 10"), { columns, searchText: (r) => r.room }))).toEqual([
      1
    ]);
  });
  it("filters add up, a list matches any of its values, and `keepRow` wins", () => {
    const filters = [room, tags];
    expect(ids(applyFilterTableQuery(ROWS, q("", { turno: "noche" }), { filters }))).toEqual([1, 2]);
    expect(ids(applyFilterTableQuery(ROWS, q("", { turno: "noche", room: "Aula 2" }), { filters }))).toEqual([
      2
    ]);
    expect(
      ids(
        applyFilterTableQuery(ROWS, q("ana", { room: "Aula 2" }), {
          columns,
          filters,
          keepRow: (r) => r.id === 3
        })
      )
    ).toEqual([2, 3]);
  });
});

describe("filterTableOptions", () => {
  it("come from the rows, without blanks, in reading order", () => {
    expect(filterTableOptions(ROWS, room).map((o) => o.label)).toEqual(["Aula 2", "Aula 10"]);
    expect(filterTableOptions(ROWS, tags).map((o) => o.value)).toEqual(["día", "noche"]);
  });
  it("keep the chosen one when no row has it", () => {
    expect(filterTableOptions([], room, "Aula 7")).toEqual([{ value: "Aula 7", label: "Aula 7" }]);
  });
  it("own options go as given", () => {
    const options = [
      { value: "b", label: "B" },
      { value: "a", label: "A" }
    ];
    expect(filterTableOptions(ROWS, { ...room, options }, "a")).toEqual(options);
  });
});

it("setQueryFilter sets and removes; countChosenFilters ignores unknown ids", () => {
  const set = setQueryFilter(q("ana", { old: "1" }), "room", "Aula 2");
  expect(set).toEqual(q("ana", { old: "1", room: "Aula 2" }));
  expect(countChosenFilters([room], set)).toBe(1);
  expect(setQueryFilter(set, "room", "")).toEqual(q("ana", { old: "1" }));
});
