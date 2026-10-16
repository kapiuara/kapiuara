import { describe, expect, it } from "vitest";
import { autosizeHeight, rowsToHeight } from "./textareaLogic";

describe("autosizeHeight", () => {
  it("never goes below the minimum", () => {
    expect(autosizeHeight(40, { minHeight: 64 })).toEqual({ height: 64, overflowing: false });
  });
  it("grows with the content", () => {
    expect(autosizeHeight(120, { minHeight: 64 })).toEqual({ height: 120, overflowing: false });
  });
  it("caps at the maximum and flags overflow", () => {
    expect(autosizeHeight(300, { minHeight: 64, maxHeight: 200 })).toEqual({
      height: 200,
      overflowing: true
    });
  });
  it("does not flag overflow when content equals the maximum", () => {
    expect(autosizeHeight(200, { minHeight: 64, maxHeight: 200 })).toEqual({
      height: 200,
      overflowing: false
    });
  });
  it("min wins over an inconsistent max", () => {
    expect(autosizeHeight(300, { minHeight: 100, maxHeight: 50 }).height).toBe(100);
  });
});

describe("rowsToHeight", () => {
  it("adds chrome to the line heights", () => {
    expect(rowsToHeight(3, 19.5, 23)).toBe(82);
  });
});
