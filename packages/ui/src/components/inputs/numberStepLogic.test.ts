import { describe, expect, it } from "vitest";
import { canDecrement, canIncrement, clampNumber, stepValue } from "./numberStepLogic";

describe("stepValue", () => {
  it("steps up and down by the step", () => {
    expect(stepValue(5, 1)).toBe(6);
    expect(stepValue(5, -1, { step: 5 })).toBe(0);
  });
  it("clamps to min and max", () => {
    expect(stepValue(0, -1, { min: 0 })).toBe(0);
    expect(stepValue(9, 1, { max: 10, step: 5 })).toBe(10);
  });
  it("keeps decimal precision", () => {
    expect(stepValue(0.1, 1, { step: 0.2 })).toBe(0.3);
  });
  it("non-finite value starts from min (or 0)", () => {
    expect(stepValue(NaN, 1, { min: 3 })).toBe(4);
    expect(stepValue(NaN, 1)).toBe(1);
  });
  it("supports multi-step deltas", () => {
    expect(stepValue(2, 3, { step: 2 })).toBe(8);
  });
  it("handles exponent-notation steps", () => {
    expect(stepValue(0, 1, { step: 1e-7 })).toBe(1e-7);
    expect(stepValue(0, 3, { step: 1.5e-7 })).toBe(4.5e-7);
  });
});

describe("bounds helpers", () => {
  it("clampNumber", () => {
    expect(clampNumber(15, { min: 0, max: 10 })).toBe(10);
    expect(clampNumber(-1, { min: 0 })).toBe(0);
    expect(clampNumber(7)).toBe(7);
  });
  it("canDecrement / canIncrement", () => {
    expect(canDecrement(0, { min: 0 })).toBe(false);
    expect(canDecrement(1, { min: 0 })).toBe(true);
    expect(canIncrement(10, { max: 10 })).toBe(false);
    expect(canIncrement(3)).toBe(true);
  });
});
