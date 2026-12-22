import { describe, expect, it } from "vitest";
import { moveItem, moveTarget, orderedIds, rankDropIndex, rankPosition, rankedIds } from "./rankListLogic";

describe("moveItem", () => {
  it("moves an item to its final index", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moveItem(["a", "b", "c"], 1, 2)).toEqual(["a", "c", "b"]);
  });

  it("clamps the target to the ends", () => {
    expect(moveItem(["a", "b", "c"], 0, 99)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, -5)).toEqual(["c", "a", "b"]);
  });

  it("returns the same list when nothing moves", () => {
    const ids = ["a", "b", "c"];
    expect(moveItem(ids, 1, 1)).toBe(ids);
    expect(moveItem(ids, 0, -1)).toBe(ids);
    expect(moveItem(ids, 7, 0)).toBe(ids);
    expect(moveItem(ids, -1, 0)).toBe(ids);
  });

  it("does not mutate the input", () => {
    const ids = ["a", "b", "c"];
    moveItem(ids, 0, 2);
    expect(ids).toEqual(["a", "b", "c"]);
  });
});

describe("orderedIds", () => {
  it("keeps the given order with an empty value", () => {
    expect(orderedIds(["a", "b", "c"], [])).toEqual(["a", "b", "c"]);
  });

  it("puts the value first and appends the options it does not name", () => {
    expect(orderedIds(["a", "b", "c"], ["c", "a"])).toEqual(["c", "a", "b"]);
  });

  it("drops unknown and repeated ids", () => {
    expect(orderedIds(["a", "b"], ["x", "b", "b"])).toEqual(["b", "a"]);
  });
});

describe("rankedIds", () => {
  it("returns everything without max", () => {
    expect(rankedIds(["a", "b", "c"])).toEqual(["a", "b", "c"]);
  });

  it("returns the first N with max", () => {
    expect(rankedIds(["a", "b", "c"], 2)).toEqual(["a", "b"]);
    expect(rankedIds(["a"], 3)).toEqual(["a"]);
    expect(rankedIds([], 3)).toEqual([]);
  });

  it("ignores a max that is not a positive integer", () => {
    expect(rankedIds(["a", "b"], 0)).toEqual(["a", "b"]);
    expect(rankedIds(["a", "b"], 1.5)).toEqual(["a", "b"]);
  });
});

describe("rankPosition", () => {
  it("gives the 1-based position over the whole list", () => {
    expect(rankPosition(["a", "b", "c"], "b")).toEqual({ position: 2, total: 3, ranked: true });
  });

  it("counts over the top-N and flags what falls below it", () => {
    expect(rankPosition(["a", "b", "c"], "b", 2)).toEqual({ position: 2, total: 2, ranked: true });
    expect(rankPosition(["a", "b", "c"], "c", 2)).toEqual({ position: 3, total: 2, ranked: false });
  });

  it("returns null for an id that is not in the list", () => {
    expect(rankPosition<string>(["a"], "z")).toBeNull();
  });
});

describe("moveTarget", () => {
  it("maps the arrows, Home and End", () => {
    expect(moveTarget("ArrowUp", 2, 5)).toBe(1);
    expect(moveTarget("ArrowDown", 2, 5)).toBe(3);
    expect(moveTarget("Home", 2, 5)).toBe(0);
    expect(moveTarget("End", 2, 5)).toBe(4);
  });

  it("stays inside the list at the ends and ignores other keys", () => {
    expect(moveTarget("ArrowUp", 0, 5)).toBe(0);
    expect(moveTarget("ArrowDown", 4, 5)).toBe(4);
    expect(moveTarget("Enter", 2, 5)).toBeNull();
  });
});

describe("rankDropIndex", () => {
  const boxes = [
    { top: 0, bottom: 40 },
    { top: 50, bottom: 90 },
    { top: 100, bottom: 140 }
  ];

  it("drops before the first item whose middle is below the pointer", () => {
    expect(rankDropIndex(boxes, 10)).toBe(0);
    expect(rankDropIndex(boxes, 30)).toBe(1);
    expect(rankDropIndex(boxes, 95)).toBe(2);
  });

  it("drops at the end below the last middle", () => {
    expect(rankDropIndex(boxes, 130)).toBe(3);
    expect(rankDropIndex([], 0)).toBe(0);
  });
});
