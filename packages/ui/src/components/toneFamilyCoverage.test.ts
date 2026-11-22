/*
 * La lista de "dónde valen las familias de tono" del README, atada al código.
 *
 * Por qué existe. La lista vivía sólo en el README, y una lista que se mantiene a mano al lado de
 * una fuente que se mantiene sola sólo puede mentir: `KapiSparkline` aceptaba familias desde que se
 * cableó y el README no lo decía, así que un front que quería su color de marca en un gráfico leía
 * que no se podía. Ahora el README se verifica contra los componentes que realmente LLAMAN al
 * resolver, y sumar uno sin documentarlo —o documentar uno que no lo llama— pone esto en rojo
 * nombrando cuál.
 *
 * Cómo busca, y por qué así. La primera versión buscaba el identificador en el texto crudo del
 * archivo, y eso contaba un componente que sólo lo NOMBRA en un comentario. No era hipotético:
 * `KapiTimeline` y `KapiSegmented` explican en un comentario por qué `useToneLook` no sirve dentro
 * de un `map`, así que los dos daban positivo por la razón equivocada. Ahora se sacan los
 * comentarios y se busca una LLAMADA (con su argumento de tipo opcional), no una mención.
 *
 * `KapiAvatarGroup` es la excepción declarada: no llama al hook porque delega en `KapiAvatar`, que
 * es un componente y sí puede llamarlo dentro del `map`. Acepta familias igual, por ítem.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const COMPONENTS = dirname(fileURLToPath(import.meta.url));
const README = join(COMPONENTS, "..", "..", "README.md");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

/** Sin comentarios: un hook nombrado en un comentario no es una llamada. */
export const stripComments = (code: string): string =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

/**
 * Una LLAMADA al resolver, no una mención: el nombre, un argumento de tipo opcional
 * (`useToneLookResolver<KapiTimelineToneName>(…)`) y el paréntesis de apertura.
 */
const CALLS_RESOLVER = /\buseToneLook(?:Resolver)?\s*(?:<[^<>]*>)?\s*\(/;

/** `true` si el código de ese archivo llama al resolver. Puro: se testea con texto, sin disco. */
export const callsToneResolver = (code: string): boolean => CALLS_RESOLVER.test(stripComments(code));

/** Acepta familias por delegación, no llamando al resolver. El motivo, al lado del nombre. */
const BY_DELEGATION: Readonly<Record<string, string>> = {
  KapiAvatarGroup: "dibuja un KapiAvatar por persona, y ése sí llama al hook"
};

/** Los componentes que llaman al resolver de familias, leídos del código. */
const wired = (): string[] =>
  walk(COMPONENTS)
    .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
    .filter((f) => callsToneResolver(readFileSync(f, "utf8")))
    // `basename` y no `split("/")`: en Windows el separador es `\` y partir por `/` devolvía la
    // ruta entera, con lo que el filtro de abajo descartaba TODO y el gate fallaba siempre.
    .map((f) => basename(f, ".tsx"))
    .filter((n) => n.startsWith("Kapi"));

/** Los nombres que el README declara en su línea "Dónde valen". */
const documented = (): string[] => {
  const text = readFileSync(README, "utf8");
  const start = text.indexOf("- **Dónde valen**:");
  expect(start, "el README ya no tiene la línea `- **Dónde valen**:`").toBeGreaterThan(-1);
  const end = text.indexOf("\n- ", start + 1);
  return [...text.slice(start, end).matchAll(/`(Kapi[A-Za-z]+)`/g)].map((m) => m[1] as string);
};

describe("callsToneResolver", () => {
  it("reconoce la llamada, con y sin argumento de tipo", () => {
    expect(callsToneResolver('const x = useToneLook("KapiBadge", tone);')).toBe(true);
    expect(callsToneResolver('const f = useToneLookResolver<KapiTimelineToneName>("KapiTimeline");')).toBe(
      true
    );
  });

  it("NO cuenta una mención en un comentario, que es el agujero que tenía", () => {
    // Este es el texto real que tienen `KapiTimeline` y `KapiSegmented`: los dos daban positivo
    // por el comentario, no por la llamada. El gate pasaba por la razón equivocada.
    expect(callsToneResolver("/* `useToneLook` —que es un hook— no sirve dentro del `map`. */")).toBe(false);
    expect(callsToneResolver("// ojo: useToneLookResolver(…) no va acá")).toBe(false);
  });

  it("NO cuenta el import solo: importar no es usar", () => {
    expect(callsToneResolver('import { useToneLook } from "../../hooks/useToneFamilies";')).toBe(false);
  });
});

describe("familias de tono: el README dice la verdad", () => {
  it("documenta exactamente los componentes cableados, más los que delegan", () => {
    const esperados = [...new Set([...wired(), ...Object.keys(BY_DELEGATION)])].sort();
    expect(documented().sort()).toEqual(esperados);
  });

  it("un componente que delega no llama al resolver (si lo llamara, sobraría la excepción)", () => {
    for (const name of Object.keys(BY_DELEGATION)) {
      expect(wired(), `${name}: ${BY_DELEGATION[name]}`).not.toContain(name);
    }
  });
});
