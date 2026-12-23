import { describe, expect, it } from "vitest";
import { createBuilderIds, isFormId, nextId } from "./idLogic";

const none = new Set<string>();

describe("isFormId", () => {
  it("follows the id rule of the model", () => {
    expect(["a", "q_1", "9z", "a".repeat(40)].map(isFormId)).toEqual([true, true, true, true]);
    expect(["", "_a", "A", "a-b", "ñ", "a".repeat(41)].map(isFormId)).toEqual(Array(6).fill(false));
  });
});

describe("createBuilderIds", () => {
  it("gives a valid id with a prefix per kind", () => {
    const create = createBuilderIds();
    const ids = (["section", "question", "option", "row"] as const).map((kind) =>
      create({ kind, taken: none })
    );
    expect(ids.map((id) => id[0])).toEqual(["s", "q", "o", "r"]);
    expect(ids.every(isFormId)).toBe(true);
  });

  it("uses the prefix of the app, and its own when that one would break the rule", () => {
    expect(createBuilderIds({ prefix: "enc_" })({ kind: "question", taken: none })).toMatch(
      /^enc_[a-z0-9]{8}$/
    );
    for (const prefix of ["Mal-", "p".repeat(39)])
      expect(createBuilderIds({ prefix })({ kind: "question", taken: none })).toMatch(/^q_[a-z0-9]{8}$/);
  });

  it("does not collide even when the random source always repeats", () => {
    const create = createBuilderIds({ random: () => 0 });
    const taken = new Set<string>();
    for (let i = 0; i < 50; i++) taken.add(create({ kind: "question", taken }));
    expect(taken.size).toBe(50);
    expect([...taken].every(isFormId)).toBe(true);
  });
});

describe("nextId", () => {
  it("takes the id of the app", () => {
    expect(nextId("question", new Set(["a"]), () => "mia")).toBe("mia");
  });

  it("replaces an id of the app that is taken, reserved or invalid", () => {
    for (const given of ["a", "Con Espacios", undefined as unknown as string]) {
      const id = nextId("question", new Set(["a"]), () => given);
      expect(id).not.toBe(given);
      expect(isFormId(id)).toBe(true);
    }
    expect(nextId("option", none, () => "other")).not.toBe("other");
  });
});
