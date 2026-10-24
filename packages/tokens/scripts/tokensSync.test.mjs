import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { describe, expect, it } from "vitest";

import { buildTokensTs, parseTokensCss, TOKENS_CSS_PATH, TOKENS_TS_PATH } from "./tokensFromCss.mjs";

const css = await readFile(TOKENS_CSS_PATH, "utf8");

describe("the real tokens.css", () => {
  it("scopes every token under .kapi, never :root or body", () => {
    // The design system has to survive inside any host app: writing to :root would leak.
    expect(css).not.toMatch(/(^|\s):root\s*\{/);
    expect(css).not.toMatch(/(^|\s)body\s*\{/);
  });

  it("names every token with the --kapi- prefix", () => {
    const { light, dark } = parseTokensCss(css);
    for (const { name } of [...light, ...dark]) expect(name).toMatch(/^--kapi-[a-z0-9-]+$/);
  });

  it("defines the token families the design system documents", () => {
    const { light } = parseTokensCss(css);
    const names = light.map(({ name }) => name);
    // One representative per family listed in CLAUDE.md; a dropped family breaks every consumer.
    for (const name of [
      "--kapi-bg",
      "--kapi-primary",
      "--kapi-ease",
      "--kapi-dur-base",
      "--kapi-z-modal",
      "--kapi-ctl-h",
      "--kapi-tap",
      "--kapi-space-8",
      "--kapi-fs-base",
      "--kapi-radius",
      "--kapi-shadow-card",
      "--kapi-ring",
      "--kapi-scrim"
    ]) {
      expect(names, name).toContain(name);
    }
  });

  it("gives the dark theme an override for the surfaces that must change", () => {
    const { dark } = parseTokensCss(css);
    const names = dark.map(({ name }) => name);
    for (const name of ["--kapi-bg", "--kapi-card", "--kapi-ink", "--kapi-border"]) {
      expect(names, name).toContain(name);
    }
  });
});

describe("el README declara los números reales", () => {
  // El conteo vive en un solo lugar (el README del paquete) y se verifica acá, así que las guías
  // de arriba no lo repiten y no pueden volver a divergir. Vive en este archivo y no en
  // src/tokens.test.ts porque ese entra en el typecheck y el paquete no trae `@types/node`.
  const readme = readFileSync(join(dirname(TOKENS_CSS_PATH), "README.md"), "utf8");
  const { light, dark } = parseTokensCss(css);

  it.each([
    ["el total de tokens", /\*\*(\d+) tokens\*\*/, () => light.length],
    ["cuántos cambian con el tema", /\*\*(\d+)\*\* cambian con el tema/, () => dark.length]
  ])("%s coincide con tokens.css (si agregás un token, actualizalo)", (label, pattern, actual) => {
    const declared = pattern.exec(readme)?.[1];
    expect(declared, `el README dejó de declarar ${label}`).toBeDefined();
    expect(Number(declared)).toBe(actual());
  });
});

describe("src/tokens.ts mirrors tokens.css", () => {
  it("is exactly what the generator produces", async () => {
    const [generated, onDisk] = await Promise.all([buildTokensTs(), readFile(TOKENS_TS_PATH, "utf8")]);
    expect(
      onDisk,
      "src/tokens.ts drifted from tokens.css. Run: pnpm --filter @kapiuara/tokens gen"
    ).toBe(generated);
  });
});
