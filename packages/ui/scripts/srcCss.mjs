// Qué CSS importa cada módulo de src (sin tests ni el demo). Lo usan el build de CSS por
// componente (`vite.css.config.ts`) y la verificación post-build (`css-modules.mjs`).
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { BASE_CSS, cssImportsOf, cssPathFrom } from "./cssModules.mjs";

export const SRC = join(import.meta.dirname, "../src");

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

/** Módulo (ruta de src sin extensión) → CSS propio que importa (rutas relativas a src), y el total con la base. */
export const collectSrcCss = (srcDir = SRC) => {
  const modules = new Map();
  for (const file of walk(srcDir)) {
    if (!/\.(ts|tsx)$/.test(file) || /\.test\.(ts|tsx)$/.test(file) || file.endsWith(".d.ts")) continue;
    const rel = relative(srcDir, file).split(sep).join("/");
    const css = cssImportsOf(readFileSync(file, "utf8"))
      .map((s) => cssPathFrom(rel, s))
      .filter((p) => p !== BASE_CSS);
    if (css.length) modules.set(rel.replace(/\.(ts|tsx)$/, ""), css);
  }
  return { modules, files: new Set([BASE_CSS, ...[...modules.values()].flat()]) };
};
