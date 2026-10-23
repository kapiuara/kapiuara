import { describe, expect, it } from "vitest";
import { descriptionListClasses } from "./KapiuaraDescriptionList";

describe("descriptionListClasses", () => {
  it("default: apilada", () => {
    expect(descriptionListClasses()).toBe("kapiuara-dl");
  });
  it("inline agrega el modificador", () => {
    expect(descriptionListClasses({ inline: true })).toBe("kapiuara-dl kapiuara-dl--inline");
  });
  it("respeta className", () => {
    expect(descriptionListClasses({ inline: true, className: "x" })).toBe(
      "kapiuara-dl kapiuara-dl--inline x"
    );
  });
});
