import { describe, expect, it, vi } from "vitest";
import {
  canJumpTo,
  clampStep,
  isThenable,
  relocateStep,
  resolveAdvance,
  wizardProgress,
  wizardStepCount
} from "./wizardLogic";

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

describe("wizardStepCount / wizardProgress (cabecera compacta)", () => {
  it("arma «Paso N de M» desde la plantilla, con el paso contado desde 1", () => {
    expect(wizardStepCount("Paso {current} de {total}", 1, 6)).toBe("Paso 2 de 6");
    expect(wizardStepCount("Step {current} of {total}", 0, 3)).toBe("Step 1 of 3");
  });
  it("una plantilla sin marcadores queda tal cual", () => {
    expect(wizardStepCount("Paso", 2, 6)).toBe("Paso");
  });
  it("el avance es la fracción de pasos alcanzados, en por ciento", () => {
    expect(wizardProgress(0, 4)).toBe(25);
    expect(wizardProgress(1, 6)).toBe(33.33);
    expect(wizardProgress(5, 6)).toBe(100);
  });
  it("sin pasos el avance es 0 y nunca pasa de 100", () => {
    expect(wizardProgress(0, 0)).toBe(0);
    expect(wizardProgress(9, 3)).toBe(100);
  });
});

describe("relocateStep", () => {
  it("follows the current step by id when an earlier step disappears or appears", () => {
    expect(relocateStep(["a", "b", "c"], 2, ["a", "c"], 1)).toBe(1);
    expect(relocateStep(["a", "c"], 1, ["a", "b", "c"], 1)).toBe(2);
  });

  it("goes to the nearest previous surviving step when the current one disappears", () => {
    expect(relocateStep(["a", "b", "c", "d"], 2, ["a", "b", "d"], 2)).toBe(1);
    expect(relocateStep(["a", "b", "c"], 2, ["a"], 0)).toBe(0);
  });

  it("falls back to the first step when no previous step survives", () => {
    expect(relocateStep(["a", "b"], 0, ["b", "x"], 0)).toBe(0);
  });

  it("keeps the index-based fallback for a step without id", () => {
    expect(relocateStep([undefined, undefined, undefined], 2, [undefined, undefined], 1)).toBe(1);
  });
});
