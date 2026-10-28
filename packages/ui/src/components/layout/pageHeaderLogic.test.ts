import { describe, expect, it } from "vitest";
import { pageHeaderSpacerHeight } from "./pageHeaderLogic";

describe("pageHeaderSpacerHeight", () => {
  it("devuelve lo que el header perdió al colapsar", () => {
    expect(pageHeaderSpacerHeight(100, 53)).toBe(47);
  });
  it("es 0 si el header no cambió de alto", () => {
    expect(pageHeaderSpacerHeight(100, 100)).toBe(0);
  });
  it("es 0 si el actual supera al expandido (nunca negativo)", () => {
    expect(pageHeaderSpacerHeight(53, 100)).toBe(0);
  });
  it("es 0 sin layout (jsdom mide todo en 0)", () => {
    expect(pageHeaderSpacerHeight(0, 0)).toBe(0);
    expect(pageHeaderSpacerHeight(0, 53)).toBe(0);
  });
  it("ignora valores negativos y no finitos", () => {
    expect(pageHeaderSpacerHeight(-10, 5)).toBe(0);
    expect(pageHeaderSpacerHeight(100, -20)).toBe(100);
    expect(pageHeaderSpacerHeight(Number.NaN, 53)).toBe(0);
    expect(pageHeaderSpacerHeight(100, Number.NaN)).toBe(100);
  });
});
