import { describe, expect, it } from "vitest";
import {
  clampFormStep,
  displayNumbers,
  firstStepWithErrors,
  formStepErrors,
  formStepKey,
  locateFormStep,
  orderFormSteps,
  publicStepKey,
  stepPercent
} from "./stepLogic";
import type { KapiFormError, KapiFormStep, KapiQuestionnaire } from "../model";

const step = (sectionId: string, questionIds: string[], elementId: string | null = null): KapiFormStep => ({
  sectionId,
  elementId,
  notApplicable: false,
  questionIds
});

describe("formStepKey", () => {
  it("en modo section no mira las preguntas; en modo question, sí", () => {
    expect(formStepKey(step("a", ["q1", "q2"]), "section")).toBe(formStepKey(step("a", ["q1"]), "section"));
    expect(formStepKey(step("a", ["q1"]), "question")).not.toBe(formStepKey(step("a", ["q2"]), "question"));
    expect(formStepKey(step("a", ["q1"], "e1"), "section")).not.toBe(
      formStepKey(step("a", ["q1"], "e2"), "section")
    );
  });
});

const QUESTIONNAIRE: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "t",
  sections: [
    {
      id: "fija",
      title: "Fija",
      questions: ["a", "b", "c"].map((id) => ({ id, type: "short_text" as const, title: id }))
    },
    {
      id: "mezclada",
      title: "Mezclada",
      shuffleQuestions: true,
      questions: ["m1", "m2", "m3", "m4", "m5", "m6"].map((id) => ({
        id,
        type: "short_text" as const,
        title: id
      }))
    }
  ]
};
const SECTION_STEPS = [step("fija", ["a", "b", "c"]), step("mezclada", ["m1", "m2", "m3", "m4", "m5", "m6"])];
const QUESTION_STEPS = SECTION_STEPS.flatMap((s) => s.questionIds.map((id) => step(s.sectionId, [id])));

describe("orderFormSteps", () => {
  it("sin semilla deja el orden del cuestionario", () => {
    expect(orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, undefined, "section")).toEqual(SECTION_STEPS);
  });

  it("mezcla sólo las secciones que lo piden, igual para la misma semilla", () => {
    const one = orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, "p1", "section");
    expect(one[0]).toEqual(SECTION_STEPS[0]);
    expect(one[1]?.questionIds).not.toEqual(SECTION_STEPS[1]?.questionIds);
    expect([...(one[1]?.questionIds ?? [])].sort()).toEqual(["m1", "m2", "m3", "m4", "m5", "m6"]);
    expect(orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, "p1", "section")).toEqual(one);
    expect(orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, "p2", "section")).not.toEqual(one);
  });

  it("en modo question reordena los pasos de la sección en el mismo orden", () => {
    const bySection = orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, "p1", "section");
    const byQuestion = orderFormSteps(QUESTION_STEPS, QUESTIONNAIRE, "p1", "question");
    expect(byQuestion.slice(0, 3).map((s) => s.questionIds[0])).toEqual(["a", "b", "c"]);
    expect(byQuestion.slice(3).map((s) => s.questionIds[0])).toEqual(bySection[1]?.questionIds);
  });

  it("keeps info blocks in place and moves only the questions around them", () => {
    const ids = ["intro", "m1", "m2", "nota", "m3", "m4", "m5", "cierre"];
    const withInfo: KapiQuestionnaire = {
      schemaVersion: 1,
      title: "t",
      sections: [
        {
          id: "mezclada",
          title: "Mezclada",
          shuffleQuestions: true,
          questions: ids.map((id) =>
            id.startsWith("m")
              ? { id, type: "short_text" as const, title: id }
              : { id, type: "info" as const, title: id }
          )
        }
      ]
    };
    const steps = [step("mezclada", ids)];
    const orders = new Set<string>();
    for (const seed of ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"]) {
      const order = orderFormSteps(steps, withInfo, seed, "section")[0]?.questionIds ?? [];
      expect([order[0], order[3], order[7]]).toEqual(["intro", "nota", "cierre"]);
      expect([...order].sort()).toEqual([...ids].sort());
      const byQuestion = orderFormSteps(
        ids.map((id) => step("mezclada", [id])),
        withInfo,
        seed,
        "question"
      );
      expect(byQuestion.map((s) => s.questionIds[0])).toEqual(order);
      orders.add(order.join(","));
    }
    expect(orders.size).toBeGreaterThan(3);
  });

  it("a section without info blocks keeps the order each seed already had", () => {
    // Si este valor cambia, quien vuelve a un cuestionario a medias lo encuentra en otro orden.
    expect(orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, "p1", "section")[1]?.questionIds.join(",")).toBe(
      "m3,m4,m2,m5,m1,m6"
    );
  });

  it("no modifica los pasos que recibe", () => {
    const copy = structuredClone(SECTION_STEPS);
    orderFormSteps(SECTION_STEPS, QUESTIONNAIRE, "p1", "section");
    expect(SECTION_STEPS).toEqual(copy);
  });
});

