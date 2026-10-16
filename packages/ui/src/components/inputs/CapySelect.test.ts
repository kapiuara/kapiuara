import { describe, expect, it } from "vitest";
import { selectClasses } from "./CapySelect";

describe("selectClasses", () => {
  it("por defecto es md", () => {
    expect(selectClasses({})).toBe("capysel capysel--md");
  });
  it("suma estados y className", () => {
    expect(selectClasses({ size: "sm", open: true, disabled: true, multi: true, className: "x" })).toBe(
      "capysel capysel--sm capysel--open capysel--disabled capysel--multi x"
    );
  });
});
