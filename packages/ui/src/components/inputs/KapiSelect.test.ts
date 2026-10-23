import { describe, expect, it } from "vitest";
import { selectClasses } from "./KapiSelect";

describe("selectClasses", () => {
  it("por defecto es md", () => {
    expect(selectClasses({})).toBe("kapisel kapisel--md");
  });
  it("suma estados y className", () => {
    expect(selectClasses({ size: "sm", open: true, disabled: true, multi: true, className: "x" })).toBe(
      "kapisel kapisel--sm kapisel--open kapisel--disabled kapisel--multi x"
    );
  });
});
