import { describe, expect, it } from "vitest";
import { tagClasses, type CapyTagTone } from "./tagLogic";

const TONES: CapyTagTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("tagClasses", () => {
  it("default: neutral, md", () => {
    expect(tagClasses()).toBe("capy-tag capy-tag--neutral");
  });
  it.each(TONES)("tono %s", (tone) => {
    expect(tagClasses({ tone })).toBe(`capy-tag capy-tag--${tone}`);
  });
  it("size sm agrega la clase; md no", () => {
    expect(tagClasses({ size: "sm" })).toBe("capy-tag capy-tag--neutral capy-tag--sm");
    expect(tagClasses({ size: "md" })).not.toContain("--md");
  });
  it("removable agrega el modificador", () => {
    expect(tagClasses({ removable: true })).toBe("capy-tag capy-tag--neutral capy-tag--removable");
  });
  it("combina todo y respeta className", () => {
    expect(tagClasses({ tone: "danger", size: "sm", removable: true, className: "x" })).toBe(
      "capy-tag capy-tag--danger capy-tag--sm capy-tag--removable x"
    );
  });
});
