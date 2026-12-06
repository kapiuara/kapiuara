import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Todo lo que está en `src/**\/*.css` termina en `styles.css` y lo baja cada app. Este test exige que
 * cada familia de clases (`kapi-x`, con sus `__elemento` y `--variante`) la use algún componente o
 * hook, o sea una primitiva pública documentada. Los estilos de las pantallas del demo van en
 * `demo/demoScreens.css`: cuando vivían en `kapi.css` sumaban ~8 kB que ninguna app usaba.
 *
 * "Usar" es que el nombre de la familia aparezca en el código (`"kapi-btn"`, `` `kapi-btn--${v}` ``):
 * así cuentan las clases armadas con variantes. Los tests no cuentan, porque montar una clase en un
 * test no la vuelve parte de un componente.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Primitivas de CSS sin componente, documentadas para que las use la app (README y CLAUDE.md). */
const PUBLIC_PRIMITIVES = [
  "kapi-cluster",
  "kapi-code",
  "kapi-filters",
  "kapi-flow-mini",
  "kapi-kbd",
  "kapi-noprint",
  "kapi-pagehead",
  "kapi-pill",
  "kapi-prose",
  "kapi-prose-table",
  "kapi-prose-wide",
  "kapi-row",
  "kapi-stacklist",
  "kapi-subtitle",
  "kapi-title"
];

const files = (dir: string, keep: (name: string) => boolean): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return files(full, keep);
    return keep(name) ? [full] : [];
  });

const read = (paths: string[]) => paths.map((p) => readFileSync(p, "utf8")).join("\n");

const css = read(files(SRC, (n) => n.endsWith(".css"))).replace(/\/\*[\s\S]*?\*\//g, "");
const code = read(files(SRC, (n) => /\.(ts|tsx)$/.test(n) && !/\.test\.(ts|tsx)$/.test(n)));

const families = [
  ...new Set([...css.matchAll(/\.(kapi-[a-z0-9_-]+)/g)].map((m) => m[1]!.replace(/(__|--).*$/, "")))
];
const usedInCode = (family: string) => new RegExp(`${family}(?![a-z0-9])`).test(code);

describe("CSS de la librería: solo lo que usan sus componentes", () => {
  it("cada familia de clases la usa el código de src o es una primitiva pública", () => {
    const orphans = families.filter((f) => !usedInCode(f) && !PUBLIC_PRIMITIVES.includes(f));
    expect(orphans).toEqual([]);
  });

  it("las primitivas públicas siguen existiendo en el CSS (la lista no queda vieja)", () => {
    expect(PUBLIC_PRIMITIVES.filter((p) => !families.includes(p))).toEqual([]);
  });
});
