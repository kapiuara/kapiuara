import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * A `var(--kapi-x)` without a fallback that nobody defines is invalid at computed-value time: the
 * browser drops the declaration without a warning and the property falls back to its inherited or
 * initial value. That is how four phantom tokens lived in the library (`--kapi-on-primary`,
 * `--kapi-ink-soft`, `--kapi-muted-bg`, `--kapi-surface-2`): the icon in a coloured timeline dot
 * inherited the dark ink (black on green) and the image viewer's title was dark ink on a dark scrim.
 * jsdom applies no CSS and the visual baselines only prove "unchanged", so it is checked here.
 *
 * A name counts as defined when some stylesheet declares it (`--kapi-x:`) or some module writes it
 * as a string (a component that publishes a variable in `style`). With a fallback (`var(--x, y)`)
 * the reference is an override point, not a dependency, and is not checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOKENS = join(SRC, "..", "..", "tokens", "tokens.css");

const walk = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walk(p, ext);
    return ext.test(e.name) ? [p] : [];
  });

const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const cssFiles = walk(SRC, /\.css$/);
const sources = walk(SRC, /\.tsx?$/).filter((f) => !/\.test\.tsx?$/.test(f));

const defined = new Set<string>();
for (const f of [...cssFiles, TOKENS]) {
  for (const m of strip(readFileSync(f, "utf8")).matchAll(/(--kapi-[\w-]+)\s*:/g)) defined.add(m[1]!);
}
for (const f of sources) {
  for (const m of readFileSync(f, "utf8").matchAll(/["'`](--kapi-[\w-]+)["'`]/g)) defined.add(m[1]!);
}

describe("CSS variables", () => {
  it("every var(--kapi-*) without a fallback names a variable that exists", () => {
    const phantoms: string[] = [];
    for (const f of cssFiles) {
      for (const m of strip(readFileSync(f, "utf8")).matchAll(/var\(\s*(--kapi-[\w-]+)\s*\)/g)) {
        if (!defined.has(m[1]!)) phantoms.push(`${relative(SRC, f)}: ${m[1]}`);
      }
    }
    expect([...new Set(phantoms)]).toEqual([]);
  });

  it("a timeline dot with an icon paints the glyph with its tone's -fg ink", () => {
    const css = strip(readFileSync(join(SRC, "components", "display", "KapiTimeline.css"), "utf8"));
    for (const tone of ["primary", "success", "info", "warning", "danger"]) {
      const rule = css.match(new RegExp(`\\.kapi-timeline__dot--${tone}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
      expect(rule, tone).toContain(`color: var(--kapi-${tone}-fg)`);
    }
  });
});
