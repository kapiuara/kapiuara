import { describe, expect, it } from "vitest";
import { RICH } from "./builder.fixtures";
import {
  bringsNewErrors,
  countToFix,
  currentErrors,
  firstError,
  issueField,
  withPositions
} from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { updateOption } from "./optionsLogic";
import { updateQuestion } from "./structureLogic";

const TITLE: KapiQuestionnaireBuilderError = { questionId: "uso", field: "title", message: "Muy largo" };
const OPTION: KapiQuestionnaireBuilderError = {
  questionId: "uso",
  field: "options",
  itemId: "b",
  message: "Repetida"
};

describe("errors from the app", () => {
  it("hides an error once its field changes and brings it back when the change is undone", () => {
    const fixed = updateQuestion(RICH, "uso", { title: "Otro" }).questionnaire;
    expect(currentErrors([TITLE, OPTION], RICH, fixed)).toEqual([OPTION]);
    expect(currentErrors([TITLE, OPTION], RICH, RICH)).toEqual([TITLE, OPTION]);
  });

  it("an error of one option survives a change in another option", () => {
    const where = { questionId: "uso", list: "options" } as const;
    const other = updateOption(RICH, where, "a", { label: "X" }).questionnaire;
    const same = updateOption(RICH, where, "b", { label: "X" }).questionnaire;
    expect(currentErrors([OPTION], RICH, other)).toEqual([OPTION]);
    expect(currentErrors([OPTION], RICH, same)).toEqual([]);
  });

  it("an error of a part that does not exist hides when its field changes", () => {
    const unknown = { ...TITLE, field: "help", part: "nada" };
    const fixed = updateQuestion(RICH, "uso", { help: "Otra" }).questionnaire;
    expect(currentErrors([unknown], RICH, RICH)).toEqual([unknown]);
    expect(currentErrors([unknown], RICH, fixed)).toEqual([]);
  });

  it("ignores errors of something that does not exist", () => {
    expect(currentErrors([{ ...TITLE, questionId: "nada" }], RICH, RICH)).toEqual([]);
  });

  it("finds the first error in document order, not in list order", () => {
    const section = { sectionId: "general", field: "title", message: "x" };
    expect(firstError([OPTION, section], RICH)).toBe(section);
    expect(firstError([{ ...TITLE, questionId: "orden" }, OPTION], RICH)).toBe(OPTION);
  });

  it("the same errors in a new array are not an arrival", () => {
    expect(bringsNewErrors([{ ...TITLE }], [TITLE, OPTION])).toBe(false);
    expect(bringsNewErrors([TITLE, OPTION], [TITLE])).toBe(true);
  });

  it("does not count a field twice when the app and the package both complain", () => {
    const issues = [
      { path: "title", code: "missing_title" },
      { path: "options[0].label", code: "missing_label" }
    ] as const;
    expect(countToFix(issues, [TITLE])).toBe(2);
  });

  it("an error of one option does not hide what another one is missing", () => {
    const issues = [
      { path: "options[1].label", code: "missing_label" },
      { path: "options[2].label", code: "missing_label" }
    ] as const;
    const [placed] = withPositions([OPTION], RICH);
    expect(placed).toEqual({ ...OPTION, index: 1 });
    expect(countToFix(issues, [placed!])).toBe(2);
    expect(countToFix(issues, [{ questionId: "uso", field: "options", message: "x" }])).toBe(1);
  });

  it("reads the field and the position of a path", () => {
    expect(issueField("options[2].label")).toEqual({ field: "options", index: 2 });
    expect(issueField("title")).toEqual({ field: "title", index: null });
  });
});
