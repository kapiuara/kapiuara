import { describe, expect, it } from "vitest";
import { dividerClasses } from "./CapyDivider";

describe("dividerClasses", () => {
  it("default: horizontal reutiliza .capy-divider", () => {
    expect(dividerClasses()).toBe("capy-divider");
  });
  it("vertical agrega el modificador", () => {
    expect(dividerClasses({ orientation: "vertical" })).toBe("capy-divider capy-divider--vertical");
  });
  it("respeta className", () => {
    expect(dividerClasses({ className: "x" })).toBe("capy-divider x");
  });
});
