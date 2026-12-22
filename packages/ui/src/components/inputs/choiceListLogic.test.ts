import { describe, expect, it } from "vitest";
import { choiceLimitReached, KAPI_CHOICE_OTHER, toggleChoice, validateChoice } from "./choiceListLogic";

describe("toggleChoice", () => {
  it("adds an id that is not chosen, keeping the order of choice", () => {
    expect(toggleChoice(["b"], "a")).toEqual(["b", "a"]);
  });

  it("removes an id that is already chosen", () => {
    expect(toggleChoice(["a", "b"], "a")).toEqual(["b"]);
  });

  it("returns the same array when the max is reached and the id is new", () => {
    const current = ["a", "b"] as const;
    expect(toggleChoice(current, "c", 2)).toBe(current);
  });

  it("still removes at the max", () => {
    expect(toggleChoice(["a", "b"], "b", 2)).toEqual(["a"]);
  });
});

describe("choiceLimitReached", () => {
  it("is false without a max", () => {
    expect(choiceLimitReached(10, undefined)).toBe(false);
  });

  it("is true from the max on", () => {
    expect(choiceLimitReached(2, 3)).toBe(false);
    expect(choiceLimitReached(3, 3)).toBe(true);
  });
});

describe("validateChoice", () => {
  it("returns null for a valid single value", () => {
    expect(validateChoice({ value: "a", required: true })).toBeNull();
  });

  it("returns required when the value is empty and required", () => {
    expect(validateChoice({ value: null, required: true })).toBe("required");
    expect(validateChoice({ value: [], required: true })).toBe("required");
  });

  it("returns null for an empty optional value, even with a min", () => {
    expect(validateChoice({ value: [], min: 2 })).toBeNull();
    expect(validateChoice({ value: null })).toBeNull();
  });

  it("returns too-few under the min", () => {
    expect(validateChoice({ value: ["a"], min: 2 })).toBe("too-few");
  });

  it("returns too-many over the max", () => {
    expect(validateChoice({ value: ["a", "b", "c"], max: 2 })).toBe("too-many");
  });

  it("returns other-empty when «Otro» is chosen without text", () => {
    expect(validateChoice({ value: KAPI_CHOICE_OTHER, otherText: "  " })).toBe("other-empty");
    expect(validateChoice({ value: ["a", KAPI_CHOICE_OTHER] })).toBe("other-empty");
  });

  it("accepts «Otro» with text", () => {
    expect(validateChoice({ value: [KAPI_CHOICE_OTHER], otherText: "Bici", min: 1, max: 1 })).toBeNull();
  });

  it("reports the count before the other text", () => {
    expect(validateChoice({ value: [KAPI_CHOICE_OTHER], min: 2 })).toBe("too-few");
  });
});
