import { describe, expect, it } from "vitest";
import { shallowEqual } from "./shallowStable";

describe("shallowEqual", () => {
  const a = { x: 1 };
  const b = { x: 1 };
  it("arrays: mismos elementos por identidad y orden", () => {
    expect(shallowEqual([a, b], [a, b])).toBe(true);
    expect(shallowEqual([a, b], [b, a])).toBe(false);
    expect(shallowEqual([a], [{ x: 1 }])).toBe(false);
    expect(shallowEqual([a], [a, b])).toBe(false);
  });
  it("objetos: mismas claves y valores idénticos", () => {
    expect(shallowEqual({ n: 1, s: "a" }, { n: 1, s: "a" })).toBe(true);
    expect(shallowEqual({ n: 1 }, { n: 2 })).toBe(false);
    expect(shallowEqual({ n: 1 }, { m: 1 })).toBe(false);
    expect(shallowEqual({ n: undefined }, {})).toBe(false);
    expect(shallowEqual({ f: a }, { f: b })).toBe(false);
  });
  it("primitivos, null y mezcla array/objeto", () => {
    expect(shallowEqual(1, 1)).toBe(true);
    expect(shallowEqual(Number.NaN, Number.NaN)).toBe(true);
    expect(shallowEqual(null, {})).toBe(false);
    expect(shallowEqual(undefined, undefined)).toBe(true);
    expect(shallowEqual([], {})).toBe(false);
  });
});
