import { describe, expect, it } from "vitest";
import { accessCardAffordance, accessCardClasses, isActivationKey, linkAttrs } from "./accessCardLogic";

describe("accessCardAffordance", () => {
  it("external -> arrow, otherwise chevron", () => {
    expect(accessCardAffordance(true)).toBe("external");
    expect(accessCardAffordance(false)).toBe("chevron");
    expect(accessCardAffordance(undefined)).toBe("chevron");
  });
});

describe("linkAttrs", () => {
  it("same tab, internal: no attributes", () => {
    expect(linkAttrs({})).toEqual({});
  });
  it("newTab sets target and rel", () => {
    expect(linkAttrs({ newTab: true })).toEqual({ target: "_blank", rel: "noopener noreferrer" });
  });
  it("external without newTab keeps rel only", () => {
    expect(linkAttrs({ external: true })).toEqual({ rel: "noopener noreferrer" });
  });
});

describe("accessCardClasses", () => {
  it("defaults to primary tone", () => {
    expect(accessCardClasses()).toBe("kapiuara-accesscard kapiuara-accesscard--primary");
  });
  it("tone and className", () => {
    expect(accessCardClasses({ tone: "warning", className: "x" })).toBe(
      "kapiuara-accesscard kapiuara-accesscard--warning x"
    );
  });
});

describe("isActivationKey", () => {
  it("Enter and Space only", () => {
    expect(isActivationKey("Enter")).toBe(true);
    expect(isActivationKey(" ")).toBe(true);
    expect(isActivationKey("a")).toBe(false);
  });
});
