import { describe, expect, it } from "vitest";
import {
  addRow,
  canAddRow,
  canRemoveRow,
  focusAfterRemove,
  reconcileRowIds,
  removeRow,
  repeaterColumnIndex,
  repeaterTemplate,
  updateRow
} from "./repeaterLogic";

type Row = { account: string; amount: number };
const ROWS: Row[] = [
  { account: "a", amount: 1 },
  { account: "b", amount: 2 }
];

describe("canAddRow / addRow", () => {
  it("appends a row without mutating the list", () => {
    const next = addRow(ROWS, { account: "c", amount: 3 }, undefined);
    expect(next).toEqual([...ROWS, { account: "c", amount: 3 }]);
    expect(next).not.toBe(ROWS);
    expect(ROWS).toHaveLength(2);
  });

  it("at `max` it does not add and returns the same list", () => {
    expect(canAddRow(2, 2)).toBe(false);
    expect(canAddRow(1, 2)).toBe(true);
    expect(canAddRow(99, undefined)).toBe(true);
    expect(addRow(ROWS, { account: "c", amount: 3 }, 2)).toBe(ROWS);
  });
});

describe("canRemoveRow / removeRow", () => {
  it("removes the row at the index", () => {
    expect(removeRow(ROWS, 0, undefined)).toEqual([ROWS[1]]);
  });

  it("at `min` it does not remove and returns the same list", () => {
    expect(canRemoveRow(2, 2)).toBe(false);
    expect(canRemoveRow(3, 2)).toBe(true);
    expect(canRemoveRow(1, undefined)).toBe(true);
    expect(canRemoveRow(0, undefined)).toBe(false);
    expect(removeRow(ROWS, 0, 2)).toBe(ROWS);
  });

  it("an index outside the list changes nothing", () => {
    expect(removeRow(ROWS, 5, undefined)).toBe(ROWS);
    expect(removeRow(ROWS, -1, undefined)).toBe(ROWS);
  });
});

describe("updateRow", () => {
  it("merges a patch into an object row and keeps the others by identity", () => {
    const next = updateRow(ROWS, 1, { amount: 9 });
    expect(next).toEqual([ROWS[0], { account: "b", amount: 9 }]);
    expect(next[0]).toBe(ROWS[0]);
  });

  it("replaces a row that is not a plain object", () => {
    expect(updateRow(["a", "b"], 0, "z")).toEqual(["z", "b"]);
    expect(updateRow([[1], [2]], 1, [3, 4])).toEqual([[1], [3, 4]]);
  });

  it("an index outside the list changes nothing", () => {
    expect(updateRow(ROWS, 7, { amount: 9 })).toBe(ROWS);
  });
});

describe("focusAfterRemove", () => {
  it("goes to the row that takes the removed one's place", () => {
    expect(focusAfterRemove(1, 3)).toEqual({ kind: "row", index: 1 });
    expect(focusAfterRemove(0, 2)).toEqual({ kind: "row", index: 0 });
  });

  it("after removing the last row it goes to the previous one", () => {
    expect(focusAfterRemove(2, 2)).toEqual({ kind: "row", index: 1 });
  });

  it("with no rows left it goes to the add button", () => {
    expect(focusAfterRemove(0, 0)).toEqual({ kind: "add" });
  });
});

describe("reconcileRowIds", () => {
  const counter = () => {
    let n = 0;
    return () => `r${n++}`;
  };

  it("keeps the ids it has and creates the missing ones at the end", () => {
    const next = counter();
    const first = reconcileRowIds([], 2, next);
    expect(first).toEqual(["r0", "r1"]);
    expect(reconcileRowIds(first, 3, next)).toEqual(["r0", "r1", "r2"]);
  });

  it("drops the extra ids from the end and returns the same list when nothing changes", () => {
    const ids = ["r0", "r1", "r2"];
    expect(reconcileRowIds(ids, 2, counter())).toEqual(["r0", "r1"]);
    expect(reconcileRowIds(ids, 3, counter())).toBe(ids);
  });
});

describe("repeaterTemplate / repeaterColumnIndex", () => {
  const columns = [
    { id: "account", label: "Cuenta", width: "2fr" },
    { id: "description", label: "Descripción" },
    { id: "amount", label: "Importe", width: 140 }
  ];

  it("builds one track per column: a number is px, a string passes as is, none shares the rest", () => {
    expect(repeaterTemplate(columns)).toBe("minmax(0, 2fr) minmax(0, 1fr) 140px");
  });

  it("gives the 1-based grid line of a column, or null when it is not declared", () => {
    expect(repeaterColumnIndex(columns, "amount")).toBe(3);
    expect(repeaterColumnIndex(columns, "nope")).toBeNull();
    expect(repeaterColumnIndex(undefined, "amount")).toBeNull();
  });
});
