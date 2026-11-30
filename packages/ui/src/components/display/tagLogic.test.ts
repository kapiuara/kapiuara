import { describe, expect, it } from "vitest";
import { tagClasses, type KapiTagTone } from "./tagLogic";

const TONES: KapiTagTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("tagClasses", () => {
  it("default: neutral, md", () => {
    expect(tagClasses()).toBe("kapi-tag kapi-tag--neutral kapi-tag--md");
  });
  it.each(TONES)("tono %s", (tone) => {
    expect(tagClasses({ tone })).toBe(`kapi-tag kapi-tag--${tone} kapi-tag--md`);
  });
  it("size sm agrega la clase; md no", () => {
    expect(tagClasses({ size: "sm" })).toBe("kapi-tag kapi-tag--neutral kapi-tag--sm");
    // El tamaño por defecto AHORA también se lee en la clase: ver `components/sizeClass.test.tsx`.
    expect(tagClasses({ size: "md" })).toContain("kapi-tag--md");
  });
  it("removable agrega el modificador", () => {
    expect(tagClasses({ removable: true })).toBe(
      "kapi-tag kapi-tag--neutral kapi-tag--md kapi-tag--removable"
    );
  });
  it("combina todo y respeta className", () => {
    expect(tagClasses({ tone: "danger", size: "sm", removable: true, className: "x" })).toBe(
      "kapi-tag kapi-tag--danger kapi-tag--sm kapi-tag--removable x"
    );
  });
});
