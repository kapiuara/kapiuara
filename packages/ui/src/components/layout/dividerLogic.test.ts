import { describe, expect, it } from "vitest";
import { dividerClasses } from "./KapiuaraDivider";

describe("dividerClasses", () => {
  it("default: horizontal reutiliza .kapiuara-divider", () => {
    expect(dividerClasses()).toBe("kapiuara-divider");
  });
  it("vertical agrega el modificador", () => {
    expect(dividerClasses({ orientation: "vertical" })).toBe("kapiuara-divider kapiuara-divider--vertical");
  });
  it("respeta className", () => {
    expect(dividerClasses({ className: "x" })).toBe("kapiuara-divider x");
  });
});
