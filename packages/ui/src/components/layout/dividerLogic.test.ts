import { describe, expect, it } from "vitest";
import { dividerClasses } from "./KapiDivider";

describe("dividerClasses", () => {
  it("default: horizontal reutiliza .kapi-divider", () => {
    expect(dividerClasses()).toBe("kapi-divider");
  });
  it("vertical agrega el modificador", () => {
    expect(dividerClasses({ orientation: "vertical" })).toBe("kapi-divider kapi-divider--vertical");
  });
  it("respeta className", () => {
    expect(dividerClasses({ className: "x" })).toBe("kapi-divider x");
  });
});
