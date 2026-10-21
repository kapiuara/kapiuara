import { describe, expect, it } from "vitest";
import { inputClasses } from "./CapyInput";
import { checkClasses } from "./checkControl";
import { checkCardClasses } from "./CapyCheckCard";
import { iconButtonClasses } from "./CapyIconButton";
import { fieldClasses, helpClasses } from "./CapyField";

describe("inputClasses", () => {
  it("base sin modificadores", () => {
    expect(inputClasses()).toBe("capy-input");
    expect(inputClasses({ size: "md" })).toBe("capy-input");
  });
  it("combina tamaño, num, estado y clase extra", () => {
    expect(inputClasses({ size: "sm", status: "err", className: "x" })).toBe(
      "capy-input capy-input--sm capy-input--err x"
    );
    expect(inputClasses({ size: "lg", num: true, status: "ok" })).toBe(
      "capy-input capy-input--lg capy-input--num capy-input--ok"
    );
  });
});

describe("clases de campo y ayuda", () => {
  it("field", () => {
    expect(fieldClasses()).toBe("capy-field");
    expect(fieldClasses("capy-field--sel")).toBe("capy-field capy-field--sel");
  });
  it("help según estado", () => {
    expect(helpClasses()).toBe("capy-help");
    expect(helpClasses("ok")).toBe("capy-help capy-help--ok");
    expect(helpClasses("err")).toBe("capy-help capy-help--err");
  });
});

describe("clases de check, checkcard e icon button", () => {
  it("check", () => expect(checkClasses("a")).toBe("capy-check a"));
  it("checkcard resalta sólo si está marcada", () => {
    expect(checkCardClasses(false)).toBe("capy-checkcard");
    expect(checkCardClasses(true, "w")).toBe("capy-checkcard capy-checkcard--on w");
    expect(checkCardClasses(true, "", "radio")).toBe(
      "capy-checkcard capy-checkcard--radio capy-checkcard--on"
    );
  });
  it("icon button", () => expect(iconButtonClasses()).toBe("capy-btn capy-btn--icon"));
});
