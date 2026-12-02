import { describe, expect, it } from "vitest";
import {
  canDecrement,
  canIncrement,
  clampNumber,
  parseTypedNumber,
  snapToStep,
  startValue,
  stepValue,
  typedCommitValue
} from "./numberStepLogic";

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

describe("parseTypedNumber", () => {
  it("acepta lo que una persona tipea, con coma o punto", () => {
    expect(parseTypedNumber("12")).toBe(12);
    expect(parseTypedNumber("-3.5")).toBe(-3.5);
    expect(parseTypedNumber("2,75")).toBe(2.75);
    expect(parseTypedNumber(" 8 ")).toBe(8);
    expect(parseTypedNumber(".5")).toBe(0.5);
    expect(parseTypedNumber("+4")).toBe(4);
  });

  it("rechaza lo que `Number()` aceptaba de más", () => {
    // Los cuatro entraban como válidos a un contador de enteros.
    expect(parseTypedNumber("0x1F")).toBeNull();
    expect(parseTypedNumber("0b101")).toBeNull();
    expect(parseTypedNumber("Infinity")).toBeNull();
    expect(parseTypedNumber("1e99")).toBeNull();
    // Y lo que nunca fue un número.
    expect(parseTypedNumber("")).toBeNull();
    expect(parseTypedNumber("abc")).toBeNull();
    expect(parseTypedNumber("1.2.3")).toBeNull();
  });
});

describe("snapToStep", () => {
  it("cae en el escalón más cercano", () => {
    expect(snapToStep(2.5, { step: 1 })).toBe(3);
    expect(snapToStep(2.4, { step: 1 })).toBe(2);
    expect(snapToStep(7, { step: 5 })).toBe(5);
    expect(snapToStep(8, { step: 5 })).toBe(10);
  });

  it("cuenta desde `min`, no desde cero", () => {
    expect(snapToStep(4, { min: 1, step: 2 })).toBe(5);
    expect(snapToStep(3.9, { min: 1, step: 2 })).toBe(3);
  });

  it("respeta la precisión del escalón sin ruido de coma flotante", () => {
    expect(snapToStep(0.35, { step: 0.1 })).toBe(0.4);
    expect(snapToStep(0.3, { step: 0.1 })).toBe(0.3);
  });

  it("un `step` que no sirve no ajusta nada", () => {
    expect(snapToStep(2.5, { step: 0 })).toBe(2.5);
    expect(snapToStep(2.5, { step: -1 })).toBe(2.5);
    expect(snapToStep(2.5, { step: Number.POSITIVE_INFINITY })).toBe(2.5);
  });
});

describe("typedCommitValue (lo que confirma el texto tipeado)", () => {
  const bounds = { min: 0, max: 10, step: 1 };
  it("un número se ajusta al escalón; basura deja el valor como estaba", () => {
    expect(typedCommitValue("2,6", 4, bounds, false)).toBe(3);
    expect(typedCommitValue("abc", 4, bounds, false)).toBe(4);
    expect(typedCommitValue("abc", null, bounds, true)).toBeNull();
  });
  it("vacío: sin allowEmpty vuelve al valor; con allowEmpty da null", () => {
    expect(typedCommitValue("", 4, bounds, false)).toBe(4);
    expect(typedCommitValue("   ", 4, bounds, true)).toBeNull();
  });
});

describe("startValue (de dónde arranca un contador vacío al tocar − / +)", () => {
  it("es el 0 acotado a los límites", () => {
    expect(startValue({})).toBe(0);
    expect(startValue({ min: 1 })).toBe(1);
    expect(startValue({ max: -2 })).toBe(-2);
  });
});
