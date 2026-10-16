import { describe, expect, it } from "vitest";
import { normalizeRating, ratingFromKey, ratingFromPointer, starFills } from "./ratingLogic";

describe("normalizeRating", () => {
  it("rounds to whole stars", () => expect(normalizeRating(3.6, 5)).toBe(4));
  it("rounds to halves when allowed", () => expect(normalizeRating(3.4, 5, true)).toBe(3.5));
  it("clamps to 0..max and tolerates NaN", () => {
    expect(normalizeRating(9, 5)).toBe(5);
    expect(normalizeRating(-2, 5)).toBe(0);
    expect(normalizeRating(NaN, 5)).toBe(0);
  });
});

describe("starFills", () => {
  it("whole values", () => {
    expect(starFills(3, 5)).toEqual(["full", "full", "full", "empty", "empty"]);
  });
  it("half star only when allowed", () => {
    expect(starFills(2.5, 4, true)).toEqual(["full", "full", "half", "empty"]);
    expect(starFills(2.5, 4)).toEqual(["full", "full", "full", "empty"]);
  });
  it("zero and full", () => {
    expect(starFills(0, 3)).toEqual(["empty", "empty", "empty"]);
    expect(starFills(3, 3)).toEqual(["full", "full", "full"]);
  });
});

describe("ratingFromPointer", () => {
  it("whole star", () => expect(ratingFromPointer(2, 0.2)).toBe(3));
  it("left half gives a half star", () => expect(ratingFromPointer(2, 0.3, true)).toBe(2.5));
  it("right half gives the full star", () => expect(ratingFromPointer(2, 0.7, true)).toBe(3));
});

describe("ratingFromKey", () => {
  it("arrows step by 1 or 0.5", () => {
    expect(ratingFromKey("ArrowRight", 2, 5)).toBe(3);
    expect(ratingFromKey("ArrowLeft", 2, 5, true)).toBe(1.5);
  });
  it("clamps at the ends", () => {
    expect(ratingFromKey("ArrowRight", 5, 5)).toBe(5);
    expect(ratingFromKey("ArrowLeft", 0, 5)).toBe(0);
  });
  it("Home / End", () => {
    expect(ratingFromKey("Home", 3, 5)).toBe(0);
    expect(ratingFromKey("End", 3, 5)).toBe(5);
  });
  it("ignores other keys", () => expect(ratingFromKey("a", 3, 5)).toBeNull());
});
