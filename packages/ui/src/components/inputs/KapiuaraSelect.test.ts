import { describe, expect, it } from "vitest";
import { selectClasses } from "./KapiuaraSelect";

describe("selectClasses", () => {
  it("por defecto es md", () => {
    expect(selectClasses({})).toBe("kapiuarasel kapiuarasel--md");
  });
  it("suma estados y className", () => {
    expect(selectClasses({ size: "sm", open: true, disabled: true, multi: true, className: "x" })).toBe(
      "kapiuarasel kapiuarasel--sm kapiuarasel--open kapiuarasel--disabled kapiuarasel--multi x"
    );
  });
});
