import { describe, expect, it } from "vitest";
import { inputClasses } from "./KapiInput";
import { checkClasses } from "./checkControl";
import { checkCardClasses } from "./KapiCheckCard";
import { iconButtonClasses } from "./KapiIconButton";
import { fieldClasses, helpClasses } from "./KapiField";

describe("inputClasses", () => {
  it("base sin modificadores", () => {
    expect(inputClasses()).toBe("kapi-input kapi-input--md");
    expect(inputClasses({ size: "md" })).toBe("kapi-input kapi-input--md");
  });
  it("combina tamaño, num, estado y clase extra", () => {
    expect(inputClasses({ size: "sm", status: "err", className: "x" })).toBe(
      "kapi-input kapi-input--sm kapi-input--err x"
    );
    expect(inputClasses({ size: "lg", num: true, status: "ok" })).toBe(
      "kapi-input kapi-input--lg kapi-input--num kapi-input--ok"
    );
  });
});

describe("clases de campo y ayuda", () => {
  it("field", () => {
    expect(fieldClasses()).toBe("kapi-field");
    expect(fieldClasses("kapi-field--sel")).toBe("kapi-field kapi-field--sel");
  });
  it("help según estado", () => {
    expect(helpClasses()).toBe("kapi-help");
    expect(helpClasses("ok")).toBe("kapi-help kapi-help--ok");
    expect(helpClasses("err")).toBe("kapi-help kapi-help--err");
  });
});

describe("clases de check, checkcard e icon button", () => {
  it("check", () => expect(checkClasses("a")).toBe("kapi-check a"));
  it("checkcard resalta sólo si está marcada", () => {
    expect(checkCardClasses(false)).toBe("kapi-checkcard");
    expect(checkCardClasses(true, "w")).toBe("kapi-checkcard kapi-checkcard--on w");
    expect(checkCardClasses(true, "", "radio")).toBe(
      "kapi-checkcard kapi-checkcard--radio kapi-checkcard--on"
    );
  });
  it("icon button", () => expect(iconButtonClasses()).toBe("kapi-btn kapi-btn--icon"));
});
