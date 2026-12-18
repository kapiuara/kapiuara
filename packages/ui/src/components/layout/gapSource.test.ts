import { readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Un largo CSS sin unidad escrito como string NO hace nada, y no avisa.
 *
 * `KapiGap` es `number | string` a propósito: el número se convierte a px y el string pasa tal
 * cual, para que el consumidor pueda escribir `"1rem"`, `"var(--kapi-space-4)"` o `"12px 16px"`
 * sin que la librería tenga que parsear CSS. El precio es que `gap="4"` compila: TypeScript lo ve
 * como un string válido.
 *
 * Y en el navegador se descarta en SILENCIO. Medido en Chromium: asignar `style.gap = "4"` deja la
 * propiedad inline vacía (el CSSOM rechaza el valor) y el computado se queda en los 12px que pone
 * la regla de `layout-primitives.css`. No hay error, no hay warning, y el layout se ve «bien»
 * porque el default es razonable. Así estuvieron 12 llamadas del demo durante semanas, pidiendo
 * 2, 3 y 4 y recibiendo 12, con la regresión visual en verde todo el tiempo — porque lo que la
 * baseline fotografió siempre fue el default.
 *
 * `min` del grid tiene el mismo filo por otro camino: `min="220"` arma
 * `minmax(min(100%, 220), 1fr)`, que es inválido y tira ABAJO todo el `grid-template-columns`.
 *
 * El `0` es la única excepción real: `gap="0"` sí es válido en CSS. Igual se exige `gap={0}`,
 * porque la mitad de un error no es una convención.
 *
 * Por qué un gate de texto y no un tipo: para rechazar `"4"` y seguir aceptando `"1rem"`,
 * `"clamp(…)"` y `"12px 16px"` haría falta una plantilla literal que enumere las unidades y las
 * funciones de CSS. Sería más frágil que esto y rompería usos legítimos.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOTS = [join(HERE, "..", "..", "..", "src"), join(HERE, "..", "..", "..", "demo")];

/** Props de las primitivas que esperan un largo CSS y aceptan string. */
const LENGTH_PROPS = ["gap", "rowGap", "columnGap", "min", "pad", "padX", "padY"];

/** `gap="4"` o `gap="4.5"`, pero no `gap="4px"` ni `gap={4}`. */
const BARE = new RegExp(`\\b(${LENGTH_PROPS.join("|")})="(\\d+(?:\\.\\d+)?)"`, "g");

/**
 * Los nombres de espaciado (`gap="md"`) SÍ son válidos desde la 0.42: `resolveSpace` los convierte en
 * `var(--kapi-space-md)`. Antes el string pasaba tal cual y el navegador lo descartaba, por eso este
 * gate los marcaba. Ahora el gate verifica lo contrario: que cada nombre mida lo mismo que en Mantine
 * (de donde vienen los fronts que se migran), así un `gap="md"` copiado tal cual no cambia de tamaño.
 */
const NAMED_SPACING = new Map([
  ["xs", 10],
  ["sm", 12],
  ["md", 16],
  ["lg", 20],
  ["xl", 32]
]);

const TOKENS_CSS = readFileSync(join(HERE, "..", "..", "..", "..", "tokens", "tokens.css"), "utf8");

/** Píxeles de un token de espacio, siguiendo un alias `var(--kapi-space-N)` un nivel. */
const spacePx = (name: string): number | undefined => {
  const raw = new RegExp(`--kapi-space-${name}:\\s*([^;]+);`).exec(TOKENS_CSS)?.[1]?.trim();
  if (raw === undefined) return undefined;
  const alias = /^var\(--kapi-space-(\w+)\)$/.exec(raw);
  if (alias) return spacePx(alias[1] as string);
  const px = /^(\d+)px$/.exec(raw);
  return px ? Number(px[1]) : undefined;
};

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : walk(full);
    return extname(entry.name) === ".tsx" ? [full] : [];
  });

const offenders = (): string[] => {
  const found: string[] = [];
  for (const root of ROOTS) {
    for (const file of walk(root)) {
      const source = readFileSync(file, "utf8");
      const rel = file.slice(file.indexOf("/packages/ui/") + "/packages/ui/".length);
      const at = (index: number | undefined): number => source.slice(0, index).split("\n").length;
      for (const match of source.matchAll(BARE))
        found.push(`${rel}:${at(match.index)} → ${match[0]} (querés ${match[1]}={${match[2]}})`);
    }
  }
  return found;
};

describe("largos CSS sin unidad en las primitivas de layout", () => {
  it("ningún largo se pasa como número pelado dentro de un string", () => {
    expect(
      offenders(),
      "un largo sin unidad lo descarta el navegador en silencio y queda el default: pasá el número"
    ).toEqual([]);
  });

  it("el escaneo encuentra archivos, así que no está midiendo el vacío", () => {
    // Sin esto, un `ROOTS` roto o una extensión mal escrita dejarían el test en verde para siempre
    // sin haber leído un solo archivo: exactamente el modo de fallo que este gate viene a cerrar.
    const files = ROOTS.flatMap(walk);
    expect(files.length).toBeGreaterThan(100);
    expect(files.some((f) => f.endsWith("ResponsableView.tsx"))).toBe(true);
  });

  it("acepta los largos con unidad y las funciones de CSS", () => {
    const sample = '<KapiGrid gap="1rem" min="20ch" />\n<KapiStack gap="var(--kapi-space-4)" />';
    expect([...sample.matchAll(BARE)]).toEqual([]);
  });

  it('cubre el relleno de KapiBox: `pad="16"` también se descarta en silencio', () => {
    const sample = '<KapiBox pad="16" padX="8" padY={4} />\n<KapiBox pad="1rem" />';
    expect([...sample.matchAll(BARE)].map((m) => m[0])).toEqual(['pad="16"', 'padX="8"']);
  });

  it("cubre los ejes: `rowGap` y `columnGap` sin unidad también se descartan en silencio", () => {
    // `\bgap` no encuentra el `gap` de `rowGap` (no hay borde de palabra entre `w` y `G`), así que sin
    // nombrarlos en `LENGTH_PROPS` el gate no los vería: el hueco que él mismo viene a cerrar.
    const sample = '<KapiGrid rowGap="4" columnGap="16" />\n<KapiCluster rowGap={4} columnGap="1rem" />';
    expect([...sample.matchAll(BARE)].map((m) => m[0])).toEqual(['rowGap="4"', 'columnGap="16"']);
  });

  it("cada espacio con nombre mide lo mismo que en Mantine (un gap copiado no cambia de tamaño)", () => {
    for (const [name, px] of NAMED_SPACING) expect(spacePx(name), name).toBe(px);
  });

  it("un nombre no es un número pelado: el gate no lo marca", () => {
    expect([...'<KapiStack gap="md" />\n<KapiBox pad="xs" padY="lg" />'.matchAll(BARE)]).toEqual([]);
  });

  it("marca el número pelado, con decimales incluidos", () => {
    const sample = '<KapiCluster gap="4" />\n<KapiGrid min="220" gap="1.5" />';
    expect([...sample.matchAll(BARE)].map((m) => m[0])).toEqual(['gap="4"', 'min="220"', 'gap="1.5"']);
  });
});
