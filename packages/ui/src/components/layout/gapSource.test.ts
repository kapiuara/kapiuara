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
const LENGTH_PROPS = ["gap", "min", "pad", "padX", "padY"];

/** `gap="4"` o `gap="4.5"`, pero no `gap="4px"` ni `gap={4}`. */
const BARE = new RegExp(`\\b(${LENGTH_PROPS.join("|")})="(\\d+(?:\\.\\d+)?)"`, "g");

/**
 * Los nombres de espaciado de Mantine, con su píxel.
 *
 * Son los del tema por defecto de Mantine 9, que es de donde van a venir los call sites migrados.
 * En CSS `md` no es un largo, así que el navegador lo descarta igual que el número pelado, y por el
 * mismo camino silencioso.
 *
 * La traducción a `--kapi-space-N` (N × 2px) NO es uno a uno: la escala llega a 24px (`-12`), salta
 * a 28 (`-14`) y después a 36 (`-18`). O sea que el `xl` de Mantine, 32px, **no tiene token
 * exacto**. Por eso el mensaje nombra el píxel siempre y el token sólo cuando existe: inventar
 * `--kapi-space-16` sería mandar al que migra a escribir una variable que no está definida, y una
 * custom property ausente no falla, se resuelve vacía. El mismo modo de fallo que este gate cierra.
 */
const NAMED_SPACING = new Map([
  ["xs", 10],
  ["sm", 12],
  ["md", 16],
  ["lg", 20],
  ["xl", 32]
]);

/** Los `--kapi-space-N` que existen, para no sugerir un token inexistente. */
const SPACE_STEPS = new Set([2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 36]);

const NAMED = new RegExp(`\\b(${LENGTH_PROPS.join("|")})="(${[...NAMED_SPACING.keys()].join("|")})"`, "g");

/** `gap="md"` → el mensaje con el píxel, y el token sólo si la escala lo tiene. */
const namedOffender = (source: string): string[] =>
  [...source.matchAll(NAMED)].map((match) => {
    const prop = match[1] as string;
    const px = NAMED_SPACING.get(match[2] as string) as number;
    const token = SPACE_STEPS.has(px) ? ` o ${prop}="var(--kapi-space-${px / 2})"` : "";
    return `${match[0]} (querés ${prop}={${px}}${token})`;
  });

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
      // El token con nombre va por el mismo escaneo: un test sobre un string de muestra prueba la
      // expresión regular, no el gate. Lo que tiene que fallar es el archivo real.
      for (const match of source.matchAll(NAMED)) {
        const [mensaje] = namedOffender(match[0]);
        found.push(`${rel}:${at(match.index)} → ${mensaje as string}`);
      }
    }
  }
  return found;
};

describe("largos CSS sin unidad en las primitivas de layout", () => {
  it("ningún largo se pasa como número pelado ni como token con nombre dentro de un string", () => {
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

  it("marca el token con nombre de otra librería y nombra el píxel, no un token inventado", () => {
    // Mantine escribe el espaciado con nombres (`gap="md"`). En CSS `md` no es un largo, así que el
    // navegador lo descarta igual que el número pelado. Y la traducción NO es uno a uno: la escala
    // `--kapi-space-N` llega a 24px, salta a 28 y después a 36, así que el `xl` de Mantine (32px)
    // no tiene token exacto. El mensaje dice el píxel siempre, y el token sólo cuando existe.
    expect(namedOffender('<KapiStack gap="md" />')).toEqual([
      'gap="md" (querés gap={16} o gap="var(--kapi-space-8)")'
    ]);
    expect(namedOffender('<KapiGrid gap="xl" />')).toEqual(['gap="xl" (querés gap={32})']);
    expect(namedOffender('<KapiBox pad="xs" padY="lg" />')).toEqual([
      'pad="xs" (querés pad={10} o pad="var(--kapi-space-5)")',
      'padY="lg" (querés padY={20} o padY="var(--kapi-space-10)")'
    ]);
  });

  it("no confunde un largo CSS legítimo con un token con nombre", () => {
    expect(namedOffender('<KapiStack gap="1rem" />')).toEqual([]);
    expect(namedOffender('<KapiGrid min="20ch" gap="var(--kapi-space-4)" />')).toEqual([]);
    // `smaller` contiene `sm`: el gate mira el valor completo, no un substring.
    expect(namedOffender('<KapiText as="p" gap="smaller" />')).toEqual([]);
  });

  it("marca el número pelado, con decimales incluidos", () => {
    const sample = '<KapiCluster gap="4" />\n<KapiGrid min="220" gap="1.5" />';
    expect([...sample.matchAll(BARE)].map((m) => m[0])).toEqual(['gap="4"', 'min="220"', 'gap="1.5"']);
  });
});
