import { describe, expect, it } from "vitest";
import { countAppended, dayHeading, groupByDay, loadedMessage } from "./notificationListLogic";

const at = (day: number, hour = 12) => new Date(2026, 9, day, hour);

describe("groupByDay", () => {
  it("puts the items of one local day together, in the order they arrive", () => {
    const groups = groupByDay([
      { id: "a", date: at(21, 23) },
      { id: "b", date: at(21, 0) },
      { id: "c", date: at(20) }
    ]);
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([["a", "b"], ["c"]]);
  });
  it("never opens the same day twice", () => {
    const groups = groupByDay([
      { id: "a", date: at(21) },
      { id: "b", date: at(20) },
      { id: "c", date: at(21) }
    ]);
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([["a", "c"], ["b"]]);
  });
  it("reads a date without time as that local day, not as UTC midnight", () => {
    const [group] = groupByDay([{ id: "a", date: "2026-10-20" }]);
    expect(group!.date).toEqual(new Date(2026, 9, 20));
  });
  it("keeps items without a valid date in a group without day", () => {
    const groups = groupByDay([{ id: "a" }, { id: "b", date: "nope" }]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.date).toBeNull();
  });
});

describe("dayHeading", () => {
  it("writes the day in the locale, relative to `now`, with a capital", () => {
    expect(dayHeading(at(21), at(21), "es", "Sin fecha")).toBe("Hoy");
    expect(dayHeading(at(20), at(21), "es", "Sin fecha")).toBe("Ayer");
    expect(dayHeading(at(20), at(21), "en", "Undated")).toBe("Yesterday");
  });
  it("names the group without day", () => {
    expect(dayHeading(null, at(21), "es", "Sin fecha")).toBe("Sin fecha");
  });
});

describe("countAppended", () => {
  it("counts only what comes after the last known item", () => {
    expect(countAppended(new Set(["a", "b"]), ["live", "a", "b", "c", "d"])).toBe(2);
  });
  it("is 0 when nothing was added", () => {
    expect(countAppended(new Set(["a"]), ["a"])).toBe(0);
  });
});

describe("loadedMessage", () => {
  const labels = { loadedOne: "una", loadedMany: "{n} más", loadedNone: "nada" };
  it("has a form for none, one and many", () => {
    expect([0, 1, 5].map((n) => loadedMessage(n, labels))).toEqual(["nada", "una", "5 más"]);
  });
});
