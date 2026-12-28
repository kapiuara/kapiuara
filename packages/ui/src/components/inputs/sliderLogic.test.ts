import { describe, expect, it } from "vitest";
import { clampToStep, percentOf, sliderKeyValue, sliderMarks } from "./sliderLogic";

const R = { min: 0, max: 100, step: 10 };

describe("clampToStep", () => {
  it("snaps to the nearest step", () => {
    expect(clampToStep(34, R)).toBe(30);
    expect(clampToStep(36, R)).toBe(40);
  });
  it("clamps to the range", () => {
    expect(clampToStep(-5, R)).toBe(0);
    expect(clampToStep(250, R)).toBe(100);
  });
  it("snaps relative to min", () => {
    expect(clampToStep(12, { min: 5, max: 50, step: 10 })).toBe(15);
  });
  it("never overshoots max when the range is not a multiple of step", () => {
    expect(clampToStep(100, { min: 0, max: 95, step: 10 })).toBe(95);
  });
  it("avoids float noise", () => {
    expect(clampToStep(0.3, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
  });
  it("NaN falls back to min", () => {
    expect(clampToStep(NaN, R)).toBe(0);
  });
});

describe("percentOf", () => {
  it("maps the range to 0..100", () => {
    expect(percentOf(0, 0, 100)).toBe(0);
    expect(percentOf(25, 0, 100)).toBe(25);
    expect(percentOf(15, 10, 20)).toBe(50);
  });
  it("clamps out-of-range values", () => {
    expect(percentOf(-4, 0, 10)).toBe(0);
    expect(percentOf(40, 0, 10)).toBe(100);
  });
  it("degenerate range is 0", () => {
    expect(percentOf(5, 5, 5)).toBe(0);
  });
});

describe("sliderKeyValue", () => {
  it("moves one step from the resting value, clamped", () => {
    expect(sliderKeyValue("ArrowRight", 0, R)).toBe(10);
    expect(sliderKeyValue("ArrowUp", 0, R)).toBe(10);
    expect(sliderKeyValue("ArrowLeft", 0, R)).toBe(0);
    expect(sliderKeyValue("ArrowDown", 50, R)).toBe(40);
  });
  it("Home and End go to the ends", () => {
    expect(sliderKeyValue("Home", 50, R)).toBe(0);
    expect(sliderKeyValue("End", 50, R)).toBe(100);
  });
  it("ignores other keys", () => expect(sliderKeyValue("a", 0, R)).toBeNull());
});

describe("sliderMarks", () => {
  it("one per step with `true`, or one every that much", () => {
    expect(sliderMarks(true, { min: 0, max: 60, step: 10 })).toEqual([0, 10, 20, 30, 40, 50, 60]);
    expect(sliderMarks(50, { min: 0, max: 100, step: 10 })).toEqual([0, 50, 100]);
  });
  it("keeps decimals clean and never passes max", () => {
    expect(sliderMarks(0.1, { min: 0, max: 0.3, step: 0.1 })).toEqual([0, 0.1, 0.2, 0.3]);
    expect(sliderMarks(10, { min: 5, max: 30, step: 5 })).toEqual([5, 15, 25]);
  });
  it("none without `marks` or with an impossible range", () => {
    expect(sliderMarks(undefined, R)).toEqual([]);
    expect(sliderMarks(0, R)).toEqual([]);
    expect(sliderMarks(true, { min: 0, max: 100, step: 0 })).toEqual([]);
    expect(sliderMarks(true, { min: 10, max: 10, step: 1 })).toEqual([]);
  });
});
