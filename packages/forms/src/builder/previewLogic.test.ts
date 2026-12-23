import { describe, expect, it } from "vitest";
import { evaluateQuestionnaire, listFormSteps } from "../evaluateLogic";
import { KAPI_FORM_OPERATORS_BY_TYPE } from "../model";
import type { KapiFormMode, KapiFormOperator, KapiFormQuestion, KapiQuestionnaire } from "../model";
import { BROKEN, RICH } from "./builder.fixtures";
import { planPreview, previewLists, previewable } from "./previewLogic";
import type { PreviewStart } from "./previewLogic";

const LISTS = previewLists(RICH, {}, (n) => `Ejemplo ${n}`);

const stepAt = (questionnaire: KapiQuestionnaire, start: PreviewStart, mode: KapiFormMode) => {
  const plan = planPreview(questionnaire, LISTS, start, mode);
  const step = listFormSteps(evaluateQuestionnaire(questionnaire, plan.answers, LISTS), mode)[plan.step];
  return { ...plan, at: step };
};

describe("starting the preview at any step", () => {
  it("reaches every section and every question, conditional or not", () => {
    for (const section of RICH.sections) {
      expect(stepAt(RICH, { sectionId: section.id }, "section")).toMatchObject({
        reached: true,
        at: { sectionId: section.id }
      });
      for (const question of section.questions)
        expect(stepAt(RICH, { sectionId: section.id, questionId: question.id }, "question")).toMatchObject({
          reached: true,
          at: { questionIds: [question.id] }
        });
    }
  });

  it("answers nothing when the step has no conditions", () => {
    const { answers } = planPreview(RICH, LISTS, { sectionId: "general", questionId: "nota" }, "section");
    expect(answers).toEqual({ answers: {} });
  });

  it("satisfies every comparison of every type", () => {
    const values: Record<string, string> = {
      date: "2024-05-05",
      yes_no: "no",
      single_choice: "b",
      multiple_choice: "b",
      number: "3",
      scale: "3"
    };
    const every = RICH.sections.flatMap((s) => (s.repeatFor === undefined ? s.questions : []));
    for (const watched of every)
      for (const operator of KAPI_FORM_OPERATORS_BY_TYPE[watched.type]) {
        const condition = {
          question: watched.id,
          operator,
          ...(operator !== "answered" && { value: values[watched.type] ?? "hola" })
        };
        const asked: KapiFormQuestion = {
          id: "fin",
          type: "short_text",
          title: "Fin",
          visibleIf: { combine: "all", conditions: [condition] }
        };
        const questions = [{ ...watched, visibleIf: undefined } as KapiFormQuestion, asked];
        const one = { ...RICH, sections: [{ id: "s", title: "S", questions }] };
        const { reached } = stepAt(one, { sectionId: "s", questionId: "fin" }, "question");
        expect([watched.type, operator, reached]).toEqual([watched.type, operator, true]);
      }
  });

  it("avoids the highest value of a scale without leaving it", () => {
    const nota: KapiFormQuestion = { id: "nota", type: "scale", title: "Nota", from: 1, to: 5 };
    const visibleIf = {
      combine: "all" as const,
      conditions: [{ question: "nota", operator: "is_not" as const, value: "5" }]
    };
    const fin: KapiFormQuestion = { id: "fin", type: "short_text", title: "Fin", visibleIf };
    const one = { ...RICH, sections: [{ id: "s", title: "S", questions: [nota, fin] }] };
    const { answers } = planPreview(one, LISTS, { sectionId: "s", questionId: "fin" }, "question");
    expect([1, 2, 3, 4]).toContain(answers.answers["nota"]?.number);
  });

  const watching = (watched: KapiFormQuestion, conditions: [KapiFormOperator, string][]) => {
    const visibleIf = {
      combine: "all" as const,
      conditions: conditions.map(([operator, value]) => ({ question: watched.id, operator, value }))
    };
    const fin: KapiFormQuestion = { id: "fin", type: "short_text", title: "Fin", visibleIf };
    return { ...RICH, sections: [{ id: "s", title: "S", questions: [watched, fin] }] };
  };
  const options = ["a", "b", "c"].map((id) => ({ id, label: id }));
  it.each<[KapiFormQuestion, [KapiFormOperator, string][]]>([
    [
      { id: "w", type: "single_choice", title: "W", options },
      [
        ["is_not", "a"],
        ["is_not", "b"]
      ]
    ],
    [
      { id: "w", type: "single_choice", title: "W", options },
      [
        ["is_not", "b"],
        ["is_not", "a"],
        ["is", "c"]
      ]
    ],
    [{ id: "w", type: "date", title: "W", min: "2026-06-01" }, [["is_not", "2026-07-01"]]],
    [
      { id: "w", type: "date", title: "W" },
      [
        ["gte", "2026-07-01"],
        ["is_not", "2026-07-01"]
      ]
    ],
    [
      { id: "w", type: "number", title: "W" },
      [
        ["is_not", "5"],
        ["gte", "5"]
      ]
    ],
    [
      { id: "w", type: "number", title: "W", min: 1, max: 9 },
      [
        ["gte", "8"],
        ["is_not", "8"]
      ]
    ],
    [
      { id: "w", type: "scale", title: "W", from: 1, to: 5 },
      [
        ["is_not", "2"],
        ["is_not", "1"],
        ["lte", "3"]
      ]
    ],
    [
      { id: "w", type: "short_text", title: "W" },
      [
        ["contains", "sol"],
        ["contains", "mar"]
      ]
    ]
  ])("one answer satisfies every condition on the same question: %j %j", (watched, conditions) => {
    const plan = planPreview(
      watching(watched, conditions),
      LISTS,
      { sectionId: "s", questionId: "fin" },
      "question"
    );
    expect(plan.reached).toBe(true);
  });

  it("resolves a long chain of conditions once per question", () => {
    const questions = Array.from({ length: 40 }, (_, i): KapiFormQuestion => ({
      id: `n${i}`,
      type: "number",
      title: `${i}`,
      ...(i > 0 && {
        visibleIf: {
          combine: "all",
          conditions: [
            { question: `n${i - 1}`, operator: "gte", value: "1" },
            { question: `n${i - 1}`, operator: "lte", value: "9" }
          ]
        }
      })
    }));
    const chain = { ...RICH, sections: [{ id: "s", title: "S", questions }] };
    // With the work doubling per level this would never end.
    expect(planPreview(chain, LISTS, { sectionId: "s", questionId: "n39" }, "question").reached).toBe(true);
  }, 5000);

  it("says when a step can not be reached and starts at the first one", () => {
    const [general, area, end] = RICH.sections;
    const never = {
      ...end!,
      visibleIf: {
        combine: "all" as const,
        conditions: [{ question: "nada", operator: "answered" as const }]
      }
    };
    const plan = planPreview(
      { ...RICH, sections: [general!, area!, never] },
      LISTS,
      { sectionId: "cierre" },
      "section"
    );
    expect(plan).toEqual({ answers: { answers: {} }, step: 0, reached: false });
  });

  it("gives example elements to a list without any", () => {
    expect(LISTS["areas"]?.map((e) => e.label)).toEqual(["Ejemplo 1", "Ejemplo 2"]);
    const own = { areas: [{ id: "x", label: "X" }] };
    expect(previewLists(RICH, own, String)).toEqual(own);
  });

  it("drops what the runner can not draw from a broken draft", () => {
    const clean = previewable(BROKEN);
    expect(clean.sections.map((s) => s.questions.map((q) => q.id))).toEqual([[], ["y"]]);
    expect(() => evaluateQuestionnaire(clean, { answers: {} })).not.toThrow();
  });
});
