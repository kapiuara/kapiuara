import { describe, expect, it } from "vitest";
import { badgeClasses, type KapiuaraBadgeVariant } from "./KapiuaraBadge";

const VARIANTS: KapiuaraBadgeVariant[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("badgeClasses", () => {
  it("default: neutral, subtle, md", () => {
    expect(badgeClasses()).toBe("kapiuara-badge kapiuara-badge--neutral");
  });
  it.each(VARIANTS)("variante %s (subtle)", (variant) => {
    expect(badgeClasses({ variant })).toBe(`kapiuara-badge kapiuara-badge--${variant}`);
  });
  it.each(VARIANTS)("variante %s (solid)", (variant) => {
    expect(badgeClasses({ variant, tone: "solid" })).toBe(
      `kapiuara-badge kapiuara-badge--${variant} kapiuara-badge--solid`
    );
  });
  it("subtle explícito no agrega clase de tono", () => {
    expect(badgeClasses({ tone: "subtle" })).not.toContain("solid");
  });
  it("size sm agrega la clase; md no", () => {
    expect(badgeClasses({ size: "sm" })).toBe("kapiuara-badge kapiuara-badge--neutral kapiuara-badge--sm");
    expect(badgeClasses({ size: "md" })).not.toContain("--md");
  });
  it("combina todo y respeta className", () => {
    expect(badgeClasses({ variant: "danger", tone: "solid", size: "sm", className: "x" })).toBe(
      "kapiuara-badge kapiuara-badge--danger kapiuara-badge--solid kapiuara-badge--sm x"
    );
  });
});
