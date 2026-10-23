import { describe, expect, it } from "vitest";
import { inputClasses } from "./KapiuaraInput";
import { checkClasses } from "./checkControl";
import { checkCardClasses } from "./KapiuaraCheckCard";
import { iconButtonClasses } from "./KapiuaraIconButton";
import { fieldClasses, helpClasses } from "./KapiuaraField";

describe("inputClasses", () => {
  it("base sin modificadores", () => {
    expect(inputClasses()).toBe("kapiuara-input");
    expect(inputClasses({ size: "md" })).toBe("kapiuara-input");
  });
  it("combina tamaño, num, estado y clase extra", () => {
    expect(inputClasses({ size: "sm", status: "err", className: "x" })).toBe(
      "kapiuara-input kapiuara-input--sm kapiuara-input--err x"
    );
    expect(inputClasses({ size: "lg", num: true, status: "ok" })).toBe(
      "kapiuara-input kapiuara-input--lg kapiuara-input--num kapiuara-input--ok"
    );
  });
});

describe("clases de campo y ayuda", () => {
  it("field", () => {
    expect(fieldClasses()).toBe("kapiuara-field");
    expect(fieldClasses("kapiuara-field--sel")).toBe("kapiuara-field kapiuara-field--sel");
  });
  it("help según estado", () => {
    expect(helpClasses()).toBe("kapiuara-help");
    expect(helpClasses("ok")).toBe("kapiuara-help kapiuara-help--ok");
    expect(helpClasses("err")).toBe("kapiuara-help kapiuara-help--err");
  });
});

describe("clases de check, checkcard e icon button", () => {
  it("check", () => expect(checkClasses("a")).toBe("kapiuara-check a"));
  it("checkcard resalta sólo si está marcada", () => {
    expect(checkCardClasses(false)).toBe("kapiuara-checkcard");
    expect(checkCardClasses(true, "w")).toBe("kapiuara-checkcard kapiuara-checkcard--on w");
    expect(checkCardClasses(true, "", "radio")).toBe(
      "kapiuara-checkcard kapiuara-checkcard--radio kapiuara-checkcard--on"
    );
  });
  it("icon button", () => expect(iconButtonClasses()).toBe("kapiuara-btn kapiuara-btn--icon"));
});
