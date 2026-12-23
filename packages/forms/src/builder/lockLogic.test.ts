import { describe, expect, it } from "vitest";
import { questionOf, RICH } from "./builder.fixtures";
import { moveLockReason, repeatLockReason, typeLockReason } from "./lockLogic";
import { moveQuestion, removeQuestion, updateQuestion, updateSection } from "./structureLogic";
import { changeQuestionType } from "./typeLogic";
import type { KapiBuilderLocks } from "./types";

const reason = "Ya tiene respuestas.";
const locks: KapiBuilderLocks = {
  uso: { fixes: ["type", "repeat"], reason },
  volveria: { fixes: ["repeat"], reason }
};
const refused = { code: "locked", reason };

describe("locks", () => {
  it("says why the type is fixed, or null", () => {
    expect(typeLockReason("uso", locks)).toBe(reason);
    expect(typeLockReason("volveria", locks)).toBeNull();
    expect(typeLockReason("constructor", locks)).toBeNull();
    expect(typeLockReason("uso")).toBeNull();
  });

  it("does not change a fixed type", () => {
    const change = changeQuestionType(RICH, "uso", "yes_no", { locks });
    expect(change.questionnaire).toBe(RICH);
    expect(change.refused).toEqual(refused);
    expect(changeQuestionType(RICH, "volveria", "number", { locks }).refused).toBeNull();
  });

  it("does not let a question cross between repeated and not repeated, either way", () => {
    expect(moveLockReason(RICH, "uso", "por_area", locks)).toBe(reason);
    expect(moveLockReason(RICH, "volveria", "general", locks)).toBe(reason);
    expect(moveLockReason(RICH, "uso", "cierre", locks)).toBeNull();
    expect(moveLockReason(RICH, "nombre", "por_area", locks)).toBeNull();
    expect(moveLockReason(RICH, "no", "por_area", locks)).toBeNull();
    const change = moveQuestion(RICH, "uso", { sectionId: "por_area" }, { locks });
    expect(change.questionnaire).toBe(RICH);
    expect(change.refused).toEqual(refused);
    expect(moveQuestion(RICH, "uso", { sectionId: "cierre" }, { locks }).refused).toBeNull();
  });

  it("does not let its section start or stop repeating", () => {
    expect(repeatLockReason(RICH, "general", locks)).toBe(reason);
    expect(repeatLockReason(RICH, "por_area", locks)).toBe(reason);
    expect(repeatLockReason(RICH, "cierre", locks)).toBeNull();
    expect(updateSection(RICH, "general", { repeatFor: { list: "areas" } }, { locks }).refused).toEqual(
      refused
    );
    expect(updateSection(RICH, "por_area", { repeatFor: undefined }, { locks }).questionnaire).toBe(RICH);
    expect(updateSection(RICH, "por_area", { repeatFor: { list: "sedes" } }, { locks }).refused).toBeNull();
  });

  it("has no say in editing or removing", () => {
    const edited = updateQuestion(RICH, "uso", { title: "Nuevo" });
    expect(questionOf(edited.questionnaire, "uso").title).toBe("Nuevo");
    expect(removeQuestion(RICH, "uso").refused).toBeNull();
  });
});
