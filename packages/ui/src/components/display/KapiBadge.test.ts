import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { badgeClasses } from "./KapiBadge";
import type { KapiTone } from "../tone";

const TONES: KapiTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

describe("badgeClasses", () => {
  it("default: neutral, subtle, md", () => {
    expect(badgeClasses()).toBe("kapi-badge kapi-badge--neutral kapi-badge--md");
  });
  it.each(TONES)("variante %s (subtle)", (tone) => {
    expect(badgeClasses({ tone })).toBe(`kapi-badge kapi-badge--${tone} kapi-badge--md`);
  });
  it.each(TONES)("variante %s (solid)", (tone) => {
    expect(badgeClasses({ tone, variant: "solid" })).toBe(
      `kapi-badge kapi-badge--${tone} kapi-badge--solid kapi-badge--md`
    );
  });
  it("subtle explícito no agrega clase de tono", () => {
    expect(badgeClasses({ variant: "subtle" })).not.toContain("solid");
  });
  it("size sm agrega la clase; md no", () => {
    expect(badgeClasses({ size: "sm" })).toBe("kapi-badge kapi-badge--neutral kapi-badge--sm");
    // El tamaño por defecto AHORA también se lee en la clase: ver `components/sizeClass.test.tsx`.
    expect(badgeClasses({ size: "md" })).toContain("kapi-badge--md");
  });
  it("combina todo y respeta className", () => {
    expect(badgeClasses({ tone: "danger", variant: "solid", size: "sm", className: "x" })).toBe(
      "kapi-badge kapi-badge--danger kapi-badge--solid kapi-badge--sm x"
    );
  });

  it("plain: sin pastilla, con el tono en el punto o el ícono", () => {
    expect(badgeClasses({ tone: "success", variant: "plain" })).toBe(
      "kapi-badge kapi-badge--success kapi-badge--plain kapi-badge--md"
    );
  });
});

describe("KapiBadge · ancho", () => {
  it("se ajusta a su contenido también dentro de una columna flex (no se estira)", () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiBadge.css"), "utf8");
    const rule = css.slice(css.indexOf(".kapi-badge {"), css.indexOf("}", css.indexOf(".kapi-badge {")));
    expect(rule).toMatch(/width: fit-content/);
  });
});