describe("displayNumbers", () => {
  it("usa los números del evaluador y saltea lo que no lleva número", () => {
    const numbers = displayNumbers(["a", "info", "b"], (id) => ({ a: 4, b: 5 })[id]);
    expect([...numbers]).toEqual([
      ["a", 4],
      ["b", 5]
    ]);
  });

  it("con las preguntas mezcladas reparte los mismos números en el orden en que se ven", () => {
    const numbers = displayNumbers(["c", "a", "b"], (id) => ({ a: 4, b: 5, c: 6 })[id]);
    expect([...numbers]).toEqual([
      ["c", 4],
      ["a", 5],
      ["b", 6]
    ]);
  });
});

describe("locateFormStep", () => {
  const steps = [step("a", ["q1"]), step("b", ["q2"]), step("c", ["q3"])];
  const keys = steps.map((s) => formStepKey(s, "section"));
  const at = (s: KapiFormStep) => ({
    key: formStepKey(s, "section"),
    sectionId: s.sectionId,
    elementId: s.elementId
  });

  it("encuentra el paso por su clave aunque haya cambiado de lugar", () => {
    expect(locateFormStep(steps, "section", at(steps[2] as KapiFormStep), keys)).toBe(2);
    expect(
      locateFormStep([steps[0], steps[2]] as KapiFormStep[], "section", at(steps[2] as KapiFormStep), keys)
    ).toBe(1);
  });

  it("si el paso desapareció, va al anterior más cercano que quede", () => {
    const left = [steps[0], steps[2]] as KapiFormStep[];
    expect(locateFormStep(left, "section", at(steps[1] as KapiFormStep), keys)).toBe(0);
    expect(locateFormStep([steps[2]] as KapiFormStep[], "section", at(steps[1] as KapiFormStep), keys)).toBe(
      0
    );
    const four = [...steps, step("d", ["q4"])];
    const fourKeys = four.map((s) => formStepKey(s, "section"));
    expect(
      locateFormStep(
        [four[0], four[1], four[3]] as KapiFormStep[],
        "section",
        at(four[2] as KapiFormStep),
        fourKeys
      )
    ).toBe(1);
  });

  it("si queda otro paso de la misma sección y elemento, va a ese", () => {
    const before = [step("s", ["q1"], "e"), step("s", ["q2"], "e")];
    const beforeKeys = before.map((s) => formStepKey(s, "question"));
    const skipped: KapiFormStep = { sectionId: "s", elementId: "e", notApplicable: true, questionIds: [] };
    const current = { key: beforeKeys[1] as string, sectionId: "s", elementId: "e" };
    expect(locateFormStep([step("x", ["q0"]), skipped], "question", current, beforeKeys)).toBe(1);
  });

  it("sin paso actual o sin pasos, el primero", () => {
    expect(locateFormStep(steps, "section", null, [])).toBe(0);
    expect(locateFormStep([], "section", at(steps[1] as KapiFormStep), keys)).toBe(0);
  });
});

