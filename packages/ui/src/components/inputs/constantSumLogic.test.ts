import { describe, expect, it } from "vitest";
import {
  constantSumRemainder,
  isConstantSumEmpty,
  sumOf,
  typedShare,
  validateConstantSum
} from "./constantSumLogic";

describe("sumOf", () => {
  it("adds the shares and ignores the missing ones", () => {
    expect(sumOf({ a: 30, b: 50 })).toBe(80);
    expect(sumOf({ a: 30, b: undefined })).toBe(30);
    expect(sumOf({})).toBe(0);
    expect(sumOf(undefined)).toBe(0);
  });

  it("rounds floating point noise", () => {
    expect(sumOf({ a: 0.1, b: 0.2 })).toBe(0.3);
  });

  it("ignores values that are not finite numbers", () => {
    expect(sumOf({ a: Number.NaN, b: 5 })).toBe(5);
  });
});

describe("constantSumRemainder", () => {
  it("is positive when something is left and negative when the sum is over", () => {
    expect(constantSumRemainder({ a: 80 }, 100)).toBe(20);
    expect(constantSumRemainder({ a: 110 }, 100)).toBe(-10);
    expect(constantSumRemainder({ a: 0.1, b: 0.2 }, 0.3)).toBe(0);
  });
});

describe("isConstantSumEmpty", () => {
  it("is empty without any number", () => {
    expect(isConstantSumEmpty({})).toBe(true);
    expect(isConstantSumEmpty(undefined)).toBe(true);
    expect(isConstantSumEmpty({ a: 0 })).toBe(false);
  });
});

describe("validateConstantSum", () => {
  it("returns required for an empty required answer", () => {
    expect(validateConstantSum({ value: {}, total: 100, required: true })).toBe("required");
  });

  it("accepts an empty answer that is not required", () => {
    expect(validateConstantSum({ value: {}, total: 100 })).toBeNull();
  });

  it("returns under when the sum is short", () => {
    expect(validateConstantSum({ value: { a: 30, b: 50 }, total: 100 })).toBe("under");
    expect(validateConstantSum({ value: { a: 0 }, total: 100, required: true })).toBe("under");
  });

  it("returns over when the sum exceeds the total", () => {
    expect(validateConstantSum({ value: { a: 60, b: 50 }, total: 100 })).toBe("over");
  });

  it("returns null when the sum matches", () => {
    expect(validateConstantSum({ value: { a: 60, b: 40 }, total: 100, required: true })).toBeNull();
    expect(validateConstantSum({ value: { a: 0.1, b: 0.2 }, total: 0.3 })).toBeNull();
  });
});

describe("typedShare", () => {
  it("parses a number, with a comma or a dot", () => {
    expect(typedShare("40")).toBe(40);
    expect(typedShare("2,5", { step: 0.5 })).toBe(2.5);
  });

  it("snaps to the step (integers by default) and clamps to min", () => {
    expect(typedShare("2.6")).toBe(3);
    expect(typedShare("-5")).toBe(0);
    expect(typedShare("-5", { min: -10 })).toBe(-5);
    expect(typedShare("7", { step: 5 })).toBe(5);
  });

  it("returns null for an empty field and undefined for text that is not a number yet", () => {
    expect(typedShare("  ")).toBeNull();
    expect(typedShare("-")).toBeUndefined();
    expect(typedShare("abc")).toBeUndefined();
  });
});
