import { describe, expect, it } from "vitest";
import { moveThumb, nearestThumb, normalizeRange, valueAtOffset } from "./rangeSliderLogic";

const RANGE = { min: 0, max: 100, step: 10 };

describe("rangeSliderLogic", () => {
  it("normalizeRange orders, clamps and snaps", () => {
    expect(normalizeRange([82, 11], RANGE)).toEqual([10, 80]);
    expect(normalizeRange([-5, 400], RANGE)).toEqual([0, 100]);
  });

  it("moveThumb never lets one thumb cross the other", () => {
    expect(moveThumb([20, 50], 0, 70)).toEqual([50, 50]);
    expect(moveThumb([20, 50], 1, 10)).toEqual([20, 20]);
    expect(moveThumb([20, 50], 1, 90)).toEqual([20, 90]);
  });

  it("nearestThumb picks the closest, and with both together the one that can go that way", () => {
    expect(nearestThumb([20, 80], 30)).toBe(0);
    expect(nearestThumb([20, 80], 70)).toBe(1);
    expect(nearestThumb([100, 100], 40)).toBe(0);
    expect(nearestThumb([0, 0], 40)).toBe(1);
    expect(nearestThumb([50, 50], 50)).toBeNull();
  });

  it("valueAtOffset follows the center of the thumb, which stops 9px before each end", () => {
    expect(valueAtOffset(9, 218, RANGE)).toBe(0);
    expect(valueAtOffset(109, 218, RANGE)).toBe(50);
    expect(valueAtOffset(209, 218, RANGE)).toBe(100);
    expect(valueAtOffset(-40, 218, RANGE)).toBe(0);
    expect(valueAtOffset(5, 0, RANGE)).toBe(0);
  });
});
