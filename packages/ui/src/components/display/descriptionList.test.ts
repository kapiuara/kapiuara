import { describe, expect, it } from "vitest";
import { descriptionListClasses } from "./CapyDescriptionList";

describe("descriptionListClasses", () => {
  it("default: apilada", () => {
    expect(descriptionListClasses()).toBe("capy-dl");
  });
  it("inline agrega el modificador", () => {
    expect(descriptionListClasses({ inline: true })).toBe("capy-dl capy-dl--inline");
  });
  it("respeta className", () => {
    expect(descriptionListClasses({ inline: true, className: "x" })).toBe("capy-dl capy-dl--inline x");
  });
});
