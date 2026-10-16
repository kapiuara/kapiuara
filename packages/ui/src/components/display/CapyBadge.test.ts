import { describe, expect, it } from "vitest";
import { badgeClasses, type CapyBadgeVariant } from "./CapyBadge";

const VARIANTS: CapyBadgeVariant[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("badgeClasses", () => {
  it("default: neutral, subtle, md", () => {
    expect(badgeClasses()).toBe("capy-badge capy-badge--neutral");
  });
  it.each(VARIANTS)("variante %s (subtle)", (variant) => {
    expect(badgeClasses({ variant })).toBe(`capy-badge capy-badge--${variant}`);
  });
  it.each(VARIANTS)("variante %s (solid)", (variant) => {
    expect(badgeClasses({ variant, tone: "solid" })).toBe(
      `capy-badge capy-badge--${variant} capy-badge--solid`
    );
  });
  it("subtle explícito no agrega clase de tono", () => {
    expect(badgeClasses({ tone: "subtle" })).not.toContain("solid");
  });
  it("size sm agrega la clase; md no", () => {
    expect(badgeClasses({ size: "sm" })).toBe("capy-badge capy-badge--neutral capy-badge--sm");
    expect(badgeClasses({ size: "md" })).not.toContain("--md");
  });
  it("combina todo y respeta className", () => {
    expect(badgeClasses({ variant: "danger", tone: "solid", size: "sm", className: "x" })).toBe(
      "capy-badge capy-badge--danger capy-badge--solid capy-badge--sm x"
    );
  });
});
