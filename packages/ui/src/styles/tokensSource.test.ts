import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Los tokens son de @kapiuara/tokens: kapi.css los importa y no los redefine. Estos guards
// evitan que vuelva a aparecer una copia duplicada acá. Desde disco porque vitest vacía los
// imports de CSS, incluso con ?raw.
const kapiCss = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "kapi.css"), "utf8");

describe("kapi.css consume los tokens en vez de redefinirlos", () => {
  it("importa @kapiuara/tokens", () => {
    expect(kapiCss).toContain('@import "@kapiuara/tokens/tokens.css";');
  });

  it("no declara ningún token global en su propio bloque .kapi", () => {
    // Donde reaparecería un bloque de tokens duplicado: las declaraciones directas de `.kapi {`,
    // antes de su primera regla anidada. Un `--kapi-*` local dentro de un componente es otra cosa.
    // Sin comentarios y anclado a principio de línea, así un `.kapi {` citado en un comentario no
    // hace que el guard mire la región equivocada y pase en falso.
    const clean = kapiCss.replace(/\/\*[\s\S]*?\*\//g, "");
    const open = /^\.kapi \{/m.exec(clean);
    expect(open, "kapi.css perdió su bloque .kapi").not.toBeNull();
    const start = open!.index + open![0].length;
    const firstNested = clean.indexOf("{", start);
    expect(firstNested, "el bloque .kapi no tiene reglas anidadas: revisar el guard").toBeGreaterThan(-1);
    expect(clean.slice(start, firstNested)).not.toMatch(/--kapi-[a-z0-9-]+:/);
  });

  it("no declara un bloque de tema oscuro propio", () => {
    expect(kapiCss).not.toContain('.kapi[data-theme="dark"] {');
  });
});
