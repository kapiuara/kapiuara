import { describe, expect, it } from "vitest";
import { evaluateQuestionnaire, listFormSteps, validateQuestionnaire } from "./logic";
import type { KapiFormSection, KapiQuestionnaire } from "./logic";
import { lastOfNest, nestSections } from "./nestLogic";

const section = (id: string, within?: string | null): KapiFormSection => ({
  id,
  title: id,
  questions: [{ id: `q_${id}`, type: "yes_no", title: id }],
  ...(within === undefined
    ? {}
    : {
        repeatFor: { list: `${id}s`, ...(within === null ? {} : { within: { section: within, key: "of" } }) }
      })
});
const parents = (...sections: KapiFormSection[]) => nestSections(sections).map(({ parent }) => parent);
const form = (...sections: KapiFormSection[]): KapiQuestionnaire => ({
  schemaVersion: 1,
  title: "F",
  sections
});

describe("nestSections", () => {
  it("a section belongs to the repeated one it follows, or to one that holds it", () => {
    expect(parents(section("a", null), section("b", "a"), section("c", "b"), section("d", "a"))).toEqual([
      null,
      0,
      1,
      0
    ]);
  });

  it("not when something else is in between, comes later, does not repeat or is itself", () => {
    expect(parents(section("a", null), section("g"), section("b", "a"))).toEqual([null, null, null]);
    expect(parents(section("a", null), section("x", null), section("b", "a"))).toEqual([null, null, null]);
    expect(parents(section("b", "a"), section("a", null))).toEqual([null, null]);
    expect(parents(section("a"), section("b", "a"))).toEqual([null, null]);
    expect(parents(section("a", "a"))).toEqual([null]);
  });

  it("lastOfNest covers everything inside, and only that", () => {
    const nest = nestSections([
      section("a", null),
      section("b", "a"),
      section("c", "b"),
      section("d", "a"),
      section("e")
    ]);
    expect([0, 1, 2, 3, 4].map((i) => lastOfNest(nest, i))).toEqual([3, 2, 2, 3, 4]);
  });
});

describe("nested sections in the questionnaire", () => {
  it("a badly placed one is reported, and still runs in its own place", () => {
    const bad = form(section("a", null), section("g"), section("b", "a"));
    expect(validateQuestionnaire(bad)).toEqual([
      { path: "sections[2].repeatFor.within", code: "invalid_within" }
    ]);
    expect(validateQuestionnaire(bad, { draft: true })).toEqual([]);
    const lists = { as: [{ id: "a1", label: "A" }], bs: [{ id: "b1", label: "B" }] };
    const steps = listFormSteps(evaluateQuestionnaire(bad, { answers: {} }, lists), "section");
    expect(steps.map((step) => step.sectionId)).toEqual(["a", "g", "b"]);
  });

  it("numbers and steps follow the nested order", () => {
    const lists = {
      as: [
        { id: "a1", label: "A1" },
        { id: "a2", label: "A2" }
      ],
      bs: [{ id: "b1", label: "B1", context: { of: "a1" } }]
    };
    const result = evaluateQuestionnaire(form(section("a", null), section("b", "a")), { answers: {} }, lists);
    expect(result.numbering).toEqual({ "q_a@a1": 1, "q_b@b1": 2, "q_a@a2": 3 });
    for (const mode of ["section", "question"] as const)
      expect(listFormSteps(result, mode).map((step) => step.elementId)).toEqual(["a1", "b1", "a2"]);
  });
});
