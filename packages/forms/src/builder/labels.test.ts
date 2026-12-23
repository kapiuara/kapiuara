import { describe, expect, it } from "vitest";
import { DEFAULT_QUESTIONNAIRE_BUILDER_LABELS as DEFAULTS, withBuilderLabels } from "./labels";

describe("builder labels", () => {
  it("merges the tables by key, also inside a type", () => {
    const merged = withBuilderLabels({
      undo: "Atrás",
      types: { date: { name: "Día" }, number: undefined },
      operators: { is: "igual a", gte: undefined },
      scalePresets: { nps: "NPS" },
      conditionProblems: { value: "Falta el valor." }
    });
    expect(merged.undo).toBe("Atrás");
    expect(merged.types).toEqual({
      ...DEFAULTS.types,
      date: { name: "Día", description: DEFAULTS.types.date.description }
    });
    expect(merged.operators).toEqual({ ...DEFAULTS.operators, is: "igual a" });
    expect(merged.scalePresets).toEqual({ ...DEFAULTS.scalePresets, nps: "NPS" });
    expect(merged.conditionProblems.value).toBe("Falta el valor.");
    expect(merged.conditionProblems.later).toBe(DEFAULTS.conditionProblems.later);
  });

  it("without overrides they are the defaults", () => {
    expect(withBuilderLabels(undefined)).toEqual(DEFAULTS);
  });
});
