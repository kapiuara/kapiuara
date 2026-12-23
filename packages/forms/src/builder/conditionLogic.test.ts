import { describe, expect, it } from "vitest";
import { KAPI_FORM_OPERATORS_BY_TYPE, KAPI_FORM_QUESTION_TYPES } from "../model";
import type { KapiFormCondition, KapiQuestionnaire } from "../model";
import { validateQuestionnaire } from "../schemaLogic";
import { BROKEN, EMPTY, questionOf, RICH } from "./builder.fixtures";
import {
  addCondition,
  conditionValueKind,
  listConditionOperators,
  listConditionProblems,
  listConditionQuestions,
  listDependents,
  removeCondition,
  setConditionCombine,
  updateCondition
} from "./conditionLogic";
import { moveQuestion, updateQuestion, updateSection } from "./structureLogic";
import type { KapiBuilderOwner } from "./types";

const question = (questionId: string): KapiBuilderOwner => ({ kind: "question", questionId });
const section = (sectionId: string): KapiBuilderOwner => ({ kind: "section", sectionId });
const candidates = (owner: KapiBuilderOwner, from: KapiQuestionnaire = RICH) =>
  listConditionQuestions(from, owner).map((q) => q.id);
const conditionsOf = (from: KapiQuestionnaire, id: string) => questionOf(from, id).visibleIf?.conditions;
const SAMPLE = { number: "7", date: "2026-01-31", yes_no: "yes", option: "a", text: "hola" };

describe("what a condition may look at", () => {
  it("offers only earlier questions that can be answered", () => {
    expect(candidates(question("intro"))).toEqual([]);
    expect(candidates(question("motivos"))).toEqual(["nombre", "uso"]);
    expect(candidates(section("general"))).toEqual([]);
  });

  it("offers those of a repeated section only from that same section", () => {
    const general = ["nombre", "uso", "motivos", "nota"];
    expect(candidates(question("mejora"))).toEqual([...general, "atencion", "volveria"]);
    expect(candidates(section("por_area"))).toEqual(general);
    expect(candidates(section("cierre"))).toEqual(general);
    expect(candidates(question("reparto"))).toEqual([...general, "orden"]);
  });

  it("does not offer the questions of its own section when they are mixed", () => {
    const mixed = updateSection(RICH, "cierre", { shuffleQuestions: true }).questionnaire;
    expect(candidates(question("reparto"), mixed)).toEqual(["nombre", "uso", "motivos", "nota"]);
  });

  it("offers nothing for an unknown id or an empty questionnaire", () => {
    expect(candidates(question("no"))).toEqual([]);
    expect(candidates(section("no"))).toEqual([]);
    expect(candidates(question("x"), EMPTY)).toEqual([]);
    expect(candidates(question("z"), BROKEN)).toEqual(["y"]);
  });

  it("gives comparisons and kinds of value the validator accepts, for every type", () => {
    for (const type of KAPI_FORM_QUESTION_TYPES) {
      const operators = listConditionOperators(type);
      expect(operators).toEqual(KAPI_FORM_OPERATORS_BY_TYPE[type]);
      for (const operator of operators) {
        const kind = conditionValueKind(type, operator);
        const condition: KapiFormCondition = {
          question: "p",
          operator,
          ...(kind !== "none" && { value: SAMPLE[kind] })
        };
        const target = { id: "p", type, title: "P", options: [{ id: "a", label: "A" }] };
        const rule = { combine: "all", conditions: [condition] };
        const from = {
          ...EMPTY,
          sections: [
            {
              id: "s",
              title: "S",
              questions: [target, { id: "r", type: "info", title: "R", visibleIf: rule }]
            }
          ]
        } as unknown as KapiQuestionnaire;
        expect(validateQuestionnaire(from).filter((i) => i.path.includes("visibleIf"))).toEqual([]);
        expect(kind === "none").toBe(operator === "answered");
      }
    }
    expect(listConditionOperators("no" as "info")).toEqual([]);
    expect(conditionValueKind("yes_no", "contains")).toBe("none");
  });
});

