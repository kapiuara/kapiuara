import { describe, expect, it } from "vitest";
import { hasPointLabels, rangePoints, resolveScalePoints } from "./surveyScaleLogic";

describe("rangePoints", () => {
  it("builds every integer from min to max, both included (NPS 0–10 has 11 points)", () => {
    const points = rangePoints(0, 10);
    expect(points).toHaveLength(11);
    expect(points[0]).toEqual({ value: 0 });
    expect(points[10]).toEqual({ value: 10 });
  });

  it("a Likert of 1–5 has five points in order", () => {
    expect(rangePoints(1, 5).map((p) => p.value)).toEqual([1, 2, 3, 4, 5]);
  });

  it("an inverted or non-finite range has no points instead of looping", () => {
    expect(rangePoints(5, 1)).toEqual([]);
    expect(rangePoints(0, Number.POSITIVE_INFINITY)).toEqual([]);
    expect(rangePoints(Number.NaN, 3)).toEqual([]);
  });

  it("decimal bounds round inwards to the integers inside the range", () => {
    expect(rangePoints(0.5, 3.5).map((p) => p.value)).toEqual([1, 2, 3]);
  });
});

describe("resolveScalePoints", () => {
  it("explicit points win over the range", () => {
    const points = [{ value: "a" }, { value: "b" }];
    expect(resolveScalePoints(points, 0, 10)).toBe(points);
  });

  it("without points it falls back to the range", () => {
    expect(resolveScalePoints(undefined, 1, 3).map((p) => p.value)).toEqual([1, 2, 3]);
  });
});

describe("hasPointLabels", () => {
  it("is true when some point carries a label (Likert)", () => {
    expect(hasPointLabels([{ value: 1, label: "En desacuerdo" }, { value: 2 }])).toBe(true);
  });

  it("is false when no point carries a label (NPS, semantic differential)", () => {
    expect(hasPointLabels(rangePoints(0, 10))).toBe(false);
    expect(
      hasPointLabels([
        { value: 1, label: null },
        { value: 2, label: undefined }
      ])
    ).toBe(false);
  });
});
