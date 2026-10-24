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
    const start = kapiCss.indexOf(".kapi {");
    expect(start, "kapi.css perdió su bloque .kapi").toBeGreaterThan(-1);
    const body = kapiCss.slice(start, kapiCss.indexOf("{", kapiCss.indexOf("{", start) + 1));
    expect(body).not.toMatch(/--kapi-[a-z0-9-]+:/);
  });

  it("no declara un bloque de tema oscuro propio", () => {
    expect(kapiCss).not.toContain('.kapi[data-theme="dark"] {');
  });
});