describe("editing conditions", () => {
  it("adds the first one with the closest question and its first comparison", () => {
    const change = addCondition(RICH, question("reparto"));
    expect(questionOf(change.questionnaire, "reparto").visibleIf).toEqual({
      combine: "all",
      conditions: [{ question: "orden", operator: "answered" }]
    });
    expect(change.focus).toEqual({ kind: "condition", owner: question("reparto"), index: 0 });
  });

  it("adds to a section, at the end, the one it is given", () => {
    const condition: KapiFormCondition = { question: "uso", operator: "answered" };
    const change = addCondition(RICH, section("cierre"), { condition });
    expect(change.questionnaire.sections[2]?.visibleIf?.conditions[1]).toEqual(condition);
  });

  it("refuses over the maximum of the app, and when there is nothing to look at", () => {
    const full = addCondition(RICH, question("motivos"), { max: 2 });
    expect(full.refused).toEqual({ code: "limit" });
    expect(full.questionnaire).toBe(RICH);
    expect(addCondition(RICH, question("motivos"), { max: 3 }).refused).toBeNull();
    expect(addCondition(RICH, question("nombre")).refused).toEqual({ code: "not_applicable" });
  });

  it("keeps the comparison and the value the new question also accepts, and drops the others", () => {
    const next = (patch: Partial<KapiFormCondition>) =>
      conditionsOf(updateCondition(RICH, question("motivos"), 0, patch).questionnaire, "motivos")?.[0];
    // El id de una opción no es un texto que alguien vaya a escribir.
    expect(next({ question: "nombre" })).toEqual({ question: "nombre", operator: "is" });
    expect(next({ value: "b" })).toEqual({ question: "uso", operator: "is", value: "b" });
    expect(next({ operator: "answered" })).toEqual({ question: "uso", operator: "answered" });
    const last = (patch: Partial<KapiFormCondition>) =>
      conditionsOf(updateCondition(RICH, question("mejora"), 1, patch).questionnaire, "mejora")?.[1];
    expect(last({ question: "volveria" })).toEqual({ question: "volveria", operator: "is" });
    expect(last({ question: "uso", operator: "is", value: "c" })).toEqual({
      question: "uso",
      operator: "is",
      value: "c"
    });
  });

  it("keeps a value that is still being written", () => {
    const change = updateCondition(RICH, question("mejora"), 1, { value: "-" });
    expect(conditionsOf(change.questionnaire, "mejora")?.[1]?.value).toBe("-");
  });

  it("removes one, and the rule with the last", () => {
    const one = removeCondition(RICH, question("motivos"), 0);
    expect(conditionsOf(one.questionnaire, "motivos")).toHaveLength(1);
    expect(one.focus).toEqual({ kind: "condition", owner: question("motivos"), index: 0 });
    const none = removeCondition(one.questionnaire, question("motivos"), 0);
    expect(questionOf(none.questionnaire, "motivos")).not.toHaveProperty("visibleIf");
    expect(none.focus).toEqual(question("motivos"));
  });

  it("changes between all and any", () => {
    const change = setConditionCombine(RICH, section("cierre"), "any");
    expect(change.questionnaire.sections[2]?.visibleIf).toEqual({
      ...RICH.sections[2]?.visibleIf,
      combine: "any"
    });
    expect(setConditionCombine(RICH, question("nombre"), "any").refused).toEqual({ code: "not_found" });
  });

  it("answers unknown owners and positions with the same questionnaire", () => {
    for (const change of [
      addCondition(RICH, question("no")),
      updateCondition(RICH, question("motivos"), 9, { value: "a" }),
      updateCondition(RICH, section("no"), 0, { value: "a" }),
      removeCondition(RICH, question("nombre"), 0),
      removeCondition(BROKEN, question("y"), 0)
    ]) {
      expect(change.refused).toEqual({ code: "not_found" });
    }
  });
});

describe("conditions that stopped working", () => {
  it("reports none in a good questionnaire", () => {
    expect(listConditionProblems(RICH)).toEqual([]);
  });

  it("tells one that looks forward from one that looks at something missing", () => {
    const moved = moveQuestion(RICH, "uso", { sectionId: "cierre" }).questionnaire;
    expect(listConditionProblems(moved)).toEqual([
      { owner: question("motivos"), index: 0, problem: "later", code: "unknown_question" },
      { owner: question("motivos"), index: 1, problem: "later", code: "unknown_question" }
    ]);
    const condition: KapiFormCondition = { question: "borrada", operator: "answered" };
    const lost = addCondition(RICH, section("cierre"), { condition }).questionnaire;
    expect(listConditionProblems(lost)).toEqual([
      { owner: section("cierre"), index: 1, problem: "missing", code: "unknown_question" }
    ]);
  });

  it("reports one that looks into a repeated section, at an information block, or with a bad value", () => {
    const problem = (condition: KapiFormCondition) =>
      listConditionProblems(addCondition(RICH, question("orden"), { condition }).questionnaire).map(
        (p) => p.problem
      );
    expect(problem({ question: "volveria", operator: "answered" })).toEqual(["repeated"]);
    expect(problem({ question: "intro", operator: "answered" })).toEqual(["not_answerable"]);
    expect(problem({ question: "uso", operator: "gte", value: "a" })).toEqual(["operator"]);
    expect(problem({ question: "uso", operator: "is", value: "zz" })).toEqual(["value"]);
    const empty = updateQuestion(RICH, "orden", { visibleIf: { combine: "all", conditions: [] } });
    expect(listConditionProblems(empty.questionnaire)).toEqual([
      { owner: question("orden"), index: null, problem: "malformed", code: "no_conditions" }
    ]);
  });

  it("does not throw on a broken draft", () => {
    expect(listConditionProblems(BROKEN).length).toBeGreaterThan(0);
    expect(listConditionProblems(null as unknown as KapiQuestionnaire)).toEqual([]);
  });
});

describe("listDependents", () => {
  it("lists the conditions that would go with a question, a section, an option or «Otro»", () => {
    expect(listDependents(RICH, question("uso"))).toEqual([
      { owner: question("motivos"), index: 0 },
      { owner: question("motivos"), index: 1 }
    ]);
    // Las de adentro de la propia sección se van con ella: no cuentan.
    expect(listDependents(RICH, section("general"))).toEqual([
      { owner: question("mejora"), index: 1 },
      { owner: section("cierre"), index: 0 }
    ]);
    const option = (optionId: string) =>
      listDependents(RICH, { kind: "option", questionId: "uso", list: "options", optionId });
    expect(option("a")).toEqual([{ owner: question("motivos"), index: 0 }]);
    expect(option("other")).toEqual([{ owner: question("motivos"), index: 1 }]);
    expect(option("c")).toEqual([]);
  });

  it("has none for a row, which no condition can look at, nor for an unknown id", () => {
    expect(
      listDependents(RICH, { kind: "option", questionId: "atencion", list: "rows", optionId: "r1" })
    ).toEqual([]);
    expect(listDependents(RICH, question("no"))).toEqual([]);
    expect(listDependents(BROKEN, question("y"))).toEqual([{ owner: question("z"), index: 1 }]);
  });
});
