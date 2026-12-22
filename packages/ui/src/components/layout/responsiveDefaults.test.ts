import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const leer = (ruta: string): string => readFileSync(join(import.meta.dirname, ruta), "utf8");

describe("2.0: lo responsive lo resuelve la librería", () => {
  it("en un teléfono los títulos grandes bajan un paso", () => {
    const css = leer("../display/typography.css");
    expect(css).toMatch(
      /@media \(max-width: 575px\) \{\s*\.kapi \.kapi-text\.kapi-text--5xl \{\s*font-size: var\(--kapi-fs-4xl\);\s*\}\s*\.kapi \.kapi-text\.kapi-text--4xl \{\s*font-size: var\(--kapi-fs-3xl\);\s*\}\s*\.kapi \.kapi-text\.kapi-text--3xl \{\s*font-size: var\(--kapi-fs-2xl\);/
    );
  });

  it("en un teléfono los pasos lg y xl de la escala de espacio se aprietan", () => {
    expect(leer("KapiRoot.css")).toMatch(
      /@media \(max-width: 575px\) \{\s*\.kapi \{\s*--kapi-space-lg: var\(--kapi-space-8\);\s*--kapi-space-xl: var\(--kapi-space-10\);\s*--kapi-space-2xl: var\(--kapi-space-16\);\s*--kapi-space-3xl: 48px;/
    );
  });
});

describe("2.2: la tarjeta respira menos en un teléfono", () => {
  it("relleno lateral con el paso lg y 12px arriba y abajo en un teléfono; 18/20 en escritorio", () => {
    const css = leer("KapiCard.css");
    expect(css).toContain(
      "padding: var(--kapi-card-padding, var(--kapi-card-pad-y, var(--kapi-space-9)) var(--kapi-space-lg));"
    );
    expect(css).toMatch(
      /@media \(max-width: 575px\) \{\s*\.kapi \.kapi-panelcard \{\s*--kapi-card-pad-y: var\(--kapi-space-6\);/
    );
    expect(css).not.toContain("var(--kapi-space-10);\n");
  });
});

describe("2.2: el avatar xl baja un paso en un teléfono", () => {
  it("64 → 48px, como lg", () => {
    expect(leer("../display/KapiAvatar.css")).toMatch(
      /@media \(max-width: 575px\) \{\s*\.kapi-avatar--xl \{\s*width: 48px;\s*height: 48px;\s*font-size: var\(--kapi-fs-xl\);/
    );
  });
});
