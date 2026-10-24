import { describe, expect, it } from "vitest";

import { parseTokensCss, renderTokensTs } from "./tokensFromCss.mjs";

/** Minimal stand-in for tokens.css: both blocks, the comment shapes, a multi-line value. */
const SAMPLE = `/* header */
.kapi {
  --kapi-bg: #f4f2fb;
  /* Movimiento: curva y duraciones compartidas.
     Segunda linea del comentario de grupo. */
  --kapi-ease: cubic-bezier(0.4, 0, 0.2, 1);
  --kapi-dur-fast: 0.15s;
  --kapi-z-sticky: 100; /* headers sticky de tabla */
  --kapi-shadow-shape:
    0 4px 8px color-mix(in srgb, var(--kapi-primary) 26%, transparent),
    0 10px 24px color-mix(in srgb, var(--kapi-primary) 20%, transparent);
  font-family: var(--kapi-font);
}

.kapi[data-theme="dark"] {
  --kapi-bg: #14121d;
  --kapi-z-sticky: 100;
}
`;

describe("parseTokensCss", () => {
  it("reads the light tokens in source order", () => {
    const { light } = parseTokensCss(SAMPLE);
    expect(light.map((t) => t.name)).toEqual([
      "--kapi-bg",
      "--kapi-ease",
      "--kapi-dur-fast",
      "--kapi-z-sticky",
      "--kapi-shadow-shape"
    ]);
  });

  it("reads the dark overrides as their own set", () => {
    const { dark } = parseTokensCss(SAMPLE);
    expect(dark.map((t) => t.name)).toEqual(["--kapi-bg", "--kapi-z-sticky"]);
    expect(dark[0].value).toBe("#14121d");
  });

  it("skips declarations that are not custom properties", () => {
    const { light } = parseTokensCss(SAMPLE);
    expect(light.map((t) => t.name)).not.toContain("font-family");
  });

  it("keeps a trailing same-line comment as the token's doc", () => {
    const { light } = parseTokensCss(SAMPLE);
    const sticky = light.find((t) => t.name === "--kapi-z-sticky");
    expect(sticky.value).toBe("100");
    expect(sticky.doc).toBe("headers sticky de tabla");
  });

  it("attaches a preceding comment block to the first token of its group, collapsed to one line", () => {
    const { light } = parseTokensCss(SAMPLE);
    const ease = light.find((t) => t.name === "--kapi-ease");
    expect(ease.doc).toBe("Movimiento: curva y duraciones compartidas. Segunda linea del comentario de grupo.");
    // The group comment documents the group's first token only, not every token after it.
    expect(light.find((t) => t.name === "--kapi-dur-fast").doc).toBeUndefined();
  });

  it("joins a multi-line value into a single normalized value", () => {
    const { light } = parseTokensCss(SAMPLE);
    const shape = light.find((t) => t.name === "--kapi-shadow-shape");
    expect(shape.value).toBe(
      "0 4px 8px color-mix(in srgb, var(--kapi-primary) 26%, transparent), 0 10px 24px color-mix(in srgb, var(--kapi-primary) 20%, transparent)"
    );
  });

  it("throws naming the block when a required selector is missing", () => {
    expect(() => parseTokensCss(".kapi { --kapi-bg: #fff; }")).toThrow(/data-theme="dark"/);
  });
});

describe("renderTokensTs", () => {
  const ts = renderTokensTs(parseTokensCss(SAMPLE));

  it("declares the token-name union from the light tokens", () => {
    expect(ts).toContain('export type KapiTokenName =');
    expect(ts).toContain('| "--kapi-bg"');
    expect(ts).toContain('| "--kapi-shadow-shape"');
  });

  it("keys the values by CSS custom property name", () => {
    expect(ts).toContain('"--kapi-bg": "#f4f2fb"');
    expect(ts).toContain('"--kapi-dur-fast": "0.15s"');
  });

  it("emits each token's doc as JSDoc", () => {
    expect(ts).toContain("/** headers sticky de tabla */");
  });

  it("emits the dark overrides as a partial record", () => {
    expect(ts).toContain("export const tokensDark");
    expect(ts).toContain('"--kapi-bg": "#14121d"');
  });

  it("escapes a value that contains a double quote", () => {
    const css =
      '.kapi { --kapi-font: "Nunito Variable", sans-serif; }\n.kapi[data-theme="dark"] { --kapi-font: "Other", serif; }';
    expect(renderTokensTs(parseTokensCss(css))).toContain('"--kapi-font": "\\"Nunito Variable\\", sans-serif"');
  });

  it("refuses a dark override of a token the light block never defines", () => {
    const css = '.kapi { --kapi-bg: #fff; }\n.kapi[data-theme="dark"] { --kapi-typo: #000; }';
    expect(() => renderTokensTs(parseTokensCss(css))).toThrow(/--kapi-typo/);
  });

  it("marks the file as generated so nobody edits it by hand", () => {
    expect(ts).toMatch(/generad/i);
  });
});
