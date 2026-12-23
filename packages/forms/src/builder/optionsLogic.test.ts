import { describe, expect, it } from "vitest";
import type { KapiFormOption } from "../model";
import { BROKEN, counter, questionOf, RICH } from "./builder.fixtures";
import { addOption, moveOption, pasteOptions, removeOption, shiftOption, updateOption } from "./optionsLogic";
import type { KapiBuilderChange } from "./types";

const options = () => ({ createId: counter() });
const listOf = (change: KapiBuilderChange, id: string, list: "options" | "rows" = "options") =>
  (questionOf(change.questionnaire, id) as unknown as Record<string, KapiFormOption[]>)[list] ?? [];
const idsOf = (...args: Parameters<typeof listOf>) => listOf(...args).map((o) => o.id);

const USO = { questionId: "uso", list: "options" } as const;
const ROWS = { questionId: "atencion", list: "rows" } as const;

describe("options and rows", () => {
  it("adds one at a position, or last, and focuses it", () => {
    const change = addOption(RICH, USO, { index: 1, label: "Nueva" }, options());
    expect(listOf(change, "uso")[1]).toEqual({ id: "n1", label: "Nueva" });
    expect(change.created).toEqual([{ kind: "option", id: "n1" }]);
    expect(change.focus).toEqual({ kind: "option", ...USO, optionId: "n1" });
    expect(idsOf(addOption(RICH, USO, {}, options()), "uso")).toEqual(["a", "b", "c", "n1"]);
  });

  it("asks for a row id when it adds a row", () => {
    const change = addOption(RICH, ROWS, {}, { createId: ({ kind }) => `${kind}_x` });
    expect(idsOf(change, "atencion", "rows")).toEqual(["r1", "r2", "row_x"]);
    expect(change.created).toEqual([{ kind: "row", id: "row_x" }]);
  });

  it("pastes one per written line and focuses the last", () => {
    const change = pasteOptions(RICH, ROWS, "  Uno \r\n\n\tDos\n   \nTres", { index: 1 }, options());
    expect(listOf(change, "atencion", "rows").map((o) => o.label)).toEqual([
      "Fila 1",
      "Uno",
      "Dos",
      "Tres",
      "Fila 2"
    ]);
    expect(change.focus).toEqual({ kind: "option", ...ROWS, optionId: "n3" });
    expect(new Set(idsOf(change, "atencion", "rows")).size).toBe(5);
  });

  it("does nothing when the pasted text is blank", () => {
    const change = pasteOptions(RICH, USO, " \n\n ");
    expect(change.questionnaire).toBe(RICH);
    expect(change.refused).toEqual({ code: "not_applicable" });
  });

  it("moves to a position, by one step, and stops at the edges", () => {
    expect(idsOf(moveOption(RICH, USO, "c", 0), "uso")).toEqual(["c", "a", "b"]);
    expect(idsOf(shiftOption(RICH, USO, "a", 1), "uso")).toEqual(["b", "a", "c"]);
    expect(shiftOption(RICH, USO, "a", -1).refused).toEqual({ code: "edge" });
    expect(shiftOption(RICH, USO, "c", 1).refused).toEqual({ code: "edge" });
  });

  it("keeps the image, the languages and `fixed` of what it moves and edits", () => {
    const moved = moveOption(RICH, USO, "a", 2);
    expect(listOf(moved, "uso")[2]).toBe(listOf(moveOption(RICH, USO, "a", 0), "uso")[0]);
    const edited = updateOption(RICH, USO, "c", { label: "Ce" });
    expect(listOf(edited, "uso")[2]).toEqual({ id: "c", label: "Ce", fixed: true });
  });

  it("removes one with the conditions that looked at it", () => {
    const change = removeOption(RICH, USO, "a");
    expect(change.removedConditions).toBe(1);
    expect(questionOf(change.questionnaire, "motivos").visibleIf?.conditions).toEqual([
      { question: "uso", operator: "is_not", value: "other" }
    ]);
    expect(change.focus).toEqual({ kind: "option", ...USO, optionId: "b" });
  });

  it("does not take conditions on another question that has an option with the same id", () => {
    expect(removeOption(RICH, { questionId: "motivos", list: "options" }, "a").removedConditions).toBe(0);
    expect(removeOption(RICH, { questionId: "motivos", list: "options" }, "b").removedConditions).toBe(1);
  });

  it("focuses the previous one after removing the last, and the question when none is left", () => {
    const first = removeOption(RICH, ROWS, "r2");
    expect(first.focus).toEqual({ kind: "option", ...ROWS, optionId: "r1" });
    expect(removeOption(first.questionnaire, ROWS, "r1").focus).toEqual({
      kind: "question",
      questionId: "atencion"
    });
  });

  it("refuses a list the type does not have, and a matrix whose columns are a scale", () => {
    expect(addOption(RICH, { questionId: "nombre", list: "options" }).refused?.code).toBe("not_applicable");
    expect(addOption(RICH, { questionId: "uso", list: "rows" }).refused?.code).toBe("not_applicable");
    const scale = {
      ...RICH,
      sections: [
        {
          id: "s",
          title: "S",
          questions: [{ id: "m", type: "matrix" as const, title: "M", rows: [], scale: { from: 1, to: 5 } }]
        }
      ]
    };
    expect(addOption(scale, { questionId: "m", list: "options" }).refused?.code).toBe("not_applicable");
    expect(addOption(scale, { questionId: "m", list: "rows" }).refused).toBeNull();
  });

  it("answers unknown ids with the same questionnaire, and survives a broken list", () => {
    for (const change of [
      addOption(RICH, { questionId: "no", list: "options" }),
      removeOption(RICH, USO, "no"),
      moveOption(RICH, USO, "no", 0),
      shiftOption(RICH, USO, "no", 1),
      updateOption(RICH, USO, "no", { label: "x" })
    ]) {
      expect(change.questionnaire).toBe(RICH);
      expect(change.refused).toEqual({ code: "not_found" });
    }
    const broken = { questionId: "y", list: "options" } as const;
    expect(listOf(removeOption(BROKEN, broken, "o1"), "y")).toEqual([null, 3]);
    expect(listOf(addOption(BROKEN, broken, {}, options()), "y")).toHaveLength(4);
  });
});
