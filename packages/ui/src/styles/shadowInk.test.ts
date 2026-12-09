import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseColor } from "../hooks/colorLogic";

// Las sombras de superficie y los scrims pertenecen al MARCO (la institución), no al acento del
// sistema: en claro derivan de `--kapi-ink`, que es una de las claves que pisa un preset. Antes
// tenían el violeta de fábrica escrito a mano (`rgba(60, 55, 110, …)`), así que un preset con un
// neutro cálido cambiaba la tinta y dejaba la sombra violeta. Ver docs/identidad.md.
// Desde disco: vitest vacía los imports de CSS. Dónde viven los tokens: tokensSource.test.ts.
const require = createRequire(import.meta.url);
const tokensCss = readFileSync(require.resolve("@kapiuara/tokens/tokens.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

const block = (selector: string): string => {
  const start = tokensCss.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`missing block ${selector}`);
  return tokensCss.slice(start, tokensCss.indexOf("\n}", start));
};
const tokens = (body: string) =>
  Object.fromEntries(
    [...body.matchAll(/(--kapi-[a-z0-9-]+):\s*([^;]+);/g)].map(([, n, v]) => [
      n!,
      v!.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").trim()
    ])
  );

const light = tokens(block(".kapi"));
const dark = tokens(block('.kapi[data-theme="dark"]'));
const SHADE = Object.keys(light).filter((n) => /^--kapi-(shadow|scrim)(-|$)|^--kapi-edge-shade$/.test(n));

/** Las que siguen al primario (elementos coloreados): no cambian. primaryTokens.test.ts las fija. */
const PRIMARY = [
  "--kapi-shadow-primary",
  "--kapi-shadow-primary-hover",
  "--kapi-shadow-fab",
  "--kapi-shadow-fab-main",
  "--kapi-shadow-shape"
];
/** Neutras de origen (negro sin tinte) y la de peligro, que es de estado: no son el violeta de marca. */
const NOT_INK = [
  "--kapi-shadow-knob",
  "--kapi-shadow-header",
  "--kapi-shadow-footer",
  "--kapi-shadow-pop",
  "--kapi-shadow-photo",
  "--kapi-shadow-danger"
];

/** Colores literales de un valor. El `#000` hacia el que se oscurece la tinta de las profundas no cuenta. */
const literalColors = (value: string) =>
  [...value.replaceAll("var(--kapi-ink) 40%, #000)", "").matchAll(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b/gi)].map(
    (m) => m[0]
  );

/**
 * Resuelve el color de cada capa de una sombra con una tinta dada. Entiende las dos formas que usan
 * los tokens: `color-mix(in srgb, var(--kapi-ink) A%, transparent)` y la profunda, con la tinta
 * oscurecida hacia negro antes: `color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) P%, #000) A%, transparent)`.
 */
const layers = (value: string, ink: string) => {
  const [r, g, b] = (() => {
    const c = parseColor(ink)!;
    return [c.r, c.g, c.b];
  })();
  const out: { r: number; g: number; b: number; a: number }[] = [];
  const re =
    /color-mix\(in srgb, (?:var\(--kapi-ink\)|color-mix\(in srgb, var\(--kapi-ink\) (\d+)%, #000\)) (\d+)%, transparent\)/g;
  for (const m of value.matchAll(re)) {
    const p = m[1] ? Number(m[1]) / 100 : 1;
    out.push({ r: r * p, g: g * p, b: b * p, a: Number(m[2]) / 100 });
  }
  return out;
};

describe("sombras y scrims derivados de --kapi-ink", () => {
  it("la lista no está vacía y cubre las de superficie, las profundas y los scrims", () => {
    for (const name of [
      "--kapi-shadow-card",
      "--kapi-shadow-menu",
      "--kapi-shadow-modal",
      "--kapi-scrim",
      "--kapi-edge-shade"
    ])
      expect(SHADE).toContain(name);
  });

  it("claro: ninguna sombra ni scrim tiene un color teñido escrito a mano", () => {
    for (const name of SHADE.filter((n) => !NOT_INK.includes(n) && !PRIMARY.includes(n))) {
      const value = light[name]!;
      expect(literalColors(value), name).toEqual([]);
      expect(value, name).toContain("var(--kapi-ink)");
    }
  });

  it("claro: las que siguen al primario quedan como estaban", () => {
    for (const name of PRIMARY) expect(light[name], name).toContain("var(--kapi-primary)");
  });

  it("oscuro: cada una tiene su override negro neutro (la tinta oscura es CLARA: no puede proyectar sombra)", () => {
    for (const name of SHADE) {
      const value = dark[name];
      expect(value, `${name} sin override oscuro`).toBeDefined();
      expect(value, name).not.toContain("--kapi-ink");
      for (const c of literalColors(value!)) expect(c, name).toMatch(/^rgba?\(0,? 0,? 0[,\s/]/);
    }
  });

  it("el peso visual se conserva: la tarjeta sigue al 6% y el modal al 40%", () => {
    expect(layers(light["--kapi-shadow-card"]!, "#342f4a").map((l) => l.a)).toEqual([0.06, 0.06]);
    expect(layers(light["--kapi-shadow-modal"]!, "#342f4a").map((l) => l.a)).toEqual([0.4]);
    expect(layers(light["--kapi-scrim"]!, "#342f4a").map((l) => l.a)).toEqual([0.42]);
  });

  /*
   * El defecto que esto cierra, con un preset inventado de neutro cálido (la librería no trae
   * instituciones desde la 0.44, así que nada del repo lo exhibe): la sombra tiene que irse a la
   * familia de la tinta. Con el violeta fijo, el azul de la sombra le ganaba al rojo.
   */
  it.each([
    ["--kapi-shadow-card"],
    ["--kapi-shadow-menu"],
    ["--kapi-shadow-modal"],
    ["--kapi-scrim"],
    ["--kapi-scrim-strong"]
  ])("%s acompaña a un preset con neutro cálido", (name) => {
    const warm = "#4a3a2a";
    const ls = layers(light[name]!, warm);
    expect(ls.length, name).toBeGreaterThan(0);
    for (const l of ls) {
      expect(l.r, name).toBeGreaterThan(l.b);
      // Las profundas siguen casi negras: el contenido de arriba se lee igual.
      expect(Math.max(l.r, l.g, l.b), name).toBeLessThanOrEqual(0x4a);
    }
  });
});
