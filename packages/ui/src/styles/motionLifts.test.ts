import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// El switch de movimiento tiene dos disparadores (el del SO y el `data-motion` in-app) y vive
// entero en el gate del tope de kapi.css. Apagar las duraciones no alcanza: un `transform` de
// :hover/:active se aplicaría igual, de golpe. Este test exige que CADA lift o micro-press esté
// en las dos listas del gate, así no se puede agregar uno nuevo que el switch no apague.
// Desde disco porque vitest vacía los imports de CSS.
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });

const kapiCss = readFileSync(join(SRC, "styles", "kapi.css"), "utf8");

/** Selectores de :hover/:active que aplican un transform real (`none` no mueve nada). */
const liftSelectors = (css: string): string[] => {
  const lines = css.split("\n");
  const found: string[] = [];
  let pending: string[] = [];
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (line.endsWith("{")) {
      const group = [...pending, line.slice(0, -1).trim()].join(" ").replace(/\s+/g, " ").trim();
      pending = [];
      // Una regla puede listar varios selectores: cada uno se cubre por separado en el gate.
      const selectors = group
        .split(",")
        .map((part) => part.trim())
        .filter((part) => /:hover|:active/.test(part));
      if (selectors.length === 0) return;
      // Declaraciones propias de la regla: hasta su primer cierre (los lifts son hojas).
      for (let i = index + 1; i < lines.length; i += 1) {
        const body = lines[i]?.trim() ?? "";
        if (body.startsWith("}")) break;
        const match = /^transform:\s*([^;]+);/.exec(body);
        if (match && match[1] && !match[1].startsWith("none")) {
          found.push(...selectors);
          break;
        }
      }
      return;
    }
    if (line.endsWith(",")) pending.push(line);
    else pending = [];
  });
  return [...new Set(found)];
};

const GATE_OS = ".kapi ";
const GATE_IN_APP = '.kapi[data-motion="reduced"] ';

describe("el switch de movimiento apaga todos los lifts y micro-press", () => {
  const selectors = liftSelectors(
    cssFiles(SRC)
      .map((f) => readFileSync(f, "utf8"))
      .join("\n")
  );

  it("encuentra los lifts del sistema (si esto da 0, el scanner se rompió)", () => {
    expect(selectors.length).toBeGreaterThan(5);
  });

  it.each([
    ["el disparador del SO", GATE_OS],
    ["el disparador in-app", GATE_IN_APP]
  ])("cada lift está en la lista de %s", (_label, prefix) => {
    const missing = selectors.filter((selector) => !kapiCss.includes(`${prefix}${selector}`));
    expect(missing, `faltan en el gate: ${missing.join(", ")}`).toEqual([]);
  });

  it("el gate los apaga con !important, porque precede a las reglas que los definen", () => {
    const gateRules = kapiCss.match(/transform: none !important;/g) ?? [];
    expect(gateRules).toHaveLength(2);
  });
});
