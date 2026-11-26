import { describe, expect, it } from "vitest";
import { badgeClasses } from "./KapiBadge";
import type { KapiTone } from "../tone";

const TONES: KapiTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("badgeClasses", () => {
  it("default: neutral, subtle, md", () => {
    expect(badgeClasses()).toBe("kapi-badge kapi-badge--neutral");
  });
  it.each(TONES)("variante %s (subtle)", (tone) => {
    expect(badgeClasses({ tone })).toBe(`kapi-badge kapi-badge--${tone}`);
  });
  it.each(TONES)("variante %s (solid)", (tone) => {
    expect(badgeClasses({ tone, variant: "solid" })).toBe(`kapi-badge kapi-badge--${tone} kapi-badge--solid`);
  });
  it("subtle explícito no agrega clase de tono", () => {
    expect(badgeClasses({ variant: "subtle" })).not.toContain("solid");
  });
  it("size sm agrega la clase; md no", () => {
    expect(badgeClasses({ size: "sm" })).toBe("kapi-badge kapi-badge--neutral kapi-badge--sm");
    expect(badgeClasses({ size: "md" })).not.toContain("--md");
  });
  it("combina todo y respeta className", () => {
    expect(badgeClasses({ tone: "danger", variant: "solid", size: "sm", className: "x" })).toBe(
      "kapi-badge kapi-badge--danger kapi-badge--solid kapi-badge--sm x"
    );
  });
});
