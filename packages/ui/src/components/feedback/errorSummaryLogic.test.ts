import { describe, expect, it } from "vitest";
import { errorFocusTarget, isErrorGroup, type KapiErrorTargetNode } from "./errorSummaryLogic";

const node = (tagName: string, role?: string): KapiErrorTargetNode => ({
  tagName,
  getAttribute: (name) => (name === "role" ? (role ?? null) : null)
});

describe("isErrorGroup", () => {
  it("a fieldset or an element with role group/radiogroup is a group", () => {
    expect(isErrorGroup(node("FIELDSET"))).toBe(true);
    expect(isErrorGroup(node("DIV", "group"))).toBe(true);
    expect(isErrorGroup(node("DIV", "radiogroup"))).toBe(true);
  });
  it("a control or a plain element is not a group", () => {
    expect(isErrorGroup(node("INPUT"))).toBe(false);
    expect(isErrorGroup(node("DIV"))).toBe(false);
    expect(isErrorGroup(node("DIV", "radio"))).toBe(false);
  });
});

describe("errorFocusTarget", () => {
  it("no element: null, without looking for controls", () => {
    let asked = false;
    expect(
      errorFocusTarget(null, () => {
        asked = true;
        return null;
      })
    ).toBeNull();
    expect(asked).toBe(false);
  });
  it("a control is its own target", () => {
    const input = node("INPUT");
    expect(errorFocusTarget(input, () => node("BUTTON"))).toBe(input);
  });
  it("a group resolves to its first control", () => {
    const first = node("INPUT");
    expect(errorFocusTarget(node("FIELDSET"), () => first)).toBe(first);
  });
  it("a group without controls falls back to the group itself", () => {
    const group = node("DIV", "radiogroup");
    expect(errorFocusTarget(group, () => null)).toBe(group);
  });
});