describe("errores por paso", () => {
  const errors: KapiFormError[] = [
    { sectionId: "a", elementId: null, questionId: "q2", code: "required" },
    { sectionId: "a", elementId: null, questionId: "q1", code: "format" },
    { sectionId: "r", elementId: "e2", questionId: "q", code: "required" }
  ];

  it("filtra por sección, elemento y preguntas, en el orden en que se ven", () => {
    expect(formStepErrors(errors, step("a", ["q1", "q2"])).map((e) => e.questionId)).toEqual(["q1", "q2"]);
    expect(formStepErrors(errors, step("a", ["q1"]))).toHaveLength(1);
    expect(formStepErrors(errors, step("r", ["q"], "e1"))).toEqual([]);
    expect(formStepErrors(errors, step("r", ["q"], "e2"))).toHaveLength(1);
  });

  it("encuentra el primer paso con errores", () => {
    expect(firstStepWithErrors([step("x", ["q"]), step("r", ["q"], "e2")], errors)).toBe(1);
    expect(firstStepWithErrors([step("x", ["q"])], errors)).toBe(-1);
  });
});

describe("stepPercent", () => {
  it("son los pasos que quedaron atrás sobre el total", () => {
    expect(stepPercent(0, 4)).toBe(0);
    expect(stepPercent(1, 4)).toBe(25);
    expect(stepPercent(4, 4)).toBe(100);
    expect(stepPercent(9, 4)).toBe(100);
    expect(stepPercent(0, 0)).toBe(0);
  });
});

describe("publicStepKey", () => {
  const step = (questionIds: string[], elementId: string | null = null): KapiFormStep => ({
    sectionId: "datos",
    elementId,
    notApplicable: false,
    questionIds
  });

  it("names a section step by its section, and adds the element when the section repeats", () => {
    expect(publicStepKey(step(["a", "b"]), "section")).toBe("datos");
    expect(publicStepKey(step(["a", "b"], "ventas"), "section")).toBe("datos@ventas");
  });

  it("adds the question in question mode, before the element", () => {
    expect(publicStepKey(step(["a"]), "question")).toBe("datos.a");
    expect(publicStepKey(step(["a"], "v@1.2"), "question")).toBe("datos.a@v@1.2");
    // A skipped element keeps a step without questions.
    expect(publicStepKey(step([], "ventas"), "question")).toBe("datos@ventas");
  });
});

describe("clampFormStep", () => {
  const bounds = { count: 3, firstIncomplete: -1, cover: true, review: true };

  it("leaves a step it can show as it is", () => {
    expect([-1, 0, 2, 3].map((n) => clampFormStep(n, bounds))).toEqual([-1, 0, 2, 3]);
  });

  it("never goes past the first incomplete step", () => {
    expect(clampFormStep(3, { ...bounds, firstIncomplete: 1 })).toBe(1);
    expect(clampFormStep(1, { ...bounds, firstIncomplete: 1 })).toBe(1);
    expect(clampFormStep(0, { ...bounds, firstIncomplete: 1 })).toBe(0);
  });

  it("stops at the review, or at the last step without one", () => {
    expect(clampFormStep(Infinity, bounds)).toBe(3);
    expect(clampFormStep(9, { ...bounds, review: false })).toBe(2);
  });

  it("stops at the cover, or at the first step without one", () => {
    expect(clampFormStep(-5, bounds)).toBe(-1);
    expect(clampFormStep(-1, { ...bounds, cover: false })).toBe(0);
  });

  it("reads a fraction down and anything that is not a number as the start", () => {
    expect(clampFormStep(1.9, bounds)).toBe(1);
    expect(clampFormStep(Number.NaN, bounds)).toBe(-1);
    expect(clampFormStep(Number.NaN, { ...bounds, cover: false })).toBe(0);
  });

  it("with no steps there is nothing after the first", () => {
    expect(clampFormStep(4, { ...bounds, count: 0 })).toBe(0);
  });
});
