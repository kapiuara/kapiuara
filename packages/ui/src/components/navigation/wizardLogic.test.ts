import { describe, expect, it, vi } from "vitest";
import { canJumpTo, clampStep, resolveAdvance } from "./wizardLogic";

describe("clampStep", () => {
  it("acota al rango válido", () => {
    expect(clampStep(-3, 4)).toBe(0);
    expect(clampStep(9, 4)).toBe(3);
    expect(clampStep(2, 4)).toBe(2);
  });
  it("tolera lista vacía y NaN", () => {
    expect(clampStep(5, 0)).toBe(0);
    expect(clampStep(Number.NaN, 3)).toBe(0);
  });
});

describe("canJumpTo", () => {
  it("sólo permite retroceder", () => {
    expect(canJumpTo(0, 2)).toBe(true);
    expect(canJumpTo(2, 2)).toBe(false);
    expect(canJumpTo(3, 2)).toBe(false);
  });
});

describe("resolveAdvance", () => {
  it("avanza sin validate y termina en el último paso", () => {
    const steps = [{}, {}, {}];
    expect(resolveAdvance(steps, 0)).toBe("next");
    expect(resolveAdvance(steps, 2)).toBe("finish");
  });
  it("bloquea si validate devuelve false", () => {
    const validate = vi.fn(() => false);
    expect(resolveAdvance([{ validate }, {}], 0)).toBe("blocked");
    expect(validate).toHaveBeenCalledOnce();
  });
  it("también valida el último paso antes de finalizar", () => {
    expect(resolveAdvance([{}, { validate: () => false }], 1)).toBe("blocked");
    expect(resolveAdvance([{}, { validate: () => true }], 1)).toBe("finish");
  });
  it("bloquea si el paso no existe", () => {
    expect(resolveAdvance([], 0)).toBe("blocked");
  });
});
