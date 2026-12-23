import { describe, expect, it } from "vitest";
import type { KapiQuestionnaire } from "../model";
import { validateQuestionnaire } from "../schemaLogic";
import { BROKEN, EMPTY, RICH } from "./builder.fixtures";
import { moveQuestion, updateQuestion, updateSection } from "./structureLogic";
import { summarizeQuestionnaire } from "./summaryLogic";

const flat = (questionnaire: KapiQuestionnaire) =>
  summarizeQuestionnaire(questionnaire).sections.flatMap((s) => s.questions);

describe("summarizeQuestionnaire", () => {
  it("numbers like the runner: every question, also conditional and repeated, but no information block", () => {
    const numbers = flat(RICH).map((q) => q.number);
    expect(numbers).toEqual([null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  });

  it("gives what a card shows", () => {
    expect(flat(RICH)[2]).toEqual({
      sectionId: "general",
      questionId: "uso",
      number: 2,
      title: "Uso",
      type: "single_choice",
      required: true,
      conditional: false,
      issues: []
    });
    expect(flat(RICH)[3]).toMatchObject({ required: false, conditional: true });
  });

  it("gives what the index shows for a section", () => {
    const [general, repeated, closing] = summarizeQuestionnaire(RICH).sections;
    expect(general).toMatchObject({
      sectionId: "general",
      title: "General",
      repeated: false,
      conditional: false
    });
    expect(repeated).toMatchObject({ repeated: true });
    expect(closing).toMatchObject({ conditional: true, issueCount: 0 });
  });

  it("puts each issue in its question or section, with the path from there", () => {
    let next = updateQuestion(RICH, "nombre", { title: " " }).questionnaire;
    next = moveQuestion(next, "uso", { sectionId: "cierre", index: 0 }).questionnaire;
    next = updateSection(next, "general", { title: "" }).questionnaire;
    const [general] = summarizeQuestionnaire(next).sections;
    expect(general?.issues).toEqual([{ path: "title", code: "missing_title" }]);
    expect(general?.questions[1]?.issues).toEqual([{ path: "title", code: "missing_title" }]);
    expect(general?.questions[2]?.issues.map((i) => i.path)).toEqual([
      "visibleIf.conditions[0].question",
      "visibleIf.conditions[1].question"
    ]);
    expect(general?.issueCount).toBe(4);
  });

  it("revises only what a draft asks when told so", () => {
    const next = updateQuestion(RICH, "nombre", { title: "" }).questionnaire;
    expect(summarizeQuestionnaire(next, { draft: true }).issueCount).toBe(0);
    expect(summarizeQuestionnaire(next).issueCount).toBe(1);
  });

  it("loses no issue: the total is the one of the validator, also in an empty or broken draft", () => {
    for (const from of [EMPTY, BROKEN, RICH, null as unknown as KapiQuestionnaire])
      expect(summarizeQuestionnaire(from).issueCount).toBe(validateQuestionnaire(from).length);
    expect(summarizeQuestionnaire(EMPTY).issues.map((i) => i.code)).toEqual([
      "missing_title",
      "no_answerable_question"
    ]);
  });
});
