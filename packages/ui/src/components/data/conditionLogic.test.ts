import { describe, expect, it } from "vitest";
import {
  applyConditions,
  completeConditions,
  groupConditions,
  keepGroups,
  newCondition,
  OPERATORS,
  valueKindOf,
  type KapiCondition,
  type KapiConditionColumn,
  type KapiConditionOperator
} from "./conditionLogic";

const COLUMNS: KapiConditionColumn[] = [
  { key: "name", label: "Nombre", type: "text" },
  { key: "amount", label: "Importe", type: "number" },
  { key: "date", label: "Fecha", type: "date" },
  { key: "site", label: "Sede", type: "options", options: [{ value: "mvd", label: "Montevideo" }] },
  { key: "active", label: "Activa", type: "boolean" }
];
const ROWS = [
  { id: 1, name: "José Paz", amount: 10, date: "2026-05-01", site: "mvd", active: true },
  { id: 2, name: "Ana Paz", amount: 20, date: "2026-05-15T10:00:00", site: "slt", active: false },
  { id: 3, name: "Luz Sosa", amount: 30, date: "2026-06-01", site: ["mvd", "slt"], active: true },
  { id: 4, name: null, amount: null, date: null, site: null, active: null }
];
let next = 0;
const cond = (
  column: string,
  op: KapiConditionOperator,
  rest: Partial<KapiCondition> = {}
): KapiCondition => ({
  id: `c${++next}`,
  join: "and",
  column,
  op,
  ...rest
});
const ids = (...conditions: KapiCondition[]) => applyConditions(ROWS, conditions, COLUMNS).map((r) => r.id);

describe("applyConditions: every comparison", () => {
  it.each<[string, KapiConditionOperator, Partial<KapiCondition>, number[]]>([
    ["name", "contains", { value: "PAZ" }, [1, 2]],
    ["name", "notContains", { value: "paz" }, [3, 4]],
    ["name", "equals", { value: "jose paz" }, [1]],
    ["name", "notEquals", { value: "jose paz" }, [2, 3, 4]],
    ["name", "startsWith", { value: "jo" }, [1]],
    ["name", "endsWith", { value: "sosa" }, [3]],
    ["name", "empty", {}, [4]],
    ["name", "notEmpty", {}, [1, 2, 3]],
    ["amount", "equals", { value: 20 }, [2]],
    ["amount", "notEquals", { value: 20 }, [1, 3, 4]],
    ["amount", "greater", { value: 20 }, [3]],
    ["amount", "atLeast", { value: 20 }, [2, 3]],
    ["amount", "less", { value: 20 }, [1]],
    ["amount", "atMost", { value: 20 }, [1, 2]],
    ["amount", "between", { value: 10, to: 20 }, [1, 2]],
    ["amount", "between", { value: 20, to: 10 }, [1, 2]],
    ["amount", "between", { to: 10 }, [1]],
    ["amount", "atLeast", { value: 0 }, [1, 2, 3]],
    ["amount", "empty", {}, [4]],
    ["date", "equals", { value: "2026-05-15" }, [2]],
    ["date", "notEquals", { value: "2026-05-15" }, [1, 3, 4]],
    ["date", "greater", { value: "2026-05-15" }, [3]],
    ["date", "atLeast", { value: "2026-05-15" }, [2, 3]],
    ["date", "less", { value: "2026-05-15" }, [1]],
    ["date", "atMost", { value: "2026-05-15" }, [1, 2]],
    ["date", "between", { value: "2026-05-01", to: "2026-05-31" }, [1, 2]],
    ["site", "in", { values: ["mvd"] }, [1, 3]],
    ["site", "notIn", { values: ["mvd"] }, [2, 4]],
    ["active", "isTrue", {}, [1, 3]],
    ["active", "isFalse", {}, [2]],
    ["active", "empty", {}, [4]]
  ])("%s %s %o", (column, op, rest, expected) => {
    expect(ids(cond(column, op, rest))).toEqual(expected);
  });

  it("reads the value with `getValue` when the row does not hold it as is", () => {
    const rows = [{ who: { name: "Ana" } }, { who: { name: "Luz" } }];
    const out = applyConditions(rows, [cond("name", "equals", { value: "ana" })], COLUMNS, (r) => r.who.name);
    expect(out).toEqual([rows[0]]);
  });
});

