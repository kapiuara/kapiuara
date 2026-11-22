/*
 * La lista de "dónde valen las familias de tono" del README, atada al código.
 *
 * Por qué existe. La lista vivía sólo en el README, y una lista que se mantiene a mano al lado de
 * una fuente que se mantiene sola sólo puede mentir: `KapiSparkline` aceptaba familias desde que se
 * cableó y el README no lo decía, así que un front que quería su color de marca en un gráfico leía
 * que no se podía. Ahora el README se verifica contra los componentes que realmente llaman al
 * resolver, y sumar uno sin documentarlo —o documentar uno que no lo llama— pone esto en rojo
 * nombrando cuál.
 *
 * `KapiAvatarGroup` es la excepción declarada: no llama al hook porque delega en `KapiAvatar`, que
 * es un componente y sí puede llamarlo dentro del `map`. Acepta familias igual, por ítem.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const COMPONENTS = join(dirname(fileURLToPath(import.meta.url)));
const README = join(COMPONENTS, "..", "..", "README.md");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

/** Acepta familias por delegación, no llamando al resolver. El motivo, al lado del nombre. */
const BY_DELEGATION: Readonly<Record<string, string>> = {
  KapiAvatarGroup: "dibuja un KapiAvatar por persona, y ése sí llama al hook"
};

/** Los componentes que llaman al resolver de familias, leídos del código. */
const wired = (): string[] =>
  walk(COMPONENTS)
    .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
    .filter((f) => /\buseToneLook(Resolver)?\b/.test(readFileSync(f, "utf8")))
    .map(
      (f) =>
        f
          .split("/")
          .pop()
          ?.replace(/\.tsx$/, "") ?? ""
    )
    .filter((n) => n.startsWith("Kapi"));

/** Los nombres que el README declara en su línea "Dónde valen". */
const documented = (): string[] => {
  const text = readFileSync(README, "utf8");
  const start = text.indexOf("- **Dónde valen**:");
  expect(start, "el README ya no tiene la línea `- **Dónde valen**:`").toBeGreaterThan(-1);
  const end = text.indexOf("\n- ", start + 1);
  return [...text.slice(start, end).matchAll(/`(Kapi[A-Za-z]+)`/g)].map((m) => m[1] as string);
};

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
