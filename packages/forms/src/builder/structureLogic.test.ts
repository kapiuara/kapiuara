import { listConditionProblems } from "./conditionLogic";
import { describe, expect, it } from "vitest";
import { validateQuestionnaire } from "../schemaLogic";
import { BROKEN, counter, EMPTY, outline, questionOf, RICH } from "./builder.fixtures";
import { KAPI_FORM_MAX_QUESTIONS } from "../model";
import type { KapiFormQuestion, KapiQuestionnaire } from "../model";
import {
  addQuestion,
  addSection,
  duplicateQuestion,
  duplicateSection,
  moveQuestion,
  moveSection,
  removeQuestion,
  removeSection,
  shiftQuestion,
  shiftSection,
  updateQuestion,
  updateQuestionnaire,
  updateSection
} from "./structureLogic";

const options = () => ({ createId: counter() });

it("the fixture can be published", () => {
  expect(validateQuestionnaire(RICH)).toEqual([]);
});

describe("sections", () => {
  it("adds one to an empty questionnaire and focuses it", () => {
    const change = addSection(EMPTY, {}, options());
    expect(outline(change.questionnaire)).toEqual(["n1: "]);
    expect(change.created).toEqual([{ kind: "section", id: "n1" }]);
    expect(change.focus).toEqual({ kind: "section", sectionId: "n1" });
  });

  it("adds at the first, a middle and the last position", () => {
    const at = (index?: number) =>
      addSection(RICH, index === undefined ? {} : { index }, options()).questionnaire.sections.map(
        (s) => s.id
      );
    expect(at(0)).toEqual(["n1", "general", "por_area", "cierre"]);
    expect(at(1)).toEqual(["general", "n1", "por_area", "cierre"]);
    expect(at()).toEqual(["general", "por_area", "cierre", "n1"]);
    expect(at(99)).toEqual(at());
    expect(at(-5)).toEqual(at(0));
  });

  it("moves to a position and by one step", () => {
    const order = (q: KapiQuestionnaire) => q.sections.map((s) => s.id);
    expect(order(moveSection(RICH, "cierre", 0).questionnaire)).toEqual(["cierre", "general", "por_area"]);
    expect(order(shiftSection(RICH, "general", 1).questionnaire)).toEqual(["por_area", "general", "cierre"]);
    expect(shiftSection(RICH, "general", 1).focus).toEqual({ kind: "section", sectionId: "general" });
  });

  it("refuses to go past the edges", () => {
    for (const change of [shiftSection(RICH, "general", -1), shiftSection(RICH, "cierre", 1)]) {
      expect(change.questionnaire).toBe(RICH);
      expect(change.refused).toEqual({ code: "edge" });
    }
  });

  it("duplicates below, with new ids for it and its questions", () => {
    const change = duplicateSection(RICH, "por_area", options());
    expect(outline(change.questionnaire)[2]).toBe("n1: n2 n3 n4");
    expect(change.created).toEqual([
      { kind: "section", id: "n1", copiedFrom: "por_area" },
      { kind: "question", id: "n2", copiedFrom: "atencion" },
      { kind: "question", id: "n3", copiedFrom: "volveria" },
      { kind: "question", id: "n4", copiedFrom: "mejora" }
    ]);
    // Lo que miraba adentro de la sección mira a la copia; lo de afuera sigue igual.
    expect(questionOf(change.questionnaire, "n4").visibleIf?.conditions).toEqual([
      { question: "n3", operator: "is", value: "no" },
      { question: "nota", operator: "lte", value: "6" }
    ]);
    expect(questionOf(change.questionnaire, "mejora")).toBe(questionOf(RICH, "mejora"));
    expect(listConditionProblems(change.questionnaire)).toEqual([]);
  });

  it("the copy of a section quotes the answers of the copy in its texts", () => {
    const quoting = updateQuestion(RICH, "mejora", {
      title: { es: "Dijiste {{ volveria }} y {{nota}}" }
    }).questionnaire;
    const change = duplicateSection(quoting, "por_area", options());
    expect(questionOf(change.questionnaire, "n4").title).toEqual({ es: "Dijiste {{n3}} y {{nota}}" });
  });

  it("removes one with the conditions that looked at its questions, and says how many", () => {
    const change = removeSection(RICH, "general");
    expect(change.removedConditions).toBe(2);
    expect(change.questionnaire.sections[1]).not.toHaveProperty("visibleIf");
    expect(questionOf(change.questionnaire, "mejora").visibleIf?.conditions).toEqual([
      { question: "volveria", operator: "is", value: "no" }
    ]);
    expect(change.focus).toEqual({ kind: "section", sectionId: "por_area" });
  });

  it("focuses the previous section after removing the last, and the questionnaire when none is left", () => {
    expect(removeSection(RICH, "cierre").focus).toEqual({ kind: "section", sectionId: "por_area" });
    const one = addSection(EMPTY, {}, options()).questionnaire;
    expect(removeSection(one, "n1").focus).toEqual({ kind: "questionnaire" });
  });

  it("updates a property, removes it with undefined and never touches id or questions", () => {
    const patch = { title: "Otro", description: undefined, id: "zz", questions: [] };
    const next = updateSection(RICH, "general", patch).questionnaire.sections[0];
    expect(next).toMatchObject({ id: "general", title: "Otro" });
    expect(next).not.toHaveProperty("description");
    expect(next?.questions).toBe(RICH.sections[0]?.questions);
  });
});