describe("joining", () => {
  it("'and' narrows, 'or' widens its own group, and every group must hold", () => {
    expect(ids(cond("name", "contains", { value: "paz" }), cond("amount", "greater", { value: 10 }))).toEqual(
      [2]
    );
    expect(
      ids(cond("amount", "equals", { value: 10 }), cond("amount", "equals", { value: 30, join: "or" }))
    ).toEqual([1, 3]);
    // (10 or 30) and name contains paz
    expect(
      ids(
        cond("amount", "equals", { value: 10 }),
        cond("amount", "equals", { value: 30, join: "or" }),
        cond("name", "contains", { value: "paz" })
      )
    ).toEqual([1]);
  });

  it("a condition still missing its value, of another type or of a gone column does not filter", () => {
    const all = [1, 2, 3, 4];
    expect(ids(cond("name", "contains", { value: "  " }))).toEqual(all);
    expect(ids(cond("amount", "greater"))).toEqual(all);
    expect(ids(cond("amount", "between"))).toEqual(all);
    expect(ids(cond("site", "in", { values: [] }))).toEqual(all);
    expect(ids(cond("date", "equals", { value: "ayer" }))).toEqual(all);
    expect(ids(cond("name", "isTrue"))).toEqual(all);
    expect(ids(cond("gone", "empty"))).toEqual(all);
  });

  it("an incomplete 'or' does not open its group to every row", () => {
    expect(ids(cond("amount", "equals", { value: 10 }), cond("amount", "equals", { join: "or" }))).toEqual([
      1
    ]);
  });

  it("completeConditions: the ones that filter, without moving any to another group", () => {
    const a = cond("name", "contains", { value: "a" });
    const pending = cond("name", "contains");
    const c = cond("name", "contains", { value: "b", join: "or" });
    expect(completeConditions([a, pending, c], COLUMNS)).toEqual([a, { ...c, join: "and" }]);
  });

  it("keepGroups: the first is always 'and', and an 'or' whose group is left stays", () => {
    const a = cond("name", "empty");
    const b = cond("name", "empty", { join: "or" });
    const c = cond("name", "empty", { join: "or" });
    expect(keepGroups([a, b, c], [b, c]).map((x) => x.join)).toEqual(["and", "or"]);
    expect(keepGroups([a, b, c], [a, c]).map((x) => x.join)).toEqual(["and", "or"]);
    expect(groupConditions([a, b, cond("name", "empty")]).map((g) => g.length)).toEqual([2, 1]);
  });
});

it("keepGroups does not undo a join the person has just changed", () => {
  const a = cond("name", "empty");
  const b = cond("name", "notEmpty");
  expect(keepGroups([a, b], [a, { ...b, join: "or" }]).map((c) => c.join)).toEqual(["and", "or"]);
});

describe("newCondition", () => {
  it("starts with the first comparison of the type and an id that is not taken", () => {
    const one = newCondition(COLUMNS[1]!, []);
    expect(one).toEqual({ id: "condition-1", join: "and", column: "amount", op: "equals" });
    expect(newCondition(COLUMNS[0]!, [{ ...one, id: "condition-7" }]).id).toBe("condition-8");
    expect(newCondition(COLUMNS[0]!, [{ ...one, id: "saved" }]).id).toBe("condition-1");
  });

  it("each comparison says which control it needs", () => {
    expect(valueKindOf("number", "between")).toBe("number");
    expect(valueKindOf("date", "empty")).toBe("none");
    expect(valueKindOf("boolean", "isTrue")).toBe("none");
    expect(valueKindOf("options", "in")).toBe("options");
    expect(Object.keys(OPERATORS)).toEqual(["text", "number", "date", "options", "boolean"]);
  });
});
