import { describe, expect, it } from "vitest";
import { resolveContentWidth } from "./frameLogic";

describe("resolveContentWidth", () => {
  it("maps the names of the scale to their tokens", () => {
    expect(resolveContentWidth("sm")).toBe("var(--kapi-width-sm)");
    expect(resolveContentWidth("xl")).toBe("var(--kapi-width-xl)");
  });

  it("turns a number into px and lets any other length through", () => {
    expect(resolveContentWidth(720)).toBe("720px");
    expect(resolveContentWidth("70ch")).toBe("70ch");
  });

  it("gives nothing for `full` or no value", () => {
    expect(resolveContentWidth("full")).toBeUndefined();
    expect(resolveContentWidth(undefined)).toBeUndefined();
  });
});
