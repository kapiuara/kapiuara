import { describe, expect, it } from "vitest";
import { tagClasses, type KapiuaraTagTone } from "./tagLogic";

const TONES: KapiuaraTagTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("tagClasses", () => {
  it("default: neutral, md", () => {
    expect(tagClasses()).toBe("kapiuara-tag kapiuara-tag--neutral");
  });
  it.each(TONES)("tono %s", (tone) => {
    expect(tagClasses({ tone })).toBe(`kapiuara-tag kapiuara-tag--${tone}`);
  });
  it("size sm agrega la clase; md no", () => {
    expect(tagClasses({ size: "sm" })).toBe("kapiuara-tag kapiuara-tag--neutral kapiuara-tag--sm");
    expect(tagClasses({ size: "md" })).not.toContain("--md");
  });
  it("removable agrega el modificador", () => {
    expect(tagClasses({ removable: true })).toBe(
      "kapiuara-tag kapiuara-tag--neutral kapiuara-tag--removable"
    );
  });
  it("combina todo y respeta className", () => {
    expect(tagClasses({ tone: "danger", size: "sm", removable: true, className: "x" })).toBe(
      "kapiuara-tag kapiuara-tag--danger kapiuara-tag--sm kapiuara-tag--removable x"
    );
  });
});
