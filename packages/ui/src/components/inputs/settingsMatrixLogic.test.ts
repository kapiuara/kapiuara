import { describe, expect, it } from "vitest";
import { bulkState, cellKey, groupSettingsRows, readCell, setCells } from "./settingsMatrixLogic";

describe("groupSettingsRows", () => {
  const rows = [
    { id: "a", group: "tasks" },
    { id: "b" },
    { id: "c", group: "orders" },
    { id: "d", group: "tasks" }
  ];

  it("puts loose rows first and keeps the order of appearance without `groups`", () => {
    const sections = groupSettingsRows(rows);
    expect(sections.map((s) => [s.id, s.rows.map((r) => r.id)])).toEqual([
      [undefined, ["b"]],
      ["tasks", ["a", "d"]],
      ["orders", ["c"]]
    ]);
  });

  it("follows the order of `groups`, drops the empty ones and keeps an undeclared one at the end", () => {
    const groups = [{ id: "orders" }, { id: "empty" }];
    const sections = groupSettingsRows(rows, groups);
    expect(sections.map((s) => s.id)).toEqual([undefined, "orders", "tasks"]);
    expect(sections[1]?.group).toBe(groups[0]);
    expect(sections[2]?.group).toBeUndefined();
  });
});

describe("setCells", () => {
  const value = { a: { mail: true, push: false }, b: { mail: true } };

  it("changes only the cells that differ and reports them", () => {
    const cells = [
      { rowId: "a", columnId: "mail" },
      { rowId: "a", columnId: "push" },
      { rowId: "c", columnId: "push" }
    ];
    const next = setCells<boolean>(value, cells, true);
    expect(next.value).toEqual({ a: { mail: true, push: true }, b: { mail: true }, c: { push: true } });
    expect(next.changed).toEqual([cells[1], cells[2]]);
    expect(next.value["b"]).toBe(value.b);
    expect(value.a.push).toBe(false);
  });

  it("returns the same value when nothing differs", () => {
    const next = setCells<boolean>(value, [{ rowId: "b", columnId: "mail" }], true);
    expect(next.value).toBe(value);
    expect(next.changed).toEqual([]);
  });
});

it("reads a cell, also one of a row that is missing", () => {
  expect(readCell({ a: { mail: true } }, "a", "mail")).toBe(true);
  expect(readCell({ a: { mail: true } }, "z", "mail")).toBeUndefined();
});

it("tells none, some and all; a missing cell is off", () => {
  const cells = [
    { rowId: "a", columnId: "mail" },
    { rowId: "b", columnId: "mail" }
  ];
  expect(bulkState({}, cells)).toBe("none");
  expect(bulkState({ a: { mail: true } }, cells)).toBe("some");
  expect(bulkState({ a: { mail: true }, b: { mail: true } }, cells)).toBe("all");
  expect(bulkState({}, [])).toBe("none");
});

it("does not mix up ids that join to the same text", () => {
  expect(cellKey("a b", "c")).not.toBe(cellKey("a", "b c"));
  expect(cellKey('a","b', "c")).not.toBe(cellKey("a", 'b","c'));
});
