import { describe, expect, it } from "vitest";
import {
  externalErrorMessage,
  externalErrorPlace,
  externalErrorStep,
  firstExternalErrorStep,
  isSameOrFewerErrors,
  type KapiQuestionnaireError
} from "./externalErrorsLogic";
import type { KapiFormStep } from "../model";

const STEPS: KapiFormStep[] = [
  { sectionId: "datos", elementId: null, notApplicable: false, questionIds: ["nombre", "edad"] },
  { sectionId: "area", elementId: "ventas", notApplicable: false, questionIds: ["nota"] },
  { sectionId: "area", elementId: "compras", notApplicable: true, questionIds: [] }
];
const error = (sectionId: string, questionId: string, elementId?: string | null): KapiQuestionnaireError => ({
  sectionId,
  questionId,
  message: `${sectionId}/${questionId}`,
  ...(elementId === undefined ? {} : { elementId })
});

describe("externalErrorStep", () => {
  it("finds the step that shows the question, with or without an element", () => {
    expect(externalErrorStep(STEPS, error("datos", "edad"))).toBe(0);
    expect(externalErrorStep(STEPS, error("datos", "edad", null))).toBe(0);
    expect(externalErrorStep(STEPS, error("area", "nota", "ventas"))).toBe(1);
  });

  it("gives -1 for a hidden or unknown question, a skipped element or the wrong element", () => {
    expect(externalErrorStep(STEPS, error("datos", "oculta"))).toBe(-1);
    expect(externalErrorStep(STEPS, error("otra", "nombre"))).toBe(-1);
    expect(externalErrorStep(STEPS, error("area", "nota", "compras"))).toBe(-1);
    expect(externalErrorStep(STEPS, error("area", "nota"))).toBe(-1);
    expect(externalErrorStep(STEPS, error("datos", "nombre", "ventas"))).toBe(-1);
  });
});

describe("firstExternalErrorStep", () => {
  it("is the step of the first error of the list that has one", () => {
    const list = [error("x", "y"), error("area", "nota", "ventas"), error("datos", "nombre")];
    expect(firstExternalErrorStep(STEPS, list)).toBe(1);
    expect(firstExternalErrorStep(STEPS, [error("x", "y")])).toBe(-1);
    expect(firstExternalErrorStep(STEPS, [])).toBe(-1);
  });
});

describe("isSameOrFewerErrors", () => {
  const a = error("datos", "nombre");
  const b = error("datos", "edad");

  it("is true for the same list, a copy of it, or one with fewer", () => {
    expect(isSameOrFewerErrors([a, b], [a, b])).toBe(true);
    expect(isSameOrFewerErrors([{ ...b }], [a, b])).toBe(true);
    expect(isSameOrFewerErrors([], [a])).toBe(true);
  });

  it("is false when there is a new place or a new message", () => {
    expect(isSameOrFewerErrors([a, b], [a])).toBe(false);
    expect(isSameOrFewerErrors([{ ...a, message: "Otro texto." }], [a])).toBe(false);
    expect(isSameOrFewerErrors([a], [])).toBe(false);
  });
});

describe("externalErrorMessage", () => {
  const list = [error("datos", "nombre"), { ...error("datos", "nombre"), message: "Y otra cosa." }];

  it("joins the messages of one question and leaves out the dismissed ones", () => {
    const place = { sectionId: "datos", elementId: null, questionId: "nombre" };
    expect(externalErrorMessage(list, new Set(), place)).toBe("datos/nombre Y otra cosa.");
    expect(externalErrorMessage(list, new Set([externalErrorPlace(place)]), place)).toBeUndefined();
    expect(externalErrorMessage(list, new Set(), { ...place, questionId: "edad" })).toBeUndefined();
  });
});
