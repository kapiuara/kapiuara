import { describe, expect, it } from "vitest";
import { descriptionListClasses } from "./KapiDescriptionList";

describe("descriptionListClasses", () => {
  it("default: apilada", () => {
    expect(descriptionListClasses()).toBe("kapi-dl");
  });
  it("inline agrega el modificador", () => {
    expect(descriptionListClasses({ inline: true })).toBe("kapi-dl kapi-dl--inline");
  });
  it("respeta className", () => {
    expect(descriptionListClasses({ inline: true, className: "x" })).toBe("kapi-dl kapi-dl--inline x");
  });
});
