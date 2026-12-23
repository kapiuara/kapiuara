import { expect, it } from "vitest";
import { KAPI_FORM_QUESTION_TYPES } from "../model";
import type { KapiQuestionnaire } from "../model";
import { validateQuestionnaire } from "../schemaLogic";
import { BROKEN, deepFreeze, RICH } from "./builder.fixtures";
import {
  addCondition,
  listConditionProblems,
  listConditionQuestions,
  listDependents,
  removeCondition,
  updateCondition
} from "./conditionLogic";
import { isRecord, questionsOf, sectionsOf } from "./draftLogic";
import { builderHistoryReducer, createBuilderHistory } from "./historyLogic";
import { createBuilderIds } from "./idLogic";
import { addOption, pasteOptions, removeOption, shiftOption } from "./optionsLogic";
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
  updateQuestion
} from "./structureLogic";
import { summarizeQuestionnaire } from "./summaryLogic";
import { changeQuestionType } from "./typeLogic";
import type { KapiBuilderChange, KapiBuilderOwner } from "./types";

/** Azar repetible: la misma semilla da siempre la misma serie. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const STEPS = 150;

const randomEdit = (from: KapiQuestionnaire, random: () => number): KapiBuilderChange => {
  const int = (n: number): number => Math.floor(random() * n);
  const pick = (ids: string[]): string => (random() < 0.05 ? "unknown" : (ids[int(ids.length)] ?? "unknown"));
  const sections = sectionsOf(from).filter(isRecord);
  const sectionId = pick(sections.map((s) => String(s.id)));
  const questions = sections.flatMap((s) => questionsOf(s).filter(isRecord));
  const questionId = pick(questions.map((q) => String(q.id)));
  const type = KAPI_FORM_QUESTION_TYPES[int(KAPI_FORM_QUESTION_TYPES.length)] ?? "info";
  const list = { questionId, list: random() < 0.5 ? "options" : "rows" } as const;
  const optionId = pick(["a", "b", "c", "r1", "r2", "o1"]);
  const owner: KapiBuilderOwner =
    random() < 0.3 ? { kind: "section", sectionId } : { kind: "question", questionId };
  const index = int(8) - 1;
  const options = { createId: createBuilderIds({ random }) };
  const edits: (() => KapiBuilderChange)[] = [
    () => addSection(from, { index }, options),
    () => duplicateSection(from, sectionId, options),
    () => moveSection(from, sectionId, index),
    () => (random() < 0.3 ? removeSection(from, sectionId) : shiftQuestion(from, questionId, 1)),
    () => addQuestion(from, { sectionId, type, index }, options),
    () => duplicateQuestion(from, questionId, options),
    () => moveQuestion(from, questionId, { sectionId, index }),
    () => shiftQuestion(from, questionId, -1),
    () => removeQuestion(from, questionId),
    () => updateQuestion(from, questionId, { title: `T${index}`, other: random() < 0.5 }),
    () => changeQuestionType(from, questionId, type, options),
    () => addOption(from, list, { index }, options),
    () => pasteOptions(from, list, "Uno\nDos", {}, options),
    () => shiftOption(from, list, optionId, 1),
    () => removeOption(from, list, optionId),
    () => addCondition(from, owner),
    () => updateCondition(from, owner, 0, { question: questionId }),
    () => removeCondition(from, owner, 0)
  ];
  return (edits[int(edits.length)] as () => KapiBuilderChange)();
};

it.each([1, 2, 3, 4, 5, 6, 7, 8])("a long random session holds together (seed %i)", (seed) => {
  const random = seeded(seed);
  let state = createBuilderHistory(RICH, { limit: STEPS });
  let edits = 0;
  for (let i = 0; i < STEPS; i++) {
    const before = state.present;
    const change = randomEdit(before, random);
    if (change.refused !== null) expect(change.questionnaire).toBe(before);
    if (change.questionnaire !== before) edits++;
    deepFreeze(change.questionnaire);
    state = builderHistoryReducer(state, {
      type: "edit",
      questionnaire: change.questionnaire,
      focus: change.focus
    });
    // Los ids siguen siendo únicos y válidos: es lo que revisa un borrador.
    expect(validateQuestionnaire(state.present, { draft: true })).toEqual([]);
    // Lo que se ofrece para una condición no trae nunca un problema de lugar.
    const problems = listConditionProblems(state.present).length;
    for (const section of state.present.sections) {
      const owner: KapiBuilderOwner = { kind: "section", sectionId: section.id };
      for (const { id } of listConditionQuestions(state.present, owner).slice(-2)) {
        const condition = { question: id, operator: "answered" } as const;
        const added = addCondition(state.present, owner, { condition }).questionnaire;
        expect(listConditionProblems(added).length).toBeLessThanOrEqual(problems);
      }
      // Lo que se avisa antes de quitar es lo que se quita.
      expect(removeSection(state.present, section.id).removedConditions).toBe(
        listDependents(state.present, owner).length
      );
    }
    expect(summarizeQuestionnaire(state.present).sections).toHaveLength(state.present.sections.length);
  }
  expect(edits).toBeGreaterThan(STEPS / 3);
  const last = state.present;
  while (state.past.length > 0) state = builderHistoryReducer(state, { type: "undo" });
  expect(state.present).toBe(RICH);
  while (state.future.length > 0) state = builderHistoryReducer(state, { type: "redo" });
  expect(state.present).toBe(last);
});

it("a random session over a broken draft never throws", () => {
  const random = seeded(99);
  let from = BROKEN;
  for (let i = 0; i < 400; i++) {
    from = deepFreeze(randomEdit(from, random).questionnaire);
    summarizeQuestionnaire(from);
    listConditionProblems(from);
  }
  expect(sectionsOf(from).length).toBeGreaterThan(0);
});
