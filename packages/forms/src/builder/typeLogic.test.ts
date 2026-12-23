import { describe, expect, it } from "vitest";
import { KAPI_FORM_QUESTION_TYPES } from "../model";
import type { KapiFormQuestionType, KapiQuestionnaire } from "../model";
import { validateQuestionnaire } from "../schemaLogic";
import { BROKEN, EMPTY, questionOf, RICH } from "./builder.fixtures";
import { changeQuestionType } from "./typeLogic";

const change = (id: string, type: KapiFormQuestionType, from: KapiQuestionnaire = RICH) =>
  questionOf(changeQuestionType(from, id, type).questionnaire, id);
const { options: OPTIONS } = questionOf(RICH, "uso") as unknown as { options: unknown };

describe("changeQuestionType", () => {
  it("keeps the options, «Otro» and the mix between single and multiple choice, and drops the rest", () => {
    expect(change("uso", "multiple_choice")).toEqual({
      id: "uso",
      type: "multiple_choice",
      title: "Uso",
      required: true,
      options: OPTIONS,
      other: true,
      otherLabel: "Otra",
      shuffleOptions: true
    });
  });

  it("keeps the options in every type that has them", () => {
    for (const type of ["ranking", "constant_sum", "matrix"] as const)
      expect(change("uso", type)).toMatchObject({ options: OPTIONS });
  });

  it("does not confuse a limit of the value with a limit of the amount", () => {
    expect(change("cuantos", "multiple_choice")).toEqual({
      id: "cuantos",
      type: "multiple_choice",
      title: "Cuántos",
      options: []
    });
    expect(change("cuantos", "date")).not.toHaveProperty("min");
    expect(change("motivos", "ranking")).toMatchObject({ max: 2 });
    expect(change("motivos", "ranking")).not.toHaveProperty("min");
  });

  it("carries a scale to the columns of a matrix and back", () => {
    const matrix = change("nota", "matrix");
    expect(matrix).toEqual({
      id: "nota",
      type: "matrix",
      title: "Nota",
      rows: [],
      scale: { from: 0, to: 10, fromLabel: "Mal" }
    });
    const withScale = changeQuestionType(RICH, "nota", "matrix").questionnaire;
    expect(change("nota", "scale", withScale)).toEqual({
      id: "nota",
      type: "scale",
      title: "Nota",
      from: 0,
      to: 10,
      fromLabel: "Mal"
    });
  });

  it("drops `required` in an information block, and keeps title, help and rule", () => {
    expect(change("uso", "info")).toEqual({ id: "uso", type: "info", title: "Uso" });
    expect(change("mejora", "info")).toHaveProperty("visibleIf");
    expect(change("nombre", "info")).toHaveProperty("help");
  });

  it("keeps a property the model does not know", () => {
    const own = { id: "p", type: "number", title: "P", min: 1, app_tag: "x" };
    const from = {
      ...EMPTY,
      sections: [{ id: "s", title: "S", questions: [own] }]
    } as unknown as KapiQuestionnaire;
    expect(change("p", "short_text", from)).toEqual({
      id: "p",
      type: "short_text",
      title: "P",
      app_tag: "x"
    });
  });

  it("gives a new id to an option called `other` where that id is reserved", () => {
    const from: KapiQuestionnaire = {
      ...EMPTY,
      sections: [
        {
          id: "s",
          title: "S",
          questions: [{ id: "p", type: "ranking", title: "P", options: [{ id: "other", label: "Otra" }] }]
        }
      ]
    };
    const result = changeQuestionType(from, "p", "single_choice", { createId: () => "nueva" });
    expect(questionOf(result.questionnaire, "p")).toMatchObject({
      options: [{ id: "nueva", label: "Otra" }]
    });
    expect(result.created).toEqual([{ kind: "option", id: "nueva", copiedFrom: "other" }]);
  });

  it("does not remove the conditions that looked at the question: they are reported", () => {
    const result = changeQuestionType(RICH, "uso", "yes_no");
    expect(result.removedConditions).toBe(0);
    expect(validateQuestionnaire(result.questionnaire).map((i) => i.code)).toEqual([
      "invalid_value",
      "invalid_value"
    ]);
  });

  it("gives, from any type to any other, a question a draft accepts", () => {
    for (const section of RICH.sections)
      for (const question of section.questions)
        for (const type of KAPI_FORM_QUESTION_TYPES) {
          const { questionnaire } = changeQuestionType(RICH, question.id, type);
          expect(questionOf(questionnaire, question.id).type).toBe(type);
          expect(validateQuestionnaire(questionnaire, { draft: true })).toEqual([]);
        }
  });

  it("answers the same type, an unknown type and an unknown id with the same questionnaire", () => {
    expect(changeQuestionType(RICH, "uso", "single_choice").questionnaire).toBe(RICH);
    expect(changeQuestionType(RICH, "uso", "no" as "info").refused).toEqual({ code: "not_applicable" });
    expect(changeQuestionType(RICH, "no", "info").refused).toEqual({ code: "not_found" });
    expect(change("z", "matrix", BROKEN)).toMatchObject({ rows: [], options: [] });
  });
});
