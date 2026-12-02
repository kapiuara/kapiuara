import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * A solid semantic fill (`background: var(--kapi-danger)` and its siblings) has its own ink:
 * `--kapi-danger-fg`. Borrowing `--kapi-primary-fg` reads only while the primary and the tone
 * happen to want the same ink. With a dark primary in the dark scheme (the institution presets,
 * a system accent) the primary ink turns light and the danger button dropped to ~2.8:1.
 *
 * From disk because vitest empties CSS imports.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const TONES = ["danger", "success", "warning", "info"] as const;

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return cssFiles(path);
    return name.endsWith(".css") ? [path] : [];
  });

type Rule = { file: string; selector: string; body: string };

/** Innermost `selector { declarations }` blocks, comments stripped. */
const rules = (file: string): Rule[] => {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const out: Rule[] = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    out.push({ file: file.slice(SRC.length + 1), selector: m[1]!.trim(), body: m[2]! });
  }
  return out;
};

const ALL = cssFiles(SRC).flatMap(rules);

describe("ink on a solid semantic fill", () => {
  it.each(TONES)("a rule filled with --kapi-%s writes with its own -fg, never the primary's", (tone) => {
    const fill = new RegExp(`background(?:-color)?:\\s*var\\(--kapi-${tone}\\)\\s*;`);
    const wrong = ALL.filter(
      (r) => fill.test(r.body) && /color:\s*var\(--kapi-primary-fg\)/.test(r.body)
    ).map((r) => `${r.file}: ${r.selector}`);
    expect(wrong).toEqual([]);
  });

  it.each(TONES)("the %s button uses its tone's ink", (tone) => {
    const rule = ALL.find((r) => r.selector === `.kapi-btn--${tone}`);
    expect(rule, `.kapi-btn--${tone}`).toBeTruthy();
    expect(rule?.body).toMatch(new RegExp(`(?:^|[;\\s])color:\\s*var\\(--kapi-${tone}-fg\\)`));
  });
});
