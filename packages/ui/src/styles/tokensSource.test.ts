import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Los tokens son de @kapiuara/tokens: kapi.css los importa y no los redefine. Estos guards
// evitan que vuelva a aparecer una copia duplicada acá. Desde disco porque vitest vacía los
// imports de CSS, incluso con ?raw.
const STYLES = dirname(fileURLToPath(import.meta.url));
const kapiCss = readFileSync(join(STYLES, "kapi.css"), "utf8");

/** Las hojas de la base: van siempre, en las dos formas de consumo. */
const BASE_SHEETS = ["kapi.css", "shell.css", "touch.css"] as const;

/** Un selector cuyas ramas TODAS pasan por `.kapi`: alcanza para scopear todo lo que tenga adentro. */
const scopesToKapi = (prelude: string): boolean =>
  !prelude.startsWith("@") &&
  prelude.split(",").every((branch) => branch.includes(".kapi")) &&
  prelude.trim().length > 0;

/**
 * Reglas de una hoja que declaran un `--kapi-*` **directamente** (no en una regla anidada), con el
 * dato de si alguna prelude de su cadena de ancestros las deja dentro de `.kapi`.
 *
 * Recorre con un contador de llaves en vez de un parser: alcanza porque las hojas no tienen llaves
 * dentro de strings. Las at-rules (`@media`, `@supports`) se atraviesan pero nunca scopean, que es
 * justamente el caso que se busca: un `@media` de nivel superior con un `[dir]` adentro fugaría igual.
 */
const tokenRulesOf = (css: string): { prelude: string; line: number; scoped: boolean }[] => {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (m) => "\n".repeat((m.match(/\n/g) ?? []).length));
  const out: { prelude: string; line: number; scoped: boolean }[] = [];
  const stack: { prelude: string; line: number; body: number }[] = [];
  let buf = "";
  let line = 1;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === "\n") line++;
    if (ch === "{") {
      // Sólo lo que va después del último `;`: con anidamiento, `buf` arrastra las declaraciones
      // previas de la regla padre, y un `color: var(--kapi-x)` ahí adentro haría que el selector
      // `.otra` contara como scopeado por tener `.kapi` en el NOMBRE del token.
      const prelude = (buf.split(";").pop() ?? "").replace(/\s+/g, " ").trim();
      stack.push({ prelude, line, body: i + 1 });
      buf = "";
    } else if (ch === "}") {
      const frame = stack.pop();
      buf = "";
      if (!frame) continue;
      // Declaraciones propias: el cuerpo sin las reglas anidadas (que ya se visitaron solas).
      const own = clean.slice(frame.body, i).replace(/\{[^{}]*\}/g, "");
      if (/--kapi-[a-z0-9-]+\s*:/.test(own.replace(/[^;{}]*\{/g, ""))) {
        out.push({
          prelude: frame.prelude,
          line: frame.line,
          scoped: [...stack, frame].some((f) => scopesToKapi(f.prelude))
        });
      }
    } else {
      buf += ch;
    }
  }
  return out;
};

/**
 * Las fugas que se quedan, con su motivo. La clave es el selector exacto, no la línea: las líneas se
 * mueven con cualquier edición de arriba y el gate pasaría a fallar por el formato.
 */
const KNOWN_UNSCOPED: Record<string, { reason: string; preludes: readonly string[] }> = {
  "kapi.css": {
    reason:
      "El signo de dirección tiene que resolverse por HERENCIA, porque la herencia es lo único que " +
      "toma el `dir` más cercano. Scopearlo con selectores de descendiente (`:where([dir]) .kapi`) " +
      "se probó y da mal: con dos ancestros de `dir` distinto los dos empatan en (0,1,0) y gana el " +
      "bloque que va segundo, no el más próximo — medido en Chromium, una isla RTL dentro de un host " +
      "LTR salía con el signo invertido. Cerrarla necesita `:dir()` (que el build baja a `:lang()`, " +
      "que mira el idioma) o que KapiRoot escriba el `dir` resuelto en la raíz, que es otro cambio. " +
      "El costo que se paga: un elemento con `dir` del host recibe la propiedad, que no pinta nada.",
    preludes: ['[dir="rtl"]', '[dir="ltr"]']
  }
};

describe("la base declara sus tokens sólo dentro de .kapi", () => {
  /*
   * Por qué este gate: una regla de la base sin prefijo `.kapi` declara el token sobre CUALQUIER
   * elemento que matchee en la página host, y si matchea `<html>` se hereda a todo el documento del
   * consumidor. No se ve —una custom property no pinta nada—, así que es una fuga de namespace y no
   * un defecto visual: sin gate no la encuentra nadie. Un `--kapi-*` local dentro de la regla de un
   * componente es otra cosa y sigue siendo válido; lo que se exige es que la regla esté en `.kapi`,
   * o que esté en `KNOWN_UNSCOPED` diciendo por qué no puede estar.
   */
  it("detecta la fuga y deja pasar lo scopeado", () => {
    const rules = tokenRulesOf(
      '[dir="rtl"] { --kapi-inline-sign: -1; }\n' +
        '.kapi[dir="rtl"] { --kapi-inline-sign: -1; }\n' +
        ".kapi { color: red; .kapi-btn { --kapi-local: 1; } }\n" +
        '@media (min-width: 40rem) { [dir="ltr"] { --kapi-fuga: 1; } }\n' +
        ".kapi, .otra { --kapi-mitad: 1; }\n" +
        ".otra { color: var(--kapi-x); .foo { --kapi-y: 1; } }\n"
    );
    expect(rules.map((r) => `${r.prelude} → ${r.scoped ? "scoped" : "FUGA"}`)).toEqual([
      '[dir="rtl"] → FUGA',
      '.kapi[dir="rtl"] → scoped',
      ".kapi-btn → scoped",
      '[dir="ltr"] → FUGA',
      // Una sola rama sin `.kapi` ya es una fuga: la regla aplica igual sobre `.otra` del host.
      ".kapi, .otra → FUGA",
      // El `.kapi` del NOMBRE de un token no scopea nada: el dueño de la regla sigue siendo `.otra`.
      ".foo → FUGA"
    ]);
  });

  it("no hay fugas fuera de las que dicen por qué", () => {
    const fugas = BASE_SHEETS.flatMap((sheet) => {
      const declaradas = new Set(KNOWN_UNSCOPED[sheet]?.preludes ?? []);
      return tokenRulesOf(readFileSync(join(STYLES, sheet), "utf8"))
        .filter((r) => !r.scoped && !declaradas.has(r.prelude))
        .map((r) => `${sheet}:${r.line} → ${r.prelude}`);
    });
    expect(fugas).toEqual([]);
  });

  it("cada excepción sigue existiendo (una que ya no está se borra de la lista)", () => {
    // Si no, la lista se vuelve folclore: queda nombrando reglas que alguien scopeó hace meses y el
    // próximo lector cree que la fuga sigue ahí.
    const viejas = Object.entries(KNOWN_UNSCOPED).flatMap(([sheet, { preludes }]) => {
      const sinScope = new Set(
        tokenRulesOf(readFileSync(join(STYLES, sheet), "utf8"))
          .filter((r) => !r.scoped)
          .map((r) => r.prelude)
      );
      return preludes.filter((p) => !sinScope.has(p)).map((p) => `${sheet} → ${p}`);
    });
    expect(viejas).toEqual([]);
  });
});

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
