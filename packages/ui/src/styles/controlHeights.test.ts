import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { RAW_HEIGHTS, RAW_HEIGHT_REASONS } from "./rawHeights";

// Un alto en px escrito en una regla es un control que la densidad no puede mover, y un token que
// falta no da error: da una UI a medio densificar sin avisar. Este gate hace que cada alto crudo
// sea una decisión escrita. Un `height`/`min-height` en px (de más de 2.5px: los hairlines de
// 1/1.5/2px son crudos a propósito, ver CLAUDE.md) tiene que derivarse de `--kapi-ctl-h*` /
// `--kapi-tap`, o entrar a `rawHeights.ts` con el motivo de por qué NO escala con la densidad.
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? cssFiles(path) : path.endsWith(".css") ? [path] : [];
  });

/** `archivo::selector` de cada `height`/`min-height` en px de más de 2.5px, con su línea. */
const literals = (): { key: string; line: number; decl: string }[] => {
  const found: { key: string; line: number; decl: string }[] = [];
  for (const file of cssFiles(SRC)) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((text, i) => {
      const m = /^\s*(min-height|height):\s*([0-9.]+)px\s*;/.exec(text);
      if (!m || Number(m[2]) <= 2.5) return;
      let j = i;
      while (j >= 0 && !/\{\s*$/.test(lines[j]!)) j--;
      const selector = (lines[j] ?? "")
        .trim()
        .replace(/\s*\{$/, "")
        .replace(/\s+/g, " ");
      found.push({ key: `${relative(SRC, file)}::${selector}`, line: i + 1, decl: `${m[1]}: ${m[2]}px` });
    });
  }
  return found;
};

describe("altos de control: ninguno crudo sin decisión", () => {
  const allowed = new Set(Object.keys(RAW_HEIGHTS));

  it("cada height/min-height en px está derivado de un token o declarado crudo con su motivo", () => {
    const undeclared = literals().filter(({ key }) => !allowed.has(key));
    expect(
      undeclared.map(({ key, line, decl }) => `${key} (${decl}, línea ${line})`),
      "Un control con el alto escrito en px no responde a `density`. Derivalo de var(--kapi-ctl-h*) / " +
        "var(--kapi-tap) (calc(var(--kapi-ctl-h) - 4px) si necesita un offset), o agregalo a rawHeights.ts " +
        "con el motivo de por qué no debe escalar."
    ).toEqual([]);
  });

  it("no queda ninguna entrada vieja en rawHeights.ts (la lista no se pudre)", () => {
    const present = new Set(literals().map(({ key }) => key));
    expect([...allowed].filter((key) => !present.has(key))).toEqual([]);
  });

  it("cada entrada declara una razón conocida", () => {
    for (const [key, reason] of Object.entries(RAW_HEIGHTS)) {
      expect(Object.keys(RAW_HEIGHT_REASONS), key).toContain(reason);
    }
  });
});
