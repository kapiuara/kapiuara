import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Una regla que pinta el borde en rojo (`border-color: var(--kapi-danger)`) sólo puede listar
 * selectores de error. Una coma de más (un `:focus-within,` seguido de un comentario) fundió el foco
 * con la regla de error y todo KapiSelect enfocado se veía en rojo; jsdom no aplica CSS, así que
 * ningún test de clases lo vio. Esto lee las hojas como texto.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const cssFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? cssFiles(join(dir, e.name)) : e.name.endsWith(".css") ? [join(dir, e.name)] : []
  );

const FOCUS_ONLY = /:focus|:hover|:active|--open/;
const ERROR_WORDS = /err|invalid|danger|status/;

describe("reglas de borde rojo", () => {
  it("ningún selector de foco, hover o abierto entra solo en una regla de borde de error", () => {
    const offenders: string[] = [];
    for (const file of cssFiles(SRC)) {
      const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const m of text.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
        if (!/border-color:\s*var\(--kapi-danger\)/.test(m[2] ?? "")) continue;
        for (const selector of (m[1] ?? "").split(",").map((s) => s.trim())) {
          if (FOCUS_ONLY.test(selector) && !ERROR_WORDS.test(selector))
            offenders.push(`${file}: ${selector}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
