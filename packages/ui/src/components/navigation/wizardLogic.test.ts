import { describe, expect, it, vi } from "vitest";
import { canJumpTo, clampStep, isThenable, resolveAdvance } from "./wizardLogic";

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
  it("avanza con el paso válido y termina en el último", () => {
    const steps = [{}, {}, {}];
    expect(resolveAdvance(steps, 0, true)).toBe("next");
    expect(resolveAdvance(steps, 2, true)).toBe("finish");
  });
  it("bloquea cuando el paso no dio por válido, incluso en el último", () => {
    expect(resolveAdvance([{}, {}], 0, false)).toBe("blocked");
    expect(resolveAdvance([{}, {}], 1, false)).toBe("blocked");
  });
  it("bloquea si el paso no existe", () => {
    expect(resolveAdvance([], 0, true)).toBe("blocked");
  });
  it("no llama a `validate`: eso lo hace quien sabe si hay que esperar una promesa", () => {
    const validate = vi.fn(() => false);
    expect(resolveAdvance([{ validate }, {}], 0, true)).toBe("next");
    expect(validate).not.toHaveBeenCalled();
  });
});

describe("isThenable", () => {
  it("reconoce una promesa y cualquier cosa con `then`", () => {
    expect(isThenable(Promise.resolve(true))).toBe(true);
    expect(isThenable({ then: () => {} })).toBe(true);
  });
  it("no se confunde con lo que no se puede esperar", () => {
    expect(isThenable(true)).toBe(false);
    expect(isThenable(null)).toBe(false);
    expect(isThenable(undefined)).toBe(false);
    expect(isThenable({})).toBe(false);
    expect(isThenable(() => true)).toBe(false);
  });
});
