// Post-build del CSS por componente: cada módulo de dist cuyo fuente importa CSS pasa a importar
// `#kapi-css/<ruta>.css` (ver cssModules.mjs), y se verifica que no falte ningún import ni archivo.
// Corre después de `vite build` (JS) y de `vite build -c vite.css.config.ts` (dist/css).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { exit, stderr, stdout } from "node:process";
import { BASE_CSS, cssEntryName, missingCssPieces, withCssImports } from "./cssModules.mjs";
import { collectSrcCss } from "./srcCss.mjs";

const dist = join(import.meta.dirname, "../dist");
const { modules, files } = collectSrcCss();

// Por defecto `#kapi-css/*` resuelve a este módulo vacío: sin la condición nada cambia. Es un `.js` y
// no un CSS vacío para que Node también pueda cargar el paquete (no sabe importar `.css`).
writeFileSync(join(dist, "css/none.js"), "export {};\n");

const checked = {};
for (const [mod, css] of modules) {
  const path = join(dist, `${mod}.js`);
  if (!existsSync(path)) {
    stderr.write(`css-modules: no existe dist/${mod}.js (¿cambió el layout de preserveModules?)\n`);
    exit(1);
  }
  const code = withCssImports(readFileSync(path, "utf8"), css);
  writeFileSync(path, code);
  checked[`${mod}.js`] = { code, css };
}
const emitted = new Set([...files].filter((p) => existsSync(join(dist, "css", `${cssEntryName(p)}.css`))));
if (!emitted.has(BASE_CSS)) {
  stderr.write("CSS por componente: no se emitió dist/css/base.css\n");
  exit(1);
}
const problems = missingCssPieces(checked, emitted);
if (problems.length) {
  stderr.write(`CSS por componente incompleto:\n  ${problems.join("\n  ")}\n`);
  exit(1);
}
stdout.write(`CSS por componente: ${files.size} hojas, importadas por ${modules.size} módulos.\n`);
