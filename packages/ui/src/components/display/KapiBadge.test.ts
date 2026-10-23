import { describe, expect, it } from "vitest";
import { badgeClasses, type KapiBadgeVariant } from "./KapiBadge";

const VARIANTS: KapiBadgeVariant[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("badgeClasses", () => {
  it("default: neutral, subtle, md", () => {
    expect(badgeClasses()).toBe("kapi-badge kapi-badge--neutral");
  });
  it.each(VARIANTS)("variante %s (subtle)", (variant) => {
    expect(badgeClasses({ variant })).toBe(`kapi-badge kapi-badge--${variant}`);
  });
  it.each(VARIANTS)("variante %s (solid)", (variant) => {
    expect(badgeClasses({ variant, tone: "solid" })).toBe(
      `kapi-badge kapi-badge--${variant} kapi-badge--solid`
    );
  });
  it("subtle explícito no agrega clase de tono", () => {
    expect(badgeClasses({ tone: "subtle" })).not.toContain("solid");
  });
  it("size sm agrega la clase; md no", () => {
    expect(badgeClasses({ size: "sm" })).toBe("kapi-badge kapi-badge--neutral kapi-badge--sm");
    expect(badgeClasses({ size: "md" })).not.toContain("--md");
  });
  it("combina todo y respeta className", () => {
    expect(badgeClasses({ variant: "danger", tone: "solid", size: "sm", className: "x" })).toBe(
      "kapi-badge kapi-badge--danger kapi-badge--solid kapi-badge--sm x"
    );
  });
});