describe("questions", () => {
  it("adds to a section without questions", () => {
    const one = addSection(EMPTY, {}, options()).questionnaire;
    const change = addQuestion(one, { sectionId: "n1", type: "yes_no" }, { createId: () => "q1" });
    expect(change.questionnaire.sections[0]?.questions).toEqual([{ id: "q1", type: "yes_no", title: "" }]);
    expect(change.focus).toEqual({ kind: "question", questionId: "q1" });
  });

  it("adds at the first, a middle and the last position", () => {
    const at = (index?: number) =>
      outline(
        addQuestion(RICH, { sectionId: "por_area", type: "number", index }, options()).questionnaire
      )[1];
    expect(at(0)).toBe("por_area: n1 atencion volveria mejora");
    expect(at(2)).toBe("por_area: atencion volveria n1 mejora");
    expect(at()).toBe("por_area: atencion volveria mejora n1");
  });

  it("gives a new question the fields its type cannot do without", () => {
    const added = (type: Parameters<typeof addQuestion>[1]["type"]) =>
      questionOf(addQuestion(RICH, { sectionId: "cierre", type }, options()).questionnaire, "n1");
    expect(added("scale")).toMatchObject({ from: 1, to: 5 });
    expect(added("matrix")).toMatchObject({ rows: [], options: [] });
    expect(added("constant_sum")).toMatchObject({ options: [], total: 100 });
    expect(added("consent")).toMatchObject({ statement: "" });
  });

  it("refuses a type that does not exist and going over the maximum", () => {
    const wrong = addQuestion(RICH, { sectionId: "general", type: "nope" as "info" });
    expect(wrong.refused).toEqual({ code: "not_applicable" });
    const questions = Array.from({ length: KAPI_FORM_MAX_QUESTIONS }, (_, i) => ({
      id: `q${i}`,
      type: "info" as const,
      title: "T"
    }));
    const full: KapiQuestionnaire = { ...EMPTY, sections: [{ id: "s", title: "S", questions }] };
    for (const change of [
      addQuestion(full, { sectionId: "s", type: "info" }),
      duplicateQuestion(full, "q0"),
      duplicateSection(full, "s")
    ]) {
      expect(change.refused).toEqual({ code: "limit" });
      expect(change.questionnaire).toBe(full);
    }
  });

  it("duplicates right below with a new id and conditions that point where they pointed", () => {
    const change = duplicateQuestion(RICH, "motivos", options());
    expect(outline(change.questionnaire)[0]).toBe("general: intro nombre uso motivos n1 nota");
    expect(questionOf(change.questionnaire, "n1")).toEqual({ ...questionOf(RICH, "motivos"), id: "n1" });
    expect(change.created).toEqual([{ kind: "question", id: "n1", copiedFrom: "motivos" }]);
    expect(change.focus).toEqual({ kind: "question", questionId: "n1" });
  });

  it("moves by one step inside its section and stops at the edges", () => {
    const change = shiftQuestion(RICH, "uso", -1);
    expect(outline(change.questionnaire)[0]).toBe("general: intro uso nombre motivos nota");
    expect(change.focus).toEqual({ kind: "question", questionId: "uso" });
    expect(shiftQuestion(RICH, "intro", -1).refused).toEqual({ code: "edge" });
    expect(shiftQuestion(RICH, "nota", 1).questionnaire).toBe(RICH);
  });

  it("moves to a section and a position, counted in the resulting order", () => {
    const move = (id: string, sectionId: string, index?: number) =>
      outline(moveQuestion(RICH, id, { sectionId, index }).questionnaire);
    expect(move("nombre", "cierre", 1)).toEqual([
      "general: intro uso motivos nota",
      "por_area: atencion volveria mejora",
      "cierre: orden nombre reparto desde cuantos adjunto acepta"
    ]);
    expect(move("nombre", "por_area")[1]).toBe("por_area: atencion volveria mejora nombre");
    expect(move("nombre", "general", 3)[0]).toBe("general: intro uso motivos nombre nota");
  });

  it("returns the same questionnaire when the question already is there", () => {
    const change = moveQuestion(RICH, "nombre", { sectionId: "general", index: 1 });
    expect(change.questionnaire).toBe(RICH);
    expect(change.refused).toBeNull();
  });

  it("leaves a condition that ends up looking forward as it was", () => {
    const change = moveQuestion(RICH, "uso", { sectionId: "cierre" });
    expect(change.removedConditions).toBe(0);
    expect(questionOf(change.questionnaire, "motivos")).toBe(questionOf(RICH, "motivos"));
  });

  it("removes one with the conditions that looked at it, and drops a rule left empty", () => {
    const change = removeQuestion(RICH, "uso");
    expect(change.removedConditions).toBe(2);
    expect(questionOf(change.questionnaire, "motivos")).not.toHaveProperty("visibleIf");
    expect(change.focus).toEqual({ kind: "question", questionId: "motivos" });
  });

  it("focuses the previous question after removing the last, and the section when none is left", () => {
    expect(removeQuestion(RICH, "nota").focus).toEqual({ kind: "question", questionId: "motivos" });
    let next = RICH;
    for (const id of ["atencion", "volveria"]) next = removeQuestion(next, id).questionnaire;
    expect(removeQuestion(next, "mejora").focus).toEqual({ kind: "section", sectionId: "por_area" });
  });

  it("keeps the conditions when another question still has that id", () => {
    const twice: KapiQuestionnaire = {
      ...EMPTY,
      sections: [
        {
          id: "s",
          title: "S",
          questions: [
            { id: "p", type: "yes_no", title: "P" },
            { id: "p", type: "yes_no", title: "P bis" },
            {
              id: "r",
              type: "yes_no",
              title: "R",
              visibleIf: { combine: "all", conditions: [{ question: "p", operator: "answered" }] }
            }
          ]
        }
      ]
    };
    expect(removeQuestion(twice, "p").removedConditions).toBe(0);
  });

  it("does not take conditions for lost when two questions share an id", () => {
    const choice = (id: string, option: string): KapiFormQuestion => ({
      id,
      type: "single_choice",
      title: "P",
      options: [{ id: option, label: option }]
    });
    const looks: KapiFormQuestion = {
      id: "r",
      type: "info",
      title: "R",
      visibleIf: { combine: "all", conditions: [{ question: "p", operator: "is", value: "a" }] }
    };
    const questions = [choice("p", "a"), choice("p", "b"), looks];
    const twice: KapiQuestionnaire = { ...EMPTY, sections: [{ id: "s", title: "S", questions }] };
    expect(updateQuestion(twice, "r", { title: "Otro" }).removedConditions).toBe(0);
  });

  it("updates only what the patch names, and ignores id, type and fields of other types", () => {
    const patch = { title: "Edad", min: undefined, id: "zz", type: "info", options: [], extra: 1 };
    const change = updateQuestion(RICH, "cuantos", patch);
    expect(questionOf(change.questionnaire, "cuantos")).toEqual({
      id: "cuantos",
      type: "number",
      title: "Edad",
      max: 50,
      extra: 1
    });
  });

  it("returns the same questionnaire when nothing changes", () => {
    expect(updateQuestion(RICH, "cuantos", { min: 0, help: undefined }).questionnaire).toBe(RICH);
    expect(updateQuestionnaire(RICH, { title: RICH.title }).questionnaire).toBe(RICH);
  });

  it("takes the conditions that looked at «Otro» when it is turned off", () => {
    const change = updateQuestion(RICH, "uso", { other: undefined });
    expect(change.removedConditions).toBe(1);
    expect(questionOf(change.questionnaire, "motivos").visibleIf?.conditions).toHaveLength(1);
  });
});

