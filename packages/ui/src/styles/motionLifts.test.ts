import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// El switch de movimiento tiene dos disparadores (el del SO y el `data-motion` in-app) y vive
// entero en el gate del tope de kapi.css. Apagar las duraciones no alcanza: un `transform` de
// :hover/:active se aplicaría igual, de golpe. Este test exige que CADA lift o micro-press esté
// en las dos listas del gate, así no se puede agregar uno nuevo que el switch no apague.
//
// La comprobación es de pertenencia a la lista de selectores de cada regla del gate, no una
// búsqueda de texto en el archivo: si fuera `includes`, cualquier aparición suelta del selector
// en otra regla alcanzaría para dar por cubierto un lift que el gate no apaga.
// Desde disco porque vitest vacía los imports de CSS.
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });

const kapiCss = readFileSync(join(SRC, "styles", "kapi.css"), "utf8");

/** Quita los comentarios para que un `{`, un `;` o un selector citado dentro de uno no confunda. */
const withoutComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

/**
 * Selectores de :hover/:active que aplican un transform real (`none` no mueve nada).
 * El valor puede ocupar varias líneas y la última declaración puede no llevar `;`.
 */
const liftSelectors = (css: string): string[] => {
  const found: string[] = [];
  const clean = withoutComments(css);
  const rule = /([^{}]+)\{([^{}]*)\}/g;
  for (let m = rule.exec(clean); m !== null; m = rule.exec(clean)) {
    const group = (m[1] ?? "").replace(/\s+/g, " ").trim();
    const body = m[2] ?? "";
    const transform = /(?:^|[;{\s])transform:\s*([^;}]+)/.exec(body);
    if (!transform || transform[1]?.trim().startsWith("none")) continue;
    for (const part of group.split(",").map((p) => p.trim())) {
      if (!/:hover|:active/.test(part)) continue;
      // Un lift se puede escribir anidado bajo `.kapi {` o a nivel raíz con `.kapi ` adelante:
      // se normaliza para comparar siempre contra la misma forma.
      found.push(part.replace(/^\.kapi\s+/, ""));
    }
  }
  return [...new Set(found)];
};

/**
 * Lista de selectores de la regla del gate que apaga los lifts, buscada por su declaración.
 * `prefix` elige cuál de las dos listas: los selectores de la del SO empiezan con `.kapi .`, los de
 * la in-app con `.kapi[data-motion="reduced"] `.
 */
const gateList = (prefix: string): string[] => {
  const clean = withoutComments(kapiCss);
  const rule = /([^{}]+)\{([^{}]*)\}/g;
  for (let m = rule.exec(clean); m !== null; m = rule.exec(clean)) {
    const body = m[2] ?? "";
    if (!/transform:\s*none\s*!important/.test(body)) continue;
    const list = (m[1] ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .split(",")
      .map((p) => p.trim());
    if (list.every((s) => s.startsWith(prefix))) return list;
  }
  return [];
};

const OS_PREFIX = ".kapi .";
const IN_APP_PREFIX = '.kapi[data-motion="reduced"] ';

describe("el switch de movimiento apaga todos los lifts y micro-press", () => {
  const selectors = liftSelectors(
    cssFiles(SRC)
      .map((f) => readFileSync(f, "utf8"))
      .join("\n")
  );

  // El piso bajó de 5 a 3 cuando se sacaron los cuatro lifts de :hover (botón, FAB y las dos
  // cards): quedan los cinco micro-press de :active. No es un mínimo deseable, es la red para que
  // un scanner roto —un regex que deja de matchear— no informe "cero lifts, todo cubierto".
  it("encuentra los lifts del sistema (si esto da 0, el scanner se rompió)", () => {
    expect(selectors.length).toBeGreaterThan(3);
  });

  /**
   * El invariante que reemplazó a tres opt-out por componente.
   *
   * Mientras `.kapi-btn:hover` levantaba 1px, `KapiInputGroup`, el `más` del rail y el compositor
   * del chat tenían cada uno su `transform: none` para apagarlo, y el del chat además tenía su
   * propio test fijando ese override. Tres parches y un test para cancelar un default: la señal de
   * que el default estaba mal. Ahora el desplazamiento en hover no existe en ningún lado y esto lo
   * sostiene en UN lugar, así que un lift nuevo de :hover no necesita un opt-out — no entra.
   *
   * El micro-press de `:active` queda fuera a propósito: pasa sólo mientras el botón está apretado,
   * confirma el click y no puede mover el elemento debajo de un puntero que ya está quieto.
   */
  it("ningún :hover desplaza: el movimiento bajo el puntero es sólo del :active", () => {
    const enHover = selectors.filter((s) => /:hover/.test(s));
    expect(
      enHover,
      `estos selectores desplazan en hover:\n${enHover.join("\n")}\n` +
        "El hover cambia color, borde o sombra; no la posición."
    ).toEqual([]);
  });

  it.each([
    ["el disparador del SO", OS_PREFIX, ".kapi "],
    ["el disparador in-app", IN_APP_PREFIX, IN_APP_PREFIX]
  ])("cada lift está en la lista de %s", (_label, findPrefix, selectorPrefix) => {
    const list = gateList(findPrefix);
    // Mismo piso que arriba, y por el mismo motivo: la lista pasó de 9 entradas a 5 al salir los
    // cuatro lifts de :hover. El número no es un objetivo, es la red para que un regex que dejó de
    // matchear no se lea como "la regla del gate está vacía, así que todo está cubierto".
    expect(list.length, "no se encontró la regla del gate").toBeGreaterThan(3);
    const missing = selectors.filter((selector) => !list.includes(`${selectorPrefix}${selector}`));
    expect(missing, `faltan en el gate: ${missing.join(", ")}`).toEqual([]);
  });

  it("las dos listas cubren exactamente los mismos selectores", () => {
    // Sin RegExp: el prefijo in-app trae `[`, `]` y `"`, que como patrón serían una clase.
    const strip = (prefix: string) => (s: string) => (s.startsWith(prefix) ? s.slice(prefix.length) : s);
    const os = gateList(OS_PREFIX).map(strip(".kapi "));
    const inApp = gateList(IN_APP_PREFIX).map(strip(IN_APP_PREFIX));
    expect([...os].sort()).toEqual([...inApp].sort());
  });
});