describe("questionnaire", () => {
  it("updates title and description only", () => {
    const patch = { title: "Nuevo", description: "D", sections: [], schemaVersion: 9 };
    const next = updateQuestionnaire(RICH, patch).questionnaire;
    expect(next).toEqual({ ...RICH, title: "Nuevo", description: "D" });
    expect(next.sections).toBe(RICH.sections);
  });
});

describe("preservation and tolerance", () => {
  it("does not touch the questions an operation is not about", () => {
    const changes = [
      addQuestion(RICH, { sectionId: "general", type: "date", index: 0 }),
      duplicateQuestion(RICH, "nombre"),
      moveQuestion(RICH, "nombre", { sectionId: "cierre", index: 0 }),
      shiftSection(RICH, "general", 1),
      updateQuestion(RICH, "nombre", { required: true }),
      removeQuestion(RICH, "intro")
    ];
    for (const { questionnaire } of changes) {
      expect(questionnaire).not.toBe(RICH);
      for (const id of ["uso", "motivos", "nota", "atencion", "orden", "adjunto"])
        expect(questionOf(questionnaire, id)).toBe(questionOf(RICH, id));
    }
  });

  it("answers an unknown id with the same questionnaire", () => {
    const changes = [
      addQuestion(RICH, { sectionId: "no", type: "info" }),
      duplicateQuestion(RICH, "no"),
      duplicateSection(RICH, "no"),
      moveQuestion(RICH, "no", { sectionId: "general" }),
      moveQuestion(RICH, "uso", { sectionId: "no" }),
      moveSection(RICH, "no", 0),
      shiftQuestion(RICH, "no", 1),
      shiftSection(RICH, "no", 1),
      removeQuestion(RICH, "no"),
      removeSection(RICH, "no"),
      updateQuestion(RICH, "no", { title: "x" }),
      updateSection(RICH, "no", { title: "x" })
    ];
    for (const change of changes) {
      expect(change.questionnaire).toBe(RICH);
      expect(change.refused).toEqual({ code: "not_found" });
    }
  });

  it("works on a broken draft and keeps what it does not understand", () => {
    const added = addQuestion(BROKEN, { sectionId: "sin_lista", type: "info" }, options()).questionnaire;
    expect(added.sections[1]?.questions).toHaveLength(1);
    expect(added.sections[0]).toBeNull();
    const removed = removeQuestion(BROKEN, "y");
    expect(removed.removedConditions).toBe(1);
    expect(questionOf(removed.questionnaire, "z").visibleIf?.conditions).toEqual([null]);
    expect(() => {
      duplicateSection(BROKEN, "rota");
      moveQuestion(BROKEN, "x", { sectionId: "sin_lista", index: Number.NaN });
      removeSection(BROKEN, "rota");
      addSection(null as unknown as KapiQuestionnaire);
    }).not.toThrow();
  });
});
